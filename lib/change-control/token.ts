import { createHmac, timingSafeEqual } from "node:crypto";
import { ChangeError } from "./contracts";

const TTL = 300_000;
function sign(actor: string, binding: unknown, expiry: number) {
  const key = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!key) throw new ChangeError("unavailable", 503);
  return createHmac("sha256", key).update(JSON.stringify(["admin-changes:v1", actor, binding, expiry])).digest("base64url");
}

export function issue(actor: string, binding: unknown, now: number) {
  const expiry = now + TTL;
  return String(expiry) + "." + sign(actor, binding, expiry);
}

export function verify(actor: string, binding: unknown, token: string, now: number) {
  const match = /^(\d{13})\.([\w-]{43})$/.exec(token);
  if (!match) throw new ChangeError("stale");
  const expiry = Number(match[1]);
  if (expiry <= now || expiry > now + TTL ||
      !timingSafeEqual(Buffer.from(match[2]), Buffer.from(sign(actor, binding, expiry)))) throw new ChangeError("stale");
}
