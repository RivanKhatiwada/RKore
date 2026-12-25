import grapesjs, { type Component, type Editor } from "grapesjs";
import "grapesjs/dist/css/grapes.min.css";
import "./theme.css";

const PROJECT_STORAGE_KEY = "rkore:editor-project:v1";
const MIN_COMPONENT_SIZE = 24;
export const starterMarkup = `<main class="page">
  <p class="eyebrow">A LOCAL-FIRST CANVAS</p>
  <h1>Make the web<br /><span>your own.</span></h1>
  <p class="intro">Design here. Keep your work local. Export a clean static site when you are ready.</p>
  <a class="action" href="#">Start creating <span aria-hidden="true">↗</span></a>
</main>`;
export const starterStyles = `
  * { box-sizing: border-box; }
  body { margin: 0; background: #09090b; color: #f3f0ed; font-family: Inter, ui-sans-serif, system-ui, sans-serif; }
  .page { min-height: 100vh; display: flex; flex-direction: column; align-items: flex-start; justify-content: center; padding: 10vw; }
  .eyebrow { color: #ef4444; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.18em; }
  h1 { margin: 1.25rem 0; font-size: clamp(3rem, 9vw, 7rem); line-height: 0.94; letter-spacing: -0.07em; }
  h1 span { color: #ef4444; }
  .intro { max-width: 32rem; color: #aaa5a1; font-size: 1.05rem; line-height: 1.7; }
  .action { display: inline-flex; gap: 1rem; margin-top: 1.5rem; padding: 0.9rem 1.1rem; color: #fff; background: #dc2626; text-decoration: none; font-weight: 700; }
`;

const resizerOptions = { ratioDefault: false, minDim: MIN_COMPONENT_SIZE, unitWidth: "px", unitHeight: "px" };
const editorOptions = new WeakMap<Editor, {
  snapToGrid: boolean;
  aspectLocked: WeakSet<Component>;
  onPersistenceStatus?: (status: "saved" | "error", error?: unknown) => void;
}>();
const containerTags = new Set(["article", "aside", "button", "div", "figure", "footer", "header", "iframe", "img", "main", "section"]);
const flowDragStarts = new WeakMap<Component, {
  rect: DOMRect;
  style: ReturnType<Component["getStyle"]>;
  offsetLeft: number;
  offsetTop: number;
  placeholder: HTMLElement;
}>();

function ensureComponentSafety(component: Component): void {
  component.set("resizable", resizerOptions);
  const tagName = String(component.get("tagName") ?? "").toLowerCase();
  if (containerTags.has(tagName)) {
    const style = component.getStyle();
    const safeStyle: Record<string, string> = {};
    if (!style["min-width"]) safeStyle["min-width"] = `${MIN_COMPONENT_SIZE}px`;
    if (!style["min-height"]) safeStyle["min-height"] = `${MIN_COMPONENT_SIZE}px`;
    const width = Number.parseFloat(String(style.width ?? ""));
    const height = Number.parseFloat(String(style.height ?? ""));
    if (Number.isFinite(width) && width < MIN_COMPONENT_SIZE) safeStyle.width = `${MIN_COMPONENT_SIZE}px`;
    if (Number.isFinite(height) && height < MIN_COMPONENT_SIZE) safeStyle.height = `${MIN_COMPONENT_SIZE}px`;
    if (Object.keys(safeStyle).length) component.setStyle(safeStyle);
  }

  const style = component.getStyle();
  const element = component.getEl();
  const computed = element?.nodeType === 1
    ? element.ownerDocument.defaultView?.getComputedStyle(element)
    : undefined;
  if (style.position === "absolute" || computed?.position === "absolute") {
    const leftText = String(style.left ?? "");
    const topText = String(style.top ?? "");
    const leftIsPercent = leftText.trim().endsWith("%");
    const topIsPercent = topText.trim().endsWith("%");
    const left = Number.parseFloat(leftText && !leftIsPercent ? leftText : String(computed?.left ?? ""));
    const top = Number.parseFloat(topText && !topIsPercent ? topText : String(computed?.top ?? ""));
    const maxLeft = getCanvasLimit(component, "x");
    const maxTop = getCanvasLimit(component, "y");
    const position: Record<string, string> = {};
    if (style.position !== "absolute") position.position = "absolute";
    if (!leftIsPercent) position.left = `${Math.min(maxLeft, Math.max(0, Number.isFinite(left) ? left : 0))}px`;
    if (!topIsPercent) position.top = `${Math.min(maxTop, Math.max(0, Number.isFinite(top) ? top : 0))}px`;
    if (Object.keys(position).length) component.setStyle(position);
  }

  component.components().forEach(enableResize);
}

function enableResize(component: Component): void {
  ensureComponentSafety(component);
}

function getCanvasLimit(component: Component, axis: "x" | "y"): number {
  const document = component.getEl()?.ownerDocument;
  const size = axis === "x" ? document?.documentElement.clientWidth : document?.documentElement.clientHeight;
  return size ? Math.max(0, size - MIN_COMPONENT_SIZE) : 100000;
}

function snapComponent(component: Component, gridSize: number): void {
  const style = component.getStyle();
  const snapped = { ...style };

  for (const property of ["left", "top"] as const) {
    const raw = style[property];
    const value = typeof raw === "string" ? Number.parseFloat(raw) : Number.NaN;
    if (Number.isFinite(value)) {
      const axis = property === "left" ? "x" : "y";
      const max = getCanvasLimit(component, axis);
      snapped[property] = `${Math.min(max, Math.max(0, Math.round(value / gridSize) * gridSize))}px`;
    }
  }

  component.setStyle(snapped);
}

export function createEditor(
  container: HTMLElement,
  onPersistenceStatus?: (status: "saved" | "error", error?: unknown) => void,
): Editor {
  const editor = grapesjs.init({
    container,
    height: "100%",
    width: "auto",
    fromElement: false,
    storageManager: false,
    telemetry: false,
    cssIcons: "",
    panels: { defaults: [] },
    deviceManager: {
      devices: [
        { name: "Desktop", width: null },
        { name: "Tablet", width: "768px", widthMedia: "768px" },
        { name: "Mobile", width: "390px", widthMedia: "390px" },
      ],
    },
    dragMode: "absolute",
    showDevices: false,
    components: starterMarkup,
    style: starterStyles,
  });

  const options = { snapToGrid: false };
  editorOptions.set(editor, {
    ...options,
    aspectLocked: new WeakSet<Component>(),
    onPersistenceStatus,
  });
  editor.setDragMode("absolute");

  editor.Blocks.add("rkore-heading", {
    label: "Heading",
    category: "Text",
    select: true,
    content: '<h2 style="width:340px;color:#f5f5f5;font-size:48px;line-height:1.05">Your headline</h2>',
  });
  editor.Blocks.add("rkore-text", {
    label: "Text",
    category: "Text",
    select: true,
    content: '<p style="width:280px;color:#c5c5c8;font-size:16px;line-height:1.6">Add a little context to your page.</p>',
  });
  editor.Blocks.add("rkore-button", {
    label: "Button",
    category: "Essentials",
    select: true,
    content: '<a href="#" style="padding:12px 18px;background:#ef4444;color:#fff;text-decoration:none;font-weight:700">Explore</a>',
  });
  editor.Blocks.add("rkore-card", {
    label: "Card",
    category: "Layout",
    select: true,
    content: '<article style="width:280px;min-width:240px;min-height:160px;padding:24px;border:1px solid #3a3a42;border-radius:8px;background:#17171b;color:#f5f5f5;box-shadow:0 12px 30px #0007"><h3>Card title</h3><p style="color:#c4c4ca">A flexible starting point.</p></article>',
  });
  editor.Blocks.add("rkore-frame", {
    label: "Frame",
    category: "Layout",
    select: true,
    content: '<section style="min-width:320px;min-height:220px;padding:22px;border:1px solid #35353c;border-radius:4px;background:#111115;color:#f5f5f5"><h2>Frame</h2><p style="color:#aaa">Drop content into this area.</p></section>',
  });
  editor.Blocks.add("rkore-image", {
    label: "Image",
    category: "Media",
    select: true,
    content: '<img alt="Local image placeholder" src="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22240%22 height=%22160%22 viewBox=%220 0 240 160%22%3E%3Crect width=%22240%22 height=%22160%22 fill=%22%2317171b%22/%3E%3Cpath d=%22M35 125l52-58 34 36 27-27 57 49%22 fill=%22none%22 stroke=%22%23ef4444%22 stroke-width=%226%22/%3E%3C/svg%3E" style="width:240px;height:160px;object-fit:cover;border-radius:4px">',
  });
  editor.Blocks.add("rkore-divider", {
    label: "Divider",
    category: "Shapes",
    select: true,
    content: '<hr style="width:220px;height:2px;border:0;background:#ef4444">',
  });
  editor.Blocks.add("rkore-badge", {
    label: "Badge",
    category: "Shapes",
    select: true,
    content: '<span style="display:inline-block;padding:6px 10px;border:1px solid #ef4444;border-radius:999px;color:#ff6b6b;font-size:12px;font-weight:700">NEW</span>',
  });
  editor.Blocks.add("rkore-rectangle", {
    label: "Rectangle",
    category: "Shapes",
    select: true,
    content: '<div aria-label="Rectangle shape" style="width:160px;height:100px;min-width:24px;min-height:24px;border:1px solid #ef4444;border-radius:4px;background:#17171b"></div>',
  });
  editor.Blocks.add("rkore-circle", {
    label: "Circle",
    category: "Shapes",
    select: true,
    content: '<div aria-label="Circle shape" style="width:112px;height:112px;min-width:24px;min-height:24px;border:1px solid #ef4444;border-radius:50%;background:#17171b"></div>',
  });
  editor.Blocks.add("rkore-triangle", {
    label: "Triangle",
    category: "Shapes",
    select: true,
    content: '<div aria-label="Triangle shape" style="width:120px;height:110px;min-width:24px;min-height:24px;clip-path:polygon(50% 0,0 100%,100% 100%);background:#ef4444"></div>',
  });
  editor.Blocks.add("rkore-table", {
    label: "Table",
    category: "Tables",
    select: true,
    content: '<table style="width:360px;border-collapse:collapse;color:#f4f4f5;background:#151519"><tbody><tr><th style="padding:10px;border:1px solid #45454c;text-align:left">Heading</th><th style="padding:10px;border:1px solid #45454c;text-align:left">Heading</th></tr><tr><td style="padding:10px;border:1px solid #45454c">Cell</td><td style="padding:10px;border:1px solid #45454c">Cell</td></tr><tr><td style="padding:10px;border:1px solid #45454c">Cell</td><td style="padding:10px;border:1px solid #45454c">Cell</td></tr></tbody></table>',
  });
  editor.Blocks.add("rkore-image-frame", {
    label: "Image frame",
    category: "Media",
    select: true,
    content: '<figure style="width:280px;height:210px;min-width:24px;min-height:24px;margin:0;padding:8px;border:1px solid #45454c;border-radius:8px;background:#17171b"><img alt="Replace with a local image" src="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22264%22 height=%22170%22 viewBox=%220 0 264 170%22%3E%3Crect width=%22264%22 height=%22170%22 fill=%22%23111115%22/%3E%3Cpath d=%22M25 140l58-65 40 42 31-35 85 58%22 fill=%22none%22 stroke=%22%23ef4444%22 stroke-width=%226%22/%3E%3C/svg%3E" style="display:block;width:100%;height:160px;object-fit:cover;border-radius:4px"><figcaption style="padding:8px 2px;color:#aaaab1;font-size:12px">Image caption</figcaption></figure>',
  });

  const wrapper = editor.getWrapper();
  wrapper?.components().forEach(enableResize);
  editor.on("component:add", (component) => enableResize(component));
  editor.on("component:resize:init", (options) => {
    const aspectLocked = editorOptions.get(editor)?.aspectLocked.has(options.component)
      || Boolean(options.component.get("rkoreAspectLocked"));
    options.resizable = { ...resizerOptions, ratioDefault: aspectLocked };
  });
  editor.on("component:drag:start", ({ target }) => {
    if (!target) return;
    const element = target.getEl();
    const view = element?.ownerDocument.defaultView;
    if (!element || element.nodeType !== 1 || !view) return;
    const computed = view.getComputedStyle(element);
    if (computed.position === "absolute" || computed.position === "fixed") return;
    const style = { ...target.getStyle() };
    const rect = element.getBoundingClientRect();
    let parent = target.parent();
    while (parent) {
      const parentElement = parent.getEl();
      if (parentElement?.nodeType === 1) {
        const parentPosition = view.getComputedStyle(parentElement).position;
        if (parentPosition === "relative" || parentPosition === "absolute") {
          if (parent.getStyle().position !== parentPosition) {
            parent.setStyle({ position: parentPosition });
          }
          break;
        }
      }
      parent = parent.parent();
    }
    const placeholder = element.cloneNode(false) as HTMLElement;
    placeholder.removeAttribute("id");
    placeholder.removeAttribute("tabindex");
    placeholder.removeAttribute("src");
    placeholder.removeAttribute("srcset");
    placeholder.setAttribute("aria-hidden", "true");
    placeholder.dataset.rkoreDragPlaceholder = "";
    placeholder.style.cssText = "";
    [
      "display",
      "box-sizing",
      "margin",
      "padding",
      "border",
      "flex",
      "flex-basis",
      "flex-grow",
      "flex-shrink",
      "align-self",
      "justify-self",
      "order",
      "grid-area",
      "grid-column",
      "grid-row",
      "vertical-align",
      "float",
      "clear",
    ].forEach((property) => {
      const value = computed.getPropertyValue(property);
      if (value) placeholder.style.setProperty(property, value, "important");
    });
    const width = Number.parseFloat(computed.width);
    const height = Number.parseFloat(computed.height);
    const placeholderWidth = `${Number.isFinite(width) && width > 0 ? width : rect.width}px`;
    const placeholderHeight = `${Number.isFinite(height) && height > 0 ? height : rect.height}px`;
    placeholder.style.setProperty("position", "static", "important");
    placeholder.style.setProperty("width", placeholderWidth, "important");
    placeholder.style.setProperty("height", placeholderHeight, "important");
    placeholder.style.setProperty("min-width", placeholderWidth, "important");
    placeholder.style.setProperty("min-height", placeholderHeight, "important");
    placeholder.style.setProperty("visibility", "hidden", "important");
    placeholder.style.setProperty("opacity", "0", "important");
    placeholder.style.setProperty("pointer-events", "none", "important");
    placeholder.style.setProperty("transform", "none", "important");
    placeholder.style.setProperty("left", "auto", "important");
    placeholder.style.setProperty("right", "auto", "important");
    placeholder.style.setProperty("top", "auto", "important");
    placeholder.style.setProperty("bottom", "auto", "important");
    const parseOffset = (value: string): number => {
      const offset = Number.parseFloat(value);
      return Number.isFinite(offset) ? offset : 0;
    };
    flowDragStarts.set(target, {
      rect,
      style,
      offsetLeft: parseOffset(computed.left),
      offsetTop: parseOffset(computed.top),
      placeholder,
    });
  });
  editor.on("component:drag", ({ target }) => {
    if (!target) return;
    const dragStart = flowDragStarts.get(target);
    const element = target.getEl();
    if (!dragStart || !element) return;
    if (!dragStart.placeholder.isConnected && element.parentNode) {
      element.parentNode.insertBefore(dragStart.placeholder, element);
    }
  });
  editor.on("block:drag:stop", (component) => {
    if (!component) return;
    requestAnimationFrame(() => {
      const element = component.getEl();
      if (!element) return;
      const style = component.getStyle();
      const width = element.ownerDocument.documentElement.clientWidth;
      const height = element.ownerDocument.documentElement.clientHeight;
      const left = Number.isFinite(element.offsetLeft)
        ? Math.min(Math.max(0, width - MIN_COMPONENT_SIZE), Math.max(0, element.offsetLeft))
        : 0;
      const top = Number.isFinite(element.offsetTop)
        ? Math.min(Math.max(0, height - MIN_COMPONENT_SIZE), Math.max(0, element.offsetTop))
        : 0;
      component.setStyle({
        ...style,
        position: "absolute",
        left: `${left}px`,
        top: `${top}px`,
      });
    });
  });

  editor.on("component:drag:end", ({ target }) => {
    if (!target) return;
    const dragStart = flowDragStarts.get(target);
    flowDragStarts.delete(target);
    requestAnimationFrame(() => {
      const element = target.getEl();
      if (!element) {
        dragStart?.placeholder.remove();
        return;
      }
      if (dragStart) {
        const rect = element.getBoundingClientRect();
        const originLeft = dragStart.rect.left - dragStart.offsetLeft;
        const originTop = dragStart.rect.top - dragStart.offsetTop;
        const desiredLeft = options.snapToGrid ? Math.round(rect.left / 8) * 8 : rect.left;
        const desiredTop = options.snapToGrid ? Math.round(rect.top / 8) * 8 : rect.top;
        target.setStyle({
          ...dragStart.style,
          position: "relative",
          left: `${desiredLeft - originLeft}px`,
          top: `${desiredTop - originTop}px`,
        });
        dragStart.placeholder.remove();
      } else if (options.snapToGrid) {
        snapComponent(target, 8);
      }
    });
  });

  let savedProject: string | null;
  try {
    savedProject = localStorage.getItem(PROJECT_STORAGE_KEY);
  } catch (error) {
    onPersistenceStatus?.("error", error);
    savedProject = null;
  }
  if (savedProject) {
    try {
      editor.loadProjectData(JSON.parse(savedProject) as ReturnType<Editor["getProjectData"]>);
      editor.getWrapper()?.components().forEach(enableResize);
    } catch (error) {
      editor.destroy();
      throw new Error("Could not restore the saved Rkore canvas from local storage.", { cause: error });
    }
  }

  editor.on("update", () => {
    saveProject(editor);
  });

  return editor;
}

export function setSnapToGrid(editor: Editor, enabled: boolean): void {
  const options = editorOptions.get(editor);
  if (options) options.snapToGrid = enabled;
}

export function setAspectLock(editor: Editor, component: Component, enabled: boolean): void {
  const options = editorOptions.get(editor);
  if (!options) return;
  if (enabled) options.aspectLocked.add(component);
  else options.aspectLocked.delete(component);
  component.set("rkoreAspectLocked", enabled);
  component.set("resizable", { ...resizerOptions, ratioDefault: enabled });
}

export function ensureCanvasComponentsSafe(editor: Editor): void {
  editor.getWrapper()?.components().forEach(ensureComponentSafety);
}

export function saveProject(editor: Editor): boolean {
  try {
    localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(editor.getProjectData()));
    editorOptions.get(editor)?.onPersistenceStatus?.("saved");
    return true;
  } catch (error) {
    console.error("Could not save the Rkore canvas to local storage.", error);
    editorOptions.get(editor)?.onPersistenceStatus?.("error", error);
    return false;
  }
}

export function resetCanvas(editor: Editor): void {
  editor.setComponents(starterMarkup);
  editor.setStyle(starterStyles);
  window.dispatchEvent(new CustomEvent("rkore:canvas-reset"));
}
