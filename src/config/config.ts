import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import type { Config as OpenCodeConfig } from "@opencode-ai/sdk"

export type AgentRuntimeConfig = {
  agentName: string
  providerID: string
  modelID: string
  temperature?: number
  topP?: number
  maxSteps?: number
}

export type KeystoneConfig = {
  rootDir: string
  opencode: {
    hostname: string
    port: number
    timeoutMs: number
    openrouterApiKey: string
  }
  agents: {
    observer: AgentRuntimeConfig
    tutor: AgentRuntimeConfig
    distiller: AgentRuntimeConfig
  }
  paddleOcr: {
    apiUrl: string
    token: string
    fileType: { pdf: 0; image: 1 }
  }
}

export type LoadKeystoneConfigOptions = {
  envFilePath?: string
}

export function loadKeystoneConfig(env: NodeJS.ProcessEnv = process.env, options: LoadKeystoneConfigOptions = {}): KeystoneConfig {
  const envFilePath = options.envFilePath ?? (env === process.env ? join(process.cwd(), ".env") : undefined)
  const mergedEnv = { ...loadEnvFile(envFilePath), ...env }
  const openrouterApiKey = mergedEnv.OPENROUTER_API_KEY ?? ""
  const defaultModel = mergedEnv.KEYSTONE_DEFAULT_MODEL ?? "openai/gpt-4.1-mini"

  return {
    rootDir: mergedEnv.KEYSTONE_ROOT_DIR ?? process.cwd(),
    opencode: {
      hostname: mergedEnv.KEYSTONE_OPENCODE_HOST ?? "127.0.0.1",
      port: Number(mergedEnv.KEYSTONE_OPENCODE_PORT ?? "4096"),
      timeoutMs: Number(mergedEnv.KEYSTONE_OPENCODE_TIMEOUT_MS ?? "10000"),
      openrouterApiKey,
    },
    agents: {
      observer: {
        agentName: "keystone-observer",
        providerID: "openrouter",
        modelID: mergedEnv.KEYSTONE_OBSERVER_MODEL ?? defaultModel,
        temperature: Number(mergedEnv.KEYSTONE_OBSERVER_TEMPERATURE ?? "0.1"),
        maxSteps: 4,
      },
      tutor: {
        agentName: "keystone-tutor",
        providerID: "openrouter",
        modelID: mergedEnv.KEYSTONE_TUTOR_MODEL ?? defaultModel,
        temperature: Number(mergedEnv.KEYSTONE_TUTOR_TEMPERATURE ?? "0.4"),
        maxSteps: 8,
      },
      distiller: {
        agentName: "keystone-distiller",
        providerID: "openrouter",
        modelID: mergedEnv.KEYSTONE_DISTILLER_MODEL ?? defaultModel,
        temperature: Number(mergedEnv.KEYSTONE_DISTILLER_TEMPERATURE ?? "0.2"),
        maxSteps: 8,
      },
    },
    paddleOcr: {
      apiUrl: mergedEnv.PADDLEOCR_API_URL ?? "",
      token: mergedEnv.PADDLEOCR_TOKEN ?? "",
      fileType: { pdf: 0, image: 1 },
    },
  }
}

function loadEnvFile(envFilePath?: string): NodeJS.ProcessEnv {
  if (!envFilePath || !existsSync(envFilePath)) return {}
  return parseEnvFile(readFileSync(envFilePath, "utf8"))
}

function parseEnvFile(content: string): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {}
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith("#")) continue
    const separatorIndex = line.indexOf("=")
    if (separatorIndex === -1) continue
    const key = line.slice(0, separatorIndex).trim()
    if (!key) continue
    env[key] = unquoteEnvValue(line.slice(separatorIndex + 1).trim())
  }
  return env
}

function unquoteEnvValue(value: string): string {
  if (value.length >= 2) {
    const quote = value[0]
    if ((quote === `"` || quote === "'") && value[value.length - 1] === quote) {
      return value.slice(1, -1)
    }
  }
  return value
}

export function buildOpencodeConfig(config: KeystoneConfig): OpenCodeConfig {
  return {
    enabled_providers: ["openrouter"],
    provider: {
      openrouter: {
        options: {
          apiKey: config.opencode.openrouterApiKey,
        },
      },
    },
    agent: {
      [config.agents.observer.agentName]: {
        mode: "primary",
        model: `${config.agents.observer.providerID}/${config.agents.observer.modelID}`,
        temperature: config.agents.observer.temperature,
        maxSteps: config.agents.observer.maxSteps,
        tools: { bash: false, edit: false, write: false },
        prompt: "You maintain Keystone thread routing, thread memory, and kcard drafts. Return JSON only.",
      },
      [config.agents.tutor.agentName]: {
        mode: "primary",
        model: `${config.agents.tutor.providerID}/${config.agents.tutor.modelID}`,
        temperature: config.agents.tutor.temperature,
        maxSteps: config.agents.tutor.maxSteps,
        prompt: "You are the Keystone tutor. Teach clearly using the supplied thread memory and resource paths.",
      },
      [config.agents.distiller.agentName]: {
        mode: "primary",
        model: `${config.agents.distiller.providerID}/${config.agents.distiller.modelID}`,
        temperature: config.agents.distiller.temperature,
        maxSteps: config.agents.distiller.maxSteps,
        prompt: "You distill Keystone thread memory and drafts into previewable KCards. Return JSON only.",
      },
    },
  }
}
