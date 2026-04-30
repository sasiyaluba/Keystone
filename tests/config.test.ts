import { describe, expect, it } from "vitest"
import { buildOpencodeConfig, loadKeystoneConfig } from "../src/config/config.js"

describe("config", () => {
  it("loads defaults with OpenRouter provider IDs", () => {
    const config = loadKeystoneConfig({
      OPENROUTER_API_KEY: "test-key",
    })

    expect(config.agents.tutor.providerID).toBe("openrouter")
    expect(config.agents.observer.agentName).toBe("keystone-observer")
    expect(config.paddleOcr.fileType.pdf).toBe(0)
  })

  it("builds OpenCode config with provider and agent definitions", () => {
    const config = loadKeystoneConfig({
      OPENROUTER_API_KEY: "test-key",
      KEYSTONE_TUTOR_MODEL: "anthropic/claude-3.5-sonnet",
    })

    const opencode = buildOpencodeConfig(config)

    expect(opencode.enabled_providers).toEqual(["openrouter"])
    expect(opencode.provider?.openrouter?.options?.apiKey).toBe("test-key")
    expect(opencode.agent?.["keystone-tutor"]?.model).toBe("openrouter/anthropic/claude-3.5-sonnet")
  })
})
