---
applyTo: "apps/client/**"
---

# Client rules

- Expo changes every release. Check the major version of `expo` in `package.json` and read
  `https://docs.expo.dev/versions/v<major>.0.0/` for the API you need, not from memory.
- Add packages with `make run CMD="npx -w @streammyreels/client expo install <package>"`, so versions match the SDK.
- `ios/` and `android/` are generated. Configure native behavior in `app.json`.
- One codebase for iOS, Android and web: prefer Expo modules that support all three, and
  use a `.web.tsx` file where the web must differ.
- The server address is never hard-coded: users connect to their own server.
- Parse API responses with schemas from `@streammyreels/shared`.
- Menus, forms and questions open in a `Sheet` (or `ConfirmSheet`): clicking away always closes them.
- Names come in every language: show them with `Label`, and search with `simpleText`.
