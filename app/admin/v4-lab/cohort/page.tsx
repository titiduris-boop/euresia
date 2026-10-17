import {Suspense} from "react";
import {notFound} from "next/navigation";
import {requireAdminV1} from "@/lib/admin/admin-access-v1";
import {CohortDashboardV414} from "@/components/admin/v414-cohort-dashboard";

export const metadata={
 title:"Cohorte de scoring V4.14 — Eurésia",
 robots:{index:false,follow:false},
};

async function ProtectedCohort(){
 const actor=await requireAdminV1();
 if(actor.role!=="owner"&&actor.role!=="admin")notFound();
 return <CohortDashboardV414/>;
}

export default function CohortPage(){
 return <Suspense fallback={<div className="min-h-screen bg-[#0b1020] p-8 text-sm text-slate-300">Chargement sécurisé du laboratoire…</div>}>
  <ProtectedCohort/>
 </Suspense>;
}
