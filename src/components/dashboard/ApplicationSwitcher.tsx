import Link from "next/link";
import type { ApplicationSummary } from "@/lib/dashboard";
import { PlatformIcon, platformLabel } from "@/components/dashboard/platform";

/** The application this dashboard manages, with the way back to the picker. */
export function ApplicationSwitcher({ application, business }: { application: ApplicationSummary | null; business: string }) {
  if (!application) return null;
  return (
    <div className="flex items-center gap-2.5 rounded-[14px] bg-mint pl-2.5 pr-2 py-2.5">
      <span className="flex-none w-9 h-9 rounded-[10px] bg-forest text-cream flex items-center justify-center">
        <PlatformIcon platform={application.platform} size={18} />
      </span>
      <Link href="/tableau-de-bord/applications" className="min-w-0 flex-1 flex flex-col">
        <span className="font-roboto font-bold text-[14px] leading-tight text-forest truncate">{application.name}</span>
        <span className="font-jura font-semibold text-[12px] text-ink-2 truncate" title={platformLabel(application.platform)}>{business}</span>
      </Link>
      <Link
        href="/mes-applications"
        aria-label={`Changer d'application (actuelle : ${application.name})`}
        title="Changer d'application"
        className="flex-none w-9 h-9 rounded-full bg-surface flex items-center justify-center text-forest transition-colors hover:bg-forest hover:text-cream"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />
        </svg>
      </Link>
    </div>
  );
}
