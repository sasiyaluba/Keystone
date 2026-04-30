import { mkdtemp, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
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

  it("loads configurable values from a .env file with process env precedence", async () => {
    const root = await mkdtemp(join(tmpdir(), "keystone-config-"))
    const envFilePath = join(root, ".env")
    await writeFile(
      envFilePath,
      [
        "OPENROUTER_API_KEY=env-file-key",
        "KEYSTONE_ROOT_DIR=/tmp/keystone-from-env",
        "KEYSTONE_OPENCODE_PORT=4567",
        "KEYSTONE_TUTOR_MODEL=openai/gpt-4.1",
        "PADDLEOCR_API_URL=https://ocr.example/layout-parsing",
        "PADDLEOCR_TOKEN='quoted-token'",
      ].join("\n"),
      "utf8",
    )

    const config = loadKeystoneConfig({ OPENROUTER_API_KEY: "process-key" }, { envFilePath })

    expect(config.opencode.openrouterApiKey).toBe("process-key")
    expect(config.rootDir).toBe("/tmp/keystone-from-env")
    expect(config.opencode.port).toBe(4567)
    expect(config.agents.tutor.modelID).toBe("openai/gpt-4.1")
    expect(config.paddleOcr.apiUrl).toBe("https://ocr.example/layout-parsing")
    expect(config.paddleOcr.token).toBe("quoted-token")
  })
})
