/**
 * Escapes the characters that LIKE reads as wildcards (`%`, `_`) and its
 * escape character (`\`, the default of PostgreSQL), so that a LIKE pattern
 * matches the text of a request as written. Bind the result: never put it
 * into the SQL text.
 *
 * @param text the text of the request
 */
export default function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, '\\$&');
}
