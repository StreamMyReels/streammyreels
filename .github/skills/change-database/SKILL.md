---
name: change-database
description: Change tables or columns for both SQLite and Postgres and generate migrations. Use for any database schema change.
---

1. Make the same change in `packages/db/src/sqlite.ts` and `packages/db/src/postgres.ts`.
2. Run `make migrations`.
3. Read only the new `.sql` files. Look for dropped or recreated tables, which lose data.
4. Run `make check ARGS=db`. It applies both sets of migrations and compares the resulting columns.
