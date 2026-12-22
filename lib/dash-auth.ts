import "server-only";
import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const cookie = "q8_dash_session";
const duration = 8 * 60 * 60;
const hashPattern = /^scrypt:([a-f0-9]{32}):([a-f0-9]{128})$/;

export function dashConfigured() {
  return hashPattern.test(process.env.Q8_DASH_PASSWORD_HASH || "") &&
    /^[a-f0-9]{64}$/.test(process.env.Q8_DASH_SESSION_SECRET || "");
}

export async function verifyPassword(password: unknown) {
  const hash = hashPattern.exec(process.env.Q8_DASH_PASSWORD_HASH || "");
  if (!hash || !dashConfigured() || typeof password !== "string" || password.length > 256) return false;
  const actual = await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, Buffer.from(hash[1], "hex"), 64, { N: 131072, maxmem: 256 * 1024 * 1024 }, (error, key) =>
      error ? reject(error) : resolve(key));
  });
  return timingSafeEqual(actual, Buffer.from(hash[2], "hex"));
}

function sign(value: string) {
  return createHmac("sha256", process.env.Q8_DASH_SESSION_SECRET!)
    .update(process.env.Q8_DASH_PASSWORD_HASH!)
    .update(":")
    .update(value)
    .digest();
}

export async function isAdmin() {
  if (!dashConfigured()) return false;
  const token = (await cookies()).get(cookie)?.value;
  const parts = /^(\d{10,13})\.([a-f0-9]{32})\.([a-f0-9]{64})$/.exec(token || "");
  if (!parts || Number(parts[1]) <= Date.now()) return false;
  return timingSafeEqual(sign(`${parts[1]}.${parts[2]}`), Buffer.from(parts[3], "hex"));
}

export async function setSession(request: Request, authenticated: boolean) {
  const value = `${Date.now() + duration * 1000}.${randomBytes(16).toString("hex")}`;
  (await cookies()).set(cookie, authenticated ? `${value}.${sign(value).toString("hex")}` : "", {
    httpOnly: true,
    sameSite: "strict",
    secure: (process.env.Q8_SITE_ORIGIN ?? request.url).startsWith("https:") || Boolean(process.env.VERCEL),
    path: "/",
    maxAge: authenticated ? duration : 0,
  });
}
