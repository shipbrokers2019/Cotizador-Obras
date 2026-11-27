"use strict";
/* ---------- utilidades generales y tema ---------- */
const $ = s => document.querySelector(s);
const uid8 = () => Math.random().toString(36).slice(2, 10);
const num = v => { const n = parseFloat(String(v ?? "").replace(",", ".")); return isFinite(n) ? n : 0; };
const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
const r3 = n => Math.round((n + Number.EPSILON) * 1000) / 1000;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = n => (isFinite(n) ? n : 0).toLocaleString("es-VE", {minimumFractionDigits: 2, maximumFractionDigits: 2});
const qn = x => (isFinite(x) ? x : 0).toLocaleString("es-VE", {maximumFractionDigits: 2});
const pct = n => (isFinite(n) ? n : 0).toLocaleString("es-VE", {maximumFractionDigits: 1}) + " %";
const today = () => new Date().toISOString().slice(0, 10);
const slug = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

const SEC = {
  mat: {name: "Materiales", color: "var(--c-mat)"},
  eq:  {name: "Equipos y herramientas", color: "var(--c-eq)"},
  mo:  {name: "Mano de obra", color: "var(--c-mo)"}
};

function toast(m){
  const t = $("#toast");
  if(!t) return;
  t.textContent = m;
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), 2800);
}

function confirmDlg(title, msg, yes = "Eliminar"){
  return new Promise(res => {
    const d = $("#dlg");
    $("#dlg-t").textContent = title;
    $("#dlg-m").textContent = msg;
    $("#dlg-yes").textContent = yes;
    const done = v => { d.close(); $("#dlg-yes").onclick = $("#dlg-no").onclick = null; res(v); };
    $("#dlg-yes").onclick = () => done(true);
    $("#dlg-no").onclick = () => done(false);
    d.oncancel = () => done(false);
    try { d.showModal(); } catch(e){ res(true); }
  });
}

/* ---------- tema claro / oscuro ---------- */
const THEME_KEY = "cotizador-apu-theme";
function getEffectiveTheme(){
  const saved = localStorage.getItem(THEME_KEY);
  if(saved === "dark" || saved === "light") return saved;
  return window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ? "dark" : "light";
}
function applyTheme(mode){
  if(mode === "dark" || mode === "light"){
    document.documentElement.dataset.theme = mode;
    try { localStorage.setItem(THEME_KEY, mode); } catch(e){}
  } else {
    delete document.documentElement.dataset.theme;
  }
  const btn = $("#theme-btn");
  if(btn){
    const dark = getEffectiveTheme() === "dark";
    btn.title = dark ? "Cambiar a tema claro" : "Cambiar a tema oscuro";
    btn.setAttribute("aria-label", btn.title);
    btn.innerHTML = dark
      ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`
      : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
  }
}
function toggleTheme(){
  const next = getEffectiveTheme() === "dark" ? "light" : "dark";
  applyTheme(next);
}

/* ---------- consulta tasa BCV ---------- */
async function fetchBcvRate(){
  const endpoints = [
    async () => {
      const r = await fetch("https://ve.dolarapi.com/v1/dolares/oficial", {cache: "no-store"});
      if(!r.ok) throw new Error("HTTP " + r.status);
      const j = await r.json();
      const val = num(j.promedio ?? j.venta ?? j.compra);
      if(val <= 0) throw new Error("Valor inválido");
      return {tasa: r2(val), fecha: j.fechaActualizacion ? new Date(j.fechaActualizacion).toLocaleDateString("es-VE") : new Date().toLocaleDateString("es-VE"), fuente: "BCV (DolarApi)"};
    }
  ];
  for(const fn of endpoints){
    try { return await fn(); } catch(e){}
  }
  throw new Error("No se pudo consultar la tasa BCV. Verifique su conexión o ingrésela manualmente.");
}
