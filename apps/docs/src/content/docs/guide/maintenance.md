---
title: Update, back up, remove
description: Keep StreamMyReels current and your videos safe.
---

## Update

```bash
git pull
docker compose -f deploy/self-host/compose.yaml build --no-cache
docker compose -f deploy/self-host/compose.yaml up -d
```

`--no-cache` also gets the newest yt-dlp. Your videos stay, and the database is updated at the next
start. Back up first if the [changelog](/project/changelog/) mentions the database.

## Back up

Everything is in the `streammyreels_data` volume. Stop the app first, so the database is complete:

```bash
docker compose -f deploy/self-host/compose.yaml stop
docker run --rm -v streammyreels_data:/data busybox \
  tar czf - -C /data . > streammyreels.tar.gz
docker compose -f deploy/self-host/compose.yaml start
```

## Restore

This replaces files in the volume with those from the backup:

```bash
docker compose -f deploy/self-host/compose.yaml stop
docker run --rm -i -v streammyreels_data:/data busybox \
  tar xzf - -C /data < streammyreels.tar.gz
docker compose -f deploy/self-host/compose.yaml start
```

## Remove

```bash
docker compose -f deploy/self-host/compose.yaml down
```

This keeps your videos. Adding `--volumes` deletes them for good.
