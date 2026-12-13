/* Shapes returned by the Django Ninja API (/api/v1) and their mapping to the
   dashboard's own types. Shared by server code and client components. */

import type { PayLink } from "@/lib/demo-data";
import type { StoredPayout } from "@/lib/dashboard-data";

export type ApiErrorBody = {
  code: string;
  message: string;
  details?: { field: string; message: string }[];
};

export type DjangoUser = { id: number; email: string; full_name: string; email_verified: boolean };

export type DjangoMerchant = {
  id: string;
  name: string;
  business_type: string;
  phone: string;
  status: "onboarding" | "active" | "suspended" | "closed";
  role: "owner" | "admin" | "developer" | "manager" | "analyst";
  created_at: string;
};

export type DjangoApiKey = {
  id: string;
  label: string;
  environment: "test" | "live";
  key_prefix: string;
  scopes: string[];
  last_used_at: string | null;
  expires_at: string | null;
  revoked_at: string | null;
  created_at: string;
};

export type DjangoApplication = {
  id: string;
  merchant_id: string;
  name: string;
  description: string;
  platform: "website" | "mobile" | "pos" | "other";
  status: "active" | "suspended" | "archived";
  created_at: string;
  api_keys: DjangoApiKey[];
};

export type DjangoPaymentEvent = {
  event_type: string;
  from_status: string | null;
  to_status: string | null;
  occurred_at: string;
};

export type DjangoPayment = {
  id: string;
  reference: string;
  payment_link_id: string | null;
  amount_xaf: number;
  currency: "XAF";
  channel: "orange_money" | "mtn_momo" | "card" | "paypal";
  source: "api" | "payment_link" | "checkout";
  status: "pending" | "success" | "failed" | "cancelled";
  description: string;
  customer_phone: string | null;
  created_at: string;
  updated_at: string;
  events: DjangoPaymentEvent[];
};

export type DjangoPaymentLink = {
  id: string;
  public_id: string;
  url: string;
  label: string;
  amount_xaf: number | null;
  currency: "XAF";
  status: "active" | "disabled" | "expired";
  paid_count: number;
  collected_amount_xaf: number;
  created_at: string;
  expires_at: string | null;
};

export type DjangoPublicPaymentLink = {
  public_id: string;
  label: string;
  amount_xaf: number | null;
  currency: "XAF";
  status: "active" | "disabled" | "expired";
  merchant_name: string;
  payment_processing_enabled: boolean;
};

export type DjangoPayout = {
  id: string;
  net_amount_xaf: number;
  fee_amount_xaf: number;
  currency: "XAF";
  status: "pending" | "processing" | "paid" | "failed" | "cancelled";
  destination_masked: string | null;
  payment_count: number;
  scheduled_at: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ApplicationSummary = {
  id: string;
  name: string;
  description: string;
  platform: "website" | "mobile" | "pos" | "other";
  status: "active" | "suspended" | "archived";
  createdAt: string;
};

export type ApiKeySummary = {
  id: string;
  label: string;
  environment: "test" | "live";
  prefix: string;
  scopes: string[];
  lastUsedAt: string | null;
  expiresAt: string | null;
  revokedAt: string | null;
  createdAt: string;
};

export type ApplicationWithKeys = ApplicationSummary & { apiKeys: ApiKeySummary[] };

export function toApiKey(key: DjangoApiKey): ApiKeySummary {
  return {
    id: key.id,
    label: key.label,
    environment: key.environment,
    prefix: key.key_prefix,
    scopes: key.scopes,
    lastUsedAt: key.last_used_at,
    expiresAt: key.expires_at,
    revokedAt: key.revoked_at,
    createdAt: key.created_at,
  };
}

export function toApplication(app: Omit<DjangoApplication, "api_keys"> & { api_keys?: DjangoApiKey[] }): ApplicationWithKeys {
  return {
    id: app.id,
    name: app.name,
    description: app.description,
    platform: app.platform,
    status: app.status,
    createdAt: app.created_at,
    apiKeys: (app.api_keys ?? []).map(toApiKey),
  };
}

export function toPayLink(link: DjangoPaymentLink): PayLink {
  return {
    id: link.id,
    label: link.label,
    amount: link.amount_xaf,
    url: link.url,
    status: link.status === "active" ? "active" : "disabled",
    paidCount: link.paid_count,
    collected: link.collected_amount_xaf,
    createdAt: link.created_at,
  };
}

export function toStoredPayout(payout: DjangoPayout): StoredPayout {
  return {
    id: payout.id,
    net_amount_xaf: payout.net_amount_xaf,
    status: payout.status,
    destination_masked: payout.destination_masked,
    payment_count: payout.payment_count,
    created_at: payout.created_at,
    scheduled_at: payout.scheduled_at,
    paid_at: payout.paid_at,
  };
}
