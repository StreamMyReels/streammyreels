---
applyTo: "apps/docs/**"
---

# Documentation rules

- Pages are in `src/content/docs`. A new page also needs an entry in the sidebar in `astro.config.mjs`.
- Update the pages when behavior changes, and add a line to `project/changelog.md`.
- Settings and API fields come from the `.describe()` texts in `apps/server/src/config.ts` and
  `packages/shared`. Never copy them into a page.
- Link to other pages from the root with a trailing slash, as in `/guide/configure/`.
- Write for people who run the app, in short sentences. Only describe what works today.
- Colors come from Starlight's CSS variables, so every picture and diagram works in both themes.
