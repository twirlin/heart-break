// imsad.lol: make an account with just a username and password
import { createClient } from "npm:@supabase/supabase-js@2";
const OWNER = "6f54647b37cc7629b62c99fef1e5636ada6745abcf421e23f960d7d2b7536c7c";
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default;
const db = createClient(Deno.env.get("SUPABASE_URL")!, KEY, { auth: { persistSession: false } });
const ORIGINS = ["https://imsad.lol", "https://www.imsad.lol"];
const hex = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((x) => x.toString(16).padStart(2, "0")).join("");
const mail = (u: string) => "u" + [...new TextEncoder().encode(u)].map((x) => x.toString(16).padStart(2, "0")).join("") + "@users.imsad.lol";
const RES = new Set(["qm","admin","administrator","support","official","owner","mod","mods","moderator","staff","system","help","root","security","imsad","imsadlol","creditsqm","credits","ghost","ghost1","bot","server","null","undefined","everyone","here","discord","telegram","realqm","theqm","qmadmin","qmofficial"]);
const plain = (u: string) => u.replace(/[._]/g, "").replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s").replace(/7/g, "t");
const mark = (id: string, ip: string, dev: string) => db.from("marks").upsert([{ user_id: id, kind: "ip", mark: ip }, ...(dev ? [{ user_id: id, kind: "dev", mark: dev }] : [])], { ignoreDuplicates: true });
Deno.serve(async (req) => {
  const o = req.headers.get("origin") ?? "";
  const h = { "access-control-allow-origin": ORIGINS.includes(o) ? o : ORIGINS[0], "access-control-allow-headers": "authorization, x-client-info, apikey, content-type", "access-control-allow-methods": "POST, OPTIONS", "vary": "origin", "content-type": "application/json" };
  const out = (error: string | null, status = 200) => new Response(JSON.stringify(error ? { error } : { ok: true }), { status, headers: h });
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return out("bad", 405);
  let b: any; try { b = await req.json(); } catch { return out("bad"); }
  const salt = KEY;
  const ip = await hex(salt + "ip:" + (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim());
  const dv = String(b.device ?? "").slice(0, 80), dev = dv ? await hex(salt + "dev:" + dv) : "";
  // log in calls this too, so a ban follows the devices and connections an account really uses
  if (b.mode === "seen") {
    const { data: w } = await db.auth.getUser((req.headers.get("authorization") ?? "").replace("Bearer ", ""));
    if (w?.user) await mark(w.user.id, ip, dev);
    return out(null);
  }
  const u = String(b.username ?? "").trim().replace(/^@/, "").toLowerCase(), p = String(b.password ?? "");
  if (!/^[a-z0-9_.]{1,15}$/.test(u)) return out("chars");
  if (/^\.|\.$|\.\./.test(u)) return out("dots");
  if (p.length < 8 || p.length > 72) return out("password");
  const owner = u === "qm" && (await hex(String(b.key ?? ""))) === OWNER;
  if (!owner && (RES.has(u) || RES.has(plain(u)) || /admin|moderator|imsad/.test(plain(u)))) return out("reserved");
  if (!owner) {
    const { data: no, error: ne } = await db.rpc("is_blocked", { p_ip: ip, p_dev: dev });
    if (ne) return out("failed");
    if (no) return out("blocked");
    const { count } = await db.from("signups").select("*", { count: "exact", head: true }).eq("ip_hash", ip).gte("at", new Date(Date.now() - 864e5).toISOString());
    if ((count ?? 0) >= 3) return out("many");
  }
  const { data: taken } = await db.from("profiles").select("id").eq("username", u).maybeSingle();
  if (taken) return out("taken");
  const { data, error } = await db.auth.admin.createUser({ email: mail(u), password: p, email_confirm: true });
  if (error || !data.user) return out(/registered|exists/i.test(error?.message ?? "") ? "taken" : /password/i.test(error?.message ?? "") ? "password" : "failed");
  let g = Math.floor(Number(b.ghost)); g = owner ? 1 : g > 1 && g < 1e7 ? g : 0;
  const { error: e2 } = await db.from("profiles").insert({ id: data.user.id, username: u, ghost: g || null, is_admin: owner });
  if (e2) { await db.auth.admin.deleteUser(data.user.id); return out("taken"); }
  await mark(data.user.id, ip, dev);
  if (!owner) await db.from("signups").insert({ ip_hash: ip });
  return out(null);
});
