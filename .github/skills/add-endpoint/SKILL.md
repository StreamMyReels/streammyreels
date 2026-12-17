---
name: add-endpoint
description: Add or change an API endpoint on the server and its use in the client. Use for any new route, request field or response field.
---

1. Read `.github/instructions/server.instructions.md`.
2. Add the request and response schemas and types to a file of their own in `packages/shared/src`, and export them in its `index.ts`.
3. Add the route in `apps/server/src/api`, and mount new route files in its `app.ts` above the `/api/*` 404 handler. Validate input with the schema; filter by owner.
4. Test success, invalid input and another owner's record in `apps/server/test/`, with `app.request()`.
5. If the client uses it, parse the response with the same schema.
6. Run `make check`.
