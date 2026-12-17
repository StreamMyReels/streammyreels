---
applyTo: "deploy/**,.github/workflows/**"
---

# Deployment rules

- Each image has its own folder in `deploy/images`, with a `Dockerfile` and `Dockerfile.dockerignore`.
- Keep images minimal: Alpine, with only what runs. No package managers or build tools.
- The app is one image; all its settings come from environment variables.
- `deploy/self-host` runs the app alone. `deploy/compose.yaml` adds the rest, and `make up` uses it.
- Self-hosting must work with `docker compose up` and no other service.
- The app logs to stdout and nothing else. Collecting logs is up to each deployment.
- The image runs as a non-root user. Mutable data lives in `/data`.
- CI runs the same script as `make check ARGS=--all`; add checks to that script, not to the workflow.
- Ports are counted up from `PORT_BASE` in the `Makefile`. A new endpoint gets the next one, and only
  listens on 127.0.0.1.
