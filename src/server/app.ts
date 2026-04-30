import Fastify from "fastify"
import { z } from "zod"
import { loadKeystoneConfig } from "../config/config.js"
import { KeystoneFileStore } from "../storage/fileStore.js"
import { KeystoneService, type AgentFacade } from "../workflow/keystoneService.js"

export function createApp(options?: { rootDir?: string; agents?: AgentFacade }) {
  const app = Fastify({ logger: false })
  const config = loadKeystoneConfig({ ...process.env, KEYSTONE_ROOT_DIR: options?.rootDir ?? process.env.KEYSTONE_ROOT_DIR })

  app.post("/spaces/:space/chat", async (request) => {
    const params = z.object({ space: z.string().min(1) }).parse(request.params)
    const body = z.object({ message: z.string().min(1) }).parse(request.body)
    if (!options?.agents) throw new Error("Agent facade is not configured")
    const store = new KeystoneFileStore(config.rootDir, params.space)
    const service = new KeystoneService(store, config, options.agents)
    return service.chat(body.message)
  })

  return app
}
