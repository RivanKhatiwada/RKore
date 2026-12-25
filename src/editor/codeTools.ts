import type { Editor } from "grapesjs";
import beautify from "js-beautify";
import { ensureCanvasComponentsSafe } from "./createEditor";
import type { ExportAdditions } from "../exporter/zipExporter";
import { buildBundle, buildPreviewHtml } from "../exporter/buildBundle";

const INJECTION_STORAGE_KEY = "rkore:code-injections:v1";

interface InjectionState {
  headEnabled: boolean;
  headMarkup: string;
  cssEnabled: boolean;
  customCss: string;
  scriptsEnabled: boolean;
  scripts: string;
}

const emptyInjectionState: InjectionState = {
  headEnabled: false,
  headMarkup: "",
  cssEnabled: false,
  customCss: "",
  scriptsEnabled: false,
  scripts: "",
};

function isInjectionState(value: unknown): value is InjectionState {
  if (!value || typeof value !== "object") return false;
  const state = value as Partial<InjectionState>;
  return typeof state.headEnabled === "boolean"
    && typeof state.headMarkup === "string"
    && typeof state.cssEnabled === "boolean"
    && typeof state.customCss === "string"
    && typeof state.scriptsEnabled === "boolean"
    && typeof state.scripts === "string";
}

function announce(message: string, isError = false): void {
  const status = document.querySelector<HTMLElement>("#save-status");
  if (status) status.textContent = message;
  document.querySelector(".project-status")?.classList.toggle("has-error", isError);
}

function loadInjections(): InjectionState {
  try {
    const saved = localStorage.getItem(INJECTION_STORAGE_KEY);
    if (!saved) return { ...emptyInjectionState };
    const parsed: unknown = JSON.parse(saved);
    return isInjectionState(parsed) ? parsed : { ...emptyInjectionState };
  } catch (error) {
    console.warn("Could not load local code injections.", error);
    return { ...emptyInjectionState };
  }
}

function validateCss(css: string): void {
  if (typeof CSSStyleSheet === "undefined" || !("replaceSync" in CSSStyleSheet.prototype)) return;
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);
}

function exportHeadMarkup(markup: string): string {
  const template = document.createElement("template");
  template.innerHTML = markup;
  const allowedElements = new Set(["link", "meta", "title"]);
  template.content.querySelectorAll("*").forEach((element) => {
    if (!allowedElements.has(element.tagName.toLowerCase())) {
      element.remove();
      return;
    }
    [...element.attributes].forEach((attribute) => {
      const name = attribute.name.toLowerCase();
      if (name.startsWith("on") || ((name === "href" || name === "src") && /^\s*javascript:/i.test(attribute.value))) {
        element.removeAttribute(attribute.name);
      }
    });
  });
  return template.innerHTML.trim();
}

export function initializeCodeTools(editor: Editor): () => ExportAdditions {
  const shell = document.querySelector<HTMLElement>(".studio-layout");
  const codeHtml = document.querySelector<HTMLTextAreaElement>("#code-html");
  const codeCss = document.querySelector<HTMLTextAreaElement>("#code-css");
  const codePane = document.querySelector<HTMLElement>("#code-pane");
  const previewFrame = document.querySelector<HTMLIFrameElement>("#preview-frame");
  const dialog = document.querySelector<HTMLDialogElement>("#injection-dialog");
  const openButton = document.querySelector<HTMLButtonElement>("#open-injections");
  const applyButton = document.querySelector<HTMLButtonElement>("#apply-code");
  const formatButton = document.querySelector<HTMLButtonElement>("#format-code");
  const revertButton = document.querySelector<HTMLButtonElement>("#revert-code");
  const saveInjectionsButton = document.querySelector<HTMLButtonElement>("#save-injections");
  const headEnabled = document.querySelector<HTMLInputElement>("#head-enabled");
  const headMarkup = document.querySelector<HTMLTextAreaElement>("#head-markup");
  const cssEnabled = document.querySelector<HTMLInputElement>("#injected-css-enabled");
  const customCss = document.querySelector<HTMLTextAreaElement>("#injected-css");
  const scriptsEnabled = document.querySelector<HTMLInputElement>("#scripts-enabled");
  const scripts = document.querySelector<HTMLTextAreaElement>("#injected-scripts");

  if (!shell || !codeHtml || !codeCss || !codePane || !previewFrame || !dialog || !openButton || !applyButton || !formatButton || !revertButton
    || !saveInjectionsButton || !headEnabled || !headMarkup || !cssEnabled || !customCss || !scriptsEnabled || !scripts) {
    throw new Error("Rkore live code tools could not be initialized.");
  }

  let codeIsDirty = false;
  let applyingCode = false;
  let syncTimer = 0;
  let previewTimer = 0;
  let previewGeneration = 0;
  let previewUrls: string[] = [];
  let retiredPreviewUrls: string[] = [];
  const revokeUrls = (urls: string[]): void => urls.forEach((url) => URL.revokeObjectURL(url));
  const unmountPreview = (): void => {
    previewGeneration += 1;
    previewFrame.onload = null;
    previewFrame.hidden = true;
    previewFrame.src = "about:blank";
    const urls = [...previewUrls, ...retiredPreviewUrls];
    previewUrls = [];
    retiredPreviewUrls = [];
    window.setTimeout(() => revokeUrls(urls), 0);
  };
  const renderPreview = (): void => {
    if (shell.dataset.mode !== "preview" && shell.dataset.mode !== "split") {
      unmountPreview();
      return;
    }
    const additions = getExportAdditions();
    const bundle = buildBundle(editor.getHtml(), editor.getCss() ?? "", additions);
    const previewHtml = buildPreviewHtml(bundle);
    const htmlUrl = URL.createObjectURL(new Blob([previewHtml], { type: "text/html" }));
    const urls = [htmlUrl];
    retiredPreviewUrls.push(...previewUrls);
    previewUrls = urls;
    const generation = ++previewGeneration;
    previewFrame.hidden = false;
    previewFrame.onload = () => {
      if (generation !== previewGeneration) return;
      revokeUrls(retiredPreviewUrls);
      retiredPreviewUrls = [];
      previewFrame.onload = null;
    };
    previewFrame.src = htmlUrl;
  };
  const schedulePreview = (): void => {
    window.clearTimeout(previewTimer);
    if (shell.dataset.mode !== "preview" && shell.dataset.mode !== "split") {
      unmountPreview();
      return;
    }
    previewTimer = window.setTimeout(renderPreview, 300);
  };
  const syncCodeFromCanvas = (): void => {
    if (codeIsDirty) return;
    codeHtml.value = beautify.html(editor.getHtml(), { indent_size: 2, max_preserve_newlines: 2, wrap_line_length: 100 });
    codeCss.value = beautify.css(editor.getCss() ?? "", { indent_size: 2, wrap_line_length: 100 });
  };
  const scheduleCodeSync = (): void => {
    if (codeIsDirty || applyingCode) return;
    window.clearTimeout(syncTimer);
    syncTimer = window.setTimeout(() => {
      syncCodeFromCanvas();
      schedulePreview();
    }, 180);
  };
  syncCodeFromCanvas();

  const modeButtons = document.querySelectorAll<HTMLButtonElement>("[data-mode]");
  modeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const mode = button.dataset.mode;
      if (!mode) return;
      if (codeIsDirty && mode !== "code") {
        const discard = window.confirm("Discard unapplied code edits and leave Code mode?");
        if (!discard) return;
        codeIsDirty = false;
      }
      if ((mode === "code" || mode === "split" || mode === "preview") && !codeIsDirty) syncCodeFromCanvas();
      shell.dataset.mode = mode;
      modeButtons.forEach((item) => {
        item.classList.toggle("is-active", item === button);
        item.setAttribute("aria-pressed", String(item === button));
      });
      if (mode === "preview" || mode === "split") schedulePreview();
      else unmountPreview();
      window.requestAnimationFrame(() => editor.refresh({ tools: true }));
    });
  });

  codeHtml.addEventListener("input", () => {
    codeIsDirty = true;
  });
  codeCss.addEventListener("input", () => {
    codeIsDirty = true;
  });
  formatButton.addEventListener("click", () => {
    codeHtml.value = beautify.html(codeHtml.value, { indent_size: 2, max_preserve_newlines: 2, wrap_line_length: 100 });
    codeCss.value = beautify.css(codeCss.value, { indent_size: 2, wrap_line_length: 100 });
    codeIsDirty = true;
  });
  window.addEventListener("beforeunload", (event) => {
    if (!codeIsDirty) return;
    event.preventDefault();
    event.returnValue = "";
  });
  editor.on("update", scheduleCodeSync);
  editor.on("undo", scheduleCodeSync);
  editor.on("redo", scheduleCodeSync);
  window.addEventListener("rkore:canvas-reset", () => {
    codeIsDirty = false;
    syncCodeFromCanvas();
    schedulePreview();
  });

  applyButton.addEventListener("click", () => {
    const markup = codeHtml.value;
    const css = codeCss.value;
    const previousProject = editor.getProjectData();
    try {
      validateCss(css);
      applyingCode = true;
      editor.setComponents(markup);
      editor.setStyle(css);
      editor.setDragMode("absolute");
      ensureCanvasComponentsSafe(editor);
      codeIsDirty = false;
      syncCodeFromCanvas();
      announce("Code applied to canvas.");
      schedulePreview();
    } catch (error) {
      try {
        editor.loadProjectData(previousProject);
        ensureCanvasComponentsSafe(editor);
      } catch (restoreError) {
        console.error("Could not restore the last valid canvas after a code parse error.", restoreError);
      }
      console.error("Could not apply the live code to the canvas.", error);
      announce("Code was not applied. The last valid canvas is still loaded.", true);
    } finally {
      applyingCode = false;
    }
  });
  revertButton.addEventListener("click", () => {
    codeIsDirty = false;
    syncCodeFromCanvas();
  });

  const injectionState = loadInjections();
  const getExportAdditions = (): ExportAdditions => ({
    headMarkup: injectionState.headEnabled ? exportHeadMarkup(injectionState.headMarkup) : "",
    customCss: injectionState.cssEnabled ? injectionState.customCss : "",
    scripts: injectionState.scriptsEnabled ? injectionState.scripts : "",
  });
  const populateInjectionForm = (): void => {
    headEnabled.checked = injectionState.headEnabled;
    headMarkup.value = injectionState.headMarkup;
    cssEnabled.checked = injectionState.cssEnabled;
    customCss.value = injectionState.customCss;
    scriptsEnabled.checked = injectionState.scriptsEnabled;
    scripts.value = injectionState.scripts;
    headMarkup.disabled = !headEnabled.checked;
    customCss.disabled = !cssEnabled.checked;
    scripts.disabled = !scriptsEnabled.checked;
  };

  const updateCanvasCss = (): void => {
    const frameDocument = editor.Canvas.getFrameEl()?.contentDocument;
    if (!frameDocument) return;
    frameDocument.getElementById("rkore-custom-css-preview")?.remove();
    if (!injectionState.cssEnabled || !injectionState.customCss.trim()) return;
    const style = frameDocument.createElement("style");
    style.id = "rkore-custom-css-preview";
    style.textContent = injectionState.customCss;
    frameDocument.head.append(style);
  };

  editor.on("canvas:frame:load", updateCanvasCss);
  populateInjectionForm();
  updateCanvasCss();
  openButton.addEventListener("click", () => {
    populateInjectionForm();
    dialog.showModal();
  });
  const syncInjectionToggle = (): void => {
    headMarkup.disabled = !headEnabled.checked;
    customCss.disabled = !cssEnabled.checked;
    scripts.disabled = !scriptsEnabled.checked;
  };
  headEnabled.addEventListener("change", syncInjectionToggle);
  cssEnabled.addEventListener("change", syncInjectionToggle);
  scriptsEnabled.addEventListener("change", syncInjectionToggle);

  saveInjectionsButton.addEventListener("click", (event) => {
    event.preventDefault();
    injectionState.headEnabled = headEnabled.checked;
    injectionState.headMarkup = headMarkup.value;
    injectionState.cssEnabled = cssEnabled.checked;
    injectionState.customCss = customCss.value;
    injectionState.scriptsEnabled = scriptsEnabled.checked;
    injectionState.scripts = scripts.value;
    try {
      localStorage.setItem(INJECTION_STORAGE_KEY, JSON.stringify(injectionState));
      updateCanvasCss();
      announce("Code injections saved locally.");
      schedulePreview();
      dialog.close();
    } catch (error) {
      console.error("Could not save local code injections.", error);
      announce("Code injection settings could not be saved.", true);
    }
  });

  return getExportAdditions;
}
