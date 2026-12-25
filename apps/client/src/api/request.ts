// Empty means same origin: the server also serves the web build.
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? '';

/** Asks the server, and fails with the reason that it gives. */
export async function request(
  method: string,
  path: string,
  body?: unknown,
): Promise<Response> {
  const res = await fetch(`${API_URL}/api${path}`, {
    method,
    ...(body !== undefined && {
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  });
  if (!res.ok) {
    const answer = await res.json().catch(() => null);
    throw new Error(answer?.error ?? `The server answered ${res.status}`);
  }
  return res;
}
