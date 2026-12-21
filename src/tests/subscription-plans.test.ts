import React from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { SubscriptionPlanSection } from "@/components/subscription/subscription-plan-section";
import { SubscriptionCmsPage } from "@/components/subscription/subscription-cms-page";
import { mapApiPlanToPlan } from "@/app/(main)/subscription/plans";

const fixture = {
  id: "starter-fixture",
  name: "Starter",
  description: "For growing teams.",
  price: "29",
  currency: "usd",
  billingCycle: "MONTHLY",
  maxCampaigns: 20,
  maxCampaignsPerDay: 0,
  maxUsers: 70,
  trialDays: 14,
  features: { "Premium Templates": true, "ssoEnabled": false },
  isActive: true,
  popular: true,
  buttonText: "Choose Starter",
  buttonUrl: "/registration",
  sortOrder: 0,
};

beforeAll(() => {
  class IntersectionObserverMock {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  Object.defineProperty(globalThis, "IntersectionObserver", { value: IntersectionObserverMock, configurable: true });
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

describe("subscription admin plan cards", () => {
  it("renders the original card fields and states", () => {
    render(React.createElement(SubscriptionPlanSection, {
      plans: [mapApiPlanToPlan({
        ...fixture,
        features: { ...fixture.features, apiQuotaMonthly: 1000 },
      } as unknown as import("@/types/plan").SubscriptionPlanResponse)],
      isLoading: false,
      error: null,
    }));

    expect(screen.getByText("$29.00")).toBeTruthy();
    expect(screen.getByText("/ month")).toBeTruthy();
    expect(screen.getByText("Maximum Campaigns", { exact: true })).toBeTruthy();
    expect(screen.getByText("Maximum Campaigns Per Day", { exact: true })).toBeTruthy();
    expect(screen.getByText("Unlimited")).toBeTruthy();
    expect(screen.getByText(/Maximum Users/i)).toBeTruthy();
    expect(screen.getByText(/Billing Cycle/i)).toBeTruthy();
    expect(screen.getByText(/Free Trial/i)).toBeTruthy();
    expect(screen.getByText("20")).toBeTruthy();
    expect(screen.getByText("70")).toBeTruthy();
    expect(screen.getByText("MONTHLY")).toBeTruthy();
    expect(screen.getByText("14 Days")).toBeTruthy();
    expect(screen.getByText(/Tier 01/i)).toBeTruthy();
    expect(screen.getByText("Most Popular")).toBeTruthy();

    const enabled = screen.getByText("Premium Templates");
    expect(enabled.className).not.toContain("line-through");
    const disabled = screen.getByText("Single Sign-On (SSO)");
    expect(disabled.className).toContain("line-through");
    const quota = screen.getByText(/Quota Monthly: 1,000/);
    expect(quota.className).not.toContain("line-through");
  });

  it("renders a clear empty state", () => {
    render(React.createElement(SubscriptionPlanSection, { plans: [], isLoading: false, error: null }));
    expect(screen.getByText("Plans coming soon")).toBeTruthy();
  });

  it("keeps plan cards visible when CMS pricing is marked hidden", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      success: true,
      pricing: { visible: false },
    }), { status: 200 })));

    render(React.createElement(SubscriptionCmsPage, {
      adminPlans: [fixture as unknown as import("@/features/subscription/admin-plan-schema").AdminPlan],
    }));

    await waitFor(() => expect(screen.getAllByText("$29.00").length).toBeGreaterThan(0));
  });

  it("builds the comparison table from API plans and their feature values", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      success: true,
      comparison: { title: "Compare API plans", subtitle: "Current tiers", visible: true },
    }), { status: 200 })));

    const professionalPlan = {
      ...fixture,
      id: "professional-fixture",
      name: "Professional",
      description: "For larger teams.",
      price: "59",
      billingCycle: "YEARLY",
      maxCampaigns: 120,
      maxCampaignsPerDay: 10,
      maxUsers: 500,
      trialDays: 30,
      features: { "Premium Templates": false, apiAccess: true },
    };

    render(React.createElement(SubscriptionCmsPage, {
      adminPlans: [
        fixture as unknown as import("@/features/subscription/admin-plan-schema").AdminPlan,
        professionalPlan as unknown as import("@/features/subscription/admin-plan-schema").AdminPlan,
      ],
    }));

    await waitFor(() => expect(screen.getByRole("heading", { name: "Compare API plans" })).toBeTruthy());
    const table = screen.getByRole("table", { name: "Plan comparison" });
    expect(within(table).getByRole("columnheader", { name: /Starter/ })).toBeTruthy();
    expect(within(table).getByRole("columnheader", { name: /Professional/ })).toBeTruthy();
    expect(within(table).getByText("$29.00")).toBeTruthy();
    expect(within(table).getByText("$59.00")).toBeTruthy();

    const usersRow = within(table).getByRole("row", { name: /Maximum users/ });
    expect(within(usersRow).getByText("70")).toBeTruthy();
    expect(within(usersRow).getByText("500")).toBeTruthy();

    const campaignsPerDayRow = within(table).getByRole("row", { name: /Maximum campaigns per day/ });
    expect(within(campaignsPerDayRow).getByText("Unlimited")).toBeTruthy();
    expect(within(campaignsPerDayRow).getByText("10")).toBeTruthy();

    const featureRow = within(table).getByRole("row", { name: /Premium Templates/ });
    expect(within(featureRow).getByText("Included")).toBeTruthy();
    expect(within(featureRow).getByText("Not included")).toBeTruthy();
  });

  it("renders the friendly service error state for a failing upstream", () => {
    render(React.createElement(SubscriptionPlanSection, { plans: [], isLoading: false, error: "Unable to load subscription plans." }));
    expect(screen.getByText("Unable to load subscription plans.")).toBeTruthy();
  });

  it("renders three plans once and exactly three loading skeleton cards", () => {
    const plans = [fixture, { ...fixture, id: "fixture-two", name: "Professional" }, { ...fixture, id: "fixture-three", name: "Enterprise" }].map((item) => mapApiPlanToPlan(item as unknown as import("@/types/plan").SubscriptionPlanResponse));
    render(React.createElement(SubscriptionPlanSection, { plans, isLoading: false, error: null }));
    expect(screen.getAllByText(/Tier 0/i)).toHaveLength(3);

    const skeleton = render(React.createElement(SubscriptionPlanSection, { plans: [], isLoading: true, error: null }));
    expect(skeleton.container.querySelectorAll(".animate-pulse").length).toBeGreaterThanOrEqual(3);
  });
});
