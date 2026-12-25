export interface ExportAdditions {
  headMarkup?: string;
  customCss?: string;
  scripts?: string;
}

export interface SiteBundle {
  indexHtml: string;
  stylesCss: string;
  scriptsJs?: string;
}

export function buildBundle(html: string, css: string, additions: ExportAdditions = {}): SiteBundle {
  const headMarkup = additions.headMarkup?.trim() ?? "";
  const customCss = additions.customCss?.trim() ?? "";
  const scripts = additions.scripts?.trim() ?? "";
  const stylesCss = [css.trim(), customCss].filter(Boolean).join("\n\n");
  const indexHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Rkore export</title>
${headMarkup ? `    ${headMarkup.replace(/\n/g, "\n    ")}\n` : ""}    <link rel="stylesheet" href="styles.css" />
${scripts ? '    <script src="scripts.js" defer></script>\n' : ""}  </head>
  <body>
${html}
  </body>
</html>
`;

  return {
    indexHtml,
    stylesCss,
    ...(scripts ? { scriptsJs: `(() => {\n${scripts}\n})();\n` } : {}),
  };
}

export function buildPreviewHtml(bundle: SiteBundle): string {
  const stylesheetTag = '<link rel="stylesheet" href="styles.css" />';
  if (!bundle.indexHtml.includes(stylesheetTag)) {
    throw new Error("The preview document is missing its stylesheet reference.");
  }
  const inlineStyles = `<style>${bundle.stylesCss.replace(/<\/style/gi, "<\\/style")}</style>`;
  let previewHtml = bundle.indexHtml.replace(stylesheetTag, inlineStyles);

  if (bundle.scriptsJs) {
    const scriptTag = '<script src="scripts.js" defer></script>';
    const inlineScript = `<script>${bundle.scriptsJs.replace(/<\/script/gi, "<\\/script")}</script>`;
    if (!previewHtml.includes(scriptTag) || !previewHtml.includes("</body>")) {
      throw new Error("The preview document is missing its script or body insertion point.");
    }
    previewHtml = previewHtml.replace(scriptTag, "").replace("</body>", `${inlineScript}\n  </body>`);
  }

  return previewHtml;
}
