import { describe, expect, it } from "vitest"
import { version } from "../src/index.js"

describe("backend skeleton", () => {
  it("exports a version string", () => {
    expect(version).toBe("0.1.0")
  })
})
