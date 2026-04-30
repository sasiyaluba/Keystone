import { KeystoneAgents } from "../agents/keystoneAgents.js"
import { OpenCodeRunner } from "../agents/opencodeRunner.js"
import { loadKeystoneConfig } from "../config/config.js"
import { createApp } from "./app.js"

const config = loadKeystoneConfig()
const runner = new OpenCodeRunner(config)
const agents = new KeystoneAgents(config, runner)
const app = createApp({ rootDir: config.rootDir, agents })

const port = Number(process.env.PORT ?? "3000")
await app.listen({ host: "127.0.0.1", port })
console.log(`Keystone backend listening on http://127.0.0.1:${port}`)
