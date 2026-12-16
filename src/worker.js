const SESSION_HOURS = 8;
const TEXT_KEYS = ["heroTitle","heroText","storyTitle","storyText","whatsapp","openingHours","location"];
const IMAGE_KEYS = ["logo","heroImage","storyImage"];
const SOCIAL = ["facebook","instagram","youtube","tiktok","snapchat"];
const TYPES = {"image/jpeg":"jpg","image/png":"png","image/webp":"webp"};
const MAX_BYTES = 500 * 1024; // D1 allows 2 MB per item; smaller keeps pages fast
const MEDIA_PATH = /^\/(images|media)\/[\w-]+\.[a-z0-9]+$/;

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...headers } });
class Bad extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }
const str = (v, max = 2000) => String(v ?? "").trim().slice(0, max);
const media = (v) => { if (!MEDIA_PATH.test(v)) throw new Bad("Invalid file path"); return v; };

async function sha(text) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const cookie = (req) => (req.headers.get("cookie") || "").match(/(?:^|;\s*)session=([\w-]+)/)?.[1];
const setCookie = (url, value, age) =>
  `session=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${url.protocol === "https:" ? "; Secure" : ""}`;

// The password hash is stored with each session, so changing the password signs everyone out.
async function signedIn(req, env) {
  const token = cookie(req);
  if (!token || !env.ADMIN_PASSWORD) return false;
  const row = await env.DB.prepare("SELECT 1 FROM sessions WHERE token=? AND pass=? AND expires>?")
    .bind(await sha(token), await sha(env.ADMIN_PASSWORD), Date.now()).first();
  return !!row;
}

async function login(req, env, url) {
  if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 10)
    throw new Bad("Set an ADMIN_PASSWORD secret of at least 10 characters in Cloudflare", 503);
  const ip = req.headers.get("cf-connecting-ip") || "local";
  const now = Date.now();
  await env.DB.prepare("DELETE FROM attempts WHERE at<?").bind(now - 15 * 60e3).run();
  const { n } = await env.DB.prepare("SELECT COUNT(*) n FROM attempts WHERE ip=?").bind(ip).first();
  if (n >= 5) throw new Bad("Too many attempts. Try again in 15 minutes.", 429);
  const { password } = await req.json();
  if ((await sha(String(password))) !== (await sha(env.ADMIN_PASSWORD))) {
    await env.DB.prepare("INSERT INTO attempts (ip,at) VALUES (?,?)").bind(ip, now).run();
    throw new Bad("Incorrect password", 401);
  }
  const token = crypto.randomUUID() + crypto.randomUUID();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE expires<?").bind(now),
    env.DB.prepare("INSERT INTO sessions (token,pass,expires) VALUES (?,?,?)")
      .bind(await sha(token), await sha(env.ADMIN_PASSWORD), now + SESSION_HOURS * 3600e3),
  ]);
  return json({ ok: true }, 200, { "set-cookie": setCookie(url, token, SESSION_HOURS * 3600) });
}

async function site(env) {
  const [s, p, c] = await env.DB.batch([
    env.DB.prepare("SELECT key,value FROM settings"),
    env.DB.prepare("SELECT id,name,price,category,details,image FROM products ORDER BY position, rowid"),
    env.DB.prepare("SELECT id,name,description,image FROM collections ORDER BY rowid"),
  ]);
  const settings = Object.fromEntries(s.results.map((r) => [r.key, JSON.parse(r.value)]));
  return { ...settings, products: p.results, collections: c.results };
}

async function saveSettings(req, env) {
  const body = await req.json();
  const out = {};
  for (const k of TEXT_KEYS) if (k in body) out[k] = str(body[k]);
  for (const k of IMAGE_KEYS) if (k in body) out[k] = media(body[k]);
  if ("categoryImages" in body) out.categoryImages = [0, 1, 2, 3].map((i) => media(body.categoryImages[i]));
  if ("socialLinks" in body) {
    out.socialLinks = {};
    for (const k of SOCIAL) {
      const v = str(body.socialLinks[k], 500);
      if (v && !/^https?:\/\//i.test(v)) throw new Bad("Social links must start with https://");
      out.socialLinks[k] = v;
    }
  }
  const q = env.DB.prepare("INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value");
  const list = Object.entries(out).map(([k, v]) => q.bind(k, JSON.stringify(v)));
  if (list.length) await env.DB.batch(list);
}

async function saveProduct(req, env) {
  const b = await req.json();
  const name = str(b.name, 200);
  if (!name) throw new Bad("Please enter a product name");
  const price = str(b.price, 20);
  if (price && !(Number(price) >= 0 && Number.isFinite(Number(price)))) throw new Bad("Please enter a valid price");
  const id = str(b.id, 80) || "p-" + crypto.randomUUID();
  // New items go to the top; edited items keep their place.
  await env.DB.prepare(
    `INSERT INTO products (id,name,price,category,details,image,position)
     VALUES (?1,?2,?3,?4,?5,?6,(SELECT COALESCE(MIN(position),0)-1 FROM products))
     ON CONFLICT(id) DO UPDATE SET name=?2,price=?3,category=?4,details=?5,image=?6`
  ).bind(id, name, price, str(b.category, 80) || "Jewellery", str(b.details), media(b.image)).run();
}

async function saveCollection(req, env) {
  const b = await req.json();
  const name = str(b.name, 200);
  if (!name) throw new Bad("Enter a collection or service name");
  await env.DB.prepare(
    `INSERT INTO collections (id,name,description,image) VALUES (?1,?2,?3,?4)
     ON CONFLICT(id) DO UPDATE SET name=?2,description=?3,image=?4`
  ).bind(str(b.id, 80) || "c-" + crypto.randomUUID(), name, str(b.description), media(b.image)).run();
}

async function upload(req, env) {
  const type = req.headers.get("content-type");
  const ext = TYPES[type];
  if (!ext) throw new Bad("Use a JPG, PNG or WebP image");
  const data = await req.arrayBuffer();
  if (!data.byteLength || data.byteLength > MAX_BYTES) throw new Bad("This image is too large", 413);
  const name = `${crypto.randomUUID()}.${ext}`;
  await env.DB.prepare("INSERT INTO files (name,type,data) VALUES (?,?,?)").bind(name, type, data).run();
  return json({ url: `/media/${name}` });
}

async function serveMedia(env, name) {
  const row = await env.DB.prepare("SELECT type,data FROM files WHERE name=?").bind(name).first();
  if (!row) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(row.data), {
    headers: { "content-type": row.type, "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" },
  });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;
    try {
      if (path === "/admin" || path === "/admin/") return env.ASSETS.fetch(new Request(new URL("/", url), req));
      if (path.startsWith("/media/") && req.method === "GET") return await serveMedia(env, path.slice(7));
      if (!path.startsWith("/api/")) return env.ASSETS.fetch(req);

      if (path === "/api/site" && req.method === "GET") return json(await site(env));
      if (path === "/api/session" && req.method === "GET") return json({ signedIn: await signedIn(req, env) });

      // Everything below changes data: only accept requests from this website.
      const origin = req.headers.get("origin");
      if (origin && origin !== url.origin) throw new Bad("Not allowed", 403);
      if (path === "/api/login" && req.method === "POST") return await login(req, env, url);
      if (!(await signedIn(req, env))) throw new Bad("Please sign in again", 401);

      const del = path.match(/^\/api\/(products|collections)\/([\w-]+)$/);
      if (del && req.method === "DELETE") await env.DB.prepare(`DELETE FROM ${del[1]} WHERE id=?`).bind(del[2]).run();
      else if (path === "/api/logout" && req.method === "POST") {
        await env.DB.prepare("DELETE FROM sessions WHERE token=?").bind(await sha(cookie(req))).run();
        return json({ ok: true }, 200, { "set-cookie": setCookie(url, "", 0) });
      } else if (path === "/api/upload" && req.method === "POST") return await upload(req, env);
      else if (path === "/api/settings" && req.method === "PUT") await saveSettings(req, env);
      else if (path === "/api/products" && req.method === "POST") await saveProduct(req, env);
      else if (path === "/api/collections" && req.method === "POST") await saveCollection(req, env);
      else throw new Bad("Not found", 404);
      return json({ ok: true });
    } catch (e) {
      if (!e.status) console.error(e);
      return json({ error: e.status ? e.message : "Something went wrong" }, e.status || 500);
    }
  },
};
