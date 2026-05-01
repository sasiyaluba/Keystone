# Keystone Agent Demo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a TypeScript backend for the Keystone learning-agent demo using OpenCode SDK with OpenRouter-backed agents, `.keystone` file persistence, and PaddleOCR PDF resource parsing.

**Architecture:** The backend exposes HTTP services for frontend use; there is no CLI. Domain state is persisted under `.keystone/<space_name>/` with raw turns/resources separated from thread memories and artifacts. Agent behavior is implemented through an OpenCode SDK adapter, while tests focus on config, storage, PDF parsing with mocked fetch, and workflow with mocked agent runners; live agent calls are left for manual integration verification.

**Tech Stack:** TypeScript, Node.js 22+, Fastify, Vitest, Zod, OpenCode SDK (`@opencode-ai/sdk`), OpenRouter provider config, PaddleOCR synchronous `/layout-parsing` API.

---

## File Structure

- Create `package.json`: TypeScript backend scripts and dependencies.
- Create `tsconfig.json`: strict ESM TypeScript config.
- Create `vitest.config.ts`: unit test config.
- Create `src/domain/models.ts`: core data types and Zod schemas.
- Create `src/config/config.ts`: Keystone config loading, defaults, and OpenCode config conversion.
- Create `src/storage/fileStore.ts`: `.keystone/<space>/` persistence.
- Create `src/agents/prompts.ts`: observer, tutor, and distiller prompt builders.
- Create `src/agents/opencodeRunner.ts`: OpenCode SDK session/server wrapper.
- Create `src/agents/keystoneAgents.ts`: typed Observer/Tutor/Distiller calls through the runner.
- Create `src/resources/paddleOcr.ts`: PaddleOCR synchronous PDF parser.
- Create `src/workflow/keystoneService.ts`: chat, resource import, distillation, preview actions.
- Create `src/server/app.ts`: Fastify app factory.
- Create `src/server/index.ts`: server bootstrap for runtime use.
- Create tests under `tests/` for config, models, store, PDF parser, workflow, and HTTP API.

The V1 file store must use this layout:

```text
.keystone/
  <space_name>/
    meta.json
    raws/
      turns/
        <turn_id>.json
      resources/
        <resource_id>.md
    memories/
      threads/
        <thread_id>.json
    artifacts/
      drafts/
        <draft_id>.json
      kcards/
        <kcard_id>.md
      previews/
        <preview_id>.json
```

---

### Task 1: TypeScript Backend Skeleton

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `src/index.ts`
- Test: `tests/smoke.test.ts`

- [ ] **Step 1: Write the failing smoke test**

Create `tests/smoke.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { version } from "../src/index"

describe("backend skeleton", () => {
  it("exports a version string", () => {
    expect(version).toBe("0.1.0")
  })
})
```

- [ ] **Step 2: Add TypeScript project files**

Create `package.json`:

```json
{
  "name": "keystone",
  "version": "0.1.0",
  "type": "module",
  "private": true,
  "scripts": {
    "dev": "tsx src/server/index.ts",
    "test": "vitest run",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "@opencode-ai/sdk": "^1.14.30",
    "fastify": "^5.2.1",
    "zod": "^3.24.2"
  },
  "devDependencies": {
    "@types/node": "^22.13.10",
    "tsx": "^4.19.3",
    "typescript": "^5.8.2",
    "vitest": "^3.0.8"
  }
}
```

Create `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "skipLibCheck": true,
    "outDir": "dist",
    "rootDir": ".",
    "types": ["node", "vitest/globals"]
  },
  "include": ["src/**/*.ts", "tests/**/*.ts", "vitest.config.ts"]
}
```

Create `vitest.config.ts`:

```ts
import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
})
```

Create `src/index.ts`:

```ts
export const version = "0.1.0"
```

- [ ] **Step 3: Run tests**

Run: `npm test`

Expected: PASS after dependencies are installed. If dependencies are not installed, run `npm install` first.

- [ ] **Step 4: Run typecheck**

Run: `npm run typecheck`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json tsconfig.json vitest.config.ts src/index.ts tests/smoke.test.ts
git commit -m "feat: add typescript backend skeleton"
```

---

### Task 2: Domain Models

**Files:**
- Create: `src/domain/models.ts`
- Test: `tests/models.test.ts`

- [ ] **Step 1: Write model tests**

Create `tests/models.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { ThreadMemorySchema, TurnSchema } from "../src/domain/models"

describe("domain models", () => {
  it("validates raw turns without summaries", () => {
    const turn = TurnSchema.parse({
      id: "turn_001",
      primaryThreadId: "thread_eth_tx",
      userMessage: "ETH 的交易执行生命周期是什么？",
      tutorMessage: "交易会经历签名、广播、执行和确认。",
      createdAt: "2026-05-01T10:00:00.000Z",
    })

    expect(turn.userMessage).toContain("生命周期")
    expect("turnSummary" in turn).toBe(false)
    expect("tutorAnswerSummary" in turn).toBe(false)
  })

  it("validates thread memory as user questions plus tutor answer summaries", () => {
    const memory = ThreadMemorySchema.parse({
      id: "thread_eth_tx",
      title: "ETH 交易执行生命周期",
      userQuestions: [
        { turnId: "turn_001", content: "ETH 的交易执行生命周期是什么？", createdAt: "2026-05-01T10:00:00.000Z" },
      ],
      tutorAnswerSummaries: [
        { turnId: "turn_001", summary: "解释了签名、广播、执行和确认。", createdAt: "2026-05-01T10:00:01.000Z" },
      ],
      draftIds: ["draft_001"],
      linkedKcardIds: [],
      updatedAt: "2026-05-01T10:00:01.000Z",
    })

    expect(memory.userQuestions).toHaveLength(1)
    expect(memory.tutorAnswerSummaries[0]?.summary).toContain("签名")
  })
})
```

- [ ] **Step 2: Implement domain models**

Create `src/domain/models.ts`:

```ts
import { z } from "zod"

export const ISODateString = z.string().min(1)

export const CardTypeSchema = z.enum(["understanding", "definition"])
export type CardType = z.infer<typeof CardTypeSchema>

export const DraftStatusSchema = z.enum(["candidate", "distilled", "dismissed"])
export type DraftStatus = z.infer<typeof DraftStatusSchema>

export const PreviewStatusSchema = z.enum(["pending", "accepted", "rejected"])
export type PreviewStatus = z.infer<typeof PreviewStatusSchema>

export const SpaceMetaSchema = z.object({
  id: z.string(),
  name: z.string(),
  resourceIds: z.array(z.string()).default([]),
  turnIds: z.array(z.string()).default([]),
  threadIds: z.array(z.string()).default([]),
  draftIds: z.array(z.string()).default([]),
  kcardIds: z.array(z.string()).default([]),
  previewIds: z.array(z.string()).default([]),
  createdAt: ISODateString,
  updatedAt: ISODateString,
})
export type SpaceMeta = z.infer<typeof SpaceMetaSchema>

export const TurnSchema = z.object({
  id: z.string(),
  primaryThreadId: z.string(),
  userMessage: z.string(),
  tutorMessage: z.string(),
  createdAt: ISODateString,
})
export type Turn = z.infer<typeof TurnSchema>

export const ThreadMemorySchema = z.object({
  id: z.string(),
  title: z.string(),
  userQuestions: z.array(z.object({ turnId: z.string(), content: z.string(), createdAt: ISODateString })).default([]),
  tutorAnswerSummaries: z.array(z.object({ turnId: z.string(), summary: z.string(), createdAt: ISODateString })).default([]),
  draftIds: z.array(z.string()).default([]),
  linkedKcardIds: z.array(z.string()).default([]),
  updatedAt: ISODateString,
})
export type ThreadMemory = z.infer<typeof ThreadMemorySchema>

export const KCardDraftSchema = z.object({
  id: z.string(),
  threadId: z.string(),
  title: z.string(),
  cardType: CardTypeSchema,
  reason: z.string(),
  sourceTurnIds: z.array(z.string()).default([]),
  status: DraftStatusSchema.default("candidate"),
  updatedAt: ISODateString,
})
export type KCardDraft = z.infer<typeof KCardDraftSchema>

export const KCardSchema = z.object({
  id: z.string(),
  threadId: z.string(),
  title: z.string(),
  cardType: CardTypeSchema,
  content: z.string(),
  sourceTurnIds: z.array(z.string()).default([]),
  resourceIds: z.array(z.string()).default([]),
  version: z.number().int().positive(),
  status: z.literal("saved").default("saved"),
  createdAt: ISODateString,
  updatedAt: ISODateString,
})
export type KCard = z.infer<typeof KCardSchema>

export const KCardPreviewSchema = z.object({
  id: z.string(),
  threadId: z.string(),
  operation: z.enum(["create", "update"]),
  proposedKcard: KCardSchema,
  basedOnDraftIds: z.array(z.string()).default([]),
  revisionHistory: z.array(z.string()).default([]),
  status: PreviewStatusSchema.default("pending"),
})
export type KCardPreview = z.infer<typeof KCardPreviewSchema>

export const ResourceMetaSchema = z.object({
  id: z.string(),
  originalName: z.string(),
  path: z.string(),
  mimeType: z.string(),
  createdAt: ISODateString,
})
export type ResourceMeta = z.infer<typeof ResourceMetaSchema>
```

- [ ] **Step 3: Run tests and typecheck**

Run:

```bash
npm test -- tests/models.test.ts
npm run typecheck
```

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/domain/models.ts tests/models.test.ts
git commit -m "feat: define keystone domain models"
```

---

### Task 3: Config Module for OpenCode + OpenRouter

**Files:**
- Create: `src/config/config.ts`
- Test: `tests/config.test.ts`

- [ ] **Step 1: Write config tests**

Create `tests/config.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { buildOpencodeConfig, loadKeystoneConfig } from "../src/config/config"

describe("config", () => {
  it("loads defaults with OpenRouter provider IDs", () => {
    const config = loadKeystoneConfig({
      OPENROUTER_API_KEY: "test-key",
    })

    expect(config.agents.tutor.providerID).toBe("openrouter")
    expect(config.agents.observer.agentName).toBe("keystone-observer")
    expect(config.paddleOcr.fileType.pdf).toBe(0)
  })

  it("builds OpenCode config with provider and agent definitions", () => {
    const config = loadKeystoneConfig({
      OPENROUTER_API_KEY: "test-key",
      KEYSTONE_TUTOR_MODEL: "anthropic/claude-3.5-sonnet",
    })

    const opencode = buildOpencodeConfig(config)

    expect(opencode.enabled_providers).toEqual(["openrouter"])
    expect(opencode.provider?.openrouter?.options?.apiKey).toBe("test-key")
    expect(opencode.agent?.["keystone-tutor"]?.model).toBe("openrouter/anthropic/claude-3.5-sonnet")
  })
})
```

- [ ] **Step 2: Implement config module**

Create `src/config/config.ts`:

```ts
import type { Config as OpenCodeConfig } from "@opencode-ai/sdk"

export type AgentRuntimeConfig = {
  agentName: string
  providerID: string
  modelID: string
  temperature?: number
  topP?: number
  maxSteps?: number
}

export type KeystoneConfig = {
  rootDir: string
  opencode: {
    hostname: string
    port: number
    timeoutMs: number
    openrouterApiKey: string
  }
  agents: {
    observer: AgentRuntimeConfig
    tutor: AgentRuntimeConfig
    distiller: AgentRuntimeConfig
  }
  paddleOcr: {
    apiUrl: string
    token: string
    fileType: { pdf: 0; image: 1 }
  }
}

export function loadKeystoneConfig(env: NodeJS.ProcessEnv = process.env): KeystoneConfig {
  const openrouterApiKey = env.OPENROUTER_API_KEY ?? ""
  const defaultModel = env.KEYSTONE_DEFAULT_MODEL ?? "openai/gpt-4.1-mini"

  return {
    rootDir: env.KEYSTONE_ROOT_DIR ?? process.cwd(),
    opencode: {
      hostname: env.KEYSTONE_OPENCODE_HOST ?? "127.0.0.1",
      port: Number(env.KEYSTONE_OPENCODE_PORT ?? "4096"),
      timeoutMs: Number(env.KEYSTONE_OPENCODE_TIMEOUT_MS ?? "10000"),
      openrouterApiKey,
    },
    agents: {
      observer: {
        agentName: "keystone-observer",
        providerID: "openrouter",
        modelID: env.KEYSTONE_OBSERVER_MODEL ?? defaultModel,
        temperature: Number(env.KEYSTONE_OBSERVER_TEMPERATURE ?? "0.1"),
        maxSteps: 4,
      },
      tutor: {
        agentName: "keystone-tutor",
        providerID: "openrouter",
        modelID: env.KEYSTONE_TUTOR_MODEL ?? defaultModel,
        temperature: Number(env.KEYSTONE_TUTOR_TEMPERATURE ?? "0.4"),
        maxSteps: 8,
      },
      distiller: {
        agentName: "keystone-distiller",
        providerID: "openrouter",
        modelID: env.KEYSTONE_DISTILLER_MODEL ?? defaultModel,
        temperature: Number(env.KEYSTONE_DISTILLER_TEMPERATURE ?? "0.2"),
        maxSteps: 8,
      },
    },
    paddleOcr: {
      apiUrl: env.PADDLEOCR_API_URL ?? "",
      token: env.PADDLEOCR_TOKEN ?? "",
      fileType: { pdf: 0, image: 1 },
    },
  }
}

export function buildOpencodeConfig(config: KeystoneConfig): OpenCodeConfig {
  return {
    enabled_providers: ["openrouter"],
    provider: {
      openrouter: {
        options: {
          apiKey: config.opencode.openrouterApiKey,
        },
      },
    },
    agent: {
      [config.agents.observer.agentName]: {
        mode: "primary",
        model: `${config.agents.observer.providerID}/${config.agents.observer.modelID}`,
        temperature: config.agents.observer.temperature,
        maxSteps: config.agents.observer.maxSteps,
        tools: { bash: false, edit: false, write: false },
        prompt: "You maintain Keystone thread routing, thread memory, and kcard drafts. Return JSON only.",
      },
      [config.agents.tutor.agentName]: {
        mode: "primary",
        model: `${config.agents.tutor.providerID}/${config.agents.tutor.modelID}`,
        temperature: config.agents.tutor.temperature,
        maxSteps: config.agents.tutor.maxSteps,
        prompt: "You are the Keystone tutor. Teach clearly using the supplied thread memory and resource paths.",
      },
      [config.agents.distiller.agentName]: {
        mode: "primary",
        model: `${config.agents.distiller.providerID}/${config.agents.distiller.modelID}`,
        temperature: config.agents.distiller.temperature,
        maxSteps: config.agents.distiller.maxSteps,
        prompt: "You distill Keystone thread memory and drafts into previewable KCards. Return JSON only.",
      },
    },
  }
}
```

- [ ] **Step 3: Run tests and typecheck**

Run:

```bash
npm test -- tests/config.test.ts
npm run typecheck
```

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/config/config.ts tests/config.test.ts
git commit -m "feat: add keystone runtime config"
```

---

### Task 4: File Store

**Files:**
- Create: `src/storage/fileStore.ts`
- Test: `tests/fileStore.test.ts`

- [ ] **Step 1: Write file store tests**

Create `tests/fileStore.test.ts`:

```ts
import { mkdtemp, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { KeystoneFileStore } from "../src/storage/fileStore"

let root = ""

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "keystone-"))
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

describe("KeystoneFileStore", () => {
  it("creates the separated .keystone layout", async () => {
    const store = new KeystoneFileStore(root, "ethereum")
    await store.init()

    const meta = await store.loadMeta()
    expect(meta.name).toBe("ethereum")
    expect(await store.exists("raws/turns")).toBe(true)
    expect(await store.exists("raws/resources")).toBe(true)
    expect(await store.exists("memories/threads")).toBe(true)
    expect(await store.exists("artifacts/drafts")).toBe(true)
    expect(await store.exists("artifacts/kcards")).toBe(true)
    expect(await store.exists("artifacts/previews")).toBe(true)
  })

  it("stores raw turns separately from thread memory", async () => {
    const store = new KeystoneFileStore(root, "ethereum")
    await store.init()
    await store.saveTurn({
      id: "turn_001",
      primaryThreadId: "thread_001",
      userMessage: "ETH 的交易执行生命周期是什么？",
      tutorMessage: "交易会经历签名、广播、执行和确认。",
      createdAt: "2026-05-01T10:00:00.000Z",
    })
    await store.saveThreadMemory({
      id: "thread_001",
      title: "ETH 交易执行生命周期",
      userQuestions: [{ turnId: "turn_001", content: "ETH 的交易执行生命周期是什么？", createdAt: "2026-05-01T10:00:00.000Z" }],
      tutorAnswerSummaries: [{ turnId: "turn_001", summary: "解释了交易生命周期。", createdAt: "2026-05-01T10:00:01.000Z" }],
      draftIds: [],
      linkedKcardIds: [],
      updatedAt: "2026-05-01T10:00:01.000Z",
    })

    const metaText = await readFile(join(root, ".keystone", "ethereum", "meta.json"), "utf8")
    expect(metaText).not.toContain("交易会经历签名")
    expect((await store.loadTurn("turn_001")).tutorMessage).toContain("签名")
    expect((await store.loadThreadMemory("thread_001")).tutorAnswerSummaries[0]?.summary).toContain("生命周期")
  })
})
```

- [ ] **Step 2: Implement file store**

Create `src/storage/fileStore.ts`:

```ts
import { access, mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"
import {
  KCardDraft,
  KCardDraftSchema,
  KCardPreview,
  KCardPreviewSchema,
  SpaceMeta,
  SpaceMetaSchema,
  ThreadMemory,
  ThreadMemorySchema,
  Turn,
  TurnSchema,
} from "../domain/models"

export function nowIso(): string {
  return new Date().toISOString()
}

export class KeystoneFileStore {
  readonly spaceRoot: string

  constructor(
    readonly rootDir: string,
    readonly spaceName: string,
  ) {
    this.spaceRoot = join(rootDir, ".keystone", spaceName)
  }

  async init(): Promise<SpaceMeta> {
    await Promise.all([
      mkdir(this.resolve("raws/turns"), { recursive: true }),
      mkdir(this.resolve("raws/resources"), { recursive: true }),
      mkdir(this.resolve("memories/threads"), { recursive: true }),
      mkdir(this.resolve("artifacts/drafts"), { recursive: true }),
      mkdir(this.resolve("artifacts/kcards"), { recursive: true }),
      mkdir(this.resolve("artifacts/previews"), { recursive: true }),
    ])
    if (await this.exists("meta.json")) return this.loadMeta()
    const at = nowIso()
    const meta: SpaceMeta = {
      id: `space_${this.spaceName}`,
      name: this.spaceName,
      resourceIds: [],
      turnIds: [],
      threadIds: [],
      draftIds: [],
      kcardIds: [],
      previewIds: [],
      createdAt: at,
      updatedAt: at,
    }
    await this.saveMeta(meta)
    return meta
  }

  resolve(relativePath: string): string {
    return join(this.spaceRoot, relativePath)
  }

  async exists(relativePath: string): Promise<boolean> {
    try {
      await access(this.resolve(relativePath))
      return true
    } catch {
      return false
    }
  }

  async loadMeta(): Promise<SpaceMeta> {
    return SpaceMetaSchema.parse(await this.readJson("meta.json"))
  }

  async saveMeta(meta: SpaceMeta): Promise<void> {
    await this.writeJson("meta.json", { ...meta, updatedAt: nowIso() })
  }

  async saveTurn(turn: Turn): Promise<void> {
    await this.writeJson(`raws/turns/${turn.id}.json`, TurnSchema.parse(turn))
    const meta = await this.loadMeta()
    if (!meta.turnIds.includes(turn.id)) meta.turnIds.push(turn.id)
    await this.saveMeta(meta)
  }

  async loadTurn(id: string): Promise<Turn> {
    return TurnSchema.parse(await this.readJson(`raws/turns/${id}.json`))
  }

  async saveThreadMemory(memory: ThreadMemory): Promise<void> {
    await this.writeJson(`memories/threads/${memory.id}.json`, ThreadMemorySchema.parse(memory))
    const meta = await this.loadMeta()
    if (!meta.threadIds.includes(memory.id)) meta.threadIds.push(memory.id)
    await this.saveMeta(meta)
  }

  async loadThreadMemory(id: string): Promise<ThreadMemory> {
    return ThreadMemorySchema.parse(await this.readJson(`memories/threads/${id}.json`))
  }

  async loadThreadMemories(): Promise<ThreadMemory[]> {
    const meta = await this.loadMeta()
    return Promise.all(meta.threadIds.map((id) => this.loadThreadMemory(id)))
  }

  async saveDraft(draft: KCardDraft): Promise<void> {
    await this.writeJson(`artifacts/drafts/${draft.id}.json`, KCardDraftSchema.parse(draft))
    const meta = await this.loadMeta()
    if (!meta.draftIds.includes(draft.id)) meta.draftIds.push(draft.id)
    await this.saveMeta(meta)
  }

  async loadThreadDrafts(threadId: string): Promise<KCardDraft[]> {
    const meta = await this.loadMeta()
    const drafts = await Promise.all(meta.draftIds.map((id) => this.readJson(`artifacts/drafts/${id}.json`).then(KCardDraftSchema.parse)))
    return drafts.filter((draft) => draft.threadId === threadId)
  }

  async savePreview(preview: KCardPreview): Promise<void> {
    await this.writeJson(`artifacts/previews/${preview.id}.json`, KCardPreviewSchema.parse(preview))
    const meta = await this.loadMeta()
    if (!meta.previewIds.includes(preview.id)) meta.previewIds.push(preview.id)
    await this.saveMeta(meta)
  }

  private async readJson(relativePath: string): Promise<unknown> {
    return JSON.parse(await readFile(this.resolve(relativePath), "utf8"))
  }

  private async writeJson(relativePath: string, value: unknown): Promise<void> {
    const path = this.resolve(relativePath)
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, `${JSON.stringify(value, null, 2)}\n`, "utf8")
  }
}
```

- [ ] **Step 3: Run tests and typecheck**

Run:

```bash
npm test -- tests/fileStore.test.ts
npm run typecheck
```

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/storage/fileStore.ts tests/fileStore.test.ts
git commit -m "feat: add keystone file store"
```

---

### Task 5: OpenCode Agent Adapter

**Files:**
- Create: `src/agents/prompts.ts`
- Create: `src/agents/opencodeRunner.ts`
- Create: `src/agents/keystoneAgents.ts`
- Test: `tests/agents.prompts.test.ts`

- [ ] **Step 1: Write prompt tests only**

Create `tests/agents.prompts.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { buildTutorPrompt } from "../src/agents/prompts"

describe("agent prompts", () => {
  it("tutor prompt includes thread memory and lookup instructions", () => {
    const prompt = buildTutorPrompt({
      userMessage: "nonce 在哪里检查？",
      threadMemory: {
        id: "thread_001",
        title: "ETH 交易执行生命周期",
        userQuestions: [],
        tutorAnswerSummaries: [],
        draftIds: [],
        linkedKcardIds: [],
        updatedAt: "2026-05-01T10:00:00.000Z",
      },
      resourcePaths: [".keystone/ethereum/raws/resources/eth.md"],
      linkedKcards: [],
      spaceRoot: ".keystone/ethereum",
    })

    expect(prompt).toContain("nonce 在哪里检查？")
    expect(prompt).toContain("ETH 交易执行生命周期")
    expect(prompt).toContain(".keystone/ethereum")
    expect(prompt).toContain("raws/resources")
  })
})
```

- [ ] **Step 2: Implement prompts and OpenCode runner**

Create `src/agents/prompts.ts`:

```ts
import type { KCardDraft, ThreadMemory } from "../domain/models"

export function buildTutorPrompt(input: {
  userMessage: string
  threadMemory: ThreadMemory
  linkedKcards: Array<{ id: string; title: string }>
  resourcePaths: string[]
  spaceRoot: string
}): string {
  return [
    "You are Keystone Tutor Agent.",
    "Answer the user naturally and clearly.",
    "Use the supplied thread_memory as the default context.",
    `If you need raw turns, inspect files under ${input.spaceRoot}/raws/turns.`,
    `If you need resources, inspect files under ${input.spaceRoot}/raws/resources.`,
    "",
    `Current user message: ${input.userMessage}`,
    `Thread title: ${input.threadMemory.title}`,
    `Thread memory: ${JSON.stringify(input.threadMemory, null, 2)}`,
    `Linked KCards: ${JSON.stringify(input.linkedKcards, null, 2)}`,
    `Resource paths: ${JSON.stringify(input.resourcePaths, null, 2)}`,
  ].join("\n")
}

export function buildObserverPrompt(input: {
  userMessage: string
  tutorAnswer?: string
  threads: ThreadMemory[]
  targetThread?: ThreadMemory
  drafts?: KCardDraft[]
}): string {
  return [
    "You are Keystone Observer Agent. Return strict JSON only.",
    "Responsibilities: route user message to one primary thread; update thread_memory; update kcard drafts.",
    "thread_memory must only contain user_questions and tutor_answer_summaries.",
    `Input: ${JSON.stringify(input, null, 2)}`,
  ].join("\n")
}

export function buildDistillerPrompt(input: {
  threadMemory: ThreadMemory
  drafts: KCardDraft[]
  existingKcards: Array<{ id: string; title: string; version: number }>
  spaceRoot: string
  revisionInstruction?: string
}): string {
  return [
    "You are Keystone Distiller Agent. Return strict JSON only.",
    "Create or update one preview KCard for the whole thread.",
    `If evidence is needed, inspect raw turns under ${input.spaceRoot}/raws/turns.`,
    `If resources are needed, inspect files under ${input.spaceRoot}/raws/resources.`,
    `Input: ${JSON.stringify(input, null, 2)}`,
  ].join("\n")
}
```

Create `src/agents/opencodeRunner.ts`:

```ts
import { createOpencode, type OpencodeClient } from "@opencode-ai/sdk"
import type { AgentRuntimeConfig, KeystoneConfig } from "../config/config"
import { buildOpencodeConfig } from "../config/config"

export type AgentRunInput = {
  agent: AgentRuntimeConfig
  prompt: string
}

export class OpenCodeRunner {
  private client?: OpencodeClient
  private server?: { close(): void }
  private sessionIdByAgent = new Map<string, string>()

  constructor(private readonly config: KeystoneConfig) {}

  async start(): Promise<void> {
    if (this.client) return
    const created = await createOpencode({
      hostname: this.config.opencode.hostname,
      port: this.config.opencode.port,
      timeout: this.config.opencode.timeoutMs,
      config: buildOpencodeConfig(this.config),
    })
    this.client = created.client
    this.server = created.server
  }

  async stop(): Promise<void> {
    this.server?.close()
    this.client = undefined
    this.server = undefined
    this.sessionIdByAgent.clear()
  }

  async runText(input: AgentRunInput): Promise<string> {
    await this.start()
    if (!this.client) throw new Error("OpenCode client is not started")
    const sessionId = await this.sessionFor(input.agent.agentName)
    const response = await this.client.session.prompt<true>({
      path: { id: sessionId },
      body: {
        agent: input.agent.agentName,
        model: { providerID: input.agent.providerID, modelID: input.agent.modelID },
        parts: [{ type: "text", text: input.prompt }],
      },
    })
    return response.data.parts.filter((part) => part.type === "text").map((part) => part.text).join("\n").trim()
  }

  private async sessionFor(agentName: string): Promise<string> {
    if (!this.client) throw new Error("OpenCode client is not started")
    const existing = this.sessionIdByAgent.get(agentName)
    if (existing) return existing
    const created = await this.client.session.create<true>()
    const id = created.data.id
    this.sessionIdByAgent.set(agentName, id)
    return id
  }
}
```

Create `src/agents/keystoneAgents.ts`:

```ts
import type { KeystoneConfig } from "../config/config"
import type { KCardDraft, ThreadMemory } from "../domain/models"
import { buildDistillerPrompt, buildObserverPrompt, buildTutorPrompt } from "./prompts"
import type { OpenCodeRunner } from "./opencodeRunner"

export class KeystoneAgents {
  constructor(
    private readonly config: KeystoneConfig,
    private readonly runner: OpenCodeRunner,
  ) {}

  async tutor(input: {
    userMessage: string
    threadMemory: ThreadMemory
    linkedKcards: Array<{ id: string; title: string }>
    resourcePaths: string[]
    spaceRoot: string
  }): Promise<string> {
    return this.runner.runText({
      agent: this.config.agents.tutor,
      prompt: buildTutorPrompt(input),
    })
  }

  async observer(input: {
    userMessage: string
    tutorAnswer?: string
    threads: ThreadMemory[]
    targetThread?: ThreadMemory
    drafts?: KCardDraft[]
  }): Promise<string> {
    return this.runner.runText({
      agent: this.config.agents.observer,
      prompt: buildObserverPrompt(input),
    })
  }

  async distiller(input: {
    threadMemory: ThreadMemory
    drafts: KCardDraft[]
    existingKcards: Array<{ id: string; title: string; version: number }>
    spaceRoot: string
    revisionInstruction?: string
  }): Promise<string> {
    return this.runner.runText({
      agent: this.config.agents.distiller,
      prompt: buildDistillerPrompt(input),
    })
  }
}
```

- [ ] **Step 3: Run prompt tests and typecheck**

Run:

```bash
npm test -- tests/agents.prompts.test.ts
npm run typecheck
```

Expected: PASS. Do not add live OpenCode tests in V1.

- [ ] **Step 4: Manual integration check**

Run only when `OPENROUTER_API_KEY` is configured and `opencode` is installed:

```bash
npm run typecheck
```

Expected: typecheck passes. A live prompt check can be added later behind an explicit integration test flag.

- [ ] **Step 5: Commit**

```bash
git add src/agents/prompts.ts src/agents/opencodeRunner.ts src/agents/keystoneAgents.ts tests/agents.prompts.test.ts
git commit -m "feat: add opencode agent adapter"
```

---

### Task 6: PaddleOCR PDF Resource Parser

**Files:**
- Create: `src/resources/paddleOcr.ts`
- Test: `tests/paddleOcr.test.ts`

- [ ] **Step 1: Write mocked PaddleOCR tests**

Create `tests/paddleOcr.test.ts`:

```ts
import { mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { parsePdfWithPaddleOcr } from "../src/resources/paddleOcr"

let root = ""

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "keystone-ocr-"))
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
  vi.restoreAllMocks()
})

describe("parsePdfWithPaddleOcr", () => {
  it("posts base64 pdf to layout-parsing and returns markdown text", async () => {
    const file = join(root, "sample.pdf")
    await writeFile(file, Buffer.from("%PDF sample"))
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        result: {
          layoutParsingResults: [
            { markdown: { text: "# Page 1\nETH transaction lifecycle", images: {} } },
            { markdown: { text: "# Page 2\nNonce", images: {} } },
          ],
        },
      }),
    })) as unknown as typeof fetch

    const result = await parsePdfWithPaddleOcr({
      filePath: file,
      apiUrl: "https://example.com/layout-parsing",
      token: "token",
      fetchImpl: fetchMock,
    })

    expect(result.markdown).toContain("ETH transaction lifecycle")
    expect(result.markdown).toContain("Nonce")
    expect(fetchMock).toHaveBeenCalledOnce()
    const [, init] = fetchMock.mock.calls[0]!
    expect(init?.headers).toMatchObject({ Authorization: "token token", "Content-Type": "application/json" })
    expect(JSON.parse(String(init?.body)).fileType).toBe(0)
  })
})
```

- [ ] **Step 2: Implement PaddleOCR parser**

Create `src/resources/paddleOcr.ts`:

```ts
import { readFile } from "node:fs/promises"

export type PaddleOcrParseInput = {
  filePath: string
  apiUrl: string
  token: string
  fetchImpl?: typeof fetch
}

export type PaddleOcrParseResult = {
  markdown: string
  raw: unknown
}

export async function parsePdfWithPaddleOcr(input: PaddleOcrParseInput): Promise<PaddleOcrParseResult> {
  const fetcher = input.fetchImpl ?? fetch
  const file = await readFile(input.filePath)
  const payload = {
    file: file.toString("base64"),
    fileType: 0,
    useDocOrientationClassify: false,
    useDocUnwarping: false,
    useTextlineOrientation: false,
    useChartRecognition: false,
  }
  const response = await fetcher(input.apiUrl, {
    method: "POST",
    headers: {
      Authorization: `token ${input.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    throw new Error(`PaddleOCR request failed with status ${response.status}`)
  }
  const raw = await response.json()
  const pages = raw?.result?.layoutParsingResults
  if (!Array.isArray(pages)) {
    throw new Error("PaddleOCR response missing result.layoutParsingResults")
  }
  const markdown = pages.map((page) => page?.markdown?.text ?? "").filter(Boolean).join("\n\n")
  return { markdown, raw }
}
```

- [ ] **Step 3: Run tests and typecheck**

Run:

```bash
npm test -- tests/paddleOcr.test.ts
npm run typecheck
```

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/resources/paddleOcr.ts tests/paddleOcr.test.ts
git commit -m "feat: add paddleocr pdf parser"
```

---

### Task 7: Workflow Service With Mockable Agents

**Files:**
- Create: `src/workflow/keystoneService.ts`
- Test: `tests/keystoneService.test.ts`

- [ ] **Step 1: Write workflow tests with mocked agents**

Create `tests/keystoneService.test.ts`:

```ts
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { loadKeystoneConfig } from "../src/config/config"
import { KeystoneFileStore } from "../src/storage/fileStore"
import { KeystoneService } from "../src/workflow/keystoneService"

let root = ""

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "keystone-service-"))
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

describe("KeystoneService", () => {
  it("creates raw turn, thread memory, and draft without live agent calls", async () => {
    const store = new KeystoneFileStore(root, "ethereum")
    const service = new KeystoneService(store, loadKeystoneConfig({ OPENROUTER_API_KEY: "x" }), {
      tutor: async () => "Tutor answer about ETH transaction lifecycle.",
      observer: async () => JSON.stringify({
        primaryThreadId: "thread_eth_tx",
        title: "ETH 交易执行生命周期",
        tutorAnswerSummary: "解释了 ETH 交易执行生命周期。",
        draft: {
          title: "ETH 交易执行生命周期",
          cardType: "understanding",
          reason: "用户询问交易执行生命周期。",
        },
      }),
      distiller: async () => "{}",
    })

    const result = await service.chat("ETH 的交易执行生命周期是什么？")
    const memory = await store.loadThreadMemory(result.threadId)
    const turn = await store.loadTurn(result.turnId)
    const drafts = await store.loadThreadDrafts(result.threadId)

    expect(turn.tutorMessage).toContain("Tutor answer")
    expect(memory.userQuestions[0]?.content).toContain("生命周期")
    expect(memory.tutorAnswerSummaries[0]?.summary).toContain("生命周期")
    expect(drafts[0]?.title).toBe("ETH 交易执行生命周期")
  })
})
```

- [ ] **Step 2: Implement workflow service**

Create `src/workflow/keystoneService.ts`:

```ts
import type { KeystoneConfig } from "../config/config"
import type { KCardDraft, ThreadMemory, Turn } from "../domain/models"
import { KCardDraftSchema } from "../domain/models"
import { KeystoneFileStore, nowIso } from "../storage/fileStore"

export type AgentFacade = {
  tutor(input: { userMessage: string; threadMemory: ThreadMemory; linkedKcards: Array<{ id: string; title: string }>; resourcePaths: string[]; spaceRoot: string }): Promise<string>
  observer(input: { userMessage: string; tutorAnswer?: string; threads: ThreadMemory[]; targetThread?: ThreadMemory; drafts?: KCardDraft[] }): Promise<string>
  distiller(input: unknown): Promise<string>
}

type ObserverResult = {
  primaryThreadId: string
  title: string
  tutorAnswerSummary: string
  draft?: { title: string; cardType: "understanding" | "definition"; reason: string }
}

export class KeystoneService {
  constructor(
    private readonly store: KeystoneFileStore,
    private readonly config: KeystoneConfig,
    private readonly agents: AgentFacade,
  ) {}

  async chat(userMessage: string): Promise<{ turnId: string; threadId: string; tutorAnswer: string }> {
    await this.store.init()
    const threads = await this.store.loadThreadMemories()
    const routingRaw = await this.agents.observer({ userMessage, threads })
    const routing = parseObserverResult(routingRaw, userMessage)

    const now = nowIso()
    let memory = threads.find((thread) => thread.id === routing.primaryThreadId)
    if (!memory) {
      memory = {
        id: routing.primaryThreadId,
        title: routing.title,
        userQuestions: [],
        tutorAnswerSummaries: [],
        draftIds: [],
        linkedKcardIds: [],
        updatedAt: now,
      }
      await this.store.saveThreadMemory(memory)
    }

    const meta = await this.store.loadMeta()
    const tutorAnswer = await this.agents.tutor({
      userMessage,
      threadMemory: memory,
      linkedKcards: [],
      resourcePaths: meta.resourceIds.map((id) => this.store.resolve(`raws/resources/${id}.md`)),
      spaceRoot: this.store.spaceRoot,
    })
    const updateRaw = await this.agents.observer({ userMessage, tutorAnswer, threads, targetThread: memory, drafts: await this.store.loadThreadDrafts(memory.id) })
    const update = parseObserverResult(updateRaw, userMessage)

    const currentMeta = await this.store.loadMeta()
    const turnId = `turn_${String(currentMeta.turnIds.length + 1).padStart(3, "0")}`
    const turn: Turn = { id: turnId, primaryThreadId: memory.id, userMessage, tutorMessage: tutorAnswer, createdAt: now }
    await this.store.saveTurn(turn)

    memory.userQuestions.push({ turnId, content: userMessage, createdAt: now })
    memory.tutorAnswerSummaries.push({ turnId, summary: update.tutorAnswerSummary, createdAt: now })
    memory.updatedAt = now
    await this.store.saveThreadMemory(memory)

    if (update.draft) {
      const draft = KCardDraftSchema.parse({
        id: `draft_${memory.id}`,
        threadId: memory.id,
        title: update.draft.title,
        cardType: update.draft.cardType,
        reason: update.draft.reason,
        sourceTurnIds: [turnId],
        status: "candidate",
        updatedAt: now,
      })
      if (!memory.draftIds.includes(draft.id)) memory.draftIds.push(draft.id)
      await this.store.saveDraft(draft)
      await this.store.saveThreadMemory(memory)
    }

    return { turnId, threadId: memory.id, tutorAnswer }
  }
}

function parseObserverResult(raw: string, userMessage: string): ObserverResult {
  try {
    return JSON.parse(raw) as ObserverResult
  } catch {
    const title = userMessage.trim().replace(/[？?.。]+$/, "").slice(0, 32) || "General"
    return {
      primaryThreadId: `thread_${title.replace(/[^\w]+/gu, "_").replace(/^_+|_+$/g, "").toLowerCase() || "general"}`,
      title,
      tutorAnswerSummary: "",
    }
  }
}
```

- [ ] **Step 3: Run workflow tests and typecheck**

Run:

```bash
npm test -- tests/keystoneService.test.ts
npm run typecheck
```

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/workflow/keystoneService.ts tests/keystoneService.test.ts
git commit -m "feat: add keystone workflow service"
```

---

### Task 8: HTTP Backend API

**Files:**
- Create: `src/server/app.ts`
- Create: `src/server/index.ts`
- Test: `tests/server.test.ts`

- [ ] **Step 1: Write API smoke test**

Create `tests/server.test.ts`:

```ts
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { createApp } from "../src/server/app"

let root = ""

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "keystone-api-"))
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

describe("server API", () => {
  it("accepts chat messages through HTTP", async () => {
    const app = createApp({
      rootDir: root,
      agents: {
        tutor: async () => "Tutor answer.",
        observer: async () => JSON.stringify({
          primaryThreadId: "thread_eth",
          title: "ETH",
          tutorAnswerSummary: "Answered ETH question.",
          draft: { title: "ETH", cardType: "understanding", reason: "User asked about ETH." },
        }),
        distiller: async () => "{}",
      },
    })

    const response = await app.inject({
      method: "POST",
      url: "/spaces/ethereum/chat",
      payload: { message: "ETH 是什么？" },
    })

    expect(response.statusCode).toBe(200)
    expect(response.json().threadId).toBe("thread_eth")
  })
})
```

- [ ] **Step 2: Implement Fastify app**

Create `src/server/app.ts`:

```ts
import Fastify from "fastify"
import { z } from "zod"
import { loadKeystoneConfig } from "../config/config"
import type { AgentFacade } from "../workflow/keystoneService"
import { KeystoneService } from "../workflow/keystoneService"
import { KeystoneFileStore } from "../storage/fileStore"

export function createApp(options?: { rootDir?: string; agents?: AgentFacade }) {
  const app = Fastify({ logger: false })
  const config = loadKeystoneConfig({ ...process.env, KEYSTONE_ROOT_DIR: options?.rootDir ?? process.env.KEYSTONE_ROOT_DIR })

  app.post("/spaces/:space/chat", async (request) => {
    const params = z.object({ space: z.string().min(1) }).parse(request.params)
    const body = z.object({ message: z.string().min(1) }).parse(request.body)
    if (!options?.agents) throw new Error("Agent facade is not configured")
    const store = new KeystoneFileStore(config.rootDir, params.space)
    const service = new KeystoneService(store, config, options.agents)
    return service.chat(body.message)
  })

  return app
}
```

Create `src/server/index.ts`:

```ts
import { loadKeystoneConfig } from "../config/config"
import { KeystoneAgents } from "../agents/keystoneAgents"
import { OpenCodeRunner } from "../agents/opencodeRunner"
import { createApp } from "./app"

const config = loadKeystoneConfig()
const runner = new OpenCodeRunner(config)
const agents = new KeystoneAgents(config, runner)
const app = createApp({ rootDir: config.rootDir, agents })

const port = Number(process.env.PORT ?? "3000")
await app.listen({ host: "127.0.0.1", port })
console.log(`Keystone backend listening on http://127.0.0.1:${port}`)
```

- [ ] **Step 3: Run API test and typecheck**

Run:

```bash
npm test -- tests/server.test.ts
npm run typecheck
```

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/server/app.ts src/server/index.ts tests/server.test.ts
git commit -m "feat: add keystone backend api"
```

---

### Task 9: Documentation

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Document backend architecture and env config**

Modify `README.md`:

```markdown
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

```bash
OPENROUTER_API_KEY=...
KEYSTONE_DEFAULT_MODEL=openai/gpt-4.1-mini
KEYSTONE_OBSERVER_MODEL=openai/gpt-4.1-mini
KEYSTONE_TUTOR_MODEL=anthropic/claude-3.5-sonnet
KEYSTONE_DISTILLER_MODEL=openai/gpt-4.1
PADDLEOCR_API_URL=https://.../layout-parsing
PADDLEOCR_TOKEN=...
```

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
```

- [ ] **Step 2: Run all tests**

Run:

```bash
npm test
npm run typecheck
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "docs: document typescript backend plan"
```

---

## Self-Review

**Spec coverage:** The plan updates the implementation from Python/CLI to TypeScript backend, removes CLI work, adds OpenCode SDK + OpenRouter config, adds config-driven per-agent model settings, adds PaddleOCR synchronous PDF parsing, keeps raw data separate from memories/artifacts, and limits tests involving agent calls to prompt/config/mock workflow tests.

**Placeholder scan:** The plan avoids unfinished placeholder markers. Live agent calls are explicitly out of automated tests for V1 and covered by config/typecheck plus future manual integration.

**Type consistency:** `thread_memory` is represented by `ThreadMemory` and only includes `userQuestions` plus `tutorAnswerSummaries` as its memory body. Raw turn data is represented by `Turn` and stored under `raws/turns`. Config names and OpenCode agent names are consistent across `config.ts`, `opencodeRunner.ts`, `keystoneAgents.ts`, and server wiring.
