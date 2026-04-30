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

export function loadKeystoneConfig(env: NodeJS.ProcessEnv = process.env): KeystoneConfig {
  const openrouterApiKey = env.OPENROUTER_API_KEY ?? ""
  const defaultModel = env.KEYSTONE_DEFAULT_MODEL ?? "openai/gpt-4.1-mini"

  return {
    rootDir: env.KEYSTONE_ROOT_DIR ?? process.cwd(),
    opencode: {
      hostname: env.KEYSTONE_OPENCODE_HOST ?? "127.0.0.1",
      port: Number(env.KEYSTONE_OPENCODE_PORT ?? "4096"),
      timeoutMs: Number(env.KEYSTONE_OPENCODE_TIMEOUT_MS ?? "10000"),
      openrouterApiKey,
    },
    agents: {
      observer: {
        agentName: "keystone-observer",
        providerID: "openrouter",
        modelID: env.KEYSTONE_OBSERVER_MODEL ?? defaultModel,
        temperature: Number(env.KEYSTONE_OBSERVER_TEMPERATURE ?? "0.1"),
        maxSteps: 4,
      },
      tutor: {
        agentName: "keystone-tutor",
        providerID: "openrouter",
        modelID: env.KEYSTONE_TUTOR_MODEL ?? defaultModel,
        temperature: Number(env.KEYSTONE_TUTOR_TEMPERATURE ?? "0.4"),
        maxSteps: 8,
      },
      distiller: {
        agentName: "keystone-distiller",
        providerID: "openrouter",
        modelID: env.KEYSTONE_DISTILLER_MODEL ?? defaultModel,
        temperature: Number(env.KEYSTONE_DISTILLER_TEMPERATURE ?? "0.2"),
        maxSteps: 8,
      },
    },
    paddleOcr: {
      apiUrl: env.PADDLEOCR_API_URL ?? "",
      token: env.PADDLEOCR_TOKEN ?? "",
      fileType: { pdf: 0, image: 1 },
    },
  }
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
