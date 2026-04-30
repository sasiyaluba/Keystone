import { createOpencode, type OpencodeClient } from "@opencode-ai/sdk"
import { buildOpencodeConfig, type AgentRuntimeConfig, type KeystoneConfig } from "../config/config.js"

export type AgentRunInput = {
  agent: AgentRuntimeConfig
  prompt: string
}

export class OpenCodeRunner {
  private client?: OpencodeClient
  private server?: { close(): void }
  private sessionIdByAgent = new Map<string, string>()

  constructor(private readonly config: KeystoneConfig) {}

  async start(): Promise<void> {
    if (this.client) return
    const created = await createOpencode({
      hostname: this.config.opencode.hostname,
      port: this.config.opencode.port,
      timeout: this.config.opencode.timeoutMs,
      config: buildOpencodeConfig(this.config),
    })
    this.client = created.client
    this.server = created.server
  }

  async stop(): Promise<void> {
    this.server?.close()
    this.client = undefined
    this.server = undefined
    this.sessionIdByAgent.clear()
  }

  async runText(input: AgentRunInput): Promise<string> {
    await this.start()
    if (!this.client) throw new Error("OpenCode client is not started")
    const sessionId = await this.sessionFor(input.agent.agentName)
    const response = await this.client.session.prompt<true>({
      path: { id: sessionId },
      body: {
        agent: input.agent.agentName,
        model: { providerID: input.agent.providerID, modelID: input.agent.modelID },
        parts: [{ type: "text", text: input.prompt }],
      },
    })
    return response.data.parts
      .filter((part) => part.type === "text")
      .map((part) => part.text)
      .join("\n")
      .trim()
  }

  private async sessionFor(agentName: string): Promise<string> {
    if (!this.client) throw new Error("OpenCode client is not started")
    const existing = this.sessionIdByAgent.get(agentName)
    if (existing) return existing
    const created = await this.client.session.create<true>()
    const id = created.data.id
    this.sessionIdByAgent.set(agentName, id)
    return id
  }
}
