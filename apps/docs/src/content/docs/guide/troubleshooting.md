---
title: Troubleshooting
description: Fix failed downloads and other problems.
---

## A download fails

The list shows the reason yt-dlp gave. Video sites change often, so first get the newest yt-dlp by
[updating](/guide/maintenance/#update). Then remove the download and add the link again.

Videos that need you to be signed in are not supported yet.

## "The download is not complete" or "damaged"

After each download, the app checks that the file has a picture or sound, is as long as the site
says, and plays at its start, middle and end. A file that fails is deleted. Remove the download and
add the link again.

## A video is ready but does not play

Some sites only offer formats your browser cannot play. Try another browser.

## "Cannot reach the server"

Check that the app is running, and read its log:

```bash
docker compose -f deploy/self-host/compose.yaml ps
docker compose -f deploy/self-host/compose.yaml logs --tail 50
```

Each log line is JSON with a time, a message and details, such as the id and error of a failed
download.

## The app cannot write to my folder

The app runs as user 1000. Give that user the folder:

```bash
sudo chown -R 1000 /path/to/videos
```

On systems with SELinux, such as Fedora, also add `:Z` to the folder in the compose file:
`/path/to/videos:/data:Z`.

## Report a problem

[Open an issue](https://github.com/StreamMyReels/streammyreels/issues) with the last log lines.
Remove links you want to keep private.
