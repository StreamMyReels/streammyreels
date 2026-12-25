import type { Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { ZodType } from 'zod';

/** Reads the body of a request, or answers with what is wrong with it. */
export async function readJson<T>(
  c: Context,
  schema: ZodType<T>,
  problem: string,
): Promise<T> {
  const fail = (status: 400 | 415, error: string) =>
    new HTTPException(status, { res: c.json({ error }, status) });
  // Browsers ask before sending JSON to another site, so this also stops
  // other web pages from changing anything.
  if (!c.req.header('content-type')?.startsWith('application/json')) {
    throw fail(415, 'Send JSON');
  }
  const body = schema.safeParse(await c.req.json().catch(() => null));
  if (!body.success) throw fail(400, problem);
  return body.data;
}
