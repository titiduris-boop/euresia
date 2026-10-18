import {Suspense} from "react";
import {notFound} from "next/navigation";
import {requireAdminV1} from "@/lib/admin/admin-access-v1";
import {ShadowDashboardV412} from "@/components/admin/v412-shadow-dashboard";

export const metadata={
 title:"Scoring expérimental V4.12 — Eurésia",
 robots:{index:false,follow:false},
};

async function ProtectedShadowV412(){
 const actor=await requireAdminV1();
 if(actor.role!=="owner"&&actor.role!=="admin")notFound();
 return <ShadowDashboardV412/>;
}

export default function ShadowPageV412(){
 return <Suspense fallback={<main className="dark min-h-screen bg-[#0b1020] p-8 text-sm text-slate-300" role="status">Chargement sécurisé du laboratoire de score...</main>}>
  <ProtectedShadowV412/>
 </Suspense>;
}
