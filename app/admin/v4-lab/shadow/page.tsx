import {notFound} from "next/navigation";
import {requireAdminV1} from "@/lib/admin/admin-access-v1";
import {ShadowDashboardV412} from "@/components/admin/v412-shadow-dashboard";

export const metadata={
 title:"Scoring expérimental V4.12 — Eurésia",
 robots:{index:false,follow:false},
};

export default async function ShadowPageV412(){
 const actor=await requireAdminV1();
 if(actor.role!=="owner"&&actor.role!=="admin")notFound();
 return <ShadowDashboardV412/>;
}
