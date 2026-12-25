---
title: Development
description: Run, change and test StreamMyReels.
---

You need [Docker](https://docs.docker.com/get-docker/) with Compose, `git`, `make`, `curl` and `tar`, on
Linux, macOS, or Windows with WSL. Everything else comes with `make setup`.

```bash
git clone https://github.com/StreamMyReels/streammyreels.git
cd streammyreels
make setup
```

`make setup` downloads Node.js in a fixed version, checks it, and puts it in
the `.tools` folder of the repository. Nothing is installed on your machine, and the `make` commands find
the tools by themselves. yt-dlp and ffmpeg are in the Docker images.

## Run it

Each command has its own ports, so all of them can run at the same time. `make help` lists them.

| Command           | What it runs                                  | Address                                  |
| ----------------- | --------------------------------------------- | ---------------------------------------- |
| `make up`         | The app and this site, as they are deployed   | `localhost:9000` and `localhost:9001`    |
| `make dev-app`    | The app with hot reload, and its API          | `localhost:9002` and `localhost:9003`    |
| `make dev-android` | The app on an Android phone or emulator      | `9005`, and the API on `9003`            |
| `make dev-ios`    | The app on an iPhone or simulator             | `9005`, and the API on `9003`            |
| `make dev-docs`   | This site with hot reload                     | `localhost:9004`                         |

With the `dev` commands, every change you save shows up at once. Stop them with Ctrl+C.

`make down` stops the containers. It keeps your videos. `make up` uses the same data as a
[self-hosted installation](/getting-started/installation/) on this machine.

:::caution
`make clean` starts over: it also deletes **all videos and the database**, the images and the build output.
Until the first release you need it when an update changes the database, and the app then says so in its log.
:::

To run a second copy beside the first, give it another name and other ports:

```bash
make up STACK=test PORT_BASE=9100
```

For the iOS and Android apps you also need Xcode or Android Studio.

## Before a pull request

```bash
make fix     # format
make check   # lint, check types and test what changed
```

`make check ARGS=--all` checks everything, as CI does. Full output is in `.logs`.

## How the code is organized

- A file has at most 300 lines, and one class, enum, exported type or component.
- Folders group code by topic. Other folders import from their `index.ts`, which exports only what is used
  outside.
- Code that manages state is a class. Everything else is a function, and the client keeps state in hooks.
- Parts that can be swapped, such as the storage or the downloader, are behind an interface.

`make check` tests the first two.

## Change the database

Make the same change in `packages/db/src/sqlite.ts` and `packages/db/src/postgres.ts`, then
generate the migrations:

```bash
make migrations
```

The tests run every migration and query on both databases.

## Change this site

`make dev-docs` shows it while you write. `make check-docs` also finds broken links.

The [settings](/reference/settings/) and [API](/reference/api/) tables come from the code. Change the
`.describe()` text there.

## Work with coding agents

[copilot-instructions.md](https://github.com/StreamMyReels/streammyreels/blob/master/.github/copilot-instructions.md) has the rules for
people and agents. Detailed rules are in `.github/instructions`, and step-by-step tasks in
`.github/skills`. They are in GitHub Copilot's format, and Claude Code reads the same files.

## On a phone

`make dev-android` and `make dev-ios` show a code. Install Expo Go on a phone in the same network and
scan it. With a running Android emulator, or with Xcode on a Mac, the app opens there instead.

The API then accepts connections from your whole network, with no login, until you run `make down`. If
the phone cannot connect, name this machine's address: `make dev-ios PHONE_HOST=192.168.1.20`.
