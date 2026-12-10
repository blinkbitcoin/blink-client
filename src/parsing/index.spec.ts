/* eslint-disable max-lines */
import {
  InvalidIntraledgerReason,
  InvalidLightningDestinationReason,
  InvalidOnchainDestinationReason,
  OnchainPaymentDestination,
  parsePaymentDestination,
  PaymentType,
} from "."

import type { Network } from "./types"
import * as merchants from "./merchants"

const p2pkh = "1KP2uzAZYoNF6U8BkMBRdivLNujwSjtAQV"
const p2sh = "3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy"
const bech32 = "bc1qdx09anw82zhujxzzsn56mruv8qvd33czzy9apt"
const bech32Caps = "BC1QW508D6QEJXTDG4Y5R3ZARVARY0C5XW7KV8F3T4"
const p2tr = "bc1p7whyata0zqnq7zss8ystshjyneegevjcvd4vcrtgzpzcz5ldvemsnxlatd"
const p2pkhPrefix = "bitcoin:1KP2uzAZYoNF6U8BkMBRdivLNujwSjtAQV"
const p2shPrefix = "bitcoin:3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy"
const bech32Prefix = "bitcoin:bc1qdx09anw82zhujxzzsn56mruv8qvd33czzy9apt"
const bech32CapsPrefix = "bitcoin:BC1QW508D6QEJXTDG4Y5R3ZARVARY0C5XW7KV8F3T4"

const bech32Regtest = "bcrt1qam64av6cyhjsgdwajjpe0l9z8ju4w7rjryecf3"
const bech32Signet = "tb1q0g444vcyy53pza03zsel3tcwdejt9z5kq3w385aqgazpfxjhsr0qhds7p5"

const lnUrlInvoice =
  "lnurl1dp68gurn8ghj7mrw9e3xjarrda5kucn9v93kstnrdakj7tnhv4kxctttdehhwm30d3h82unvwqhhxctdv4eqztzfux"
const lnUrlW = `lnurlw://cards.blink.sv/cards?p=ABCABCABCABCABCBACBACB&c=ABCABCABCABC`
const lnUrlP = `lnurlp://testcallback.com/abc`
const lnUrlInvoiceWithFallback = `https://fallback.com?lightning=${lnUrlInvoice}`
const lnUrlInvoiceWithProtocol = `lightning:${lnUrlInvoice}`
const internalLnAddress = "username@blink.sv"
const externalLnAddress = "username@external.com"

// Blink pay code QRs: bech32 of https://pay.blink.sv/.well-known/lnurlp/username,
// the same endpoint with a pinned ?amount=1000, and an external LNURL server.
const payCodeLnurl =
  "lnurl1dp68gurn8ghj7urp0yhxymrfde4juumk9uh8wetvdskkkmn0wahz7mrww4excup0w4ek2unwv9kk28z4rmr"
const payCodeLnurlWithAmount =
  "lnurl1dp68gurn8ghj7urp0yhxymrfde4juumk9uh8wetvdskkkmn0wahz7mrww4excup0w4ek2unwv9kk20mpd4hh2mn585cnqvpsk9qdwf"
const externalPayCodeLnurl =
  "lnurl1dp68gurn8ghj7etcw3jhymnpdshxxmmd9uh8wetvdskkkmn0wahz7mrww4excup0w4ek2unwv9kk2qwn37d"
// https://pay.blink.sv/some/other/path — an internal host, but not an lnurlp endpoint
const internalNonLnurlpLnurl =
  "lnurl1dp68gurn8ghj7urp0yhxymrfde4juumk9aek7mt99ahhg6r9wghhqct5dqssae64"
// decodes to the bare string "not-a-url-at-all"
const nonUrlLnurl = "lnurl1dehhgttp946hympdv96z6ctvdsvthy9h"
// The same pay host, with endpoints that name an account no lightning address can:
// a phone number, a percent-encoded username, a broken encoding, and too short a segment.
const payCodePhoneLnurl =
  "lnurl1dp68gurn8ghj7urp0yhxymrfde4juumk9uh8wetvdskkkmn0wahz7mrww4excup09v6nqvehxqcrqvpsxqcqfst4cn"
const payCodeEncodedUsernameLnurl =
  "lnurl1dp68gurn8ghj7urp0yhxymrfde4juumk9uh8wetvdskkkmn0wahz7mrww4excup0v9kz2d3evdjsrmu4zx"
const payCodeMalformedEncodingLnurl =
  "lnurl1dp68gurn8ghj7urp0yhxymrfde4juumk9uh8wetvdskkkmn0wahz7mrww4excup0v9kz27n6d93k2pfrhyq"
const payCodeShortUsernameLnurl =
  "lnurl1dp68gurn8ghj7urp0yhxymrfde4juumk9uh8wetvdskkkmn0wahz7mrww4excup0v93qkz73e9"
// https://blink.sv/.well-known/lnurlp/username — served by the canonical domain itself
const payCodeOnCanonicalDomainLnurl =
  "lnurl1dp68gurn8ghj7cnvd9hxktnnwchjuam9d3kz66mwdamkutmvde6hymrs9a6hxetjdesk6eg78tm8l"

const lnInvoice =
  "LNBC6864270N1P05ZVJJPP5FPEHVLV3DD2R76065R9V0L3N8QV9MFWU9RYHVPJ5XSZ3P4HY734QDZHXYSV89EQYVMZQSNFW3PXCMMRDDPX7MMDYPP8YATWVD5ZQMMWYPQH2EM4WD6ZQVESYQ5YYUN4DE3KSGZ0DEK8J2GCQZPGXQRRSS6LQA5JLLVUGLW5TPSUG4S2TMT5C8FNERR95FUH8HTCSYX52CP3WZSWJ32XJ5GEWYFN7MG293V6JLA9CZ8ZNDHWDHCNNKUL2QKF6PJLSPJ2NL3J"

const lntbInvoice =
  "lntb1m1pd2awsppp54q20f42rpuzapqpxl4l5a2vhrm89pth7rj0nv3fyqvkl89hc8myqdqqcqzysms67f23xktazlazsjdwvqv7j59c34q5vqp4gnmddpkmlwqpufecxf9ledyq0ma495wrak26nvq5qcg6lgw7zwfy5yq4w54ux7qay3tsqrg02mh"

const lnbcrtInvoice =
  "lnbcrt1u1psjhly3pp5mxvvnc6aw00vtvx004xrt05vfmy3nthxdd5cmyfxv45y66mfpxxqdqqcqzpgxqyz5vqsp5v399u058lal7u3dzswtntktg93wzdtggr2sqqkzy5t6ffd0n4pgq9qyyssqk204pw6as2599mdrefqx5lrycjax5559xnv2lrp9m4wpqavk6enkmtme09yxdt56552mx6v8eg9gpwxvl9mn0t5dea2gtmajzmukffsph8074z"

const expiredLNInvoice =
  "LNBC11245410N1P05Z2LTPP52W2GX57TZVLM09SWZ8M0CAWGQPVTL3KUWZA836H5LG6HK2N2PRYQDPHXYSV89EQYVMJQSNFW3PXCMMRDDZXJMNWV4EZQST4VA6HXAPQXGU8G6QCQZPGXQRRSSVS7S2WT4GX90MQC9CVMA8UYDSTX5P0FA68V03U96HQDPFCT9DGDQQSENNAAGAXND6664CTKV88GMQ689LS0J7FFAD4DRN6SPLXAXZ0CQYZAU9Q"

const cashappInvoiceQR =
  "bitcoin:BC1Q5J58AAKAJGNZ78W2924WAJKGQLPS5CT6QXGR5E?amount=0.00025177&lightning=LNBC251770N1PJKUCFDDQDGDSHX6PQG9C8QPP5T9ZKQFZW905W3A2VZEL4VCZHQG40Q9FM0VZGCJ3DWC203KT9V4MQSP5DEYZWTU6HSSSLKDEWFH3FYR8K2YD3L7XA8KLNSVC4JP4XFK6LTCS9QRSGQCQPCXQY8AYQRZJQV06K0M23T593PNGL0JT7N9WZNP64FQNGVCTZ7VTS8NQ4TUKVTLJQZG0K5QQT0QQQSQQQQQQQQQQQQQQ9GRZJQTSJY9P55GDCEEVP36FVDMRKXQVZFHY8AK2TGC5ZGTJTRA9XLAZ97Z965UQQTQCQQQQQQQQQQQQQQQQQ9G6LA8G90SULF7X0XAF7XUMATK57KF733X04S8027XKZZJK945DZYKZWTQY63FARFWYSNKDGHHMU74KXVE9KUR3624ETHDKT60CGCJL2SQZ9V7LT"

const btcpayServerQR =
  "bitcoin:BC1QUZ8NQRJ3UX86QEHT4F6QQNC75XMNRGCE06ASCH?amount=0.00025885&pj=https://pay.pavlenex.com/BTC/pj&lightning=LNBC258850N1PJKUC3KSP5DKXUDY39Z3PAG74FGE6LGCWA6UHAN084MUU3SRPLXML4NY8FSLPSPP58JJ3Q9A6C9EQ2CTPRCUNGF5RNPQ6A9TRCLSD6GFSQ0JRWZWAX3PQDRQ2PSKJEPQW3HJQ5RPWEKX2MN90QSYGMMWV96XJMMWYQ5Y7UNYV4EZQJ2Y8GS9V5RTXVCNY7PKVEV8Q6262DPN2DJPD5UNXJEFXQR3J0CQPJRZJQTTFTVQU0F5SNECKEP3LKWDUT7MMHHPCYJMLMNJN4HZE8ED7PQ88XRRTWYQQ9USQQYQQQZNDQQQQQXCQ2Q9QXPQYSGQKYWUNGZ5TNRDXKLRHW968GMW3TUECTSSU4STH3MRWLJDUEG9JNVRNFYMJJZN8J5GAWEURCFRW6477MZTVZQAAQX5678NP8TPGPM6EPCQ9NWAGG"

const checkOnChain = (address: string, network: Network) => {
  const destination = parsePaymentDestination({
    destination: address,
    network,
    lnAddressDomains: [],
  })

  if (destination.paymentType !== PaymentType.Onchain) {
    throw Error("Expected onchain payment")
  }
  if (destination.valid !== true) {
    throw Error("Expected valid payment destination")
  }
}

const checkOnChainFail = (address: string, network: Network) => {
  const destination = parsePaymentDestination({
    destination: address,
    network,
    lnAddressDomains: [],
  })
  if (destination.paymentType !== PaymentType.Onchain) {
    throw Error("Expected onchain payment")
  }
  if (destination.valid !== false) {
    throw Error("Expected invalid payment destination")
  }
}

describe("parsePaymentDestination validations", () => {
  it("classifies empty input as unknown", () => {
    const result = parsePaymentDestination({
      destination: "",
      network: "mainnet",
      lnAddressDomains: [],
    })
    expect(result.paymentType).toBe(PaymentType.NullInput)
  })

  it("validates an lnurl destination", () => {
    const result = parsePaymentDestination({
      destination: lnUrlInvoice,
      network: "mainnet",
      lnAddressDomains: [],
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: lnUrlInvoice,
        isMerchant: false,
      }),
    )
    expect(result).not.toHaveProperty("merchant")
  })

  it("validates an lnurlw destination", () => {
    const result = parsePaymentDestination({
      destination: lnUrlW,
      network: "mainnet",
      lnAddressDomains: [],
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: lnUrlW,
        isMerchant: false,
      }),
    )
  })

  it("validates an lnUrlP destination", () => {
    const result = parsePaymentDestination({
      destination: lnUrlP,
      network: "mainnet",
      lnAddressDomains: [],
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: lnUrlP,
        isMerchant: false,
      }),
    )
  })

  it("validates an lnurl destination with fallback url", () => {
    const result = parsePaymentDestination({
      destination: lnUrlInvoiceWithFallback,
      network: "mainnet",
      lnAddressDomains: [],
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: lnUrlInvoice,
        isMerchant: false,
      }),
    )
  })

  it("validates an lnurl destination with a protocol", () => {
    const result = parsePaymentDestination({
      destination: lnUrlInvoiceWithProtocol,
      network: "mainnet",
      lnAddressDomains: [],
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: lnUrlInvoice,
        isMerchant: false,
      }),
    )
  })

  it("validates an internal lightning address", () => {
    const result = parsePaymentDestination({
      destination: internalLnAddress,
      network: "mainnet",
      lnAddressDomains: ["blink.sv"],
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Intraledger,
        handle: "username",
      }),
    )
  })

  it("routes an EVM-shaped Blink lightning address internally", () => {
    const handle = "0xde709f2102306220921060314715629080e2fb77"
    const result = parsePaymentDestination({
      destination: `${handle}@blink.sv`,
      network: "mainnet",
      lnAddressDomains: ["blink.sv"],
    })

    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Intraledger,
        handle,
      }),
    )
  })

  it("validates an external lightning address", () => {
    const result = parsePaymentDestination({
      destination: externalLnAddress,
      network: "mainnet",
      lnAddressDomains: ["blink.sv"],
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: externalLnAddress,
        isMerchant: false,
      }),
    )
  })

  it("validates a lightning address with protocol", () => {
    const result = parsePaymentDestination({
      destination: `lightning:${externalLnAddress}`,
      network: "mainnet",
      lnAddressDomains: ["blink.sv"],
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: externalLnAddress,
        isMerchant: false,
      }),
    )
  })
})

describe("parsePaymentDestination OnChain", () => {
  it("rejects a bitcoin URI whose amount does not parse", () => {
    const result = parsePaymentDestination({
      destination: `bitcoin:${bech32}?amount=not-a-number`,
      network: "mainnet",
      lnAddressDomains: ["blink.sv"],
    })
    expect(result).toEqual({
      valid: false,
      paymentType: PaymentType.Onchain,
      invalidReason: InvalidOnchainDestinationReason.InvalidAmount,
    })
  })

  it("validates bitcoin address mainnet", () => {
    checkOnChain(p2pkh, "mainnet")
    checkOnChain(p2sh, "mainnet")
    checkOnChain(bech32, "mainnet")
    checkOnChain(bech32Caps, "mainnet")
    checkOnChain(p2pkhPrefix, "mainnet")
    checkOnChain(p2shPrefix, "mainnet")
    checkOnChain(bech32Prefix, "mainnet")
    checkOnChain(bech32CapsPrefix, "mainnet")
    checkOnChain(p2tr, "mainnet")

    checkOnChainFail(bech32Regtest, "mainnet")
    checkOnChainFail(bech32Signet, "mainnet")
  })

  it("validates bitcoin address signet", () => {
    checkOnChain(bech32Signet, "signet")

    checkOnChainFail(bech32Regtest, "signet")
    checkOnChainFail(bech32, "signet")
  })

  it("validates bitcoin address regtest", () => {
    checkOnChain(bech32Regtest, "regtest")

    checkOnChainFail(p2pkh, "regtest")
    checkOnChainFail(bech32Signet, "regtest")
  })

  it("validates an onchain destination with amount ", () => {
    const addressAmount = "bc1qdx09anw82zhujxzzsn56mruv8qvd33czzy9apt?amount=0.00122"

    const paymentDestination = parsePaymentDestination({
      destination: addressAmount,
      network: "mainnet",
      lnAddressDomains: [],
    })

    expect(paymentDestination).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Onchain,
        valid: true,
        amount: 122000,
      }),
    )
  })

  it("validates an onchain destination without amount", () => {
    const addressNoAmount = "bc1qdx09anw82zhujxzzsn56mruv8qvd33czzy9apt"

    const paymentDestination = parsePaymentDestination({
      destination: addressNoAmount,
      network: "mainnet",
      lnAddressDomains: [],
    })

    expect(paymentDestination).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Onchain,
        valid: true,
        amount: undefined,
      }),
    )
  })

  it("validates an onchain destination with a label", () => {
    const addressLabel = "bc1qdx09anw82zhujxzzsn56mruv8qvd33czzy9apt?label=test%20label"

    const paymentDestination = parsePaymentDestination({
      destination: addressLabel,
      network: "mainnet",
      lnAddressDomains: [],
    })

    expect(paymentDestination).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Onchain,
        valid: true,
        memo: "test label",
      }),
    )
  })

  it("validates an onchain destination with a message", () => {
    const addressMessage =
      "bc1qdx09anw82zhujxzzsn56mruv8qvd33czzy9apt?message=test%20message"

    const paymentDestination = parsePaymentDestination({
      destination: addressMessage,
      network: "mainnet",
      lnAddressDomains: [],
    })

    expect(paymentDestination).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Onchain,
        valid: true,
        memo: "test message",
      }),
    )
  })

  it("returns the label as the memo when label and message are both present", () => {
    const addressLabelAndMessage =
      "bc1qdx09anw82zhujxzzsn56mruv8qvd33czzy9apt?label=test%20label&message=test%20message"

    const paymentDestination = parsePaymentDestination({
      destination: addressLabelAndMessage,
      network: "mainnet",
      lnAddressDomains: [],
    })

    expect(paymentDestination).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Onchain,
        valid: true,
        memo: "test label",
      }),
    )
  })

  it("validates an onchain destination with a prefix", () => {
    const prefixAddress =
      "bitcoin:bc1qdx09anw82zhujxzzsn56mruv8qvd33czzy9apt?amount=0.00122"

    const paymentDestination = parsePaymentDestination({
      destination: prefixAddress,
      network: "mainnet",
      lnAddressDomains: [],
    })

    expect(paymentDestination).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Onchain,
        valid: true,
        amount: 122000,
      }),
    )
  })
})

describe("parsePaymentDestination Lightning", () => {
  it("invalidates a mainnet invoice on signet", () => {
    const paymentDestination = parsePaymentDestination({
      // lnInvoice is a mainnet invoice
      destination: lnInvoice,
      network: "signet",
      lnAddressDomains: [],
    })

    expect(paymentDestination).toEqual(
      expect.objectContaining({
        valid: false,
        paymentType: PaymentType.Lightning,
        invalidReason: InvalidLightningDestinationReason.WrongNetwork,
      }),
    )
  })

  it("invalidates a regtest invoice on signet", () => {
    const paymentDestination = parsePaymentDestination({
      // lnInvoice is a regtest invoice
      destination: lnbcrtInvoice,
      network: "signet",
      lnAddressDomains: [],
    })

    expect(paymentDestination).toEqual(
      expect.objectContaining({
        valid: false,
        paymentType: PaymentType.Lightning,
        invalidReason: InvalidLightningDestinationReason.WrongNetwork,
      }),
    )
  })

  it("invalidates a signet invoice on mainnet", () => {
    // lntbInvoice is a signet invoice
    const paymentDestination = parsePaymentDestination({
      destination: lntbInvoice,
      network: "mainnet",
      lnAddressDomains: [],
    })

    expect(paymentDestination).toEqual(
      expect.objectContaining({
        valid: false,
        paymentType: PaymentType.Lightning,
        invalidReason: InvalidLightningDestinationReason.WrongNetwork,
      }),
    )
  })

  it("invalidates a regtest invoice on mainnet", () => {
    // lntbInvoice is a regtest invoice
    const paymentDestination = parsePaymentDestination({
      destination: lnbcrtInvoice,
      network: "mainnet",
      lnAddressDomains: [],
    })

    expect(paymentDestination).toEqual(
      expect.objectContaining({
        valid: false,
        paymentType: PaymentType.Lightning,
        invalidReason: InvalidLightningDestinationReason.WrongNetwork,
      }),
    )
  })

  it("invalidates a signet invoice on regtest", () => {
    // lntbInvoice is a signet invoice
    const paymentDestination = parsePaymentDestination({
      destination: lntbInvoice,
      network: "regtest",
      lnAddressDomains: [],
    })

    expect(paymentDestination).toEqual(
      expect.objectContaining({
        valid: false,
        paymentType: PaymentType.Lightning,
        invalidReason: InvalidLightningDestinationReason.WrongNetwork,
      }),
    )
  })

  it("invalidates a mainnet invoice on regtest", () => {
    // lntbInvoice is a mainnet invoice
    const paymentDestination = parsePaymentDestination({
      destination: lnInvoice,
      network: "regtest",
      lnAddressDomains: [],
    })

    expect(paymentDestination).toEqual(
      expect.objectContaining({
        valid: false,
        paymentType: PaymentType.Lightning,
        invalidReason: InvalidLightningDestinationReason.WrongNetwork,
      }),
    )
  })

  it("detects a lightning param in an onchain address 1", () => {
    jest.setSystemTime(1598110996000) // Aug 22 2020 10:43

    const address =
      "bitcoin:bc1qylh3u67j673h6y6alv70m0pl2yz53tzhvxgg7u?amount=0.00001&label=sbddesign%3A%20For%20lunch%20Tuesday&message=For%20lunch%20Tuesday&lightning=lnbc10u1p3pj257pp5yztkwjcz5ftl5laxkav23zmzekaw37zk6kmv80pk4xaev5qhtz7qdpdwd3xger9wd5kwm36yprx7u3qd36kucmgyp282etnv3shjcqzpgxqyz5vqsp5usyc4lk9chsfp53kvcnvq456ganh60d89reykdngsmtj6yw3nhvq9qyyssqjcewm5cjwz4a6rfjx77c490yced6pemk0upkxhy89cmm7sct66k8gneanwykzgdrwrfje69h9u5u0w57rrcsysas7gadwmzxc8c6t0spjazup6"
    const paymentDestination = parsePaymentDestination({
      destination: address,
      network: "mainnet",
      lnAddressDomains: [],
    })

    expect(paymentDestination).toEqual(
      expect.objectContaining({
        valid: true,
        paymentRequest:
          "lnbc10u1p3pj257pp5yztkwjcz5ftl5laxkav23zmzekaw37zk6kmv80pk4xaev5qhtz7qdpdwd3xger9wd5kwm36yprx7u3qd36kucmgyp282etnv3shjcqzpgxqyz5vqsp5usyc4lk9chsfp53kvcnvq456ganh60d89reykdngsmtj6yw3nhvq9qyyssqjcewm5cjwz4a6rfjx77c490yced6pemk0upkxhy89cmm7sct66k8gneanwykzgdrwrfje69h9u5u0w57rrcsysas7gadwmzxc8c6t0spjazup6",
        paymentType: PaymentType.Lightning,
      }),
    )
  })

  it("detects a lightning param in an onchain address 2", () => {
    jest.setSystemTime(1701753935000) // 2023-12-04 23:25:35 UTC

    const address = cashappInvoiceQR
    const paymentDestination = parsePaymentDestination({
      destination: address,
      network: "mainnet",
      lnAddressDomains: [],
    })

    expect(paymentDestination).toEqual(
      expect.objectContaining({
        valid: true,
        paymentRequest:
          "lnbc251770n1pjkucfddqdgdshx6pqg9c8qpp5t9zkqfzw905w3a2vzel4vczhqg40q9fm0vzgcj3dwc203kt9v4mqsp5deyzwtu6hssslkdewfh3fyr8k2yd3l7xa8klnsvc4jp4xfk6ltcs9qrsgqcqpcxqy8ayqrzjqv06k0m23t593pngl0jt7n9wznp64fqngvctz7vts8nq4tukvtljqzg0k5qqt0qqqsqqqqqqqqqqqqqq9grzjqtsjy9p55gdceevp36fvdmrkxqvzfhy8ak2tgc5zgtjtra9xlaz97z965uqqtqcqqqqqqqqqqqqqqqqq9g6la8g90sulf7x0xaf7xumatk57kf733x04s8027xkzzjk945dzykzwtqy63farfwysnkdghhmu74kxve9kur3624ethdkt60cgcjl2sqz9v7lt",
        paymentType: PaymentType.Lightning,
      }),
    )
  })

  it("detects a lightning param in an onchain address 3", () => {
    jest.setSystemTime(1701750135000)

    const address = btcpayServerQR
    const paymentDestination = parsePaymentDestination({
      destination: address,
      network: "mainnet",
      lnAddressDomains: [],
    })

    expect(paymentDestination).toEqual(
      expect.objectContaining({
        valid: true,
        paymentRequest:
          "lnbc258850n1pjkuc3ksp5dkxudy39z3pag74fge6lgcwa6uhan084muu3srplxml4ny8fslpspp58jj3q9a6c9eq2ctprcungf5rnpq6a9trclsd6gfsq0jrwzwax3pqdrq2pskjepqw3hjq5rpwekx2mn90qsygmmwv96xjmmwyq5y7unyv4ezqj2y8gs9v5rtxvcny7pkvev8q6262dpn2djpd5unxjefxqr3j0cqpjrzjqttftvqu0f5sneckep3lkwdut7mmhhpcyjmlmnjn4hze8ed7pq88xrrtwyqq9usqqyqqqzndqqqqqxcq2q9qxpqysgqkywungz5tnrdxklrhw968gmw3tuectssu4sth3mrwljdueg9jnvrnfymjjzn8j5gaweurcfrw6477mztvzqaaqx5678np8tpgpm6epcq9nwagg",
        paymentType: PaymentType.Lightning,
      }),
    )
  })

  it("fallbacks to on chain address if the lightning param has expired", () => {
    const address = `bitcoin:${bech32}?amount=0.00001&label=sbddesign%3A%20For%20lunch%20Tuesday&message=For%20lunch%20Tuesday&lightning=${expiredLNInvoice}`
    const paymentDestination = parsePaymentDestination({
      destination: address,
      network: "mainnet",
      lnAddressDomains: [],
    })

    expect(paymentDestination).toEqual<OnchainPaymentDestination>(
      expect.objectContaining<OnchainPaymentDestination>({
        valid: true,
        paymentType: PaymentType.Onchain,
        address: bech32,
      }),
    )
  })

  it("validates an opennode invoice", () => {
    jest.setSystemTime(1598110996000) // Aug 22 2020 10:43

    const paymentDestination = parsePaymentDestination({
      destination: lnInvoice,
      network: "mainnet",
      lnAddressDomains: [],
    })

    expect(paymentDestination).toEqual(
      expect.objectContaining({
        paymentRequest: lnInvoice.toLowerCase(),
        valid: true,
        paymentType: PaymentType.Lightning,
      }),
    )
  })

  it("invalidates an expired opennode invoice", () => {
    const paymentDestination = parsePaymentDestination({
      destination: expiredLNInvoice,
      network: "mainnet",
      lnAddressDomains: [],
    })

    expect(paymentDestination).toEqual(
      expect.objectContaining({
        valid: false,
        paymentType: PaymentType.Lightning,
      }),
    )
  })

  it("validates a lightning invoice with prefix", () => {
    jest.setSystemTime(1598110996000) // Aug 22 2020 10:43

    const address = `LIGHTNING:${lnInvoice}`

    const paymentDestination = parsePaymentDestination({
      destination: address,
      network: "mainnet",
      lnAddressDomains: [],
    })

    expect(paymentDestination).toEqual(
      expect.objectContaining({
        valid: true,
        paymentType: PaymentType.Lightning,
      }),
    )
  })
})

describe("parsePaymentDestination IntraLedger handles", () => {
  it("validates a regular handle", () => {
    const paymentDestination = parsePaymentDestination({
      destination: "Nakamoto",
      network: "mainnet",
      lnAddressDomains: [],
    })
    expect(paymentDestination).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Intraledger,
        handle: "Nakamoto",
      }),
    )
  })

  it("validates a handle with flag", () => {
    const paymentDestination = parsePaymentDestination({
      destination: "Nakamoto+usd",
      network: "mainnet",
      lnAddressDomains: [],
    })
    expect(paymentDestination).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.IntraledgerWithFlag,
        handle: "Nakamoto",
        flag: "usd",
      }),
    )
  })

  it("validates a handle with invalid flag", () => {
    const paymentDestination = parsePaymentDestination({
      destination: "Nakamoto+btc",
      network: "mainnet",
      lnAddressDomains: [],
    })
    expect(paymentDestination).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Unknown,
        valid: false,
      }),
    )
  })

  it("validates a handle with flag and bad username", () => {
    const paymentDestination = parsePaymentDestination({
      destination: "me+usd",
      network: "mainnet",
      lnAddressDomains: [],
    })
    expect(paymentDestination).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Unknown,
        valid: false,
      }),
    )
  })

  it("validates an http handle", () => {
    const paymentDestination = parsePaymentDestination({
      destination: "https://some.where/userName",
      network: "mainnet",
      lnAddressDomains: ["some.where"],
    })
    expect(paymentDestination).toEqual(
      expect.objectContaining({
        handle: "userName",
        paymentType: PaymentType.Intraledger,
      }),
    )
  })

  it("validates an http handle with invalid domain", () => {
    const paymentDestination = parsePaymentDestination({
      destination: "https://some.where/userName",
      network: "mainnet",
      lnAddressDomains: [],
    })
    expect(paymentDestination).toEqual(
      expect.objectContaining({
        valid: false,
        paymentType: PaymentType.Intraledger,
        invalidReason: InvalidIntraledgerReason.WrongDomain,
      }),
    )
  })

  it("validates an http handle with flag", () => {
    const paymentDestination = parsePaymentDestination({
      destination: "https://some.where/userName+usd",
      network: "mainnet",
      lnAddressDomains: ["some.where"],
    })
    expect(paymentDestination).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.IntraledgerWithFlag,
        handle: "userName",
        flag: "usd",
      }),
    )
  })
})

describe("parsePaymentDestination with preferLnurlForInternalHandles", () => {
  const lnAddressDomains = ["blink.sv"]

  it("keeps an internal lightning address as intraledger when the flag is off", () => {
    const result = parsePaymentDestination({
      destination: internalLnAddress,
      network: "mainnet",
      lnAddressDomains,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Intraledger,
        handle: "username",
      }),
    )
  })

  it("resolves an internal lightning address as lnurl when the flag is on", () => {
    const result = parsePaymentDestination({
      destination: internalLnAddress,
      network: "mainnet",
      lnAddressDomains,
      preferLnurlForInternalHandles: true,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: internalLnAddress,
        isMerchant: false,
      }),
    )
  })

  it("resolves a lightning address with protocol as lnurl when the flag is on", () => {
    const result = parsePaymentDestination({
      destination: `lightning:${internalLnAddress}`,
      network: "mainnet",
      lnAddressDomains,
      preferLnurlForInternalHandles: true,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: internalLnAddress,
        isMerchant: false,
      }),
    )
  })

  it("resolves a bare username as lnurl by appending the domain when the flag is on", () => {
    const result = parsePaymentDestination({
      destination: "username",
      network: "mainnet",
      lnAddressDomains,
      preferLnurlForInternalHandles: true,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: internalLnAddress,
        isMerchant: false,
      }),
    )
  })

  it("resolves an https url on an internal domain as lnurl when the flag is on", () => {
    const result = parsePaymentDestination({
      destination: "https://blink.sv/username",
      network: "mainnet",
      lnAddressDomains,
      preferLnurlForInternalHandles: true,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: internalLnAddress,
        isMerchant: false,
      }),
    )
  })

  it("resolves an https url on a secondary internal domain using its url hostname when the flag is on", () => {
    const result = parsePaymentDestination({
      destination: "https://pay.blink.sv/username",
      network: "mainnet",
      lnAddressDomains: ["blink.sv", "pay.blink.sv"],
      preferLnurlForInternalHandles: true,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: "username@pay.blink.sv",
        isMerchant: false,
      }),
    )
  })

  it("still resolves an external lightning address as lnurl when the flag is on", () => {
    const result = parsePaymentDestination({
      destination: externalLnAddress,
      network: "mainnet",
      lnAddressDomains,
      preferLnurlForInternalHandles: true,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: externalLnAddress,
        isMerchant: false,
      }),
    )
  })

  it("does not convert an intraledger handle with flag (usd) when the flag is on", () => {
    const result = parsePaymentDestination({
      destination: "username+usd",
      network: "mainnet",
      lnAddressDomains,
      preferLnurlForInternalHandles: true,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.IntraledgerWithFlag,
        handle: "username",
        flag: "usd",
      }),
    )
  })

  it("does not convert a lightning address with flag (usd) when the flag is on", () => {
    const result = parsePaymentDestination({
      destination: "username+usd@blink.sv",
      network: "mainnet",
      lnAddressDomains,
      preferLnurlForInternalHandles: true,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.IntraledgerWithFlag,
        handle: "username",
        flag: "usd",
      }),
    )
  })

  it("does not convert a purely numeric internal lightning address when the flag is on", () => {
    const result = parsePaymentDestination({
      destination: "254793673300@blink.sv",
      network: "mainnet",
      lnAddressDomains,
      preferLnurlForInternalHandles: true,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Unknown,
        valid: false,
      }),
    )
  })

  it("resolves a lightning address on a secondary internal domain using its typed domain when the flag is on", () => {
    const result = parsePaymentDestination({
      destination: "username@pay.blink.sv",
      network: "mainnet",
      lnAddressDomains: ["blink.sv", "pay.blink.sv"],
      preferLnurlForInternalHandles: true,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: "username@pay.blink.sv",
        isMerchant: false,
      }),
    )
  })

  it("appends the primary domain to a bare username when several are configured", () => {
    const result = parsePaymentDestination({
      destination: "username",
      network: "mainnet",
      lnAddressDomains: ["blink.sv", "pay.blink.sv"],
      preferLnurlForInternalHandles: true,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: "username@blink.sv",
        isMerchant: false,
      }),
    )
  })

  it("keeps an http handle on a non-internal domain as WrongDomain when the flag is on", () => {
    const result = parsePaymentDestination({
      destination: "https://some.where/username",
      network: "mainnet",
      lnAddressDomains,
      preferLnurlForInternalHandles: true,
    })
    expect(result).toEqual(
      expect.objectContaining({
        valid: false,
        paymentType: PaymentType.Intraledger,
        invalidReason: InvalidIntraledgerReason.WrongDomain,
      }),
    )
  })

  it("keeps a bare username as intraledger when there is no domain to append", () => {
    const result = parsePaymentDestination({
      destination: "username",
      network: "mainnet",
      lnAddressDomains: [],
      preferLnurlForInternalHandles: true,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Intraledger,
        handle: "username",
      }),
    )
  })

  it("ignores the flag for phone numbers and still resolves them as a phone lnurl", () => {
    const result = parsePaymentDestination({
      destination: "+50370123456",
      network: "mainnet",
      lnAddressDomains,
      preferLnurlForInternalHandles: true,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: "+50370123456@pay.blink.sv",
        isMerchant: false,
      }),
    )
  })
})

describe("parsePaymentDestination - Phone Number as LNURL Payment", () => {
  const networks: Network[] = ["mainnet", "signet", "regtest"]
  const lnAddressDomains = ["blink.sv"]
  const defaultPhoneLnAddressDomain: Record<Network, string> = {
    mainnet: "pay.blink.sv",
    signet: "pay.staging.blink.sv",
    regtest: "pay.staging.blink.sv",
  }

  test.each(
    networks.flatMap((network) => [
      {
        description: `validates a phone number as an lnurl payment on ${network}`,
        destination: "+50370123456",
        network,
        expected: {
          paymentType: PaymentType.Lnurl,
          lnurl: `+50370123456@${defaultPhoneLnAddressDomain[network]}`,
          valid: true,
          isMerchant: false,
        },
      },
      {
        description: `validates a phone number without plus symbol as an lnurl payment on ${network}`,
        destination: "50370123456",
        network,
        expected: {
          paymentType: PaymentType.Lnurl,
          lnurl: `50370123456@${defaultPhoneLnAddressDomain[network]}`,
          valid: true,
          isMerchant: false,
        },
      },
      {
        description: `validates a phone number with 00 prefix as an lnurl payment on ${network}`,
        destination: "0050370123456",
        network,
        expected: {
          paymentType: PaymentType.Lnurl,
          lnurl: `0050370123456@${defaultPhoneLnAddressDomain[network]}`,
          valid: true,
          isMerchant: false,
        },
      },
      {
        description: `validates a phone number with spaces and 00 prefix as an lnurl payment on ${network}`,
        destination: "00 503 7012 3456",
        network,
        expected: {
          paymentType: PaymentType.Lnurl,
          lnurl: `00 503 7012 3456@${defaultPhoneLnAddressDomain[network]}`,
          valid: true,
          isMerchant: false,
        },
      },
      {
        description: `validates a phone number with max length as an lnurl payment on ${network}`,
        destination: "+12025550123",
        network,
        expected: {
          paymentType: PaymentType.Lnurl,
          lnurl: `+12025550123@${defaultPhoneLnAddressDomain[network]}`,
          valid: true,
          isMerchant: false,
        },
      },
      {
        description: `validates a phone number with max length and 00 prefix as an lnurl payment on ${network}`,
        destination: "0012025550123",
        network,
        expected: {
          paymentType: PaymentType.Lnurl,
          lnurl: `0012025550123@${defaultPhoneLnAddressDomain[network]}`,
          valid: true,
          isMerchant: false,
        },
      },
      {
        description: `invalidates a phone number without country code or plus symbol on ${network}`,
        destination: "70123456",
        network,
        expected: {
          paymentType: PaymentType.Unknown,
          valid: false,
        },
      },
      {
        description: `invalidates a phone number that is too short on ${network}`,
        destination: "+5037012",
        network,
        expected: {
          paymentType: PaymentType.Unknown,
          valid: false,
        },
      },
      {
        description: `invalidates a phone number that is too long on ${network}`,
        destination: "+50370123456574898",
        network,
        expected: {
          paymentType: PaymentType.Unknown,
          valid: false,
        },
      },
      {
        description: `invalidates a phone number with an unassigned country code on ${network}`,
        destination: "+99912345678",
        network,
        expected: {
          paymentType: PaymentType.Unknown,
          valid: false,
        },
      },
    ]),
  )("$description", ({ destination, network, expected }) => {
    const paymentDestination = parsePaymentDestination({
      destination,
      network,
      lnAddressDomains,
    })

    expect(paymentDestination).toEqual(expect.objectContaining(expected))
  })

  test.each(networks)(
    "uses a custom phone number lightning address domain on %s",
    (network) => {
      const paymentDestination = parsePaymentDestination({
        destination: "+50370123456",
        network,
        lnAddressDomains,
        phoneNumberLnAddressDomain: "phone.example.com",
      })

      expect(paymentDestination).toEqual(
        expect.objectContaining({
          paymentType: PaymentType.Lnurl,
          lnurl: "+50370123456@phone.example.com",
          valid: true,
          isMerchant: false,
        }),
      )
    },
  )

  it("does not use lnAddressDomains for phone number lnurls", () => {
    const paymentDestination = parsePaymentDestination({
      destination: "+50370123456",
      network: "mainnet",
      lnAddressDomains: ["internal.example.com"],
    })

    expect(paymentDestination).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        lnurl: "+50370123456@pay.blink.sv",
        valid: true,
        isMerchant: false,
      }),
    )
  })

  it("keeps phone number lightning addresses as lnurls on internal domains", () => {
    const paymentDestination = parsePaymentDestination({
      destination: "+50370123456@pay.blink.sv",
      network: "mainnet",
      lnAddressDomains: ["blink.sv", "pay.blink.sv"],
    })

    expect(paymentDestination).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        lnurl: "+50370123456@pay.blink.sv",
        valid: true,
        isMerchant: false,
      }),
    )
  })
})

describe("parsePaymentDestination Merchant QR", () => {
  const evmRecipient = "0x52908400098527886E0F7030069857D2E4169EE7"
  const solanaRecipient = "4wBqpZM9xaSheZzJSMawUKKwhdpChKbZ5eu5ky4Vigw"
  const tronRecipient = "T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb"

  it("validates a merchant QR code on mainnet", () => {
    const merchantQR =
      "00020129530023za.co.electrum.picknpay0122RD2HAK3KTI53EC/confirm520458125303710540115802ZA5916cryptoqrtestscan6002CT63049BE2"

    const paymentDestination = parsePaymentDestination({
      destination: merchantQR,
      network: "mainnet",
      lnAddressDomains: ["blink.sv"],
    })

    expect(paymentDestination).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl:
          "00020129530023za.co.electrum.picknpay0122RD2HAK3KTI53EC%2Fconfirm520458125303710540115802ZA5916cryptoqrtestscan6002CT63049BE2@cryptoqr.net",
        isMerchant: true,
        merchant: expect.objectContaining({
          id: "picknpay",
          category: "merchant-payment",
          companyName: "Money Badger",
        }),
      }),
    )
  })

  it("validates a SnapScan QR code on mainnet", () => {
    const merchantQR = "https://pos.snapscan.io/qr/STB2ACC8"

    const paymentDestination = parsePaymentDestination({
      destination: merchantQR,
      network: "mainnet",
      lnAddressDomains: ["blink.sv"],
    })

    expect(paymentDestination).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: "https%3A%2F%2Fpos.snapscan.io%2Fqr%2FSTB2ACC8@cryptoqr.net",
        isMerchant: true,
        merchant: expect.objectContaining({ id: "snapscan" }),
      }),
    )
  })

  it("validates a merchant QR code on signet", () => {
    const merchantQR =
      "00020129530023za.co.electrum.picknpay0122RD2HAK3KTI53EC/confirm520458125303710540115802ZA5916cryptoqrtestscan6002CT63049BE2"

    const paymentDestination = parsePaymentDestination({
      destination: merchantQR,
      network: "signet",
      lnAddressDomains: ["blink.sv"],
    })

    expect(paymentDestination).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl:
          "00020129530023za.co.electrum.picknpay0122RD2HAK3KTI53EC%2Fconfirm520458125303710540115802ZA5916cryptoqrtestscan6002CT63049BE2@staging.cryptoqr.net",
        isMerchant: true,
        merchant: expect.objectContaining({ id: "picknpay" }),
      }),
    )
  })

  it("validates a merchant QR code on regtest", () => {
    const merchantQR =
      "00020129530023za.co.electrum.picknpay0122RD2HAK3KTI53EC/confirm520458125303710540115802ZA5916cryptoqrtestscan6002CT63049BE2"

    expect(
      parsePaymentDestination({
        destination: merchantQR,
        network: "regtest",
        lnAddressDomains: ["blink.sv"],
      }),
    ).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl:
          "00020129530023za.co.electrum.picknpay0122RD2HAK3KTI53EC%2Fconfirm520458125303710540115802ZA5916cryptoqrtestscan6002CT63049BE2@staging.cryptoqr.net",
        isMerchant: true,
        merchant: expect.objectContaining({ id: "picknpay" }),
      }),
    )
  })

  it("returns swap merchant choices for a manual EVM recipient", () => {
    const result = parsePaymentDestination({
      destination: evmRecipient,
      network: "mainnet",
      lnAddressDomains: ["blink.sv"],
      displayCurrency: "USD",
    })

    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Merchant,
        merchants: expect.arrayContaining([
          expect.objectContaining({
            lnurl: `${evmRecipient}+USDC+Arbitrum@swap.blink.sv`,
          }),
          expect.objectContaining({
            lnurl: `${evmRecipient}+USDT+Ethereum@swap.blink.sv`,
          }),
        ]),
      }),
    )
    if (result.paymentType !== PaymentType.Merchant) {
      throw Error("Expected merchant choices")
    }
    expect(result.merchants).toHaveLength(10)
  })

  it("returns swap merchant choices for a lowercase EVM recipient", () => {
    const lowercaseEvmRecipient = "0xde709f2102306220921060314715629080e2fb77"

    expect(
      parsePaymentDestination({
        destination: lowercaseEvmRecipient,
        network: "mainnet",
        lnAddressDomains: ["blink.sv"],
      }),
    ).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Merchant,
        merchants: expect.arrayContaining([
          expect.objectContaining({
            lnurl: `${lowercaseEvmRecipient}+USDT+Ethereum@swap.blink.sv`,
          }),
        ]),
      }),
    )
  })

  it("returns swap merchant choices filtered by asset", () => {
    const result = parsePaymentDestination({
      destination: `${evmRecipient}+USDC`,
      network: "mainnet",
      lnAddressDomains: ["blink.sv"],
    })

    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Merchant,
        merchants: [
          expect.objectContaining({
            lnurl: `${evmRecipient}+USDC+Arbitrum@swap.blink.sv`,
          }),
          expect.objectContaining({
            lnurl: `${evmRecipient}+USDC+AvalancheCChain@swap.blink.sv`,
          }),
          expect.objectContaining({
            lnurl: `${evmRecipient}+USDC+Base@swap.blink.sv`,
          }),
          expect.objectContaining({
            lnurl: `${evmRecipient}+USDC+Ethereum@swap.blink.sv`,
          }),
          expect.objectContaining({
            lnurl: `${evmRecipient}+USDC+Monad@swap.blink.sv`,
          }),
          expect.objectContaining({
            lnurl: `${evmRecipient}+USDC+PolygonPoS@swap.blink.sv`,
          }),
        ],
      }),
    )
  })

  it("returns one merchant choice for one filtered swap route", () => {
    expect(
      parsePaymentDestination({
        destination: `${evmRecipient}+USDC+Arbitrum`,
        network: "mainnet",
        lnAddressDomains: ["blink.sv"],
      }),
    ).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: `${evmRecipient}+USDC+Arbitrum@swap.blink.sv`,
        isMerchant: true,
        merchant: expect.objectContaining({ id: "blink-boltz-usdc-arbitrum" }),
      }),
    )
  })

  const parseMerchantQr = (destination: string) =>
    parsePaymentDestination({
      destination,
      network: "mainnet",
      lnAddressDomains: ["blink.sv"],
      inputSource: "qr",
    })
  const recipientAddress = evmRecipient

  it("returns swap merchants for an arbitrary URI scheme containing a recipient address", () => {
    const result = parseMerchantQr(`solana:${recipientAddress}`)

    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Merchant,
        merchants: expect.arrayContaining([
          expect.objectContaining({
            lnurl: `${recipientAddress}+USDT+Ethereum@swap.blink.sv`,
          }),
        ]),
      }),
    )
  })

  it("returns a clean swap lnurl for an EIP-681-style filtered route", () => {
    expect(
      parseMerchantQr(`ethereum:${recipientAddress}+USDC+Arbitrum?amount=1`),
    ).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: `${recipientAddress}+USDC+Arbitrum@swap.blink.sv`,
        isMerchant: true,
        merchant: expect.objectContaining({ id: "blink-boltz-usdc-arbitrum" }),
      }),
    )
  })

  it("returns a clean swap lnurl for a scheme URL filtered route", () => {
    expect(
      parseMerchantQr(`custom://${recipientAddress}+USDC+Arbitrum?amount=1`),
    ).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: `${recipientAddress}+USDC+Arbitrum@swap.blink.sv`,
        isMerchant: true,
        merchant: expect.objectContaining({ id: "blink-boltz-usdc-arbitrum" }),
      }),
    )
  })

  it("returns clean swap merchants for an EIP-681 pay request", () => {
    const result = parseMerchantQr(
      `ethereum:pay-${recipientAddress}@1/transfer?uint256=100`,
    )

    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Merchant,
        merchants: expect.arrayContaining([
          expect.objectContaining({
            lnurl: `${recipientAddress}+USDT+Ethereum@swap.blink.sv`,
          }),
        ]),
      }),
    )
  })

  it("returns a clean Solana swap lnurl for a URI-wrapped filtered route", () => {
    expect(parseMerchantQr(`custom:${solanaRecipient}+USDC+Solana?amount=1`)).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: `${solanaRecipient}+USDC+Solana@swap.blink.sv`,
        isMerchant: true,
        merchant: expect.objectContaining({ id: "blink-boltz-usdc-solana" }),
      }),
    )
  })

  it("returns a clean Tron swap lnurl for a URI-wrapped filtered route", () => {
    expect(parseMerchantQr(`custom:${tronRecipient}+USDT+Tron?amount=1`)).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: `${tronRecipient}+USDT+Tron@swap.blink.sv`,
        isMerchant: true,
        merchant: expect.objectContaining({ id: "blink-boltz-usdt-tron" }),
      }),
    )
  })

  it("keeps invalid URI-wrapped swap recipients unknown", () => {
    expect(
      parseMerchantQr("ethereum:0x52908400098527886E0F7030069857D2E4169Ee7?amount=1"),
    ).toEqual({ paymentType: PaymentType.Unknown, valid: false })
  })

  it("returns only compatible stablecoin swap choices for non-EVM recipients", () => {
    expect(
      parsePaymentDestination({
        destination: solanaRecipient,
        network: "mainnet",
        lnAddressDomains: ["blink.sv"],
      }),
    ).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Merchant,
        merchants: [
          expect.objectContaining({
            lnurl: `${solanaRecipient}+USDC+Solana@swap.blink.sv`,
          }),
          expect.objectContaining({
            lnurl: `${solanaRecipient}+USDT+Solana@swap.blink.sv`,
          }),
        ],
      }),
    )
    expect(
      parsePaymentDestination({
        destination: tronRecipient,
        network: "mainnet",
        lnAddressDomains: ["blink.sv"],
      }),
    ).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: `${tronRecipient}+USDT+Tron@swap.blink.sv`,
        isMerchant: true,
        merchant: expect.objectContaining({ id: "blink-boltz-usdt-tron" }),
      }),
    )
  })

  it("keeps invalid swap recipients unknown", () => {
    const invalidSwapRecipients = [
      "not-a-valid-swap-recipient!",
      "0x52908400098527886E0F7030069857D2E4169Ee7",
      "T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwc",
    ]

    for (const destination of invalidSwapRecipients) {
      expect(
        parsePaymentDestination({
          destination,
          network: "mainnet",
          lnAddressDomains: ["blink.sv"],
        }),
      ).toEqual({ paymentType: PaymentType.Unknown, valid: false })
    }
  })
})

describe("parsePaymentDestination - Numeric Lightning Addresses", () => {
  it("validates an external lightning address with purely numeric username", () => {
    const result = parsePaymentDestination({
      destination: "254793673300@bitcoin.co.ke",
      network: "mainnet",
      lnAddressDomains: ["blink.sv"],
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: "254793673300@bitcoin.co.ke",
        isMerchant: false,
      }),
    )
    expect(result).not.toHaveProperty("merchant")
  })

  it("validates an external lightning address with leading zero numeric username", () => {
    const result = parsePaymentDestination({
      destination: "0777491011@example.com",
      network: "mainnet",
      lnAddressDomains: ["blink.sv", "pay.blink.sv"],
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: "0777491011@example.com",
        isMerchant: false,
      }),
    )
  })

  it("validates an external lightning address with phone number username (with +)", () => {
    const result = parsePaymentDestination({
      destination: "+254793673300@bitcoin.co.ke",
      network: "mainnet",
      lnAddressDomains: ["blink.sv"],
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: "+254793673300@bitcoin.co.ke",
        isMerchant: false,
      }),
    )
  })

  it("validates an external lightning address with numeric username on signet", () => {
    const result = parsePaymentDestination({
      destination: "123456789@external-domain.com",
      network: "signet",
      lnAddressDomains: ["blink.sv"],
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: "123456789@external-domain.com",
        isMerchant: false,
      }),
    )
  })

  it("rejects internal lightning address with purely numeric username", () => {
    const result = parsePaymentDestination({
      destination: "254793673300@blink.sv",
      network: "mainnet",
      lnAddressDomains: ["blink.sv"],
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Unknown,
        valid: false,
      }),
    )
  })

  it("validates an external lightning address with alphanumeric username", () => {
    const result = parsePaymentDestination({
      destination: "user123@bitcoin.co.ke",
      network: "mainnet",
      lnAddressDomains: ["blink.sv"],
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: "user123@bitcoin.co.ke",
        isMerchant: false,
      }),
    )
  })

  it("validates an external lightning address with numeric username and lightning: protocol", () => {
    const result = parsePaymentDestination({
      destination: "lightning:254793673300@bitcoin.co.ke",
      network: "mainnet",
      lnAddressDomains: ["blink.sv"],
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: "254793673300@bitcoin.co.ke",
        isMerchant: false,
      }),
    )
  })
})

describe("parsePaymentDestination QR Input with Merchant Priority", () => {
  const phoneNumber = "+27123456789"
  const mockMerchant = {
    id: "test-merchant",
    lnurl: "merchant-identifier@cryptoqr.net",
    category: "merchant-payment" as const,
    title: "Test Merchant",
    description: "",
    companyName: "Money Badger",
    termsUrl: "https://www.moneybadger.co.za/deals/terms-and-conditions",
  }

  const currencyMerchants = [
    {
      ...mockMerchant,
      id: "cop-merchant",
      lnurl: "merchant-cop@cryptoqr.net",
      displayCurrency: "COP",
    },
    {
      ...mockMerchant,
      id: "zar-merchant",
      lnurl: "merchant-zar@cryptoqr.net",
      displayCurrency: "ZAR",
    },
  ]

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it("prioritizes merchant when QR input matches both phone and merchant pattern", () => {
    const merchantSpy = jest
      .spyOn(merchants, "getMatchingMerchants")
      .mockReturnValue([mockMerchant])

    const paymentDestination = parsePaymentDestination({
      destination: phoneNumber,
      network: "mainnet",
      lnAddressDomains: ["blink.sv"],
      inputSource: "qr",
    })

    expect(merchantSpy).toHaveBeenCalledWith({
      qrContent: phoneNumber,
      network: "mainnet",
    })
    expect(paymentDestination).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: mockMerchant.lnurl,
        isMerchant: true,
        merchant: mockMerchant,
      }),
    )
  })

  it("returns phone LNURL when QR input is phone without merchant match", () => {
    const merchantSpy = jest.spyOn(merchants, "getMatchingMerchants").mockReturnValue([])

    const paymentDestination = parsePaymentDestination({
      destination: phoneNumber,
      network: "mainnet",
      lnAddressDomains: ["blink.sv"],
      inputSource: "qr",
    })

    expect(merchantSpy).toHaveBeenCalledWith({
      qrContent: phoneNumber,
      network: "mainnet",
    })
    expect(paymentDestination).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: `${phoneNumber}@pay.blink.sv`,
        isMerchant: false,
      }),
    )
    expect(paymentDestination).not.toHaveProperty("merchant")
  })

  it("returns phone LNURL when manual input is phone (does not check merchant)", () => {
    const merchantSpy = jest.spyOn(merchants, "getMatchingMerchants")

    const paymentDestination = parsePaymentDestination({
      destination: phoneNumber,
      network: "mainnet",
      lnAddressDomains: ["blink.sv"],
      inputSource: "manual",
    })

    expect(merchantSpy).not.toHaveBeenCalled()
    expect(paymentDestination).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: `${phoneNumber}@pay.blink.sv`,
        isMerchant: false,
      }),
    )
  })

  it("returns phone LNURL when inputSource is undefined (defaults to manual)", () => {
    const merchantSpy = jest.spyOn(merchants, "getMatchingMerchants")

    const paymentDestination = parsePaymentDestination({
      destination: phoneNumber,
      network: "mainnet",
      lnAddressDomains: ["blink.sv"],
    })

    expect(merchantSpy).not.toHaveBeenCalled()
    expect(paymentDestination).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: `${phoneNumber}@pay.blink.sv`,
        isMerchant: false,
      }),
    )
  })

  it("keeps an external Lightning Address on a merchant domain as LNURL", () => {
    expect(
      parsePaymentDestination({
        destination: "alice@snapscan.com",
        network: "mainnet",
        lnAddressDomains: ["blink.sv"],
        inputSource: "manual",
      }),
    ).toEqual({
      paymentType: PaymentType.Lnurl,
      valid: true,
      lnurl: "alice@snapscan.com",
      isMerchant: false,
    })
  })

  it("keeps a QR Lightning Address on a merchant domain as LNURL", () => {
    expect(
      parsePaymentDestination({
        destination: "alice@snapscan.com",
        network: "mainnet",
        lnAddressDomains: ["blink.sv"],
        inputSource: "qr",
      }),
    ).toEqual({
      paymentType: PaymentType.Lnurl,
      valid: true,
      lnurl: "alice@snapscan.com",
      isMerchant: false,
    })
  })

  it("normalizes a lightning-prefixed manual merchant URL before matching", () => {
    expect(
      parsePaymentDestination({
        destination: "lightning:https://pos.snapscan.io/qr/STB2ACC8",
        network: "mainnet",
        lnAddressDomains: ["blink.sv"],
        inputSource: "manual",
      }),
    ).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: "https%3A%2F%2Fpos.snapscan.io%2Fqr%2FSTB2ACC8@cryptoqr.net",
        isMerchant: true,
        merchant: expect.objectContaining({ id: "snapscan" }),
      }),
    )
  })

  it("trims QR merchant content before matching", () => {
    expect(
      parsePaymentDestination({
        destination: " 8784599487 ",
        network: "mainnet",
        lnAddressDomains: ["blink.sv"],
        inputSource: "qr",
      }),
    ).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: "8784599487@cryptoqr.net",
        isMerchant: true,
        merchant: expect.objectContaining({ id: "scantopay-10-digits" }),
      }),
    )
  })

  it("returns all matching merchants when a QR match is ambiguous", () => {
    jest.spyOn(merchants, "getMatchingMerchants").mockReturnValue(currencyMerchants)

    expect(
      parsePaymentDestination({
        destination: "ambiguous-merchant-qr",
        network: "mainnet",
        lnAddressDomains: ["blink.sv"],
        inputSource: "qr",
      }),
    ).toEqual({ paymentType: PaymentType.Merchant, merchants: currencyMerchants })
  })

  it("uses displayCurrency when exactly one QR merchant matches it", () => {
    jest.spyOn(merchants, "getMatchingMerchants").mockReturnValue(currencyMerchants)

    expect(
      parsePaymentDestination({
        destination: "ambiguous-merchant-qr",
        network: "mainnet",
        lnAddressDomains: ["blink.sv"],
        inputSource: "qr",
        displayCurrency: " zar ",
      }),
    ).toEqual({
      paymentType: PaymentType.Lnurl,
      valid: true,
      lnurl: "merchant-zar@cryptoqr.net",
      isMerchant: true,
      merchant: currencyMerchants[1],
    })
  })

  it("keeps QR merchants ambiguous when no currency matches", () => {
    jest.spyOn(merchants, "getMatchingMerchants").mockReturnValue(currencyMerchants)

    expect(
      parsePaymentDestination({
        destination: "ambiguous-merchant-qr",
        network: "mainnet",
        lnAddressDomains: ["blink.sv"],
        inputSource: "qr",
        displayCurrency: "EUR",
      }),
    ).toEqual({ paymentType: PaymentType.Merchant, merchants: currencyMerchants })
  })

  it("keeps same-currency QR merchants ambiguous", () => {
    const sameCurrencyMerchants = currencyMerchants.map((merchant) => ({
      ...merchant,
      displayCurrency: "ZAR",
    }))
    jest.spyOn(merchants, "getMatchingMerchants").mockReturnValue(sameCurrencyMerchants)

    expect(
      parsePaymentDestination({
        destination: "ambiguous-merchant-qr",
        network: "mainnet",
        lnAddressDomains: ["blink.sv"],
        inputSource: "qr",
        displayCurrency: "ZAR",
      }),
    ).toEqual({ paymentType: PaymentType.Merchant, merchants: sameCurrencyMerchants })
  })

  it("returns all matching merchants for ambiguous manual input", () => {
    jest.spyOn(merchants, "getMatchingMerchants").mockReturnValue(currencyMerchants)

    expect(
      parsePaymentDestination({
        destination: "ambiguous-merchant-input",
        network: "mainnet",
        lnAddressDomains: ["blink.sv"],
        inputSource: "manual",
      }),
    ).toEqual({ paymentType: PaymentType.Merchant, merchants: currencyMerchants })
  })

  it("uses displayCurrency to resolve ambiguous manual input", () => {
    jest.spyOn(merchants, "getMatchingMerchants").mockReturnValue(currencyMerchants)

    expect(
      parsePaymentDestination({
        destination: "ambiguous-merchant-input",
        network: "mainnet",
        lnAddressDomains: ["blink.sv"],
        inputSource: "manual",
        displayCurrency: "ZAR",
      }),
    ).toEqual({
      paymentType: PaymentType.Lnurl,
      valid: true,
      lnurl: "merchant-zar@cryptoqr.net",
      isMerchant: true,
      merchant: currencyMerchants[1],
    })
  })
})

describe("parsePaymentDestination with a Blink pay code lnurl", () => {
  const lnAddressDomains = ["blink.sv", "pay.blink.sv"]

  it("resolves a pay code to the canonical lightning address, not the pay host", () => {
    const result = parsePaymentDestination({
      destination: payCodeLnurl,
      network: "mainnet",
      lnAddressDomains,
      preferLnurlForInternalHandles: true,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: internalLnAddress,
        isMerchant: false,
      }),
    )
  })

  it("resolves a pay code as intraledger when the flag is off", () => {
    const result = parsePaymentDestination({
      destination: payCodeLnurl,
      network: "mainnet",
      lnAddressDomains,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Intraledger,
        handle: "username",
      }),
    )
  })

  it("resolves an uppercase pay code, as scanned from a QR", () => {
    const result = parsePaymentDestination({
      destination: payCodeLnurl.toUpperCase(),
      network: "mainnet",
      lnAddressDomains,
      preferLnurlForInternalHandles: true,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: internalLnAddress,
        isMerchant: false,
      }),
    )
  })

  // A pay code can pin an amount, which a plain lightning address cannot carry.
  it("keeps the raw lnurl when the pay code pins an amount", () => {
    const result = parsePaymentDestination({
      destination: payCodeLnurlWithAmount,
      network: "mainnet",
      lnAddressDomains,
      preferLnurlForInternalHandles: true,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: payCodeLnurlWithAmount,
        isMerchant: false,
      }),
    )
  })

  it("keeps the raw lnurl for an external LNURL server", () => {
    const result = parsePaymentDestination({
      destination: externalPayCodeLnurl,
      network: "mainnet",
      lnAddressDomains,
      preferLnurlForInternalHandles: true,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: externalPayCodeLnurl,
        isMerchant: false,
      }),
    )
  })

  it("keeps the raw lnurl when no internal domains are configured", () => {
    const result = parsePaymentDestination({
      destination: payCodeLnurl,
      network: "mainnet",
      lnAddressDomains: [],
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: payCodeLnurl,
        isMerchant: false,
      }),
    )
  })

  it("keeps the raw lnurl for an unrelated lnurl endpoint", () => {
    const result = parsePaymentDestination({
      destination: lnUrlInvoice,
      network: "mainnet",
      lnAddressDomains,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: lnUrlInvoice,
        isMerchant: false,
      }),
    )
  })

  it("keeps the raw lnurl for a non-lnurlp path on an internal domain", () => {
    const result = parsePaymentDestination({
      destination: internalNonLnurlpLnurl,
      network: "mainnet",
      lnAddressDomains,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: internalNonLnurlpLnurl,
        isMerchant: false,
      }),
    )
  })

  it("keeps the raw lnurl when the payload does not decode to a url", () => {
    const result = parsePaymentDestination({
      destination: nonUrlLnurl,
      network: "mainnet",
      lnAddressDomains,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: nonUrlLnurl,
        isMerchant: false,
      }),
    )
  })

  // parseLnUrl accepts a bech32 string on shape alone, so a payload whose checksum is
  // broken reaches the decode. It must be reported, not raised at the caller.
  it("keeps the raw lnurl for a payload whose checksum does not hold", () => {
    const truncatedLnurl = payCodeLnurl.slice(0, -4)

    expect(() =>
      parsePaymentDestination({
        destination: truncatedLnurl,
        network: "mainnet",
        lnAddressDomains,
        preferLnurlForInternalHandles: true,
      }),
    ).not.toThrow()

    expect(
      parsePaymentDestination({
        destination: truncatedLnurl,
        network: "mainnet",
        lnAddressDomains,
        preferLnurlForInternalHandles: true,
      }),
    ).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: truncatedLnurl,
        isMerchant: false,
      }),
    )
  })

  it("resolves an endpoint served by the canonical domain itself", () => {
    const result = parsePaymentDestination({
      destination: payCodeOnCanonicalDomainLnurl,
      network: "mainnet",
      lnAddressDomains,
      preferLnurlForInternalHandles: true,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: internalLnAddress,
        isMerchant: false,
      }),
    )
  })

  // A phone account is reachable on the phone domain, not on the canonical one, so
  // restating it there would name an account that cannot be paid.
  it("keeps the raw lnurl when the endpoint names a phone number", () => {
    const result = parsePaymentDestination({
      destination: payCodePhoneLnurl,
      network: "mainnet",
      lnAddressDomains,
      preferLnurlForInternalHandles: true,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: payCodePhoneLnurl,
        isMerchant: false,
      }),
    )
  })

  it("resolves a username the endpoint percent-encoded", () => {
    const result = parsePaymentDestination({
      destination: payCodeEncodedUsernameLnurl,
      network: "mainnet",
      lnAddressDomains,
      preferLnurlForInternalHandles: true,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: "alice@blink.sv",
        isMerchant: false,
      }),
    )
  })

  it("keeps the raw lnurl when the endpoint's encoding is malformed", () => {
    const result = parsePaymentDestination({
      destination: payCodeMalformedEncodingLnurl,
      network: "mainnet",
      lnAddressDomains,
      preferLnurlForInternalHandles: true,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: payCodeMalformedEncodingLnurl,
        isMerchant: false,
      }),
    )
  })

  it("keeps the raw lnurl when the path segment is not a username", () => {
    const result = parsePaymentDestination({
      destination: payCodeShortUsernameLnurl,
      network: "mainnet",
      lnAddressDomains,
      preferLnurlForInternalHandles: true,
    })
    expect(result).toEqual(
      expect.objectContaining({
        paymentType: PaymentType.Lnurl,
        valid: true,
        lnurl: payCodeShortUsernameLnurl,
        isMerchant: false,
      }),
    )
  })
})
