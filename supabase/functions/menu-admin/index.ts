import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type RequestBody = {
  action?: unknown;
  code?: unknown;
  categories?: unknown;
};

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const accessCode = Deno.env.get("ADMIN_ACCESS_CODE");
const sessionSecret = Deno.env.get("MENU_ADMIN_SESSION_SECRET");
const allowedOrigins = new Set(
  (Deno.env.get("ALLOWED_ORIGINS") || "https://m6-fxd.github.io,http://localhost:5173,http://127.0.0.1:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
);
const encoder = new TextEncoder();
const sessionDurationSeconds = 60 * 60;
const maxRequestBytes = 1_000_000;

const service = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function respond(body: unknown, status: number, origin: string | null) {
  const headers = new Headers({
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "Vary": "Origin",
  });
  if (origin && allowedOrigins.has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Headers", "authorization, apikey, content-type, x-client-info");
    headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  }
  return new Response(JSON.stringify(body), { status, headers });
}

function fail(message: string, status: number, origin: string | null) {
  return respond({ error: message }, status, origin);
}

function encodeBase64Url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function decodeBase64Url(value: string) {
  const base64 = value.replaceAll("-", "+").replaceAll("_", "/");
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function hmac(value: string) {
  if (!sessionSecret || sessionSecret.length < 32) {
    throw new Error("MENU_ADMIN_SESSION_SECRET must contain at least 32 characters.");
  }
  const key = await crypto.subtle.importKey("raw", encoder.encode(sessionSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(value)));
}

async function createSessionToken() {
  const nonce = crypto.getRandomValues(new Uint8Array(24));
  const payload = encodeBase64Url(encoder.encode(JSON.stringify({
    expiresAt: Math.floor(Date.now() / 1000) + sessionDurationSeconds,
    nonce: encodeBase64Url(nonce),
  })));
  return `${payload}.${encodeBase64Url(await hmac(payload))}`;
}

async function hasValidSession(request: Request) {
  const token = request.headers.get("Authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token || token.length > 2048) return false;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) return false;

  try {
    const key = await crypto.subtle.importKey("raw", encoder.encode(sessionSecret || ""), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    const validSignature = await crypto.subtle.verify("HMAC", key, decodeBase64Url(signature), encoder.encode(payload));
    if (!validSignature) return false;
    const claims = JSON.parse(new TextDecoder().decode(decodeBase64Url(payload))) as { expiresAt?: unknown; nonce?: unknown };
    return typeof claims.expiresAt === "number"
      && claims.expiresAt > Math.floor(Date.now() / 1000)
      && typeof claims.nonce === "string";
  } catch {
    return false;
  }
}

function equalCode(candidate: string, expected: string) {
  const candidateBytes = encoder.encode(candidate);
  const expectedBytes = encoder.encode(expected);
  let difference = candidateBytes.length ^ expectedBytes.length;
  const length = Math.max(candidateBytes.length, expectedBytes.length);
  for (let index = 0; index < length; index += 1) {
    difference |= (candidateBytes[index] || 0) ^ (expectedBytes[index] || 0);
  }
  return difference === 0;
}

async function rateLimitFingerprint(request: Request) {
  const forwardedIp = request.headers.get("cf-connecting-ip")
    || request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim()
    || "unknown";
  return [...await hmac(`login:${forwardedIp}`)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function isValidMenu(value: unknown): value is Array<Record<string, unknown> & { items: Array<Record<string, unknown>> }> {
  if (!Array.isArray(value) || value.length === 0 || value.length > 30) return false;
  let totalItems = 0;
  for (const category of value) {
    if (!category || typeof category !== "object" || !Array.isArray(category.items)) return false;
    totalItems += category.items.length;
    if (totalItems > 500) return false;
    for (const item of category.items) {
      if (!item || typeof item !== "object"
        || typeof item.name !== "string" || !item.name.trim()
        || typeof item.ar !== "string" || !item.ar.trim()
        || typeof item.description !== "string" || !item.description.trim()
        || typeof item.arDescription !== "string" || !item.arDescription.trim()
        || typeof item.price !== "number" || !Number.isFinite(item.price) || item.price <= 0) {
        return false;
      }
    }
  }
  return true;
}

Deno.serve(async (request) => {
  const origin = request.headers.get("Origin");
  if (!origin || !allowedOrigins.has(origin)) {
    return fail("This website is not allowed to manage the menu.", 403, null);
  }
  if (request.method === "OPTIONS") return respond({}, 200, origin);
  if (request.method !== "POST") return fail("Use a POST request.", 405, origin);

  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (contentLength > maxRequestBytes) return fail("The request is too large.", 413, origin);

  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).length > maxRequestBytes) return fail("The request is too large.", 413, origin);
    let body: RequestBody;
    try {
      body = JSON.parse(rawBody) as RequestBody;
    } catch {
      return fail("Send a valid JSON request.", 400, origin);
    }
    if (!body || typeof body !== "object" || !["login", "load", "publish"].includes(String(body.action))) {
      return fail("Choose a valid menu-admin action.", 400, origin);
    }

    if (body.action === "login") {
      if (!accessCode || accessCode.length < 8) {
        return fail("Menu-admin access is not configured.", 503, origin);
      }
      if (typeof body.code !== "string" || body.code.length > 256) return fail("Enter a valid access code.", 400, origin);
      const fingerprint = await rateLimitFingerprint(request);
      const { data: allowed, error: rateLimitError } = await service.rpc("consume_menu_admin_login_attempt", { p_fingerprint: fingerprint });
      if (rateLimitError) throw rateLimitError;
      if (!allowed) return fail("Too many attempts. Try again in 15 minutes.", 429, origin);
      if (!equalCode(body.code, accessCode)) return fail("The access code is incorrect.", 401, origin);
      const { error: clearError } = await service.from("menu_admin_login_attempts").delete().eq("fingerprint", fingerprint);
      if (clearError) throw clearError;
      return respond({ token: await createSessionToken() }, 200, origin);
    }

    if (!(await hasValidSession(request))) return fail("Your admin session has expired. Enter the access code again.", 401, origin);

    if (body.action === "load") {
      const { data, error } = await service.from("cafe_menu").select("categories").eq("id", true).maybeSingle();
      if (error) throw error;
      return respond({ categories: data?.categories ?? null }, 200, origin);
    }

    if (!isValidMenu(body.categories)) return fail("The menu data is incomplete or invalid.", 400, origin);
    const { error } = await service.from("cafe_menu").upsert(
      { id: true, categories: body.categories, updated_at: new Date().toISOString() },
      { onConflict: "id" },
    );
    if (error) throw error;
    return respond({ success: true }, 200, origin);
  } catch (error) {
    console.error("Menu admin request failed:", error);
    return fail("The request could not be completed. Check the function logs and try again.", 500, origin);
  }
});
