import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "@/app/actions";
import { ApplicationPicker } from "@/components/dashboard/ApplicationPicker";
import { MotifCluster } from "@/components/kusa/Motif";
import { ThemeToggle } from "@/components/kusa/theme";
import { dashboardDestination } from "@/lib/application-session";
import { isBackendConfigured } from "@/lib/backend/django";
import { getAccount } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Vos applications", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ApplicationsGate({ searchParams }: { searchParams: Promise<{ suite?: string }> }) {
  // The demo session has no applications: it goes straight to the dashboard.
  if (!isBackendConfigured()) redirect("/tableau-de-bord");

  const { user, merchant, applications } = await getAccount();
  const suite = dashboardDestination((await searchParams).suite);
  const firstName = user.full_name.split(" ")[0] || user.full_name;

  return (
    <div className="min-h-[100svh] bg-cream lg:grid lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
      {/* Brand panel, desktop only: the logo, one line, and the motif as the artwork */}
      <aside className="hidden lg:block dev-band overflow-clip">
        <div className="sticky top-0 h-[100svh] flex flex-col gap-[12vh] p-10 xl:p-14">
          <MotifCluster tone="light" steps={12} corner="br" seed={7} className="absolute bottom-0 right-0 w-[78%] max-w-[460px]" />
          <Link href="/" className="relative flex items-center gap-2.5 self-start" aria-label="KUSA, accueil">
            <Image src="/images/kusa-logo-icon.png" alt="" width={41} height={38} priority />
            <span className="font-jura font-bold text-[24px] leading-none tracking-[-0.04em] text-[#F3F4F1]">kusa</span>
          </Link>
          <p className="relative max-w-[340px] font-junge text-[44px] xl:text-[52px] leading-[1.02] tracking-[-0.025em] text-[#F3F4F1]">
            Une application à la fois.
          </p>
        </div>
      </aside>

      <div className="flex flex-col min-h-[100svh]">
        <header className="flex items-center justify-between gap-3 px-5 sm:px-10 lg:px-14 h-[72px]">
          <Link href="/" className="flex lg:invisible items-center gap-2.5" aria-label="KUSA, accueil">
            <Image src="/images/kusa-logo-icon.png" alt="" width={36} height={33} />
            <span className="font-jura font-bold text-[22px] leading-none tracking-[-0.04em] text-forest">kusa</span>
          </Link>
          <div className="flex items-center gap-1">
            <span className="hidden sm:block mr-2 font-jura font-bold text-[13.5px] text-slate truncate max-w-[220px]">{merchant.name}</span>
            <ThemeToggle bare />
            <form action={signOut}>
              <button type="submit" className="h-[40px] px-4 rounded-full font-jura font-bold text-[14px] text-forest hover:bg-surface transition-colors">
                Se déconnecter
              </button>
            </form>
          </div>
        </header>
        <div className="flex-1 flex items-start lg:items-center justify-center px-5 sm:px-10 lg:px-14 pt-6 pb-16 lg:py-12">
          <ApplicationPicker applications={applications} suite={suite} firstName={firstName} />
        </div>
      </div>
    </div>
  );
}
