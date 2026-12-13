import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDemoUser, isDemoAuthAllowed } from "@/lib/demo-session";
import { ACTIVE_APPLICATION_COOKIE, APPLICATION_PICKER } from "@/lib/application-session";
import { django, isBackendConfigured } from "@/lib/backend/django";
import {
  toApplication,
  toStoredPayout,
  type ApplicationWithKeys,
  type DjangoApplication,
  type DjangoMerchant,
  type DjangoPayment,
  type DjangoPaymentLink,
  type DjangoPayout,
  type DjangoUser,
} from "@/lib/backend/types";
import { buildDashboardSnapshot, type StoredPayment, type StoredPaymentEvent, type StoredPaymentLink } from "@/lib/dashboard-data";
import { getDemoDashboard, type Source, type TxStatus } from "@/lib/demo-data";

export { ACTIVE_APPLICATION_COOKIE } from "@/lib/application-session";
export type { ApplicationSummary, ApplicationWithKeys } from "@/lib/backend/types";

type Envelope<T> = { data: T };
type Me = Envelope<{ user: DjangoUser; merchants: DjangoMerchant[] }>;

const SOURCE: Record<DjangoPayment["source"], Source> = { api: "en_ligne", checkout: "en_ligne", payment_link: "lien" };
/** Window of payouts the dashboard loads (and the reversements page sums). */
export const PAYOUT_DAYS = 90;

const STATUS: Record<DjangoPayment["status"], TxStatus> = { pending: "pending", success: "success", failed: "failed", cancelled: "failed" };

function storedPayment(payment: DjangoPayment): StoredPayment {
  return {
    id: payment.id,
    reference: payment.reference,
    amount_xaf: payment.amount_xaf,
    channel: payment.channel,
    source: SOURCE[payment.source],
    status: STATUS[payment.status],
    description: payment.description || null,
    customer_phone: payment.customer_phone,
    created_at: payment.created_at,
  };
}

function storedLink(link: DjangoPaymentLink): StoredPaymentLink {
  return {
    id: link.id,
    public_id: link.public_id,
    url: link.url,
    label: link.label,
    amount_xaf: link.amount_xaf,
    status: link.status,
    created_at: link.created_at,
    paid_count: link.paid_count,
    collected_amount_xaf: link.collected_amount_xaf,
  };
}

/** The signed-in merchant and its applications (backend mode only). */
export const getAccount = cache(async () => {
  const [me, apps] = await Promise.all([
    django<Me>("/auth/me"),
    django<Envelope<DjangoApplication[]>>("/applications"),
  ]);
  if (!me.ok) {
    if (me.status === 401 || me.status === 403) redirect("/connexion?suite=/tableau-de-bord");
    throw new Error("Impossible de charger le compte marchand.");
  }
  const { user, merchants } = me.data.data;
  const merchant = merchants[0];
  if (!merchant) redirect("/connexion?erreur=compte");
  if (!apps.ok) throw new Error("Impossible de charger les applications.");

  const applications: ApplicationWithKeys[] = apps.data.data
    .filter((app) => app.merchant_id === merchant.id)
    .map(toApplication);
  return { user, merchant, applications };
});

export const getDashboard = cache(async () => {
  if (isBackendConfigured()) {
    const { user, merchant, applications } = await getAccount();
    // The dashboard always manages one application, chosen after sign-in.
    const requestedApp = (await cookies()).get(ACTIVE_APPLICATION_COOKIE)?.value;
    const activeApplication = applications.find((app) => app.id === requestedApp && app.status === "active");
    if (!activeApplication) redirect(APPLICATION_PICKER);
    const now = new Date();

    const id = encodeURIComponent(activeApplication.id);
    const [payments, links, payouts] = await Promise.all([
      django<Envelope<DjangoPayment[]>>(`/applications/${id}/payments?days=30&limit=1000`),
      django<Envelope<DjangoPaymentLink[]>>(`/applications/${id}/payment-links?limit=100`),
      django<Envelope<DjangoPayout[]>>(`/applications/${id}/payouts?days=${PAYOUT_DAYS}&limit=100`),
    ]);
    if (!payments.ok || !links.ok || !payouts.ok) throw new Error("Impossible de charger les données de l'application.");
    const events: StoredPaymentEvent[] = payments.data.data.flatMap((payment) =>
      payment.events.map((event) => ({ payment_id: payment.id, ...event })),
    );
    const data = buildDashboardSnapshot(
      payments.data.data.map(storedPayment),
      links.data.data.map(storedLink),
      payouts.data.data.map(toStoredPayout),
      now,
      events,
    );

    return {
      user: {
        name: user.full_name,
        business: merchant.name,
        type: merchant.business_type,
        email: user.email,
        phone: merchant.phone.replace(/^\+?237\s*/, ""),
        createdAt: merchant.created_at,
      },
      data,
      demo: false,
      emailVerified: user.email_verified,
      applications,
      activeApplication,
    };
  }

  if (isDemoAuthAllowed()) {
    const user = await getDemoUser();
    if (user) {
      return {
        user,
        data: getDemoDashboard(`${user.business}|${user.email}`, user.type, user.phone),
        demo: true,
        emailVerified: true,
        applications: [] as ApplicationWithKeys[],
        activeApplication: null as ApplicationWithKeys | null,
      };
    }
  }
  redirect("/connexion?suite=/tableau-de-bord");
});
