import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { UpdatePasswordForm } from "@/components/update-password-form";
async function Content() {
  const { data: { user }, error } = await (await createClient()).auth.getUser();
  if (error || !user) redirect("/auth/login");
  return <UpdatePasswordForm />;
}
export default function Page() { return <Suspense fallback={<p role="status">Chargement…</p>}><Content /></Suspense>; }
