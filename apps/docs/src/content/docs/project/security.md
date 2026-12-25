---
title: Security
description: What protects your machine, and what does not yet.
---

## Keep it on your own machine

There is no login. Anyone who can reach the app can add, watch and delete videos. The compose file
only accepts connections from the same machine. Do not change that, and do not put the app behind a
public address.

## What is in place

- **Links are checked.** Only `http://` and `https://` links are accepted, and yt-dlp receives them
  in a way that cannot be read as an option.
- **No shell.** yt-dlp is started directly, so a link cannot run commands.
- **File names are ours.** Paths are made from ids, never from a title or a link.
- **Other websites cannot change anything.** The API only accepts JSON, which browsers do not send to
  another site without asking first.
- **Other websites cannot pose as the app.** It only answers to IP addresses, local names such as
  `localhost` or `nas.local`, and the names you allow with
  [`ALLOWED_HOSTS`](/reference/settings/).
- **No administrator rights.** The container runs as an ordinary user.

## What to know

- The app opens the links you give it, including addresses in your own network.
- yt-dlp reads data from websites. Keep it current by [updating](/guide/maintenance/#update).

## Report a vulnerability

Please do not open a public issue.
[Report it privately](https://github.com/StreamMyReels/streammyreels/security/advisories/new)
instead.
