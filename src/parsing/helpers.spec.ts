import bolt11 from "bolt11"

import {
  decodeInvoiceString,
  getDescription,
  getDestination,
  getHashFromInvoice,
  getLightningInvoiceExpiryTime,
  InvalidLightningDestinationReason,
  lightningInvoiceHasExpired,
  parseBolt11Network,
  parsePaymentDestination,
  PaymentType,
} from "."

import type { Network } from "./types"

// A throwaway key: these invoices are signed only so bolt11 can decode them.
const PRIVATE_KEY = "e126f68f7eafcc8b74f54d269fe206be715000f94dac067d1c04a8ca3b2db734"
const PAYMENT_HASH = "0001020304050607080900010203040506070809000102030405060708090102"

const signedInvoice = ({
  network = "regtest",
  satoshis,
  millisatoshis,
  description,
  expireSeconds = 3600,
}: {
  network?: Network
  satoshis?: number
  millisatoshis?: string
  description?: string
  expireSeconds?: number
}): string => {
  const tags: bolt11.PaymentRequestObject["tags"] = [
    { tagName: "payment_hash", data: PAYMENT_HASH },
    description === undefined
      ? { tagName: "purpose_commit_hash", data: PAYMENT_HASH }
      : { tagName: "description", data: description },
    { tagName: "expire_time", data: expireSeconds },
  ]
  const unsigned = bolt11.encode(
    {
      network: parseBolt11Network(network),
      timestamp: Math.floor(Date.now() / 1000),
      ...(satoshis === undefined ? {} : { satoshis }),
      ...(millisatoshis === undefined ? {} : { millisatoshis }),
      tags,
    },
    false,
  )
  const signed = bolt11.sign(unsigned, PRIVATE_KEY).paymentRequest
  if (!signed) {
    throw new Error("bolt11 did not sign the test invoice")
  }
  return signed
}

const parse = (destination: string, network: Network = "regtest") =>
  parsePaymentDestination({ destination, network, lnAddressDomains: ["blink.sv"] })

describe("parseBolt11Network", () => {
  it.each([
    ["mainnet", "bc"],
    ["signet", "tbs"],
    ["regtest", "bcrt"],
    ["anything else", "bc"],
  ])("gives %s the %s prefix", (network, bech32) => {
    expect(parseBolt11Network(network).bech32).toBe(bech32)
  })
})

describe("bolt11 helpers", () => {
  const invoice = signedInvoice({ satoshis: 1000, description: "coffee" })
  const decoded = decodeInvoiceString(invoice, "regtest")

  it("decodes an invoice for the network", () => {
    expect(decoded.satoshis).toBe(1000)
  })

  it("reads the description, or nothing when the invoice commits to a hash instead", () => {
    expect(getDescription(decoded)).toBe("coffee")
    const withoutDescription = decodeInvoiceString(signedInvoice({}), "regtest")
    expect(getDescription(withoutDescription)).toBeUndefined()
  })

  it("reads the payee's node key", () => {
    expect(getDestination(decoded)).toBe(decoded.payeeNodeKey)
    expect(getDestination(decoded)).toMatch(/^0[23][0-9a-f]{64}$/u)
  })

  it("reads the payment hash, or nothing when the invoice carries none", () => {
    expect(getHashFromInvoice(invoice, "regtest")).toBe(PAYMENT_HASH)
    const tags = decoded.tags.filter((tag) => tag.tagName !== "payment_hash")
    const decodeSpy = jest
      .spyOn(bolt11, "decode")
      .mockReturnValueOnce({ ...decoded, tags } as ReturnType<typeof bolt11.decode>)
    expect(getHashFromInvoice(invoice, "regtest")).toBeUndefined()
    decodeSpy.mockRestore()
  })

  it("reports the expiry time, or NaN when the invoice has none", () => {
    expect(getLightningInvoiceExpiryTime(decoded)).toBe(decoded.timeExpireDate)
    const { timeExpireDate: _ignored, ...withoutExpiry } = decoded
    expect(
      getLightningInvoiceExpiryTime(withoutExpiry as bolt11.PaymentRequestObject),
    ).toBe(NaN)
    expect(lightningInvoiceHasExpired(withoutExpiry as bolt11.PaymentRequestObject)).toBe(
      false,
    )
  })

  // Public API: a JavaScript caller, or one casting, can pass no invoice at all. Both
  // answer "not expired" / "no time" rather than throwing.
  it("answers without throwing when given no invoice", () => {
    const missing = undefined as unknown as bolt11.PaymentRequestObject
    expect(lightningInvoiceHasExpired(missing)).toBe(false)
    expect(getLightningInvoiceExpiryTime(missing)).toBe(NaN)
  })
})

describe("parsePaymentDestination Lightning amounts", () => {
  it("takes the amount from an invoice priced in whole satoshis", () => {
    expect(parse(signedInvoice({ satoshis: 2100 }))).toMatchObject({
      valid: true,
      paymentType: PaymentType.Lightning,
      amount: 2100,
    })
  })

  it("converts an invoice priced in millisatoshis", () => {
    expect(parse(signedInvoice({ millisatoshis: "1500" }))).toMatchObject({
      valid: true,
      paymentType: PaymentType.Lightning,
      amount: 1.5,
    })
  })

  it("leaves the amount open for an invoice without one", () => {
    const parsed = parse(signedInvoice({}))
    expect(parsed).toMatchObject({ valid: true, paymentType: PaymentType.Lightning })
    expect((parsed as { amount?: number }).amount).toBeUndefined()
  })

  it("rejects an invoice whose checksum does not hold", () => {
    const invoice = signedInvoice({ satoshis: 1000 })
    const corrupted = `${invoice.slice(0, -5)}qqqqq`
    expect(parse(corrupted)).toEqual({
      valid: false,
      paymentType: PaymentType.Lightning,
      invalidReason: InvalidLightningDestinationReason.Unknown,
    })
  })
})

describe("parsePaymentDestination on-chain amounts (BIP 20)", () => {
  const address = "bcrt1qam64av6cyhjsgdwajjpe0l9z8ju4w7rjryecf3"
  const amountOf = (amount: string) =>
    (parse(`bitcoin:${address}?amount=${amount}`) as { amount?: number }).amount

  it.each([
    { kind: "decimal BTC", amount: "0.001", sats: 100000 },
    { kind: "decimal with a power-of-ten exponent", amount: "1X2", sats: 100 },
    { kind: "hexadecimal", amount: "x1", sats: 65536 },
    { kind: "hexadecimal with a fraction", amount: "x1.8", sats: 98304 },
    { kind: "hexadecimal with an exponent", amount: "x1X2", sats: 256 },
  ])("reads a $kind amount", ({ amount, sats }) => {
    expect(amountOf(amount)).toBe(sats)
  })
})

describe("parsePaymentDestination with unusual input", () => {
  // A JavaScript caller can pass any string: an unknown network parses as mainnet.
  it("reads an on-chain address against mainnet for a network it does not know", () => {
    expect(
      parse("bitcoin:1KP2uzAZYoNF6U8BkMBRdivLNujwSjtAQV", "unknown" as Network),
    ).toMatchObject({ valid: true, paymentType: PaymentType.Onchain })
  })

  it("rejects a phone number given as a bitcoin: URI", () => {
    expect(parse("bitcoin:+50376667777", "mainnet")).toEqual({
      valid: false,
      paymentType: PaymentType.Unknown,
    })
  })
})

describe("parsePaymentDestination input that names no destination", () => {
  it("does not take an empty lightning: URI for a phone number", () => {
    expect(parse("lightning:")).toMatchObject({ valid: false })
  })
})
