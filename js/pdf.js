"use strict";
/* ---------- generación de PDF (Presupuesto con capítulos, Anexos APU/Materiales/Medidas y Valuación) ---------- */

function clientLines(q){
  return [
    ["Cliente:", [q.cliente, q.clienteRif ? "RIF/CI " + q.clienteRif : ""].filter(Boolean).join("  ·  ")],
    ...(q.clienteTel || q.clienteEmail || q.clienteDir ? [["Contacto:", [q.clienteTel, q.clienteEmail, q.clienteDir].filter(Boolean).join("  ·  ")]] : []),
    ["Obra / servicio:", q.obra],
    ["Ubicación:", q.ubicacion]
  ];
}

function pdfHeaderBlock(doc, title, numero, lines){
  const c = state.config, W = doc.internal.pageSize.getWidth(), M = 14, BLUE = [31, 79, 209], INK = [24, 33, 47], MUTED = [93, 104, 120];
  let x0 = M, y = M;
  if(c.logo){
    try {
      const ip = doc.getImageProperties(c.logo);
      const h = 18, w = Math.min(48, ip.width / ip.height * h);
      doc.addImage(c.logo, ip.fileType || "PNG", M, y, w, h);
      x0 = M + w + 5;
    } catch(e){}
  }
  doc.setTextColor(...INK).setFont("helvetica", "bold").setFontSize(13).text(String(c.empresa || ""), x0, y + 5);
  doc.setFont("helvetica", "normal").setFontSize(8.5).setTextColor(...MUTED);
  doc.text([c.rif ? "RIF " + c.rif : "", c.direccion || "", [c.telefono, c.email].filter(Boolean).join("  ·  ")].filter(Boolean), x0, y + 10);
  doc.setTextColor(...BLUE).setFont("helvetica", "bold").setFontSize(16).text(title, W - M, y + 5, {align: "right"});
  doc.setTextColor(...INK).setFontSize(10).text(String(numero), W - M, y + 11, {align: "right"});
  doc.setFont("helvetica", "normal").setFontSize(8.5).setTextColor(...MUTED).text(lines, W - M, y + 15.5, {align: "right"});
  y += 26; doc.setDrawColor(...BLUE).setLineWidth(0.8).line(M, y, W - M, y);
  return y + 6;
}

function buildPDF(q, opts){
  const {jsPDF} = window.jspdf;
  const doc = new jsPDF({unit: "mm", format: "letter"});
  const c = state.config, R = calcQuote(q), mon = c.moneda, tasa = tasaOf(q);
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 14;
  const BLUE = [31, 79, 209], INK = [24, 33, 47], MUTED = [93, 104, 120];
  const fdate = d => { try { return new Date(d + "T12:00:00").toLocaleDateString("es-VE"); } catch(e){ return d; } };
  const venc = (() => { try { const d = new Date(q.fecha + "T12:00:00"); d.setDate(d.getDate() + num(q.validez)); return d.toLocaleDateString("es-VE"); } catch(e){ return ""; } })();

  let y = pdfHeaderBlock(doc, "PRESUPUESTO", q.numero, [`Fecha: ${fdate(q.fecha)}`, `Válido hasta: ${venc}`]);
  const kv = (k, v, yy) => {
    doc.setFont("helvetica", "bold").setFontSize(9.5).setTextColor(...INK).text(k, M, yy);
    const t = doc.splitTextToSize(String(v || "—"), W - 2 * M - 30);
    doc.setFont("helvetica", "normal").text(t, M + 30, yy);
    return yy + 5 * t.length;
  };
  clientLines(q).forEach(([k, t]) => { y = kv(k, t, y); });
  y += 2;

  const head = {fillColor: BLUE, textColor: 255, fontStyle: "bold", fontSize: 8.5};
  const base = {fontSize: 8.5, cellPadding: 1.8, lineColor: [217, 222, 230], textColor: INK};
  const bodyRows = [];
  if(hasChapters(q)){
    groupPartidas(R.parts).forEach(g => {
      if(g.cap) bodyRows.push([{content: g.cap, colSpan: 7, styles: {fontStyle: "bold", fillColor: [238, 242, 248], textColor: BLUE}}]);
      g.items.forEach(({p, c: k, idx}) => bodyRows.push([idx + 1, p.codigo || "", p.desc || "", p.unidad || "", qn(k.cant), fmt(k.pu), fmt(k.total)]));
      if(g.cap) bodyRows.push([{content: `Subtotal ${g.cap}`, colSpan: 6, styles: {fontStyle: "bold", halign: "right", fillColor: [248, 249, 252]}}, {content: fmt(g.subtotal), styles: {fontStyle: "bold", halign: "right", fillColor: [248, 249, 252]}}]);
    });
  } else {
    R.parts.forEach(({p, c: k}, i) => bodyRows.push([i + 1, p.codigo || "", p.desc || "", p.unidad || "", qn(k.cant), fmt(k.pu), fmt(k.total)]));
  }

  doc.autoTable({
    startY: y, margin: {left: M, right: M}, theme: "grid", headStyles: head, styles: base,
    head: [["N°", "Código", "Descripción", "Und", "Cantidad", "P. unitario", "Total"]],
    body: bodyRows,
    columnStyles: {0: {cellWidth: 9, halign: "center"}, 1: {cellWidth: 18}, 3: {cellWidth: 12}, 4: {cellWidth: 20, halign: "right"}, 5: {cellWidth: 24, halign: "right"}, 6: {cellWidth: 26, halign: "right"}}
  });
  y = doc.lastAutoTable.finalY + 3;
  if(y + 34 > H - 14){ doc.addPage(); y = M + 6; }
  const yTot = y;
  const tot = [["Subtotal", `${mon} ${fmt(R.T.subtotal)}`], [`IVA ${qn(num(q.iva))} %`, `${mon} ${fmt(R.T.iva)}`], ["TOTAL", `${mon} ${fmt(R.T.total)}`]];
  if(tasa > 0 && mon !== "Bs") tot.push([`Equivalente en Bs (tasa ${fmt(tasa)})`, `Bs ${fmt(R.T.total * tasa)}`]);
  doc.autoTable({
    startY: y, margin: {left: W - M - 95, right: M}, theme: "plain", styles: {fontSize: 9, cellPadding: 1.6, textColor: INK}, body: tot,
    columnStyles: {1: {halign: "right"}},
    didParseCell: d => {
      if(d.row.index === 2){ d.cell.styles.fontStyle = "bold"; d.cell.styles.fontSize = 11; d.cell.styles.textColor = BLUE; }
      if(d.row.index === 3){ d.cell.styles.textColor = MUTED; d.cell.styles.fontSize = 8; }
    }
  });
  y = doc.lastAutoTable.finalY + 6;
  doc.setDrawColor(...INK).setLineWidth(0.3).line(M, yTot + 20, M + 70, yTot + 20);
  doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(...INK).text(String(c.empresa || ""), M, yTot + 25);
  doc.setFontSize(7.5).setTextColor(...MUTED).text("Firma y sello", M, yTot + 29);
  y = Math.max(y, yTot + 34);

  const para = (title, txt) => {
    if(!txt) return;
    const t = doc.splitTextToSize(String(txt), W - 2 * M);
    if(y + 6 + t.length * 4.2 > H - 20){ doc.addPage(); y = M; }
    doc.setFont("helvetica", "bold").setFontSize(9).setTextColor(...INK).text(title, M, y);
    doc.setFont("helvetica", "normal").setTextColor(...MUTED).text(t, M, y + 4.5);
    y += 6 + t.length * 4.2;
  };
  para("Notas", q.notas); para("Condiciones", c.condiciones);

  if(opts.apu){
    doc.addPage(); y = M;
    doc.setFont("helvetica", "bold").setFontSize(13).setTextColor(...BLUE).text("Anexo A · Análisis de precios unitarios", M, y + 4); y += 10;
    R.parts.forEach(({p, c: k}, i) => {
      const sec = t => [{content: t, colSpan: 5, styles: {fontStyle: "bold", fillColor: [238, 242, 248]}}];
      const row = (t, v, bold) => [{content: t, colSpan: 4, styles: bold ? {fontStyle: "bold"} : {}}, {content: fmt(v), styles: {halign: "right", fontStyle: bold ? "bold" : "normal"}}];
      const body = [];
      if(p.mat.length){ body.push(sec("Materiales")); p.mat.forEach(r => body.push([r.desc, r.unidad, qn(num(r.cant) * (1 + num(r.desp) / 100)), fmt(num(r.costo)), fmt(num(r.cant) * (1 + num(r.desp) / 100) * num(r.costo))])); body.push(row("Total materiales", k.mat, true)); }
      if(p.eq.length){ body.push(sec("Equipos y herramientas")); p.eq.forEach(r => body.push([r.desc, "día", qn(num(r.cant) * depOf(r)), fmt(num(r.costo)), fmt(num(r.cant) * num(r.costo) * depOf(r))])); body.push(row(`Unitario equipos (${fmt(k.eqDia)} ÷ ${qn(k.rend)})`, k.eq, true)); }
      if(p.mo.length){
        body.push(sec("Mano de obra"));
        p.mo.forEach(r => body.push([r.desc, "jornal", qn(num(r.cant)), fmt(num(r.jornal)), fmt(num(r.cant) * num(r.jornal))]));
        body.push(row(`Prestaciones sociales ${qn(num(q.fcas))} %`, k.prest));
        if(k.bono) body.push(row("Bono de alimentación", k.bono));
        body.push(row(`Unitario mano de obra (${fmt(k.moDia)} ÷ ${qn(k.rend)})`, k.mo, true));
      }
      body.push(row("Costo directo", k.cd, true));
      body.push(row(`Administración ${qn(num(q.admin))} %`, k.adm));
      body.push(row(`Utilidad ${qn(num(q.utilidad))} %`, k.util));
      body.push([{content: `PRECIO UNITARIO (${mon}/${p.unidad})`, colSpan: 4, styles: {fontStyle: "bold", textColor: BLUE}}, {content: fmt(k.pu), styles: {halign: "right", fontStyle: "bold", textColor: BLUE}}]);
      doc.autoTable({
        startY: y, margin: {left: M, right: M}, theme: "grid", rowPageBreak: "avoid",
        head: [[{content: `${i + 1}. ${p.desc}  ·  ${qn(k.cant)} ${p.unidad}  ·  rendimiento ${qn(k.rend)} ${p.unidad}/día`, colSpan: 5}], ["Descripción", "Und", "Cant.", "Costo", "Total"]],
        headStyles: head, styles: {...base, fontSize: 8, cellPadding: 1.5},
        columnStyles: {1: {cellWidth: 16}, 2: {cellWidth: 18, halign: "right"}, 3: {cellWidth: 22, halign: "right"}, 4: {cellWidth: 24, halign: "right"}}, body
      });
      y = doc.lastAutoTable.finalY + 6;
    });
  }
  if(opts.mat){
    const {list, total} = materialsList(q);
    doc.addPage(); y = M;
    doc.setFont("helvetica", "bold").setFontSize(13).setTextColor(...BLUE).text(`Anexo ${opts.apu ? "B" : "A"} · Lista de materiales`, M, y + 4); y += 10;
    doc.autoTable({
      startY: y, margin: {left: M, right: M}, theme: "grid", headStyles: head, styles: base,
      head: [["Material", "Und", "Necesario", "Comprar", "Costo", "Total"]],
      body: [...list.map(x => [x.desc, x.unidad, qn(x.cant), qn(x.compra), fmt(x.costo), fmt(x.total)]), [{content: "Total estimado de materiales", colSpan: 5, styles: {fontStyle: "bold"}}, {content: `${mon} ${fmt(total)}`, styles: {fontStyle: "bold", halign: "right"}}]],
      columnStyles: {1: {cellWidth: 14}, 2: {cellWidth: 22, halign: "right"}, 3: {cellWidth: 20, halign: "right"}, 4: {cellWidth: 20, halign: "right"}, 5: {cellWidth: 26, halign: "right"}}
    });
  }
  if(opts.med){
    const parts = q.partidas.filter(p => p.medidas?.length);
    doc.addPage(); y = M;
    const letter = String.fromCharCode(65 + (opts.apu ? 1 : 0) + (opts.mat ? 1 : 0));
    doc.setFont("helvetica", "bold").setFontSize(13).setTextColor(...BLUE).text(`Anexo ${letter} · Cómputos métricos`, M, y + 4); y += 10;
    if(!parts.length){ doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(...MUTED).text("Las partidas de este presupuesto no tienen medidas detalladas.", M, y); }
    parts.forEach(p => {
      const i = q.partidas.indexOf(p) + 1;
      doc.autoTable({
        startY: y, margin: {left: M, right: M}, theme: "grid", rowPageBreak: "avoid", headStyles: head, styles: {...base, fontSize: 8},
        head: [[{content: `${i}. ${p.desc}`, colSpan: 6}], ["Descripción", "Veces", "Largo", "Ancho", "Alto", "Parcial"]],
        body: [...p.medidas.map(m => [m.d || "", m.n === "" ? "" : qn(num(m.n)), m.l === "" ? "" : qn(num(m.l)), m.a === "" ? "" : qn(num(m.a)), m.h === "" ? "" : qn(num(m.h)), qn(medParcial(m))]), [{content: `Total (${p.unidad})`, colSpan: 5, styles: {fontStyle: "bold"}}, {content: qn(medTotal(p)), styles: {fontStyle: "bold", halign: "right"}}]],
        columnStyles: {1: {cellWidth: 16, halign: "right"}, 2: {cellWidth: 20, halign: "right"}, 3: {cellWidth: 20, halign: "right"}, 4: {cellWidth: 20, halign: "right"}, 5: {cellWidth: 24, halign: "right"}}
      });
      y = doc.lastAutoTable.finalY + 5;
    });
  }
  const n = doc.getNumberOfPages();
  for(let i = 1; i <= n; i++){
    doc.setPage(i); doc.setFont("helvetica", "normal").setFontSize(7.5).setTextColor(...MUTED);
    doc.text(`${c.empresa || ""} · ${q.numero}`, M, H - 8);
    doc.text(`Página ${i} de ${n}`, W - M, H - 8, {align: "right"});
  }
  return doc.output("blob");
}

async function pdfAction(mode){
  const q = curQ(); if(!q) return;
  if(!window.jspdf?.jsPDF){ toast("No se pudo cargar el generador de PDF."); return; }
  const opts = {apu: $("#pdf-apu").checked, mat: $("#pdf-mat").checked, med: $("#pdf-med").checked};
  let blob; try { blob = buildPDF(q, opts); } catch(e){ console.error(e); toast("No se pudo crear el PDF."); return; }
  const name = `${q.numero}-${slug(q.obra) || "presupuesto"}.pdf`;
  $("#pdfdlg").close();
  if(mode === "share" && canShareFiles()){
    try { await navigator.share({files: [new File([blob], name, {type: "application/pdf"})], title: `Presupuesto ${q.numero}`, text: `Presupuesto ${q.numero} · ${q.obra}`}); return; }
    catch(e){ if(e && e.name === "AbortError") return; }
  }
  await offerFile(name, blob, "application/pdf");
}

function buildValPDF(q, v){
  const {jsPDF} = window.jspdf;
  const doc = new jsPDF({unit: "mm", format: "letter", orientation: "landscape"});
  const c = state.config, mon = c.moneda, V = calcVal(q, v);
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 14;
  const BLUE = [31, 79, 209], INK = [24, 33, 47], MUTED = [93, 104, 120];
  const fd = d => d ? new Date(d + "T12:00:00").toLocaleDateString("es-VE") : "—";
  let y = pdfHeaderBlock(doc, `VALUACIÓN N° ${V.n}`, `Presupuesto ${q.numero}`, [`Fecha: ${fd(v.fecha)}`, `Período: ${fd(v.desde)} al ${fd(v.hasta)}`]);
  clientLines(q).forEach(([k, t]) => {
    doc.setFont("helvetica", "bold").setFontSize(9.5).setTextColor(...INK).text(k, M, y);
    doc.setFont("helvetica", "normal").text(doc.splitTextToSize(String(t || "—"), W - 2 * M - 30), M + 30, y);
    y += 5;
  });
  y += 2;
  doc.autoTable({
    startY: y, margin: {left: M, right: M}, theme: "grid",
    headStyles: {fillColor: BLUE, textColor: 255, fontStyle: "bold", fontSize: 8},
    styles: {fontSize: 8, cellPadding: 1.6, lineColor: [217, 222, 230], textColor: INK},
    head: [["N°", "Partida", "Und", "Contratado", "Anterior", "Esta valuación", "Acumulado", "% Avance", "P. unitario", "Monto"]],
    body: V.rows.map((r, i) => [i + 1, r.p.desc, r.p.unidad, qn(r.c.cant), qn(r.ant), qn(r.cur), qn(r.acu), pct(r.pct), fmt(r.c.pu), fmt(r.monto)]),
    columnStyles: {0: {cellWidth: 9, halign: "center"}, 2: {cellWidth: 12}, 3: {halign: "right", cellWidth: 22}, 4: {halign: "right", cellWidth: 20}, 5: {halign: "right", cellWidth: 24}, 6: {halign: "right", cellWidth: 22}, 7: {halign: "right", cellWidth: 18}, 8: {halign: "right", cellWidth: 24}, 9: {halign: "right", cellWidth: 26}}
  });
  y = doc.lastAutoTable.finalY + 3;
  if(y + 48 > H - 14){ doc.addPage(); y = M + 6; }
  const tot = [["Monto bruto de esta valuación", `${mon} ${fmt(V.bruto)}`], [`IVA ${qn(num(q.iva))} %`, `${mon} ${fmt(V.iva)}`]];
  if(V.amort) tot.push([`Amortización de anticipo ${qn(num(q.antPct))} %${V.amortCapped ? " (tope)" : ""}`, `- ${mon} ${fmt(V.amort)}`]);
  if(V.ret) tot.push([`Retención ${qn(num(q.retPct))} %`, `- ${mon} ${fmt(V.ret)}`]);
  tot.push(["TOTAL A COBRAR", `${mon} ${fmt(V.total)}`]);
  const tasa = tasaOf(q); if(tasa > 0 && mon !== "Bs") tot.push([`Equivalente en Bs (tasa ${fmt(tasa)})`, `Bs ${fmt(V.total * tasa)}`]);
  const yT = y, last = tot.length - 1, totalRow = tasa > 0 && mon !== "Bs" ? last - 1 : last;
  doc.autoTable({
    startY: y, margin: {left: W - M - 110, right: M}, theme: "plain", styles: {fontSize: 9, cellPadding: 1.5, textColor: INK}, body: tot, columnStyles: {1: {halign: "right"}},
    didParseCell: d => {
      if(d.row.index === totalRow){ d.cell.styles.fontStyle = "bold"; d.cell.styles.fontSize = 11; d.cell.styles.textColor = BLUE; }
      if(d.row.index === last && totalRow !== last){ d.cell.styles.textColor = MUTED; d.cell.styles.fontSize = 8; }
    }
  });
  doc.setFont("helvetica", "normal").setFontSize(8.5).setTextColor(...MUTED).text([`Avance acumulado de la obra: ${pct(V.avance)}`, `Ejecutado acumulado: ${mon} ${fmt(V.acuTot)} de ${mon} ${fmt(V.contrato)} (sin IVA)`], M, yT + 4);
  const ys = yT + 32;
  doc.setDrawColor(...INK).setLineWidth(0.3).line(M, ys, M + 60, ys).line(M + 75, ys, M + 135, ys);
  doc.setFontSize(8.5).setTextColor(...INK).text(["Elaborado por", String(c.empresa || "")], M, ys + 4.5).text(["Revisado y aprobado por", String(q.cliente || "Cliente")], M + 75, ys + 4.5);
  const n = doc.getNumberOfPages();
  for(let i = 1; i <= n; i++){
    doc.setPage(i); doc.setFont("helvetica", "normal").setFontSize(7.5).setTextColor(...MUTED);
    doc.text(`${c.empresa || ""} · ${q.numero} · Valuación ${V.n}`, M, H - 8);
    doc.text(`Página ${i} de ${n}`, W - M, H - 8, {align: "right"});
  }
  return doc.output("blob");
}

async function sharePdf(blob, name, title){
  if(canShareFiles()){
    try { await navigator.share({files: [new File([blob], name, {type: "application/pdf"})], title, text: title}); return; }
    catch(e){ if(e && e.name === "AbortError") return; }
  }
  await offerFile(name, blob, "application/pdf");
}
