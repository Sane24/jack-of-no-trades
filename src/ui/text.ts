import { sitterDef } from '../core/content/sitters';

export function fmt(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

// turn a generic tell line ("laughs at their own joke") into one about this sitter
export function personalize(line: string, sitterId: string): string {
  const he = sitterDef(sitterId).pronoun === 'he';
  return line
    .replace(/\btheir\b/g, he ? 'his' : 'her')
    .replace(/\bthey\b/g, he ? 'he' : 'she')
    .replace(/\bthemselves\b/g, he ? 'himself' : 'herself');
}

export function pct(x: number): string {
  return `${Math.round(x * 100)}%`;
}
