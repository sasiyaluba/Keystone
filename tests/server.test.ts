import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { createApp } from "../src/server/app.js"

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
        observer: async () =>
          JSON.stringify({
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
