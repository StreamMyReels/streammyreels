<img src="apps/docs/src/assets/logo.svg" alt="" width="120">

# StreamMyReels

[![CI](https://github.com/StreamMyReels/streammyreels/actions/workflows/ci.yml/badge.svg)](https://github.com/StreamMyReels/streammyreels/actions/workflows/ci.yml)
[![Documentation](https://img.shields.io/badge/docs-docs.streammyreels.com-d81b5a)](https://docs.streammyreels.com)
[![License](https://img.shields.io/github/license/StreamMyReels/streammyreels)](LICENSE)

A video library you run yourself. Paste a link, keep the video on your own disk, and play it in your
browser.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="apps/docs/src/assets/app-dark.png">
  <img src="apps/docs/src/assets/app-light.png" alt="The field for a link, above three videos with pictures and titles">
</picture>

- **Yours to keep**: videos are plain files on your own disk
- **Follow channels and playlists**: new videos arrive by themselves
- **Your own lists**: in any order, played one after the other
- **One container**: the web page, the server and the downloader start with one command
- **Many sites**: downloads are made by [yt-dlp](https://github.com/yt-dlp/yt-dlp)
- **Picks up again**: downloads wait in line, and start again after a restart

> **Early version.** There is no login, so keep it on your own machine.

## Start

```bash
git clone https://github.com/StreamMyReels/streammyreels.git
cd streammyreels
docker compose -f deploy/self-host/compose.yaml up --build -d
```

Open http://localhost:9000. Only download videos you have the right to.

Full documentation: **https://docs.streammyreels.com**

## Contribute

See [CONTRIBUTING.md](.github/CONTRIBUTING.md).

## License

[MIT](LICENSE)
