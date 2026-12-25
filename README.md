# Rkore Studio

**Rkore Studio — Created by [Rivan Khatiwada](https://www.instagram.com/rivankhatiwada/) (`@rivankhatiwada`)**

Design websites offline, keep projects on your device, and export a standalone ZIP for GitHub Pages or Cloudflare Pages. Rkore is local-first, zero-backend, and does not require an account or paid cloud service.

[Source repository](https://github.com/RivanKhatiwada/rkore) · [Live demo](https://rivankhatiwada.github.io/rkore/)

> **Non-commercial source availability:** Rkore is distributed under the PolyForm Noncommercial 1.0.0 terms with an additional attribution condition. The non-commercial restriction means it is not an OSI-approved open-source license. Read [LICENSE](LICENSE) and the [full PolyForm terms](https://polyformproject.org/licenses/noncommercial/1.0.0/) before using, modifying, or redistributing it. Third-party dependencies retain their own licenses.

## What it does

- Builds static pages in a visual GrapesJS canvas with templates, elements, quick tools, layers, styling, and resizing.
- Saves projects locally in the browser; it has no backend, telemetry, account, or remote project storage.
- Provides Design, Split, Preview, and live Code modes. Local preview and ZIP export share the `buildBundle()` pipeline.
- Exports `rkore-site.zip` with `index.html`, `styles.css`, optional `scripts.js`, and embedded local images.
- Installs as a PWA and caches its application shell for offline use.

## Run locally

Requirements: Node.js 20.3 or newer and npm.

```sh
npm install
npm run dev
```

Create and preview a production build:

```sh
npm run build
npm run preview
```

For a GitHub Pages project site named `RKore`, build with its path as Astro's base:

```sh
ASTRO_BASE=/RKore/ npm run build
```

For a root-domain deployment such as Cloudflare Pages, use the default base:

```sh
npm run build
```

## Using the studio

1. Choose a starter from **Templates**, or add individual items from **Elements** and **Tools**.
2. Edit the canvas, use the inspector and selection toolbar, and save locally as you work.
3. Use **Split** or **Preview** to check the generated page. Use **Code** to edit HTML/CSS and explicitly apply or revert changes.
4. Choose **Export Web ZIP**, then extract `rkore-site.zip` and open `index.html` or serve the extracted folder.

Canvas projects, notes, title, and optional code-injection settings are stored in this browser. Images selected from the device are embedded locally (up to 1.5 MB each). Clearing browser site data or switching browsers/devices removes or does not carry these projects.

## Project map

```text
public/                 PWA manifest, service worker, and static assets
src/editor/             GrapesJS setup, studio controls, and local code tools
src/exporter/           Shared preview/export bundle and ZIP generation
src/pages/index.astro   Studio shell and browser entry point
src/styles/             Studio interface styles
```

## Checks before publishing

- Drag and resize canvas items, reload the project, and verify position, size, and content restore.
- Check the studio at desktop, tablet, and narrow-window widths; test the system reduced-motion setting.
- Check Split and Preview, then extract the ZIP and verify the exported page renders with its stylesheet and embedded images.
- Build with `ASTRO_BASE=/rkore/` when publishing under the GitHub Pages project path.

## Attribution and forks

Rkore Studio — Created by [Rivan Khatiwada](https://www.instagram.com/rivankhatiwada/) (`@rivankhatiwada`). Forks, derivatives, and redistributions must keep `LICENSE` and `NOTICE`, and include this credit in their README or equivalent prominent documentation:

> Based on Rkore Studio by [Rivan Khatiwada](https://www.instagram.com/rivankhatiwada/) ([original project](https://github.com/RivanKhatiwada/rkore)).

If a fork or derivative has an About or Credits screen, it must include the same credit there. Do not imply endorsement. This requirement applies to the builder and its derivatives, not websites exported with Rkore; exported sites do not receive a forced watermark. See [NOTICE](NOTICE) for project details. JetBrains product terms apply separately to use of the development environment and do not replace Rkore's license.
