// A drop-in payment-link checkout, plus a custom pay button built on the hooks.
// Wrap your app in <QeetPayProvider> once, then use the components/hooks below it.
import { CheckoutButton, PaymentStatusBadge, QeetPayProvider, useCreatePayment, usePayment } from "@qeet-pay/react";

export function App() {
  return (
    <QeetPayProvider
      config={{
        publishableKey: "qp_test_pk_123", // browser-safe checkout key
        baseUrl: "http://localhost:4201",
      }}
    >
      <main style={{ display: "grid", gap: 24, placeItems: "center", padding: 32 }}>
        <CustomCheckout />
      </main>
    </QeetPayProvider>
  );
}

// Prefer to build your own flow? Drive it from the mutation + query hooks.
function CustomCheckout() {
  const { createPayment, payment, loading, error } = useCreatePayment();
  const { payment: fresh } = usePayment(payment?.id); // poll/refresh once created

  return (
    <section style={{ width: 360 }}>
      <h2>Buy a seat — ₹2,360.00</h2>

      <CheckoutButton
        amountMinor={236000}
        currency="INR"
        loading={loading}
        onClick={() => void createPayment({ amountMinor: 236000, currency: "INR", method: "UPI" })}
      />

      {error ? <p role="alert">Error: {error.message}</p> : null}

      {payment ? (
        <p style={{ marginTop: 16 }}>
          Payment <code>{payment.id}</code> <PaymentStatusBadge status={(fresh ?? payment).status} />
        </p>
      ) : null}
    </section>
  );
}
