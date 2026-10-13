import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AuthSwitchFormV1 } from "@/components/auth-switch-form-v1";
import { safeInternalDestination } from "@/lib/auth/routing-v1";
type Params = Promise<Record<string, string | string[] | undefined>>;
async function Content({ searchParams }: { searchParams: Params }) {
  const { data: { user }, error } = await (await createClient()).auth.getUser();
  if (error || !user?.is_anonymous) redirect("/auth/login");
  const params = await searchParams;
  const fields: Record<string, string> = { expectedUserId: user.id };
  for (const name of ["code", "token_hash", "type", "flow", "recovery", "next"]) {
    const value = params[name];
    if (typeof value === "string" && value.length <= 4096) fields[name] = value;
  }
  fields.next = safeInternalDestination(fields.next);
  return <AuthSwitchFormV1 fields={fields} />;
}
export default function Page(props: { searchParams: Params }) { return <Suspense fallback={<p role="status">Chargement…</p>}><Content {...props} /></Suspense>; }
