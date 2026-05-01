import { afterEach, describe, expect, it, vi } from "vitest"
import { sendChatMessage } from "./keystoneClient"

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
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
