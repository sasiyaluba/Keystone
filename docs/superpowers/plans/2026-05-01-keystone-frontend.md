# Keystone Frontend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a minimal, production-quality frontend workspace for the Keystone learning-agent demo with chat as the primary workflow and a compact display panel for conversation-derived learning state.

**Architecture:** Add an isolated `frontend/` Vite React TypeScript app so the existing Fastify backend under `src/` remains untouched. The frontend talks to the existing backend route `POST /spaces/:space/chat` through a Vite development proxy, which avoids CORS changes in the backend. UI state is local for V1: chat messages, current thread, recent turns, and derived display cards are maintained in React state from successful chat responses.

**Tech Stack:** Vite, React 19, TypeScript, Vitest, React Testing Library, jsdom, CSS Modules-style plain CSS, existing Fastify backend API.

---

## File Structure

- Create `frontend/package.json`: independent frontend package with dev, build, preview, test, and typecheck scripts.
- Create `frontend/tsconfig.json`: TypeScript app config for Vite and React.
- Create `frontend/tsconfig.node.json`: TypeScript config for Vite config files.
- Create `frontend/vite.config.ts`: Vite React config, test config, and `/api` dev proxy to `http://127.0.0.1:3000`.
- Create `frontend/index.html`: Vite HTML shell.
- Create `frontend/src/main.tsx`: React entrypoint.
- Create `frontend/src/App.tsx`: top-level app state, chat submission flow, and layout composition.
- Create `frontend/src/App.test.tsx`: integration-style frontend tests for initial render, message sending, and error display.
- Create `frontend/src/api/keystoneClient.ts`: small typed client for the backend chat endpoint.
- Create `frontend/src/api/keystoneClient.test.ts`: unit tests for request shape, response parsing, and failed responses.
- Create `frontend/src/types.ts`: shared frontend state and API response types.
- Create `frontend/src/components/ChatPanel.tsx`: message list and composer.
- Create `frontend/src/components/DisplayPanel.tsx`: space, thread, turns, and candidate display surface.
- Create `frontend/src/styles.css`: complete visual system and responsive layout.
- Modify `package.json`: add root convenience scripts for frontend dev, build, test, and typecheck.

## Design Direction

The app is a quiet learning console, not a marketing page. It opens directly into the working surface:

- Left display panel: space identity, active thread, recent turns, and candidate learning-card cues inferred from current session state.
- Right chat panel: tutor conversation, loading state, errors, and message composer.
- Visual language: crisp monochrome, thin dividers, dense but breathable layout, and one restrained green-cyan accent for active states and send actions.
- Typography: use local font stack with `ui-serif` for titles and `ui-sans-serif` for interface text to avoid remote font dependencies.
- Mobile behavior: display panel stacks above chat, composer stays reachable, all controls keep stable dimensions.

## API Contract

Existing backend route:

```http
POST /spaces/:space/chat
Content-Type: application/json

{ "message": "ETH 是什么？" }
```

Expected successful response:

```json
{
  "turnId": "turn_001",
  "threadId": "thread_eth",
  "tutorAnswer": "Tutor answer."
}
```

The frontend sends requests to `/api/spaces/:space/chat`. Vite rewrites `/api` away and proxies to the backend at `http://127.0.0.1:3000`.

---

### Task 1: Frontend Package Skeleton

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/tsconfig.json`
- Create: `frontend/tsconfig.node.json`
- Create: `frontend/vite.config.ts`
- Create: `frontend/index.html`
- Create: `frontend/src/main.tsx`
- Create: `frontend/src/App.tsx`
- Create: `frontend/src/styles.css`
- Modify: `package.json`

- [ ] **Step 1: Create the frontend package file**

Create `frontend/package.json`:

```json
{
  "name": "keystone-frontend",
  "version": "0.1.0",
  "type": "module",
  "private": true,
  "scripts": {
    "dev": "vite --host 127.0.0.1 --port 5173",
    "build": "tsc -p tsconfig.json && vite build",
    "preview": "vite preview --host 127.0.0.1 --port 4173",
    "test": "vitest run",
    "typecheck": "tsc -p tsconfig.json --noEmit"
  },
  "dependencies": {
    "@vitejs/plugin-react": "^5.0.0",
    "vite": "^7.0.0",
    "typescript": "^5.8.2",
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.6.3",
    "@testing-library/react": "^16.2.0",
    "@testing-library/user-event": "^14.6.1",
    "@types/react": "^19.0.10",
    "@types/react-dom": "^19.0.4",
    "jsdom": "^26.0.0",
    "vitest": "^3.0.8"
  }
}
```

- [ ] **Step 2: Create TypeScript configs**

Create `frontend/tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["DOM", "DOM.Iterable", "ES2022"],
    "allowJs": false,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "types": ["vite/client", "vitest/globals", "@testing-library/jest-dom"]
  },
  "include": ["src", "vite.config.ts"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

Create `frontend/tsconfig.node.json`:

```json
{
  "compilerOptions": {
    "composite": true,
    "skipLibCheck": true,
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "allowSyntheticDefaultImports": true,
    "strict": true
  },
  "include": ["vite.config.ts"]
}
```

- [ ] **Step 3: Create Vite config with backend proxy**

Create `frontend/vite.config.ts`:

```ts
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "http://127.0.0.1:3000",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: [],
  },
})
```

- [ ] **Step 4: Create app shell files**

Create `frontend/index.html`:

```html
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Keystone</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

Create `frontend/src/main.tsx`:

```tsx
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { App } from "./App"
import "./styles.css"

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

Create `frontend/src/App.tsx`:

```tsx
export function App() {
  return (
    <main className="app-shell">
      <section className="display-panel" aria-label="Keystone display">
        <p className="eyebrow">Keystone</p>
        <h1>Learning Console</h1>
      </section>
      <section className="chat-panel" aria-label="Tutor chat">
        <p>Chat surface is ready.</p>
      </section>
    </main>
  )
}
```

Create `frontend/src/styles.css`:

```css
:root {
  color: #171917;
  background: #f6f5ef;
  font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  font-synthesis: none;
  text-rendering: geometricPrecision;
  -webkit-font-smoothing: antialiased;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-width: 320px;
  min-height: 100vh;
}

button,
textarea,
input {
  font: inherit;
}

.app-shell {
  min-height: 100vh;
  display: grid;
  grid-template-columns: minmax(280px, 0.88fr) minmax(360px, 1.12fr);
  background: #f6f5ef;
}

.display-panel,
.chat-panel {
  min-width: 0;
  padding: 32px;
}

.display-panel {
  border-right: 1px solid #d8d5c7;
}

.eyebrow {
  margin: 0 0 16px;
  color: #5b625c;
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

h1 {
  margin: 0;
  font-family: ui-serif, Georgia, Cambria, "Times New Roman", serif;
  font-size: 48px;
  font-weight: 500;
  letter-spacing: 0;
}

@media (max-width: 760px) {
  .app-shell {
    grid-template-columns: 1fr;
  }

  .display-panel {
    border-right: 0;
    border-bottom: 1px solid #d8d5c7;
  }
}
```

- [ ] **Step 5: Add root convenience scripts**

Modify root `package.json` scripts to include frontend commands:

```json
{
  "scripts": {
    "dev": "tsx src/server/index.ts",
    "test": "vitest run",
    "typecheck": "tsc --noEmit",
    "frontend:dev": "npm --prefix frontend run dev",
    "frontend:build": "npm --prefix frontend run build",
    "frontend:test": "npm --prefix frontend run test",
    "frontend:typecheck": "npm --prefix frontend run typecheck"
  }
}
```

- [ ] **Step 6: Install frontend dependencies**

Run:

```bash
npm install --prefix frontend
```

Expected: dependencies install successfully and `frontend/package-lock.json` is created.

- [ ] **Step 7: Verify the skeleton**

Run:

```bash
npm run frontend:typecheck
npm run frontend:build
```

Expected: both commands pass; `frontend/dist/` is produced by the build command.

- [ ] **Step 8: Commit**

```bash
git add package.json frontend/package.json frontend/package-lock.json frontend/tsconfig.json frontend/tsconfig.node.json frontend/vite.config.ts frontend/index.html frontend/src/main.tsx frontend/src/App.tsx frontend/src/styles.css
git commit -m "feat: add isolated frontend skeleton"
```

---

### Task 2: Typed Keystone API Client

**Files:**
- Create: `frontend/src/types.ts`
- Create: `frontend/src/api/keystoneClient.ts`
- Create: `frontend/src/api/keystoneClient.test.ts`

- [ ] **Step 1: Write API client tests**

Create `frontend/src/api/keystoneClient.test.ts`:

```ts
import { afterEach, describe, expect, it, vi } from "vitest"
import { sendChatMessage } from "./keystoneClient"

afterEach(() => {
  vi.restoreAllMocks()
})

describe("sendChatMessage", () => {
  it("posts a chat message to the selected space", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          turnId: "turn_001",
          threadId: "thread_eth",
          tutorAnswer: "Tutor answer.",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    )
    vi.stubGlobal("fetch", fetchMock)

    const result = await sendChatMessage({ space: "ethereum", message: "ETH 是什么？" })

    expect(fetchMock).toHaveBeenCalledWith("/api/spaces/ethereum/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "ETH 是什么？" }),
    })
    expect(result).toEqual({
      turnId: "turn_001",
      threadId: "thread_eth",
      tutorAnswer: "Tutor answer.",
    })
  })

  it("encodes spaces before sending", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ turnId: "turn_001", threadId: "thread_a", tutorAnswer: "ok" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    )
    vi.stubGlobal("fetch", fetchMock)

    await sendChatMessage({ space: "eth mainnet", message: "hello" })

    expect(fetchMock).toHaveBeenCalledWith("/api/spaces/eth%20mainnet/chat", expect.any(Object))
  })

  it("throws a readable error when the backend returns a failure", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("Agent facade is not configured", { status: 500 })))

    await expect(sendChatMessage({ space: "ethereum", message: "hello" })).rejects.toThrow(
      "Keystone request failed with status 500",
    )
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run:

```bash
npm run frontend:test -- src/api/keystoneClient.test.ts
```

Expected: FAIL because `frontend/src/api/keystoneClient.ts` and `frontend/src/types.ts` do not exist.

- [ ] **Step 3: Add shared types**

Create `frontend/src/types.ts`:

```ts
export type KeystoneChatResponse = {
  turnId: string
  threadId: string
  tutorAnswer: string
}

export type ChatMessage = {
  id: string
  role: "user" | "tutor"
  content: string
  createdAt: string
  turnId?: string
  threadId?: string
}

export type ConversationTurn = {
  turnId: string
  threadId: string
  question: string
  answer: string
  createdAt: string
}
```

- [ ] **Step 4: Add API client implementation**

Create `frontend/src/api/keystoneClient.ts`:

```ts
import type { KeystoneChatResponse } from "../types"

type SendChatMessageInput = {
  space: string
  message: string
}

export async function sendChatMessage(input: SendChatMessageInput): Promise<KeystoneChatResponse> {
  const response = await fetch(`/api/spaces/${encodeURIComponent(input.space)}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: input.message }),
  })

  if (!response.ok) {
    throw new Error(`Keystone request failed with status ${response.status}`)
  }

  return (await response.json()) as KeystoneChatResponse
}
```

- [ ] **Step 5: Verify API tests pass**

Run:

```bash
npm run frontend:test -- src/api/keystoneClient.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/types.ts frontend/src/api/keystoneClient.ts frontend/src/api/keystoneClient.test.ts
git commit -m "feat: add frontend keystone api client"
```

---

### Task 3: Chat Panel Component

**Files:**
- Create: `frontend/src/components/ChatPanel.tsx`
- Create: `frontend/src/components/ChatPanel.test.tsx`
- Modify: `frontend/src/styles.css`

- [ ] **Step 1: Write chat panel tests**

Create `frontend/src/components/ChatPanel.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { ChatPanel } from "./ChatPanel"
import type { ChatMessage } from "../types"

const messages: ChatMessage[] = [
  { id: "m1", role: "user", content: "ETH 是什么？", createdAt: "2026-05-01T10:00:00.000Z" },
  { id: "m2", role: "tutor", content: "ETH 是以太坊的原生资产。", createdAt: "2026-05-01T10:00:01.000Z" },
]

describe("ChatPanel", () => {
  it("renders messages and submits typed text", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    render(<ChatPanel messages={messages} isSending={false} error={null} onSubmit={onSubmit} />)

    expect(screen.getByText("ETH 是什么？")).toBeInTheDocument()
    expect(screen.getByText("ETH 是以太坊的原生资产。")).toBeInTheDocument()

    await user.type(screen.getByLabelText("输入问题"), "解释交易生命周期")
    await user.click(screen.getByRole("button", { name: "发送" }))

    expect(onSubmit).toHaveBeenCalledWith("解释交易生命周期")
  })

  it("disables composer while sending", () => {
    render(<ChatPanel messages={[]} isSending={true} error={null} onSubmit={vi.fn()} />)

    expect(screen.getByLabelText("输入问题")).toBeDisabled()
    expect(screen.getByRole("button", { name: "发送中" })).toBeDisabled()
  })

  it("shows an error message", () => {
    render(<ChatPanel messages={[]} isSending={false} error="Keystone request failed" onSubmit={vi.fn()} />)

    expect(screen.getByRole("alert")).toHaveTextContent("Keystone request failed")
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run:

```bash
npm run frontend:test -- src/components/ChatPanel.test.tsx
```

Expected: FAIL because `ChatPanel.tsx` does not exist.

- [ ] **Step 3: Implement chat panel**

Create `frontend/src/components/ChatPanel.tsx`:

```tsx
import { FormEvent, useState } from "react"
import type { ChatMessage } from "../types"

type ChatPanelProps = {
  messages: ChatMessage[]
  isSending: boolean
  error: string | null
  onSubmit: (message: string) => void
}

export function ChatPanel({ messages, isSending, error, onSubmit }: ChatPanelProps) {
  const [draft, setDraft] = useState("")

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const message = draft.trim()
    if (!message || isSending) return
    onSubmit(message)
    setDraft("")
  }

  return (
    <section className="chat-panel" aria-label="Tutor chat">
      <header className="panel-header">
        <div>
          <p className="eyebrow">Tutor</p>
          <h2>对话</h2>
        </div>
        <span className="status-pill">{isSending ? "Thinking" : "Ready"}</span>
      </header>

      <div className="message-list" aria-live="polite">
        {messages.length === 0 ? (
          <div className="empty-state">
            <p>问一个具体问题，Keystone 会把回答连接到当前学习线程。</p>
          </div>
        ) : (
          messages.map((message) => (
            <article className={`message message-${message.role}`} key={message.id}>
              <span>{message.role === "user" ? "You" : "Tutor"}</span>
              <p>{message.content}</p>
            </article>
          ))
        )}
      </div>

      {error ? (
        <p className="error-banner" role="alert">
          {error}
        </p>
      ) : null}

      <form className="composer" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor="chat-input">
          输入问题
        </label>
        <textarea
          id="chat-input"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          disabled={isSending}
          placeholder="输入一个学习问题..."
          rows={3}
        />
        <button type="submit" disabled={isSending || draft.trim().length === 0}>
          {isSending ? "发送中" : "发送"}
        </button>
      </form>
    </section>
  )
}
```

- [ ] **Step 4: Add chat panel styles**

Append to `frontend/src/styles.css`:

```css
.panel-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 28px;
}

.panel-header h2 {
  margin: 0;
  font-family: ui-serif, Georgia, Cambria, "Times New Roman", serif;
  font-size: 34px;
  font-weight: 500;
  letter-spacing: 0;
}

.status-pill {
  min-width: 88px;
  height: 32px;
  display: inline-grid;
  place-items: center;
  border: 1px solid #171917;
  border-radius: 999px;
  color: #171917;
  font-size: 12px;
  text-transform: uppercase;
}

.message-list {
  min-height: 0;
  height: calc(100vh - 238px);
  overflow: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-right: 6px;
}

.message {
  max-width: 82%;
  border: 1px solid #d8d5c7;
  background: #fffdf6;
  padding: 14px 16px;
}

.message span {
  display: block;
  margin-bottom: 8px;
  color: #5b625c;
  font-size: 12px;
  text-transform: uppercase;
}

.message p {
  margin: 0;
  line-height: 1.68;
  white-space: pre-wrap;
}

.message-user {
  align-self: flex-end;
  border-color: #171917;
}

.message-tutor {
  align-self: flex-start;
}

.empty-state {
  height: 100%;
  display: grid;
  place-items: center;
  border: 1px dashed #c8c4b7;
  color: #5b625c;
  text-align: center;
  padding: 24px;
}

.error-banner {
  margin: 16px 0 0;
  border: 1px solid #a33b2f;
  color: #7c2a22;
  background: #fff3ef;
  padding: 12px 14px;
}

.composer {
  display: grid;
  grid-template-columns: 1fr 96px;
  gap: 12px;
  margin-top: 18px;
}

.composer textarea {
  width: 100%;
  min-height: 72px;
  resize: vertical;
  border: 1px solid #171917;
  background: #fffdf6;
  color: #171917;
  padding: 14px 16px;
  outline: none;
}

.composer textarea:focus {
  box-shadow: 0 0 0 3px #96d8c8;
}

.composer button {
  height: 72px;
  border: 1px solid #171917;
  background: #0b5f54;
  color: #f8fff8;
  cursor: pointer;
}

.composer button:disabled {
  cursor: not-allowed;
  background: #c8c4b7;
  color: #5b625c;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
```

- [ ] **Step 5: Verify chat panel tests pass**

Run:

```bash
npm run frontend:test -- src/components/ChatPanel.test.tsx
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/components/ChatPanel.tsx frontend/src/components/ChatPanel.test.tsx frontend/src/styles.css
git commit -m "feat: add keystone chat panel"
```

---

### Task 4: Display Panel Component

**Files:**
- Create: `frontend/src/components/DisplayPanel.tsx`
- Create: `frontend/src/components/DisplayPanel.test.tsx`
- Modify: `frontend/src/styles.css`

- [ ] **Step 1: Write display panel tests**

Create `frontend/src/components/DisplayPanel.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { DisplayPanel } from "./DisplayPanel"
import type { ConversationTurn } from "../types"

const turns: ConversationTurn[] = [
  {
    turnId: "turn_001",
    threadId: "thread_eth",
    question: "ETH 是什么？",
    answer: "ETH 是以太坊的原生资产。",
    createdAt: "2026-05-01T10:00:00.000Z",
  },
]

describe("DisplayPanel", () => {
  it("shows active space, thread, and recent turn", () => {
    render(<DisplayPanel space="ethereum" activeThreadId="thread_eth" turns={turns} />)

    expect(screen.getByText("ethereum")).toBeInTheDocument()
    expect(screen.getByText("thread_eth")).toBeInTheDocument()
    expect(screen.getByText("ETH 是什么？")).toBeInTheDocument()
  })

  it("shows empty display state before a conversation starts", () => {
    render(<DisplayPanel space="ethereum" activeThreadId={null} turns={[]} />)

    expect(screen.getByText("等待第一个问题")).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run:

```bash
npm run frontend:test -- src/components/DisplayPanel.test.tsx
```

Expected: FAIL because `DisplayPanel.tsx` does not exist.

- [ ] **Step 3: Implement display panel**

Create `frontend/src/components/DisplayPanel.tsx`:

```tsx
import type { ConversationTurn } from "../types"

type DisplayPanelProps = {
  space: string
  activeThreadId: string | null
  turns: ConversationTurn[]
}

export function DisplayPanel({ space, activeThreadId, turns }: DisplayPanelProps) {
  const latestTurn = turns.at(-1)

  return (
    <section className="display-panel" aria-label="Keystone display">
      <header className="display-hero">
        <p className="eyebrow">Keystone</p>
        <h1>学习工作台</h1>
      </header>

      <dl className="signal-grid">
        <div>
          <dt>Space</dt>
          <dd>{space}</dd>
        </div>
        <div>
          <dt>Thread</dt>
          <dd>{activeThreadId ?? "等待第一个问题"}</dd>
        </div>
      </dl>

      <section className="display-section" aria-label="Recent turn">
        <div className="section-title">
          <h2>最近对话</h2>
          <span>{turns.length} turns</span>
        </div>

        {latestTurn ? (
          <article className="turn-card">
            <p className="turn-question">{latestTurn.question}</p>
            <p className="turn-answer">{latestTurn.answer}</p>
          </article>
        ) : (
          <div className="quiet-box">等待第一个问题</div>
        )}
      </section>

      <section className="display-section" aria-label="Candidate card">
        <div className="section-title">
          <h2>候选卡片</h2>
          <span>session</span>
        </div>
        <div className="candidate-strip">
          <strong>{activeThreadId ? "Understanding" : "No candidate"}</strong>
          <p>{activeThreadId ? "当前线程已有可沉淀的学习线索。" : "对话开始后会在这里展示候选线索。"}</p>
        </div>
      </section>
    </section>
  )
}
```

- [ ] **Step 4: Add display panel styles**

Append to `frontend/src/styles.css`:

```css
.display-hero {
  min-height: 168px;
  border-bottom: 1px solid #d8d5c7;
  margin-bottom: 24px;
}

.signal-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1px;
  background: #d8d5c7;
  border: 1px solid #d8d5c7;
  margin: 0 0 28px;
}

.signal-grid div {
  min-width: 0;
  background: #f6f5ef;
  padding: 16px;
}

.signal-grid dt {
  margin-bottom: 10px;
  color: #5b625c;
  font-size: 12px;
  text-transform: uppercase;
}

.signal-grid dd {
  margin: 0;
  overflow-wrap: anywhere;
}

.display-section {
  border-top: 1px solid #d8d5c7;
  padding-top: 18px;
  margin-top: 24px;
}

.section-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 14px;
}

.section-title h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 650;
}

.section-title span {
  color: #5b625c;
  font-size: 12px;
  text-transform: uppercase;
}

.turn-card,
.quiet-box,
.candidate-strip {
  border: 1px solid #d8d5c7;
  background: #fffdf6;
  padding: 16px;
}

.turn-question {
  margin: 0 0 12px;
  font-weight: 650;
}

.turn-answer {
  margin: 0;
  color: #4a504a;
  line-height: 1.65;
  display: -webkit-box;
  -webkit-line-clamp: 5;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.quiet-box {
  color: #5b625c;
}

.candidate-strip {
  border-left: 4px solid #0b5f54;
}

.candidate-strip strong {
  display: block;
  margin-bottom: 8px;
}

.candidate-strip p {
  margin: 0;
  color: #5b625c;
  line-height: 1.55;
}
```

- [ ] **Step 5: Verify display panel tests pass**

Run:

```bash
npm run frontend:test -- src/components/DisplayPanel.test.tsx
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/components/DisplayPanel.tsx frontend/src/components/DisplayPanel.test.tsx frontend/src/styles.css
git commit -m "feat: add keystone display panel"
```

---

### Task 5: App Integration

**Files:**
- Modify: `frontend/src/App.tsx`
- Create: `frontend/src/App.test.tsx`
- Modify: `frontend/src/styles.css`

- [ ] **Step 1: Write app integration tests**

Create `frontend/src/App.test.tsx`:

```tsx
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { App } from "./App"

afterEach(() => {
  vi.restoreAllMocks()
})

describe("App", () => {
  it("sends a user message and displays the tutor answer", async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            turnId: "turn_001",
            threadId: "thread_eth",
            tutorAnswer: "交易会经历签名、广播、执行和确认。",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      ),
    )

    render(<App />)

    await user.type(screen.getByLabelText("输入问题"), "ETH 的交易执行生命周期是什么？")
    await user.click(screen.getByRole("button", { name: "发送" }))

    await waitFor(() => {
      expect(screen.getByText("交易会经历签名、广播、执行和确认。")).toBeInTheDocument()
    })
    expect(screen.getByText("thread_eth")).toBeInTheDocument()
  })

  it("shows request failures without removing the typed conversation", async () => {
    const user = userEvent.setup()
    vi.stubGlobal("fetch", vi.fn(async () => new Response("not configured", { status: 500 })))

    render(<App />)

    await user.type(screen.getByLabelText("输入问题"), "hello")
    await user.click(screen.getByRole("button", { name: "发送" }))

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Keystone request failed with status 500")
    })
    expect(screen.getByText("hello")).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run tests to verify they fail against the skeleton app**

Run:

```bash
npm run frontend:test -- src/App.test.tsx
```

Expected: FAIL because `App.tsx` does not yet wire the API client or components.

- [ ] **Step 3: Implement integrated app state**

Replace `frontend/src/App.tsx` with:

```tsx
import { useMemo, useState } from "react"
import { sendChatMessage } from "./api/keystoneClient"
import { ChatPanel } from "./components/ChatPanel"
import { DisplayPanel } from "./components/DisplayPanel"
import type { ChatMessage, ConversationTurn } from "./types"

const DEFAULT_SPACE = import.meta.env.VITE_KEYSTONE_SPACE ?? "ethereum"

function nowIso() {
  return new Date().toISOString()
}

function messageId(prefix: string) {
  return `${prefix}_${crypto.randomUUID()}`
}

export function App() {
  const [space] = useState(DEFAULT_SPACE)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [turns, setTurns] = useState<ConversationTurn[]>([])
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null)
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const displayTurns = useMemo(() => turns.slice(-6), [turns])

  async function handleSubmit(message: string) {
    const createdAt = nowIso()
    setError(null)
    setIsSending(true)
    setMessages((current) => [
      ...current,
      { id: messageId("user"), role: "user", content: message, createdAt },
    ])

    try {
      const response = await sendChatMessage({ space, message })
      const tutorMessage: ChatMessage = {
        id: messageId("tutor"),
        role: "tutor",
        content: response.tutorAnswer,
        createdAt: nowIso(),
        turnId: response.turnId,
        threadId: response.threadId,
      }
      setMessages((current) => [...current, tutorMessage])
      setTurns((current) => [
        ...current,
        {
          turnId: response.turnId,
          threadId: response.threadId,
          question: message,
          answer: response.tutorAnswer,
          createdAt,
        },
      ])
      setActiveThreadId(response.threadId)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Keystone request failed")
    } finally {
      setIsSending(false)
    }
  }

  return (
    <main className="app-shell">
      <DisplayPanel space={space} activeThreadId={activeThreadId} turns={displayTurns} />
      <ChatPanel messages={messages} isSending={isSending} error={error} onSubmit={handleSubmit} />
    </main>
  )
}
```

- [ ] **Step 4: Add responsive polish**

Append to `frontend/src/styles.css`:

```css
@media (max-width: 900px) {
  .display-panel,
  .chat-panel {
    padding: 24px;
  }

  h1 {
    font-size: 38px;
  }

  .message-list {
    height: 52vh;
  }
}

@media (max-width: 560px) {
  .display-panel,
  .chat-panel {
    padding: 18px;
  }

  .signal-grid {
    grid-template-columns: 1fr;
  }

  .composer {
    grid-template-columns: 1fr;
  }

  .composer button {
    height: 48px;
  }

  .message {
    max-width: 100%;
  }
}
```

- [ ] **Step 5: Verify app tests pass**

Run:

```bash
npm run frontend:test -- src/App.test.tsx
```

Expected: PASS.

- [ ] **Step 6: Verify all frontend tests and typecheck**

Run:

```bash
npm run frontend:test
npm run frontend:typecheck
```

Expected: both commands pass.

- [ ] **Step 7: Commit**

```bash
git add frontend/src/App.tsx frontend/src/App.test.tsx frontend/src/styles.css
git commit -m "feat: wire keystone frontend workspace"
```

---

### Task 6: Manual Runtime Verification

**Files:**
- No file changes expected.

- [ ] **Step 1: Start the backend**

Run in one terminal:

```bash
npm run dev
```

Expected: backend logs `Keystone backend listening on http://127.0.0.1:3000`.

- [ ] **Step 2: Start the frontend**

Run in another terminal:

```bash
npm run frontend:dev
```

Expected: Vite logs a local URL at `http://127.0.0.1:5173/`.

- [ ] **Step 3: Open the frontend**

Open:

```text
http://127.0.0.1:5173/
```

Expected: the browser shows the Keystone learning workspace with display panel on the left and chat panel on the right.

- [ ] **Step 4: Verify successful chat behavior**

Type this message:

```text
ETH 的交易执行生命周期是什么？
```

Click `发送`.

Expected:
- The user message appears in the chat list immediately.
- The send button changes to `发送中` while the request is active.
- A tutor answer appears when the backend responds.
- The display panel updates the active thread from `等待第一个问题` to the returned `threadId`.
- The recent turn panel shows the question and a clipped preview of the answer.

- [ ] **Step 5: Verify build**

Stop dev servers if they are still running, then run:

```bash
npm run frontend:build
```

Expected: build succeeds and emits `frontend/dist/`.

- [ ] **Step 6: Commit verification-only cleanup if needed**

If `frontend/dist/` is untracked, leave it uncommitted unless the project intentionally tracks build artifacts. Commit only source or lockfile changes:

```bash
git status --short
```

Expected: no source changes remain after the prior commits.

---

## Self-Review

- Spec coverage: the plan implements a minimal frontend, chat workflow, display workflow, isolated placement under `frontend/`, and API connection to the existing backend route.
- Backend isolation: the plan does not modify `src/server/app.ts` or any backend file; Vite proxy handles browser development requests.
- Placeholder scan: the plan contains concrete file paths, concrete code, concrete commands, and expected results for every task.
- Type consistency: `KeystoneChatResponse`, `ChatMessage`, and `ConversationTurn` are defined once in `frontend/src/types.ts` and reused consistently by the API client, app, and components.
