// Hanya untuk admin: login, simpan data, unggah gambar.
// Username & password diambil dari Environment variables di Netlify.
import { getStore } from "@netlify/blobs";
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";

const hash = (s) => createHash("sha256").update(String(s)).digest();
const same = (a, b) => timingSafeEqual(hash(a), hash(b));
const fail = (status, error) => Response.json({ error }, { status });
const decode = (s) => { try { return decodeURIComponent(s || ""); } catch { return ""; } };

export default async (req) => {
  const { ADMIN_USER, ADMIN_PASS } = process.env;
  if (!ADMIN_USER || !ADMIN_PASS) return fail(500, "ADMIN_USER / ADMIN_PASS belum diatur di Netlify.");

  const userOk = same(decode(req.headers.get("x-user")), ADMIN_USER);
  const passOk = same(decode(req.headers.get("x-pass")), ADMIN_PASS);
  if (!userOk || !passOk) return fail(401, "Akun tidak terdaftar. Periksa kembali username dan password.");

  const path = new URL(req.url).pathname;
  if (path === "/api/login") return Response.json({ ok: true });
  if (req.method !== "POST") return fail(405, "Metode tidak diizinkan.");
  const store = getStore({ name: "ji-explorer", consistency: "strong" });

  if (path === "/api/save") {
    const data = await req.json().catch(() => null);
    if (!data?.siteName || !Array.isArray(data.root?.folders) || !Array.isArray(data.root?.videos))
      return fail(400, "Data tidak valid.");
    await store.setJSON("data", data);
    return Response.json({ ok: true });
  }

  const type = req.headers.get("content-type");
  if (!["image/jpeg", "image/png", "image/webp"].includes(type)) return fail(400, "Format gambar tidak didukung.");
  const body = await req.arrayBuffer();
  if (body.byteLength > 4 * 1024 * 1024) return fail(413, "Gambar terlalu besar.");
  const id = randomUUID();
  await store.set("img/" + id, body, { metadata: { type } });
  return Response.json({ url: "/api/image?id=" + id });
};

export const config = {
  path: ["/api/login", "/api/save", "/api/upload"],
  // membatasi percobaan tebak password
  rateLimit: { windowLimit: 40, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
