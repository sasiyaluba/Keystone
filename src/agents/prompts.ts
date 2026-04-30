import type { KCardDraft, ThreadMemory } from "../domain/models.js"

export function buildTutorPrompt(input: {
  userMessage: string
  threadMemory: ThreadMemory
  linkedKcards: Array<{ id: string; title: string }>
  resourcePaths: string[]
  spaceRoot: string
}): string {
  return [
    "You are Keystone Tutor Agent.",
    "Answer the user naturally and clearly.",
    "Use the supplied thread_memory as the default context.",
    `If you need raw turns, inspect files under ${input.spaceRoot}/raws/turns.`,
    `If you need resources, inspect files under ${input.spaceRoot}/raws/resources.`,
    "",
    `Current user message: ${input.userMessage}`,
    `Thread title: ${input.threadMemory.title}`,
    `Thread memory: ${JSON.stringify(input.threadMemory, null, 2)}`,
    `Linked KCards: ${JSON.stringify(input.linkedKcards, null, 2)}`,
    `Resource paths: ${JSON.stringify(input.resourcePaths, null, 2)}`,
  ].join("\n")
}

export function buildObserverPrompt(input: {
  userMessage: string
  tutorAnswer?: string
  threads: ThreadMemory[]
  targetThread?: ThreadMemory
  drafts?: KCardDraft[]
}): string {
  return [
    "You are Keystone Observer Agent. Return strict JSON only.",
    "Responsibilities: route user message to one primary thread; update thread_memory; update kcard drafts.",
    "thread_memory must only contain user_questions and tutor_answer_summaries.",
    `Input: ${JSON.stringify(input, null, 2)}`,
  ].join("\n")
}

export function buildDistillerPrompt(input: {
  threadMemory: ThreadMemory
  drafts: KCardDraft[]
  existingKcards: Array<{ id: string; title: string; version: number }>
  spaceRoot: string
  revisionInstruction?: string
}): string {
  return [
    "You are Keystone Distiller Agent. Return strict JSON only.",
    "Create or update one preview KCard for the whole thread.",
    `If evidence is needed, inspect raw turns under ${input.spaceRoot}/raws/turns.`,
    `If resources are needed, inspect files under ${input.spaceRoot}/raws/resources.`,
    `Input: ${JSON.stringify(input, null, 2)}`,
  ].join("\n")
}
