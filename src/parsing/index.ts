/* eslint-disable max-lines */
import bolt11 from "bolt11"
import { utils } from "lnurl-pay"
import { parsePhoneNumberFromString } from "libphonenumber-js"
import * as bitcoinjs from "bitcoinjs-lib"
import * as ecc from "@bitcoinerlab/secp256k1"

import type { Network, InputSource } from "./types"
import {
  getCurrencyMatchedMerchant,
  getMatchingMerchants,
  type Merchant,
} from "./merchants"
import {
  getSwapAddressFamily,
  isSwapRecipientCandidate,
} from "./merchants/swap-recipient-validators"

bitcoinjs.initEccLib(ecc)

const parseBitcoinJsNetwork = (network: string): bitcoinjs.networks.Network => {
  if (network === "mainnet") {
    return bitcoinjs.networks.bitcoin
  } else if (network === "signet") {
    return bitcoinjs.networks.testnet
  } else if (network === "regtest") {
    return bitcoinjs.networks.regtest
  }
  return bitcoinjs.networks.bitcoin
}
// This is a hack to get around the fact that bolt11 doesn't support signet
export const parseBolt11Network = (network: string): bolt11.Network => {
  if (network === "mainnet") {
    return {
      bech32: "bc",
      pubKeyHash: 0x00,
      scriptHash: 0x05,
      validWitnessVersions: [0, 1],
    }
  } else if (network === "signet") {
    return {
      bech32: "tbs",
      pubKeyHash: 0x6f,
      scriptHash: 0xc4,
      validWitnessVersions: [0, 1],
    }
  } else if (network === "regtest") {
    return {
      bech32: "bcrt",
      pubKeyHash: 0x6f,
      scriptHash: 0xc4,
      validWitnessVersions: [0, 1],
    }
  }
  return {
    // default network is bitcoin
    bech32: "bc",
    pubKeyHash: 0x00,
    scriptHash: 0x05,
    validWitnessVersions: [0, 1],
  }
}

export const getDescription = (decoded: bolt11.PaymentRequestObject) => {
  const data = decoded.tags.find((value) => value.tagName === "description")?.data
  if (data) {
    return data as string
  }
}

export const getDestination = (
  decoded: bolt11.PaymentRequestObject,
): string | undefined => decoded.payeeNodeKey

export const getHashFromInvoice = (
  invoice: string,
  network: Network,
): string | undefined => {
  const decoded = bolt11.decode(invoice, parseBolt11Network(network))
  const data = decoded.tags.find((value) => value.tagName === "payment_hash")?.data
  if (data) {
    return data as string
  }
}

export const PaymentType = {
  Lightning: "lightning",
  Intraledger: "intraledger",
  IntraledgerWithFlag: "intraledgerWithFlag",
  Onchain: "onchain",
  Lnurl: "lnurl",
  Merchant: "merchant",
  NullInput: "nullInput",
  Unified: "unified",
  Unknown: "unknown",
} as const

export type PaymentType = (typeof PaymentType)[keyof typeof PaymentType]

export type UnknownPaymentDestination = {
  valid: false
  paymentType: typeof PaymentType.Unknown
}

export type NullInputPaymentDestination = {
  paymentType: typeof PaymentType.NullInput
}

export const InvalidLnurlPaymentDestinationReason = {
  Unknown: "unknown",
}

export type InvalidLnurlPaymentDestinationReason =
  (typeof InvalidLnurlPaymentDestinationReason)[keyof typeof InvalidLnurlPaymentDestinationReason]

export type LnurlPaymentDestination =
  | MerchantLnurlPaymentDestination
  | {
      paymentType: typeof PaymentType.Lnurl
      valid: true
      lnurl: string
      isMerchant: false
    }
  | {
      paymentType: typeof PaymentType.Lnurl
      valid: false
      invalidReason: InvalidLnurlPaymentDestinationReason
    }

type MerchantLnurlPaymentDestination = {
  paymentType: typeof PaymentType.Lnurl
  valid: true
  lnurl: string
  isMerchant: true
  merchant: Merchant
}

export type MerchantPaymentDestination = {
  paymentType: typeof PaymentType.Merchant
  merchants: Merchant[]
}

export const InvalidLightningDestinationReason = {
  InvoiceExpired: "InvoiceExpired",
  WrongNetwork: "WrongNetwork",
  Unknown: "Unknown",
} as const

export type InvalidLightningDestinationReason =
  (typeof InvalidLightningDestinationReason)[keyof typeof InvalidLightningDestinationReason]

export type LightningPaymentDestination =
  | {
      paymentType: typeof PaymentType.Lightning
      valid: true
      paymentRequest: string
      amount?: number | undefined
      memo?: string | undefined
    }
  | {
      paymentType: typeof PaymentType.Lightning
      valid: false
      invalidReason: InvalidLightningDestinationReason
    }

export const InvalidOnchainDestinationReason = {
  WrongNetwork: "WrongNetwork",
  Unknown: "Unknown",
  InvalidAmount: "InvalidAmount",
} as const

export type InvalidOnchainDestinationReason =
  (typeof InvalidOnchainDestinationReason)[keyof typeof InvalidOnchainDestinationReason]

export type OnchainPaymentDestination =
  | {
      paymentType: typeof PaymentType.Onchain
      valid: true
      address: string
      amount?: number | undefined
      memo?: string | undefined
    }
  | {
      paymentType: typeof PaymentType.Onchain
      valid: false
      invalidReason: InvalidOnchainDestinationReason
    }

export const IntraledgerFlag = {
  Usd: "usd",
} as const

export const InvalidIntraledgerReason = {
  WrongDomain: "WrongDomain",
} as const

export type IntraledgerFlag = (typeof IntraledgerFlag)[keyof typeof IntraledgerFlag]

export type InvalidIntraledgerReason =
  (typeof InvalidIntraledgerReason)[keyof typeof InvalidIntraledgerReason]

export type IntraledgerPaymentDestination =
  | {
      valid: true
      paymentType: typeof PaymentType.Intraledger
      handle: string
    }
  | {
      valid: true
      paymentType: typeof PaymentType.IntraledgerWithFlag
      handle: string
      flag: IntraledgerFlag
    }
  | {
      valid: false
      paymentType: typeof PaymentType.Intraledger
      invalidReason: InvalidIntraledgerReason
      handle: string
    }

export type ParsedPaymentDestination =
  | UnknownPaymentDestination
  | NullInputPaymentDestination
  | LnurlPaymentDestination
  | MerchantPaymentDestination
  | LightningPaymentDestination
  | OnchainPaymentDestination
  | IntraledgerPaymentDestination

export const lightningInvoiceHasExpired = (
  payReq: bolt11.PaymentRequestObject,
): boolean => {
  return Boolean(payReq?.timeExpireDate && payReq.timeExpireDate < Date.now() / 1000)
}

export const getLightningInvoiceExpiryTime = (
  payReq: bolt11.PaymentRequestObject,
): number => {
  return payReq?.timeExpireDate || NaN
}

export const decodeInvoiceString = (
  invoice: string,
  network: Network,
): bolt11.PaymentRequestObject => {
  return bolt11.decode(invoice, parseBolt11Network(network))
}

const reUsername = /^(?!\d+$)(?!^(1|3|bc1|lnbc1))[0-9a-z_]{3,50}$/iu

// from https://github.com/bitcoin/bips/blob/master/bip-0020.mediawiki#Transfer%20amount/size
const reAmount = /^(([\d.]+)(X(\d+))?|x([\da-f]*)(\.([\da-f]*))?(X([\da-f]+))?)$/iu
const parseAmount = (txt: string): number => {
  const match = txt.match(reAmount)
  if (!match) {
    return NaN
  }
  return Math.round(
    match[5]
      ? (parseInt(match[5], 16) +
          (match[7] ? parseInt(match[7], 16) * Math.pow(16, -match[7].length) : 0)) *
          (match[9] ? Math.pow(16, parseInt(match[9], 16)) : 0x10000)
      : Number(match[2]) * (match[4] ? Math.pow(10, Number(match[4])) : 1e8),
  )
}

const isValidPhoneNumber = (input: string): boolean => {
  if (!input) {
    return false
  }

  const normalizedPhone = input.trim().replace(/^(\+|00)?(.*)/g, "+$2")
  const phoneNumber = parsePhoneNumberFromString(normalizedPhone)

  return Boolean(
    phoneNumber?.country && phoneNumber.isPossible() && phoneNumber.isValid(),
  )
}

type ParsePaymentDestinationArgs = {
  destination: string
  network: Network
  lnAddressDomains: string[]
  phoneNumberLnAddressDomain?: string
  inputSource?: InputSource
  displayCurrency?: string
  preferLnurlForInternalHandles?: boolean
}

const getDefaultPhoneNumberLnAddressDomain = (network: Network): string => {
  return network === "mainnet" ? "pay.blink.sv" : "pay.staging.blink.sv"
}

const getLNParam = (data: string): string | null => {
  try {
    return new URL(data).searchParams.get("lightning")
  } catch {
    return null
  }
}

const getProtocolAndData = (
  destination: string,
): { protocol: string; destinationWithoutProtocol: string } => {
  if (destination.toLocaleLowerCase().startsWith("lightning:")) {
    return {
      protocol: "lightning",
      destinationWithoutProtocol: destination.slice(10),
    }
  }

  if (destination.toLocaleLowerCase().startsWith("bitcoin:")) {
    return {
      protocol: "bitcoin",
      destinationWithoutProtocol: destination.slice(8),
    }
  }

  return {
    protocol: "",
    destinationWithoutProtocol: destination,
  }
}

const getPaymentType = ({
  protocol,
  destinationWithoutProtocol,
  rawDestination,
}: {
  protocol: string
  destinationWithoutProtocol: string
  rawDestination: string
}): PaymentType => {
  // As far as the client is concerned, lnurl is the same as lightning address
  if (
    utils.parseLnUrl(
      protocol === "lightning" ? destinationWithoutProtocol : rawDestination,
    ) ||
    utils.parseLightningAddress(
      protocol === "lightning" ? destinationWithoutProtocol : rawDestination,
    ) ||
    rawDestination.slice(0, 9) === "lnurlw://" ||
    rawDestination.slice(0, 9) === "lnurlp://" // should already be handled by parseLnUrl
  ) {
    return PaymentType.Lnurl
  }

  if (destinationWithoutProtocol.match(/^ln(bc|tb).{50,}/iu)) {
    return PaymentType.Lightning
  }

  if (
    destinationWithoutProtocol &&
    getLNParam(`lightning:${destinationWithoutProtocol}`)
  ) {
    return PaymentType.Unified
  }

  if (
    protocol === "onchain" ||
    destinationWithoutProtocol.match(/^(1|3|bc1|tb1|bcrt1)/iu)
  ) {
    return PaymentType.Onchain
  }

  if (isValidPhoneNumber(destinationWithoutProtocol)) {
    return PaymentType.Lnurl
  }

  const handle = destinationWithoutProtocol.match(/^(http|\/\/)/iu)
    ? destinationWithoutProtocol.split("/")[
        destinationWithoutProtocol.split("/").length - 1
      ]
    : destinationWithoutProtocol

  if (handle.match(reUsername)) {
    return PaymentType.Intraledger
  }

  const handleAndFlag = handle.split("+")
  if (
    handleAndFlag.length === 2 &&
    handleAndFlag[0].match(reUsername) &&
    Object.values(IntraledgerFlag).includes(
      handleAndFlag[1].toLowerCase() as IntraledgerFlag,
    )
  ) {
    return PaymentType.IntraledgerWithFlag
  }

  return PaymentType.Unknown
}

const getIntraLedgerPayResponse = ({
  destinationWithoutProtocol,
  destination,
  lnAddressDomains,
  preferLnurlForInternalHandles = false,
}: {
  destinationWithoutProtocol: string
  destination: string
  lnAddressDomains: string[]
  preferLnurlForInternalHandles?: boolean
}):
  | IntraledgerPaymentDestination
  | LnurlPaymentDestination
  | UnknownPaymentDestination => {
  const isHttpHandle = Boolean(destinationWithoutProtocol.match(/^(http|\/\/)/iu))
  const handle = isHttpHandle
    ? destinationWithoutProtocol.split("/")[
        destinationWithoutProtocol.split("/").length - 1
      ]
    : destinationWithoutProtocol

  const domain = isHttpHandle ? new URL(destination).hostname : lnAddressDomains[0]

  if (
    isHttpHandle &&
    !lnAddressDomains.find((lnAddressDomain) => lnAddressDomain === domain)
  ) {
    return {
      valid: false,
      paymentType: PaymentType.Intraledger,
      handle,
      invalidReason: InvalidIntraledgerReason.WrongDomain,
    }
  }

  if (handle.match(reUsername)) {
    if (preferLnurlForInternalHandles && domain) {
      return {
        valid: true,
        paymentType: PaymentType.Lnurl,
        lnurl: `${handle}@${domain}`,
        isMerchant: false,
      }
    }
    return {
      valid: true,
      paymentType: PaymentType.Intraledger,
      handle,
    }
  }

  const handleAndFlag = handle.split("+")
  const flag = handleAndFlag[1]?.toLowerCase()
  if (
    handleAndFlag.length === 2 &&
    handleAndFlag[0].match(reUsername) &&
    flag === IntraledgerFlag.Usd
  ) {
    return {
      valid: true,
      paymentType: PaymentType.IntraledgerWithFlag,
      handle: handleAndFlag[0],
      flag,
    }
  }

  return {
    valid: false,
    paymentType: PaymentType.Unknown,
  }
}

const getMerchantLnurlPaymentDestination = ({
  merchants,
  displayCurrency,
}: {
  merchants: Merchant[]
  displayCurrency?: string
}): MerchantLnurlPaymentDestination | null => {
  const merchant = getCurrencyMatchedMerchant({ merchants, displayCurrency })

  if (!merchant) {
    return null
  }

  return {
    paymentType: PaymentType.Lnurl,
    valid: true,
    lnurl: merchant.lnurl,
    isMerchant: true,
    merchant,
  }
}

const lnurlpWellKnownPath = /^\/\.well-known\/lnurlp\/([^/]+)\/?$/u

/**
 * `parseLnUrl` accepts a bech32 string on shape alone, without verifying its checksum,
 * so a truncated or corrupted payload reaches this point and makes `decodeUrlOrAddress`
 * throw. Decoding happens inside the guard, so such an input keeps the raw lnurl it
 * arrived as and fails where it always did, at fetch time, rather than raising out of
 * `parsePaymentDestination` and into a caller that has no reason to expect it.
 */
const decodeLnurlEndpoint = (lnurl: string): URL | null => {
  try {
    // A payload it declines to decode comes back as a value `URL` rejects, so it lands
    // in the same catch as a checksum that does not hold.
    return new URL(`${utils.decodeUrlOrAddress(lnurl)}`)
  } catch {
    return null
  }
}

/** A path segment carries the username percent-encoded; a malformed encoding is not one. */
const decodePathSegment = (segment: string): string | null => {
  try {
    return decodeURIComponent(segment)
  } catch {
    return null
  }
}

/**
 * A Blink pay code QR encodes the LNURL-pay endpoint of an account
 * (`https://<pay host>/.well-known/lnurlp/<username>`), so the bech32 payload
 * already identifies the account: scanning one resolves to the same destination
 * as typing that account's lightning address, without a network round trip.
 *
 * The address is rebuilt on the canonical domain rather than the endpoint host,
 * because the pay host is an implementation detail of the LNURL server and not
 * the account's user-facing identity.
 *
 * Endpoints carrying a query string are left alone: a pay code can pin an
 * amount (`?amount=`), which a plain lightning address cannot express. So is any
 * endpoint whose account cannot be named as a lightning address on the canonical
 * domain: a phone number is reachable on its own domain rather than this one, and a
 * path segment that is not a username spells an account nobody could type. Both keep
 * the raw lnurl they arrived as, which stays payable over the endpoint itself.
 */
const getInternalLnAddressFromLnurl = ({
  lnurl,
  lnAddressDomains,
}: {
  lnurl: string
  lnAddressDomains: string[]
}): string | null => {
  const [canonicalDomain] = lnAddressDomains
  if (!canonicalDomain) {
    return null
  }

  const endpoint = decodeLnurlEndpoint(lnurl)
  if (!endpoint || endpoint.search) {
    return null
  }

  const isKnownDomain = lnAddressDomains.some(
    (lnAddressDomain) =>
      lnAddressDomain.toLowerCase() === endpoint.hostname.toLowerCase(),
  )
  if (!isKnownDomain) {
    return null
  }

  const pathSegment = endpoint.pathname.match(lnurlpWellKnownPath)?.[1]
  if (!pathSegment) {
    return null
  }

  const username = decodePathSegment(pathSegment)
  if (!username || !username.match(reUsername)) {
    return null
  }

  return `${username}@${canonicalDomain}`
}

const getLNURLPayResponse = ({
  lnAddressDomains,
  phoneNumberLnAddressDomain,
  destination,
  preferLnurlForInternalHandles,
}: {
  lnAddressDomains: string[]
  phoneNumberLnAddressDomain: string
  destination: string
  preferLnurlForInternalHandles: boolean
}):
  | LnurlPaymentDestination
  | IntraledgerPaymentDestination
  | UnknownPaymentDestination => {
  const trimmed = destination.trim()

  const lnAddress = utils.parseLightningAddress(trimmed)
  if (lnAddress) {
    const { username, domain } = lnAddress

    const resolveAsLnurl =
      preferLnurlForInternalHandles && Boolean(username.match(reUsername))

    if (domain === phoneNumberLnAddressDomain && isValidPhoneNumber(username)) {
      return {
        valid: true,
        paymentType: PaymentType.Lnurl,
        lnurl: `${username}@${domain}`,
        isMerchant: false,
      }
    }

    if (!resolveAsLnurl && lnAddressDomains.includes(domain)) {
      return getIntraLedgerPayResponse({
        destinationWithoutProtocol: username,
        lnAddressDomains,
        destination,
      })
    }

    return {
      valid: true,
      paymentType: PaymentType.Lnurl,
      lnurl: `${username}@${domain}`,
      isMerchant: false,
    }
  }

  if (isValidPhoneNumber(trimmed)) {
    return {
      valid: true,
      paymentType: PaymentType.Lnurl,
      lnurl: `${trimmed}@${phoneNumberLnAddressDomain}`,
      isMerchant: false,
    }
  }

  if (destination.startsWith("lnurlw://") || destination.startsWith("lnurlp://")) {
    return {
      valid: true,
      paymentType: PaymentType.Lnurl,
      lnurl: destination,
      isMerchant: false,
    }
  }

  const lnurl = utils.parseLnUrl(destination)

  if (lnurl) {
    const internalLnAddress = getInternalLnAddressFromLnurl({ lnurl, lnAddressDomains })
    if (internalLnAddress) {
      return getLNURLPayResponse({
        lnAddressDomains,
        phoneNumberLnAddressDomain,
        destination: internalLnAddress,
        preferLnurlForInternalHandles,
      })
    }

    return {
      valid: true,
      paymentType: PaymentType.Lnurl,
      lnurl,
      isMerchant: false,
    }
  }

  return {
    valid: false,
    paymentType: PaymentType.Unknown,
  }
}

const tryDecodeBolt11 = (invoice: string, network: Network) => {
  try {
    return bolt11.decode(invoice, parseBolt11Network(network))
  } catch {
    return null
  }
}

const getLightningPayResponse = ({
  destination,
  network,
}: {
  destination: string
  network: Network
}): LightningPaymentDestination => {
  const paymentType = PaymentType.Lightning
  const { destinationWithoutProtocol } = getProtocolAndData(destination)

  const lnProtocol =
    getLNParam(destination)?.toLowerCase() || destinationWithoutProtocol.toLowerCase()

  if (
    (network === "mainnet" &&
      !(lnProtocol.match(/^lnbc/iu) && !lnProtocol.match(/^lnbcrt/iu))) ||
    (network === "signet" && !lnProtocol.match(/^lntb/iu)) ||
    (network === "regtest" && !lnProtocol.match(/^lnbcrt/iu))
  ) {
    return {
      valid: false,
      paymentType,
      invalidReason: InvalidLightningDestinationReason.WrongNetwork,
    }
  }

  const payReq = tryDecodeBolt11(lnProtocol, network)
  if (!payReq) {
    return {
      valid: false,
      paymentType,
      invalidReason: InvalidLightningDestinationReason.Unknown,
    }
  }

  const amount =
    payReq.satoshis || payReq.millisatoshis
      ? (payReq.satoshis ?? Number(payReq.millisatoshis) / 1000)
      : undefined

  if (lightningInvoiceHasExpired(payReq)) {
    return {
      valid: false,
      paymentType,
      invalidReason: InvalidLightningDestinationReason.InvoiceExpired,
    }
  }

  const memo = getDescription(payReq)
  return {
    valid: true,
    paymentRequest: lnProtocol,
    amount,
    memo,
    paymentType,
  }
}

const getOnChainPayResponse = ({
  destinationWithoutProtocol,
  network,
}: {
  destinationWithoutProtocol: string
  network: Network
}): OnchainPaymentDestination => {
  const paymentType = PaymentType.Onchain
  try {
    const decodedData = new URL(`bitcoin:${destinationWithoutProtocol}`)

    // some apps encode addresses in UPPERCASE
    // getPaymentType routes only an address here, so the path is never empty; an empty
    // one would fail toOutputScript below, in the same try.
    const path = decodedData.pathname

    const label: string | null = decodedData.searchParams.get("label")
    const message: string | null = decodedData.searchParams.get("message")
    const memo = label || message || undefined
    let amount: number | undefined = undefined
    const parsedAmount = decodedData.searchParams.get("amount")
    if (parsedAmount) {
      amount = parseAmount(parsedAmount)
      // parseAmount answers NaN for an amount it cannot read; it never throws.
      if (Number.isNaN(amount)) {
        return {
          valid: false,
          paymentType,
          invalidReason: InvalidOnchainDestinationReason.InvalidAmount,
        }
      }
    }

    bitcoinjs.address.toOutputScript(path, parseBitcoinJsNetwork(network))

    return {
      valid: true,
      paymentType,
      address: path,
      amount,
      memo,
    }
  } catch (err) {
    console.debug("[Parse error: onchain]:", err)
    return {
      valid: false,
      invalidReason: InvalidOnchainDestinationReason.Unknown,
      paymentType,
    }
  }
}

const getUnifiedPayResponse = ({
  destination,
  destinationWithoutProtocol,
  network,
}: {
  destination: string
  destinationWithoutProtocol: string
  network: Network
}): OnchainPaymentDestination | LightningPaymentDestination => {
  const lightningPaymentResponse = getLightningPayResponse({
    destination,
    network,
  })

  if (lightningPaymentResponse.valid) {
    return lightningPaymentResponse
  }

  return getOnChainPayResponse({ destinationWithoutProtocol, network })
}

export const parsePaymentDestination = ({
  destination,
  network,
  lnAddressDomains,
  phoneNumberLnAddressDomain,
  inputSource = "manual",
  displayCurrency,
  preferLnurlForInternalHandles = false,
}: ParsePaymentDestinationArgs): ParsedPaymentDestination => {
  if (!destination) {
    return { paymentType: PaymentType.NullInput }
  }

  const { protocol, destinationWithoutProtocol } = getProtocolAndData(destination)
  const destinationForParsing =
    protocol === "lightning" ? destinationWithoutProtocol : destination
  const merchantContent = destinationForParsing.trim()
  const paymentType = getPaymentType({
    protocol,
    destinationWithoutProtocol,
    rawDestination: destination,
  })

  const isMerchantCandidate =
    paymentType === PaymentType.Intraledger ||
    paymentType === PaymentType.IntraledgerWithFlag ||
    paymentType === PaymentType.Unknown ||
    (inputSource === "qr" && isValidPhoneNumber(destinationWithoutProtocol))

  if (isMerchantCandidate) {
    const merchants = getMatchingMerchants({ qrContent: merchantContent, network })
    const merchantResponse = getMerchantLnurlPaymentDestination({
      merchants,
      displayCurrency,
    })
    if (merchantResponse) {
      return merchantResponse
    }
    if (merchants.length > 0) {
      return { paymentType: PaymentType.Merchant, merchants }
    }

    const [swapRecipient] = merchantContent.split("+")
    if (
      isSwapRecipientCandidate(swapRecipient) &&
      getSwapAddressFamily(swapRecipient) === null
    ) {
      return { paymentType: PaymentType.Unknown, valid: false }
    }
  }

  const phoneDomain =
    phoneNumberLnAddressDomain ?? getDefaultPhoneNumberLnAddressDomain(network)

  switch (paymentType) {
    case PaymentType.Lnurl:
      return getLNURLPayResponse({
        lnAddressDomains,
        phoneNumberLnAddressDomain: phoneDomain,
        destination: destinationForParsing,
        preferLnurlForInternalHandles,
      })
    case PaymentType.Lightning:
      return getLightningPayResponse({ destination, network })
    case PaymentType.Onchain:
      return getOnChainPayResponse({ destinationWithoutProtocol, network })
    case PaymentType.Intraledger:
    case PaymentType.IntraledgerWithFlag:
      return getIntraLedgerPayResponse({
        destinationWithoutProtocol,
        destination,
        lnAddressDomains,
        preferLnurlForInternalHandles,
      })
    case PaymentType.Unified:
      return getUnifiedPayResponse({
        destination,
        destinationWithoutProtocol,
        network,
      })
    case PaymentType.Unknown:
      return { paymentType: PaymentType.Unknown, valid: false }
  }

  /* istanbul ignore next -- the switch handles every type getPaymentType returns; empty
   * input (NullInput) returned above. TypeScript still needs an ending return. */
  return { paymentType: PaymentType.Unknown, valid: false }
}
