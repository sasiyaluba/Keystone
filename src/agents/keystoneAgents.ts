import type { KeystoneConfig } from "../config/config.js"
import type { KCardDraft, ThreadMemory } from "../domain/models.js"
import type { OpenCodeRunner } from "./opencodeRunner.js"
import { buildDistillerPrompt, buildObserverPrompt, buildTutorPrompt } from "./prompts.js"

export class KeystoneAgents {
  constructor(
    private readonly config: KeystoneConfig,
    private readonly runner: OpenCodeRunner,
  ) {}

  async tutor(input: {
    userMessage: string
    threadMemory: ThreadMemory
    linkedKcards: Array<{ id: string; title: string }>
    resourcePaths: string[]
    spaceRoot: string
  }): Promise<string> {
    return this.runner.runText({
      agent: this.config.agents.tutor,
      prompt: buildTutorPrompt(input),
    })
  }

  async observer(input: {
    userMessage: string
    tutorAnswer?: string
    threads: ThreadMemory[]
    targetThread?: ThreadMemory
    drafts?: KCardDraft[]
  }): Promise<string> {
    return this.runner.runText({
      agent: this.config.agents.observer,
      prompt: buildObserverPrompt(input),
    })
  }

  async distiller(input: {
    threadMemory: ThreadMemory
    drafts: KCardDraft[]
    existingKcards: Array<{ id: string; title: string; version: number }>
    spaceRoot: string
    revisionInstruction?: string
  }): Promise<string> {
    return this.runner.runText({
      agent: this.config.agents.distiller,
      prompt: buildDistillerPrompt(input),
    })
  }
}
