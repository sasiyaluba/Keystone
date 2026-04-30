import type { KeystoneConfig } from "../config/config.js"
import { KCardDraftSchema, type KCardDraft, type ThreadMemory, type Turn } from "../domain/models.js"
import { KeystoneFileStore, nowIso } from "../storage/fileStore.js"

export type AgentFacade = {
  tutor(input: { userMessage: string; threadMemory: ThreadMemory; linkedKcards: Array<{ id: string; title: string }>; resourcePaths: string[]; spaceRoot: string }): Promise<string>
  observer(input: { userMessage: string; tutorAnswer?: string; threads: ThreadMemory[]; targetThread?: ThreadMemory; drafts?: KCardDraft[] }): Promise<string>
  distiller(input: unknown): Promise<string>
}

type ObserverResult = {
  primaryThreadId: string
  title: string
  tutorAnswerSummary: string
  draft?: { title: string; cardType: "understanding" | "definition"; reason: string }
}

export class KeystoneService {
  constructor(
    private readonly store: KeystoneFileStore,
    private readonly config: KeystoneConfig,
    private readonly agents: AgentFacade,
  ) {}

  async chat(userMessage: string): Promise<{ turnId: string; threadId: string; tutorAnswer: string }> {
    await this.store.init()
    const threads = await this.store.loadThreadMemories()
    const routingRaw = await this.agents.observer({ userMessage, threads })
    const routing = parseObserverResult(routingRaw, userMessage)

    const now = nowIso()
    let memory = threads.find((thread) => thread.id === routing.primaryThreadId)
    if (!memory) {
      memory = {
        id: routing.primaryThreadId,
        title: routing.title,
        userQuestions: [],
        tutorAnswerSummaries: [],
        draftIds: [],
        linkedKcardIds: [],
        updatedAt: now,
      }
      await this.store.saveThreadMemory(memory)
    }

    const meta = await this.store.loadMeta()
    const tutorAnswer = await this.agents.tutor({
      userMessage,
      threadMemory: memory,
      linkedKcards: [],
      resourcePaths: meta.resourceIds.map((id) => this.store.resolve(`raws/resources/${id}.md`)),
      spaceRoot: this.store.spaceRoot,
    })
    const updateRaw = await this.agents.observer({
      userMessage,
      tutorAnswer,
      threads,
      targetThread: memory,
      drafts: await this.store.loadThreadDrafts(memory.id),
    })
    const update = parseObserverResult(updateRaw, userMessage)

    const currentMeta = await this.store.loadMeta()
    const turnId = `turn_${String(currentMeta.turnIds.length + 1).padStart(3, "0")}`
    const turn: Turn = { id: turnId, primaryThreadId: memory.id, userMessage, tutorMessage: tutorAnswer, createdAt: now }
    await this.store.saveTurn(turn)

    memory.userQuestions.push({ turnId, content: userMessage, createdAt: now })
    memory.tutorAnswerSummaries.push({ turnId, summary: update.tutorAnswerSummary, createdAt: now })
    memory.updatedAt = now
    await this.store.saveThreadMemory(memory)

    if (update.draft) {
      const draft = KCardDraftSchema.parse({
        id: `draft_${memory.id}`,
        threadId: memory.id,
        title: update.draft.title,
        cardType: update.draft.cardType,
        reason: update.draft.reason,
        sourceTurnIds: [turnId],
        status: "candidate",
        updatedAt: now,
      })
      if (!memory.draftIds.includes(draft.id)) memory.draftIds.push(draft.id)
      await this.store.saveDraft(draft)
      await this.store.saveThreadMemory(memory)
    }

    return { turnId, threadId: memory.id, tutorAnswer }
  }
}

function parseObserverResult(raw: string, userMessage: string): ObserverResult {
  try {
    return JSON.parse(raw) as ObserverResult
  } catch {
    const title = userMessage.trim().replace(/[？?.。]+$/, "").slice(0, 32) || "General"
    return {
      primaryThreadId: `thread_${title.replace(/[^\w]+/gu, "_").replace(/^_+|_+$/g, "").toLowerCase() || "general"}`,
      title,
      tutorAnswerSummary: "",
    }
  }
}
