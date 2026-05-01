import "@testing-library/jest-dom/vitest"
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import type { ConversationTurn } from "../types"
import { DisplayPanel } from "./DisplayPanel"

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

    expect(screen.getAllByText("等待第一个问题")).toHaveLength(2)
  })
})
