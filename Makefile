# Another STACK and PORT_BASE run a second copy beside the first one:
#   make up STACK=test PORT_BASE=9100
STACK ?= streammyreels
PORT_BASE ?= 9000

port = $(shell expr $(PORT_BASE) + $(1))
export APP_PORT := $(call port,0)
export DOCS_PORT := $(call port,1)
export DEV_APP_PORT := $(call port,2)
export DEV_API_PORT := $(call port,3)
export DEV_DOCS_PORT := $(call port,4)
export DEV_PHONE_PORT := $(call port,5)

# "make setup" puts the tools here; nothing is installed on the machine.
TOOLS := $(CURDIR)/.tools
export PATH := $(TOOLS)/node/bin:$(PATH)
export npm_config_update_notifier := false
PACKAGES := node_modules/.package-lock.json

# Without build records, the same content always gives the same image.
export BUILDX_NO_DEFAULT_ATTESTATIONS := 1

COMPOSE := docker compose -p $(STACK) -f deploy/compose.yaml
DEV := docker compose -p $(STACK)-dev -f deploy/dev/compose.yaml

.PHONY: help setup check check-docs fix migrations run up down clean dev-app dev-docs dev-android dev-ios

help:
	@echo "make setup          get the development tools into this folder"
	@echo "make check          lint, typecheck and test what changed; ARGS=--all for everything"
	@echo "make check-docs     build the documentation and find broken links"
	@echo "make fix            format the code and fix what can be fixed"
	@echo "make migrations     generate database migrations after a schema change"
	@echo "make run CMD=...    run any command with the tools of this folder"
	@echo "make up             run the app ($(APP_PORT)) and the documentation ($(DOCS_PORT))"
	@echo "make down           stop them"
	@echo "make clean          start over: also delete the videos, database, images and build output"
	@echo "make dev-app        develop the app ($(DEV_APP_PORT), API $(DEV_API_PORT)) with hot reload"
	@echo "make dev-android    develop the app on an Android phone or emulator"
	@echo "make dev-ios        develop the app on an iPhone or simulator"
	@echo "make dev-docs       develop the documentation ($(DEV_DOCS_PORT)) with hot reload"

setup: $(PACKAGES)

$(TOOLS)/.ready: .github/scripts/setup.sh
	@.github/scripts/setup.sh
	@touch $@

$(PACKAGES): $(TOOLS)/.ready package-lock.json
	@npm ci --no-fund --no-audit --loglevel=error
	@touch $@

check: $(PACKAGES)
	@npm run -s check -- $(ARGS)

fix: $(PACKAGES)
	@npm run -s fix

check-docs: $(PACKAGES)
	@mkdir -p .logs
	@npm run -s docs:build > .logs/docs.log 2>&1 || { tail -30 .logs/docs.log; exit 1; }
	@echo "ok    docs"

migrations: $(PACKAGES)
	@npm run -s generate -w @streammyreels/db

run: $(PACKAGES)
	@$(CMD)

up:
	$(COMPOSE) up --build --detach --wait
	@echo "App:  http://localhost:$(APP_PORT)"
	@echo "Docs: http://localhost:$(DOCS_PORT)"

down:
	$(COMPOSE) down --remove-orphans
	$(DEV) --profile '*' down --remove-orphans

clean: down
	$(COMPOSE) down --volumes --rmi local
	$(DEV) --profile '*' down --volumes --rmi local
	rm -rf .logs apps/*/dist apps/docs/.astro apps/client/.expo

dev-app:
	@echo "App: http://localhost:$(DEV_APP_PORT)"
	$(DEV) --profile app up --build --watch

dev-docs:
	@echo "Docs: http://localhost:$(DEV_DOCS_PORT)"
	$(DEV) --profile docs up --build --watch

# Phones reach the server through the network, so it listens there too.
dev-android dev-ios: export DEV_API_HOST := 0.0.0.0
dev-android dev-ios: dev-%: $(PACKAGES)
	$(DEV) --profile app up --build --detach --wait server
	@node .github/scripts/dev-phone.mjs $*
