/** cli.ts runs on import: each case sets argv, then loads a fresh copy. */
const EXITED = new Error("process.exit")

const runCli = (args: string[]) => {
  const argv = process.argv
  process.argv = ["node", "cli.ts", ...args]
  const exit = jest.spyOn(process, "exit").mockImplementation(() => {
    throw EXITED
  })
  const error = jest.spyOn(console, "error").mockImplementation(() => undefined)
  const info = jest.spyOn(console, "info").mockImplementation(() => undefined)
  let exited = false
  try {
    jest.isolateModules(() => {
      // cli.ts runs on load, so it is loaded, not imported
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require("./cli")
    })
  } catch (err) {
    if (err !== EXITED) {
      throw err
    }
    exited = true
  } finally {
    process.argv = argv
  }
  const result = {
    exited,
    exitCode: exit.mock.calls[0]?.[0],
    errors: error.mock.calls,
    printed: info.mock.calls.map(([text]) => JSON.parse(text as string)),
  }
  jest.restoreAllMocks()
  return result
}

describe("cli", () => {
  afterEach(() => {
    jest.dontMock("./parsing/index")
  })

  it("prints its usage and exits 1 without a destination", () => {
    const run = runCli([])
    expect(run.exited).toBe(true)
    expect(run.exitCode).toBe(1)
    expect(run.errors[0][0]).toMatch(/^Usage: pnpm cli <destination>/u)
  })

  it("parses a destination on mainnet by default and prints the result", () => {
    const run = runCli(["bitcoin:1KP2uzAZYoNF6U8BkMBRdivLNujwSjtAQV"])
    expect(run.exited).toBe(false)
    expect(run.printed).toEqual([
      expect.objectContaining({ valid: true, paymentType: "onchain" }),
    ])
  })

  it("passes the network, the lightning address domains and the phone domain on", () => {
    const run = runCli([
      "+50370123456",
      "signet",
      "blink.sv,other.sv",
      "phone.example.com",
    ])
    expect(run.printed).toEqual([
      expect.objectContaining({ lnurl: "+50370123456@phone.example.com" }),
    ])
  })

  it("reports a parser failure and exits 1", () => {
    jest.doMock("./parsing/index", () => ({
      parsePaymentDestination: () => {
        throw new Error("parser down")
      },
    }))
    const run = runCli(["anything"])
    expect(run.exitCode).toBe(1)
    expect(run.errors[0]).toEqual([
      "Error parsing payment destination:",
      new Error("parser down"),
    ])
  })
})
