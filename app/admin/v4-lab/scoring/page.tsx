import {Suspense} from "react";
import {requireAdminV1} from "@/lib/admin/admin-access-v1";
import {buildScoringLabV492} from "@/lib/admin/scoring-comparison-v4-9-2";
import {ScoringLabV492} from "@/components/admin/scoring-lab-v4-9-2";

export const metadata = {
  title: "Comparateur de scores V4.9.2 \u2014 Eur\u00e9sia",
  robots: {index: false, follow: false},
};

async function ScoringLabContent() {
  // Authentication and the server-side owner/admin guard must happen BEFORE
  // any lab data is built. No service-role reads or scoring writes anywhere.
  await requireAdminV1();
  const lab = buildScoringLabV492();
  return <ScoringLabV492 data={lab}/>;
}

export default function ScoringLabPage() {
  return <Suspense fallback={<main className="dark min-h-screen bg-[#090e1d] p-8 text-slate-100" role="status">Chargement du laboratoire de scoring...</main>}>
    <ScoringLabContent/>
  </Suspense>;
}
