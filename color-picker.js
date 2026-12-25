(function () {
  if (window.JJSColorPicker) return;

  const SVG_NS = "http://www.w3.org/2000/svg";
  const CX = 400, CY = 400;

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  function parseColor(str) {
    if (!str) return { r: 200, g: 200, b: 200, a: 1 };
    str = String(str).trim();
    if (str.startsWith("#")) {
      let hex = str.slice(1);
      if (hex.length === 3) hex = hex.split("").map((c) => c + c).join("");
      if (hex.length >= 6) {
        return {
          r: parseInt(hex.slice(0, 2), 16) || 0,
          g: parseInt(hex.slice(2, 4), 16) || 0,
          b: parseInt(hex.slice(4, 6), 16) || 0,
          a: hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1,
        };
      }
    }
    const m = str.match(/rgba?\(([^)]+)\)/i);
    if (m) {
      const p = m[1].split(",").map((x) => parseFloat(x.trim()));
      return {
        r: clamp(p[0] || 0, 0, 255),
        g: clamp(p[1] || 0, 0, 255),
        b: clamp(p[2] || 0, 0, 255),
        a: p[3] !== undefined ? clamp(p[3], 0, 1) : 1,
      };
    }
    return { r: 200, g: 200, b: 200, a: 1 };
  }

  function rgbToHex(r, g, b) {
    return (
      "#" +
      [r, g, b]
        .map((x) => Math.round(clamp(x, 0, 255)).toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase()
    );
  }

  function rgbaToCss(r, g, b, a) {
    return a >= 0.999
      ? rgbToHex(r, g, b)
      : `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${Number(a.toFixed(2))})`;
  }

  function rgbToHsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = 0;
    const s = max === 0 ? 0 : d / max, v = max;
    if (max !== min) {
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      h /= 6;
    }
    return { h: h * 360, s, v };
  }

  function hsvToRgb(h, s, v) {
    h = ((h % 360) + 360) % 360;
    const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return {
      r: Math.round((r + m) * 255),
      g: Math.round((g + m) * 255),
      b: Math.round((b + m) * 255),
    };
  }

  function copyFallback(text, onDone) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => onDone && onDone()).catch(() => legacyCopy(text, onDone));
    } else {
      legacyCopy(text, onDone);
    }
  }

  function legacyCopy(text, onDone) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (_) {}
    document.body.removeChild(ta);
    if (onDone) onDone();
  }

  function injectStyles() {
    if (document.getElementById("jjs-color-picker-styles")) return;
    const style = document.createElement("style");
    style.id = "jjs-color-picker-styles";
    style.textContent = `
      .jjs-cp-swatch {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background: #141414;
        border: 1px solid #2a2a2a;
        border-radius: 6px;
        padding: 3px 6px 3px 3px;
        cursor: pointer;
        color: #e5e5e5;
        font-family: "IBM Plex Mono", monospace;
        font-size: 10px;
        transition: border-color 0.15s ease;
      }
      .jjs-cp-swatch:hover { border-color: #555; }
      .jjs-cp-chip {
        width: 16px;
        height: 16px;
        border-radius: 4px;
        border: 1px solid rgba(255,255,255,0.2);
        background-image: linear-gradient(45deg, #333 25%, transparent 25%), linear-gradient(-45deg, #333 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #333 75%), linear-gradient(-45deg, transparent 75%, #333 75%);
        background-size: 8px 8px;
        background-position: 0 0, 0 4px, 4px -4px, -4px 0;
        overflow: hidden;
        flex-shrink: 0;
      }
      .jjs-cp-chip-fill { width: 100%; height: 100%; display: block; }
      .jjs-cp-popover {
        position: fixed;
        z-index: 99999;
        width: 236px;
        background: #0e0e0e;
        border: 1px solid #333333;
        border-radius: 12px;
        box-shadow: 0 20px 45px rgba(0,0,0,0.75);
        padding: 12px;
        color: #e5e5e5;
        font-family: Inter, system-ui, sans-serif;
        user-select: none;
        box-sizing: border-box;
      }
      .jjs-cp-popover.hidden { display: none; }
      .jjs-cp-sv-wrap {
        position: relative;
        width: 100%;
        height: 132px;
        border-radius: 6px;
        overflow: hidden;
        border: 1px solid #2a2a2a;
        cursor: crosshair;
        margin-bottom: 10px;
      }
      .jjs-cp-sv-canvas { width: 100%; height: 100%; display: block; }
      .jjs-cp-handle {
        position: absolute;
        width: 14px;
        height: 14px;
        border-radius: 50%;
        border: 2px solid #fff;
        box-shadow: 0 0 4px #000;
        pointer-events: none;
        transform: translate(-50%, -50%);
      }
      .jjs-cp-bar {
        position: relative;
        height: 12px;
        border-radius: 999px;
        border: 1px solid #2a2a2a;
        cursor: pointer;
        margin-bottom: 10px;
      }
      .jjs-cp-hue-bar {
        background: linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%);
      }
      .jjs-cp-alpha-bg {
        overflow: hidden;
        background-image: linear-gradient(45deg, #333 25%, transparent 25%), linear-gradient(-45deg, #333 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #333 75%), linear-gradient(-45deg, transparent 75%, #333 75%);
        background-size: 8px 8px;
        background-position: 0 0, 0 4px, 4px -4px, -4px 0;
      }
      .jjs-cp-alpha-grad { width: 100%; height: 100%; }
      .jjs-cp-bar .jjs-cp-handle { top: 50%; }
      .jjs-cp-grid-inputs {
        display: grid;
        grid-template-columns: repeat(5, 1fr);
        gap: 4px;
        font-family: "IBM Plex Mono", monospace;
        font-size: 10px;
        margin-bottom: 10px;
      }
      .jjs-cp-hex-label {
        grid-column: span 5;
        display: flex;
        align-items: center;
        gap: 6px;
        background: #141414;
        border: 1px solid #2a2a2a;
        border-radius: 4px;
        padding: 4px 8px;
      }
      .jjs-cp-hex-label input {
        width: 100%;
        background: transparent;
        border: none;
        color: #e5e5e5;
        outline: none;
        text-transform: uppercase;
        font-family: inherit;
        font-size: 10px;
      }
      .jjs-cp-rgba-box {
        display: flex;
        flex-direction: column;
        align-items: center;
        background: #141414;
        border: 1px solid #2a2a2a;
        border-radius: 4px;
        padding: 2px 0;
      }
      .jjs-cp-rgba-box input {
        width: 100%;
        background: transparent;
        border: none;
        text-align: center;
        color: #e5e5e5;
        outline: none;
        font-family: inherit;
        font-size: 10px;
      }
      .jjs-cp-rgba-box span { font-size: 8px; color: #777; }
      .jjs-cp-presets {
        display: grid;
        grid-template-columns: repeat(8, 1fr);
        gap: 4px;
        margin-bottom: 10px;
      }
      .jjs-cp-preset-btn {
        width: 100%;
        height: 16px;
        border-radius: 4px;
        border: 1px solid #333;
        cursor: pointer;
        padding: 0;
      }
      .jjs-cp-copy-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
        font-family: "IBM Plex Mono", monospace;
        font-size: 10px;
      }
      .jjs-cp-copy-btn {
        padding: 4px 0;
        border-radius: 4px;
        background: #141414;
        border: 1px solid #2a2a2a;
        color: #aaa;
        cursor: pointer;
      }
      .jjs-cp-copy-btn:hover { color: #fff; border-color: #444; }
    `;
    document.head.appendChild(style);
  }

  function ensurePopover() {
    injectStyles();
    let popover = document.getElementById("color-popover");
    if (popover) return popover;

    popover = document.createElement("div");
    popover.id = "color-popover";
    popover.className = "jjs-cp-popover hidden";
    popover.innerHTML = `
      <div class="jjs-cp-sv-wrap" id="cp-sv-wrap">
        <canvas id="cp-sv-canvas" class="jjs-cp-sv-canvas" width="210" height="132"></canvas>
        <div id="cp-sv-handle" class="jjs-cp-handle"></div>
      </div>
      <div class="jjs-cp-bar jjs-cp-hue-bar" id="cp-hue-wrap">
        <div id="cp-hue-handle" class="jjs-cp-handle"></div>
      </div>
      <div class="jjs-cp-bar jjs-cp-alpha-bg" id="cp-alpha-wrap">
        <div id="cp-alpha-grad" class="jjs-cp-alpha-grad"></div>
        <div id="cp-alpha-handle" class="jjs-cp-handle"></div>
      </div>
      <div class="jjs-cp-grid-inputs">
        <label class="jjs-cp-hex-label">
          <span style="color:#888">HEX</span>
          <input type="text" id="cp-hex-input" maxlength="7" />
        </label>
        <label class="jjs-cp-rgba-box"><input type="number" id="cp-r" min="0" max="255" /><span>R</span></label>
        <label class="jjs-cp-rgba-box"><input type="number" id="cp-g" min="0" max="255" /><span>G</span></label>
        <label class="jjs-cp-rgba-box"><input type="number" id="cp-b" min="0" max="255" /><span>B</span></label>
        <label class="jjs-cp-rgba-box" style="grid-column: span 2"><input type="number" id="cp-a" min="0" max="100" /><span>A%</span></label>
      </div>
      <div id="cp-presets" class="jjs-cp-presets"></div>
      <div class="jjs-cp-copy-row">
        <button type="button" id="cp-copy-hex" class="jjs-cp-copy-btn">Copy HEX</button>
        <button type="button" id="cp-copy-rgb" class="jjs-cp-copy-btn">Copy RGB</button>
      </div>
    `;
    document.body.appendChild(popover);
    return popover;
  }

  const ColorPicker = (() => {
    const popover = ensurePopover();
    const svCanvas = popover.querySelector("#cp-sv-canvas");
    const svCtx = svCanvas.getContext("2d");
    const svWrap = popover.querySelector("#cp-sv-wrap");
    const svHandle = popover.querySelector("#cp-sv-handle");
    const hueWrap = popover.querySelector("#cp-hue-wrap");
    const hueHandle = popover.querySelector("#cp-hue-handle");
    const alphaWrap = popover.querySelector("#cp-alpha-wrap");
    const alphaGrad = popover.querySelector("#cp-alpha-grad");
    const alphaHandle = popover.querySelector("#cp-alpha-handle");
    const hexInput = popover.querySelector("#cp-hex-input");
    const rIn = popover.querySelector("#cp-r");
    const gIn = popover.querySelector("#cp-g");
    const bIn = popover.querySelector("#cp-b");
    const aIn = popover.querySelector("#cp-a");
    const presetsEl = popover.querySelector("#cp-presets");

    const PRESETS = [
      "#000000", "#141414", "#27272a", "#52525b", "#888888", "#b5b5b5", "#e5e5e5", "#FFFFFF",
      "#7f1d1d", "#b91c1c", "#dc2626", "#d97706", "#1e3a8a", "#2563eb", "#0f766e", "#4c1d95",
    ];

    let cur = { h: 0, s: 0, v: 0.8, r: 204, g: 204, b: 204, a: 1 };
    let onChangeCb = null;
    let activeAnchor = null;

    function drawSV() {
      const w = svCanvas.width, h = svCanvas.height;
      svCtx.clearRect(0, 0, w, h);
      const base = hsvToRgb(cur.h, 1, 1);
      svCtx.fillStyle = rgbToHex(base.r, base.g, base.b);
      svCtx.fillRect(0, 0, w, h);
      const whiteGrad = svCtx.createLinearGradient(0, 0, w, 0);
      whiteGrad.addColorStop(0, "#fff");
      whiteGrad.addColorStop(1, "rgba(255,255,255,0)");
      svCtx.fillStyle = whiteGrad;
      svCtx.fillRect(0, 0, w, h);
      const blackGrad = svCtx.createLinearGradient(0, 0, 0, h);
      blackGrad.addColorStop(0, "rgba(0,0,0,0)");
      blackGrad.addColorStop(1, "#000");
      svCtx.fillStyle = blackGrad;
      svCtx.fillRect(0, 0, w, h);
    }

    function syncUI(skipEmit = false) {
      drawSV();
      svHandle.style.left = `${cur.s * 100}%`;
      svHandle.style.top = `${(1 - cur.v) * 100}%`;
      hueHandle.style.left = `${(cur.h / 360) * 100}%`;
      alphaHandle.style.left = `${cur.a * 100}%`;
      alphaGrad.style.background = `linear-gradient(to right, rgba(${cur.r},${cur.g},${cur.b},0), rgb(${cur.r},${cur.g},${cur.b}))`;
      hexInput.value = rgbToHex(cur.r, cur.g, cur.b);
      rIn.value = Math.round(cur.r);
      gIn.value = Math.round(cur.g);
      bIn.value = Math.round(cur.b);
      aIn.value = Math.round(cur.a * 100);
      if (!skipEmit && onChangeCb) onChangeCb(rgbaToCss(cur.r, cur.g, cur.b, cur.a));
    }

    function setRgba(r, g, b, a = 1, skipEmit = false) {
      cur.r = clamp(r, 0, 255);
      cur.g = clamp(g, 0, 255);
      cur.b = clamp(b, 0, 255);
      cur.a = clamp(a, 0, 1);
      const hsv = rgbToHsv(cur.r, cur.g, cur.b);
      cur.h = hsv.h;
      cur.s = hsv.s;
      cur.v = hsv.v;
      syncUI(skipEmit);
    }

    PRESETS.forEach((hex) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "jjs-cp-preset-btn";
      btn.style.backgroundColor = hex;
      btn.title = hex;
      btn.addEventListener("click", () => {
        const p = parseColor(hex);
        setRgba(p.r, p.g, p.b, cur.a);
      });
      presetsEl.appendChild(btn);
    });

    function bindDrag(el, fn) {
      const move = (e) => {
        const rect = el.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        fn(clamp((clientX - rect.left) / rect.width, 0, 1), clamp((clientY - rect.top) / rect.height, 0, 1));
      };
      const start = (e) => {
        e.preventDefault();
        move(e);
        const onMove = (ev) => move(ev);
        const onUp = () => {
          window.removeEventListener("mousemove", onMove);
          window.removeEventListener("mouseup", onUp);
          window.removeEventListener("touchmove", onMove);
          window.removeEventListener("touchend", onUp);
        };
        window.addEventListener("mousemove", onMove);
        window.addEventListener("mouseup", onUp);
        window.addEventListener("touchmove", onMove, { passive: false });
        window.addEventListener("touchend", onUp);
      };
      el.addEventListener("mousedown", start);
      el.addEventListener("touchstart", start, { passive: false });
    }

    bindDrag(svWrap, (nx, ny) => {
      cur.s = nx; cur.v = 1 - ny;
      const rgb = hsvToRgb(cur.h, cur.s, cur.v);
      cur.r = rgb.r; cur.g = rgb.g; cur.b = rgb.b;
      syncUI();
    });
    bindDrag(hueWrap, (nx) => {
      cur.h = nx * 360;
      const rgb = hsvToRgb(cur.h, cur.s, cur.v);
      cur.r = rgb.r; cur.g = rgb.g; cur.b = rgb.b;
      syncUI();
    });
    bindDrag(alphaWrap, (nx) => {
      cur.a = nx;
      syncUI();
    });

    hexInput.addEventListener("input", () => {
      const val = hexInput.value.trim();
      if (/^#?[0-9a-fA-F]{6}$/.test(val)) {
        const p = parseColor(val.startsWith("#") ? val : "#" + val);
        setRgba(p.r, p.g, p.b, cur.a);
      }
    });
    [rIn, gIn, bIn, aIn].forEach((inp) => {
      inp.addEventListener("input", () => {
        setRgba(
          parseFloat(rIn.value) || 0,
          parseFloat(gIn.value) || 0,
          parseFloat(bIn.value) || 0,
          (parseFloat(aIn.value) || 0) / 100
        );
      });
    });

    const copyHexBtn = popover.querySelector("#cp-copy-hex");
    const copyRgbBtn = popover.querySelector("#cp-copy-rgb");
    copyHexBtn.addEventListener("click", () => {
      const hex = rgbToHex(cur.r, cur.g, cur.b);
      copyFallback(hex, () => {
        copyHexBtn.textContent = "Copied!";
        setTimeout(() => (copyHexBtn.textContent = "Copy HEX"), 900);
      });
    });
    copyRgbBtn.addEventListener("click", () => {
      const rgb = `rgb(${Math.round(cur.r)}, ${Math.round(cur.g)}, ${Math.round(cur.b)})`;
      copyFallback(rgb, () => {
        copyRgbBtn.textContent = "Copied!";
        setTimeout(() => (copyRgbBtn.textContent = "Copy RGB"), 900);
      });
    });

    function open(anchorEl, initialColor, onChange) {
      activeAnchor = anchorEl;
      onChangeCb = onChange;
      const p = parseColor(initialColor);
      setRgba(p.r, p.g, p.b, p.a, true);
      popover.classList.remove("hidden");
      const r = anchorEl.getBoundingClientRect();
      const pw = 236, ph = 310;
      let left = r.left - pw - 8;
      if (left < 10) left = Math.min(window.innerWidth - pw - 10, r.left);
      let top = r.top;
      if (top + ph > window.innerHeight - 10) top = Math.max(10, window.innerHeight - ph - 10);
      popover.style.left = `${left}px`;
      popover.style.top = `${top}px`;
    }

    function close() {
      popover.classList.add("hidden");
      activeAnchor = null;
      onChangeCb = null;
    }

    document.addEventListener("mousedown", (e) => {
      if (
        !popover.classList.contains("hidden") &&
        !popover.contains(e.target) &&
        (!activeAnchor || !activeAnchor.contains(e.target))
      ) {
        close();
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
    });

    function mountSwatch(container, getColor, setColor, showLabel = true) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "jjs-cp-swatch";
      const chip = document.createElement("span");
      chip.className = "jjs-cp-chip";
      const fill = document.createElement("span");
      fill.className = "jjs-cp-chip-fill";
      fill.style.backgroundColor = getColor();
      chip.appendChild(fill);
      btn.appendChild(chip);

      let lbl = null;
      if (showLabel) {
        lbl = document.createElement("span");
        lbl.textContent = getColor();
        btn.appendChild(lbl);
      }

      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        open(btn, getColor(), (newCol) => {
          setColor(newCol);
          fill.style.backgroundColor = newCol;
          if (lbl) lbl.textContent = newCol;
        });
      });

      container.innerHTML = "";
      container.appendChild(btn);
      return () => {
        const c = getColor();
        fill.style.backgroundColor = c;
        if (lbl) lbl.textContent = c;
      };
    }

    return { mountSwatch, open, close, SVG_NS, CX, CY };
  })();

  window.JJSColorPicker = ColorPicker;
})();