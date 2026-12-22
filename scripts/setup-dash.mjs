import { randomBytes, scryptSync } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const file = ".env.local";
let existing = "";
try { existing = readFileSync(file, "utf8"); }
catch (error) { if (error.code !== "ENOENT") throw error; }

if (/^\s*(?:export\s+)?Q8_DASH_(?:PASSWORD_HASH|SESSION_SECRET)\s*=/m.test(existing)) {
  console.error("Dashboard credentials already exist in .env.local. Remove those two entries before intentionally rotating them.");
  process.exit(1);
}

const password = randomBytes(18).toString("base64url");
const salt = randomBytes(16);
const hash = scryptSync(password, salt, 64, { N: 131072, maxmem: 256 * 1024 * 1024 });
const secret = randomBytes(32);
writeFileSync(file, [
  existing,
  `Q8_DASH_PASSWORD_HASH=scrypt:${salt.toString("hex")}:${hash.toString("hex")}`,
  `Q8_DASH_SESSION_SECRET=${secret.toString("hex")}`,
  "",
].join("\n"), { mode: 0o600 });
console.log(`Dashboard password (save it now): ${password}`);
