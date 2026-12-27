import { streamText, createTextStreamResponse, tool, jsonSchema, isStepCount, hasToolCall, type ModelMessage } from 'ai';
import { modelChain, languageModel, type Tier, type Task } from '@/lib/models';
import { PROVIDERS, type ProviderId } from '@/lib/config';

// a model chosen in the chat's model picker: only a known provider and a plain model id
function pickedModel(m?: { provider: string; model: string }) {
  if (!m || typeof m.model !== 'string' || !/^[\w.:/@+-]{1,120}$/.test(m.model) || !(m.provider in PROVIDERS)) return null;
  try { return languageModel({ provider: m.provider as ProviderId, model: m.model }, readConfig()); } catch { return null; }
}
import { readConfig, searchKey } from '@/lib/config';
import { DEMO } from '@/lib/demo-mode';
import { withVisitor, currentVisitor, redact, noKey } from '@/lib/visitor-key';
import { webSearch } from '@/lib/search';
import { skillIndex, getSkill } from '@/lib/skills';
import { STATE_SCHEMA } from '@/lib/tutor-rules';
import { pluginTools } from '@/plugins/tools';
import { isOn, readExt, manimStatus } from '@/lib/extensions';
import { manimTool } from '@/plugins/manim';
import { widgetTool } from '@/plugins/widgets';
import { explorableTool } from '@/plugins/explorable';
import { notesTool } from '@/plugins/notes';

// side chat: a quick question outside the lesson; nothing from it is saved to the learner's record
const ASIDE = 'This is a SIDE CHAT, separate from the student\'s lesson: no lesson context, no tutoring state, nothing is remembered. Answer the question or do the task directly and well (definitions, explanations, quick tasks). You may still use the animation, widget, lesson and notes tools when asked or when a visual clearly helps. Use Markdown and $math$ as usual.';
export const maxDuration = 300; // a Manim render can take a minute

type InMessage = { role: 'user' | 'assistant'; content: string };

// POST { messages, tier?, task?, images?: string[] (data URLs, attached to the last user message) }
// Streams plain text. The tutor's state arrives as a validated update_state tool call and is appended
// as "\n@@STATE\n{json}" so the client keeps one simple format.
export const POST = (req: Request) => withVisitor(req, () => handle(req));

async function handle(req: Request) {
  if (DEMO && !currentVisitor()) return noKey();
  const { messages, tier, task, images, model, aside } = (await req.json()) as { messages: InMessage[]; tier?: Tier; task?: Task; images?: string[]; model?: { provider: string; model: string }; aside?: boolean };
  if (!Array.isArray(messages) || !messages.length) return Response.json({ code: 'bad_request', message: 'messages required' }, { status: 400 });

  const modelMessages: ModelMessage[] = messages.map((m, i) => {
    const isLast = i === messages.length - 1;
    if (m.role === 'user' && isLast && images?.length) {
      return { role: 'user', content: [{ type: 'text', text: m.content }, ...images.map((img) => ({ type: 'image' as const, image: img }))] };
    }
    return { role: m.role, content: m.content } as ModelMessage;
  });

  let state: unknown = null;
  const cfg = readConfig();
  // demo: no memory workspace (one database shared by every visitor) and no server-side Python Manim
  // (it runs model-written code on the server); manim-web scenes run in the visitor's browser instead
  const off = new Set([...readExt().disabled, ...(DEMO ? ['memory', 'manim'] : [])]);
  const canSearch = !off.has('search') && cfg.search.tutorCanSearch && cfg.search.provider !== 'none' && !!searchKey(cfg, cfg.search.provider);
  const index = skillIndex().split('\n').filter((l) => l && !off.has(l.slice(2).split(':')[0])).join('\n');
  const mst = off.has('manim') ? null : await manimStatus();
  const canManim = !!mst?.manim;
  // "/name …" typed by the student: use that skill or plugin now
  const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
  const slash = lastUser.match(/(?:\[STUDENT\]\s*|^)\/([\w-]{2,40})\b/)?.[1] || '';
  let forced = '';
  if (slash) {
    const sk = getSkill(slash);
    if (sk && !off.has(slash)) forced = `The student typed /${slash}: apply this skill to their request now. For this answer its rules override any other answer style, length or format rule.\n${sk.body}`;
    else if (slash === 'manim') forced = canManim ? 'The student typed /manim: make a Manim animation for their request with the manim_animation tool, then explain it.' : 'The student typed /manim but Manim is not installed or is switched off: say so in one line (+ → Skills & plugins), then explain with words and a diagram.';
    else if (slash === 'manim-web' && !off.has('manim-web')) forced = 'The student typed /manim-web: build an interactive Manim scene for their request with the manim_web tool, then say what to drag or slide.';
    else if (slash === 'notes' && !off.has('notes')) forced = 'The student typed /notes: write handwritten study notes for their request with the handwritten_notes tool (use the course pack and this chat when relevant).';
    else if (slash === 'explore' && !off.has('explore')) forced = 'The student typed /explore: build an interactive lesson for their request with the explorable tool (if no widget fits the topic, use interactive_widget instead).';
    else if (slash === 'widget' && !off.has('widget')) forced = 'The student typed /widget: build an interactive widget for their request with the interactive_widget tool, then say what to try.';
    else if (slash === 'memory' && !off.has('memory')) forced = 'The student typed /memory: use the memory_workspace tool for their request.';
    else if (slash === 'search' && canSearch) forced = 'The student typed /search: search the web for their request first, then answer with sources.';
  }

  const tools = {
    ...(off.has('memory') || aside ? {} : pluginTools()),
    ...(canManim ? { manim_animation: manimTool(!!mst?.latex) } : {}),
    ...(off.has('manim-web') ? {} : { manim_web: widgetTool('manim-web') }),
    ...(off.has('widget') ? {} : { interactive_widget: widgetTool('html') }),
    ...(off.has('explore') ? {} : { explorable: explorableTool() }),
    ...(off.has('notes') ? {} : { handwritten_notes: notesTool() }),
    ...(aside ? {} : { update_state: tool({
      description: 'Save the tutoring state for this turn. Call exactly once, after writing your message to the student.',
      inputSchema: jsonSchema<Record<string, unknown>>(STATE_SCHEMA as never),
      execute: async (input) => { state = input; return 'saved. The turn is over: write nothing more.'; }
    }) }),
    ...(index ? {
      load_skill: tool({
        description: 'Load the full instructions of one teaching skill from the list before using it.',
        inputSchema: jsonSchema<{ name: string }>({ type: 'object', properties: { name: { type: 'string' } }, required: ['name'], additionalProperties: false }),
        execute: async ({ name }) => getSkill(name)?.body || `No skill named "${name}".`
      })
    } : {}),
    ...(canSearch ? {
      webSearch: tool({
        description: 'Search the web for current facts, dates, sources or anything you are unsure about. Use sparingly; cite the site name in your reply.',
        inputSchema: jsonSchema<{ query: string }>({ type: 'object', properties: { query: { type: 'string', description: 'Short search query' } }, required: ['query'], additionalProperties: false }),
        execute: async ({ query }) => { try { return await webSearch(query); } catch (e) { return { error: e instanceof Error ? e.message : 'search failed' }; } }
      })
    } : {})
  };

  // the thread's picked model first, else the first set-up model in the chain (Settings tier → other tiers)
  const chosen = pickedModel(model) || modelChain(tier, task || 'chat')[0]?.model;
  if (!chosen) return Response.json({ code: 'no_model', message: 'No model is set up. Add a provider in Settings → Models & services.' }, { status: 503 });
  try {
    const result = streamText({
      model: chosen,
      instructions: [aside ? ASIDE : '', index ? `Teaching skills you can load with load_skill:\n${index}` : '', forced].filter(Boolean).join('\n\n') || undefined,
      messages: modelMessages,
      tools,
      stopWhen: [isStepCount(8), hasToolCall('update_state')],
      maxOutputTokens: 12000, // a game written from the chat is a whole HTML page
      onError: ({ error }) => console.error('[tutor]', DEMO ? redact(error) : error)
    });
    const stream = new ReadableStream<string>({
      async start(ctrl) {
        try {
          for await (const t of result.textStream) ctrl.enqueue(t);
          if (state) ctrl.enqueue('\n@@STATE\n' + JSON.stringify(state));
        } catch (e) { console.error('[tutor stream]', DEMO ? redact(e) : e); }
        ctrl.close();
      }
    });
    return createTextStreamResponse({ stream });
  } catch (e) {
    return Response.json({ code: 'error', message: redact(e) }, { status: 500 });
  }
}
