// Dibaca semua pengunjung: data folder/video dan gambar
import { getStore } from "@netlify/blobs";

export default async (req) => {
  const store = getStore({ name: "ji-explorer", consistency: "strong" });
  const url = new URL(req.url);

  if (url.pathname === "/api/data") {
    const data = await store.get("data", { type: "json" });
    return Response.json({ data }, { headers: { "cache-control": "no-store" } });
  }

  const id = url.searchParams.get("id") || "";
  if (!/^[a-f0-9-]{36}$/.test(id)) return new Response("Not found", { status: 404 });
  const img = await store.getWithMetadata("img/" + id, { type: "arrayBuffer" });
  if (!img) return new Response("Not found", { status: 404 });
  return new Response(img.data, {
    headers: {
      "content-type": img.metadata.type,
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
    },
  });
};

export const config = { path: ["/api/data", "/api/image"] };
