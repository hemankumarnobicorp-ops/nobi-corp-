import { NextResponse } from "next/server";
import { contactEmail } from "@/content/offices";

export const runtime = "nodejs";

// Simple per-instance rate limit: 5 requests per 10 minutes per IP.
const hits = new Map<string, number[]>();
const WINDOW = 10 * 60 * 1000;
const LIMIT = 5;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const clip = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW);
  if (list.length >= LIMIT) {
    return NextResponse.json({ error: "Too many requests. Please try again in a few minutes." }, { status: 429 });
  }
  list.push(now);
  hits.set(ip, list);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  // Honeypot: bots fill hidden fields. Pretend success.
  if (clip(body.website, 200)) return NextResponse.json({ ok: true });

  const name = clip(body.name, 120);
  const email = clip(body.email, 200);
  const message = clip(body.message, 5000);
  const company = clip(body.company, 160);
  const phone = clip(body.phone, 60);
  const location = clip(body.location, 40);
  const services = Array.isArray(body.services) ? body.services.map((s) => clip(s, 120)).filter(Boolean).slice(0, 5) : [];

  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Please add your name, a valid email and a message." }, { status: 400 });
  }

  const key = process.env.RESEND_API_KEY;
  const from = process.env.CONTACT_FROM;
  const to = process.env.CONTACT_TO || contactEmail;

  if (!key || !from) {
    if (process.env.NODE_ENV !== "production") {
      console.info("[contact] RESEND_API_KEY/CONTACT_FROM not set; simulated send:", { name, email, company, services });
      return NextResponse.json({ ok: true, simulated: true });
    }
    return NextResponse.json({ error: "The form isn't configured yet." }, { status: 503 });
  }

  const rows: [string, string][] = [
    ["Name", name],
    ["Company", company || "-"],
    ["Email", email],
    ["Phone", phone || "-"],
    ["Location", location || "-"],
    ["Services", services.join(", ") || "-"],
  ];
  const html = `<h2>New service request</h2><table>${rows
    .map(([k, v]) => `<tr><td><b>${k}</b></td><td>${esc(v)}</td></tr>`)
    .join("")}</table><p>${esc(message).replace(/\n/g, "<br>")}</p>`;
  const text = rows.map(([k, v]) => `${k}: ${v}`).join("\n") + `\n\n${message}`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: email,
      subject: `Service request from ${name}${company ? ` (${company})` : ""}`,
      html,
      text,
    }),
  });

  if (!res.ok) {
    console.error("[contact] Resend error", res.status, await res.text().catch(() => ""));
    return NextResponse.json({ error: "We couldn't send your message." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
