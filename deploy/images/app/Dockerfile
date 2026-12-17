# syntax=docker/dockerfile:1
# The final image holds only what runs: no npm, pip or build tools.
# Layers go from what changes least to what changes most, and packages are
# installed before the code is copied, so a code change rebuilds little.
FROM node:26-alpine AS node

FROM node AS packages
WORKDIR /app
COPY --parents package.json package-lock.json */*/package.json ./

# Development runs this stage, see deploy/dev.
FROM packages AS client
RUN --mount=type=cache,target=/root/.npm \
  npm ci -w @streammyreels/client --no-fund --no-audit --loglevel=error
COPY packages packages
COPY apps/client apps/client

FROM client AS build
RUN npm run build:web -w @streammyreels/client

FROM packages AS deps
RUN --mount=type=cache,target=/root/.npm \
  npm ci --omit=dev --omit=peer --omit=optional -w @streammyreels/server \
  --no-fund --no-audit --loglevel=error

FROM alpine:3.23 AS base
RUN apk add --no-cache ffmpeg libatomic libstdc++ python3

# Video sites change often: rebuild with --no-cache to get the newest yt-dlp.
FROM base AS yt-dlp
RUN python3 -m venv /opt/yt-dlp \
  && /opt/yt-dlp/bin/pip install -q --no-cache-dir "yt-dlp[default]" \
  && /opt/yt-dlp/bin/pip uninstall -qy pip

# Development runs this stage too.
FROM base AS server
WORKDIR /app
RUN adduser -D -u 1000 app && mkdir /data && chown app:app /data
ENV NODE_ENV=production PORT=8080 DATA_DIR=/data \
  YT_DLP_PATH=/opt/yt-dlp/bin/yt-dlp
COPY --from=node /usr/local/bin/node /usr/local/bin/
COPY --from=yt-dlp /opt/yt-dlp /opt/yt-dlp
COPY --from=deps /app/node_modules node_modules
COPY packages packages
COPY apps/server apps/server
USER app
EXPOSE 8080
HEALTHCHECK --interval=30s --start-period=20s --start-interval=1s \
  CMD wget -qO- "http://127.0.0.1:$PORT/api/health" || exit 1
CMD ["node", "apps/server/src/main.ts"]

FROM server
ENV WEB_DIR=/app/web
COPY --from=build /app/apps/client/dist web
