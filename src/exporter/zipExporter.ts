import JSZip from "jszip";
import { buildBundle } from "./buildBundle";
import type { ExportAdditions } from "./buildBundle";
export type { ExportAdditions } from "./buildBundle";

export async function createSiteZipBlob(
  html: string,
  css: string,
  additions: ExportAdditions = {},
): Promise<Blob> {
  const bundle = buildBundle(html, css, additions);
  const zip = new JSZip();
  zip.file("index.html", bundle.indexHtml);
  zip.file("styles.css", bundle.stylesCss);
  if (bundle.scriptsJs) zip.file("scripts.js", bundle.scriptsJs);

  return zip.generateAsync({
    type: "blob",
    compression: "DEFLATE",
    compressionOptions: { level: 4 },
  });
}

export async function downloadSiteZip(
  html: string,
  css: string,
  additions: ExportAdditions = {},
): Promise<void> {
  const archive = await createSiteZipBlob(html, css, additions);
  const url = URL.createObjectURL(archive);
  const link = window.document.createElement("a");
  link.href = url;
  link.download = "rkore-site.zip";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
