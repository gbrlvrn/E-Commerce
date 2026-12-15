import type { Metadata } from "next";
import { Suspense } from "react";

import { Spinner } from "@/components/ui/spinner";
import { PaymentConfirmation } from "@/features/checkout/components/payment-confirmation";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Order confirmed",
  robots: { index: false, follow: false },
};

async function Confirmation({ searchParams }: Pick<PageProps<"/checkout/success">, "searchParams">) {
  const [{ session_id: sessionId }, user] = await Promise.all([searchParams, getCurrentUser()]);
  return (
    <PaymentConfirmation
      sessionId={typeof sessionId === "string" ? sessionId : ""}
      signedIn={user !== null}
    />
  );
}

export default function CheckoutSuccessPage({ searchParams }: PageProps<"/checkout/success">) {
  return (
    <div className="container-page">
      <Suspense
        fallback={
          <div className="flex justify-center py-16">
            <Spinner size={24} label="Loading" />
          </div>
        }
      >
        <Confirmation searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
