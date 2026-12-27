/** Validate user-facing API text before rendering it as plain text. */
export function readResponseMessage(data: unknown): string | undefined {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return undefined;
  const raw = (data as Record<string, unknown>).message;
  const message = typeof raw === 'string' ? raw.trim() : '';
  const hasControlCharacters = [...message].some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127);
  return message && message.length <= 500 && !hasControlCharacters ? message : undefined;
}
