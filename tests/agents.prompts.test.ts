import { describe, expect, it } from "vitest"
import { buildTutorPrompt } from "../src/agents/prompts.js"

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
