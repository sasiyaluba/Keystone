import { z } from "zod"

export const ISODateString = z.string().min(1)

export const CardTypeSchema = z.enum(["understanding", "definition"])
export type CardType = z.infer<typeof CardTypeSchema>

export const DraftStatusSchema = z.enum(["candidate", "distilled", "dismissed"])
export type DraftStatus = z.infer<typeof DraftStatusSchema>

export const PreviewStatusSchema = z.enum(["pending", "accepted", "rejected"])
export type PreviewStatus = z.infer<typeof PreviewStatusSchema>

export const SpaceMetaSchema = z.object({
  id: z.string(),
  name: z.string(),
  resourceIds: z.array(z.string()).default([]),
  turnIds: z.array(z.string()).default([]),
  threadIds: z.array(z.string()).default([]),
  draftIds: z.array(z.string()).default([]),
  kcardIds: z.array(z.string()).default([]),
  previewIds: z.array(z.string()).default([]),
  createdAt: ISODateString,
  updatedAt: ISODateString,
})
export type SpaceMeta = z.infer<typeof SpaceMetaSchema>

export const TurnSchema = z.object({
  id: z.string(),
  primaryThreadId: z.string(),
  userMessage: z.string(),
  tutorMessage: z.string(),
  createdAt: ISODateString,
})
export type Turn = z.infer<typeof TurnSchema>

export const ThreadMemorySchema = z.object({
  id: z.string(),
  title: z.string(),
  userQuestions: z.array(z.object({ turnId: z.string(), content: z.string(), createdAt: ISODateString })).default([]),
  tutorAnswerSummaries: z.array(z.object({ turnId: z.string(), summary: z.string(), createdAt: ISODateString })).default([]),
  draftIds: z.array(z.string()).default([]),
  linkedKcardIds: z.array(z.string()).default([]),
  updatedAt: ISODateString,
})
export type ThreadMemory = z.infer<typeof ThreadMemorySchema>

export const KCardDraftSchema = z.object({
  id: z.string(),
  threadId: z.string(),
  title: z.string(),
  cardType: CardTypeSchema,
  reason: z.string(),
  sourceTurnIds: z.array(z.string()).default([]),
  status: DraftStatusSchema.default("candidate"),
  updatedAt: ISODateString,
})
export type KCardDraft = z.infer<typeof KCardDraftSchema>

export const KCardSchema = z.object({
  id: z.string(),
  threadId: z.string(),
  title: z.string(),
  cardType: CardTypeSchema,
  content: z.string(),
  sourceTurnIds: z.array(z.string()).default([]),
  resourceIds: z.array(z.string()).default([]),
  version: z.number().int().positive(),
  status: z.literal("saved").default("saved"),
  createdAt: ISODateString,
  updatedAt: ISODateString,
})
export type KCard = z.infer<typeof KCardSchema>

export const KCardPreviewSchema = z.object({
  id: z.string(),
  threadId: z.string(),
  operation: z.enum(["create", "update"]),
  proposedKcard: KCardSchema,
  basedOnDraftIds: z.array(z.string()).default([]),
  revisionHistory: z.array(z.string()).default([]),
  status: PreviewStatusSchema.default("pending"),
})
export type KCardPreview = z.infer<typeof KCardPreviewSchema>

export const ResourceMetaSchema = z.object({
  id: z.string(),
  originalName: z.string(),
  path: z.string(),
  mimeType: z.string(),
  createdAt: ISODateString,
})
export type ResourceMeta = z.infer<typeof ResourceMetaSchema>
