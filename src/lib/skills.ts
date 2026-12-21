// Agent Skills (SKILL.md, the open format from anthropics/skills): name + description are always visible
// to the tutor; the body is loaded only when the tutor calls load_skill (progressive disclosure).
import 'server-only';
import fs from 'node:fs';
import path from 'node:path';

export type Skill = { name: string; description: string; body: string };
const DIR = path.join(process.cwd(), 'skills');
let cache: { at: number; skills: Skill[] } | null = null;

function parse(file: string): Skill | null {
  const raw = fs.readFileSync(file, 'utf8');
  const m = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/);
  if (!m) return null;
  const meta = Object.fromEntries(m[1].split('\n').map((l) => l.match(/^(\w[\w-]*):\s*(.*)$/)).filter(Boolean).map((x) => [x![1], x![2].trim().replace(/^(["'])(.*)\1$/, '$2')]));
  if (!meta.name || !meta.description) return null;
  return { name: meta.name, description: meta.description, body: m[2].trim() };
}

export function listSkills(): Skill[] {
  if (cache && Date.now() - cache.at < 10_000) return cache.skills;
  let skills: Skill[] = [];
  try {
    skills = fs.readdirSync(DIR, { withFileTypes: true }).filter((d) => d.isDirectory())
      .map((d) => path.join(DIR, d.name, 'SKILL.md')).filter((f) => fs.existsSync(f)).map(parse).filter((x): x is Skill => !!x);
  } catch {}
  cache = { at: Date.now(), skills };
  return skills;
}

export const skillIndex = () => listSkills().map((s) => `- ${s.name}: ${s.description}`).join('\n');
export const getSkill = (name: string) => listSkills().find((s) => s.name === name) || null;
