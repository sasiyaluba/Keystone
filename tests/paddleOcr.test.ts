import { mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { parsePdfWithPaddleOcr } from "../src/resources/paddleOcr.js"

let root = ""

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "keystone-ocr-"))
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
  vi.restoreAllMocks()
})

describe("parsePdfWithPaddleOcr", () => {
  it("posts base64 pdf to layout-parsing and returns markdown text", async () => {
    const file = join(root, "sample.pdf")
    await writeFile(file, Buffer.from("%PDF sample"))
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        result: {
          layoutParsingResults: [
            { markdown: { text: "# Page 1\nETH transaction lifecycle", images: {} } },
            { markdown: { text: "# Page 2\nNonce", images: {} } },
          ],
        },
      }),
    }))

    const result = await parsePdfWithPaddleOcr({
      filePath: file,
      apiUrl: "https://example.com/layout-parsing",
      token: "token",
      fetchImpl: fetchMock as unknown as typeof fetch,
    })

    expect(result.markdown).toContain("ETH transaction lifecycle")
    expect(result.markdown).toContain("Nonce")
    expect(fetchMock).toHaveBeenCalledOnce()
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(init?.headers).toMatchObject({ Authorization: "token token", "Content-Type": "application/json" })
    expect(JSON.parse(String(init?.body)).fileType).toBe(0)
  })
})
