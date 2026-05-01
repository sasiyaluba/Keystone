import "@testing-library/jest-dom/vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import type { ChatMessage } from "../types"
import { ChatPanel } from "./ChatPanel"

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
