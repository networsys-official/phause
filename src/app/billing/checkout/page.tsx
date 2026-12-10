import type { Metadata } from "next";

import PaymentResult from "@/components/subscription/PaymentResult";

export const metadata: Metadata = {
  title: "Payment result | Phause",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

type BillingCheckoutPageProps = {
  searchParams: Promise<{ checkout?: string | string[] }>;
};

export default async function BillingCheckoutPage({ searchParams }: BillingCheckoutPageProps) {
  const { checkout } = await searchParams;
  const status = Array.isArray(checkout) ? checkout[0] : checkout;

  return <PaymentResult successful={status?.toLowerCase() === "success"} />;
}
