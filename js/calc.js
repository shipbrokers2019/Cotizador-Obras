"use strict";
/* ---------- cálculos APU, capítulos, cómputos, materiales y valuaciones ---------- */
function depOf(r){ return (r.dep === "" || r.dep == null) ? 1 : num(r.dep); }

function calcPartida(p, q){
  const rend = num(p.rend) > 0 ? num(p.rend) : 1;
  const mat = (p.mat || []).reduce((s, r) => s + num(r.cant) * (1 + num(r.desp) / 100) * num(r.costo), 0);
  const eqDia = (p.eq || []).reduce((s, r) => s + num(r.cant) * num(r.costo) * depOf(r), 0);
  const nTrab = (p.mo || []).reduce((s, r) => s + num(r.cant), 0);
  const jornales = (p.mo || []).reduce((s, r) => s + num(r.cant) * num(r.jornal), 0);
  const prest = jornales * num(q.fcas) / 100;
  const bono = nTrab * num(q.bono);
  const moDia = jornales + prest + bono;
  const eq = eqDia / rend, mo = moDia / rend;
  const cd = mat + eq + mo;
  const adm = cd * num(q.admin) / 100;
  const sub = cd + adm;
  const util = sub * num(q.utilidad) / 100;
  const pu = r2(sub + util);
  const cant = num(p.cantidad);
  return {rend, mat, eqDia, eq, nTrab, jornales, prest, bono, moDia, mo, cd, adm, sub, util, pu, cant, total: r2(pu * cant), dias: cant / rend};
}

function calcQuote(q){
  const parts = (q.partidas || []).map(p => ({p, c: calcPartida(p, q)}));
  const T = {mat: 0, eq: 0, mo: 0, adm: 0, util: 0, cd: 0, dias: 0, subtotal: 0};
  parts.forEach(({c}) => {
    T.mat += c.mat * c.cant;
    T.eq += c.eq * c.cant;
    T.mo += c.mo * c.cant;
    T.adm += c.adm * c.cant;
    T.util += c.util * c.cant;
    T.cd += c.cd * c.cant;
    T.dias += c.dias;
    T.subtotal += c.total;
  });
  T.subtotal = r2(T.subtotal);
  T.iva = r2(T.subtotal * num(q.iva) / 100);
  T.total = r2(T.subtotal + T.iva);
  return {parts, T};
}

function hasChapters(q){
  return (q.partidas || []).some(p => String(p.capitulo || "").trim() !== "");
}

function groupPartidas(parts){
  const groups = [];
  let cur = null;
  parts.forEach((item, idx) => {
    const cap = String(item.p.capitulo || "").trim();
    if(!cur || cur.cap !== cap){
      cur = {cap, items: [], subtotal: 0};
      groups.push(cur);
    }
    cur.items.push({...item, idx});
    cur.subtotal = r2(cur.subtotal + item.c.total);
  });
  return groups;
}

function quoteChapters(q){
  const set = new Set();
  (q.partidas || []).forEach(p => { const c = String(p.capitulo || "").trim(); if(c) set.add(c); });
  return [...set];
}

/* ---------- cómputos métricos ---------- */
function medParcial(m){
  const f = v => (v === "" || v == null) ? 1 : num(v);
  const dims = [m.l, m.a, m.h].filter(v => v !== "" && v != null);
  if(!dims.length && (m.n === "" || m.n == null)) return 0;
  return f(m.n) * f(m.l) * f(m.a) * f(m.h);
}
function medTotal(p){ return r3((p.medidas || []).reduce((s, m) => s + medParcial(m), 0)); }

/* ---------- lista de materiales ---------- */
const INT_U = ["und", "sac", "rll", "par", "jgo", "gal", "cñt", "pto", "tubo"];
function buyQty(u, x){
  if(INT_U.includes(String(u).toLowerCase())) return Math.ceil(x - 1e-9);
  return x < 10 ? Math.ceil(x * 10 - 1e-9) / 10 : Math.ceil(x - 1e-9);
}
function materialsList(q){
  const map = new Map();
  (q.partidas || []).forEach(p => (p.mat || []).forEach(r => {
    if(!String(r.desc).trim()) return;
    const k = String(r.desc).trim().toLowerCase() + "|" + r.unidad;
    const it = map.get(k) || {desc: String(r.desc).trim(), unidad: r.unidad, cant: 0, costo: num(r.costo)};
    it.cant += num(r.cant) * (1 + num(r.desp) / 100) * num(p.cantidad);
    it.costo = num(r.costo);
    map.set(k, it);
  }));
  const list = [...map.values()].map(it => {
    const compra = buyQty(it.unidad, it.cant);
    return {...it, compra, total: r2(compra * it.costo)};
  });
  list.sort((a, b) => b.total - a.total);
  return {list, total: r2(list.reduce((s, x) => s + x.total, 0))};
}

/* ---------- precios de catálogo, tasa y vigencia ---------- */
function applyCatalogPrices(p){
  ["mat", "eq", "mo"].forEach(sec => (p[sec] || []).forEach(r => {
    const it = state.catalog.find(c => c.tipo === sec && c.desc.trim().toLowerCase() === String(r.desc).trim().toLowerCase());
    if(it){ if(sec === "mo") r.jornal = it.costo; else r.costo = it.costo; }
  }));
}
const tasaOf = q => num(q?.tasa) || num(state.config.tasa);
function daysSince(d){ try { return Math.floor((Date.now() - new Date(d + "T12:00:00").getTime()) / 864e5); } catch(e){ return 0; } }
function priceDrift(q){
  const clone = JSON.parse(JSON.stringify(q));
  clone.partidas.forEach(applyCatalogPrices);
  const a = calcQuote(q).T.cd, b = calcQuote(clone).T.cd;
  return {a, b, pct: a ? (b - a) / a * 100 : 0};
}

/* ---------- valuaciones (con tope de amortización de anticipo) ---------- */
function calcVal(q, v){
  const vals = q.vals || [];
  const idx = vals.indexOf(v);
  const prev = idx > 0 ? vals.slice(0, idx) : [];
  const R = calcQuote(q);
  const rows = R.parts.map(({p, c}) => {
    const ant = prev.reduce((s, x) => s + num(x.qty?.[p.id]), 0);
    const cur = num(v.qty?.[p.id]);
    const acu = ant + cur;
    return {p, c, ant, cur, acu, pct: c.cant ? acu / c.cant * 100 : 0, monto: r2(cur * c.pu), montoAcu: r2(acu * c.pu)};
  });
  const bruto = r2(rows.reduce((s, r) => s + r.monto, 0));
  const acuTot = r2(rows.reduce((s, r) => s + r.montoAcu, 0));
  const antPct = num(q.antPct);
  const antMax = r2(R.T.subtotal * antPct / 100);
  // Calcular amortización acumulada previa sin exceder el anticipo contratado
  let amortPrev = 0;
  if(antPct > 0 && idx > 0){
    for(let i = 0; i < idx; i++){
      const pv = vals[i];
      const pBruto = r2(R.parts.reduce((s, {p, c}) => s + r2(num(pv.qty?.[p.id]) * c.pu), 0));
      const pAmort = Math.min(r2(pBruto * antPct / 100), Math.max(0, r2(antMax - amortPrev)));
      amortPrev = r2(amortPrev + pAmort);
    }
  }
  const rawAmort = r2(bruto * antPct / 100);
  const remAnt = Math.max(0, r2(antMax - amortPrev));
  const amort = antPct > 0 ? Math.min(rawAmort, remAnt) : 0;
  const amortCapped = antPct > 0 && rawAmort > remAnt + 0.005;
  const ret = r2(bruto * num(q.retPct) / 100);
  const iva = r2(bruto * num(q.iva) / 100);
  return {
    rows, bruto, amort, amortCapped, antMax, antRestante: Math.max(0, r2(remAnt - amort)),
    ret, iva, total: r2(bruto + iva - amort - ret),
    acuTot, avance: R.T.subtotal ? acuTot / R.T.subtotal * 100 : 0,
    contrato: R.T.subtotal, n: idx + 1
  };
}

function calcKPIs(quotes){
  let aprobadas = 0, activas = 0, vencidas = 0;
  quotes.forEach(q => {
    if(q.estado === "aprobada") aprobadas += calcQuote(q).T.total;
    else if(q.estado === "borrador" || q.estado === "enviada"){
      activas++;
      if(daysSince(q.fecha) > num(q.validez)) vencidas++;
    }
  });
  return {aprobadas: r2(aprobadas), activas, vencidas};
}
