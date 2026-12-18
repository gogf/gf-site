.PHONY: build verify-ai
build:
	@cp versions.json versions.json.bak
	@trap 'mv versions.json.bak versions.json' EXIT; \
	cp versions.build.json versions.json && \
	yarn run build

# Verify AI Agent optimization artifacts in ./build (llms.txt, topic bundles,
# per-page .md mirrors, search-index.json, feeds, JSON-LD, Mermaid SSR, robots.txt).
verify-ai:
	node scripts/verify-ai-assets.js

.PHONY: examples
examples:
	./make-examples.sh

.PHONY: check
check:
	bash .github/workflows/consistency-check.sh

# Local docs server. `make dev` runs `yarn start` (zh-Hans) in the background.
# Pid and log are written under temp/, which is gitignored. Override via DEV_PORT=3001.
DEV_PORT ?= 3001
.PHONY: dev stop
dev:
	@DEV_PORT=$(DEV_PORT) bash scripts/dev-server.sh start

stop:
	@DEV_PORT=$(DEV_PORT) bash scripts/dev-server.sh stop
