import type { APIRoute } from "astro";

const base = import.meta.env.BASE_URL.replace(/\/$/, "");
const basePath = `${base}/`;

export const prerender = true;

export const GET: APIRoute = () => {
  const manifest = {
    name: "Rkore Studio",
    short_name: "Rkore",
    description: "Offline-first local website design and standalone web export.",
    start_url: basePath,
    scope: basePath,
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#09090b",
    icons: [
      {
        src: `${base}/icon.svg`,
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };

  return new Response(JSON.stringify(manifest), {
    headers: { "Content-Type": "application/manifest+json; charset=utf-8" },
  });
};
