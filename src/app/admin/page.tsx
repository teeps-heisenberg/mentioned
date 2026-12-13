import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Costs } from "@/components/admin/costs";
import { SignIn } from "@/components/admin/sign-in";
import { SiteHeader } from "@/components/site-header";
import { isAdmin } from "@/server/admin";
import { COST_DAYS, getCosts } from "@/server/costs";
import { appServices } from "@/server/services";

export const metadata: Metadata = { title: "Costs", robots: { index: false } };

/** For the owner only. Nothing is read from the database before the cookie has been checked. */
export default async function AdminPage() {
  const cookie = (await headers()).get("cookie");
  const { call, dailyBudget, adminToken } = await appServices();
  if (!adminToken) notFound();
  if (!isAdmin(cookie, adminToken)) {
    return (
      <>
        <SiteHeader />
        <main className="page py-16">
          <h1 className="text-title font-extrabold">Costs</h1>
          <p className="mt-4 max-w-[34em]">This page is for the owner of Mentioned.</p>
          <SignIn />
        </main>
      </>
    );
  }
  return (
    <>
      <SiteHeader />
      <Costs costs={await getCosts(call)} days={COST_DAYS} limit={dailyBudget} />
    </>
  );
}
