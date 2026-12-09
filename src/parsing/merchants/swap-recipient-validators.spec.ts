import { getSwapAddressFamily } from "./swap-recipient-validators"

// EIP-55's own test vectors (https://eips.ethereum.org/EIPS/eip-55). The other specs only
// use all-uppercase or all-lowercase EVM addresses, which skip the checksum.
const validChecksummed = [
  "0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed",
  "0xfB6916095ca1df60bB79Ce92cE3Ea74c37c5d359",
  "0xdbF03B407c01E7cD3CBea99509d93f8DDDC8C6FB",
  "0xD1220A0cf47c7B9Be7A2E6BA89F429762e7b9aDb",
]

/** Flips the case of the address's first letter, which breaks its checksum. */
const flipFirstLetter = (address: string): string =>
  address.replace(/(?<=^0x[0-9]*)[a-f]/iu, (char) => {
    return char === char.toLowerCase() ? char.toUpperCase() : char.toLowerCase()
  })

describe("EVM swap recipients (EIP-55)", () => {
  test.each(validChecksummed)("accepts the checksummed address %s", (address) => {
    expect(getSwapAddressFamily(address)).toBe("evm")
  })

  test.each(validChecksummed.map(flipFirstLetter))(
    "rejects %s, whose checksum no longer holds",
    (address) => {
      expect(getSwapAddressFamily(address)).toBeNull()
    },
  )
})
