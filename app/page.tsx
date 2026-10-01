import { redirect } from "next/navigation";
/** The former starter landing now enters the single auth/product flow. */
export default function Page() { return redirect("/auth/continue"); }
