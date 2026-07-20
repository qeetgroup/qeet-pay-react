import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { CheckoutButton, PaymentLinkCheckout, PaymentStatusBadge, QeetPayClient, QeetPayProvider } from "@/index.js";

const activeLink = {
  id: "lnk_1",
  code: "AbC",
  title: "Team plan",
  amountMinor: 236000,
  currency: "INR",
  reference: null,
  status: "ACTIVE",
  paymentId: null,
  expiresAt: null,
  createdAt: "2026-07-14T00:00:00Z",
  paidAt: null,
};

function checkoutFetch(): typeof fetch {
  return (async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url);
    const method = (init?.method ?? "GET").toUpperCase();
    if (u.endsWith("/v1/payment-links") && method === "GET") {
      return new Response(JSON.stringify([activeLink]), { status: 200 });
    }
    if (u.includes("/pay") && method === "POST") {
      return new Response(JSON.stringify({ ...activeLink, status: "PAID", paymentId: "pay_9", paidAt: "2026-07-14T00:01:00Z" }), { status: 200 });
    }
    return new Response("{}", { status: 404 });
  }) as unknown as typeof fetch;
}

function renderWithProvider(ui: ReactNode) {
  const client = new QeetPayClient({ baseUrl: "http://api.test", apiKey: "qp_test_x", fetch: checkoutFetch() });
  return render(<QeetPayProvider client={client}>{ui}</QeetPayProvider>);
}

describe("PaymentStatusBadge", () => {
  it("renders a human label for a status", () => {
    render(<PaymentStatusBadge status="NET_BANKING" />);
    expect(screen.getByText("Net banking")).toBeInTheDocument();
  });

  it("tags the raw status via data-status", () => {
    render(<PaymentStatusBadge status="PAID" />);
    expect(screen.getByText("Paid")).toHaveAttribute("data-status", "PAID");
  });
});

describe("CheckoutButton", () => {
  it("formats the amount into the default label and fires onClick", () => {
    const clicks: number[] = [];
    render(<CheckoutButton amountMinor={236000} onClick={() => clicks.push(1)} />);
    const btn = screen.getByRole("button");
    expect(btn).toHaveTextContent("Pay ₹2,360.00");
    fireEvent.click(btn);
    expect(clicks).toHaveLength(1);
  });

  it("is disabled while loading", () => {
    render(<CheckoutButton amountMinor={100} loading />);
    expect(screen.getByRole("button")).toBeDisabled();
  });
});

describe("PaymentLinkCheckout", () => {
  it("shows the link amount then completes the payment on click", async () => {
    renderWithProvider(<PaymentLinkCheckout code="AbC" />);
    await waitFor(() => expect(screen.getByText("Team plan")).toBeInTheDocument());
    expect(screen.getByText("₹2,360.00")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /pay/i }));
    await waitFor(() => expect(screen.getByText(/Payment received/i)).toBeInTheDocument());
  });
});
