# syntax=docker/dockerfile:1
FROM node:26-alpine AS source
WORKDIR /app
COPY --parents package.json package-lock.json */*/package.json ./
RUN --mount=type=cache,target=/root/.npm \
  npm ci -w @streammyreels/docs --no-fund --no-audit --loglevel=error
# Development runs this stage, see deploy/dev.
# The settings and API pages come from the code.
COPY --parents LICENSE packages/shared apps/server/src/config.ts apps/docs ./

FROM source AS build
RUN npm run docs:build

FROM nginxinc/nginx-unprivileged:alpine-slim
COPY --from=build /app/apps/docs/dist /usr/share/nginx/html
