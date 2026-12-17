import { createElement } from "react";
import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import BillingCheckoutPage from "@/app/billing/checkout/page";
import PaymentResult, { PAYMENT_REDIRECT_URL } from "@/components/subscription/PaymentResult";

describe("payment result page", () => {
  const locationReplace = vi.fn();

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    locationReplace.mockReset();
  });

  it("uses the checkout callback status without forwarding payment tokens to the client", async () => {
    const successPage = await BillingCheckoutPage({
      searchParams: Promise.resolve({
        checkout: "success",
        subscription_id: "subscription-preview",
        token: "payment-token-preview",
      }),
    });
    const failedPage = await BillingCheckoutPage({
      searchParams: Promise.resolve({ checkout: "failed" }),
    });

    expect(successPage.props).toEqual({ successful: true });
    expect(failedPage.props).toEqual({ successful: false });
  });

  it("shows a success confirmation and redirects home after five seconds", async () => {
    vi.stubGlobal("location", { replace: locationReplace });
    vi.useFakeTimers();
    render(createElement(PaymentResult, { successful: true }));

    expect(screen.getByRole("heading", { name: "Thank you for being a member of Phause!" })).toBeTruthy();

    await act(async () => {
      vi.advanceTimersByTime(5000);
    });

    expect(locationReplace).toHaveBeenCalledOnce();
    expect(locationReplace).toHaveBeenCalledWith(PAYMENT_REDIRECT_URL);
  });

  it("shows a red failure result and redirects home after five seconds", async () => {
    vi.stubGlobal("location", { replace: locationReplace });
    vi.useFakeTimers();
    render(createElement(PaymentResult, { successful: false }));

    expect(screen.getByRole("heading", { name: "Payment failed" })).toBeTruthy();
    expect(screen.getByRole("img", { name: "Payment failed" })).toBeTruthy();

    await act(async () => {
      vi.advanceTimersByTime(5000);
    });

    expect(locationReplace).toHaveBeenCalledOnce();
    expect(locationReplace).toHaveBeenCalledWith(PAYMENT_REDIRECT_URL);
  });
});
