"use strict";
/* ---------- helpers de edición, eventos e inicialización ---------- */
function touch(q){ q.updated = Date.now(); changed("q-" + q.id); }

function nextNumero(extra = []){
  const y = new Date().getFullYear();
  let max = 0;
  [...state.quotes, ...extra.map(n => ({numero: n}))].forEach(q => {
    const m = /COT-(\d{4})-(\d+)/.exec(q.numero || "");
    if(m && +m[1] === y) max = Math.max(max, +m[2]);
  });
  return `COT-${y}-${String(max + 1).padStart(3, "0")}`;
}

function newPartida(){ return {id: uid8(), capitulo: "", codigo: "", desc: "", unidad: "m2", cantidad: 1, rend: 1, mat: [], eq: [], mo: []}; }
function emptyRow(sec){ return sec === "mat" ? {desc: "", unidad: "", cant: 1, desp: 0, costo: 0} : sec === "eq" ? {desc: "", cant: 1, costo: 0, dep: 1} : {desc: "", cant: 1, jornal: 0}; }

function newQuote(){
  const c = state.config;
  const q = {
    id: uid8(), numero: nextNumero(), estado: "borrador", fecha: today(), validez: num(c.validez) || 7, tasa: num(c.tasa), vals: [],
    cliente: "", clienteRif: "", clienteTel: "", clienteEmail: "", clienteDir: "", obra: "", ubicacion: "", notas: "",
    fcas: c.fcas, bono: c.bono, admin: c.admin, utilidad: c.utilidad, iva: c.iva, partidas: [], updated: Date.now()
  };
  q.partidas.push(newPartida());
  state.quotes.unshift(q); ui.sel = q.id; ui.open = {[q.partidas[0].id]: true}; ui.tab = "presupuesto";
  touch(q); render();
}

function rerenderEditorKeepScroll(){
  const y = window.scrollY;
  const det = document.querySelector("details.params")?.open;
  const qd = document.querySelector("details.qdata")?.open;
  $("#editor").innerHTML = renderEditor();
  renderDatalists();
  updateCalcs();
  if(det){ const d = document.querySelector("details.params"); if(d) d.open = true; }
  if(qd !== undefined){ const d = document.querySelector("details.qdata"); if(d) d.open = qd; }
  syncNav();
  window.scrollTo(0, y);
}

function setByBind(bind, value){
  const [k, a, b, c, d] = bind.split(":");
  if(k === "q"){ const q = curQ(); if(!q) return; q[a] = value; touch(q); return "calc"; }
  if(k === "p"){ const q = curQ(); const p = q?.partidas.find(x => x.id === a); if(!p) return; p[b] = value; touch(q); return b === "unidad" ? "unit" : "calc"; }
  if(k === "r"){ const q = curQ(); const p = q?.partidas.find(x => x.id === a); const r = p?.[b]?.[+c]; if(!r) return; r[d] = value; touch(q); return "calc"; }
  if(k === "c"){ state.config[a] = value; changed("config"); return "cfg"; }
  if(k === "m"){
    const q = curQ(); const p = q?.partidas.find(x => x.id === a); const m = p?.medidas?.[+b]; if(!m) return;
    m[c] = value; p.cantidad = medTotal(p); touch(q);
    const ci = $(`#p-${p.id}-cantidad`); if(ci) ci.value = p.cantidad;
    return "calc";
  }
  if(k === "vq"){ const q = curQ(); const v = q?.vals?.find(x => x.id === a); if(!v) return; v.qty = v.qty || {}; v.qty[b] = value; touch(q); return "calc"; }
  if(k === "v"){ const q = curQ(); const v = q?.vals?.find(x => x.id === a); if(!v) return; v[b] = value; touch(q); return; }
  if(k === "k"){
    const it = state.catalog.find(x => x.id === a); if(!it) return;
    it[b] = value;
    if(b === "costo"){
      it.fuente = "Propio · " + new Date().toLocaleDateString("es-VE");
      const f = document.querySelector(`[data-out="kf-${a}"]`);
      if(f) f.textContent = it.fuente;
    }
    changed("catalog"); return "cat";
  }
}

document.addEventListener("input", ev => {
  const el = ev.target;
  if(el.id === "lib-search"){ renderLib(); return; }
  if(el.id === "cat-search"){ ui.catSearch = el.value; const t = $("#cat-table"); if(t) t.innerHTML = renderInsumosRows(); return; }
  if(el.id === "search"){ ui.search = el.value; $("#qitems").innerHTML = ui.listMode === "clients" ? renderClients() : renderList(); return; }
  const bind = el.dataset?.bind; if(!bind) return;
  const r = setByBind(bind, el.value);
  if(r === "calc" || r === "unit") updateCalcs();
  if(r === "cat") renderDatalists();
});

document.addEventListener("change", async ev => {
  const el = ev.target;
  if(el.id === "restore"){ restoreBackup(el.files?.[0]); el.value = ""; return; }
  if(el.id === "logo-file"){ loadLogo(el.files?.[0]); el.value = ""; return; }
  if(el.id === "cat-import"){
    const f = el.files?.[0]; el.value = "";
    if(!f) return;
    try {
      const {add, upd} = importCatalogCSVText(await f.text());
      changed("catalog"); render();
      toast(`Catálogo importado: ${add} nuevos y ${upd} actualizados.`);
    } catch(e){ toast("No se pudo leer el archivo CSV."); }
    return;
  }
  const bind = el.dataset?.bind; if(!bind) return;
  const [k, pid, sec, i, f] = bind.split(":");
  if(k === "r" && f === "desc"){
    const q = curQ(); const p = q?.partidas.find(x => x.id === pid); const row = p?.[sec]?.[+i];
    const it = state.catalog.find(c => c.tipo === sec && c.desc.trim().toLowerCase() === el.value.trim().toLowerCase());
    if(row && it){
      if(sec === "mat"){ row.unidad = it.unidad; row.costo = it.costo; }
      else if(sec === "eq"){ row.costo = it.costo; }
      else row.jornal = it.costo;
      touch(q); rerenderEditorKeepScroll();
    }
  }
  if(k === "q" && pid === "estado"){ render(); return; }
  if(k === "q" && pid === "cliente"){
    const q = curQ(), c = clientByName(el.value);
    if(q && c){ fillClient(q, c); touch(q); rerenderEditorKeepScroll(); toast("Datos del cliente cargados."); }
  }
  if(k === "p" && (sec === "unidad" || sec === "capitulo")) rerenderEditorKeepScroll();
  if(k === "q" && ["fcas", "admin", "utilidad", "iva", "bono"].includes(pid)){
    const s = document.querySelector("details.params summary");
    if(s){ const q = curQ(); s.textContent = `Porcentajes de esta cotización: prestaciones ${pct(num(q.fcas))}, administración ${pct(num(q.admin))}, utilidad ${pct(num(q.utilidad))}, IVA ${pct(num(q.iva))}`; }
  }
  if(k === "c" && pid === "moneda") render();
  if(k === "k" && sec === "tipo") render();
});

document.addEventListener("click", async ev => {
  const cl = ev.target.closest("[data-close]"); if(cl){ $("#" + cl.dataset.close).close(); return; }
  const btn = ev.target.closest("[data-act],[data-view]"); if(!btn) return;
  if(btn.dataset.view){ ui.view = btn.dataset.view; render(); return; }
  const act = btn.dataset.act, q = curQ();
  const P = () => q?.partidas.find(x => x.id === btn.dataset.id);

  switch(act){
    case "theme": toggleTheme(); break;
    case "newq": ui.m = "partidas"; newQuote(); window.scrollTo(0, 0); break;
    case "sel": ui.sel = btn.dataset.id; ui.open = {}; ui.val = null; if(isMobile()){ ui.m = "partidas"; ui.tab = "presupuesto"; } render(); window.scrollTo(0, 0); break;
    case "mtab": {
      const m = btn.dataset.m;
      if(m === "insumos"){ ui.view = "catalog"; }
      else { ui.view = "quotes"; ui.m = m; if(m === "partidas") ui.tab = "presupuesto"; if(m === "analisis") ui.tab = "analisis"; if(m === "valuaciones") ui.tab = "valuaciones"; }
      render(); window.scrollTo(0, 0); break;
    }
    case "tab": ui.tab = btn.dataset.tab; ui.m = ui.tab === "presupuesto" ? "partidas" : ui.tab; rerenderEditorKeepScroll(); break;
    case "addp": openLib(); break;
    case "addp-blank": {
      $("#libdlg").close();
      const p = newPartida();
      if(q.partidas.length) p.capitulo = q.partidas[q.partidas.length - 1].capitulo || "";
      q.partidas.push(p); ui.open[p.id] = true; touch(q); rerenderEditorKeepScroll();
      setTimeout(() => $(`#p-${p.id}-desc`)?.focus(), 0); break;
    }
    case "toggle": ui.open[btn.dataset.id] = !ui.open[btn.dataset.id]; rerenderEditorKeepScroll(); break;
    case "movep": {
      const p = P(); if(!p) break;
      const i = q.partidas.indexOf(p), j = i + (+btn.dataset.dir);
      if(j < 0 || j >= q.partidas.length) break;
      q.partidas.splice(i, 1); q.partidas.splice(j, 0, p);
      touch(q); rerenderEditorKeepScroll(); break;
    }
    case "dupp": {
      const p = P(); if(!p) break;
      const copy = JSON.parse(JSON.stringify(p)); copy.id = uid8(); copy.desc = (copy.desc || "Partida") + " (copia)";
      const i = q.partidas.indexOf(p);
      q.partidas.splice(i + 1, 0, copy);
      touch(q); rerenderEditorKeepScroll(); toast("Partida duplicada."); break;
    }
    case "delp": {
      const p = P(); if(!p) break;
      if(await confirmDlg("Eliminar partida", `Se eliminará "${p.desc || "partida sin descripción"}" con su análisis.`)){
        q.partidas = q.partidas.filter(x => x !== p); touch(q); rerenderEditorKeepScroll();
      }
      break;
    }
    case "addr": {
      const p = P(); p[btn.dataset.sec].push(emptyRow(btn.dataset.sec)); touch(q); rerenderEditorKeepScroll();
      const i = p[btn.dataset.sec].length - 1;
      setTimeout(() => $(`#r-r-${p.id}-${btn.dataset.sec}-${i}-desc`)?.focus(), 0); break;
    }
    case "delr": { const p = P(); p[btn.dataset.sec].splice(+btn.dataset.i, 1); touch(q); rerenderEditorKeepScroll(); break; }
    case "tocat": {
      const p = P(), sec = btn.dataset.sec, r = p[sec][+btn.dataset.i];
      if(!r.desc.trim()){ toast("Escriba primero la descripción."); break; }
      const costo = sec === "mo" ? r.jornal : r.costo, unidad = sec === "mat" ? r.unidad : sec === "eq" ? "día" : "jornal";
      const ex = state.catalog.find(c => c.tipo === sec && c.desc.trim().toLowerCase() === r.desc.trim().toLowerCase());
      if(ex){ ex.costo = costo; ex.fuente = "Propio · " + new Date().toLocaleDateString("es-VE"); if(sec === "mat") ex.unidad = unidad; toast("Precio actualizado en el catálogo."); }
      else { state.catalog.push({id: uid8(), tipo: sec, desc: r.desc.trim(), unidad, costo, fuente: "Propio · " + new Date().toLocaleDateString("es-VE")}); toast("Guardado en el catálogo de insumos."); }
      changed("catalog"); renderDatalists(); break;
    }
    case "refresh-prices": {
      let n = 0;
      q.partidas.forEach(p => ["mat", "eq", "mo"].forEach(sec => p[sec].forEach(r => {
        const it = state.catalog.find(c => c.tipo === sec && c.desc.trim().toLowerCase() === String(r.desc).trim().toLowerCase());
        if(!it) return; const key = sec === "mo" ? "jornal" : "costo";
        if(num(r[key]) !== num(it.costo)){ r[key] = it.costo; n++; }
      })));
      if(n){ touch(q); rerenderEditorKeepScroll(); }
      toast(n ? `Se actualizaron ${n} precios desde el catálogo.` : "Todos los precios ya coinciden con el catálogo.");
      break;
    }
    case "fetch-bcv":
    case "fetch-bcv-q": {
      btn.disabled = true; const prevTxt = btn.textContent; btn.textContent = "…";
      try {
        const res = await fetchBcvRate();
        state.config.tasa = res.tasa; changed("config");
        if(act === "fetch-bcv-q" && q){ q.tasa = res.tasa; touch(q); rerenderEditorKeepScroll(); }
        else render();
        toast(`Tasa BCV actualizada: ${fmt(res.tasa)} Bs/USD (${res.fecha})`);
      } catch(e){ toast(e.message || "No se pudo consultar la tasa BCV."); }
      finally { btn.disabled = false; btn.textContent = prevTxt; }
      break;
    }
    case "dup": {
      const c = JSON.parse(JSON.stringify(q)); c.id = uid8(); c.numero = nextNumero(); c.estado = "borrador"; c.fecha = today(); c.updated = Date.now();
      c.partidas.forEach(p => { p.id = uid8(); }); c.vals = []; c.tasa = num(state.config.tasa); c.validez = num(state.config.validez) || c.validez;
      state.quotes.unshift(c); ui.sel = c.id; ui.open = {}; ui.m = "partidas"; ui.tab = "presupuesto"; touch(c); render(); toast("Cotización duplicada."); break;
    }
    case "delq": {
      if(await confirmDlg("Eliminar cotización", `Se eliminará ${q.numero} (${q.obra || "sin título"}). No se puede deshacer.`)){
        const key = "q-" + q.id; state.quotes = state.quotes.filter(x => x !== q); ui.sel = state.quotes[0]?.id || null;
        if(state.example){ state.example = false; persistAll(); } persist(key); ui.m = "lista"; render();
      }
      break;
    }
    case "export-csv": offerFile(`${q.numero}-${slug(q.obra)}.csv`, quoteCSV(q), "text/csv"); break;
    case "export-xlsx": {
      try { const blob = buildQuoteXLSX(q); await offerFile(`${q.numero}-${slug(q.obra) || "presupuesto"}.xlsx`, blob, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"); }
      catch(e){ console.error(e); toast("No se pudo generar el archivo Excel."); }
      break;
    }
    case "cat-export": offerFile(`catalogo-insumos-${today()}.csv`, catalogCSV(), "text/csv"); break;
    case "addk": {
      const t = ui.catTipo === "all" ? "mat" : ui.catTipo;
      state.catalog.unshift({id: uid8(), tipo: t, desc: "", unidad: t === "mo" ? "jornal" : t === "eq" ? "día" : "und", costo: 0, fuente: "Propio"});
      changed("catalog"); render(); setTimeout(() => $(`#k-${state.catalog[0].id}-desc`)?.focus(), 0); break;
    }
    case "delk": state.catalog = state.catalog.filter(c => c.id !== btn.dataset.id); changed("catalog"); render(); break;
    case "loadref": {
      if(!(await confirmDlg("Cargar precios de referencia", `Se agregarán o actualizarán ${REF.length} insumos (materiales, equipos y mano de obra) con precios de Venezuela al ${REF_FECHA}. Si un insumo ya existe con el mismo nombre, su costo se reemplaza.`, "Cargar"))) break;
      const {add, upd} = mergeRef();
      if(!num(state.config.tasa)){ state.config.tasa = REF_TASA; changed("config"); }
      changed("catalog"); render();
      toast(`Listo: ${add} insumos nuevos y ${upd} actualizados.`); break;
    }
    case "addmodel": {
      const m = state.library.find(x => x.id === btn.dataset.id); if(!m || !q) break;
      const p = JSON.parse(JSON.stringify(m)); p.id = uid8(); p.codigo = String(q.partidas.length + 1).padStart(2, "0");
      if(q.partidas.length && !p.capitulo) p.capitulo = q.partidas[q.partidas.length - 1].capitulo || "";
      applyCatalogPrices(p);
      q.partidas.push(p); touch(q); $("#libdlg").close(); rerenderEditorKeepScroll();
      setTimeout(() => { const el = $(`#p-${p.id}-cantidad`); if(el){ el.focus(); el.select?.(); el.scrollIntoView({block: "center"}); } }, 30);
      toast("Partida agregada. Escriba la cantidad."); break;
    }
    case "tomodel": {
      const p = P(); if(!p) break;
      if(!String(p.desc).trim()){ toast("Escriba primero la descripción de la partida."); break; }
      const ex = state.library.find(x => x.desc.trim().toLowerCase() === p.desc.trim().toLowerCase());
      if(ex && !(await confirmDlg("Reemplazar modelo", `Ya existe un modelo llamado "${p.desc}". ¿Reemplazarlo con esta versión?`, "Reemplazar"))) break;
      const mdl = toModel(p);
      if(ex){ mdl.id = ex.id; state.library[state.library.indexOf(ex)] = mdl; } else state.library.push(mdl);
      changed("library"); toast(ex ? "Modelo actualizado." : "Guardado como partida modelo."); break;
    }
    case "delmodel": {
      const m = state.library.find(x => x.id === btn.dataset.id); if(!m) break;
      if(await confirmDlg("Eliminar modelo", `Se eliminará el modelo "${m.desc}". Las cotizaciones que ya lo usan no cambian.`)){ state.library = state.library.filter(x => x !== m); changed("library"); render(); }
      break;
    }
    case "catmode": ui.catMode = btn.dataset.v; render(); break;
    case "pdf-open": {
      $("#pdf-info").textContent = `${q.numero} · ${q.obra || "Sin título"} · ${q.cliente || "Sin cliente"}`;
      $("#pdf-share-btn").hidden = !canShareFiles();
      try { $("#pdfdlg").showModal(); } catch(e){} break;
    }
    case "pdf-save": pdfAction("save"); break;
    case "pdf-share": pdfAction("share"); break;
    case "mat-open": renderMatDialog(q); $("#mat-share-btn").hidden = !canShareText(); try { $("#matdlg").showModal(); } catch(e){} break;
    case "mat-copy": try { await navigator.clipboard.writeText(matText(q)); toast("Lista copiada. Péguela en WhatsApp."); } catch(e){ toast("No se pudo copiar en esta vista."); } break;
    case "mat-share": try { await navigator.share({title: "Lista de materiales", text: matText(q)}); } catch(e){} break;
    case "mat-csv": offerFile(`materiales-${q.numero}.csv`, matCSV(q), "text/csv"); break;
    case "logo-del": delete state.config.logo; changed("config"); render(); break;
    case "addmed": { const p = P(); if(!p) break; p.medidas = p.medidas || []; p.medidas.push({d: "", n: 1, l: "", a: "", h: ""}); touch(q); rerenderEditorKeepScroll(); setTimeout(() => $(`#r-m-${p.id}-${p.medidas.length - 1}-d`)?.focus(), 30); break; }
    case "delmed": { const p = P(); if(!p) break; p.medidas.splice(+btn.dataset.i, 1); if(p.medidas.length) p.cantidad = medTotal(p); touch(q); rerenderEditorKeepScroll(); break; }
    case "tasa-now": q.tasa = num(state.config.tasa); touch(q); rerenderEditorKeepScroll(); toast(`Tasa actualizada a ${fmt(q.tasa)} Bs/USD.`); break;
    case "renew": q.fecha = today(); touch(q); rerenderEditorKeepScroll(); toast("Fecha renovada a hoy. Revise los precios antes de enviarla."); break;
    case "addval": {
      q.vals = q.vals || [];
      const last = q.vals[q.vals.length - 1];
      const v = {id: uid8(), fecha: today(), desde: last?.hasta || q.fecha, hasta: today(), qty: {}};
      q.vals.push(v); ui.val = v.id; touch(q); rerenderEditorKeepScroll(); toast(`Valuación ${q.vals.length} creada. Anote lo ejecutado en este período.`); break;
    }
    case "selval": ui.val = btn.dataset.id; rerenderEditorKeepScroll(); break;
    case "delval": {
      const v = curVal(q); if(!v) break;
      if(await confirmDlg("Eliminar valuación", `Se eliminará la valuación ${q.vals.indexOf(v) + 1}. Las siguientes cambiarán su acumulado anterior.`)){ q.vals = q.vals.filter(x => x !== v); ui.val = null; touch(q); rerenderEditorKeepScroll(); }
      break;
    }
    case "valfill": {
      const v = curVal(q); const p = q.partidas.find(x => x.id === btn.dataset.id); if(!v || !p) break;
      const prev = q.vals.slice(0, q.vals.indexOf(v)).reduce((s, x) => s + num(x.qty?.[p.id]), 0);
      v.qty = v.qty || {}; v.qty[p.id] = r3(Math.max(0, num(p.cantidad) - prev)); touch(q);
      const el = $(`#vq-${v.id}-${p.id}`); if(el) el.value = v.qty[p.id]; updateCalcs(); break;
    }
    case "val-pdf": {
      const v = curVal(q); if(!v) break;
      if(!window.jspdf?.jsPDF){ toast("No se pudo cargar el generador de PDF."); break; }
      let blob; try { blob = buildValPDF(q, v); } catch(e){ console.error(e); toast("No se pudo crear el PDF."); break; }
      const n = q.vals.indexOf(v) + 1;
      await sharePdf(blob, `${q.numero}-valuacion-${n}.pdf`, `Valuación ${n} · ${q.numero} · ${q.obra}`); break;
    }
    case "listmode": ui.listMode = btn.dataset.v; ui.search = ""; render(); break;
    case "cli-new": openClient(null); break;
    case "cli-edit": openClient(state.clients.find(c => c.id === btn.dataset.id)); break;
    case "cli-quotes": { const c = state.clients.find(x => x.id === btn.dataset.id); ui.listMode = "quotes"; ui.search = c ? c.nombre : ""; render(); break; }
    case "cli-newq": { const c = state.clients.find(x => x.id === btn.dataset.id); ui.listMode = "quotes"; ui.m = "partidas"; newQuote(); if(c){ fillClient(curQ(), c); touch(curQ()); render(); } break; }
    case "cli-save": {
      const d = {}; ["nombre", "rif", "telefono", "email", "direccion"].forEach(k => d[k] = $("#cli-" + k).value.trim());
      if(!d.nombre){ toast("Escriba el nombre del cliente."); break; }
      const ex = ui.cliEdit ? state.clients.find(c => c.id === ui.cliEdit) : clientByName(d.nombre);
      if(ex) Object.assign(ex, d); else state.clients.push({id: uid8(), ...d});
      state.clients.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
      changed("clients"); $("#clidlg").close(); render(); toast("Cliente guardado."); break;
    }
    case "cli-del": {
      const c = state.clients.find(x => x.id === ui.cliEdit); if(!c) break;
      $("#clidlg").close();
      if(await confirmDlg("Eliminar cliente", `Se eliminará "${c.nombre}" de la lista. Sus cotizaciones no se borran.`)){ state.clients = state.clients.filter(x => x !== c); changed("clients"); render(); }
      break;
    }
    case "saveclient": {
      if(!String(q.cliente).trim()){ toast("Escriba el nombre del cliente."); break; }
      const d = {nombre: q.cliente.trim(), rif: q.clienteRif || "", telefono: q.clienteTel || "", email: q.clienteEmail || "", direccion: q.clienteDir || ""};
      const ex = clientByName(d.nombre);
      if(ex) Object.assign(ex, d); else state.clients.push({id: uid8(), ...d});
      state.clients.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
      changed("clients"); renderDatalists(); toast(ex ? "Datos del cliente actualizados." : "Cliente guardado en su lista."); break;
    }
    case "cattipo": ui.catTipo = btn.dataset.t; render(); break;
    case "backup": {
      state.config.lastBackup = new Date().toLocaleDateString("es-VE");
      changed("config");
      await offerFile(`respaldo-cotizador-${today()}.json`, JSON.stringify({config: state.config, catalog: state.catalog, quotes: state.quotes, library: state.library, clients: state.clients}, null, 1), "application/json");
      if(ui.view === "settings") render();
      break;
    }
  }
});

function loadLogo(file){
  if(!file) return;
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => {
    const k = Math.min(1, 400 / img.width, 200 / img.height), cv = document.createElement("canvas");
    cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
    cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
    state.config.logo = cv.toDataURL("image/png"); URL.revokeObjectURL(url); changed("config"); render(); toast("Logo cargado. Saldrá en el PDF.");
  };
  img.onerror = () => toast("No se pudo leer la imagen. Use PNG o JPG.");
  img.src = url;
}

async function restoreBackup(file){
  if(!file) return;
  try {
    const d = JSON.parse(await file.text());
    if(!d.config || !Array.isArray(d.quotes)) throw 0;
    const msg = `Se fusionarán ${d.quotes.length} cotizaciones (las que tengan el mismo ID se actualizan, las demás se conservan) y se reemplazará el catálogo (${(d.catalog || []).length} insumos), modelos y clientes.`;
    if(!(await confirmDlg("Restaurar respaldo", msg, "Restaurar"))) return;
    state.example = false;
    state.config = {...state.config, ...d.config};
    state.catalog = Array.isArray(d.catalog) ? d.catalog : state.catalog;
    if(Array.isArray(d.library)) state.library = d.library;
    if(Array.isArray(d.clients)) state.clients = d.clients;
    normalizeState();
    d.quotes.forEach(q => { const i = state.quotes.findIndex(x => x.id === q.id); if(i >= 0) state.quotes[i] = q; else state.quotes.push(q); });
    persistAll(); writeLocalNow(); ui.sel = state.quotes[0]?.id || null; render(); toast("Respaldo restaurado correctamente.");
  } catch(e){ toast("El archivo no es un respaldo válido del cotizador."); }
}

/* ---------- inicio ---------- */
(async function init(){
  applyTheme(localStorage.getItem(THEME_KEY));
  const stored = await loadStoredState();
  state = stored || {...exampleData(), example: true};
  if(!state.config) state.config = exampleData().config;
  normalizeState();
  if(!state.example){ const del = migrateSeed(); if(del) writeLocalNow(); }
  ui.sel = state.quotes[0]?.id || null;
  if(!isMobile() && state.quotes[0]?.partidas?.[1]) ui.open[state.quotes[0].partidas[1].id] = true;
  render(); setStatus();
  initCloud();
  if("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
