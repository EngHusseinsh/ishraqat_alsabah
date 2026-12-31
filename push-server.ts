// سيرفر الإشعارات (Supabase Edge Function): يحفظ الاشتراك ويرسل التنبيه في وقته.
import * as adhan from "npm:adhan@4.4.6";
import "./core.js";
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";
(globalThis as any).adhan = adhan;
const C = (globalThis as any).IshraqCore;
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });

async function config(key: string): Promise<string | null> {
  const { data, error } = await db.from("app_config").select("value").eq("key", key).maybeSingle();
  if (error) throw error;
  return data?.value ?? null;
}
let vapid: { publicKey: string; privateKey: string } | null = null;
async function keys() {
  if (vapid) return vapid;
  let v = await config("vapid");
  if (!v) {
    await db.from("app_config").upsert({ key: "vapid", value: JSON.stringify(webpush.generateVAPIDKeys()) }, { onConflict: "key", ignoreDuplicates: true });
    v = await config("vapid");
  }
  vapid = JSON.parse(v!);
  webpush.setVapidDetails("https://ishraqat-alsabah.onrender.com", vapid!.publicKey, vapid!.privateKey);
  return vapid!;
}

// لا نرسل إلا إلى خدمات الإشعارات المعروفة.
function validEndpoint(e: unknown): e is string {
  try {
    const u = new URL(String(e));
    return u.protocol === "https:" && !u.port && String(e).length < 1000 &&
      (["fcm.googleapis.com", "web.push.apple.com", "updates.push.services.mozilla.com"].includes(u.hostname) ||
        /\.(push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/.test(u.hostname));
  } catch { return false; }
}
const hm = (v: unknown, d: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(v)) ? String(v) : d;
function clean(s: any) {
  const o: any = {
    tz: "Asia/Baghdad", city: String(s?.city ?? "").replace(/[<>\n]/g, "").slice(0, 40),
    method: Object.hasOwn(C.METHODS, s?.method) ? s.method : "mwl", hanafi: !!s?.hanafi, adj: {},
    prayerAlerts: !!s?.prayerAlerts, dhikrAlerts: !!s?.dhikrAlerts, dailyDuaAlert: !!s?.dailyDuaAlert,
    morningTime: hm(s?.morningTime, "07:00"), eveningTime: hm(s?.eveningTime, "17:00"), sleepTime: hm(s?.sleepTime, "22:00"),
  };
  try { new Intl.DateTimeFormat("en", { timeZone: s.tz }); if (typeof s.tz === "string" && s.tz.length < 50) o.tz = s.tz; } catch { /* default */ }
  if (Number.isFinite(s?.lat) && Number.isFinite(s?.lng) && Math.abs(s.lat) <= 65 && Math.abs(s.lng) <= 180) {
    o.lat = Math.round(s.lat * 100) / 100; o.lng = Math.round(s.lng * 100) / 100;
  } else if (s?.manual) {
    o.manual = {}; for (const k of C.ALERTED) { const v = hm(s.manual[k], ""); if (v) o.manual[k] = v; }
  }
  for (const k of C.PRAYERS) { const n = Math.round(Number(s?.adj?.[k])); if (n) o.adj[k] = Math.max(-60, Math.min(60, n)); }
  return o;
}
const DAY = 864e5;
const nextAt = (s: any, from: Date) => C.events(s, from, new Date(+from + 2 * DAY))[0]?.t?.toISOString() ?? null;

async function send(row: any, payload: unknown): Promise<string> {
  try {
    await keys();
    await webpush.sendNotification({ endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } }, JSON.stringify(payload), { TTL: 1200, urgency: "high" });
    return "sent";
  } catch (e: any) {
    if (e?.statusCode === 404 || e?.statusCode === 410) { await db.from("push_subs").delete().eq("endpoint", row.endpoint); return "gone"; }
    console.error("push failed", e?.statusCode, String(e?.message).slice(0, 200));
    return "failed";
  }
}

async function tick() {
  const now = new Date(), count: Record<string, number> = {};
  const { data, error } = await db.from("push_subs").select("*").lte("next_at", now.toISOString()).order("next_at").limit(500);
  if (error) throw error;
  for (let i = 0; i < data.length; i += 25) {
    await Promise.all(data.slice(i, i + 25).map(async (row: any) => {
      // الحجز أولاً حتى لا يصل التنبيه مرتين.
      const { data: claimed } = await db.from("push_subs").update({ next_at: nextAt(row.settings, now) }).eq("endpoint", row.endpoint).eq("next_at", row.next_at).select("endpoint");
      if (!claimed?.length) return;
      const from = new Date(Math.max(+new Date(row.next_at) - 1, +now - 15 * 60000));
      for (const e of C.events(row.settings, from, now)) {
        const r = await send(row, { title: e.title, body: e.body, tag: e.key }); count[r] = (count[r] ?? 0) + 1;
        if (r === "gone") break;
      }
    }));
  }
  return count;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    const raw = await req.text();
    if (raw.length > 6000) return json({ error: "too large" }, 413);
    const b = JSON.parse(raw || "{}");
    if (b.action === "tick") {
      if (!req.headers.get("x-cron-secret") || req.headers.get("x-cron-secret") !== await config("cron_secret")) return json({ error: "forbidden" }, 403);
      return json(await tick());
    }
    if (b.action === "key") return json({ key: (await keys()).publicKey });
    if (!validEndpoint(b.subscription?.endpoint)) return json({ error: "bad subscription" }, 400);
    const endpoint = b.subscription.endpoint;
    if (b.action === "unsubscribe") { const { error } = await db.from("push_subs").delete().eq("endpoint", endpoint); if (error) throw error; return json({ ok: true }); }
    if (b.action === "subscribe") {
      const { p256dh, auth } = b.subscription.keys ?? {};
      if (!/^[\w-]{80,100}=*$/.test(p256dh ?? "") || !/^[\w-]{20,30}=*$/.test(auth ?? "")) return json({ error: "bad keys" }, 400);
      const settings = clean(b.settings), next_at = nextAt(settings, new Date());
      const { error } = await db.from("push_subs").upsert({ endpoint, p256dh, auth, settings, next_at, updated_at: new Date().toISOString() });
      if (error) throw error;
      let test: string | undefined;
      if (b.test) test = await send({ endpoint, p256dh, auth }, { title: "تم تفعيل التنبيهات", body: "ستصلك التنبيهات في وقتها حتى لو كان التطبيق مغلقًا.", tag: "test" });
      return json({ ok: true, next_at, test });
    }
    return json({ error: "action" }, 400);
  } catch (e) { console.error(e); return json({ error: "server" }, 500); }
});
