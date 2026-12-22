.PHONY: build build-lite verify-ai
build:
	@cp versions.json versions.json.bak
	@trap 'mv versions.json.bak versions.json' EXIT; \
	cp versions.build.json versions.json && \
	yarn run build

# Lite build: one or both locales, one version per branch.
# Usage: make build-lite LOCALE=zh|en|zh-en VERSION=current|<archived version>
build-lite:
	@case "$(LOCALE)" in zh|en|zh-en) ;; *) echo "LOCALE must be zh, en or zh-en"; exit 1 ;; esac
	@test -n "$(VERSION)" || { echo "VERSION is required"; exit 1; }
	cp versions.json versions.json.bak
	@trap 'mv versions.json.bak versions.json' EXIT; \
	if [ "$(VERSION)" = "current" ]; then \
	  printf '[]\n' > versions.json; \
	else \
	  printf '["%s"]\n' "$(VERSION)" > versions.json; \
	fi; \
	GF_SITE_LITE=1 GF_SITE_LOCALE="$(LOCALE)" GF_SITE_VERSION="$(VERSION)" yarn run build

# Verify AI Agent optimization artifacts in ./build (llms.txt, per-column .llms.txt,
# per-page .md mirrors, search-index.json, search-data/, feeds, JSON-LD, Mermaid SSR, robots.txt).
verify-ai:
	node scripts/verify-ai-assets.js

.PHONY: sync-search check-search
# AI-assisted curation for src/data/search-lexicon.json [tool|t=claude|codex] [model|m=<model>]
sync-search:
	@AI_TOOL="$(strip $(or $(tool),$(t),claude))"; \
	AI_MODEL="$(strip $(or $(model),$(m)))"; \
	if [ "$$AI_TOOL" = "codex" ] && [ -z "$$AI_MODEL" ]; then \
		AI_MODEL="gpt-5.4"; \
	fi; \
	if [ -n "$$AI_MODEL" ]; then \
		node scripts/sync-search-lexicon.js --ai --tool "$$AI_TOOL" --model "$$AI_MODEL"; \
	else \
		node scripts/sync-search-lexicon.js --ai --tool "$$AI_TOOL"; \
	fi

check-search:
	node scripts/sync-search-lexicon.js --check

.PHONY: examples
examples:
	./make-examples.sh

.PHONY: check
check:
	bash .github/workflows/consistency-check.sh

# Local docs server. `make dev` stops any existing instance and starts `yarn start` (zh-Hans) in the background.
# Pid and log are written under temp/, which is gitignored. Override via DEV_PORT=3001.
DEV_PORT ?= 3001
.PHONY: dev stop
dev:
	@DEV_PORT=$(DEV_PORT) bash scripts/dev-server.sh restart

stop:
	@DEV_PORT=$(DEV_PORT) bash scripts/dev-server.sh stop

# Foreground docs server for local preview. Ctrl+C stops it.
# Usage: make run [LOCALE=zh-Hans|en] [DEV_PORT=3001]
LOCALE ?= zh-Hans
.PHONY: run
run:
	@echo "docs: http://localhost:$(DEV_PORT) (locale $(LOCALE))"
	NODE_OPTIONS=--max-old-space-size=8192 yarn docusaurus start --locale $(LOCALE) --port $(DEV_PORT) --no-open
