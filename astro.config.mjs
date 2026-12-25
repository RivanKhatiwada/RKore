import { defineConfig } from "astro/config";

export default defineConfig({
  base: process.env.ASTRO_BASE ?? "/",
  devToolbar: { enabled: false },
});
