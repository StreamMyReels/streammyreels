import type { MiddlewareHandler } from 'hono';

const LOCAL_ENDINGS = ['.localhost', '.local', '.lan', '.home.arpa'];

/**
 * Another website can make its own name lead to this server, and would then
 * count as the same site in a browser. So only names that nobody else can own
 * are answered, and those that the user allows.
 */
export function hostCheck(allowed = ''): MiddlewareHandler {
  const names = new Set(
    allowed.split(',').map((name) => name.trim().toLowerCase()),
  );
  return async (c, next) => {
    const { hostname } = new URL(c.req.url);
    if (!isLocal(hostname) && !names.has(hostname)) {
      const error = `This server does not answer to the name ${hostname}. If it is yours, add it to ALLOWED_HOSTS.`;
      return c.json({ error }, 403);
    }
    return await next();
  };
}

function isLocal(hostname: string): boolean {
  return (
    !hostname.includes('.') || // Also localhost and IPv6 addresses.
    /^[\d.]+$/.test(hostname) ||
    LOCAL_ENDINGS.some((ending) => hostname.endsWith(ending))
  );
}
