import { mkdtemp, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { KeystoneFileStore } from "../src/storage/fileStore.js"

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
