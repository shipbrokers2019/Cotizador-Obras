"use strict";
/* ---------- persistencia: IndexedDB + migración localStorage + debounce + cloud opcional ---------- */
const LS_KEY = "cotizador-apu-v1";
const IDB_NAME = "cotizador-apu-db";
const IDB_STORE = "kv";
const IDB_KEY = "state";

const S = {
  mode: "idb", // "idb" | "local" | "db"
  idb: null,
  db: null,
  uid: null,
  timers: {},
  chains: {},
  pending: 0,
  err: false,
  downloads: null,
  localTimer: null,
  dirtyLocal: false
};

function openIDB(){
  return new Promise(res => {
    if(!window.indexedDB) return res(null);
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if(!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      };
      req.onsuccess = () => res(req.result);
      req.onerror = () => res(null);
    } catch(e){ res(null); }
  });
}

function idbGet(db, key){
  return new Promise(res => {
    if(!db) return res(null);
    try {
      const tx = db.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => res(req.result || null);
      req.onerror = () => res(null);
    } catch(e){ res(null); }
  });
}

function idbPut(db, key, val){
  return new Promise((res, rej) => {
    if(!db) return res(false);
    try {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(val, key);
      tx.oncomplete = () => res(true);
      tx.onerror = () => rej(tx.error);
    } catch(e){ rej(e); }
  });
}

function loadLocalLS(){
  try {
    const s = JSON.parse(localStorage.getItem(LS_KEY) || "null");
    if(s && s.config && Array.isArray(s.quotes)) return s;
  } catch(e){}
  return null;
}

async function loadStoredState(){
  S.idb = await openIDB();
  if(S.idb){
    const fromIdb = await idbGet(S.idb, IDB_KEY);
    if(fromIdb && fromIdb.config && Array.isArray(fromIdb.quotes)){
      S.mode = "idb";
      return fromIdb;
    }
    const fromLs = loadLocalLS();
    if(fromLs){
      S.mode = "idb";
      try { await idbPut(S.idb, IDB_KEY, fromLs); } catch(e){}
      return fromLs;
    }
    S.mode = "idb";
    return null;
  }
  S.mode = "local";
  return loadLocalLS();
}

function writeLocalNow(){
  S.dirtyLocal = false;
  clearTimeout(S.localTimer);
  if(S.idb){
    idbPut(S.idb, IDB_KEY, state).catch(() => {
      try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch(e){}
    });
  } else {
    try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch(e){}
  }
}

function saveLocalDebounced(){
  S.dirtyLocal = true;
  clearTimeout(S.localTimer);
  S.localTimer = setTimeout(writeLocalNow, 350);
}

window.addEventListener("visibilitychange", () => { if(document.visibilityState === "hidden" && S.dirtyLocal) writeLocalNow(); });
window.addEventListener("beforeunload", () => { if(S.dirtyLocal) writeLocalNow(); });

function setStatus(){
  const el = $("#status");
  if(!el) return;
  let s, t;
  if(S.mode === "db"){
    if(S.err){ s = "err"; t = "No se pudo guardar. Revise su conexión"; }
    else if(S.pending > 0){ s = "saving"; t = "Guardando…"; }
    else { s = "ok"; t = state.example ? "Ejemplo (se guarda al editar)" : "Guardado en su cuenta"; }
  } else if(S.mode === "idb"){
    s = "ok";
    t = state.example ? "Ejemplo (se guarda al editar)" : "Guardado en este dispositivo";
  } else {
    s = "local";
    t = "Guardado en este navegador";
  }
  if(isMobile()) t = {local: "En navegador", err: "Error", saving: "Guardando…", ok: "Guardado"}[s];
  el.dataset.s = s;
  el.querySelector("span").textContent = t;
}

function bodyFor(key){
  if(key === "config") return {...state.config};
  if(key === "catalog") return {items: state.catalog};
  if(key === "library") return {items: state.library};
  if(key === "clients") return {items: state.clients};
  const q = state.quotes.find(x => "q-" + x.id === key);
  return q ? JSON.parse(JSON.stringify(q)) : null;
}

function flush(key){
  if(S.mode !== "db") return;
  S.pending++; setStatus();
  const run = async () => {
    const ref = S.db.collection("data/users/" + S.uid).doc(key);
    const body = bodyFor(key);
    const op = () => body ? ref.set(body) : ref.delete();
    try { await op(); }
    catch(e){ if(e && e.code === "unavailable"){ await new Promise(r => setTimeout(r, 600 + Math.random() * 900)); await op(); } else throw e; }
  };
  S.chains[key] = (S.chains[key] || Promise.resolve()).then(run).then(
    () => { S.pending--; S.err = false; setStatus(); },
    e => { S.pending--; S.err = true; setStatus(); if(e && e.code === "quota_exceeded") toast("Se llenó el espacio de guardado. Elimine cotizaciones viejas."); }
  );
}

function persist(key){
  saveLocalDebounced();
  if(S.mode !== "db"){ setStatus(); return; }
  clearTimeout(S.timers[key]);
  S.timers[key] = setTimeout(() => flush(key), 700);
}

function changed(key){
  if(state.example){ state.example = false; persistAll(); }
  else persist(key);
  setStatus();
}

function persistAll(){
  persist("config"); persist("catalog"); persist("library"); persist("clients");
  state.quotes.forEach(q => persist("q-" + q.id));
}

async function initCloud(){
  if(!window.claude?.use){ setStatus(); return; }
  let db = null, user = null;
  try { [db, user] = await Promise.all([window.claude.use("db"), window.claude.use("user")]); } catch(e){}
  try { const dl = await window.claude.use("downloads"); S.downloads = dl || null; } catch(e){}
  if(!db || !user){ setStatus(); return; }
  let id = null; try { id = await user.id(); } catch(e){}
  if(!id){ setStatus(); return; }
  try {
    const snap = await Promise.race([db.collection("data/users/" + id).get(), new Promise((_, rej) => setTimeout(() => rej({code: "timeout"}), 10000))]);
    S.db = db; S.uid = id; S.mode = "db";
    if(snap.empty){
      if(!state.example) persistAll();
    } else {
      const next = {config: state.config, catalog: [], quotes: [], library: [], clients: [], example: false};
      snap.docs.forEach(d => {
        const v = d.data(); if(!v) return;
        if(d.id === "config") next.config = {...exampleData().config, ...v};
        else if(d.id === "catalog") next.catalog = Array.isArray(v.items) ? v.items.map(x => ({...x})) : [];
        else if(d.id === "library") next.library = Array.isArray(v.items) ? JSON.parse(JSON.stringify(v.items)) : [];
        else if(d.id === "clients") next.clients = Array.isArray(v.items) ? v.items.map(x => ({...x})) : [];
        else if(d.id.startsWith("q-")) next.quotes.push(JSON.parse(JSON.stringify(v)));
      });
      next.quotes.sort((a, b) => (b.updated || 0) - (a.updated || 0));
      state = next; normalizeState();
      const del = migrateSeed();
      if(del){ persistAll(); del.forEach(k => persist(k)); }
      writeLocalNow();
      if(!state.quotes.find(q => q.id === ui.sel)) ui.sel = state.quotes[0]?.id || null;
      render();
    }
  } catch(e){
    S.err = false;
    toast("No se pudo conectar con la nube; se usa el almacenamiento local.");
  }
  setStatus();
}
