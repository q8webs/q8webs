import { parseSettings } from "@/lib/assistant-settings";
import { aiConfigured, reply, type Message } from "@/lib/assistant-reply";
import { parseConversation } from "@/lib/assistant-conversation";
import { isAdmin } from "@/lib/dash-auth";
import { isSiteRequest, noStore, readJson } from "@/lib/site-request";
import { allowRequest, getSettings } from "@/lib/site-storage";

export async function POST(request: Request) {
  if (!isSiteRequest(request)) return new Response(null, { status: 403 });
  let input: { lang?: unknown; messages?: unknown; preview?: unknown; conversation?: unknown };
  let messages: Message[];
  try {
    const data = await readJson(request, 98304);
    if (!data || typeof data !== "object") throw new Error();
    input = data;
    if (input.lang !== "ar" && input.lang !== "en") throw new Error();
    if (!Array.isArray(input.messages) || !input.messages.length || input.messages.length > 9) throw new Error();
    messages = input.messages.map((message) => {
      if (!message || !["user", "assistant"].includes(message.role) || typeof message.text !== "string" || !message.text.trim() || message.text.length > 4000 || (message.role === "user" && message.text.length > 600)) throw new Error();
      return { role: message.role, text: message.text.trim() };
    });
    if (messages.at(-1)?.role !== "user") throw new Error();
  } catch {
    return Response.json({ error: "invalid" }, { status: 400, headers: noStore });
  }
  try {
    const preview = input.preview !== undefined;
    if (preview && !(await isAdmin())) return Response.json({ error: "session" }, { status: 401, headers: noStore });
    let settings;
    if (preview) {
      try { settings = parseSettings(input.preview); }
      catch { return Response.json({ error: "settings" }, { status: 400, headers: noStore }); }
    } else {
      settings = await getSettings();
    }
    const useAI = aiConfigured() && await allowRequest("assistant-ai", 120, 3600).catch(() => false);
    const answer = await reply(settings, input.lang as "ar" | "en", messages, useAI, parseConversation(input.conversation));
    return Response.json(preview ? answer : {
      text: answer.text, link: answer.link, conversation: answer.conversation,
    }, { headers: { ...noStore, "X-Q8-Assistant-Source": answer.source } });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 503, headers: noStore });
  }
}
