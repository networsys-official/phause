import { createElement } from "react";
import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const { routerMock } = vi.hoisted(() => ({ routerMock: { replace: vi.fn() } }));

vi.mock("next/navigation", () => ({ useRouter: () => routerMock }));

import BillingCheckoutPage from "@/app/billing/checkout/page";
import PaymentResult from "@/components/subscription/PaymentResult";

describe("payment result page", () => {
  afterEach(() => {
    vi.useRealTimers();
    routerMock.replace.mockReset();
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
    vi.useFakeTimers();
    render(createElement(PaymentResult, { successful: true }));

    expect(screen.getByRole("heading", { name: "Thank you for being a member of Phause!" })).toBeTruthy();

    await act(async () => {
      vi.advanceTimersByTime(5000);
    });

    expect(routerMock.replace).toHaveBeenCalledOnce();
    expect(routerMock.replace).toHaveBeenCalledWith("/");
  });

  it("shows a red failure result and redirects home after five seconds", async () => {
    vi.useFakeTimers();
    render(createElement(PaymentResult, { successful: false }));

    expect(screen.getByRole("heading", { name: "Payment failed" })).toBeTruthy();
    expect(screen.getByRole("img", { name: "Payment failed" })).toBeTruthy();

    await act(async () => {
      vi.advanceTimersByTime(5000);
    });

    expect(routerMock.replace).toHaveBeenCalledOnce();
    expect(routerMock.replace).toHaveBeenCalledWith("/");
  });
});
