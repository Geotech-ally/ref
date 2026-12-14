import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const ALLOWED_ORIGINS = (Deno.env.get("ALLOWED_ORIGINS") ?? "https://geoffreyakoo.com").split(",").map((s) => s.trim());

function corsHeaders(origin: string | null) {
  const allowed = origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
}

async function checkRateLimit(ip: string): Promise<boolean> {
  const redisUrl = Deno.env.get("UPSTASH_REDIS_REST_URL");
  const redisToken = Deno.env.get("UPSTASH_REDIS_REST_TOKEN");
  if (!redisUrl || !redisToken) return true;

  const key = `contact_rl:${ip}`;
  const res = await fetch(`${redisUrl}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${redisToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      ["INCR", key],
      ["EXPIRE", key, "3600", "NX"],
    ]),
  });

  if (!res.ok) return false;
  const data = (await res.json()) as Array<{ result?: number }>;
  const count = data?.[0]?.result ?? 0;
  return count <= 5;
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  const headers = corsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers });
  }
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: { ...headers, "Content-Type": "application/json" } });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const client = createClient(supabaseUrl, serviceRoleKey);

  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const allowed = await checkRateLimit(ip);
    if (!allowed) {
      await client.from("audit_logs").insert({
        action: "contact_rate_limited",
        entity: "contact_messages",
        metadata: { ip },
      });
      return new Response(JSON.stringify({ error: "Too many requests. Please try again later." }), {
        status: 429,
        headers: { ...headers, "Content-Type": "application/json" },
      });
    }

    const body = (await req.json()) as { name?: string; email?: string; subject?: string; message?: string; website?: string };
    if (body.website) {
      await client.from("audit_logs").insert({
        action: "contact_honeypot_blocked",
        entity: "contact_messages",
        metadata: { ip },
      });
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
    }

    const name = (body.name ?? "").trim();
    const email = (body.email ?? "").trim();
    const subject = (body.subject ?? "").trim();
    const message = (body.message ?? "").trim();

    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || subject.length < 2 || message.length < 10) {
      return new Response(JSON.stringify({ error: "Invalid form fields." }), {
        status: 400,
        headers: { ...headers, "Content-Type": "application/json" },
      });
    }

    const { error } = await client.from("contact_messages").insert({
      name,
      email,
      subject,
      message,
      status: "new",
    });
    if (error) throw error;

    return new Response(JSON.stringify({ ok: true }), {
      status: 201,
      headers: { ...headers, "Content-Type": "application/json" },
    });
  } catch {
    return new Response(JSON.stringify({ error: "Unable to process message." }), {
      status: 500,
      headers: { ...headers, "Content-Type": "application/json" },
    });
  }
});
