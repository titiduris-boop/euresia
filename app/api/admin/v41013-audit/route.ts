import {NextResponse} from "next/server";
import {loadAuthenticatedHandoffAuditV41013} from "@/lib/learning/v41013-handoff-loader";

/** Admin-only preview metadata read. Never call a gameplay mutation handler. */
export async function POST(request: Request) {
  try {
    if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
      return NextResponse.json({error:"Invalid request"},{status:400});
    }
    const raw = await request.text();
    if (raw.length > 2048) return NextResponse.json({error:"Invalid request"},{status:400});
    const body: unknown = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body) ||
        Object.keys(body).length !== 1 || !Object.hasOwn(body,"missionRunId")) {
      return NextResponse.json({error:"Invalid request"},{status:400});
    }
    const id = (body as {missionRunId:unknown}).missionRunId;
    if (typeof id !== "string" ||
        !/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id)) {
      return NextResponse.json({error:"Invalid request"},{status:400});
    }
    const audit = await loadAuthenticatedHandoffAuditV41013(id);
    return NextResponse.json({audit},{status:200,headers:{"Cache-Control":"private, no-store"}});
  } catch {
    // Absent run, foreign owner, denied role and disabled preview are indistinguishable.
    return NextResponse.json({error:"Preview unavailable"},{status:404,
      headers:{"Cache-Control":"private, no-store"}});
  }
}
