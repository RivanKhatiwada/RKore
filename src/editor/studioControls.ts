import type { Component, Editor } from "grapesjs";
import {
  resetCanvas,
  saveProject,
  setAspectLock,
  setSnapToGrid,
} from "./createEditor";

const PALETTE_STORAGE_KEY = "rkore:palette:v1";
const NOTES_STORAGE_KEY = "rkore:project-notes:v1";
const ARTBOARD_TITLE_KEY = "rkore:artboard-title:v1";
const COLOR_PROPERTIES = new Set(["background-color", "color", "border-color"]);
const COMPONENT_STYLE_PROPERTIES = new Set(["height", "left", "min-height", "min-width", "top", "width"]);
const DEFAULT_COLORS = ["#ef4444", "#dc2626", "#f4f4f5", "#111115", "#75757f", "#6ea8fe"];
const NUMERIC_LIMITS: Record<string, { min: number; max: number }> = {
  left: { min: 0, max: 100000 },
  top: { min: 0, max: 100000 },
  width: { min: 24, max: 100000 },
  height: { min: 24, max: 100000 },
  "font-size": { min: 1, max: 512 },
  "border-width": { min: 0, max: 100 },
  "border-radius": { min: 0, max: 1000 },
};
const SITE_TEMPLATES: Record<string, { title: string; markup: string; styles: string }> = {
  landing: {
    title: "Landing page",
    markup: `<main class="template-page landing">
  <nav class="site-nav"><b>RKORE</b><span>Work</span><span>About</span><a href="#start">Get started</a></nav>
  <section class="hero"><p class="eyebrow">DESIGN WITHOUT LIMITS</p><h1>Make room<br>for <em>bold ideas.</em></h1><p class="lead">A clear, confident home for your next big thing. Build it your way, right here.</p><a class="cta" id="start" href="#features">Explore the studio <span>↗</span></a><div class="hero-art"><div></div><b>YOUR<br>NEXT<br>CHAPTER</b></div></section>
  <section class="features" id="features"><article><small>01 / CREATE</small><h2>Start with a spark.</h2><p>Shape a first idea into something people can see and use.</p></article><article><small>02 / REFINE</small><h2>Make it yours.</h2><p>Move every detail until the whole story feels right.</p></article><article><small>03 / SHARE</small><h2>Take it anywhere.</h2><p>Export a clean site and publish it wherever you choose.</p></article></section>
</main>`,
    styles: `*{box-sizing:border-box}body{margin:0;background:#09090b;color:#f4f4f5;font-family:Inter,Arial,sans-serif}.template-page{max-width:1180px;margin:auto;padding:28px 6vw}.site-nav{display:flex;align-items:center;gap:28px;padding:12px 0;color:#a6a6ad;font-size:13px}.site-nav b{margin-right:auto;color:#fff;letter-spacing:.12em}.site-nav a,.cta{padding:11px 15px;background:#ef4444;color:#fff;text-decoration:none}.hero{position:relative;min-height:570px;padding:92px 0 70px;overflow:hidden}.eyebrow,.features small{color:#ef4444;font-size:11px;font-weight:700;letter-spacing:.16em}.hero h1{position:relative;z-index:1;margin:18px 0;font-size:clamp(54px,8vw,104px);line-height:.96;letter-spacing:-.07em}.hero h1 em{color:#ef4444;font-style:normal}.lead{max-width:430px;color:#a3a3aa;font-size:17px;line-height:1.6}.cta{display:inline-flex;gap:22px;margin-top:18px;font-weight:700}.hero-art{position:absolute;top:104px;right:5%;width:250px;height:300px;transform:rotate(7deg);border:1px solid #663137;background:linear-gradient(145deg,#251316,#111115 70%);box-shadow:0 24px 70px #000}.hero-art div{position:absolute;inset:30px;border:1px solid #ef444466}.hero-art b{position:absolute;right:35px;bottom:40px;color:#ef4444;font-size:32px;line-height:.9;letter-spacing:-.06em}.features{display:grid;grid-template-columns:repeat(3,1fr);gap:22px;padding:28px 0;border-top:1px solid #29292f}.features article{padding:12px}.features h2{font-size:19px}.features p{color:#96969e;font-size:13px;line-height:1.6}@media(max-width:700px){.hero-art{right:-70px;opacity:.3}.features{grid-template-columns:1fr}.site-nav{gap:12px}}`,
  },
  portfolio: {
    title: "Portfolio",
    markup: `<main class="portfolio-page">
  <header class="portfolio-nav"><a class="brand-mark" href="#">A / R</a><span>Independent designer & art director</span><a href="#work">Selected work ↓</a></header>
  <section class="portfolio-hero"><p>BASED IN BROOKLYN · AVAILABLE WORLDWIDE</p><h1>Ideas made<br><i>tangible.</i></h1><div class="intro"><span>01 — INTRODUCTION</span><p>I work with people building thoughtful things. Strategy, identity, and digital craft in one curious practice.</p></div></section>
  <section class="work-grid" id="work"><article class="work-card work-one"><span>01 / BRAND IDENTITY</span><b>Form & Field</b></article><article class="work-card work-two"><span>02 / DIGITAL DESIGN</span><b>Objects of Use</b></article><article class="work-card work-three"><span>03 / ART DIRECTION</span><b>Soft Focus</b></article></section>
  <footer class="portfolio-footer"><span>Have a good one in mind?</span><a href="mailto:hello@example.com">Let's talk ↗</a></footer>
</main>`,
    styles: `*{box-sizing:border-box}body{margin:0;background:#ece9e2;color:#1c1c1a;font-family:Georgia,serif}.portfolio-page{max-width:1200px;margin:auto;padding:28px 6vw}.portfolio-nav{display:flex;align-items:center;gap:20px;padding:10px 0;border-bottom:1px solid #c9c5bc;font:12px Arial,sans-serif}.portfolio-nav span{margin-right:auto;color:#686761}.portfolio-nav a{color:inherit;text-decoration:none}.brand-mark{font-weight:700}.portfolio-hero{position:relative;min-height:460px;padding:75px 0 40px}.portfolio-hero>p,.intro span,.work-card span{font:10px Arial,sans-serif;letter-spacing:.12em}.portfolio-hero h1{margin:26px 0;font-size:clamp(62px,10vw,128px);line-height:.88;letter-spacing:-.075em}.portfolio-hero h1 i{color:#6b725d;font-weight:400}.intro{display:grid;grid-template-columns:1fr 2fr;max-width:620px;margin-left:auto;font:13px Arial,sans-serif}.intro span{color:#74746c}.intro p{max-width:390px;line-height:1.7}.work-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}.work-card{position:relative;display:flex;min-height:250px;justify-content:space-between;flex-direction:column;padding:20px;color:#fff;background:#565d4b}.work-card span{opacity:.8}.work-card b{font-size:26px}.work-two{background:linear-gradient(145deg,#bcae93,#797260)}.work-three{min-height:180px;grid-column:1/-1;background:linear-gradient(115deg,#b7b3aa,#d4cfc5);color:#282822}.portfolio-footer{display:flex;justify-content:space-between;padding:34px 0;font:13px Arial,sans-serif}.portfolio-footer a{color:#262720}@media(max-width:650px){.intro{grid-template-columns:1fr}.work-grid{grid-template-columns:1fr}.work-three{grid-column:auto}}`,
  },
  product: {
    title: "Product launch",
    markup: `<main class="product-page">
  <nav class="product-nav"><b>MONO / OBJECTS</b><span>Story</span><span>Details</span><a href="#order">Pre-order</a></nav>
  <section class="product-hero"><div><p class="product-label">OBJECT 01 · EVERYDAY AUDIO</p><h1>Sound,<br>in its <i>element.</i></h1><p>Considered sound for wherever the day takes you. Designed simply. Made to last.</p><a class="product-cta" href="#order">Discover the object ↗</a></div><div class="product-shape"><span></span><b>01</b></div></section>
  <section class="product-details"><article><span>01 / FORM</span><h2>Nothing extra.</h2><p>A quiet silhouette, tactile controls, and a finish that belongs in your space.</p></article><article><span>02 / SOUND</span><h2>Room to listen.</h2><p>Full, balanced sound tuned for long afternoons and slow mornings.</p></article><article id="order"><span>03 / MATERIAL</span><h2>Made to stay.</h2><p>Thoughtful materials, repairable parts, and less to throw away.</p></article></section>
</main>`,
    styles: `*{box-sizing:border-box}body{margin:0;background:#f1eee8;color:#1a1b19;font-family:Arial,sans-serif}.product-page{max-width:1200px;margin:auto;padding:26px 6vw}.product-nav{display:flex;align-items:center;gap:28px;border-bottom:1px solid #d5d0c6;padding:10px 0;font-size:12px}.product-nav b{margin-right:auto;letter-spacing:.1em}.product-nav a{padding:9px 13px;border:1px solid #272824;color:inherit;text-decoration:none}.product-hero{display:grid;grid-template-columns:1.1fr .9fr;align-items:center;gap:40px;min-height:490px;padding:55px 0}.product-label,.product-details span{font-size:10px;letter-spacing:.14em}.product-label{color:#737568}.product-hero h1{margin:22px 0;font-size:clamp(56px,8vw,96px);line-height:.92;letter-spacing:-.07em}.product-hero h1 i{color:#71806a;font-weight:400}.product-hero p:not(.product-label){max-width:410px;color:#696b64;font-size:15px;line-height:1.7}.product-cta{display:inline-block;margin-top:18px;padding:12px 16px;background:#262824;color:#fff;text-decoration:none;font-size:12px}.product-shape{position:relative;display:grid;width:min(320px,75%);aspect-ratio:1;margin:auto;place-items:center;border:1px solid #c6c2b9;border-radius:50%;background:radial-gradient(circle at 38% 30%,#fff,#d8d5cc 55%,#c2beb5);box-shadow:inset -18px -20px 36px #a5a19866,0 25px 55px #47433a22}.product-shape span{width:42%;aspect-ratio:1;border:8px solid #252722;border-radius:50%;background:#c9c6bd;box-shadow:0 0 0 7px #96968b}.product-shape b{position:absolute;right:18%;bottom:18%;font-size:11px}.product-details{display:grid;grid-template-columns:repeat(3,1fr);gap:22px;padding:28px 0;border-top:1px solid #d5d0c6}.product-details article{padding:12px}.product-details span{color:#7d806f}.product-details h2{font-size:18px}.product-details p{color:#70716a;font-size:12px;line-height:1.7}@media(max-width:700px){.product-hero{grid-template-columns:1fr}.product-shape{width:200px}.product-details{grid-template-columns:1fr}.product-nav{gap:12px}}`,
  },
};

function announce(message: string, isError = false): void {
  const status = document.querySelector<HTMLElement>("#save-status");
  if (status) status.textContent = message;
  document.querySelector(".project-status")?.classList.toggle("has-error", isError);
}

function readStyle(component: Component, property: string): string {
  const value = component.getStyle()[property];
  const explicit = Array.isArray(value) ? String(value[0] ?? "") : String(value ?? "");
  if (explicit) return explicit;
  const element = component.getEl();
  const view = element?.ownerDocument.defaultView;
  return element?.nodeType === 1 && view ? view.getComputedStyle(element).getPropertyValue(property) : "";
}

function readCanvasPosition(component: Component, property: "left" | "top"): string {
  const element = component.getEl();
  const view = element?.ownerDocument.defaultView;
  if (!element || element.nodeType !== 1 || !view || view.getComputedStyle(element).position !== "relative") {
    return readStyle(component, property);
  }
  const rect = element.getBoundingClientRect();
  return String(Math.round(property === "left" ? rect.left : rect.top));
}

function styleTarget(editor: Editor, component: Component) {
  return (editor.getSelected() === component ? editor.getSelectedToStyle() : undefined) ?? component;
}

function applyStyle(editor: Editor, component: Component, property: string, value: string): void {
  const target = COMPONENT_STYLE_PROPERTIES.has(property) ? component : styleTarget(editor, component);
  const style: Record<string, string> = { [property]: value };
  if (property === "left" || property === "top") {
    const element = component.getEl();
    const view = element?.ownerDocument.defaultView;
    const computed = element?.nodeType === 1 && view ? view.getComputedStyle(element) : undefined;
    const position = computed?.position;
    const coordinate = Number.parseFloat(value);
    if (computed && position !== "absolute" && position !== "fixed" && Number.isFinite(coordinate) && element) {
      const rect = element.getBoundingClientRect();
      const offset = Number.parseFloat(computed[property]) || 0;
      const flowOrigin = (property === "left" ? rect.left : rect.top) - offset;
      style.position = "relative";
      style[property] = `${coordinate - flowOrigin}px`;
    } else {
      style.position = "absolute";
    }
  }
  target.setStyle(style);
}

function updateText(component: Component, value: string): boolean {
  const children = component.components();
  if (!children.length) {
    if (component.get("type") === "textnode" || component.get("type") === "text") {
      component.set("content", value);
      return true;
    }
    return false;
  }
  for (const child of children.models) {
    if (updateText(child, value)) return true;
  }
  return false;
}

function colorToHex(value: string): string {
  if (/^#[0-9a-f]{6}$/i.test(value)) return value;
  const shortHex = value.match(/^#([0-9a-f]{3})$/i);
  if (shortHex) return `#${[...shortHex[1]].map((digit) => `${digit}${digit}`).join("")}`;
  const rgb = value.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (!rgb) return "#111115";
  return `#${rgb.slice(1, 4).map((part) => Number(part).toString(16).padStart(2, "0")).join("")}`;
}

function colorWithAlpha(hex: string, alpha: number): string {
  const channels = hex.slice(1).match(/.{2}/g)?.map((channel) => Number.parseInt(channel, 16));
  if (!channels || channels.length !== 3) return hex;
  return `rgba(${channels[0]}, ${channels[1]}, ${channels[2]}, ${alpha.toFixed(2)})`;
}

function readPalette(): string[] {
  try {
    const stored = localStorage.getItem(PALETTE_STORAGE_KEY);
    if (!stored) return [...DEFAULT_COLORS];
    const parsed: unknown = JSON.parse(stored);
    return Array.isArray(parsed)
      ? parsed.filter((color): color is string => typeof color === "string" && /^#[\da-f]{6}$/i.test(color)).slice(0, 12)
      : [...DEFAULT_COLORS];
  } catch (error) {
    console.warn("Could not load the local Rkore color palette.", error);
    return [...DEFAULT_COLORS];
  }
}

function numericValue(value: string): number | undefined {
  const parsed = Number(value.trim());
  return value.trim() && Number.isFinite(parsed) ? parsed : undefined;
}

export function initializeStudioControls(editor: Editor): void {
  const blocksPanel = document.querySelector<HTMLElement>("#blocks-panel");
  const layersPanel = document.querySelector<HTMLElement>("#layers-panel");
  const assetsPanel = document.querySelector<HTMLElement>('[data-drawer-panel="assets"]');
  const toolbar = document.querySelector<HTMLElement>("#selection-toolbar");
  const canvasWorkarea = document.querySelector<HTMLElement>("#canvas-workarea");
  const undoButton = document.querySelector<HTMLButtonElement>("#undo");
  const redoButton = document.querySelector<HTMLButtonElement>("#redo");
  const snapToggle = document.querySelector<HTMLInputElement>("#snap-toggle");
  const zoomSlider = document.querySelector<HTMLInputElement>("#zoom-slider");
  const zoomValue = document.querySelector<HTMLElement>("#zoom-value");
  const colorPopover = document.querySelector<HTMLElement>("#color-popover");
  const positionPopover = document.querySelector<HTMLElement>("#position-popover");
  const stylePopover = document.querySelector<HTMLElement>("#style-popover");
  const textDialog = document.querySelector<HTMLDialogElement>("#text-dialog");
  const textValue = document.querySelector<HTMLTextAreaElement>("#text-edit-value");
  const assetInput = document.querySelector<HTMLInputElement>("#asset-file");

  if (!blocksPanel || !layersPanel || !assetsPanel || !toolbar || !canvasWorkarea || !undoButton || !redoButton
    || !snapToggle || !zoomSlider || !zoomValue || !colorPopover || !positionPopover || !stylePopover || !textDialog || !textValue || !assetInput) {
    throw new Error("Rkore studio controls could not be initialized.");
  }

  const blocks = editor.Blocks.render(undefined, { external: true });
  if (blocks) blocksPanel.replaceChildren(blocks);
  editor.on("load", () => {
    layersPanel.replaceChildren(editor.Layers.render());
  });

  document.querySelector<HTMLInputElement>("#template-search")?.addEventListener("input", (event) => {
    const query = (event.currentTarget as HTMLInputElement).value.trim().toLowerCase();
    document.querySelectorAll<HTMLButtonElement>(".template-card").forEach((card) => {
      card.hidden = !card.textContent?.toLowerCase().includes(query);
    });
  });
  document.querySelector<HTMLInputElement>("#element-search")?.addEventListener("input", (event) => {
    const query = (event.currentTarget as HTMLInputElement).value.trim().toLowerCase();
    blocksPanel.querySelectorAll<HTMLElement>(".gjs-block").forEach((block) => {
      block.hidden = !block.textContent?.toLowerCase().includes(query);
    });
  });

  const drawerNames: Record<string, string> = {
    templates: "Templates",
    elements: "Elements",
    text: "Text",
    assets: "Uploads & assets",
    tools: "Quick tools",
    layers: "Layers",
    code: "Code & inject",
    snippets: "Templates & snippets",
  };
  const closeDrawer = (): void => {
    document.querySelector(".studio-layout")?.classList.remove("drawer-open");
    document.querySelectorAll<HTMLButtonElement>("[data-drawer]").forEach((button) => {
      button.classList.remove("is-active");
      button.setAttribute("aria-expanded", "false");
    });
  };
  document.querySelectorAll<HTMLButtonElement>("[data-drawer]").forEach((button) => {
    button.addEventListener("click", () => {
      const drawer = document.querySelector<HTMLElement>(".studio-layout");
      const name = button.dataset.drawer;
      if (!drawer || !name) return;
      const samePanel = drawer.classList.contains("drawer-open") && button.classList.contains("is-active");
      closeDrawer();
      if (samePanel) return;
      drawer.classList.add("drawer-open");
      button.classList.add("is-active");
      button.setAttribute("aria-expanded", "true");
      document.querySelectorAll<HTMLElement>("[data-drawer-panel]").forEach((panel) => {
        panel.hidden = panel.dataset.drawerPanel !== name;
      });
      const title = document.querySelector<HTMLElement>("#drawer-title");
      if (title) title.textContent = drawerNames[name] ?? "Tools";
    });
  });
  document.querySelector<HTMLButtonElement>("#close-drawer")?.addEventListener("click", closeDrawer);
  document.querySelectorAll<HTMLButtonElement>("[data-open-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      const mode = button.dataset.openMode;
      if (mode) document.querySelector<HTMLButtonElement>(`[data-mode="${mode}"]`)?.click();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-template]").forEach((button) => {
    button.addEventListener("click", () => {
      const template = SITE_TEMPLATES[button.dataset.template ?? ""];
      if (!template) return;
      if (!window.confirm(`Replace the current canvas with the ${template.title} template?`)) return;
      editor.setComponents(template.markup);
      editor.setStyle(template.styles);
      const title = document.querySelector<HTMLInputElement>("#artboard-title");
      if (title) {
        title.value = template.title;
        try {
          localStorage.setItem(ARTBOARD_TITLE_KEY, template.title);
        } catch (error) {
          console.warn("Could not save the selected template title.", error);
        }
      }
      announce(`${template.title} template loaded.`);
    });
  });

  let pendingReplace: Component | undefined;
  let textEditTarget: Component | undefined;
  const selectionPopovers = [colorPopover, positionPopover, stylePopover];
  const closeSelectionPopovers = (): void => selectionPopovers.forEach((popover) => { popover.hidden = true; });
  toolbar.querySelectorAll<HTMLButtonElement>("[data-popover]").forEach((button) => {
    button.addEventListener("click", () => {
      const target = button.dataset.popover;
      const popover = target ? toolbar.querySelector<HTMLElement>(`#${target}`) : null;
      if (!popover) return;
      const opening = popover.hidden;
      closeSelectionPopovers();
      popover.hidden = !opening;
    });
  });

  const refreshSelection = (): void => {
    const component = editor.getSelected();
    toolbar.hidden = !component;
    if (!component) {
      closeSelectionPopovers();
      return;
    }
    toolbar.querySelectorAll<HTMLInputElement | HTMLSelectElement>("[data-selection-style]").forEach((input) => {
      const property = input.dataset.selectionStyle;
      if (property) {
        const value = property === "left" || property === "top"
          ? readCanvasPosition(component, property)
          : readStyle(component, property);
        input.value = value.replace(/px$/, "");
      }
    });
    const href = document.querySelector<HTMLInputElement>("#selection-href");
    if (href) href.value = String(component.getAttributes().href ?? "");
    const aspect = document.querySelector<HTMLInputElement>("#selection-aspect-lock");
    if (aspect) aspect.checked = Boolean(component.get("rkoreAspectLocked"));
    const locked = Boolean(component.get("rkoreLocked"));
    const lockButton = toolbar.querySelector<HTMLButtonElement>('[data-selection-action="lock"]');
    if (lockButton) {
      lockButton.textContent = locked ? "🔒" : "⌑";
      lockButton.title = locked ? "Unlock selection" : "Lock selection";
    }
    refreshColorControls();
    positionToolbar();
  };

  const positionToolbar = (): void => {
    const component = editor.getSelected();
    const frame = editor.Canvas.getFrameEl();
    const element = component?.getEl();
    if (!component || !element || toolbar.hidden || !frame?.isConnected) return;
    const frameRect = frame.getBoundingClientRect();
    const workareaRect = canvasWorkarea.getBoundingClientRect();
    const elementRect = element.getBoundingClientRect();
    const frameDocument = frame.contentDocument;
    const scaleX = frameDocument?.documentElement.clientWidth
      ? frameRect.width / frameDocument.documentElement.clientWidth
      : 1;
    const scaleY = frameDocument?.documentElement.clientHeight
      ? frameRect.height / frameDocument.documentElement.clientHeight
      : 1;
    const left = frameRect.left - workareaRect.left + elementRect.left * scaleX;
    const top = frameRect.top - workareaRect.top + elementRect.top * scaleY;
    const x = Math.max(8, Math.min(canvasWorkarea.clientWidth - toolbar.offsetWidth - 8, left));
    const y = Math.max(8, top - toolbar.offsetHeight - 8);
    toolbar.style.left = `${x}px`;
    toolbar.style.top = `${y}px`;
  };

  const refreshColorControls = (): void => {
    const component = editor.getSelected();
    const property = document.querySelector<HTMLSelectElement>("#selection-color-property")?.value ?? "background-color";
    const current = component ? readStyle(component, property) : "";
    const hex = colorToHex(current);
    const picker = document.querySelector<HTMLInputElement>("#selection-color-picker");
    const hexInput = document.querySelector<HTMLInputElement>("#selection-color-hex");
    const alphaInput = document.querySelector<HTMLInputElement>("#selection-color-alpha");
    if (picker) picker.value = hex;
    if (hexInput) hexInput.value = hex;
    document.querySelector<HTMLElement>("#selection-color-preview")?.style.setProperty("background-color", hex);
    if (alphaInput) {
      const alpha = current.match(/rgba\([^)]*,\s*([\d.]+)\s*\)/i);
      alphaInput.value = alpha ? String(Math.round(Number(alpha[1]) * 100)) : "100";
    }
  };

  const paletteHost = document.querySelector<HTMLElement>("#selection-color-swatches");
  const palette = readPalette();
  const renderPalette = (): void => {
    if (!paletteHost) return;
    paletteHost.replaceChildren();
    palette.forEach((color) => {
      const swatch = document.createElement("button");
      swatch.className = "color-swatch";
      swatch.type = "button";
      swatch.style.backgroundColor = color;
      swatch.title = color;
      swatch.setAttribute("aria-label", `Use ${color}`);
      swatch.addEventListener("click", () => setSelectionColor(color));
      paletteHost.append(swatch);
    });
  };
  renderPalette();

  function setSelectionColor(hex: string): void {
    const component = editor.getSelected();
    const property = document.querySelector<HTMLSelectElement>("#selection-color-property")?.value ?? "background-color";
    const alpha = Number(document.querySelector<HTMLInputElement>("#selection-color-alpha")?.value ?? 100) / 100;
    if (!component || !COLOR_PROPERTIES.has(property)) return;
    applyStyle(editor, component, property, alpha >= 1 ? hex : colorWithAlpha(hex, alpha));
    const picker = document.querySelector<HTMLInputElement>("#selection-color-picker");
    const hexInput = document.querySelector<HTMLInputElement>("#selection-color-hex");
    if (picker) picker.value = hex;
    if (hexInput) hexInput.value = hex;
    if (!palette.includes(hex)) palette.unshift(hex);
    palette.splice(12);
    try {
      localStorage.setItem(PALETTE_STORAGE_KEY, JSON.stringify(palette));
    } catch (error) {
      console.warn("Could not save the local Rkore color palette.", error);
    }
    renderPalette();
  }

  document.querySelector<HTMLSelectElement>("#selection-color-property")?.addEventListener("change", refreshColorControls);
  document.querySelector<HTMLInputElement>("#selection-color-picker")?.addEventListener("input", (event) => {
    setSelectionColor((event.currentTarget as HTMLInputElement).value);
  });
  document.querySelector<HTMLInputElement>("#selection-color-hex")?.addEventListener("change", (event) => {
    const hex = (event.currentTarget as HTMLInputElement).value.trim();
    if (/^#[\da-f]{6}$/i.test(hex)) setSelectionColor(hex);
  });
  document.querySelector<HTMLInputElement>("#selection-color-alpha")?.addEventListener("input", () => {
    const hex = document.querySelector<HTMLInputElement>("#selection-color-hex")?.value ?? "";
    if (/^#[\da-f]{6}$/i.test(hex)) setSelectionColor(hex);
  });

  toolbar.querySelectorAll<HTMLInputElement | HTMLSelectElement>("[data-selection-style]").forEach((input) => {
    const commit = (): void => {
      const component = editor.getSelected();
      const property = input.dataset.selectionStyle;
      if (!component || !property) return;
      let value = input.value.trim();
      if (input instanceof HTMLInputElement && input.type === "number") {
        const parsed = numericValue(value);
        if (parsed === undefined) {
          refreshSelection();
          return;
        }
        const limit = { ...(NUMERIC_LIMITS[property] ?? { min: 0, max: 100000 }) };
        const frameDocument = editor.Canvas.getFrameEl()?.contentDocument;
        if (property === "left" || property === "width") {
          const width = frameDocument?.documentElement.clientWidth;
          if (width) limit.max = Math.max(limit.min, width - (property === "left" ? 24 : 0));
        } else if (property === "top" || property === "height") {
          const height = frameDocument?.documentElement.clientHeight;
          if (height) limit.max = Math.max(limit.min, height - (property === "top" ? 24 : 0));
        }
        const clamped = Math.min(limit.max, Math.max(limit.min, parsed));
        input.value = String(clamped);
        value = `${clamped}px`;
      }
      if (!value) {
        if (input instanceof HTMLSelectElement) {
          const target = COMPONENT_STYLE_PROPERTIES.has(property) ? component : styleTarget(editor, component);
          target.removeStyle(property);
        }
        refreshSelection();
        return;
      }
      applyStyle(editor, component, property, value);
      refreshSelection();
    };
    input.addEventListener("change", commit);
    input.addEventListener("blur", refreshSelection);
  });

  document.querySelector<HTMLInputElement>("#selection-aspect-lock")?.addEventListener("change", (event) => {
    const component = editor.getSelected();
    if (!component) return;
    setAspectLock(editor, component, (event.currentTarget as HTMLInputElement).checked);
  });
  document.querySelector<HTMLInputElement>("#selection-href")?.addEventListener("change", (event) => {
    const component = editor.getSelected();
    if (!component) return;
    const href = (event.currentTarget as HTMLInputElement).value.trim();
    const attributes = { ...component.getAttributes() };
    if (href) attributes.href = href;
    else delete attributes.href;
    component.setAttributes(attributes);
  });
  toolbar.querySelectorAll<HTMLButtonElement>("[data-z-step]").forEach((button) => {
    button.addEventListener("click", () => {
      const component = editor.getSelected();
      const step = Number(button.dataset.zStep);
      if (!component || !Number.isFinite(step)) return;
      const current = Number.parseInt(readStyle(component, "z-index"), 10);
      applyStyle(editor, component, "z-index", String((Number.isFinite(current) ? current : 0) + step));
    });
  });

  const duplicateComponent = (component: Component): void => {
    const parent = component.parent() ?? editor.getWrapper();
    if (!parent) return;
    const duplicate = parent.components().add(component.clone());
    const style = duplicate.getStyle();
    const left = Number.parseFloat(String(style.left ?? "0"));
    const top = Number.parseFloat(String(style.top ?? "0"));
    duplicate.setStyle({
      left: `${(Number.isFinite(left) ? left : 0) + 24}px`,
      top: `${(Number.isFinite(top) ? top : 0) + 24}px`,
      position: "absolute",
    });
    editor.select(duplicate);
  };

  let insertionCount = 0;
  const addElement = (kind: string): void => {
    if (kind === "select") {
      closeSelectionPopovers();
      announce("Select an element directly on the artboard.");
      return;
    }
    if (kind === "image") {
      closeDrawer();
      document.querySelector<HTMLButtonElement>('[data-drawer="assets"]')?.click();
      assetInput.click();
      return;
    }
    const offset = (insertionCount++ % 8) * 18;
    const left = 48 + offset;
    const top = 48 + offset;
    const position = `position:absolute;left:${left}px;top:${top}px;`;
    const markup: Record<string, string> = {
      heading: `<h2 style="${position}min-width:24px;min-height:24px;color:#f5f5f5;font-size:48px;line-height:1.05">Your headline</h2>`,
      text: `<p style="${position}width:280px;min-width:24px;min-height:24px;color:#c5c5c8;font-size:16px;line-height:1.6">Add a little context to your page.</p>`,
      badge: `<span style="${position}display:inline-block;padding:6px 10px;border:1px solid #ef4444;border-radius:999px;color:#ff6b6b;font-size:12px;font-weight:700">NEW</span>`,
      rectangle: `<div aria-label="Rectangle shape" style="${position}width:160px;height:100px;min-width:24px;min-height:24px;border:1px solid #ef4444;border-radius:4px;background:#17171b"></div>`,
      circle: `<div aria-label="Circle shape" style="${position}width:112px;height:112px;min-width:24px;min-height:24px;border:1px solid #ef4444;border-radius:50%;background:#17171b"></div>`,
      triangle: `<div aria-label="Triangle shape" style="${position}width:120px;height:110px;min-width:24px;min-height:24px;clip-path:polygon(50% 0,0 100%,100% 100%);background:#ef4444"></div>`,
      line: `<hr style="${position}width:240px;height:2px;border:0;background:#ef4444">`,
      table: `<table style="${position}width:360px;border-collapse:collapse;color:#f4f4f5;background:#151519"><tbody><tr><th style="padding:10px;border:1px solid #45454c;text-align:left">Heading</th><th style="padding:10px;border:1px solid #45454c;text-align:left">Heading</th></tr><tr><td style="padding:10px;border:1px solid #45454c">Cell</td><td style="padding:10px;border:1px solid #45454c">Cell</td></tr><tr><td style="padding:10px;border:1px solid #45454c">Cell</td><td style="padding:10px;border:1px solid #45454c">Cell</td></tr></tbody></table>`,
      "image-frame": `<figure style="${position}width:280px;height:210px;min-width:24px;min-height:24px;margin:0;padding:8px;border:1px solid #45454c;border-radius:8px;background:#17171b"><img alt="Replace with a local image" src="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22264%22 height=%22170%22 viewBox=%220 0 264 170%22%3E%3Crect width=%22264%22 height=%22170%22 fill=%22%23111115%22/%3E%3Cpath d=%22M25 140l58-65 40 42 31-35 85 58%22 fill=%22none%22 stroke=%22%23ef4444%22 stroke-width=%226%22/%3E%3C/svg%3E" style="display:block;width:100%;height:160px;object-fit:cover;border-radius:4px"><figcaption style="padding:8px 2px;color:#aaaab1;font-size:12px">Image caption</figcaption></figure>`,
    };
    const content = markup[kind];
    if (!content) return;
    const [component] = editor.addComponents(content);
    if (component) editor.select(component);
  };

  toolbar.querySelectorAll<HTMLButtonElement>("[data-selection-action]").forEach((button) => {
    button.addEventListener("click", () => {
      const component = editor.getSelected();
      const action = button.dataset.selectionAction;
      if (!component || !action) return;
      if (action === "edit") {
        textEditTarget = component;
        textValue.value = component.getEl()?.textContent?.trim() ?? "";
        textDialog.showModal();
      } else if (action === "replace") {
        if (String(component.get("tagName")).toLowerCase() !== "img") {
          announce("Select an image element to replace its asset.", true);
          return;
        }
        pendingReplace = component;
        closeDrawer();
        document.querySelector<HTMLButtonElement>('[data-drawer="assets"]')?.click();
        assetInput.click();
      } else if (action === "duplicate") {
        duplicateComponent(component);
      } else if (action === "lock") {
        const locked = !Boolean(component.get("rkoreLocked"));
        component.set("rkoreLocked", locked);
        component.set("draggable", !locked);
        component.set("resizable", locked ? false : { ratioDefault: false, minDim: 24, unitWidth: "px", unitHeight: "px" });
        refreshSelection();
        announce(locked ? "Element locked." : "Element unlocked.");
      } else if (action === "delete") {
        component.remove();
      }
    });
  });

  document.querySelector<HTMLButtonElement>("#apply-text")?.addEventListener("click", (event) => {
    event.preventDefault();
    if (textEditTarget && !updateText(textEditTarget, textValue.value)) {
      announce("This element has no editable text node.", true);
      return;
    }
    textDialog.close();
    textEditTarget = undefined;
  });

  document.querySelectorAll<HTMLButtonElement>("[data-insert]").forEach((button) => {
    button.addEventListener("click", () => {
      const kind = button.dataset.insert;
      if (kind) addElement(kind);
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-quick-insert]").forEach((button) => {
    button.addEventListener("click", () => {
      const kind = button.dataset.quickInsert;
      if (kind) addElement(kind);
    });
  });

  assetsPanel.querySelector<HTMLInputElement>("#asset-file")?.addEventListener("change", async (event) => {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      announce("Choose an image file to add it to this local project.", true);
      input.value = "";
      pendingReplace = undefined;
      return;
    }
    if (file.size > 1_500_000) {
      announce("Choose an image under 1.5 MB so it can be stored locally.", true);
      input.value = "";
      pendingReplace = undefined;
      return;
    }
    try {
      const source = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.addEventListener("load", () => {
          if (typeof reader.result === "string") resolve(reader.result);
          else reject(new Error("The selected image could not be read."));
        });
        reader.addEventListener("error", () => reject(reader.error ?? new Error("The selected image could not be read.")));
        reader.readAsDataURL(file);
      });
      if (pendingReplace && editor.getSelected() === pendingReplace) {
        pendingReplace.addAttributes({ src: source, alt: file.name });
        editor.select(pendingReplace);
        pendingReplace = undefined;
        announce("Image replaced in this local project.");
      } else {
        const [image] = editor.addComponents({
          tagName: "img",
          attributes: { src: source, alt: file.name },
          style: { position: "absolute", left: "32px", top: "32px", width: "320px", height: "auto", "min-width": "24px", "min-height": "24px" },
        });
        if (image) editor.select(image);
        announce("Image added to this local project.");
      }
    } catch (error) {
      console.error("Could not add the selected local image.", error);
      announce("Image import failed.", true);
    } finally {
      input.value = "";
      pendingReplace = undefined;
    }
  });

  document.querySelectorAll<HTMLButtonElement>("[data-snippet]").forEach((button) => {
    button.addEventListener("click", () => {
      const snippet = button.dataset.snippet;
      if (!snippet) return;
      const [added] = editor.addComponents(snippet);
      if (added) editor.select(added);
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-device]").forEach((button) => {
    button.addEventListener("click", () => {
      const device = button.dataset.device;
      if (!device) return;
      editor.setDevice(device);
      document.querySelectorAll("[data-device]").forEach((item) => item.classList.toggle("is-active", item === button));
      updateArtboardSize();
    });
  });

  undoButton.addEventListener("click", () => editor.UndoManager.undo());
  redoButton.addEventListener("click", () => editor.UndoManager.redo());
  const refreshHistory = (): void => {
    undoButton.disabled = !editor.UndoManager.hasUndo();
    redoButton.disabled = !editor.UndoManager.hasRedo();
  };
  editor.on("update", refreshHistory);
  editor.on("undo", refreshHistory);
  editor.on("redo", refreshHistory);
  refreshHistory();

  document.querySelector<HTMLButtonElement>("#reset-canvas")?.addEventListener("click", () => {
    if (window.confirm("Reset this canvas to the Rkore starter? Your local changes will be replaced.")) resetCanvas(editor);
  });

  const zoomBy = (amount: number): void => {
    const zoom = Math.max(25, Math.min(100, editor.Canvas.getZoom() + amount));
    editor.Canvas.setZoom(zoom);
  };
  document.querySelector<HTMLButtonElement>("#zoom-out")?.addEventListener("click", () => zoomBy(-5));
  document.querySelector<HTMLButtonElement>("#zoom-in")?.addEventListener("click", () => zoomBy(5));
  zoomSlider.addEventListener("input", () => editor.Canvas.setZoom(Number(zoomSlider.value)));
  const refreshZoom = (): void => {
    const zoom = Math.round(editor.Canvas.getZoom());
    zoomValue.textContent = `${zoom}%`;
    zoomSlider.value = String(zoom);
  };
  editor.on("canvas:zoom", refreshZoom);
  refreshZoom();
  snapToggle.addEventListener("change", () => setSnapToGrid(editor, snapToggle.checked));

  document.querySelectorAll<HTMLButtonElement>("[data-artboard-action]").forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.artboardAction;
      const wrapper = editor.getWrapper();
      if (!wrapper || !action) return;
      if (action === "visibility") {
        canvasWorkarea.classList.toggle("artboard-muted");
        button.classList.toggle("is-active", canvasWorkarea.classList.contains("artboard-muted"));
      } else if (action === "lock") {
        const locked = button.dataset.locked !== "true";
        button.dataset.locked = String(locked);
        wrapper.components().forEach((component: Component) => component.onAll((item: Component) => {
          item.set("rkoreLocked", locked);
          item.set("draggable", !locked);
          item.set("resizable", locked ? false : { ratioDefault: false, minDim: 24, unitWidth: "px", unitHeight: "px" });
        }));
        button.classList.toggle("is-active", locked);
        button.title = locked ? "Unlock artboard" : "Lock artboard";
        announce(locked ? "Artboard locked." : "Artboard unlocked.");
      } else if (action === "duplicate") {
        const children = [...wrapper.components().models];
        children.forEach((component) => duplicateComponent(component));
        announce("Artboard content duplicated.");
      } else if (action === "delete" && window.confirm("Clear this artboard and restore the starter canvas?")) {
        resetCanvas(editor);
      }
    });
  });

  const titleInput = document.querySelector<HTMLInputElement>("#artboard-title");
  if (titleInput) {
    try {
      titleInput.value = localStorage.getItem(ARTBOARD_TITLE_KEY) ?? titleInput.value;
    } catch (error) {
      console.warn("Could not load the local artboard title.", error);
    }
    titleInput.addEventListener("change", () => {
      try {
        localStorage.setItem(ARTBOARD_TITLE_KEY, titleInput.value.trim() || "Untitled website");
      } catch (error) {
        console.warn("Could not save the local artboard title.", error);
      }
    });
  }

  const updateArtboardSize = (): void => {
    const frameDocument = editor.Canvas.getFrameEl()?.contentDocument;
    const size = frameDocument ? `${frameDocument.documentElement.clientWidth} × ${frameDocument.documentElement.clientHeight}` : "";
    const label = window.document.querySelector<HTMLElement>("#artboard-size");
    if (label && size !== "0 × 0") label.textContent = size;
  };
  editor.on("canvas:frame:load", updateArtboardSize);
  updateArtboardSize();
  const notesToggle = document.querySelector<HTMLButtonElement>("#notes-toggle");
  const notesPopover = document.querySelector<HTMLElement>("#notes-popover");
  const notes = document.querySelector<HTMLTextAreaElement>("#project-notes");
  if (notesToggle && notesPopover && notes) {
    try {
      notes.value = localStorage.getItem(NOTES_STORAGE_KEY) ?? "";
    } catch (error) {
      console.warn("Could not load local project notes.", error);
    }
    notesToggle.addEventListener("click", () => {
      notesPopover.hidden = !notesPopover.hidden;
      notesToggle.setAttribute("aria-expanded", String(!notesPopover.hidden));
    });
    notes.addEventListener("input", () => {
      try {
        localStorage.setItem(NOTES_STORAGE_KEY, notes.value);
      } catch (error) {
        announce("Notes could not be saved in local storage.", true);
      }
    });
  }

  const handleShortcut = (event: KeyboardEvent): void => {
    const target = event.target;
    const frameElement = editor.Canvas.getFrameEl()?.contentDocument?.defaultView?.Element;
    const isElement = target instanceof Element || Boolean(frameElement && target instanceof frameElement);
    const element = isElement ? target as Element : undefined;
    const isTyping = element?.matches("input, textarea, select, [contenteditable='true']") ?? false;
    if (!event.ctrlKey && !event.metaKey) return;
    const key = event.key.toLowerCase();
    if (isTyping && key !== "s" && key !== "enter") return;
    if (key === "z" && !event.shiftKey) {
      event.preventDefault();
      editor.UndoManager.undo();
    } else if (key === "y" || (key === "z" && event.shiftKey)) {
      event.preventDefault();
      editor.UndoManager.redo();
    } else if (key === "s") {
      event.preventDefault();
      const saved = saveProject(editor);
      announce(saved ? "Saved on this device." : "Save failed — local storage unavailable.", !saved);
    } else if (key === "r" && event.shiftKey) {
      event.preventDefault();
      if (window.confirm("Reset this canvas to the Rkore starter? Your local changes will be replaced.")) resetCanvas(editor);
    } else if (key === "enter") {
      document.querySelector<HTMLButtonElement>("#apply-code")?.click();
    }
  };
  window.addEventListener("keydown", handleShortcut);
  editor.on("canvas:frame:load", ({ window: frameWindow }) => {
    frameWindow.addEventListener("keydown", handleShortcut);
    frameWindow.addEventListener("resize", positionToolbar);
  });
  editor.on("component:selected", refreshSelection);
  editor.on("component:deselected", refreshSelection);
  editor.on("component:update", refreshSelection);
  editor.on("component:resize:end", refreshSelection);
  editor.on("component:drag:end", refreshSelection);
  editor.on("update", () => {
    refreshSelection();
    updateArtboardSize();
  });
  window.addEventListener("resize", positionToolbar);
  window.requestAnimationFrame(() => editor.refresh({ tools: true }));
  refreshSelection();
  updateArtboardSize();
}
