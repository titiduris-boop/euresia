/** A preview sharing the live project may render the UI, but must not create or
 * convert anonymous accounts there. Acceptance runs against isolated Auth. */
export function anonymousPreviewReadOnlyV1(environment = process.env) {
  return environment.VERCEL_ENV === "preview" && environment.NEXT_PUBLIC_SUPABASE_URL === "https://ishxjyxupdjooiundlfq.supabase.co";
}
