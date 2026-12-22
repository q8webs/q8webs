import { dashConfigured, isAdmin, setSession, verifyPassword } from "@/lib/dash-auth";
import { parseSettings } from "@/lib/assistant-settings";
import { allowRequest, publishSettings } from "@/lib/site-storage";
import { isSiteRequest, noStore, readJson } from "@/lib/site-request";

const respond = (status: number, error?: string) =>
  Response.json(error ? { error } : { ok: true }, { status, headers: noStore });

export async function POST(request: Request) {
  if (!isSiteRequest(request)) return respond(403, "forbidden");
  if (!dashConfigured()) return respond(503, "setup");
  let input: { action?: unknown; password?: unknown; settings?: unknown };
  try {
    const data = await readJson(request, 65536);
    if (!data || typeof data !== "object") return respond(400, "invalid");
    input = data;
  } catch {
    return respond(400, "invalid");
  }

  try {
    if (input.action === "login") {
      if (!(await allowRequest("login", 6, 900))) return respond(429, "limited");
      if (!(await verifyPassword(input.password))) return respond(401, "password");
      await setSession(request, true);
      return respond(200);
    }
    if (!(await isAdmin())) return respond(401, "session");
    if (input.action === "logout") {
      await setSession(request, false);
      return respond(200);
    }
    if (input.action !== "publish") return respond(400, "invalid");
    let settings;
    try { settings = parseSettings(input.settings); }
    catch { return respond(400, "invalid"); }
    await publishSettings(settings);
    return respond(200);
  } catch {
    return respond(503, "storage");
  }
}
