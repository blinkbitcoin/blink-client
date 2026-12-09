import * as blinkClient from "."

describe("the package entry", () => {
  it("exposes the parsing API", () => {
    expect(blinkClient).toEqual(
      expect.objectContaining({
        parsePaymentDestination: expect.any(Function),
        decodeInvoiceString: expect.any(Function),
        getHashFromInvoice: expect.any(Function),
        getMatchingMerchants: expect.any(Function),
        PaymentType: expect.any(Object),
      }),
    )
  })
})
