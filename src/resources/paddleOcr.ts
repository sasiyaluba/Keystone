import { readFile } from "node:fs/promises"

export type PaddleOcrParseInput = {
  filePath: string
  apiUrl: string
  token: string
  fetchImpl?: typeof fetch
}

export type PaddleOcrParseResult = {
  markdown: string
  raw: unknown
}

export async function parsePdfWithPaddleOcr(input: PaddleOcrParseInput): Promise<PaddleOcrParseResult> {
  const fetcher = input.fetchImpl ?? fetch
  const file = await readFile(input.filePath)
  const payload = {
    file: file.toString("base64"),
    fileType: 0,
    useDocOrientationClassify: false,
    useDocUnwarping: false,
    useTextlineOrientation: false,
    useChartRecognition: false,
  }
  const response = await fetcher(input.apiUrl, {
    method: "POST",
    headers: {
      Authorization: `token ${input.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    throw new Error(`PaddleOCR request failed with status ${response.status}`)
  }
  const raw = await response.json()
  const pages = extractLayoutPages(raw)
  const markdown = pages
    .map((page) => page?.markdown?.text ?? "")
    .filter(Boolean)
    .join("\n\n")
  return { markdown, raw }
}

function extractLayoutPages(raw: unknown): Array<{ markdown?: { text?: string } }> {
  if (!isObject(raw) || !isObject(raw.result) || !Array.isArray(raw.result.layoutParsingResults)) {
    throw new Error("PaddleOCR response missing result.layoutParsingResults")
  }
  return raw.result.layoutParsingResults as Array<{ markdown?: { text?: string } }>
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}
