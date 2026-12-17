---
name: check
description: Verify a change with lint, typecheck and tests using little output. Use before finishing any code change or when asked to run checks or tests.
---

1. Run `make fix`, then `make check`.
2. On a failure, fix the first error shown. If it is unclear, `grep` the `.logs/` file named in the output; do not read it whole.
3. Re-run only the failing part: `make check ARGS=<workspace>`.
4. Finish with one full `make check`.
5. Stop after three failed attempts at the same error and report it.
