"use client";

import Link from "next/link";
import { selectApplication } from "@/app/actions";
import type { ApplicationSummary } from "@/lib/dashboard";

export function ApplicationSwitcher({ applications, activeId }: { applications: ApplicationSummary[]; activeId: string | null }) {
  const selectable = applications.filter((application) => application.status === "active");
  if (selectable.length === 0) {
    return (
      <Link href="/tableau-de-bord/applications" className="block rounded-[12px] border border-dashed border-line-2 px-3 py-3 font-jura font-bold text-[13px] text-forest hover:bg-surface-2">
        {applications.length ? "Gérer les applications" : "+ Créer une application"}
      </Link>
    );
  }

  return (
    <form action={selectApplication} className="flex flex-col gap-1.5">
      <label htmlFor="active-application" className="font-jura font-bold text-[11.5px] uppercase tracking-wide text-slate">Application active</label>
      <select
        id="active-application"
        name="applicationId"
        defaultValue={activeId ?? applications[0].id}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        className="w-full h-[42px] px-3 rounded-[10px] bg-surface border border-line-2 font-jura font-bold text-[13.5px] text-forest focus:outline-none focus:border-gold"
      >
        {selectable.map((application) => (
          <option key={application.id} value={application.id}>{application.name}</option>
        ))}
      </select>
      <Link href="/tableau-de-bord/applications" className="self-start font-jura font-bold text-[12px] text-forest underline underline-offset-4 decoration-gold">
        Gérer les applications
      </Link>
    </form>
  );
}
