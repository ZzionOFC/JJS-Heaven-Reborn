const ARQUIVOS_TAGS = [
  { mae: "Audios", filhas: ["Voicelines", "musics", { arquivo: "limbusm", nome: "Limbus Musics" }, { arquivo: "jjkm", nome: "JJK Musics" }] },
  { mae: "Meshes", filhas: ["mesh", { arquivo: "vfxmeshes", nome: "VFX Meshes" }] },
  { mae: "JJS", filhas: ["chars", "emotes", "taunts", "items", { arquivo: "jjsmeshes", nome: "JJS Meshes" }] },
  { mae: "Decals", filhas: ["decals", { arquivo: "part", nome: "Particles" }] },
  { mae: "Bleach", filhas: ["quincys"] },
  { mae: "JJK", filhas: [{ arquivo: "jjkweapons", nome: "Weapons" }, { arquivo: "jjktechniques", nome: "Techniques" }, { arquivo: "jjkm", nome: "JJK Musics" }] },
  {
    mae: "SFX",
    filhas: [
      { arquivo: "sfx", nome: "ALL SFX" },
      { arquivo: "heavy-general-impacts", nome: "Impacts" },
      { arquivo: "windup-cast-and-energy", nome: "Windup, Casts and Energy" },
      { arquivo: "jjk-sound-effects-cursed-energy", nome: "JJK SFX" },
      { arquivo: "weapons-and-blades", nome: "Weapons" },
      { arquivo: "gore-and-body", nome: "Gore" },
      { arquivo: "ice-sfx", nome: "Ice SFX" },
      { arquivo: "wind-and-movement", nome: "Movement" },
      { arquivo: "magic-and-sci-fi", nome: "Magic & Sci-Fi" },
      { arquivo: "materials-and-environment", nome: "Environment" },
      { arquivo: "firearms", nome: "Firearms" }
    ]
  }
];

const SENHA_ADMIN = "admin123";
const STORAGE_KEYS = {
  tutorial: "jjs_tutorial_seen",

    colors: "jjs_saved_colors",
  notepad: "jjs_notepad_data"
};

const dom = {
  conteudo: document.getElementById("conteudo"),
  campoPesquisa: document.getElementById("campoPesquisa"),
  btnToggle: document.getElementById("btnToggle"),
  menu: document.getElementById("menu"),
  historyBar: document.getElementById("history-bar"),
  btnTop: document.getElementById("btnTop"),
  btnBottom: document.getElementById("btnBottom"),
  btnExportJSON: document.getElementById("btnExportJSON"),
  btnAddCategory: document.getElementById("btnAddCategory"),
  btnFullscreen: document.getElementById("btnFullscreen"),
  btnTema: document.getElementById("btnTema"),
  btnInstall: document.getElementById("btnInstall"),
  tagsContainer: document.getElementById("tagsContainer"),
  childTagsContainer: document.getElementById("childTagsContainer")
};

const state = {
  audioCtx: null,
  pasteListenerColorPicker: null,
  dadosAtuais: [],
  isCodesAtual: false,
  history: [],
  linkOriginalAtual: "",
  logsAtuais: [],
  presetsAtuais: [],
  modoAdminAtivo: false,
  catEditandoId: null,
  itemEditandoId: null,
  promptDeInstalacao: null,
  categoriasFechadas: new Set()
};

function lerJSONStorage(chave, fallback) {
  try {
    const raw = localStorage.getItem(chave);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function salvarJSONStorage(chave, valor) {
  localStorage.setItem(chave, JSON.stringify(valor));
}

function limparListenersTemporarios() {
  if (state.pasteListenerColorPicker) {
    window.removeEventListener("paste", state.pasteListenerColorPicker);
    state.pasteListenerColorPicker = null;
  }
  if (dom.childTagsContainer) {
    dom.childTagsContainer.classList.add("hidden");
  }
  document.body.classList.remove("focus-mode-active");
}

function atualizarBotoesAtivos(btn) {
  document.querySelectorAll("nav button").forEach((b) => b.classList.remove("ativo"));
  document.querySelectorAll(".tag-pill").forEach((p) => p.classList.remove("active"));
  if (btn) btn.classList.add("ativo");
}

function feedbackTemporario(el, textoTemp, usarHtml = false, ms = 1000) {
  const original = usarHtml ? el.innerHTML : el.textContent;
  el.classList.add("btnClicado");
  if (usarHtml) el.innerHTML = textoTemp;
  else el.textContent = textoTemp;

  setTimeout(() => {
    el.classList.remove("btnClicado");
    if (usarHtml) el.innerHTML = original;
    else el.textContent = original;
  }, ms);
}

function extrairListaRGB(texto) {
  if (!texto) return [];
  const regex = /\b(?:2[0-4]\d|25[0-5]|[01]?\d\d?)\s*,\s*(?:2[0-4]\d|25[0-5]|[01]?\d\d?)\s*,\s*(?:2[0-4]\d|25[0-5]|[01]?\d\d?)\b/g;
  const matches = texto.match(regex);
  return matches ? matches.map((m) => m.replace(/\s+/g, "")) : [];
}

function extrairNumerosRGB(val) {
  if (!val) return "";
  let str = Array.isArray(val) ? val[0] : val;
  if (typeof str !== "string") str = String(str);
  return str.replace(/rgba?\((.*?)\)/gi, "$1").trim();
}

function construirGradienteCSS(rgbs, direcao = "to top") {
  if (!rgbs.length) return "#111";
  if (rgbs.length === 1) return `rgb(${rgbs[0]})`;
  return `linear-gradient(${direcao}, ${rgbs.map((c) => `rgb(${c})`).join(", ")})`;
}

function chaveCategoria(tipo, nome) {
  return `${tipo}:${nome || ""}`;
}

function alternarCategoria(chave, container, indicador) {
  const vaiFechar = !state.categoriasFechadas.has(chave);
  if (vaiFechar) state.categoriasFechadas.add(chave);
  else state.categoriasFechadas.delete(chave);

  if (container) container.classList.toggle("hidden", vaiFechar);
  if (indicador) indicador.textContent = vaiFechar ? "▸" : "▾";
}

function criarCabecalhoCategoria(chave, tituloTexto, corRgb, opcoes = {}) {
  const h2 = document.createElement("h2");
  h2.className = "cat-header collapsible-cat";
  h2.style.cursor = "pointer";
  h2.style.userSelect = "none";

  const fechada = state.categoriasFechadas.has(chave);

  const left = document.createElement("span");
  left.style.cssText = "display: inline-flex; align-items: center; gap: 8px;";

  const seta = document.createElement("span");
  seta.className = "cat-toggle-icon";
  seta.textContent = fechada ? "▸" : "▾";

  const titulo = document.createElement("span");
  titulo.textContent = tituloTexto;

  left.append(seta, titulo);
  h2.appendChild(left);

  if (corRgb) {
    h2.style.color = `rgb(${corRgb})`;
    h2.style.borderBottomColor = `rgb(${corRgb})`;
  }

  if (opcoes.adminHtml) {
    const right = document.createElement("span");
    right.innerHTML = opcoes.adminHtml;
    right.style.cssText = "color:#ff9800; font-size:14px; font-weight:normal; float:right; display:flex; align-items:center;";
    right.addEventListener("click", (e) => e.stopPropagation());
    h2.appendChild(right);
  }

  h2.addEventListener("click", () => {
    alternarCategoria(chave, opcoes.corpo, seta);
  });

  return { h2, fechada };
}

function verificarTutorial() {
  if (!localStorage.getItem(STORAGE_KEYS.tutorial)) {
    const modal = document.getElementById("tutorialModal");
    if (modal) modal.classList.remove("hidden");
  }
}

function fecharTutorial() {
  const modal = document.getElementById("tutorialModal");
  if (modal) modal.classList.add("hidden");
  localStorage.setItem(STORAGE_KEYS.tutorial, "true");
}

function tocarSomClique() {
  try {
    if (!state.audioCtx) {
      state.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (state.audioCtx.state === "suspended") {
      state.audioCtx.resume();
    }

    const osc = state.audioCtx.createOscillator();
    const gainNode = state.audioCtx.createGain();

    osc.type = "square";
    osc.frequency.setValueAtTime(350, state.audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(80, state.audioCtx.currentTime + 0.03);

    gainNode.gain.setValueAtTime(0.08, state.audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, state.audioCtx.currentTime + 0.03);

    osc.connect(gainNode);
    gainNode.connect(state.audioCtx.destination);

    osc.start();
    osc.stop(state.audioCtx.currentTime + 0.03);
  } catch {}
}

async function copiarTexto(texto) {
  if (!texto) return false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(texto);
    } else {
      const textarea = document.createElement("textarea");
      textarea.value = texto;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
    }
    tocarSomClique();
    updateHistory(texto);
    return true;
  } catch (err) {
    console.error("Erro ao copiar texto: ", err);
    return false;
  }
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden && state.audioCtx?.state === "running") {
    state.audioCtx.suspend();
  }
});

if (dom.btnToggle) {
  dom.btnToggle.addEventListener("click", () => dom.menu.classList.toggle("hidden"));
}

if (dom.btnFullscreen) {
  dom.btnFullscreen.addEventListener("click", () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  });
}

let scrollTicking = false;
function atualizarBotoesScroll() {
  if (document.body.classList.contains("focus-mode-active")) return;

  const scrollTop = window.scrollY || document.documentElement.scrollTop;
  const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;

  if (scrollHeight <= 10) {
    dom.btnTop.style.display = "none";
    dom.btnBottom.style.display = "none";
    return;
  }

  const scrollPercent = Math.min(100, Math.max(0, (scrollTop / scrollHeight) * 100));
  const isLightMode = document.body.classList.contains("light-mode");
  const corFundoBarra = isLightMode ? "rgba(204,204,204,0.9)" : "rgba(51,51,51,0.85)";
  const progressoConic = `conic-gradient(#4caf50 ${scrollPercent}%, ${corFundoBarra} ${scrollPercent}%)`;

  if (scrollPercent >= 50) {
    dom.btnTop.style.display = "flex";
    dom.btnTop.style.background = progressoConic;
    dom.btnBottom.style.display = "none";
  } else {
    dom.btnBottom.style.display = "flex";
    dom.btnBottom.style.background = progressoConic;
    dom.btnTop.style.display = "none";
  }
}

window.addEventListener(
  "scroll",
  () => {
    if (!scrollTicking) {
      window.requestAnimationFrame(() => {
        atualizarBotoesScroll();
        scrollTicking = false;
      });
      scrollTicking = true;
    }
  },
  { passive: true }
);

function renderizarHistorico() {
  if (state.history.length === 0) {
    dom.historyBar.innerHTML = "Recent: None";
    return;
  }
  dom.historyBar.innerHTML =
    "Recent: " +
    state.history
      .map((h) => `<span style="margin:0 5px; cursor:pointer; color:#ffff00" onclick="copiarTexto('${h}')">${h}</span>`)
      .join("|");
}

function updateHistory(val) {
  if (!state.history.includes(val)) {
    state.history.unshift(val);
    if (state.history.length > 3) state.history.pop();
  }
  renderizarHistorico();
}

function renderizarTools(btn) {
  limparListenersTemporarios();
  atualizarBotoesAtivos(btn);

  let savedGradients = lerJSONStorage(STORAGE_KEYS.gradients, []);

  dom.conteudo.innerHTML = `
    <div class="tools-container">
      <div class="tool-card">
        <h3 style="color: #4caf50;">Interval Calculator</h3>
        <p style="font-size: 12px; color: #aaa; margin-bottom: 15px;">Calculate the difference in seconds between two points (decimals supported).</p>
        <div style="display: flex; gap: 10px; margin-bottom: 15px; flex-wrap: wrap;">
          <input type="number" id="intervalStart" step="0.01" placeholder="Start value (e.g. 10.5)" style="flex: 1; min-width: 140px;">
          <input type="number" id="intervalEnd" step="0.01" placeholder="End value (e.g. 25.2)" style="flex: 1; min-width: 140px;">
        </div>
        <button id="btnCalcInterval" class="action-btn" style="width: 100%; background: #2e7d32; border-color: #4caf50;">Calculate Interval</button>
        <div id="intervalResult" style="margin-top: 15px; font-size: 18px; font-weight: bold; text-align: center; color: #ffff7e; min-height: 25px;"></div>
      </div>

      <div class="tool-card">
        <h3 style="color: #ff9800;">Custom Char Color Generator</h3>
        <p style="font-size: 12px; color: #aaa; margin-bottom: 15px;">Generate a colored name for your character block.</p>
        <input type="text" id="fontInputText" placeholder="Enter your text here..." style="width: 100%; margin-bottom: 15px;">
        <div class="tool-box" style="display: flex; justify-content: center; margin-bottom: 15px;">
          <div id="fontColorPicker"></div>
        </div>
        <div class="tool-box" style="margin-bottom: 15px; text-align: center;">
          <span style="font-size: 12px; color: #aaa; display: block; margin-bottom: 5px; text-transform: uppercase;">Preview:</span>
          <div id="fontPreviewText" style="font-size: 18px; font-weight: bold;">Your Text Here</div>
        </div>
        <div style="display: flex; gap: 10px; flex-wrap: wrap;">
          <input type="text" id="fontOutputCode" readonly style="flex: 1; min-width: 180px; color: #4caf50; font-family: monospace;">
          <button id="btnCopyFont" class="action-btn">Copy Tag</button>
        </div>
      </div>

      <div class="tool-card">
        <h3 style="color: #00bcd4;">RGB Gradient Generator</h3>
        <p style="font-size: 12px; color: #aaa; margin-bottom: 15px;">
          Write RGB colors (e.g. 255,0,0) on separate lines or spaces. First colors stay at bottom and last colors at top.
        </p>
        <textarea id="gradientRgbInput" rows="4" placeholder="255,0,0&#10;0,255,0&#10;0,0,255" style="width: 100%; font-family: monospace; resize: vertical; margin-bottom: 15px;"></textarea>
        <div style="text-align: center; margin-bottom: 15px;">
          <span style="font-size: 12px; color: #aaa; display: block; margin-bottom: 8px; text-transform: uppercase; font-weight: bold;">Square Preview</span>
          <div id="gradientSquarePreview" class="gradient-preview-square"></div>
        </div>
        <div style="display: flex; gap: 10px; margin-bottom: 15px; flex-wrap: wrap;">
          <button id="btnCopyGradient" class="action-btn" style="flex: 1; min-width: 140px;">Copy Gradient</button>
          <button id="btnSaveGradient" class="action-btn" style="flex: 1; min-width: 140px; background: #2e7d32; border-color: #4caf50;">Save Gradient</button>
        </div>
        <div style="border-top: 1px solid rgba(255,255,255,0.1); padding-top: 15px; margin-top: 15px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
            <span style="font-size: 13px; text-transform: uppercase; font-weight: bold; color: #ccc;">Saved Gradients</span>
            <button id="btnClearGradients" style="background: transparent; border: 1px solid #444; color: #aaa; cursor: pointer; padding: 4px 10px; font-size: 11px; border-radius: 4px;">Clear All</button>
          </div>
          <div id="saved-gradients-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 10px;"></div>
        </div>
      </div>
    </div>
  `;

  document.getElementById("btnCalcInterval").addEventListener("click", () => {
    const start = parseFloat(document.getElementById("intervalStart").value.replace(",", "."));
    const end = parseFloat(document.getElementById("intervalEnd").value.replace(",", "."));
    const resultDiv = document.getElementById("intervalResult");

    if (Number.isNaN(start) || Number.isNaN(end)) {
      resultDiv.textContent = "Please enter valid numbers!";
      resultDiv.style.color = "#f44336";
    } else {
      const diff = Math.abs(end - start);
      resultDiv.textContent = `Result: ${diff.toFixed(2)} seconds`;
      resultDiv.style.color = document.body.classList.contains("light-mode") ? "#2e7d32" : "#ffff7e";
    }
  });

  const pickerContainer = document.getElementById("fontColorPicker");
  pickerContainer.innerHTML = "";

  const fontPicker = new iro.ColorPicker("#fontColorPicker", {
    width: 150,
    color: "#ff0000",
    borderWidth: 1,
    borderColor: "#333"
  });

  const fontInputText = document.getElementById("fontInputText");
  const fontPreviewText = document.getElementById("fontPreviewText");
  const fontOutputCode = document.getElementById("fontOutputCode");
  const btnCopyFont = document.getElementById("btnCopyFont");

  const updateFontGenerator = () => {
    const hex = fontPicker.color ? fontPicker.color.hexString : "#ff0000";
    const text = fontInputText.value || "JJS HEAVEN";
    fontPreviewText.textContent = text;
    fontPreviewText.style.color = hex;
    fontOutputCode.value = `<font color="${hex}">${text}</font>`;
  };

  fontPicker.on("color:change", updateFontGenerator);
  fontInputText.addEventListener("input", updateFontGenerator);
  updateFontGenerator();

  btnCopyFont.addEventListener("click", async () => {
    if (await copiarTexto(fontOutputCode.value)) {
      btnCopyFont.style.background = "#2e7d32";
      btnCopyFont.style.color = "#fff";
      btnCopyFont.style.borderColor = "#4caf50";
      feedbackTemporario(btnCopyFont, "Copied!");
      setTimeout(() => {
        btnCopyFont.style.background = "";
        btnCopyFont.style.color = "";
        btnCopyFont.style.borderColor = "";
      }, 1000);
    }
  });

  const gradientRgbInput = document.getElementById("gradientRgbInput");
  const gradientSquarePreview = document.getElementById("gradientSquarePreview");
  const btnCopyGradient = document.getElementById("btnCopyGradient");
  const btnSaveGradient = document.getElementById("btnSaveGradient");
  const btnClearGradients = document.getElementById("btnClearGradients");
  const savedGradientsGrid = document.getElementById("saved-gradients-grid");

  const atualizarSquareGradient = () => {
    const rgbs = extrairListaRGB(gradientRgbInput.value);
    gradientSquarePreview.style.background = construirGradienteCSS(rgbs, "to top");
    gradientSquarePreview.style.borderStyle = rgbs.length === 0 ? "dashed" : "solid";
  };

  gradientRgbInput.addEventListener("input", atualizarSquareGradient);
  atualizarSquareGradient();

  btnCopyGradient.addEventListener("click", async () => {
    const rgbs = extrairListaRGB(gradientRgbInput.value);
    if (!rgbs.length) return;
    if (await copiarTexto(rgbs.join(" "))) {
      btnCopyGradient.style.background = "#2e7d32";
      btnCopyGradient.style.color = "#fff";
      feedbackTemporario(btnCopyGradient, "Copied!");
      setTimeout(() => {
        btnCopyGradient.style.background = "";
        btnCopyGradient.style.color = "";
      }, 1000);
    }
  });

  function renderizarSavedGradients() {
    savedGradientsGrid.innerHTML = "";
    if (!savedGradients.length) {
      savedGradientsGrid.innerHTML = "<p style='color:#888; grid-column: 1 / -1; font-size:12px;'>No gradients saved yet.</p>";
      return;
    }

    const fragment = document.createDocumentFragment();
    savedGradients.forEach((gradStr, index) => {
      const rgbs = gradStr.split(" ");
      const card = document.createElement("div");
      card.className = "gradient-card";
      card.style.background = construirGradienteCSS(rgbs, "to top");
      card.textContent = gradStr;

      card.onclick = async () => {
        await copiarTexto(gradStr);
        feedbackTemporario(card, "Copied!");
      };

      card.oncontextmenu = (e) => {
        e.preventDefault();
        savedGradients.splice(index, 1);
        salvarJSONStorage(STORAGE_KEYS.gradients, savedGradients);
        renderizarSavedGradients();
      };
      fragment.appendChild(card);
    });
    savedGradientsGrid.appendChild(fragment);
  }

  renderizarSavedGradients();

  btnSaveGradient.onclick = () => {
    const rgbs = extrairListaRGB(gradientRgbInput.value);
    if (!rgbs.length) return;
    const gradStr = rgbs.join(" ");

    if (!savedGradients.includes(gradStr)) {
      savedGradients.push(gradStr);
      salvarJSONStorage(STORAGE_KEYS.gradients, savedGradients);
      renderizarSavedGradients();
      feedbackTemporario(btnSaveGradient, "Saved!");
    } else {
      feedbackTemporario(btnSaveGradient, "Exists!");
    }
  };

  btnClearGradients.onclick = () => {
    if (confirm("Are you sure you want to delete all saved gradients?")) {
      savedGradients = [];
      localStorage.removeItem(STORAGE_KEYS.gradients);
      renderizarSavedGradients();
    }
  };
}

function renderizarColorPicker(btn) {
  limparListenersTemporarios();
  atualizarBotoesAtivos(btn);

  let savedColors = lerJSONStorage(STORAGE_KEYS.colors, []);

  dom.conteudo.innerHTML = `
<div style="text-align:center; padding:15px; display:flex; flex-direction:column; align-items:center; max-width: 480px; margin: 0 auto;">
    <h2 style="margin-bottom: 20px; font-size: 20px; letter-spacing: 1px;">Color Studio & Picker</h2>
    <div id="color-picker-container" style="display:flex; justify-content:center; margin-bottom:20px; background: rgba(0,0,0,0.2); padding: 15px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.05);"></div>
    <div style="display:flex; gap:10px; width:100%; justify-content:center; margin-bottom:15px;">
      <input type="text" id="hex" placeholder="HEX" style="flex:1; padding:10px; background:#141414; color:#ffffff; border:1px solid #333; text-align:center; font-weight:bold; border-radius: 4px; box-sizing:border-box;">
      <input type="text" id="rgb" placeholder="RGB" style="flex:1; padding:10px; background:#141414; color:#ffffff; border:1px solid #333; text-align:center; font-weight:bold; border-radius: 4px; box-sizing:border-box;">
    </div>
    <div style="display:flex; gap:10px; width:100%; margin-bottom:15px;">
      <input type="text" id="colorNameInput" placeholder="Custom color name (optional)..." style="flex:1; padding:10px; background:#141414; color:#ffffff; border:1px solid #333; text-align:center; font-weight:bold; border-radius: 4px; box-sizing:border-box;">
      <button id="btnSaveColor" class="action-btn" style="padding: 0 20px; border-radius: 4px; font-weight: bold; cursor: pointer;">Save Color</button>
    </div>
    <div style="width:100%; padding:15px; border:1px dashed rgba(255,255,255,0.15); background:#161616; border-radius:6px; margin-bottom:15px; box-sizing:border-box;">
      <h3 style="margin-top:0; font-size:13px; text-transform: uppercase; letter-spacing: 1px; color: #aaa; margin-bottom: 6px; border:none;">📷 Extract from Image</h3>
      <p style="font-size:11px; color:#888; margin-bottom:12px;">Paste an image anywhere (Ctrl+V) or upload below:</p>
      <input type="file" id="imageInput" accept="image/*" style="width:100%; font-size:11px; margin-bottom:10px; color:#aaa; padding: 6px; background: #111; border: 1px solid #333; border-radius: 4px;">
      <div id="imgCanvasWrapper" style="position:relative; width:100%; display:none; touch-action:none; overflow:hidden; border:1px solid #333; border-radius:4px; box-shadow: 0 4px 10px rgba(0,0,0,0.4);">
        <canvas id="imgCanvas" style="width:100%; height:auto; display:block; cursor:crosshair;"></canvas>
        <div id="pickerDot" style="position:absolute; width:14px; height:14px; border:2px solid #fff; border-radius:50%; box-shadow:0 0 6px #000; pointer-events:none; transform:translate(-50%, -50%); display:none;"></div>
      </div>
      <div id="extractedColorDisplay" style="margin-top:10px; padding:8px; font-size:11px; font-weight:bold; border-radius:4px; display:none; text-align:center; text-shadow:0 1px 2px rgba(0,0,0,0.8);"></div>
    </div>
    <div style="width:100%; padding:12px; border:1px solid rgba(255,255,255,0.08); background:#161616; border-radius:6px; margin-bottom:25px; box-sizing:border-box; box-shadow: 0 4px 12px rgba(0,0,0,0.3);">
      <h3 style="margin-top:0; font-size:12px; text-transform: uppercase; letter-spacing: 1px; color: #aaa; margin-bottom: 10px; border:none; text-align: left;">✨ Texture Previews</h3>
      <div id="texturePreviews" style="display:grid; grid-template-columns: repeat(3, 1fr); gap:10px; margin-top:0;">
        <div style="position:relative; width:100%; aspect-ratio:1; border-radius:4px; overflow:hidden; border:1px solid rgba(255,255,255,0.15); background:#fff;">
          <img src="grass.png" style="width:100%; height:100%; object-fit:cover; position:absolute; top:0; left:0; filter: grayscale(100%);">
          <div id="preview-grass" style="width:100%; height:100%; position:absolute; top:0; left:0; mix-blend-mode: multiply;"></div>
          <span style="position:absolute; bottom:5px; left:5px; font-size:10px; font-weight:bold; color:#fff; text-shadow:0 1px 2px #000; z-index:2;">Grass</span>
        </div>
        <div style="position:relative; width:100%; aspect-ratio:1; border-radius:4px; overflow:hidden; border:1px solid rgba(255,255,255,0.15); background:#fff;">
          <img src="wood.png" style="width:100%; height:100%; object-fit:cover; position:absolute; top:0; left:0; filter: grayscale(100%);">
          <div id="preview-wood" style="width:100%; height:100%; position:absolute; top:0; left:0; mix-blend-mode: multiply;"></div>
          <span style="position:absolute; bottom:5px; left:5px; font-size:10px; font-weight:bold; color:#fff; text-shadow:0 1px 2px #000; z-index:2;">Wood</span>
        </div>
        <div style="position:relative; width:100%; aspect-ratio:1; border-radius:4px; overflow:hidden; border:1px solid rgba(255,255,255,0.15); background:#fff;">
          <img src="woodb.png" style="width:100%; height:100%; object-fit:cover; position:absolute; top:0; left:0; filter: grayscale(100%);">
          <div id="preview-woodb" style="width:100%; height:100%; position:absolute; top:0; left:0; mix-blend-mode: multiply;"></div>
          <span style="position:absolute; bottom:5px; left:5px; font-size:10px; font-weight:bold; color:#fff; text-shadow:0 1px 2px #000; z-index:2;">Wood B</span>
        </div>
      </div>
    </div>
    <div style="width: 100%; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 8px; margin-bottom: 15px;">
      <h2 style="border: none; margin: 0; padding: 0; font-size: 15px; text-transform: uppercase; letter-spacing: 1px; color: #ccc;">Saved Colors</h2>
      <button id="btnClearColors" style="background: transparent; border: 1px solid #444; color: #aaa; cursor: pointer; padding: 4px 10px; font-size: 11px; border-radius: 4px; transition: all 0.2s;">Clear All</button>
    </div>
    <div id="saved-colors-grid" class="presets-grid" style="width: 100%;"></div>
</div>`;

  const hex = document.getElementById("hex");
  const rgb = document.getElementById("rgb");
  const colorNameInput = document.getElementById("colorNameInput");
  const btnSaveColor = document.getElementById("btnSaveColor");
  const btnClearColors = document.getElementById("btnClearColors");
  const savedColorsGrid = document.getElementById("saved-colors-grid");

  const pickerContainer = document.getElementById("color-picker-container");
  pickerContainer.innerHTML = "";

  const colorPicker = new iro.ColorPicker("#color-picker-container", {
    width: 190,
    color: "#ffffff",
    borderWidth: 1,
    borderColor: "#333"
  });

  const previews = [
    document.getElementById("preview-grass"),
    document.getElementById("preview-wood"),
    document.getElementById("preview-woodb")
  ];

  const updateInputs = (color) => {
    const hVal = color.hexString.toUpperCase();
    const rVal = `${color.rgb.r},${color.rgb.g},${color.rgb.b}`;

    if (document.activeElement !== hex) hex.value = hVal;
    if (document.activeElement !== rgb) rgb.value = rVal;

    hex.style.color = hVal;
    rgb.style.color = hVal;

    const rgbStyle = `rgb(${rVal})`;
    previews.forEach((p) => {
      if (p) p.style.backgroundColor = rgbStyle;
    });
  };

  updateInputs(colorPicker.color);
  colorPicker.on("color:change", updateInputs);

  hex.addEventListener("input", (e) => {
    let val = e.target.value.trim();
    if (val && !val.startsWith("#")) val = "#" + val;
    if (/^#([0-9A-F]{3}){1,2}$/i.test(val)) colorPicker.color.set(val);
  });

  rgb.addEventListener("input", (e) => {
    const parts = e.target.value.trim().split(",").map((n) => parseInt(n.trim(), 10));
    if (parts.length === 3 && parts.every((n) => !Number.isNaN(n) && n >= 0 && n <= 255)) {
      colorPicker.color.set({ r: parts[0], g: parts[1], b: parts[2] });
    }
  });

  [hex, rgb].forEach((el) => {
    el.ondblclick = async () => {
      el.select();
      await copiarTexto(el.value);
      const bgOriginal = el.style.background;
      const corOriginal = el.style.color;
      el.style.background = "#2e7d32";
      el.style.color = "#ffffff";
      setTimeout(() => {
        el.style.background = bgOriginal;
        el.style.color = corOriginal;
      }, 500);
    };
  });

  function renderizarFavoritos() {
    savedColorsGrid.innerHTML = "";
    if (!savedColors.length) {
      savedColorsGrid.innerHTML = "<p style='color:#888; grid-column: 1 / -1; font-size:13px; text-align:left;'>No colors saved yet.</p>";
      return;
    }

    const fragment = document.createDocumentFragment();
    savedColors.forEach((cor, index) => {
      const corValue = typeof cor === "string" ? cor : cor.value;
      const corName = typeof cor === "string" ? cor : cor.name;

      const card = document.createElement("div");
      card.className = "preset-card";
      card.style.backgroundColor =
        corValue.includes(",") && !corValue.startsWith("rgb") && !corValue.startsWith("#") ? `rgb(${corValue})` : corValue;
      card.style.borderRadius = "4px";
      card.textContent = corName;

      card.onclick = async () => {
        await copiarTexto(corValue);
        feedbackTemporario(card, "Copied!");
      };

      card.oncontextmenu = (e) => {
        e.preventDefault();
        savedColors.splice(index, 1);
        salvarJSONStorage(STORAGE_KEYS.colors, savedColors);
        renderizarFavoritos();
      };
      fragment.appendChild(card);
    });
    savedColorsGrid.appendChild(fragment);
  }

  renderizarFavoritos();

  btnSaveColor.onclick = () => {
    const currentColor = rgb.value;
    const customName = colorNameInput.value.trim() || currentColor;
    const isDuplicate = savedColors.some((c) => {
      const cVal = typeof c === "string" ? c : c.value;
      const cName = typeof c === "string" ? c : c.name;
      return cVal === currentColor && cName === customName;
    });

    if (!isDuplicate) {
      savedColors.push({ value: currentColor, name: customName });
      salvarJSONStorage(STORAGE_KEYS.colors, savedColors);
      renderizarFavoritos();
      colorNameInput.value = "";
      feedbackTemporario(btnSaveColor, "Saved!");
    } else {
      feedbackTemporario(btnSaveColor, "Exists!");
    }
  };

  btnClearColors.onclick = () => {
    if (confirm("Are you sure you want to delete all saved colors?")) {
      savedColors = [];
      localStorage.removeItem(STORAGE_KEYS.colors);
      renderizarFavoritos();
    }
  };

  const imageInput = document.getElementById("imageInput");
  const imgCanvasWrapper = document.getElementById("imgCanvasWrapper");
  const imgCanvas = document.getElementById("imgCanvas");
  const pickerDot = document.getElementById("pickerDot");
  const extractedColorDisplay = document.getElementById("extractedColorDisplay");
  const ctx = imgCanvas.getContext("2d");
  const canvasImage = new Image();

  state.pasteListenerColorPicker = (e) => {
    if (!document.getElementById("imgCanvas")) {
      window.removeEventListener("paste", state.pasteListenerColorPicker);
      state.pasteListenerColorPicker = null;
      return;
    }
    const itens = (e.clipboardData || e.originalEvent.clipboardData).items;
    for (const index in itens) {
      const item = itens[index];
      if (item.kind === "file" && item.type.includes("image")) {
        carregarImagemNaCanvas(item.getAsFile());
        break;
      }
    }
  };
  window.addEventListener("paste", state.pasteListenerColorPicker);

  imageInput.addEventListener("change", (e) => {
    if (e.target.files?.[0]) carregarImagemNaCanvas(e.target.files[0]);
  });

  function carregarImagemNaCanvas(file) {
    const url = URL.createObjectURL(file);
    canvasImage.onload = () => {
      imgCanvasWrapper.style.display = "block";
      extractedColorDisplay.style.display = "block";
      imgCanvas.width = canvasImage.width;
      imgCanvas.height = canvasImage.height;
      ctx.drawImage(canvasImage, 0, 0);
      URL.revokeObjectURL(url);
    };
    canvasImage.src = url;
  }

  let isDraggingCanvas = false;
  let rafCanvasId = null;

  const extrairCorDaCanvas = (e) => {
    const rect = imgCanvas.getBoundingClientRect();
    const xVisivel = Math.max(0, Math.min(e.clientX - rect.left, rect.width - 1));
    const yVisivel = Math.max(0, Math.min(e.clientY - rect.top, rect.height - 1));

    pickerDot.style.display = "block";
    pickerDot.style.left = `${xVisivel}px`;
    pickerDot.style.top = `${yVisivel}px`;

    const xInterno = Math.floor(xVisivel * (imgCanvas.width / rect.width));
    const yInterno = Math.floor(yVisivel * (imgCanvas.height / rect.height));
    const pixel = ctx.getImageData(xInterno, yInterno, 1, 1).data;

    colorPicker.color.set({ r: pixel[0], g: pixel[1], b: pixel[2] });
    const rgbStr = `${pixel[0]},${pixel[1]},${pixel[2]}`;
    extractedColorDisplay.style.backgroundColor = `rgb(${rgbStr})`;
    extractedColorDisplay.textContent = `Selected: ${rgbStr}`;
  };

  const extrairCorThrottled = (e) => {
    if (rafCanvasId) cancelAnimationFrame(rafCanvasId);
    rafCanvasId = requestAnimationFrame(() => extrairCorDaCanvas(e));
  };

  imgCanvas.addEventListener("pointerdown", (e) => {
    isDraggingCanvas = true;
    imgCanvas.setPointerCapture(e.pointerId);
    extrairCorDaCanvas(e);
  });
  imgCanvas.addEventListener("pointermove", (e) => {
    if (isDraggingCanvas) extrairCorThrottled(e);
  });
  imgCanvas.addEventListener("pointerup", (e) => {
    isDraggingCanvas = false;
    imgCanvas.releasePointerCapture(e.pointerId);
  });
}

function carregarPresets(url, btn) {
  limparListenersTemporarios();
  atualizarBotoesAtivos(btn);
  state.linkOriginalAtual = url;
  dom.conteudo.innerHTML = '<div class="status-msg">Loading presets...</div>';

  fetch(url)
    .then((res) => {
      if (!res.ok) throw new Error("404");
      return res.json();
    })
    .then((data) => {
      state.presetsAtuais = data;
      renderizarPresets(state.presetsAtuais, "");
    })
    .catch(() => {
      dom.conteudo.innerHTML = '<div class="status-msg" style="color:red;">Error loading presets.</div>';
    });
}

function extrairCoresItemPreset(item) {
  const rawRgb = item.rgb || item.color || item;
  const nameVal = item.name || (typeof rawRgb === "string" ? rawRgb : "Unnamed");
  const arrayColors = [];

  if (Array.isArray(item.colors)) {
    arrayColors.push(...item.colors.map((c) => extrairNumerosRGB(c)));
  } else if (item.rgb1) {
    arrayColors.push(extrairNumerosRGB(item.rgb1));
    if (item.rgb2) arrayColors.push(extrairNumerosRGB(item.rgb2));
  } else {
    arrayColors.push(extrairNumerosRGB(rawRgb));
  }

  return { nameVal, arrayColors };
}

function renderizarPresets(data, termo) {
  dom.conteudo.innerHTML = "";

  const grupos = [];
  let grupoAtual = { cat: "JJS Buildings Colors", color: null, items: [] };
  let primeiraCategoriaEncontrada = false;
  let mcatAtual = "_default_";
  const mcatColors = {};

  data.forEach((item) => {
    if (item.cat) {
      if (!primeiraCategoriaEncontrada && grupoAtual.items.length === 0) {
        grupoAtual.cat = item.cat;
        grupoAtual.color = item.color || item.rgb || null;
      } else {
        grupos.push(grupoAtual);
        grupoAtual = { cat: item.cat, color: item.color || item.rgb || null, items: [] };
      }
      primeiraCategoriaEncontrada = true;
      mcatAtual = "_default_";
    } else {
      if (item.mcat !== undefined) {
        mcatAtual = item.mcat || "_default_";
        if (item.color || item.rgb) mcatColors[mcatAtual] = item.color || item.rgb;
        if (!item.name && !item.rgb && !item.colors) return;
      }
      grupoAtual.items.push({ ...item, _appliedMcat: mcatAtual });
    }
  });
  grupos.push(grupoAtual);

  const termoBusca = termo.toLowerCase();

  grupos.forEach((grupo) => {
    const itensFiltrados = grupo.items.filter((item) => {
      const { nameVal, arrayColors } = extrairCoresItemPreset(item);
      const mcatVal = item._appliedMcat || "";
      const copyText = arrayColors.join(" ALT ");
      return (
        nameVal.toLowerCase().includes(termoBusca) ||
        copyText.toLowerCase().includes(termoBusca) ||
        mcatVal.toLowerCase().includes(termoBusca)
      );
    });

    if (!itensFiltrados.length) return;

    const catColor = grupo.color ? extrairNumerosRGB(grupo.color) : "";
    const corpoCat = document.createElement("div");
    corpoCat.className = "cat-body";

    const chave = chaveCategoria("preset", grupo.cat);
    const { h2, fechada } = criarCabecalhoCategoria(chave, grupo.cat, catColor, { corpo: corpoCat });
    if (fechada) corpoCat.classList.add("hidden");

    const mcats = { _default_: [] };
    itensFiltrados.forEach((item) => {
      const m = item._appliedMcat || "_default_";
      if (!mcats[m]) mcats[m] = [];
      mcats[m].push(item);
    });

    const orderedKeys = ["_default_", ...Object.keys(mcats).filter((k) => k !== "_default_")];

    orderedKeys.forEach((mcatName) => {
      const itemsInMcat = mcats[mcatName];
      if (!itemsInMcat.length) return;

      if (mcatName !== "_default_") {
        const h3 = document.createElement("h3");
        h3.className = "mcat-title";
        h3.textContent = mcatName;
        const currentMcatColor = mcatColors[mcatName] ? extrairNumerosRGB(mcatColors[mcatName]) : catColor;
        if (currentMcatColor) {
          h3.style.color = `rgb(${currentMcatColor})`;
          h3.style.borderBottomColor = `rgb(${currentMcatColor})`;
        }
        corpoCat.appendChild(h3);
      }

      const grid = document.createElement("div");
      grid.className = "presets-grid";

      itemsInMcat.forEach((item) => {
        const { nameVal, arrayColors } = extrairCoresItemPreset(item);
        const copyText = arrayColors.join(" ");
        const card = document.createElement("div");
        card.className = "preset-card";

        if (arrayColors.length > 1) {
          card.style.background = construirGradienteCSS(arrayColors, "90deg");
        } else if (arrayColors.length === 1) {
          card.style.backgroundColor = `rgb(${arrayColors[0]})`;
        }

        card.textContent = nameVal;
        card.onclick = async () => {
          await copiarTexto(copyText);
          feedbackTemporario(card, "Copied!");
        };
        grid.appendChild(card);
      });

      corpoCat.appendChild(grid);
    });

    dom.conteudo.append(h2, corpoCat);
  });
}

function obterUrlsTodosJSONs() {
  const urls = ["json/dados.json"];
  const vistos = new Set(urls);
  const excluirArquivos = new Set(["chars", "codes"]);

  const registrarTag = (entry) => {
    const arquivo =
      typeof entry === "object" && entry !== null ? entry.arquivo : entry;
    if (!arquivo || excluirArquivos.has(arquivo)) return;

    const url = `tags/${arquivo}.json`;
    if (!vistos.has(url)) {
      vistos.add(url);
      urls.push(url);
    }
  };

  (ARQUIVOS_TAGS || []).forEach((tagItem) => {
    if (typeof tagItem === "object" && tagItem !== null && Array.isArray(tagItem.filhas)) {
      tagItem.filhas.forEach(registrarTag);
    } else {
      registrarTag(tagItem);
    }
  });

  return urls;
}

function carregarTodosDados(btn) {
  limparListenersTemporarios();
  state.linkOriginalAtual = "json/dados.json";
  document.querySelectorAll("nav button").forEach((b) => b.classList.remove("ativo"));

  if (btn) {
    document.querySelectorAll(".tag-pill").forEach((p) => p.classList.remove("active"));
    btn.classList.add("ativo");
  }

  dom.conteudo.innerHTML = '<div class="status-msg">Loading all data...</div>';

  const urls = obterUrlsTodosJSONs();

  Promise.allSettled(
    urls.map((url) =>
      fetch(url).then((res) => {
        if (!res.ok) throw new Error(`404: ${url}`);
        return res.json();
      })
    )
  ).then((resultados) => {
    const combinado = [];
    let algumSucesso = false;

    resultados.forEach((res) => {
      if (res.status === "fulfilled" && Array.isArray(res.value)) {
        algumSucesso = true;
        combinado.push(...res.value);
      }
    });

    if (!algumSucesso) {
      dom.conteudo.innerHTML = '<div class="status-msg" style="color:red;">Error loading data.</div>';
      return;
    }

    let contadorGlobal = 1;
    let contadorCategoria = 1;
    let categoriaAnterior = null;
    const dadosProcessados = [];

    combinado.forEach((cat) => {
      const copiaCat = {
        ...cat,
        catId: `C${String(contadorCategoria++).padStart(4, "0")}`,
        items: Array.isArray(cat.items) ? cat.items.map((item) => ({ ...item })) : []
      };
      const itensMapeados = [];

      copiaCat.items.forEach((item) => {
        item.autoId = String(contadorGlobal++).padStart(4, "0");
        if (!item.name || item.name.trim() === "") {
          const novoNome = (copiaCat.category || "").endsWith(":")
            ? copiaCat.category || ""
            : `${copiaCat.category || ""}:`;
          item.name = novoNome;
          if (categoriaAnterior) categoriaAnterior.items.push(item);
          else itensMapeados.push(item);
        } else {
          itensMapeados.push(item);
        }
      });

      copiaCat.items = itensMapeados;
      if (copiaCat.items.length > 0 || state.modoAdminAtivo) {
        dadosProcessados.push(copiaCat);
        categoriaAnterior = copiaCat;
      }
    });

    state.dadosAtuais = dadosProcessados;
    state.isCodesAtual = false;
    renderizarItens(state.dadosAtuais, state.isCodesAtual, dom.campoPesquisa.value);
  });
}

function carregarDados(url, btn) {
  limparListenersTemporarios();
  state.linkOriginalAtual = url;
  document.querySelectorAll("nav button").forEach((b) => b.classList.remove("ativo"));

  if (btn) {
    document.querySelectorAll(".tag-pill").forEach((p) => p.classList.remove("active"));
    btn.classList.add("ativo");
  }

  dom.conteudo.innerHTML = '<div class="status-msg">Loading data...</div>';

  fetch(url)
    .then((res) => {
      if (!res.ok) throw new Error("404");
      return res.json();
    })
    .then((data) => {
      let contadorGlobal = 1;
      let contadorCategoria = 1;
      let categoriaAnterior = null;
      const dadosProcessados = [];

      data.forEach((cat) => {
        cat.catId = `C${String(contadorCategoria++).padStart(4, "0")}`;
        const itensMapeados = [];

        if (cat.items) {
          cat.items.forEach((item) => {
            item.autoId = String(contadorGlobal++).padStart(4, "0");
            if (!item.name || item.name.trim() === "") {
              const novoNome = (cat.category || "").endsWith(":") ? cat.category || "" : `${cat.category || ""}:`;
              item.name = novoNome;
              if (categoriaAnterior) categoriaAnterior.items.push(item);
              else itensMapeados.push(item);
            } else {
              itensMapeados.push(item);
            }
          });
        } else {
          cat.items = [];
        }

        cat.items = itensMapeados;
        if (cat.items.length > 0 || state.modoAdminAtivo) {
          dadosProcessados.push(cat);
          categoriaAnterior = cat;
        }
      });

      state.dadosAtuais = dadosProcessados;
      state.isCodesAtual = url.includes("codes.json");
      renderizarItens(state.dadosAtuais, state.isCodesAtual, dom.campoPesquisa.value);
    })
    .catch(() => {
      dom.conteudo.innerHTML = `<div class="status-msg" style="color:red;">Error loading ${url}.</div>`;
    });
}

function renderizarItens(data, isCodes, termo) {
  dom.conteudo.innerHTML = "";
  const termoBusca = termo.toLowerCase();

  data.forEach((cat) => {
    const categoriaBate = cat.category ? cat.category.toLowerCase().includes(termoBusca) : false;
    const catIdBate = state.modoAdminAtivo && cat.catId ? cat.catId.toLowerCase().includes(termoBusca) : false;

    const itens = cat.items.filter((i) => {
      if (categoriaBate || catIdBate) return true;
      return ["name", "id", "code", "inf", "conf", "namet", "altt"].some((campo) =>
        i[campo] ? i[campo].toString().toLowerCase().includes(termoBusca) : false
      ) || (state.modoAdminAtivo && i.autoId ? i.autoId.toString().includes(termoBusca) : false);
    });

    if (!itens.length && !state.modoAdminAtivo) return;

    const corpoCat = document.createElement("div");
    corpoCat.className = "cat-body";

    const chave = chaveCategoria("dados", cat.catId || cat.category);
    const adminHtml = state.modoAdminAtivo
      ? `[Admin Cat: ${cat.catId}] <button class="admin-btn-small" onclick="abrirModalEdicao(null, '${cat.catId}')">➕ Add Item</button>`
      : null;

    const { h2, fechada } = criarCabecalhoCategoria(chave, cat.category, null, {
      corpo: corpoCat,
      adminHtml
    });
    if (fechada) corpoCat.classList.add("hidden");

    itens.forEach((i) => {
      const hasAlts = Boolean(i.namet && i.altt);
      const nametArr = hasAlts ? (Array.isArray(i.namet) ? i.namet : String(i.namet).split(",").map((s) => s.trim())) : [];
      const alttArr = hasAlts ? (Array.isArray(i.altt) ? i.altt : String(i.altt).split(",").map((s) => s.trim())) : [];

      const nomeParaExibir = i.name ? i.name.replace(/:$/, "") : "Unnamed";
      let extraHtml = "";
      if (i.inf) extraHtml += `<div style="font-size: 11px; opacity: 0.75; margin-top: 5px; font-weight: normal;">ℹ️ ${i.inf}</div>`;
      if (i.conf) extraHtml += `<div style="font-size: 11px; color: #4caf50; margin-top: 2px; font-weight: normal;">⚙️ ${i.conf}</div>`;

      const mainContentHtml = state.modoAdminAtivo
        ? `<div style="font-weight:bold;">${nomeParaExibir}</div>${extraHtml}
           <span style="color:#ff9800; float:right; display:flex; align-items:center; margin-top: ${extraHtml ? "-25px" : "-18px"};">
             [Admin ID: ${i.autoId}]
             <button class="admin-btn-small edit-btn" data-autoid="${i.autoId}" data-catid="${cat.catId}">✏️ Edit</button>
           </span>`
        : `<div style="font-weight:bold;">${isCodes ? nomeParaExibir : `${nomeParaExibir}:${i.id || "No ID"}`}</div>${extraHtml}`;

      const acaoCopiarPrincipal = async (e, alvo) => {
        if (e.target.classList.contains("edit-btn")) {
          e.stopPropagation();
          abrirModalEdicao(e.target.dataset.autoid, e.target.dataset.catid);
          return;
        }
        const val = state.modoAdminAtivo ? i.autoId : isCodes ? i.code : i.id;
        if (val) {
          await copiarTexto(val);
          feedbackTemporario(alvo, "Copied!", true);
        }
      };

      if (hasAlts && nametArr.length > 0) {
        const wrapper = document.createElement("div");
        wrapper.className = "item-wrapper";
        wrapper.style.borderLeftColor = state.modoAdminAtivo ? "#ff9800" : "#555";

        const mainDiv = document.createElement("div");
        mainDiv.className = "item-main";

        const copyArea = document.createElement("div");
        copyArea.className = "item-copy-area";
        copyArea.innerHTML = mainContentHtml;
        copyArea.onclick = (e) => acaoCopiarPrincipal(e, copyArea);

        const toggleArea = document.createElement("div");
        toggleArea.className = "item-toggle-area";
        toggleArea.innerHTML = "▼";

        const altsDiv = document.createElement("div");
        altsDiv.className = "item-alts hidden";

        nametArr.forEach((altName, idx) => {
          const altId = alttArr[idx] || "";
          const altBtn = document.createElement("div");
          altBtn.className = "alt-copy-area";
          altBtn.innerHTML = `<b>${altName}</b>: ${altId}`;
          altBtn.onclick = async (e) => {
            e.stopPropagation();
            if (!altId) return;
            await copiarTexto(altId);
            feedbackTemporario(altBtn, "Copied!", true);
          };
          altsDiv.appendChild(altBtn);
        });

        toggleArea.onclick = (e) => {
          e.stopPropagation();
          altsDiv.classList.toggle("hidden");
          toggleArea.innerHTML = altsDiv.classList.contains("hidden") ? "▼" : "▲";
        };

        mainDiv.append(copyArea, toggleArea);
        wrapper.append(mainDiv, altsDiv);
        corpoCat.appendChild(wrapper);
      } else {
        const el = document.createElement("button");
        el.className = "code-btn";
        el.innerHTML = mainContentHtml;
        el.style.borderLeftColor = state.modoAdminAtivo ? "#ff9800" : "#555";
        el.onclick = (e) => acaoCopiarPrincipal(e, el);
        corpoCat.appendChild(el);
      }
    });

    dom.conteudo.append(h2, corpoCat);
  });
}

function carregarLogs(url, btn) {
  limparListenersTemporarios();
  atualizarBotoesAtivos(btn);
  state.linkOriginalAtual = url;
  dom.conteudo.innerHTML = '<div class="status-msg">Loading logs...</div>';

  fetch(url)
    .then((res) => {
      if (!res.ok) throw new Error("404");
      return res.text();
    })
    .then((text) => {
      state.logsAtuais = text.split(/\r?\n/).map((linha) => linha.trim()).filter(Boolean);
      renderizarLogs(state.logsAtuais, "");
    })
    .catch(() => {
      dom.conteudo.innerHTML = '<div class="status-msg" style="color:red;">Error loading log.txt.</div>';
    });
}

function formatarTextoLog(texto) {
  return texto
    .replace(/dis @([a-zA-Z0-9_.-]+)/gi, '<a href="https://discord.com/users/$1" target="_blank" class="social-link dis">Discord: @$1</a>')
    .replace(/ins @([a-zA-Z0-9_.-]+)/gi, '<a href="https://instagram.com/$1" target="_blank" class="social-link ins">Instagram: @$1</a>')
    .replace(/ttk @([a-zA-Z0-9_.-]+)/gi, '<a href="https://tiktok.com/@$1" target="_blank" class="social-link ttk">TikTok: @$1</a>')
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/~~(.*?)~~/g, '<span class="log-small">$1</span>')
    .replace(/\*rgb,(\d{1,3}),(\d{1,3}),(\d{1,3})\s(.*?)\*/g, '<span style="color: rgb($1,$2,$3);">$4</span>')
    .replace(/\|\|(.*?)\|\|/g, '<span class="log-header">$1</span>')
    .replace(/\|(.*?)\|/g, '<span style="font-size: 24px; display: inline-block; margin: 5px 0;">$1</span>')
    .replace(/\$(.*?)\$/g, '<span style="text-decoration: underline;">$1</span>');
}

function renderizarLogs(logs, termo) {
  dom.conteudo.innerHTML = "";
  const logHeaderWrapper = document.createElement("div");
  logHeaderWrapper.style.cssText =
    "display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #333; padding-bottom: 10px; margin-top: 30px;";

  const h2 = document.createElement("h2");
  h2.textContent = "ABOUT ME:";
  h2.style.cssText = "margin: 0; border: none; padding: 0;";

  const focusBtn = document.createElement("button");
  const atualizarTextoFocus = () => {
    focusBtn.textContent = document.body.classList.contains("focus-mode-active") ? "Exit Focus Mode" : "Toggle Focus Mode";
  };
  atualizarTextoFocus();
  focusBtn.style.cssText =
    "background: #1e1e1e; color: #fff; border: 1px solid #333; padding: 8px 16px; font-weight: bold; cursor: pointer; border-radius: 2px; font-size: 12px;";
  focusBtn.onclick = () => {
    document.body.classList.toggle("focus-mode-active");
    atualizarTextoFocus();
  };

  logHeaderWrapper.append(h2, focusBtn);

  const wrapper = document.createElement("div");
  wrapper.style.cssText = "display: flex; flex-direction: column; gap: 2px; padding: 10px 0; text-align: left;";

  const termoLower = termo.toLowerCase();
  logs.forEach((textoBruto) => {
    if (!textoBruto.toLowerCase().includes(termoLower)) return;
    const p = document.createElement("p");
    p.style.cssText = "margin: 0; padding: 0; line-height: 1; font-size: 15px; word-break: break-word;";
    p.innerHTML = formatarTextoLog(textoBruto);
    wrapper.appendChild(p);
  });

  dom.conteudo.append(logHeaderWrapper, wrapper);
}

function dispararPesquisaAtual(valor) {
  const abaAtiva = document.querySelector("nav button.ativo")?.textContent || "";
  if (abaAtiva === "Colors" || abaAtiva === "Tools") return;
  if (abaAtiva === "Logs") renderizarLogs(state.logsAtuais, valor);
  else if (abaAtiva === "Presets") renderizarPresets(state.presetsAtuais, valor);
  else renderizarItens(state.dadosAtuais, state.isCodesAtual, valor);
}

function renderizarPillsTags() {
  const container = dom.tagsContainer;
  const childContainer = dom.childTagsContainer;

  container.innerHTML = "";
  container.classList.remove("hidden");

  if (childContainer) {
    childContainer.innerHTML = "";
    childContainer.classList.add("hidden");
  }

  const resetPill = document.createElement("button");
  resetPill.className = "tag-pill reset-pill";
  resetPill.textContent = "Reset";
  resetPill.onclick = () => {
    document.querySelectorAll(".tag-pill").forEach((p) => p.classList.remove("active"));
    dom.campoPesquisa.value = "";
    if (childContainer) {
      childContainer.classList.add("hidden");
      childContainer.innerHTML = "";
    }
    carregarTodosDados(document.querySelector("nav button:first-child"));
  };
  container.appendChild(resetPill);

  if (!ARQUIVOS_TAGS?.length) return;

  ARQUIVOS_TAGS.forEach((tagItem) => {
    const isGroup = typeof tagItem === "object" && tagItem !== null && tagItem.mae && tagItem.filhas;
    const isCustomObj = !isGroup && typeof tagItem === "object" && tagItem !== null;
    const nomeExibicao = isGroup ? tagItem.mae : isCustomObj ? tagItem.nome : tagItem;
    const nomeArquivo = isCustomObj ? tagItem.arquivo : tagItem;

    const pill = document.createElement("button");
    pill.className = `tag-pill${isGroup ? " has-children" : ""}`;
    pill.textContent = nomeExibicao;

    pill.onclick = () => {
      const isAlreadyActive = pill.classList.contains("active");
      document.querySelectorAll("#tagsContainer .tag-pill").forEach((p) => p.classList.remove("active"));

      if (isAlreadyActive && isGroup) {
        if (childContainer) {
          childContainer.classList.add("hidden");
          childContainer.innerHTML = "";
        }
        return;
      }

      pill.classList.add("active");

      if (isGroup && childContainer) {
        childContainer.innerHTML = "";
        childContainer.classList.remove("hidden");

        tagItem.filhas.forEach((filhaItem) => {
          const isFilhaObj = typeof filhaItem === "object" && filhaItem !== null;
          const filhaArquivo = isFilhaObj ? filhaItem.arquivo : filhaItem;
          const filhaNome = isFilhaObj ? filhaItem.nome : filhaItem;

          const childPill = document.createElement("button");
          childPill.className = "tag-pill child-pill";
          childPill.textContent = filhaNome;
          childPill.onclick = (e) => {
            e.stopPropagation();
            document.querySelectorAll(".child-pill").forEach((p) => p.classList.remove("active"));
            childPill.classList.add("active");
            document.querySelectorAll("nav button").forEach((b) => b.classList.remove("ativo"));
            carregarDados(`tags/${filhaArquivo}.json`, null);
          };
          childContainer.appendChild(childPill);
        });
      } else {
        if (childContainer) {
          childContainer.classList.add("hidden");
          childContainer.innerHTML = "";
        }
        document.querySelectorAll("nav button").forEach((b) => b.classList.remove("ativo"));
        carregarDados(`tags/${nomeArquivo}.json`, null);
      }
    };

    container.appendChild(pill);
  });
}

let timerPesquisa = null;
dom.campoPesquisa.addEventListener("input", (e) => {
  const val = e.target.value.trim();
  if (val.toLowerCase() === SENHA_ADMIN.toLowerCase()) {
    state.modoAdminAtivo = !state.modoAdminAtivo;
    dom.campoPesquisa.value = "";
    if (dom.btnExportJSON) dom.btnExportJSON.style.display = state.modoAdminAtivo ? "block" : "none";
    if (dom.btnAddCategory) dom.btnAddCategory.style.display = state.modoAdminAtivo ? "block" : "none";
    dom.historyBar.innerHTML = `<span style="color: #ff9800; font-weight: bold;">[!] ADMIN/EDITOR MODE ${state.modoAdminAtivo ? "ENABLED" : "DISABLED"}</span>`;
    setTimeout(renderizarHistorico, 2500);
    carregarDados(state.linkOriginalAtual || "json/dados.json", document.querySelector("nav button.ativo"));
    return;
  }

  clearTimeout(timerPesquisa);
  timerPesquisa = setTimeout(() => dispararPesquisaAtual(val), 100);
});

dom.btnTema.addEventListener("click", () => {
  document.body.classList.toggle("light-mode");
  dom.btnTema.textContent = document.body.classList.contains("light-mode") ? "🌙" : "☀️";
});

const ATALHOS_TECLADO = {
  "[": () => document.getElementById("cheatSheetModal")?.classList.toggle("hidden"),
  "]": (e) => {
    e.preventDefault();
    window.open(window.location.href, "JJS_Popup", "width=420,height=650,resizable=yes,scrollbars=yes");
  },
  r: (e) => {
    e.preventDefault();
    location.reload();
  },
  "-": () => {
    const navButtons = Array.from(document.querySelectorAll("nav button"));
    const idx = navButtons.findIndex((b) => b.classList.contains("ativo"));
    if (idx > 0) navButtons[idx - 1].click();
  },
  _: () => ATALHOS_TECLADO["-"](),
  "=": () => {
    const navButtons = Array.from(document.querySelectorAll("nav button"));
    const idx = navButtons.findIndex((b) => b.classList.contains("ativo"));
    if (idx > -1 && idx < navButtons.length - 1) navButtons[idx + 1].click();
  },
  "+": () => ATALHOS_TECLADO["="](),
  t: () => dom.btnTema.click(),
  m: () => dom.btnToggle.click(),
  f: () => dom.btnFullscreen?.click(),
  j: () => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }),
  k: () => window.scrollTo({ top: 0, behavior: "smooth" }),
  n: (e) => {
    e.preventDefault();
    abrirNotepad();
  }
};

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    dom.campoPesquisa.value = "";
    dom.menu.classList.add("hidden");
    dispararPesquisaAtual("");
    dom.campoPesquisa.blur();
    fecharModalEdicao();
    fecharModalCategoria();
    fecharNotepad();
    fecharTutorial();
    document.getElementById("cheatSheetModal")?.classList.add("hidden");
    return;
  }

  const isInputFocused = ["INPUT", "TEXTAREA"].includes(document.activeElement.tagName);
  if (e.key === "/") {
    if (!isInputFocused) {
      e.preventDefault();
      dom.campoPesquisa.focus();
    }
    return;
  }
  if (isInputFocused) return;

  const acao = ATALHOS_TECLADO[e.key.toLowerCase()];
  if (acao) acao(e);
});

function abrirNotepad() {
  const modal = document.getElementById("notepadModal");
  document.getElementById("notepadText").value = localStorage.getItem(STORAGE_KEYS.notepad) || "";
  if (modal) modal.classList.remove("hidden");
}

function fecharNotepad() {
  document.getElementById("notepadModal")?.classList.add("hidden");
}

function salvarNotepad() {
  localStorage.setItem(STORAGE_KEYS.notepad, document.getElementById("notepadText").value);
  fecharNotepad();
}

function abrirModalCategoria() {
  document.getElementById("editCategoryName").value = "";
  document.getElementById("categoryModal").classList.remove("hidden");
}

function fecharModalCategoria() {
  document.getElementById("categoryModal").classList.add("hidden");
}

function salvarCategoria() {
  const catName = document.getElementById("editCategoryName").value.trim();
  if (!catName) return;

  state.dadosAtuais.push({
    category: catName,
    catId: `C${String(state.dadosAtuais.length + 1).padStart(4, "0")}`,
    items: []
  });

  fecharModalCategoria();
  renderizarItens(state.dadosAtuais, state.isCodesAtual, dom.campoPesquisa.value);
}

dom.btnAddCategory?.addEventListener("click", abrirModalCategoria);
dom.btnExportJSON?.addEventListener("click", exportarJSON);

function exportarJSON() {
  const dataStr = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(state.dadosAtuais, null, 2))}`;
  const link = document.createElement("a");
  link.href = dataStr;
  link.download = "dados_editados.json";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function abrirModalEdicao(autoId, catId) {
  state.catEditandoId = catId;
  state.itemEditandoId = autoId;
  const modal = document.getElementById("editorModal");
  const campos = {
    name: document.getElementById("editName"),
    id: document.getElementById("editId"),
    code: document.getElementById("editCode"),
    inf: document.getElementById("editInf"),
    conf: document.getElementById("editConf"),
    namet: document.getElementById("editNamet"),
    altt: document.getElementById("editAltt")
  };
  const modalTitle = document.getElementById("modalTitle");

  const item = autoId ? state.dadosAtuais.find((c) => c.catId === catId)?.items.find((i) => i.autoId === autoId) : null;

  if (item) {
    campos.name.value = item.name ? item.name.replace(/:$/, "") : "";
    campos.id.value = item.id || "";
    campos.code.value = item.code || "";
    if (campos.inf) campos.inf.value = item.inf || "";
    if (campos.conf) campos.conf.value = item.conf || "";
    if (campos.namet) campos.namet.value = item.namet ? (Array.isArray(item.namet) ? item.namet.join(", ") : item.namet) : "";
    if (campos.altt) campos.altt.value = item.altt ? (Array.isArray(item.altt) ? item.altt.join(", ") : item.altt) : "";
    modalTitle.textContent = "✏️ Edit Item";
  } else {
    Object.values(campos).forEach((el) => {
      if (el) el.value = "";
    });
    modalTitle.textContent = "➕ New Item";
  }
  modal.classList.remove("hidden");
}

function fecharModalEdicao() {
  document.getElementById("editorModal")?.classList.add("hidden");
}

function salvarItemEdicao() {
  const valores = {
    name: document.getElementById("editName").value.trim(),
    id: document.getElementById("editId").value.trim(),
    code: document.getElementById("editCode").value.trim(),
    inf: document.getElementById("editInf").value.trim(),
    conf: document.getElementById("editConf").value.trim(),
    namet: document.getElementById("editNamet").value.trim(),
    altt: document.getElementById("editAltt").value.trim()
  };

  const cat = state.dadosAtuais.find((c) => c.catId === state.catEditandoId);
  if (!cat) return;

  if (state.itemEditandoId) {
    const item = cat.items.find((i) => i.autoId === state.itemEditandoId);
    if (item) {
      if (valores.name) item.name = valores.name;
      ["id", "code", "inf", "conf", "namet", "altt"].forEach((k) => {
        if (valores[k]) item[k] = valores[k];
        else delete item[k];
      });
    }
  } else {
    const totalItens = state.dadosAtuais.reduce((acc, c) => acc + c.items.length, 0);
    const novoItem = { autoId: String(totalItens + 1).padStart(4, "0"), name: valores.name };
    ["id", "code", "inf", "conf", "namet", "altt"].forEach((k) => {
      if (valores[k]) novoItem[k] = valores[k];
    });
    cat.items.push(novoItem);
  }

  fecharModalEdicao();
  renderizarItens(state.dadosAtuais, state.isCodesAtual, dom.campoPesquisa.value);
}

window.onload = () => {
  carregarTodosDados(document.querySelector("nav button"));
  renderizarPillsTags();
  verificarTutorial();
  const noteContent = localStorage.getItem(STORAGE_KEYS.notepad);
  const notepadEl = document.getElementById("notepadText");
  if (noteContent && notepadEl) notepadEl.value = noteContent;
};

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  state.promptDeInstalacao = e;
  if (dom.btnInstall) dom.btnInstall.style.display = "block";
});

dom.btnInstall?.addEventListener("click", async () => {
  if (!state.promptDeInstalacao) return;
  state.promptDeInstalacao.prompt();
  await state.promptDeInstalacao.userChoice;
  state.promptDeInstalacao = null;
  dom.btnInstall.style.display = "none";
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch((err) => console.log(err));
  });
}

function habilitarScrollHorizontalRoda(el) {
  if (!el) return;
  el.addEventListener(
    "wheel",
    (e) => {
      if (e.deltaY !== 0 && el.scrollWidth > el.clientWidth) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    },
    { passive: false }
  );
}

habilitarScrollHorizontalRoda(dom.tagsContainer);
habilitarScrollHorizontalRoda(dom.childTagsContainer);