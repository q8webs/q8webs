import "server-only";

export const noStore = { "Cache-Control": "no-store" };

export function isSiteRequest(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  const url = new URL(request.url);
  const expected = process.env.Q8_SITE_ORIGIN || (host ? `${url.protocol}//${host}` : url.origin);
  return origin === expected && request.headers.get("content-type")?.split(";")[0] === "application/json";
}

export async function readJson(request: Request, maximum: number): Promise<unknown> {
  if (!request.body) throw new Error("Missing body");
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maximum) {
        await reader.cancel();
        throw new Error("Request too large");
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } finally {
    reader.releaseLock();
  }
}
