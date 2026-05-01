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
