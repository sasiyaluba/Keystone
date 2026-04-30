import { describe, expect, it } from "vitest"
import { ThreadMemorySchema, TurnSchema } from "../src/domain/models.js"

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
