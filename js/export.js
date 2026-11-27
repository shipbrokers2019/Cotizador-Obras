"use strict";
/* ---------- exportación: CSV, Excel (.xlsx nativo multi-hoja), HTML y utilidades de descarga ---------- */

async function offerFile(filename, data, mime){
  if(!window.claude){
    try {
      const blob = data instanceof Blob ? data : new Blob([data], {type: (mime || "text/plain") + ";charset=utf-8"});
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast("Descargado: " + filename);
      return;
    } catch(e){}
  }
  if(S.downloads){
    try { await S.downloads.save({filename, data}); toast("Archivo listo: " + filename); return; }
    catch(e){ if(e && /declin|cancel|reject/i.test(String(e.code || e.message || ""))) return; }
  }
  if(typeof data !== "string"){ toast("La descarga no está disponible en esta vista."); return; }
  try { await navigator.clipboard.writeText(data); toast("No se pudo descargar aquí; se copió el contenido al portapapeles."); }
  catch(e){ toast("La descarga no está disponible en esta vista."); }
}

const canShareFiles = () => {
  try { return !window.claude && !!navigator.canShare && navigator.canShare({files: [new File(["x"], "x.pdf", {type: "application/pdf"})]}); }
  catch(e){ return false; }
};
const canShareText = () => !window.claude && !!navigator.share;

/* ---------- CSV de cotización, materiales y catálogo ---------- */
function quoteCSV(q){
  const R = calcQuote(q);
  const e = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const n = v => r2(v).toFixed(2).replace(".", ",");
  const lines = [["N°", "Capítulo", "Código", "Descripción", "Unidad", "Cantidad", "Materiales/u", "Equipos/u", "Mano de obra/u", "Costo directo/u", "Precio unitario", "Total"].map(e).join(";")];
  R.parts.forEach(({p, c}, i) => lines.push([i + 1, p.capitulo || "", p.codigo, p.desc, p.unidad, n(c.cant), n(c.mat), n(c.eq), n(c.mo), n(c.cd), n(c.pu), n(c.total)].map(e).join(";")));
  lines.push(["", "", "", "Subtotal", "", "", "", "", "", "", "", n(R.T.subtotal)].map(e).join(";"));
  lines.push(["", "", "", "IVA", "", "", "", "", "", "", "", n(R.T.iva)].map(e).join(";"));
  lines.push(["", "", "", "TOTAL", "", "", "", "", "", "", "", n(R.T.total)].map(e).join(";"));
  return "\uFEFF" + lines.join("\n");
}

function matText(q){
  const {list, total} = materialsList(q), mon = state.config.moneda;
  return `*Lista de materiales*\n${q.numero} · ${q.obra}\n\n` + list.map(x => `• ${qn(x.compra)} ${x.unidad} · ${x.desc}`).join("\n") + `\n\nTotal estimado: ${mon} ${fmt(total)}\n${state.config.empresa}`;
}

function matCSV(q){
  const {list, total} = materialsList(q);
  const e = v => `"${String(v ?? "").replace(/"/g, '""')}"`, n = v => r2(v).toFixed(2).replace(".", ",");
  return "\uFEFF" + [["Material", "Unidad", "Necesario", "Comprar", "Costo", "Total"].map(e).join(";"), ...list.map(x => [x.desc, x.unidad, n(x.cant), n(x.compra), n(x.costo), n(x.total)].map(e).join(";")), ["Total", "", "", "", "", n(total)].map(e).join(";")].join("\n");
}

function catalogCSV(){
  const e = v => `"${String(v ?? "").replace(/"/g, '""')}"`, n = v => r2(num(v)).toFixed(2).replace(".", ",");
  const rows = [["Tipo", "Descripción", "Unidad", "Costo", "Fuente"].map(e).join(";")];
  state.catalog.forEach(c => rows.push([c.tipo, c.desc, c.unidad, n(c.costo), c.fuente || "Propio"].map(e).join(";")));
  return "\uFEFF" + rows.join("\n");
}

function parseCSVLine(line, sep){
  const out = []; let cur = "", inQ = false;
  for(let i = 0; i < line.length; i++){
    const ch = line[i];
    if(inQ){
      if(ch === '"' && line[i + 1] === '"'){ cur += '"'; i++; }
      else if(ch === '"') inQ = false;
      else cur += ch;
    } else {
      if(ch === '"') inQ = true;
      else if(ch === sep){ out.push(cur.trim()); cur = ""; }
      else cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function importCatalogCSVText(text){
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter(l => l.trim());
  if(lines.length < 2) return {add: 0, upd: 0};
  const sep = lines[0].includes(";") ? ";" : ",";
  let add = 0, upd = 0;
  for(let i = 1; i < lines.length; i++){
    const cols = parseCSVLine(lines[i], sep);
    if(cols.length < 4) continue;
    let tipo = cols[0].toLowerCase();
    if(tipo.startsWith("mat")) tipo = "mat";
    else if(tipo.startsWith("eq")) tipo = "eq";
    else if(tipo.startsWith("mo") || tipo.startsWith("mano")) tipo = "mo";
    else continue;
    const desc = cols[1].trim();
    if(!desc) continue;
    const unidad = cols[2].trim() || (tipo === "mo" ? "jornal" : tipo === "eq" ? "día" : "und");
    const costo = num(cols[3]);
    const fuente = (cols[4] || "").trim() || ("Importado CSV · " + new Date().toLocaleDateString("es-VE"));
    const ex = state.catalog.find(c => c.tipo === tipo && c.desc.trim().toLowerCase() === desc.toLowerCase());
    if(ex){ ex.unidad = unidad; ex.costo = costo; ex.fuente = fuente; upd++; }
    else { state.catalog.push({id: uid8(), tipo, desc, unidad, costo, fuente}); add++; }
  }
  return {add, upd};
}

/* ---------- Generador nativo de Excel (.xlsx OOXML, 100% offline, sin dependencias) ---------- */
const _crcTable = (() => {
  const t = new Uint32Array(256);
  for(let i = 0; i < 256; i++){
    let c = i;
    for(let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[i] = c >>> 0;
  }
  return t;
})();

function _crc32(bytes){
  let c = 0xFFFFFFFF;
  for(let i = 0; i < bytes.length; i++) c = _crcTable[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function _buildZip(files){
  const enc = new TextEncoder();
  const entries = files.map(f => ({name: enc.encode(f.name), data: enc.encode(f.content)}));
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  entries.forEach(({name, data}) => {
    const crc = _crc32(data);
    const lh = new Uint8Array(30 + name.length);
    const lv = new DataView(lh.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(8, 0, true); // STORE
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, name.length, true);
    lh.set(name, 30);
    localParts.push(lh, data);

    const ch = new Uint8Array(46 + name.length);
    const cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(10, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true);
    ch.set(name, 46);
    centralParts.push(ch);

    offset += lh.length + data.length;
  });
  const cdSize = centralParts.reduce((s, a) => s + a.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);
  return new Blob([...localParts, ...centralParts, eocd], {type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
}

function _xmlEsc(s){
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "");
}

function _colRef(idx){
  let s = "", n = idx + 1;
  while(n > 0){ const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); }
  return s;
}

function _sheetXml(rows){
  const body = rows.map((row, rIdx) => {
    const cells = row.map((val, cIdx) => {
      if(val === "" || val == null) return "";
      const ref = _colRef(cIdx) + (rIdx + 1);
      const isObj = typeof val === "object" && val !== null;
      const v = isObj ? val.v : val;
      const s = isObj && val.s ? ` s="${val.s}"` : "";
      if(typeof v === "number" && isFinite(v)){
        return `<c r="${ref}"${s || ' s="2"'}><v>${v}</v></c>`;
      }
      return `<c r="${ref}" t="inlineStr"${s}><is><t>${_xmlEsc(v)}</t></is></c>`;
    }).filter(Boolean).join("");
    return `<row r="${rIdx + 1}">${cells}</row>`;
  }).join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${body}</sheetData></worksheet>`;
}

function buildQuoteXLSX(q){
  const R = calcQuote(q), c = state.config, mon = c.moneda, tasa = tasaOf(q);
  const H = t => ({v: t, s: 1});
  const B = t => ({v: t, s: 3});
  const BN = v => ({v: r2(v), s: 4});

  // Hoja 1: Presupuesto
  const s1 = [
    [B(c.empresa || "Cotizador APU"), "", "", "", "", B("PRESUPUESTO"), B(q.numero)],
    ["Cliente:", q.cliente || "", "", "", "", "Fecha:", q.fecha || ""],
    ["Obra:", q.obra || "", "", "", "", "Moneda:", mon],
    ["Ubicación:", q.ubicacion || "", "", "", "", "Tasa Bs/USD:", tasa || ""],
    [],
    [H("N°"), H("Capítulo"), H("Código"), H("Descripción"), H("Und"), H("Cantidad"), H("P. Unitario"), H("Total")]
  ];
  const useCaps = hasChapters(q);
  if(useCaps){
    groupPartidas(R.parts).forEach(g => {
      if(g.cap) s1.push(["", B(g.cap)]);
      g.items.forEach(({p, c: k, idx}) => s1.push([idx + 1, p.capitulo || "", p.codigo || "", p.desc || "", p.unidad || "", r3(k.cant), r2(k.pu), r2(k.total)]));
      if(g.cap) s1.push(["", "", "", B("Subtotal " + g.cap), "", "", "", BN(g.subtotal)]);
    });
  } else {
    R.parts.forEach(({p, c: k}, i) => s1.push([i + 1, "", p.codigo || "", p.desc || "", p.unidad || "", r3(k.cant), r2(k.pu), r2(k.total)]));
  }
  s1.push([]);
  s1.push(["", "", "", "", "", "", B("Subtotal"), BN(R.T.subtotal)]);
  s1.push(["", "", "", "", "", "", B(`IVA (${num(q.iva)}%)`), BN(R.T.iva)]);
  s1.push(["", "", "", "", "", "", B("TOTAL " + mon), BN(R.T.total)]);
  if(tasa > 0 && mon !== "Bs") s1.push(["", "", "", "", "", "", B("Equivalente Bs"), BN(R.T.total * tasa)]);

  // Hoja 2: APUs
  const s2 = [[H("Partida"), H("Sección"), H("Descripción"), H("Und"), H("Cantidad"), H("% Desp / Factor"), H("Costo / Jornal"), H("Subtotal")]];
  R.parts.forEach(({p, c: k}, i) => {
    const label = `${i + 1}. ${p.desc} (${p.unidad}, rend. ${k.rend}/día)`;
    (p.mat || []).forEach(r => s2.push([label, "Material", r.desc, r.unidad, num(r.cant), num(r.desp), num(r.costo), r2(num(r.cant) * (1 + num(r.desp) / 100) * num(r.costo))]));
    (p.eq || []).forEach(r => s2.push([label, "Equipo", r.desc, "día", num(r.cant), depOf(r), num(r.costo), r2(num(r.cant) * num(r.costo) * depOf(r))]));
    (p.mo || []).forEach(r => s2.push([label, "Mano de obra", r.desc, "jornal", num(r.cant), 1, num(r.jornal), r2(num(r.cant) * num(r.jornal))]));
    s2.push([label, B("Resumen"), "Costo directo", p.unidad, "", "", "", BN(k.cd)]);
    s2.push([label, B("Resumen"), `Administración (${num(q.admin)}%)`, p.unidad, "", "", "", BN(k.adm)]);
    s2.push([label, B("Resumen"), `Utilidad (${num(q.utilidad)}%)`, p.unidad, "", "", "", BN(k.util)]);
    s2.push([label, B("Resumen"), B("PRECIO UNITARIO"), p.unidad, "", "", "", BN(k.pu)]);
    s2.push([]);
  });

  // Hoja 3: Materiales
  const mat = materialsList(q);
  const s3 = [
    [H("Material"), H("Unidad"), H("Necesario"), H("Comprar"), H("Costo"), H("Total")],
    ...mat.list.map(x => [x.desc, x.unidad, r2(x.cant), r2(x.compra), r2(x.costo), r2(x.total)]),
    ["", "", "", "", B("Total materiales"), BN(mat.total)]
  ];

  // Hoja 4: Valuaciones (si existen)
  const sheets = [
    {name: "Presupuesto", rows: s1},
    {name: "APUs", rows: s2},
    {name: "Materiales", rows: s3}
  ];
  if(q.vals && q.vals.length){
    const s4 = [[H("Valuación"), H("Fecha"), H("Partida"), H("Und"), H("Contratado"), H("Anterior"), H("Esta Val."), H("Acumulado"), H("% Avance"), H("P.U."), H("Monto")]];
    q.vals.forEach((v, vi) => {
      const V = calcVal(q, v);
      V.rows.forEach(r => s4.push([`Val. ${vi + 1}`, v.fecha || "", r.p.desc, r.p.unidad, r2(r.c.cant), r2(r.ant), r2(r.cur), r2(r.acu), r2(r.pct), r2(r.c.pu), r2(r.monto)]));
      s4.push([`Val. ${vi + 1}`, "", B("Total a cobrar (neto)"), "", "", "", "", "", "", "", BN(V.total)]);
      s4.push([]);
    });
    sheets.push({name: "Valuaciones", rows: s4});
  }

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="3">
    <font><sz val="10"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><name val="Calibri"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1F4FD1"/></patternFill></fill>
  </fills>
  <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="5">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
    <xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
    <xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>
    <xf numFmtId="4" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyNumberFormat="1"/>
  </cellXfs>
</styleSheet>`;

  const files = [
    {
      name: "[Content_Types].xml",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`
    },
    {
      name: "_rels/.rels",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`
    },
    {
      name: "xl/workbook.xml",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${_xmlEsc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`
    },
    {name: "xl/styles.xml", content: stylesXml},
    ...sheets.map((s, i) => ({name: `xl/worksheets/sheet${i + 1}.xml`, content: _sheetXml(s.rows)}))
  ];
  return _buildZip(files);
}
