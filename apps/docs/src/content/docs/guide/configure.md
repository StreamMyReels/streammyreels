---
title: Configure
description: Change the port, the video folder and other settings.
---

You configure StreamMyReels in `deploy/self-host/compose.yaml`. After a change, apply it with:

```bash
docker compose -f deploy/self-host/compose.yaml up -d
```

## Change a setting

Add it under `environment`. [Settings](/reference/settings/) lists them all.

```yaml {3-4}
services:
  app:
    environment:
      MAX_CONCURRENT_DOWNLOADS: 4
```

## Use another port

Put the port in a file named `.env` in `deploy/self-host`:

```ini
APP_PORT=8000
```

:::caution
`127.0.0.1` in the compose file keeps the app on this machine. Leave it in place: anyone who can reach the app can add
and delete videos.
:::

## Store videos in a folder

Replace the `data` volume with a folder that user 1000 can write to:

```yaml
volumes:
  - /path/to/videos:/data
```

The folder then holds:

| Path               | What                                         |
| ------------------ | -------------------------------------------- |
| `videos/`          | Finished videos and thumbnails, by id        |
| `streammyreels.db` | The list of downloads                        |
| `tmp/`             | Unfinished downloads, emptied at every start |
