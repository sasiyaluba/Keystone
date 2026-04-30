import { access, mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"
import {
  KCardDraftSchema,
  KCardPreviewSchema,
  SpaceMetaSchema,
  ThreadMemorySchema,
  TurnSchema,
  type KCardDraft,
  type KCardPreview,
  type SpaceMeta,
  type ThreadMemory,
  type Turn,
} from "../domain/models.js"

export function nowIso(): string {
  return new Date().toISOString()
}

export class KeystoneFileStore {
  readonly spaceRoot: string

  constructor(
    readonly rootDir: string,
    readonly spaceName: string,
  ) {
    this.spaceRoot = join(rootDir, ".keystone", spaceName)
  }

  async init(): Promise<SpaceMeta> {
    await Promise.all([
      mkdir(this.resolve("raws/turns"), { recursive: true }),
      mkdir(this.resolve("raws/resources"), { recursive: true }),
      mkdir(this.resolve("memories/threads"), { recursive: true }),
      mkdir(this.resolve("artifacts/drafts"), { recursive: true }),
      mkdir(this.resolve("artifacts/kcards"), { recursive: true }),
      mkdir(this.resolve("artifacts/previews"), { recursive: true }),
    ])
    if (await this.exists("meta.json")) return this.loadMeta()
    const at = nowIso()
    const meta: SpaceMeta = {
      id: `space_${this.spaceName}`,
      name: this.spaceName,
      resourceIds: [],
      turnIds: [],
      threadIds: [],
      draftIds: [],
      kcardIds: [],
      previewIds: [],
      createdAt: at,
      updatedAt: at,
    }
    await this.saveMeta(meta)
    return meta
  }

  resolve(relativePath: string): string {
    return join(this.spaceRoot, relativePath)
  }

  async exists(relativePath: string): Promise<boolean> {
    try {
      await access(this.resolve(relativePath))
      return true
    } catch {
      return false
    }
  }

  async loadMeta(): Promise<SpaceMeta> {
    return SpaceMetaSchema.parse(await this.readJson("meta.json"))
  }

  async saveMeta(meta: SpaceMeta): Promise<void> {
    await this.writeJson("meta.json", { ...meta, updatedAt: nowIso() })
  }

  async saveTurn(turn: Turn): Promise<void> {
    await this.writeJson(`raws/turns/${turn.id}.json`, TurnSchema.parse(turn))
    const meta = await this.loadMeta()
    if (!meta.turnIds.includes(turn.id)) meta.turnIds.push(turn.id)
    await this.saveMeta(meta)
  }

  async loadTurn(id: string): Promise<Turn> {
    return TurnSchema.parse(await this.readJson(`raws/turns/${id}.json`))
  }

  async saveThreadMemory(memory: ThreadMemory): Promise<void> {
    await this.writeJson(`memories/threads/${memory.id}.json`, ThreadMemorySchema.parse(memory))
    const meta = await this.loadMeta()
    if (!meta.threadIds.includes(memory.id)) meta.threadIds.push(memory.id)
    await this.saveMeta(meta)
  }

  async loadThreadMemory(id: string): Promise<ThreadMemory> {
    return ThreadMemorySchema.parse(await this.readJson(`memories/threads/${id}.json`))
  }

  async loadThreadMemories(): Promise<ThreadMemory[]> {
    const meta = await this.loadMeta()
    return Promise.all(meta.threadIds.map((id) => this.loadThreadMemory(id)))
  }

  async saveDraft(draft: KCardDraft): Promise<void> {
    await this.writeJson(`artifacts/drafts/${draft.id}.json`, KCardDraftSchema.parse(draft))
    const meta = await this.loadMeta()
    if (!meta.draftIds.includes(draft.id)) meta.draftIds.push(draft.id)
    await this.saveMeta(meta)
  }

  async loadThreadDrafts(threadId: string): Promise<KCardDraft[]> {
    const meta = await this.loadMeta()
    const drafts = await Promise.all(meta.draftIds.map((id) => this.readJson(`artifacts/drafts/${id}.json`).then(KCardDraftSchema.parse)))
    return drafts.filter((draft) => draft.threadId === threadId)
  }

  async savePreview(preview: KCardPreview): Promise<void> {
    await this.writeJson(`artifacts/previews/${preview.id}.json`, KCardPreviewSchema.parse(preview))
    const meta = await this.loadMeta()
    if (!meta.previewIds.includes(preview.id)) meta.previewIds.push(preview.id)
    await this.saveMeta(meta)
  }

  private async readJson(relativePath: string): Promise<unknown> {
    return JSON.parse(await readFile(this.resolve(relativePath), "utf8"))
  }

  private async writeJson(relativePath: string, value: unknown): Promise<void> {
    const path = this.resolve(relativePath)
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, `${JSON.stringify(value, null, 2)}\n`, "utf8")
  }
}
