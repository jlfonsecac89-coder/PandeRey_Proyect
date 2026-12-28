import crypto from "node:crypto";

export const SESSION_COOKIE_NAME = "pdr_session";
export const OAUTH_STATE_COOKIE_NAME = "pdr_oauth_state";

export type SessionPayload = {
  sub: string;
  email: string;
  exp: number;
};

function getSecret(): string {
  const secret =
    process.env.AUTH_SECRET ||
    process.env.FIELD_ENCRYPTION_KEY ||
    process.env.CRON_SECRET;
  if (secret) return secret;
  if (
    process.env.NODE_ENV === "production" &&
    process.env.NEXT_PHASE !== "phase-production-build"
  ) {
    throw new Error("AUTH_SECRET environment variable is required in production.");
  }
  return "pdr-local-dev-secret-change-me";
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((input.length + 3) % 4);
  return Buffer.from(padded, "base64").toString("utf8");
}

export function signToken<T extends object>(payload: T): string {
  const body = base64UrlEncode(JSON.stringify(payload));
  const sig = base64UrlEncode(crypto.createHmac("sha256", getSecret()).update(body).digest());
  return `${body}.${sig}`;
}

export function verifyToken<T extends { exp?: number }>(token: string | undefined | null): T | null {
  if (!token || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;

  const expected = base64UrlEncode(crypto.createHmac("sha256", getSecret()).update(body).digest());
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(base64UrlDecode(body)) as T;
    if (parsed.exp) {
      const expMs = parsed.exp < 1e12 ? parsed.exp * 1000 : parsed.exp;
      if (Date.now() > expMs) return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function signSessionToken(userId: string, email: string, ttlSeconds = 60 * 60 * 24 * 14): string {
  const payload: SessionPayload = {
    sub: userId,
    email,
    exp: Date.now() + ttlSeconds * 1000,
  };
  return signToken(payload);
}

export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  return verifyToken<SessionPayload>(token);
}
