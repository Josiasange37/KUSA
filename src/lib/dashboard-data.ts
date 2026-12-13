import {
  CHANNELS,
  dayKey,
  type Channel,
  type Dashboard,
  type PayLink,
  type Payout,
  type Source,
  type Tx,
  type TxEvent,
  type TxStatus,
} from "@/lib/demo-data";

export type StoredPayment = {
  id: string;
  reference: string;
  amount_xaf: number | string;
  channel: Channel;
  source: Source;
  status: TxStatus;
  description: string | null;
  customer_phone: string | null;
  created_at: string;
};

export type StoredPaymentLink = {
  id: string;
  public_id: string;
  /** Customer-facing URL, as built by the backend. */
  url?: string;
  label: string;
  amount_xaf: number | string | null;
  status: "active" | "disabled" | "expired";
  created_at: string;
  paid_count: number | string;
  collected_amount_xaf: number | string;
};

export type StoredPayout = {
  id: string;
  net_amount_xaf: number | string;
  status: "pending" | "processing" | "paid" | "failed" | "cancelled";
  destination_masked: string | null;
  payment_count: number;
  created_at: string;
  scheduled_at: string | null;
  paid_at: string | null;
};

export type StoredPaymentEvent = {
  payment_id: string;
  event_type: string;
  from_status: string | null;
  to_status: string | null;
  occurred_at: string;
};

const DAY = 86_400_000;
const amount = (n: number | string | null | undefined) => Number(n ?? 0);

function maskPhone(phone: string | null) {
  if (!phone) return "Client";
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 2 ? `••••••${digits.slice(-2)}` : "Client";
}

export function buildDashboardSnapshot(
  payments: StoredPayment[],
  storedLinks: StoredPaymentLink[],
  storedPayouts: StoredPayout[],
  now = new Date(),
  storedEvents: StoredPaymentEvent[] = [],
): Dashboard {
  const nowMs = now.getTime();
  const nowIso = now.toISOString();
  const eventsByPayment = new Map<string, TxEvent[]>();
  for (const event of storedEvents) {
    const events = eventsByPayment.get(event.payment_id) ?? [];
    events.push({
      eventType: event.event_type,
      fromStatus: event.from_status,
      toStatus: event.to_status,
      at: event.occurred_at,
    });
    eventsByPayment.set(event.payment_id, events);
  }
  const txs: Tx[] = payments.map((payment) => ({
    id: payment.id,
    reference: payment.reference,
    at: payment.created_at,
    amount: amount(payment.amount_xaf),
    channel: payment.channel,
    status: payment.status,
    source: payment.source,
    label: payment.description || payment.reference,
    customer: maskPhone(payment.customer_phone),
    events: eventsByPayment.get(payment.id)?.sort((a, b) => a.at.localeCompare(b.at)),
  }));
  txs.sort((a, b) => b.at.localeCompare(a.at));

  const links: PayLink[] = storedLinks.map((link) => ({
    id: link.id,
    label: link.label,
    amount: link.amount_xaf == null ? null : amount(link.amount_xaf),
    url: link.url ?? `${(process.env.NEXT_PUBLIC_PAYMENT_BASE_URL ?? "https://pay.kusa.africa/l").replace(/\/$/, "")}/${link.public_id}`,
    status: link.status === "active" ? "active" : "disabled",
    paidCount: amount(link.paid_count),
    collected: amount(link.collected_amount_xaf),
    createdAt: link.created_at,
  }));

  const payouts: Payout[] = storedPayouts
    .filter((p) => p.status === "paid" || p.status === "pending" || p.status === "processing")
    .map((p) => ({
      id: p.id,
      at: p.paid_at ?? p.scheduled_at ?? p.created_at,
      amount: amount(p.net_amount_xaf),
      destination: p.destination_masked || "Compte de reversement",
      status: p.status === "paid" ? "paid" : "scheduled",
      count: p.payment_count,
    }));
  payouts.sort((a, b) => b.at.localeCompare(a.at));

  const success = txs.filter((tx) => tx.status === "success");
  const sum = (items: Tx[]) => items.reduce((total, tx) => total + tx.amount, 0);
  const byDay = (key: string) => (tx: Tx) => dayKey(new Date(tx.at)) === key;
  const todayKey = dayKey(now);
  const yesterdayKey = dayKey(new Date(nowMs - DAY));
  const today = success.filter(byDay(todayKey));
  const yesterday = success.filter(byDay(yesterdayKey));
  const week = success.filter((tx) => nowMs - new Date(tx.at).getTime() < 7 * DAY);
  const previousWeek = success.filter((tx) => {
    const age = nowMs - new Date(tx.at).getTime();
    return age >= 7 * DAY && age < 14 * DAY;
  });
  const settled = txs.filter((tx) => tx.status !== "pending");

  const series: Dashboard["series"] = [];
  for (let offset = 13; offset >= 0; offset--) {
    const key = dayKey(new Date(nowMs - offset * DAY));
    const point: Dashboard["series"][number] = {
      day: `${key}T12:00:00+01:00`,
      orange_money: 0,
      mtn_momo: 0,
      card: 0,
      paypal: 0,
      total: 0,
    };
    for (const tx of success.filter(byDay(key))) point[tx.channel] += tx.amount;
    point.total = point.orange_money + point.mtn_momo + point.card + point.paypal;
    series.push(point);
  }

  const split = CHANNELS.map((channel) => {
    const items = success.filter((tx) => tx.channel === channel.key);
    return { ...channel, amount: sum(items), count: items.length };
  });
  const nextPayout = payouts.filter((payout) => payout.status === "scheduled").at(-1) ?? null;

  return {
    now: nowIso,
    txs,
    kpi: {
      today: sum(today),
      todayCount: today.length,
      yesterday: sum(yesterday),
      yesterdaySoFar: sum(yesterday.filter((tx) => new Date(tx.at).getTime() <= nowMs - DAY)),
      week: sum(week),
      weekPrev: sum(previousWeek),
      month: sum(success),
      monthCount: success.length,
      successRate: settled.length ? success.length / settled.length : 0,
      avgTicket: success.length ? sum(success) / success.length : 0,
      pending: txs.filter((tx) => tx.status === "pending").length,
    },
    series,
    split,
    payouts,
    balance: payouts.filter((payout) => payout.status === "scheduled").reduce((total, payout) => total + payout.amount, 0),
    nextPayout,
    links,
  };
}

export function emptyDashboardSnapshot(now = new Date()): Dashboard {
  return buildDashboardSnapshot([], [], [], now);
}
