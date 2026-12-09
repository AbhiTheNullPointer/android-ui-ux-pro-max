import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';

export const tmp = (p = 'uipro-') => mkdtempSync(join(tmpdir(), p));
export function write(root, rel, text) {
  const p = join(root, ...rel.split('/'));
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, text);
  return p;
}
export const capture = () => {
  const out = [], err = [];
  return { io: { log: (s) => out.push(String(s)), error: (s) => err.push(String(s)) }, out, err, text: () => out.join('\n'), errText: () => err.join('\n') };
};
