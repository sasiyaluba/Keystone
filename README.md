# Keystone

Keystone is a TypeScript backend demo for AI-assisted learning.

The frontend talks to the backend through HTTP. The backend stores learning state under `.keystone/<space_name>/`, routes each chat turn into one topic thread, maintains thread memory, and lets users distill a thread into KCard previews.

## Storage

```text
.keystone/
  <space_name>/
    meta.json
    raws/
      turns/
      resources/
    memories/
      threads/
    artifacts/
      drafts/
      kcards/
      previews/
```

`thread_memory` contains only:

- user questions
- tutor answer summaries

Raw turns and resources are kept separately.

## Environment

Runtime config is loaded from `.env` in the project root. Shell/process environment variables override values from `.env`.

```bash
OPENROUTER_API_KEY=...
KEYSTONE_DEFAULT_MODEL=openai/gpt-4.1-mini
KEYSTONE_OBSERVER_MODEL=openai/gpt-4.1-mini
KEYSTONE_TUTOR_MODEL=anthropic/claude-3.5-sonnet
KEYSTONE_DISTILLER_MODEL=openai/gpt-4.1
PADDLEOCR_API_URL=https://.../layout-parsing
PADDLEOCR_TOKEN=...
```

Use `.env.example` as a local template. The real `.env` file is ignored by Git.

## Development

```bash
npm install
npm test
npm run typecheck
npm run dev
```

## V1 Scope

- TypeScript backend only
- OpenCode SDK agent adapter
- OpenRouter provider config
- PaddleOCR synchronous PDF parsing module
- `.keystone` file store
- Basic unit tests without live agent calls

V1 does not include frontend implementation, CLI, vector search, database persistence, thread merge/split, or live agent tests.
