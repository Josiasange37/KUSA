import type { ApplicationSummary } from "@/lib/backend/types";

/* Shared by the application picker, the dashboard switcher and the application page. */

export type Platform = ApplicationSummary["platform"];

export const PLATFORMS: { value: Platform; label: string; hint: string }[] = [
  { value: "website", label: "Site web", hint: "Boutique en ligne, réservation…" },
  { value: "mobile", label: "Application mobile", hint: "Android ou iOS" },
  { value: "pos", label: "Caisse / boutique", hint: "QR code au comptoir" },
  { value: "other", label: "Autre", hint: "Liens, WhatsApp, facturation…" },
];

export const platformLabel = (p: Platform) => PLATFORMS.find((x) => x.value === p)?.label ?? "Autre";

const PATHS: Record<Platform, React.ReactNode> = {
  website: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <path d="M3 9h18M7 6.5h.01M10 6.5h.01" />
    </>
  ),
  mobile: (
    <>
      <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
      <path d="M11 18.5h2" />
    </>
  ),
  pos: (
    <>
      <path d="M4 10h16l-1.2-5H5.2L4 10Z" />
      <path d="M5 10v9.5h14V10M9.5 19.5V14h5v5.5" />
    </>
  ),
  other: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
      <path d="M16.75 14v5.5M14 16.75h5.5" />
    </>
  ),
};

export function PlatformIcon({ platform, size = 20 }: { platform: Platform; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[platform] ?? PATHS.other}
    </svg>
  );
}

export const createdOn = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "Africa/Douala" }).format(new Date(iso));
