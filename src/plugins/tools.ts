// Tools that plugins give the tutor in the main chat (merged into /api/tutor).
import { tool, jsonSchema } from 'ai';
import { run } from '@/plugins/mnemonic/lib/workspace';

export const GAME_CONTRACT = `A custom game is ONE self-contained HTML page (inline CSS + JS, no external files, no network: it runs in a sandbox).
It receives the cards with: window.addEventListener('message', e => { if (e.data?.type === 'cs-init') start(e.data.questions) })
where questions = [{ id, text, options: [{ text, correct }], hint, type, media: [{ kind: image|audio, src }] }] (QCM; a card has 1 correct option + up to 3 wrong ones).
Send parent.postMessage({ type: 'cs-ready' }, '*') once loaded. For EVERY answer: parent.postMessage({ type: 'cs-answer', id, correct: true|false }, '*').
At the end: parent.postMessage({ type: 'cs-done', score, total }, '*'). Make it fun, bold, neo-brutalist (thick black borders, hard shadows), mobile friendly, keyboard accessible.`;

export const pluginTools = () => ({
  memory_workspace: tool({
    description: `Control the student's memory workspace (the Mnemonic app): folders of QCM / cards, and games.
Use it when the student asks to save, organise, quiz, or make/change/remove/restore a game or a folder. Call "overview" first if you need names or ids.
Actions and args:
- overview {} · tree {}
- create_folder { path: "Biology/Cells" } (creates parents) · rename_folder { folder, name } · move_folder { folder, parent } · delete_folder { folder } (kept in history)
- add_questions { folder, items: [{ q, options: [..4 strings], answer: index, hint? } | { q, back, hint?, type? }] } (QCM or card; folder path is created if missing)
- list_questions { folder } · update_question { id, q?, options?, answer?, back?, folder? } · delete_question { id }
- list_games {} · create_game { name, description, icon (emoji), html } · update_game { game (slug), html?, name?, description?, icon? } (each change = new version)
- activate_game { game } · deactivate_game { game } · delete_game { game } (built-in games are only switched off)
- history { entity?: "game"|"folder"|"question", query?: name } → past versions and deletions · restore { revision: id } → bring one back
${GAME_CONTRACT}
After acting, tell the student in one short line what changed.`,
    inputSchema: jsonSchema<{ action: string; args?: Record<string, unknown> }>({
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['overview', 'tree', 'create_folder', 'rename_folder', 'move_folder', 'delete_folder', 'add_questions', 'list_questions', 'update_question', 'delete_question', 'list_games', 'create_game', 'update_game', 'activate_game', 'deactivate_game', 'delete_game', 'history', 'restore'] },
        args: { type: 'object' }
      },
      required: ['action']
    }),
    execute: async ({ action, args }) => {
      try { const r = await run(action, args || {}); const s = JSON.stringify(r); return s.length > 6000 ? s.slice(0, 6000) + '…' : r; }
      catch (e) { return { error: e instanceof Error ? e.message : String(e) }; }
    }
  })
});
