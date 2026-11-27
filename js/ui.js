"use strict";
/* ---------- estado en memoria y renderizado de vistas ---------- */
let state = {config: null, catalog: [], quotes: [], library: [], clients: [], example: true};
const ui = {view: "quotes", sel: null, open: {}, tab: "presupuesto", catTipo: "all", catSearch: "", catMode: "ins", listMode: "quotes", search: "", m: "lista", val: null, cliEdit: null};

const isMobile = () => { try { return matchMedia("(max-width: 900px)").matches; } catch(e){ return false; } };
const curQ = () => state.quotes.find(q => q.id === ui.sel);
const curVal = q => (q.vals || []).find(v => v.id === ui.val) || (q.vals || [])[(q.vals || []).length - 1];

function normalizeState(){
  ["catalog", "quotes", "library", "clients"].forEach(k => { if(!Array.isArray(state[k])) state[k] = []; });
  if(state.config && (state.config.validez === undefined || state.config.validez === "")) state.config.validez = 7;
}

function syncNav(){
  document.body.dataset.m = ui.view === "quotes" ? ui.m : ui.view;
  const cur = ui.view === "catalog" ? "insumos" : ui.view === "quotes" ? ui.m : "";
  document.querySelectorAll("#bnav button").forEach(b => {
    b.setAttribute("aria-current", b.dataset.m === cur ? "true" : "false");
    b.disabled = ["partidas", "analisis", "valuaciones"].includes(b.dataset.m) && !curQ();
  });
}

function render(){
  document.querySelectorAll("#nav button").forEach(b => b.setAttribute("aria-current", b.dataset.view === ui.view ? "true" : "false"));
  const app = $("#app");
  if(ui.view === "catalog") app.innerHTML = renderCatalog();
  else if(ui.view === "settings") app.innerHTML = renderSettings();
  else app.innerHTML = `<div class="split"><aside class="panel qlist">${renderListHead()}<div id="qitems">${ui.listMode === "clients" ? renderClients() : renderList()}</div></aside><section class="editor" id="editor">${renderEditor()}</section></div>`;
  renderDatalists();
  if(ui.view === "quotes") updateCalcs();
  syncNav();
}

function renderListHead(){
  const cli = ui.listMode === "clients";
  const kpi = calcKPIs(state.quotes);
  const mon = esc(state.config.moneda);
  return `<div class="seg"><button data-act="listmode" data-v="quotes" aria-pressed="${!cli}">Cotizaciones (${state.quotes.length})</button><button data-act="listmode" data-v="clients" aria-pressed="${cli}">Clientes (${state.clients.length})</button></div>
  ${!cli ? `<div class="kpis" id="kpis">
    <div class="kpi ok" title="Total en cotizaciones aprobadas"><small>Aprobado</small><b>${mon} ${fmt(kpi.aprobadas)}</b></div>
    <div class="kpi" title="Cotizaciones en borrador o enviadas"><small>Activas</small><b>${kpi.activas}</b></div>
    <div class="kpi ${kpi.vencidas ? "warn" : ""}" title="Cotizaciones activas fuera de vigencia"><small>Vencidas</small><b>${kpi.vencidas}</b></div>
  </div>` : ""}
  ${cli
    ? `<div class="head"><input id="search" placeholder="Buscar cliente" value="${esc(ui.search)}" aria-label="Buscar cliente"><button class="primary" data-act="cli-new">+ Cliente</button></div>`
    : `<div class="head"><input id="search" placeholder="Buscar cliente u obra" value="${esc(ui.search)}" aria-label="Buscar"><button class="primary" data-act="newq" title="Nueva cotización">+ Nueva</button></div>`}`;
}

function renderList(){
  const s = ui.search.trim().toLowerCase();
  const list = state.quotes.filter(q => !s || [q.cliente, q.clienteRif, q.obra, q.numero].join(" ").toLowerCase().includes(s));
  if(!list.length) return `<div class="empty">${state.quotes.length ? "Sin resultados" : "Aún no hay cotizaciones"}</div>`;
  const mon = esc(state.config.moneda);
  return list.map(q => {
    const {T} = calcQuote(q);
    return `<button class="qitem" data-act="sel" data-id="${q.id}" aria-current="${q.id === ui.sel}">
      <b data-qtitle="${q.id}">${esc(q.obra || "Sin título")}</b><span class="pill ${esc(q.estado)}" data-qpill="${q.id}">${esc(q.estado)}</span>
      <small data-qsub="${q.id}">${esc(q.numero)} · ${esc(q.cliente || "Sin cliente")}</small><small class="num" data-qtot="${q.id}">${mon} ${fmt(T.total)}</small></button>`;
  }).join("");
}

function fld(bind, label, val, cls = "", type = "text", extra = ""){
  return `<label class="${cls}">${label}<input id="f-${bind.replace(/:/g, "-")}" data-bind="${bind}" type="${type}" value="${esc(val)}" ${type === "number" ? 'step="any" inputmode="decimal"' : ""} ${extra}></label>`;
}

function renderEditor(){
  const q = curQ();
  if(!q) return `<div class="panel empty">Cree su primera cotización con <b>+ Nueva</b>.</div>`;
  const estados = ["borrador", "enviada", "aprobada", "rechazada"].map(e => `<option ${q.estado === e ? "selected" : ""} value="${e}">${e[0].toUpperCase() + e.slice(1)}</option>`).join("");
  return `
  <div class="panel pad">
    <div class="toolbar" style="margin-bottom:12px">
      <h2>${esc(q.numero)}</h2><span class="sp"></span>
      <button data-act="refresh-prices" title="Toma los costos actuales del catálogo de insumos">Actualizar precios</button>
      <button data-act="dup">Duplicar</button>
      <button class="primary" data-act="pdf-open">PDF / Compartir</button>
      <button data-act="export-xlsx" title="Libro Excel con Presupuesto, APUs, Materiales y Valuaciones">Excel (.xlsx)</button>
      <button data-act="mat-open">Materiales</button>
      <button data-act="export-csv">CSV</button>
      <button class="ghost" data-act="delq">Eliminar</button>
    </div>
    <details class="qdata" ${isMobile() ? "" : "open"}><summary>${esc(q.cliente || "Sin cliente")} · ${esc(q.obra || "Sin título")}</summary>
    <div class="grid-fields">
      ${fld("q:numero", "N° cotización", q.numero)}
      <label>Estado<select id="f-q-estado" data-bind="q:estado">${estados}</select></label>
      ${fld("q:fecha", "Fecha", q.fecha, "", "date")}
      ${fld("q:validez", "Validez (días)", q.validez, "", "number")}
      ${fld("q:cliente", "Cliente", q.cliente, "w2", "text", 'list="dl-cli" autocomplete="off"')}
      ${fld("q:clienteRif", "RIF o cédula", q.clienteRif || "", "w2")}
      ${fld("q:clienteTel", "Teléfono", q.clienteTel || "", "", "text", 'inputmode="tel"')}
      ${fld("q:clienteEmail", "Correo del cliente", q.clienteEmail || "", "w2", "email", 'inputmode="email"')}
      <div style="align-self:end"><button data-act="saveclient" title="Guardar en la lista de clientes" style="width:100%">Guardar cliente</button></div>
      ${fld("q:clienteDir", "Dirección del cliente", q.clienteDir || "", "w6")}
      ${fld("q:obra", "Obra o servicio", q.obra, "w3")}
      ${fld("q:ubicacion", "Ubicación de la obra", q.ubicacion, "w3")}
      <label class="w6">Notas para el cliente<textarea id="f-q-notas" data-bind="q:notas" rows="2">${esc(q.notas)}</textarea></label>
    </div>
    <details class="params"><summary>Porcentajes de esta cotización: prestaciones ${pct(num(q.fcas))}, administración ${pct(num(q.admin))}, utilidad ${pct(num(q.utilidad))}, IVA ${pct(num(q.iva))}</summary>
      <div class="grid-fields">
        ${fld("q:fcas", "Prestaciones sociales % (sobre salarios)", q.fcas, "w2", "number")}
        ${fld("q:bono", `Bono alimentación por trabajador/día (${esc(state.config.moneda)})`, q.bono, "w2", "number")}
        ${fld("q:admin", "Administración y gastos generales %", q.admin, "w2", "number")}
        ${fld("q:utilidad", "Utilidad e imprevistos %", q.utilidad, "w2", "number")}
        ${fld("q:iva", "IVA %", q.iva, "w2", "number")}
        <div class="w2 inline-row">${fld("q:tasa", "Tasa (Bs/USD)", q.tasa ?? "", "", "number")}<button data-act="fetch-bcv-q" title="Consultar tasa oficial BCV del día">BCV</button></div>
      </div>
    </details>
    </details>
  </div>
  ${renderAlerts(q)}
  <div id="sum"></div>
  <div class="panel">
    <div class="pad toolbar" style="padding-bottom:4px">
      <nav class="tabs innertabs"><button data-act="tab" data-tab="presupuesto" aria-current="${ui.tab === "presupuesto"}">Partidas y APU</button><button data-act="tab" data-tab="analisis" aria-current="${ui.tab === "analisis"}">Análisis de precios</button><button data-act="tab" data-tab="valuaciones" aria-current="${ui.tab === "valuaciones"}">Valuaciones${q.vals?.length ? ` (${q.vals.length})` : ""}</button></nav>
      <span class="sp"></span>${ui.tab === "presupuesto" ? `<button data-act="addp" class="primary">+ Partida</button>` : ""}
    </div>
    <div id="tabbody">${ui.tab === "presupuesto" ? renderPartidas(q) : ui.tab === "valuaciones" ? renderValuaciones(q) : ""}</div>
  </div>`;
}

function renderPartidaRow(p, i, totalCount){
  const open = !!ui.open[p.id];
  const cantWarn = num(p.cantidad) <= 0 ? "warn-input" : "";
  return `<tr class="prow ${open ? "open" : ""}">
    <td class="idx">${i + 1}</td>
    <td style="width:105px"><input id="p-${p.id}-codigo" data-bind="p:${p.id}:codigo" value="${esc(p.codigo)}" placeholder="Código" class="mono"></td>
    <td class="w-desc"><input id="p-${p.id}-desc" data-bind="p:${p.id}:desc" value="${esc(p.desc)}" placeholder="Descripción de la partida"></td>
    <td class="w-u"><input id="p-${p.id}-unidad" data-bind="p:${p.id}:unidad" value="${esc(p.unidad)}" placeholder="Und"></td>
    <td class="w-n"><input id="p-${p.id}-cantidad" class="n ${cantWarn}" type="number" step="any" inputmode="decimal" data-bind="p:${p.id}:cantidad" value="${esc(p.cantidad)}" ${p.medidas?.length ? 'readonly title="Calculada con el cómputo métrico (Ver APU)"' : ""}></td>
    <td class="out" data-out="pu-${p.id}"></td>
    <td class="out strong" data-out="tot-${p.id}"></td>
    <td><div class="p-actions">
      <button class="link" data-act="toggle" data-id="${p.id}" aria-expanded="${open}">${open ? "Cerrar APU" : "Ver APU"}</button>
      <button class="ghost mini-btn" data-act="movep" data-id="${p.id}" data-dir="-1" ${i === 0 ? "disabled" : ""} title="Subir partida" aria-label="Subir partida">↑</button>
      <button class="ghost mini-btn" data-act="movep" data-id="${p.id}" data-dir="1" ${i === totalCount - 1 ? "disabled" : ""} title="Bajar partida" aria-label="Bajar partida">↓</button>
      <button class="link mini-btn" data-act="dupp" data-id="${p.id}" title="Duplicar partida">Dup</button>
      <button class="link mini-btn" data-act="tomodel" data-id="${p.id}" title="Guardar como partida modelo">Modelo</button>
      <button class="ghost mini-btn" data-act="delp" data-id="${p.id}" title="Eliminar partida" aria-label="Eliminar partida">✕</button>
    </div></td>
  </tr>${open ? `<tr class="apu"><td colspan="8">${renderAPU(p)}</td></tr>` : ""}`;
}

function renderPartidas(q){
  if(!q.partidas.length) return `<div class="empty">Agregue una partida para empezar el análisis de precios.</div>`;
  const totalCount = q.partidas.length;
  let rows = "";
  if(hasChapters(q)){
    const R = calcQuote(q);
    groupPartidas(R.parts).forEach((g, gi) => {
      if(g.cap) rows += `<tr class="caprow"><td colspan="8">${esc(g.cap)}</td></tr>`;
      g.items.forEach(({p, idx}) => { rows += renderPartidaRow(p, idx, totalCount); });
      if(g.cap) rows += `<tr class="capsub"><td colspan="6" style="text-align:right">Subtotal ${esc(g.cap)}</td><td class="out" data-out="capsub-${gi}">${fmt(g.subtotal)}</td><td></td></tr>`;
    });
  } else {
    rows = q.partidas.map((p, i) => renderPartidaRow(p, i, totalCount)).join("");
  }
  return `<div class="tablewrap"><table class="part"><thead><tr><th>N°</th><th>Código</th><th>Descripción</th><th>Und</th><th class="n">Cantidad</th><th class="n">P. unitario</th><th class="n">Total</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function cell(bind, val, cls = "", type = "text", extra = ""){
  return `<input id="r-${bind.replace(/:/g, "-")}" data-bind="${bind}" value="${esc(val)}" class="${cls}" type="${type}" ${type === "number" ? 'step="any" inputmode="decimal"' : ""} ${extra}>`;
}

function renderAPU(p){
  const id = p.id;
  const rendWarn = num(p.rend) <= 0 ? "warn-input" : "";
  const secTable = (sec, cols, rowFn, foot) => `
    <div class="sec"><h4><i style="background:${SEC[sec].color}"></i>${SEC[sec].name}</h4>
    <div class="tablewrap"><table><thead><tr>${cols}</tr></thead><tbody>
    ${p[sec].map((r, i) => `<tr>${rowFn(r, i)}<td style="white-space:nowrap"><button class="link" data-act="tocat" data-id="${id}" data-sec="${sec}" data-i="${i}" title="Guardar en el catálogo de insumos">Guardar</button><button class="ghost" data-act="delr" data-id="${id}" data-sec="${sec}" data-i="${i}" aria-label="Eliminar fila">✕</button></td></tr>`).join("")}
    </tbody><tfoot>${foot}<tr><td colspan="9"><button class="link" data-act="addr" data-id="${id}" data-sec="${sec}">+ Agregar ${sec === "mat" ? "material" : sec === "eq" ? "equipo" : "trabajador"}</button></td></tr></tfoot></table></div></div>`;
  const b = (sec, i, f) => `r:${id}:${sec}:${i}:${f}`;
  const mat = secTable("mat",
    `<th>Descripción</th><th>Und</th><th class="n">Cantidad</th><th class="n">% Desp.</th><th class="n">Costo</th><th class="n">Total</th><th></th>`,
    (r, i) => `<td class="w-desc">${cell(b("mat", i, "desc"), r.desc, "", "text", 'list="dl-mat" placeholder="Material"')}</td><td class="w-u">${cell(b("mat", i, "unidad"), r.unidad)}</td><td class="w-n">${cell(b("mat", i, "cant"), r.cant, "n", "number")}</td><td style="width:74px">${cell(b("mat", i, "desp"), r.desp, "n", "number")}</td><td class="w-n">${cell(b("mat", i, "costo"), r.costo, "n", "number")}</td><td class="out" data-out="rt-${id}-mat-${i}"></td>`,
    `<tr><td colspan="5">Total materiales por unidad</td><td class="out" data-out="a-${id}-mat"></td><td></td></tr>`);
  const eq = secTable("eq",
    `<th>Descripción</th><th class="n">Cantidad</th><th class="n">Costo/día</th><th class="n">Factor dep.</th><th class="n">Total/día</th><th></th>`,
    (r, i) => `<td class="w-desc">${cell(b("eq", i, "desc"), r.desc, "", "text", 'list="dl-eq" placeholder="Equipo o herramienta"')}</td><td class="w-n">${cell(b("eq", i, "cant"), r.cant, "n", "number")}</td><td class="w-n">${cell(b("eq", i, "costo"), r.costo, "n", "number")}</td><td style="width:84px">${cell(b("eq", i, "dep"), r.dep, "n", "number", 'title="1 = alquiler por día. Para equipo propio use el factor de depreciación, por ejemplo 0,01"')}</td><td class="out" data-out="rt-${id}-eq-${i}"></td>`,
    `<tr><td colspan="4">Total equipos por día</td><td class="out" data-out="a-${id}-eqDia"></td><td></td></tr>
     <tr><td colspan="4">Unitario de equipos (total ÷ rendimiento)</td><td class="out" data-out="a-${id}-eq"></td><td></td></tr>`);
  const mo = secTable("mo",
    `<th>Cargo</th><th class="n">Cantidad</th><th class="n">Jornal (salario/día)</th><th class="n">Total/día</th><th></th>`,
    (r, i) => `<td class="w-desc">${cell(b("mo", i, "desc"), r.desc, "", "text", 'list="dl-mo" placeholder="Albañil, ayudante, técnico…"')}</td><td class="w-n">${cell(b("mo", i, "cant"), r.cant, "n", "number")}</td><td class="w-n">${cell(b("mo", i, "jornal"), r.jornal, "n", "number")}</td><td class="out" data-out="rt-${id}-mo-${i}"></td>`,
    `<tr><td colspan="3">Total jornales</td><td class="out" data-out="a-${id}-jornales"></td><td></td></tr>
     <tr><td colspan="3" data-out="a-${id}-prestlab"></td><td class="out" data-out="a-${id}-prest"></td><td></td></tr>
     <tr><td colspan="3" data-out="a-${id}-bonolab"></td><td class="out" data-out="a-${id}-bono"></td><td></td></tr>
     <tr><td colspan="3">Total mano de obra por día</td><td class="out" data-out="a-${id}-moDia"></td><td></td></tr>
     <tr><td colspan="3">Unitario de mano de obra (total ÷ rendimiento)</td><td class="out" data-out="a-${id}-mo"></td><td></td></tr>`);
  return `<div class="apubox">
    <div class="apuhead">
      <label class="cap-field">Capítulo (opcional)<input id="p-${id}-capitulo" data-bind="p:${id}:capitulo" value="${esc(p.capitulo || "")}" list="dl-cap" placeholder="Ej.: 1. Obras Preliminares"></label>
      <label>Rendimiento (${esc(p.unidad || "und")}/día)<input id="p-${id}-rend" class="n ${rendWarn}" type="number" step="any" inputmode="decimal" data-bind="p:${id}:rend" value="${esc(p.rend)}"></label>
      <span class="muted" style="font-size:.82rem;max-width:420px">Cuántas unidades hace la cuadrilla en un día. Equipos y mano de obra se dividen entre este número.</span>
    </div>
    ${renderMedidas(p)}${mat}${eq}${mo}
    <div class="apusum">
      <div><small>Costo directo / ${esc(p.unidad || "und")}</small><b data-out="a-${id}-cd"></b></div>
      <div><small data-out="a-${id}-admlab"></small><b data-out="a-${id}-adm"></b></div>
      <div><small>Subtotal</small><b data-out="a-${id}-sub"></b></div>
      <div><small data-out="a-${id}-utillab"></small><b data-out="a-${id}-util"></b></div>
      <div class="pu"><small>Precio unitario</small><b data-out="a-${id}-pu"></b></div>
      <div><small>Duración estimada</small><b data-out="a-${id}-dias"></b></div>
    </div>
  </div>`;
}

function renderMedidas(p){
  const id = p.id, meds = p.medidas || [];
  const b = (i, f) => `m:${id}:${i}:${f}`;
  const rows = meds.map((m, i) => `<tr>
    <td class="w-desc">${cell(b(i, "d"), m.d, "", "text", 'placeholder="Ej.: pared norte, eje A-B"')}</td>
    <td style="width:70px">${cell(b(i, "n"), m.n, "n", "number", 'placeholder="1"')}</td>
    <td class="w-n">${cell(b(i, "l"), m.l, "n", "number")}</td>
    <td class="w-n">${cell(b(i, "a"), m.a, "n", "number")}</td>
    <td class="w-n">${cell(b(i, "h"), m.h, "n", "number")}</td>
    <td class="out" data-out="med-${id}-${i}"></td>
    <td><button class="ghost" data-act="delmed" data-id="${id}" data-i="${i}" aria-label="Eliminar medida">✕</button></td></tr>`).join("");
  return `<div class="sec"><h4><i style="background:var(--muted)"></i>Cómputo métrico</h4>
    <div class="tablewrap"><table><thead><tr><th>Descripción</th><th class="n">Veces</th><th class="n">Largo</th><th class="n">Ancho</th><th class="n">Alto</th><th class="n">Parcial</th><th></th></tr></thead><tbody>${rows}</tbody>
    <tfoot>${meds.length ? `<tr><td colspan="5">Cantidad total (${esc(p.unidad)}), pasa sola a la partida</td><td class="out strong" data-out="medtot-${id}"></td><td></td></tr>` : `<tr><td colspan="7" class="muted" style="font-size:.82rem">Opcional. Anote las medidas y la app calcula la cantidad: veces × largo × ancho × alto (deje vacío lo que no aplique).</td></tr>`}
    <tr><td colspan="7"><button class="link" data-act="addmed" data-id="${id}">+ Agregar medida</button></td></tr></tfoot></table></div></div>`;
}

function renderAlerts(q){
  if(q.estado === "aprobada" || q.estado === "rechazada") return "";
  const msgs = [], days = daysSince(q.fecha), dr = priceDrift(q), t0 = num(q.tasa), t1 = num(state.config.tasa);
  if(days > num(q.validez)) msgs.push(`Esta cotización venció hace ${days - num(q.validez)} días (se hizo el ${new Date(q.fecha + "T12:00:00").toLocaleDateString("es-VE")}).`);
  if(Math.abs(dr.pct) >= 0.5) msgs.push(`Con los precios actuales del catálogo, el costo directo ${dr.pct > 0 ? "sube" : "baja"} ${pct(Math.abs(dr.pct))} (${esc(state.config.moneda)} ${fmt(dr.a)} → ${fmt(dr.b)}).`);
  if(t0 && t1 && Math.abs(t1 - t0) / t0 >= 0.01) msgs.push(`La tasa pasó de ${fmt(t0)} a ${fmt(t1)} Bs/USD (${t1 > t0 ? "+" : ""}${pct((t1 - t0) / t0 * 100)}).`);
  if(!msgs.length) return "";
  return `<div class="note alert"><div>${msgs.map(m => `<div>${m}</div>`).join("")}</div><div class="toolbar">${Math.abs(dr.pct) >= 0.5 ? `<button data-act="refresh-prices">Actualizar precios</button>` : ""}${t0 && t1 && t0 !== t1 ? `<button data-act="tasa-now">Usar tasa actual</button>` : ""}${days > num(q.validez) ? `<button data-act="renew">Renovar fecha</button>` : ""}</div></div>`;
}

function renderSummary(q, R){
  const {T} = R, mon = esc(state.config.moneda), tasa = tasaOf(q);
  const bs = v => (tasa > 0 && state.config.moneda !== "Bs") ? `<em>Bs ${fmt(v * tasa)}</em>` : "";
  const parts = [["mat", T.mat, "Materiales"], ["eq", T.eq, "Equipos"], ["mo", T.mo, "Mano de obra"], ["adm", T.adm, "Administración"], ["util", T.util, "Utilidad"]];
  const base = parts.reduce((s, x) => s + x[1], 0) || 1;
  return `<div class="panel pad">
    <div class="tiles">
      <div class="tile"><small>Costo directo</small><strong>${fmt(T.cd)}</strong><em>${mon}</em></div>
      <div class="tile"><small>Administración</small><strong>${fmt(T.adm)}</strong><em>${mon}</em></div>
      <div class="tile"><small>Utilidad</small><strong>${fmt(T.util)}</strong><em>${mon}</em></div>
      <div class="tile"><small>Subtotal</small><strong>${fmt(T.subtotal)}</strong>${bs(T.subtotal) || `<em>${mon}</em>`}</div>
      <div class="tile"><small>IVA ${pct(num(q.iva))}</small><strong>${fmt(T.iva)}</strong><em>${mon}</em></div>
      <div class="tile total"><small>Total a cotizar</small><strong>${mon} ${fmt(T.total)}</strong>${bs(T.total)}</div>
    </div>
    <div class="bar" role="img" aria-label="Composición del precio">${parts.map(([k, v]) => `<span style="width:${(v / base * 100).toFixed(2)}%;background:var(--c-${k})"></span>`).join("")}</div>
    <div class="legend">${parts.map(([k, v, n]) => `<span><i style="background:var(--c-${k})"></i>${n} ${pct(v / base * 100)}</span>`).join("")}<span>Duración estimada ${fmt(T.dias)} días (partidas en secuencia)</span></div>
  </div>`;
}

function renderAnalysis(q, R){
  const {parts, T} = R;
  if(!parts.length) return `<div class="empty">Sin partidas.</div>`;
  const sorted = [...parts].sort((a, b) => b.c.total - a.c.total);
  const sub = T.subtotal || 1;
  const rows = sorted.map(({p, c}) => {
    const segs = [["mat", c.mat], ["eq", c.eq], ["mo", c.mo], ["adm", c.adm], ["util", c.util]];
    const s = c.pu || 1;
    return `<div class="an-row"><span class="lab" title="${esc(p.desc)}">${esc(p.desc || "Sin descripción")}</span>
      <span class="mini">${segs.map(([k, v]) => `<span style="width:${(v / s * 100).toFixed(2)}%;background:var(--c-${k})"></span>`).join("")}</span>
      <span class="num">${pct(c.total / sub * 100)}</span></div>`;
  }).join("");
  const matPct = T.mat / (T.cd || 1) * 100, moPct = T.mo / (T.cd || 1) * 100;
  const margen = T.util / (T.subtotal || 1) * 100;
  const top = sorted[0];
  const minPrice = T.cd + T.adm;
  const tbl = sorted.map(({p, c}) => `<tr><td>${esc(p.desc || "—")}</td><td>${esc(p.unidad)}</td><td class="out">${fmt(c.mat)}</td><td class="out">${fmt(c.eq)}</td><td class="out">${fmt(c.mo)}</td><td class="out">${fmt(c.cd)}</td><td class="out strong">${fmt(c.pu)}</td><td class="out">${fmt(c.rend)}</td><td class="out">${fmt(c.dias)}</td></tr>`).join("");
  return `<div class="pad" style="display:flex;flex-direction:column;gap:16px">
    <div class="note"><b>Lectura rápida.</b> La partida que más pesa es <b>${esc(top.p.desc || "sin descripción")}</b> (${pct(top.c.total / sub * 100)} del subtotal). Del costo directo, ${pct(matPct)} son materiales y ${pct(moPct)} mano de obra. Su margen de utilidad sobre el subtotal es ${pct(margen)}; el precio mínimo sin ganancia sería ${esc(state.config.moneda)} ${fmt(minPrice)} antes de IVA.</div>
    <div><h3 style="margin-bottom:6px">Peso de cada partida y composición de su precio unitario</h3>${rows}
    <div class="legend" style="margin-top:8px">${[["mat", "Materiales"], ["eq", "Equipos"], ["mo", "Mano de obra"], ["adm", "Administración"], ["util", "Utilidad"]].map(([k, n]) => `<span><i style="background:var(--c-${k})"></i>${n}</span>`).join("")}</div></div>
    <div class="tablewrap"><table><thead><tr><th>Partida</th><th>Und</th><th class="n">Materiales</th><th class="n">Equipos</th><th class="n">Mano obra</th><th class="n">Costo dir.</th><th class="n">P. unitario</th><th class="n">Rend./día</th><th class="n">Días</th></tr></thead><tbody>${tbl}</tbody></table></div>
  </div>`;
}

function renderValuaciones(q){
  q.vals = q.vals || [];
  const v = curVal(q), mon = esc(state.config.moneda);
  const chips = q.vals.map((x, i) => `<button data-act="selval" data-id="${x.id}" aria-pressed="${v && x.id === v.id}">Valuación ${i + 1}</button>`).join("");
  const head = `<div class="pad" style="display:flex;flex-direction:column;gap:12px">
    <div class="toolbar"><div class="cat-filter">${chips || `<span class="muted">Aún no hay valuaciones.</span>`}</div><span class="sp"></span><button class="primary" data-act="addval">+ Nueva valuación</button></div>
    <p class="muted" style="margin:0;font-size:.85rem">Registre lo ejecutado en cada período. La app acumula lo anterior, limita la amortización al anticipo contratado y calcula el monto a cobrar. ${q.estado !== "aprobada" ? "Normalmente se valúa una cotización ya <b>aprobada</b>." : ""}</p>
    <div class="grid-fields">${fld("q:antPct", "Anticipo / Amortización %", q.antPct ?? 0, "w2", "number")}${fld("q:retPct", "Retención (fiel cumplimiento) %", q.retPct ?? 0, "w2", "number")}<div class="w2" data-out="val-avance" style="align-self:end;font-size:.88rem"></div></div>`;
  if(!v) return head + `</div>`;
  const rows = q.partidas.map((p, i) => `<tr>
    <td class="idx">${i + 1}</td><td style="min-width:200px">${esc(p.desc)}</td><td>${esc(p.unidad)}</td>
    <td class="out">${qn(num(p.cantidad))}</td><td class="out" data-out="vant-${p.id}"></td>
    <td class="w-n"><input id="vq-${v.id}-${p.id}" class="n" type="number" step="any" inputmode="decimal" data-bind="vq:${v.id}:${p.id}" value="${esc(v.qty?.[p.id] ?? "")}" placeholder="0"></td>
    <td><button class="link" data-act="valfill" data-id="${p.id}" title="Completar lo que falta">Todo</button></td>
    <td class="out" data-out="vacu-${p.id}"></td><td class="out" data-out="vpct-${p.id}"></td><td class="out" data-out="vpu-${p.id}"></td><td class="out strong" data-out="vmon-${p.id}"></td></tr>`).join("");
  return head + `
    <div class="grid-fields">${fld(`v:${v.id}:fecha`, "Fecha de la valuación", v.fecha, "w2", "date")}${fld(`v:${v.id}:desde`, "Período desde", v.desde, "w2", "date")}${fld(`v:${v.id}:hasta`, "Período hasta", v.hasta, "w2", "date")}</div>
    <div class="tablewrap"><table><thead><tr><th>N°</th><th>Partida</th><th>Und</th><th class="n">Contratado</th><th class="n">Anterior</th><th class="n">Esta valuación</th><th></th><th class="n">Acumulado</th><th class="n">% Avance</th><th class="n">P.U.</th><th class="n">Monto</th></tr></thead><tbody>${rows}</tbody></table></div>
    <div class="apusum">
      <div><small>Monto bruto</small><b data-out="val-bruto"></b></div>
      <div><small>IVA</small><b data-out="val-iva"></b></div>
      <div><small>Amortización anticipo</small><b data-out="val-amort"></b></div>
      <div><small>Retención</small><b data-out="val-ret"></b></div>
      <div class="pu"><small>Total a cobrar (${mon})</small><b data-out="val-total"></b></div>
    </div>
    <div class="toolbar"><span class="sp"></span><button class="ghost" data-act="delval">Eliminar valuación</button><button class="primary" data-act="val-pdf">PDF / Compartir valuación</button></div>
  </div>`;
}

function valOutputs(q, out){
  const v = curVal(q);
  const accAll = q.vals?.length ? calcVal(q, q.vals[q.vals.length - 1]) : null;
  out["val-avance"] = accAll ? `Avance acumulado: <b>${pct(accAll.avance)}</b> (${esc(state.config.moneda)} ${fmt(accAll.acuTot)} de ${fmt(accAll.contrato)})` : "";
  if(!v) return;
  const V = calcVal(q, v);
  V.rows.forEach(r => {
    out[`vant-${r.p.id}`] = qn(r.ant);
    out[`vacu-${r.p.id}`] = qn(r.acu);
    out[`vpct-${r.p.id}`] = (r.pct > 100.01 ? "⚠ " : "") + pct(r.pct);
    out[`vpu-${r.p.id}`] = fmt(r.c.pu);
    out[`vmon-${r.p.id}`] = fmt(r.monto);
    const cellEl = document.querySelector(`[data-out="vpct-${r.p.id}"]`);
    if(cellEl) cellEl.classList.toggle("warn-text", r.pct > 100.01);
  });
  out["val-bruto"] = fmt(V.bruto);
  out["val-iva"] = fmt(V.iva);
  out["val-amort"] = "− " + fmt(V.amort) + (V.amortCapped ? " (tope)" : "");
  out["val-ret"] = "− " + fmt(V.ret);
  out["val-total"] = fmt(V.total);
}

/* ---------- actualización incremental de cálculos (sin recalcular toda la lista) ---------- */
function updateCalcs(){
  const q = curQ(); if(!q) return;
  const R = calcQuote(q);
  const out = {};
  R.parts.forEach(({p, c}) => {
    out["pu-" + p.id] = fmt(c.pu);
    out["tot-" + p.id] = fmt(c.total);
    const ci = $(`#p-${p.id}-cantidad`);
    if(ci) ci.classList.toggle("warn-input", num(p.cantidad) <= 0);
    if(ui.open[p.id]){
      const ri = $(`#p-${p.id}-rend`);
      if(ri) ri.classList.toggle("warn-input", num(p.rend) <= 0);
      p.mat.forEach((r, i) => out[`rt-${p.id}-mat-${i}`] = fmt(num(r.cant) * (1 + num(r.desp) / 100) * num(r.costo)));
      p.eq.forEach((r, i) => out[`rt-${p.id}-eq-${i}`] = fmt(num(r.cant) * num(r.costo) * depOf(r)));
      p.mo.forEach((r, i) => out[`rt-${p.id}-mo-${i}`] = fmt(num(r.cant) * num(r.jornal)));
      ["mat", "eqDia", "eq", "jornales", "prest", "bono", "moDia", "mo", "cd", "adm", "sub", "util", "pu"].forEach(k => out[`a-${p.id}-${k}`] = fmt(c[k]));
      out[`a-${p.id}-prestlab`] = `Prestaciones sociales ${pct(num(q.fcas))}`;
      out[`a-${p.id}-bonolab`] = `Bono alimentación (${fmt(c.nTrab)} trab. × ${fmt(num(q.bono))})`;
      out[`a-${p.id}-admlab`] = `Administración ${pct(num(q.admin))}`;
      out[`a-${p.id}-utillab`] = `Utilidad ${pct(num(q.utilidad))}`;
      out[`a-${p.id}-dias`] = `${fmt(c.dias)} días`;
      (p.medidas || []).forEach((m, i) => out[`med-${p.id}-${i}`] = qn(medParcial(m)));
      out[`medtot-${p.id}`] = qn(medTotal(p));
    }
  });
  if(hasChapters(q)){
    groupPartidas(R.parts).forEach((g, gi) => { if(g.cap) out[`capsub-${gi}`] = fmt(g.subtotal); });
  }
  if(ui.tab === "valuaciones") valOutputs(q, out);
  document.querySelectorAll("[data-out]").forEach(el => {
    const v = out[el.dataset.out];
    if(v !== undefined){
      if(el.dataset.out === "val-avance") el.innerHTML = v;
      else el.textContent = v;
    }
  });
  const sum = $("#sum"); if(sum) sum.innerHTML = renderSummary(q, R);
  if(ui.tab === "analisis"){ const tb = $("#tabbody"); if(tb) tb.innerHTML = renderAnalysis(q, R); }
  // Actualizar solo la fila activa de la lista lateral (O(1) en lugar de O(N))
  const mon = state.config.moneda;
  const qtot = document.querySelector(`[data-qtot="${q.id}"]`);
  if(qtot) qtot.textContent = `${mon} ${fmt(R.T.total)}`;
  const qtitle = document.querySelector(`[data-qtitle="${q.id}"]`);
  if(qtitle) qtitle.textContent = q.obra || "Sin título";
  const qsub = document.querySelector(`[data-qsub="${q.id}"]`);
  if(qsub) qsub.textContent = `${q.numero} · ${q.cliente || "Sin cliente"}`;
  const qpill = document.querySelector(`[data-qpill="${q.id}"]`);
  if(qpill){ qpill.textContent = q.estado; qpill.className = `pill ${q.estado}`; }
}

function renderDatalists(){
  let dl = $("#dls");
  if(!dl){ dl = document.createElement("div"); dl.id = "dls"; document.body.appendChild(dl); }
  const q = curQ();
  const caps = q ? quoteChapters(q) : [];
  dl.innerHTML =
    `<datalist id="dl-cli">${state.clients.map(c => `<option value="${esc(c.nombre)}">${esc(c.rif || "")}</option>`).join("")}</datalist>` +
    `<datalist id="dl-cap">${caps.map(c => `<option value="${esc(c)}"></option>`).join("")}</datalist>` +
    ["mat", "eq", "mo"].map(t => `<datalist id="dl-${t}">${state.catalog.filter(c => c.tipo === t).map(c => `<option value="${esc(c.desc)}">${esc(c.unidad)} · ${fmt(num(c.costo))}</option>`).join("")}</datalist>`).join("");
}

/* ---------- catálogo de insumos y partidas modelo ---------- */
function renderModels(){
  const c = state.config;
  const rows = state.library.map(p => {
    const k = calcPartida(p, c), n = p.mat.length + p.eq.length + p.mo.length;
    return `<tr><td>${esc(p.desc)}</td><td>${esc(p.unidad)}</td><td class="out">${fmt(num(p.rend))}</td><td class="out">${n}</td><td class="out strong">${fmt(k.pu)}</td><td><button class="ghost" data-act="delmodel" data-id="${p.id}" aria-label="Eliminar modelo">✕</button></td></tr>`;
  }).join("");
  return `<div class="panel pad" style="display:flex;flex-direction:column;gap:12px;max-width:1160px">
    <div class="toolbar"><h2>Partidas modelo</h2></div>
    <p class="muted" style="margin:0;max-width:70ch">Partidas con su APU listas para reutilizar. Se agregan desde <b>+ Partida</b> en cualquier cotización. Para crear o corregir un modelo, ajuste la partida dentro de una cotización y pulse <b>Modelo</b>.</p>
    ${rows ? `<div class="tablewrap"><table><thead><tr><th>Partida</th><th>Und</th><th class="n">Rend./día</th><th class="n">Insumos</th><th class="n">P.U. (${esc(c.moneda)})</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : `<div class="empty">Aún no hay partidas modelo.</div>`}
  </div>`;
}

function renderCatalog(){
  const seg = `<div class="cat-filter" style="margin-bottom:12px"><button data-act="catmode" data-v="ins" aria-pressed="${ui.catMode !== "mod"}">Insumos (${state.catalog.length})</button><button data-act="catmode" data-v="mod" aria-pressed="${ui.catMode === "mod"}">Partidas modelo (${state.library.length})</button></div>`;
  return seg + (ui.catMode === "mod" ? renderModels() : renderInsumos());
}

function renderInsumosRows(){
  const tipos = [["mat", "Materiales"], ["eq", "Equipos"], ["mo", "Mano de obra"]];
  const s = (ui.catSearch || "").trim().toLowerCase();
  const items = state.catalog.filter(c => (ui.catTipo === "all" || c.tipo === ui.catTipo) && (!s || [c.desc, c.unidad, c.fuente].join(" ").toLowerCase().includes(s)));
  if(!items.length) return `<div class="empty">${state.catalog.length ? "Sin insumos que coincidan con el filtro." : "No hay insumos en esta categoría."}</div>`;
  const rows = items.map(c => `<tr>
    <td style="width:150px"><select id="k-${c.id}-tipo" data-bind="k:${c.id}:tipo">${tipos.map(([v, n]) => `<option value="${v}" ${c.tipo === v ? "selected" : ""}>${n}</option>`).join("")}</select></td>
    <td style="min-width:300px"><input id="k-${c.id}-desc" data-bind="k:${c.id}:desc" value="${esc(c.desc)}"></td>
    <td style="width:95px"><input id="k-${c.id}-unidad" data-bind="k:${c.id}:unidad" value="${esc(c.unidad)}"></td>
    <td class="w-n"><input id="k-${c.id}-costo" class="n" type="number" step="any" inputmode="decimal" data-bind="k:${c.id}:costo" value="${esc(c.costo)}"></td>
    <td class="muted" style="font-size:.78rem;min-width:150px" data-out="kf-${c.id}">${esc(c.fuente || "Propio")}</td>
    <td><button class="ghost" data-act="delk" data-id="${c.id}" aria-label="Eliminar insumo">✕</button></td></tr>`).join("");
  return `<div class="tablewrap"><table><thead><tr><th>Tipo</th><th>Descripción</th><th>Unidad</th><th class="n">Costo (${esc(state.config.moneda)})</th><th>Fuente</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function renderInsumos(){
  const tipos = [["all", "Todos"], ["mat", "Materiales"], ["eq", "Equipos"], ["mo", "Mano de obra"]];
  return `<div class="panel pad" style="display:flex;flex-direction:column;gap:12px;max-width:1160px">
    <div class="toolbar"><h2>Catálogo de insumos</h2><span class="sp"></span>
      <button data-act="cat-export" title="Descargar catálogo en CSV">Exportar CSV</button>
      <label style="flex-direction:row;align-items:center;gap:6px;cursor:pointer;border:1px solid var(--line);padding:5px 10px;border-radius:6px;color:var(--ink);font-size:.9rem">Importar CSV<input id="cat-import" type="file" accept=".csv,text/csv" style="display:none"></label>
      <button data-act="loadref" title="Agrega o actualiza ${REF.length} insumos con precios de referencia de Venezuela">Ref. VE (${REF_FECHA})</button>
      <button class="primary" data-act="addk">+ Insumo</button>
    </div>
    <p class="muted" style="margin:0;max-width:72ch">Estos precios se sugieren al escribir en el APU. Cuando cambien los precios, edítelos aquí y use <b>Actualizar precios</b> en cada cotización.</p>
    <div class="toolbar">
      <div class="cat-filter">${tipos.map(([v, n]) => `<button data-act="cattipo" data-t="${v}" aria-pressed="${ui.catTipo === v}">${n} (${v === "all" ? state.catalog.length : state.catalog.filter(c => c.tipo === v).length})</button>`).join("")}</div>
      <span class="sp"></span>
      <input id="cat-search" placeholder="Buscar insumo por nombre o unidad…" value="${esc(ui.catSearch)}" style="max-width:280px" aria-label="Buscar insumo">
    </div>
    <div id="cat-table">${renderInsumosRows()}</div>
  </div>`;
}

/* ---------- ajustes ---------- */
function renderSettings(){
  const c = state.config;
  const f = (k, l, cls = "w2", type = "text") => fld("c:" + k, l, c[k], cls, type);
  const backupNote = c.lastBackup ? `Último respaldo: <b>${esc(c.lastBackup)}</b>.` : `Aún no ha descargado un respaldo manual.`;
  return `<div class="settings">
    <div class="panel pad"><h2 style="margin-bottom:12px">Datos de la empresa</h2>
      <div class="toolbar" style="margin-bottom:12px">${c.logo ? `<img class="logo-prev" src="${c.logo}" alt="Logo de la empresa"><button class="ghost" data-act="logo-del">Quitar logo</button>` : `<span class="muted">Sin logo</span>`}<label style="flex-direction:row;align-items:center;gap:8px"><span class="muted">${c.logo ? "Cambiar logo" : "Subir logo (PNG o JPG)"}</span><input id="logo-file" type="file" accept="image/png,image/jpeg,image/webp" style="width:auto"></label></div>
      <div class="grid-fields">${f("empresa", "Razón social", "w3")}${f("rif", "RIF", "w3")}${f("telefono", "Teléfono")}${f("email", "Correo")}${f("direccion", "Dirección")}
      <label class="w6">Condiciones comerciales (salen en el presupuesto)<textarea id="f-c-condiciones" data-bind="c:condiciones" rows="3">${esc(c.condiciones)}</textarea></label></div></div>
    <div class="panel pad"><h2 style="margin-bottom:12px">Moneda y tasa BCV</h2>
      <div class="grid-fields">
        <label class="w2">Moneda de cotización<select id="f-c-moneda" data-bind="c:moneda">${["USD", "Bs", "EUR"].map(m => `<option ${c.moneda === m ? "selected" : ""}>${m}</option>`).join("")}</select></label>
        <div class="w2 inline-row">${f("tasa", "Tasa de cambio (Bs/USD)", "", "number")}<button data-act="fetch-bcv" id="btn-bcv">Consultar BCV</button></div>
        <p class="muted w2" style="margin:0;font-size:.82rem;align-self:end">Con tasa &gt; 0, los totales muestran también el equivalente en Bs.</p>
      </div></div>
    <div class="panel pad"><h2 style="margin-bottom:4px">Porcentajes por defecto</h2><p class="muted" style="margin:0 0 12px;font-size:.85rem">Se copian a cada cotización nueva. Las existentes conservan los suyos.</p>
      <div class="grid-fields">${f("fcas", "Prestaciones sociales %", "w2", "number")}${f("bono", "Bono alimentación por trabajador/día", "w2", "number")}${f("admin", "Administración y gastos generales %", "w2", "number")}${f("utilidad", "Utilidad e imprevistos %", "w2", "number")}${f("iva", "IVA %", "w2", "number")}${f("validez", "Validez de cotizaciones (días)", "w2", "number")}</div></div>
    <div class="panel pad"><div class="toolbar"><div><h3 style="margin-bottom:2px">Respaldo y almacenamiento</h3><span class="muted" style="font-size:.84rem">Guardado automático en IndexedDB. ${backupNote}</span></div><span class="sp"></span><button class="primary" data-act="backup">Descargar respaldo (.json)</button><label style="flex-direction:row;align-items:center;gap:6px;cursor:pointer;border:1px solid var(--line);padding:6px 12px;border-radius:6px;color:var(--ink);font-size:.9rem">Restaurar<input id="restore" type="file" accept=".json,application/json" style="display:none"></label></div></div>
  </div>`;
}

/* ---------- clientes y diálogos ---------- */
function clientByName(n){ const k = String(n || "").trim().toLowerCase(); return k ? state.clients.find(c => c.nombre.trim().toLowerCase() === k) : null; }
function renderClients(){
  const s = ui.search.trim().toLowerCase(), mon = esc(state.config.moneda);
  const list = state.clients.filter(c => !s || [c.nombre, c.rif, c.telefono].join(" ").toLowerCase().includes(s));
  if(!list.length) return `<div class="empty">${state.clients.length ? "Sin resultados" : "Aún no hay clientes. Use + Cliente o Guardar cliente dentro de una cotización."}</div>`;
  return list.map(c => {
    const qs = state.quotes.filter(q => String(q.cliente).trim().toLowerCase() === c.nombre.trim().toLowerCase());
    const apr = qs.filter(q => q.estado === "aprobada").reduce((s, q) => s + calcQuote(q).T.total, 0);
    return `<div class="qitem" style="cursor:default"><b>${esc(c.nombre)}</b><span class="muted" style="font-size:.78rem">${qs.length} cot.</span>
      <small>${esc([c.rif, c.telefono].filter(Boolean).join(" · ") || "Sin datos")}</small><small class="num">${apr ? `Aprobado ${mon} ${fmt(apr)}` : ""}</small>
      <div class="toolbar" style="grid-column:1 / -1;margin-top:4px"><button class="link" data-act="cli-quotes" data-id="${c.id}">Ver cotizaciones</button><button class="link" data-act="cli-newq" data-id="${c.id}">Nueva cotización</button><button class="link" data-act="cli-edit" data-id="${c.id}">Editar</button></div></div>`;
  }).join("");
}
function openClient(c){
  ui.cliEdit = c ? c.id : null;
  ["nombre", "rif", "telefono", "email", "direccion"].forEach(k => { $("#cli-" + k).value = c ? (c[k] || "") : ""; });
  $("#cli-del").hidden = !c; $("#cli-title").textContent = c ? "Editar cliente" : "Nuevo cliente";
  try { $("#clidlg").showModal(); } catch(e){}
}
function fillClient(q, c){ q.cliente = c.nombre; q.clienteRif = c.rif || ""; q.clienteTel = c.telefono || ""; q.clienteEmail = c.email || ""; q.clienteDir = c.direccion || ""; }

function renderMatDialog(q){
  const {list, total} = materialsList(q), mon = esc(state.config.moneda);
  $("#mat-body").innerHTML = `<p class="muted" style="margin:0">${esc(q.numero)} · ${esc(q.obra)}. Cantidades con desperdicio incluido, redondeadas hacia arriba para comprar.</p>
    ${list.length ? `<div class="tablewrap"><table><thead><tr><th>Material</th><th>Und</th><th class="n">Necesario</th><th class="n">Comprar</th><th class="n">Costo</th><th class="n">Total</th></tr></thead><tbody>
    ${list.map(x => `<tr><td>${esc(x.desc)}</td><td>${esc(x.unidad)}</td><td class="out">${qn(x.cant)}</td><td class="out strong">${qn(x.compra)}</td><td class="out">${fmt(x.costo)}</td><td class="out">${fmt(x.total)}</td></tr>`).join("")}
    </tbody><tfoot><tr><td colspan="5"><b>Total estimado de materiales</b></td><td class="out strong">${mon} ${fmt(total)}</td></tr></tfoot></table></div>` : `<div class="empty">Esta cotización no tiene materiales.</div>`}`;
}

function openLib(){
  $("#lib-search").value = ""; renderLib();
  try { $("#libdlg").showModal(); } catch(e){}
  if(!isMobile()) setTimeout(() => $("#lib-search").focus(), 30);
}
function renderLib(){
  const q = curQ(), s = ($("#lib-search").value || "").trim().toLowerCase();
  const list = state.library.filter(p => !s || p.desc.toLowerCase().includes(s));
  $("#lib-list").innerHTML = list.length ? list.map(p => {
    const k = calcPartida(p, q || state.config);
    return `<button class="lib-item" data-act="addmodel" data-id="${p.id}"><b>${esc(p.desc)}</b><span class="num">${esc(state.config.moneda)} ${fmt(k.pu)}/${esc(p.unidad)}</span><small>${esc(p.unidad)} · rinde ${qn(num(p.rend))}/día · ${p.mat.length} materiales, ${p.eq.length} equipos, ${p.mo.length} oficios</small></button>`;
  }).join("") : `<div class="empty">${state.library.length ? "No hay modelos con ese nombre." : "Aún no hay partidas modelo."}</div>`;
}
