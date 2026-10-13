import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SecureProfileFormV1 } from "@/components/secure-profile-form-v1";
import { anonymousPreviewReadOnlyV1 } from "@/lib/auth/anonymous-config-v1";
async function Content() {
  const { data: { user }, error } = await (await createClient()).auth.getUser();
  if (error || !user) redirect("/auth/login");
  return <SecureProfileFormV1 userId={user.id} pendingEmail={user.new_email} secured={!user.is_anonymous && Boolean(user.email_confirmed_at)} readOnly={anonymousPreviewReadOnlyV1()} />;
}
export default function Page() { return <Suspense fallback={<p role="status">Chargement…</p>}><Content /></Suspense>; }
