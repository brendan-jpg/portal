// lib/comments/mentions.ts
export function extractMentionHandles(body: string): string[] {
  const matches = body.match(/@([\w.-]+)/g) ?? [];
  const handles = matches.map((m) => m.slice(1).toLowerCase());
  return Array.from(new Set(handles));
}
