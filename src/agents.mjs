// Agent registry. Each entry records where the agent discovers skills and how well that
// location is established. "documented" = listed in public agent-skills tooling/docs that were
// consulted while building this project. "convention" = widely used path that this project has
// NOT verified against the agent itself. Nothing here has been exercised inside the real agents.
import { homedir } from 'node:os';
import { join } from 'node:path';

/**
 * @typedef {Object} Agent
 * @property {string} id
 * @property {string} label
 * @property {string} projectDir   skills directory relative to the project root
 * @property {string[]} globalDir  path segments relative to the home directory
 * @property {string[]} detect     markers (relative to project root or home) that suggest the agent is in use
 * @property {'skill'|'kiro'} adapter
 * @property {'documented'|'convention'} status
 * @property {string} note
 */

/** @type {Agent[]} */
export const AGENTS = [
  { id: 'claude', label: 'Claude Code', projectDir: '.claude/skills', globalDir: ['.claude', 'skills'], detect: ['.claude'], adapter: 'skill', status: 'documented', note: 'Project .claude/skills/<name>/SKILL.md or user ~/.claude/skills.' },
  { id: 'cursor', label: 'Cursor', projectDir: '.cursor/skills', globalDir: ['.cursor', 'skills'], detect: ['.cursor'], adapter: 'skill', status: 'documented', note: 'Agent Skills in .cursor/skills.' },
  { id: 'windsurf', label: 'Windsurf', projectDir: '.windsurf/skills', globalDir: ['.codeium', 'windsurf', 'skills'], detect: ['.windsurf', '.codeium/windsurf'], adapter: 'skill', status: 'convention', note: 'Skills path follows Windsurf convention; verify in your Windsurf version.' },
  { id: 'antigravity', label: 'Antigravity', projectDir: '.agent/skills', globalDir: ['.gemini', 'antigravity', 'global_skills'], detect: ['.agent', '.gemini/antigravity'], adapter: 'skill', status: 'documented', note: 'Workspace .agent/skills; global ~/.gemini/antigravity/global_skills.' },
  { id: 'kiro', label: 'Kiro', projectDir: '.kiro/skills', globalDir: ['.kiro', 'skills'], detect: ['.kiro'], adapter: 'kiro', status: 'convention', note: 'Installs the skill folder under .kiro/skills and a steering file in .kiro/steering that points to it. Kiro IDE reads steering; Kiro CLI custom agents can reference skill:// resources. Steering front matter is unverified against your Kiro version.' },
  { id: 'copilot', label: 'GitHub Copilot', projectDir: '.github/skills', globalDir: ['.copilot', 'skills'], detect: ['.github/copilot-instructions.md', '.github/skills'], adapter: 'skill', status: 'documented', note: 'Agent Skills in .github/skills.' },
  { id: 'codex', label: 'Codex CLI', projectDir: '.agents/skills', globalDir: ['.agents', 'skills'], detect: ['.codex', 'AGENTS.md', '.agents'], adapter: 'skill', status: 'documented', note: 'Codex discovers skills from .agents/skills (shared with the universal target).' },
  { id: 'gemini', label: 'Gemini CLI', projectDir: '.gemini/skills', globalDir: ['.gemini', 'skills'], detect: ['.gemini', 'GEMINI.md'], adapter: 'skill', status: 'documented', note: 'Skills in .gemini/skills.' },
  { id: 'opencode', label: 'OpenCode', projectDir: '.opencode/skills', globalDir: ['.config', 'opencode', 'skills'], detect: ['.opencode', 'opencode.json'], adapter: 'skill', status: 'documented', note: 'Skills in .opencode/skills.' },
  { id: 'roo', label: 'Roo Code', projectDir: '.roo/skills', globalDir: ['.roo', 'skills'], detect: ['.roo', '.roomodes'], adapter: 'skill', status: 'convention', note: 'Path follows Roo Code convention; verify in your version.' },
  { id: 'cline', label: 'Cline', projectDir: '.cline/skills', globalDir: ['.cline', 'skills'], detect: ['.cline', '.clinerules'], adapter: 'skill', status: 'documented', note: 'Skills in .cline/skills.' },
  { id: 'qoder', label: 'Qoder', projectDir: '.qoder/skills', globalDir: ['.qoder', 'skills'], detect: ['.qoder'], adapter: 'skill', status: 'convention', note: 'Path follows Qoder convention; verify in your version.' },
  { id: 'kilocode', label: 'Kilo Code', projectDir: '.kilocode/skills', globalDir: ['.kilocode', 'skills'], detect: ['.kilocode'], adapter: 'skill', status: 'convention', note: 'Path follows Kilo Code convention; verify in your version.' },
  { id: 'universal', label: 'Universal Agent Skills (.agents)', projectDir: '.agents/skills', globalDir: ['.agents', 'skills'], detect: ['.agents'], adapter: 'skill', status: 'documented', note: 'Open Agent Skills layout read by multiple tools.' },
];

export const AGENT_IDS = AGENTS.map((a) => a.id);

export function getAgent(id) {
  return AGENTS.find((a) => a.id === id);
}

/** Parse a --ai value ("claude,cursor", "all", "detected") into agent ids. */
export function resolveAgentSelection(value, detectedIds = []) {
  const parts = String(value).split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (parts.length === 0) throw new Error('--ai needs a value, e.g. --ai claude');
  const ids = new Set();
  for (const p of parts) {
    if (p === 'all') AGENT_IDS.forEach((i) => ids.add(i));
    else if (p === 'detected') detectedIds.forEach((i) => ids.add(i));
    else if (getAgent(p)) ids.add(p);
    else throw new Error(`Unknown agent "${p}". Supported: ${AGENT_IDS.join(', ')}, all, detected`);
  }
  return [...ids];
}

export function scopeRoot(global, cwd, home = homedir()) {
  return global ? home : cwd;
}

/** Absolute directory the skill folder is installed into for the agent. */
export function skillsDir(agent, global, cwd, home = homedir()) {
  return global ? join(home, ...agent.globalDir) : join(cwd, ...agent.projectDir.split('/'));
}

/** Agents whose marker files exist in the project (or home when global). */
export function detectAgents(root, existsFn) {
  return AGENTS.filter((a) => a.detect.some((m) => existsFn(join(root, ...m.split('/'))))).map((a) => a.id);
}
