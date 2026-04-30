import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { loadKeystoneConfig } from "../src/config/config.js"
import { KeystoneFileStore } from "../src/storage/fileStore.js"
import { KeystoneService } from "../src/workflow/keystoneService.js"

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
      observer: async () =>
        JSON.stringify({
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
