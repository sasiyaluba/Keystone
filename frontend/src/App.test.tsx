import "@testing-library/jest-dom/vitest"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { App } from "./App"

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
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
      expect(screen.getAllByText("交易会经历签名、广播、执行和确认。").length).toBeGreaterThan(0)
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
