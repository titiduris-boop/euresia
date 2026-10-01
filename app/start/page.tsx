import { redirect } from "next/navigation";
/** Continue centrally and consume the saved destination once prerequisites are complete. */
export default function StartPage() { return redirect("/auth/continue"); }
