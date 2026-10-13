import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SecureProfileFormV1 } from "@/components/secure-profile-form-v1";
import { PremiumAuthShellV1 } from "@/components/auth/premium-auth-shell-v1";
import { anonymousPreviewReadOnlyV1 } from "@/lib/auth/anonymous-config-v1";

async function Content() {
  const { data: { user }, error } = await (await createClient()).auth.getUser();
  if (error || !user) redirect("/auth/login");

  return (
    <PremiumAuthShellV1 variant="secure">
      <SecureProfileFormV1
        userId={user.id}
        pendingEmail={user.new_email}
        secured={!user.is_anonymous && Boolean(user.email_confirmed_at)}
        readOnly={anonymousPreviewReadOnlyV1()}
      />
    </PremiumAuthShellV1>
  );
}

export default function Page() {
  return <Suspense fallback={<p role="status" className="p-6 text-sm">Chargement…</p>}><Content /></Suspense>;
}
