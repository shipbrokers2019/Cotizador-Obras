"use strict";
/* ---------- datos de ejemplo ---------- */
function exampleData(){
  const config = {empresa: "Mi Empresa C.A.", rif: "J-00000000-0", telefono: "", email: "", direccion: "Valencia, Carabobo",
    moneda: "USD", tasa: REF_TASA, fcas: 110, bono: 0, admin: 15, utilidad: 10, iva: 16, validez: 7,
    condiciones: "Precios sujetos a variación según disponibilidad de materiales. Forma de pago: 50 % de anticipo y 50 % contra entrega."};
  return {config: {...config, seedVersion: SEED_VERSION}, catalog: refItems(), quotes: [superOctanosQuote(config, "COT-2026-006"), pliegoQuote(config, "COT-2026-005"), officeQuote(config, "COT-2026-004"), ...seedQuotes(config, ["COT-2026-001", "COT-2026-002", "COT-2026-003"])], library: seedLibrary(config)};
}
function seedQuotes(c, nums){
  const ref = (t, d) => { const r = REF.find(x => x[0] === t && x[1] === d); if(!r) throw new Error("Insumo no encontrado: " + d); return r; };
  const m = (d, cant, desp = 0) => { const r = ref("mat", d); return {desc: d, unidad: r[2], cant, desp, costo: r[3]}; };
  const e = (d, cant = 1, dep = 1) => ({desc: d, cant, costo: ref("eq", d)[3], dep});
  const w = (d, cant = 1) => ({desc: d, cant, jornal: ref("mo", d)[3]});
  const P = (codigo, desc, unidad, cantidad, rend, mat, eq, mo) => ({id: uid8(), codigo, desc, unidad, cantidad, rend, mat, eq, mo});
  const H = () => e("Herramientas menores");
  const base = (numero, obra, ubicacion, notas, partidas) => ({id: uid8(), numero, estado: "borrador", fecha: today(), validez: num(c.validez) || 7, tasa: num(c.tasa), vals: [],
    cliente: "Por definir", obra, ubicacion, notas, fcas: c.fcas, bono: c.bono, admin: c.admin, utilidad: c.utilidad, iva: c.iva, partidas, updated: Date.now()});
  const conc = (vol, cem) => [m("Cemento Portland tipo I saco 42,5 kg", r2(vol * cem * 100) / 100, 3), m("Arena lavada", r2(vol * 0.55 * 1000) / 1000, 5), m("Piedra picada 3/4\"", r2(vol * 0.8 * 1000) / 1000, 5), m("Agua", r2(vol * 0.2 * 1000) / 1000)];
  const acera = base(nums[0], "Construcción de acera y brocales de concreto", "Por definir",
    "Cantidades de referencia: 100 m2 de acera (e=10 cm) y 60 ml de brocal 15x40 cm. Ajústelas según el levantamiento en sitio.", [
    P("01", "Replanteo y trazado de acera y brocales", "m2", 100, 200, [], [H()], [w("Albañil oficial"), w("Ayudante")]),
    P("02", "Demolición de acera existente de concreto e=10 cm", "m2", 100, 15, [], [e("Martillo demoledor eléctrico (alquiler)"), H()], [w("Albañil oficial"), w("Ayudante", 2)]),
    P("03", "Carga manual y bote de escombros en camión volteo", "m3", 12, 18, [], [e("Camión volteo 6 m3 con chofer (alquiler)")], [w("Obrero general", 3)]),
    P("04", "Excavación manual para fundación de brocal", "m3", 6, 3, [], [H()], [w("Obrero general", 2)]),
    P("05", "Relleno con granzón compactado e=10 cm (sub-base)", "m3", 10, 8, [m("Granzón para relleno", 1.25, 0)], [e("Compactadora tipo canguro (alquiler)"), H()], [w("Albañil oficial"), w("Obrero general", 2)]),
    P("06", "Encofrado de madera para brocales y bordes de acera", "m2", 40, 15,
      [m("Tabla de encofrado 1\"x10\"x3 m", 0.35, 5), m("Listón de madera 2\"x2\"x3 m", 0.3, 5), m("Clavos de 2 1/2\"", 0.15, 5), m("Alambre dulce N° 18", 0.05, 5)], [H()], [w("Carpintero de obra"), w("Ayudante")]),
    P("07", "Brocal de concreto f'c=180 kg/cm2, sección 15x40 cm", "ml", 60, 12, conc(0.06, 6.5), [e("Mezcladora de 1 saco (alquiler)"), H()], [w("Albañil oficial"), w("Ayudante", 2)]),
    P("08", "Acera de concreto f'c=180 kg/cm2 e=10 cm con malla electrosoldada", "m2", 100, 20,
      [...conc(0.10, 6.5), m("Malla electrosoldada 6x6 (rollo 40 m2)", 0.025, 10)], [e("Mezcladora de 1 saco (alquiler)"), e("Vibrador de concreto (alquiler, 8 h)", 1, 0.5), H()], [w("Albañil oficial", 2), w("Ayudante", 3)]),
    P("09", "Juntas de dilatación selladas con asfalto", "ml", 40, 60, [m("Sellador asfáltico para juntas", 0.2, 5)], [H()], [w("Albañil oficial"), w("Ayudante")]),
    P("10", "Limpieza final de obra", "m2", 100, 300, [], [H()], [w("Obrero general", 2)])
  ]);
  const banos = base(nums[1], "Remodelación de baños de oficinas", "Por definir",
    "Base de cálculo: 2 baños (damas y caballeros) con 4 pocetas, 3 urinarios y 4 lavamanos; 60 m2 de paredes y 24 m2 de piso. Precios de piezas sanitarias estimados: confírmelos con su proveedor.", [
    P("01", "Desmontaje de piezas sanitarias existentes", "und", 11, 6, [], [H()], [w("Plomero"), w("Ayudante")]),
    P("02", "Demolición de revestimiento cerámico en paredes", "m2", 60, 25, [], [e("Martillo demoledor eléctrico (alquiler)", 1, 0.5), H()], [w("Albañil oficial"), w("Ayudante", 2)]),
    P("03", "Demolición de piso cerámico existente", "m2", 24, 20, [], [e("Martillo demoledor eléctrico (alquiler)"), H()], [w("Albañil oficial"), w("Ayudante", 2)]),
    P("04", "Carga y bote de escombros", "m3", 6, 12, [], [e("Camión volteo 6 m3 con chofer (alquiler)")], [w("Obrero general", 2)]),
    P("05", "Punto de aguas blancas CPVC 1/2\" y 1\" (fluxómetros)", "pto", 11, 4,
      [m("Tubería CPVC 1/2\" (6 m)", 0.5, 5), m("Conexiones CPVC 1/2\" (juego)", 1), m("Pega para PVC/CPVC (1/4 gal)", 0.1)], [H()], [w("Plomero"), w("Ayudante")]),
    P("06", "Punto de aguas negras PVC 4\" y 2\"", "pto", 11, 3,
      [m("Tubería PVC 4\" (6 m)", 0.3, 5), m("Tubería PVC sanitaria 2\" (6 m)", 0.3, 5), m("Conexiones PVC sanitarias (juego)", 1), m("Pega para PVC/CPVC (1/4 gal)", 0.1)], [H()], [w("Plomero"), w("Ayudante")]),
    P("07", "Friso liso en paredes con friso listo", "m2", 60, 12.5, [m("Friso listo saco 25 kg", 0.35, 5), m("Agua", 0.005)], [H()], [w("Frisador"), w("Ayudante", 0.5)]),
    P("08", "Revestimiento de paredes con cerámica 30x60 cm", "m2", 60, 8,
      [m("Cerámica de pared 30x60 cm", 1, 8), m("Pego para cerámica saco 20 kg", 0.25, 3), m("Porcelana (fragua)", 0.3)], [e("Cortadora de cerámica"), H()], [w("Albañil oficial"), w("Ayudante")]),
    P("09", "Piso de porcelanato 60x60 cm antideslizante", "m2", 24, 10,
      [m("Porcelanato 60x60 cm", 1, 8), m("Pego para cerámica saco 20 kg", 0.3, 3), m("Porcelana (fragua)", 0.3)], [e("Cortadora de cerámica"), H()], [w("Albañil oficial"), w("Ayudante")]),
    P("10", "Suministro e instalación de poceta con fluxómetro", "und", 4, 3,
      [m("Poceta para fluxómetro, porcelana blanca", 1), m("Fluxómetro para poceta 1\"", 1), m("Kit de instalación sanitaria (anclaje, cera, conexiones)", 1)], [H()], [w("Plomero"), w("Ayudante")]),
    P("11", "Suministro e instalación de urinario con fluxómetro", "und", 3, 3,
      [m("Urinario de porcelana para fluxómetro", 1), m("Fluxómetro para urinario 3/4\"", 1), m("Kit de instalación sanitaria (anclaje, cera, conexiones)", 1)], [H()], [w("Plomero"), w("Ayudante")]),
    P("12", "Suministro e instalación de lavamanos con grifería temporizada", "und", 4, 4,
      [m("Lavamanos de porcelana", 1), m("Grifería temporizada para lavamanos", 1), m("Sifón y llave de arresto para lavamanos", 1)], [H()], [w("Plomero"), w("Ayudante")]),
    P("13", "Cubículos de división sanitaria", "und", 4, 2, [m("Cubículo sanitario (panel, puerta y herrajes)", 1)], [H()], [w("Carpintero de obra"), w("Ayudante")]),
    P("14", "Accesorios: espejos y dispensadores (juego por baño)", "jgo", 2, 2,
      [m("Espejo 60x80 cm", 1), m("Dispensador de papel higiénico jumbo", 2), m("Dispensador de jabón líquido", 1), m("Dispensador de papel toalla", 1)], [H()], [w("Albañil oficial")]),
    P("15", "Punto de iluminación con lámpara LED", "pto", 6, 6,
      [m("Cable eléctrico #12 AWG", 8, 5), m("Tubería conduit, cajetín y accesorios (por punto)", 1), m("Lámpara LED de techo 18 W", 1)], [H()], [w("Electricista"), w("Ayudante")]),
    P("16", "Pintura de techos con pintura vinílica, dos manos", "m2", 30, 40, [m("Pintura vinílica interior (galón)", 0.08, 5)], [H()], [w("Pintor"), w("Ayudante", 0.5)]),
    P("17", "Limpieza final y retiro de desechos", "m2", 24, 60, [], [H()], [w("Obrero general")])
  ]);
  const maleza = base(nums[2], "Desmalezamiento en instalaciones petroleras", "Por definir",
    "Base de cálculo: 2,5 ha (2 ha con desmalezadora y 0,5 ha manual, 1 ha = 10.000 m2) y 10 días de trabajo. Todo trabajo en instalaciones petroleras requiere permiso de trabajo y análisis de riesgo (ATS) aprobados por el custodio de la instalación. Revise si aplica la convención colectiva petrolera, que eleva el costo de mano de obra.", [
    P("01", "Movilización y desmovilización de personal y equipos", "glb", 1, 1, [], [e("Camioneta pick-up 4x4 con chofer", 2), e("Camión volteo 6 m3 con chofer (alquiler)")], [w("Supervisor de campo")]),
    P("02", "Supervisión de campo e inspección de seguridad (HSE)", "día", 10, 1, [], [e("Camioneta pick-up 4x4 con chofer")], [w("Supervisor de campo"), w("Inspector de seguridad (HSE)")]),
    P("03", "Dotación de equipo de protección personal (por trabajador)", "und", 10, 10,
      [m("Casco de seguridad", 1), m("Botas de seguridad", 1), m("Lentes de seguridad", 1), m("Guantes de trabajo", 3), m("Protector auditivo", 1), m("Uniforme de trabajo (braga)", 1)], [], []),
    P("04", "Delimitación y señalización del área de trabajo", "rll", 2, 4, [m("Cinta de precaución (rollo 300 m)", 1, 10)], [H()], [w("Obrero general")]),
    P("05", "Desmalezamiento mecánico con desmalezadora", "ha", 2, 0.3,
      [m("Gasolina (estación dolarizada)", 25, 5), m("Aceite 2 tiempos", 1, 5), m("Nylon para desmalezadora 3 mm", 2, 5)], [e("Desmalezadora a gasolina (guadaña)", 2)], [w("Operador de desmalezadora", 2), w("Obrero general", 2)]),
    P("06", "Desmalezamiento manual con machete en áreas restringidas", "ha", 0.5, 0.1, [], [e("Herramientas menores", 4)], [w("Obrero general", 4)]),
    P("07", "Recolección, carga y bote de material vegetal", "m3", 120, 30, [], [e("Camión volteo 6 m3 con chofer (alquiler)")], [w("Obrero general", 4)]),
    P("08", "Control químico con herbicida en cunetas y patio de tanques", "ha", 0.5, 0.25, [m("Herbicida glifosato 48 %", 4, 5)], [e("Fumigadora de espalda", 2)], [w("Obrero general", 2)])
  ]);
  return [acera, banos, maleza];
}
function pliegoQuote(c, numero){
  const ref = (t, d) => { const r = REF.find(x => x[0] === t && x[1] === d); if(!r) throw new Error("Insumo no encontrado: " + d); return r; };
  const rows = [
      ["1.1", "LOCALIZACION - REPLANTEO OBRA", "m2", 620.9, 300, [["Listón de madera 2\"x2\"x3 m", 0.02, 0], ["Clavos de 2 1/2\"", 0.005, 0], ["Nylon de construcción (rollo)", 0.005, 0]], [["Estación total con topógrafo (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Ayudante", 2]]],
      ["1.2", "CERRAMIENTO TELA FIB. TEJIDA H=2.00 M", "ml", 150, 40, [["Tela de fibra tejida para cerramiento h=2 m", 1, 5], ["Vara redonda de madera 3 m", 0.4, 5], ["Clavos de 2 1/2\"", 0.03, 0]], [["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Ayudante", 1]]],
      ["1.3", "EXCAVACION MANUAL", "m3", 24.02, 3, [], [["Herramientas menores", 1, 1]], [["Obrero general", 2]]],
      ["1.4", "EXCAVACION MECANICA", "m3", 73.67, 120, [], [["Retroexcavadora con operador (alquiler)", 1, 1]], [["Obrero general", 1]]],
      ["1.5", "COMPACTACION DE RELLENO MANUALMENTE", "m3", 55.08, 10, [["Agua", 0.05, 0]], [["Compactadora tipo canguro (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Obrero general", 2]]],
      ["1.6", "SUB-BASE GRANULAR", "m3", 25.44, 12, [["Sub-base granular", 1.25, 0], ["Agua", 0.05, 0]], [["Compactadora tipo canguro (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Obrero general", 2]]],
      ["1.7", "BASE GRANULAR", "m3", 16.96, 12, [["Base granular", 1.25, 0], ["Agua", 0.05, 0]], [["Compactadora tipo canguro (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Obrero general", 2]]],
      ["1.8", "RETIRO DE ESCOMBROS A ESCOMBRERA", "m3", 129.29, 24, [], [["Camión volteo 6 m3 con chofer (alquiler)", 1, 1]], [["Obrero general", 3]]],
      ["2.1", "CONCRETO SOLADO ESPESOR E=0.075 M", "m2", 31.45, 40, [["Cemento Portland tipo I saco 42,5 kg", 0.45, 3], ["Arena lavada", 0.037, 5], ["Piedra picada 3/4\"", 0.06, 5], ["Agua", 0.014, 0]], [["Mezcladora de 1 saco (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Ayudante", 2]]],
      ["2.2", "CONCRETO CICLOPEO 3000 PSI CON FORMALETA", "m3", 13.01, 5, [["Cemento Portland tipo I saco 42,5 kg", 5.1, 3], ["Arena lavada", 0.3, 5], ["Piedra picada 3/4\"", 0.48, 5], ["Agua", 0.114, 0], ["Piedra rajón", 0.4, 5], ["Tabla de encofrado 1\"x10\"x3 m", 0.7, 5], ["Listón de madera 2\"x2\"x3 m", 0.6, 5], ["Clavos de 2 1/2\"", 0.3, 5]], [["Mezcladora de 1 saco (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Carpintero de obra", 1], ["Ayudante", 3]]],
      ["2.3", "CONCRETO ZAPATAS 3000 PSI INC. FORMALETA", "m3", 14.52, 5, [["Cemento Portland tipo I saco 42,5 kg", 8.5, 3], ["Arena lavada", 0.5, 5], ["Piedra picada 3/4\"", 0.8, 5], ["Agua", 0.19, 0], ["Tabla de encofrado 1\"x10\"x3 m", 0.7, 5], ["Listón de madera 2\"x2\"x3 m", 0.6, 5], ["Clavos de 2 1/2\"", 0.3, 5], ["Curador de concreto tipo Antisol", 0.5, 0]], [["Mezcladora de 1 saco (alquiler)", 1, 1], ["Vibrador de concreto (alquiler, 8 h)", 1, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Carpintero de obra", 1], ["Ayudante", 3]]],
      ["2.4", "CONCRETO PEDESTAL", "m3", 4.07, 2, [["Cemento Portland tipo I saco 42,5 kg", 8.5, 3], ["Arena lavada", 0.5, 5], ["Piedra picada 3/4\"", 0.8, 5], ["Agua", 0.19, 0], ["Tabla de encofrado 1\"x10\"x3 m", 2.8, 5], ["Listón de madera 2\"x2\"x3 m", 2.4, 5], ["Clavos de 2 1/2\"", 1.2, 5], ["Curador de concreto tipo Antisol", 0.5, 0]], [["Mezcladora de 1 saco (alquiler)", 1, 1], ["Vibrador de concreto (alquiler, 8 h)", 1, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Carpintero de obra", 1], ["Ayudante", 3]]],
      ["2.5", "CONCRETO VIGAS DE AMARRE DE CIMENTACION", "m3", 11.01, 4, [["Cemento Portland tipo I saco 42,5 kg", 8.5, 3], ["Arena lavada", 0.5, 5], ["Piedra picada 3/4\"", 0.8, 5], ["Agua", 0.19, 0], ["Tabla de encofrado 1\"x10\"x3 m", 1.75, 5], ["Listón de madera 2\"x2\"x3 m", 1.5, 5], ["Clavos de 2 1/2\"", 0.75, 5], ["Curador de concreto tipo Antisol", 0.5, 0]], [["Mezcladora de 1 saco (alquiler)", 1, 1], ["Vibrador de concreto (alquiler, 8 h)", 1, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Carpintero de obra", 1], ["Ayudante", 3]]],
      ["2.6", "CONCRETO COLUMNAS Y PANTALLAS 3000 PSI", "m3", 22.4, 2.5, [["Cemento Portland tipo I saco 42,5 kg", 8.5, 3], ["Arena lavada", 0.5, 5], ["Piedra picada 3/4\"", 0.8, 5], ["Agua", 0.19, 0], ["Tabla de encofrado 1\"x10\"x3 m", 3.15, 5], ["Listón de madera 2\"x2\"x3 m", 2.7, 5], ["Clavos de 2 1/2\"", 1.35, 5], ["Curador de concreto tipo Antisol", 0.5, 0], ["Desmoldante para encofrado", 0.5, 0]], [["Mezcladora de 1 saco (alquiler)", 1, 1], ["Vibrador de concreto (alquiler, 8 h)", 1, 1], ["Andamio tubular, cuerpo (alquiler)", 4, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Carpintero de obra", 2], ["Ayudante", 3]]],
      ["2.7", "ACERO DE REFUERZO", "kg", 29857, 350, [["Cabilla corrugada 1/2\"", 1, 5], ["Alambre dulce N° 18", 0.03, 0]], [["Cizalla y dobladora de cabilla", 1, 1], ["Herramientas menores", 1, 1]], [["Herrero / ferrallista", 2], ["Ayudante", 2]]],
      ["2.8", "PLACA ALIGERADA H=0.40 CM", "m2", 465.66, 25, [["Cemento Portland tipo I saco 42,5 kg", 1.53, 3], ["Arena lavada", 0.09, 5], ["Piedra picada 3/4\"", 0.144, 5], ["Agua", 0.034, 0], ["Casetón de anime (EPS) para losa aligerada", 0.22, 3], ["Alquiler de encofrado de losa: puntales, cerchas y tableros (m2/mes)", 1, 0], ["Malla electrosoldada 6x6 (rollo 40 m2)", 0.025, 10], ["Curador de concreto tipo Antisol", 0.2, 0], ["Desmoldante para encofrado", 0.1, 0]], [["Mezcladora de 1 saco (alquiler)", 1, 1], ["Vibrador de concreto (alquiler, 8 h)", 1, 1], ["Winche o pluma de elevación (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Maestro de obra", 1], ["Albañil oficial", 2], ["Carpintero de obra", 2], ["Ayudante", 6]]],
      ["2.9", "PLACA ALIGERADA H=0.30 CM", "m2", 25, 25, [["Cemento Portland tipo I saco 42,5 kg", 1.19, 3], ["Arena lavada", 0.07, 5], ["Piedra picada 3/4\"", 0.112, 5], ["Agua", 0.027, 0], ["Casetón de anime (EPS) para losa aligerada", 0.16, 3], ["Alquiler de encofrado de losa: puntales, cerchas y tableros (m2/mes)", 1, 0], ["Malla electrosoldada 6x6 (rollo 40 m2)", 0.025, 10], ["Curador de concreto tipo Antisol", 0.2, 0], ["Desmoldante para encofrado", 0.1, 0]], [["Mezcladora de 1 saco (alquiler)", 1, 1], ["Vibrador de concreto (alquiler, 8 h)", 1, 1], ["Winche o pluma de elevación (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Maestro de obra", 1], ["Albañil oficial", 2], ["Carpintero de obra", 2], ["Ayudante", 6]]],
      ["2.10", "CONCRETO VIGA AEREA", "m3", 2.62, 2.5, [["Cemento Portland tipo I saco 42,5 kg", 8.5, 3], ["Arena lavada", 0.5, 5], ["Piedra picada 3/4\"", 0.8, 5], ["Agua", 0.19, 0], ["Tabla de encofrado 1\"x10\"x3 m", 2.8, 5], ["Listón de madera 2\"x2\"x3 m", 2.4, 5], ["Clavos de 2 1/2\"", 1.2, 5], ["Curador de concreto tipo Antisol", 0.5, 0], ["Alquiler de encofrado de losa: puntales, cerchas y tableros (m2/mes)", 4, 0]], [["Mezcladora de 1 saco (alquiler)", 1, 1], ["Vibrador de concreto (alquiler, 8 h)", 1, 1], ["Winche o pluma de elevación (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Carpintero de obra", 2], ["Ayudante", 3]]],
      ["2.11", "ANTEPISO E=0.07 M INCLUYE MALLA ELECT.", "m2", 169.6, 45, [["Cemento Portland tipo I saco 42,5 kg", 0.595, 3], ["Arena lavada", 0.035, 5], ["Piedra picada 3/4\"", 0.056, 5], ["Agua", 0.013, 0], ["Malla electrosoldada 6x6 (rollo 40 m2)", 0.025, 10], ["Alambre dulce N° 18", 0.02, 0], ["Curador de concreto tipo Antisol", 0.2, 0]], [["Mezcladora de 1 saco (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 2], ["Ayudante", 3]]],
      ["2.12", "CONCRETO FONDO FOSO", "m3", 1.2, 3, [["Cemento Portland tipo I saco 42,5 kg", 8.5, 3], ["Arena lavada", 0.5, 5], ["Piedra picada 3/4\"", 0.8, 5], ["Agua", 0.19, 0], ["Tabla de encofrado 1\"x10\"x3 m", 0.7, 5], ["Listón de madera 2\"x2\"x3 m", 0.6, 5], ["Clavos de 2 1/2\"", 0.3, 5], ["Curador de concreto tipo Antisol", 0.5, 0]], [["Mezcladora de 1 saco (alquiler)", 1, 1], ["Vibrador de concreto (alquiler, 8 h)", 1, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Carpintero de obra", 1], ["Ayudante", 2]]],
      ["2.13", "CONCRETO ESCALERA 3000 PSI", "m3", 6.21, 1.5, [["Cemento Portland tipo I saco 42,5 kg", 8.5, 3], ["Arena lavada", 0.5, 5], ["Piedra picada 3/4\"", 0.8, 5], ["Agua", 0.19, 0], ["Tabla de encofrado 1\"x10\"x3 m", 3.5, 5], ["Listón de madera 2\"x2\"x3 m", 3.0, 5], ["Clavos de 2 1/2\"", 1.5, 5], ["Curador de concreto tipo Antisol", 0.5, 0], ["Alquiler de encofrado de losa: puntales, cerchas y tableros (m2/mes)", 6, 0]], [["Mezcladora de 1 saco (alquiler)", 1, 1], ["Vibrador de concreto (alquiler, 8 h)", 1, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Carpintero de obra", 2], ["Ayudante", 3]]],
      ["2.14", "COLUMNETAS 12X25 SIN REFUERZO", "ml", 600, 25, [["Cemento Portland tipo I saco 42,5 kg", 0.255, 3], ["Arena lavada", 0.015, 5], ["Piedra picada 3/4\"", 0.024, 5], ["Agua", 0.006, 0], ["Tabla de encofrado 1\"x10\"x3 m", 0.175, 5], ["Listón de madera 2\"x2\"x3 m", 0.15, 5], ["Clavos de 2 1/2\"", 0.075, 5], ["Desmoldante para encofrado", 0.05, 0]], [["Mezcladora de 1 saco (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Carpintero de obra", 1], ["Ayudante", 1]]],
      ["2.15", "ANCLAJES", "und", 800, 60, [["Adhesivo epóxico para anclajes (cartucho 300 ml)", 0.05, 5], ["Broca para concreto 1/2\"", 0.02, 0]], [["Taladro percutor (alquiler)", 1, 1], ["Andamio tubular, cuerpo (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Ayudante", 1]]],
      ["3.1", "MURO DE BLOQUE No. 5", "m2", 680, 12, [["Bloque de arcilla No. 5 (12x20x30 cm)", 15, 5], ["Cemento Portland tipo I saco 42,5 kg", 0.126, 3], ["Arena lavada", 0.02, 5], ["Agua", 0.004, 0]], [["Andamio tubular, cuerpo (alquiler)", 2, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Ayudante", 1]]],
      ["3.2", "PAÑETE DE INTERIORES 1:5", "m2", 680, 14, [["Cemento Portland tipo I saco 42,5 kg", 0.14, 3], ["Arena lavada", 0.022, 5], ["Agua", 0.005, 0]], [["Andamio tubular, cuerpo (alquiler)", 2, 1], ["Herramientas menores", 1, 1]], [["Frisador", 1], ["Ayudante", 1]]],
      ["3.3", "PAÑETE ELEMENTOS LINEALES INTERIORES", "ml", 350, 30, [["Cemento Portland tipo I saco 42,5 kg", 0.056, 3], ["Arena lavada", 0.009, 5], ["Agua", 0.002, 0]], [["Andamio tubular, cuerpo (alquiler)", 2, 1], ["Herramientas menores", 1, 1]], [["Frisador", 1], ["Ayudante", 1]]],
      ["3.4", "PAÑETE DE EXTERIORES 1:4", "m2", 680, 11, [["Cemento Portland tipo I saco 42,5 kg", 0.187, 3], ["Arena lavada", 0.025, 5], ["Agua", 0.005, 0]], [["Andamio tubular, cuerpo (alquiler)", 4, 1], ["Herramientas menores", 1, 1]], [["Frisador", 1], ["Ayudante", 1]]],
      ["3.5", "PAÑETE ELEMENTOS LINEALES DE FACHADA", "ml", 350, 25, [["Cemento Portland tipo I saco 42,5 kg", 0.076, 3], ["Arena lavada", 0.01, 5], ["Agua", 0.002, 0]], [["Andamio tubular, cuerpo (alquiler)", 4, 1], ["Herramientas menores", 1, 1]], [["Frisador", 1], ["Ayudante", 1]]],
      ["3.6", "FILOS Y DILATACIONES", "ml", 560, 45, [["Cemento Portland tipo I saco 42,5 kg", 0.014, 3], ["Arena lavada", 0.002, 5], ["Agua", 0.001, 0]], [["Herramientas menores", 1, 1]], [["Frisador", 1], ["Ayudante", 0.5]]],
      ["3.7", "MESON EN CONCRETO (ancho = 0,60m)", "ml", 66, 8, [["Cemento Portland tipo I saco 42,5 kg", 0.383, 3], ["Arena lavada", 0.022, 5], ["Piedra picada 3/4\"", 0.036, 5], ["Agua", 0.009, 0], ["Cabilla corrugada 1/2\"", 2.6, 5], ["Alambre dulce N° 18", 0.05, 0], ["Tabla de encofrado 1\"x10\"x3 m", 0.262, 5], ["Listón de madera 2\"x2\"x3 m", 0.225, 5], ["Clavos de 2 1/2\"", 0.112, 5], ["Curador de concreto tipo Antisol", 0.1, 0]], [["Mezcladora de 1 saco (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Carpintero de obra", 1], ["Ayudante", 1]]],
      ["3.8", "MESON EN CONCRETO (ancho=1,20m)", "m2", 7.2, 6, [["Cemento Portland tipo I saco 42,5 kg", 0.637, 3], ["Arena lavada", 0.037, 5], ["Piedra picada 3/4\"", 0.06, 5], ["Agua", 0.014, 0], ["Cabilla corrugada 1/2\"", 4.3, 5], ["Alambre dulce N° 18", 0.08, 0], ["Tabla de encofrado 1\"x10\"x3 m", 0.385, 5], ["Listón de madera 2\"x2\"x3 m", 0.33, 5], ["Clavos de 2 1/2\"", 0.165, 5], ["Curador de concreto tipo Antisol", 0.15, 0]], [["Mezcladora de 1 saco (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Carpintero de obra", 1], ["Ayudante", 1]]],
      ["4.1", "MORTERO DE NIVELACION 6 CM", "m2", 170, 30, [["Cemento Portland tipo I saco 42,5 kg", 0.42, 3], ["Arena lavada", 0.067, 5], ["Agua", 0.015, 0], ["Impermeabilizante integral para mortero", 0.25, 0]], [["Mezcladora de 1 saco (alquiler)", 1, 1], ["Winche o pluma de elevación (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Ayudante", 2]]],
      ["4.2", "MURO DE ANTEPECHO", "ml", 21, 10, [["Bloque de arcilla No. 5 (12x20x30 cm)", 15, 5], ["Cemento Portland tipo I saco 42,5 kg", 0.126, 3], ["Arena lavada", 0.02, 5], ["Agua", 0.004, 0]], [["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Ayudante", 1]]],
      ["4.3", "VIGA CINTA 10X12 SIN REFUERZO", "ml", 75, 30, [["Cemento Portland tipo I saco 42,5 kg", 0.102, 3], ["Arena lavada", 0.006, 5], ["Piedra picada 3/4\"", 0.01, 5], ["Agua", 0.002, 0], ["Tabla de encofrado 1\"x10\"x3 m", 0.084, 5], ["Listón de madera 2\"x2\"x3 m", 0.072, 5], ["Clavos de 2 1/2\"", 0.036, 5]], [["Mezcladora de 1 saco (alquiler)", 1, 1], ["Winche o pluma de elevación (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Carpintero de obra", 1], ["Ayudante", 1]]],
      ["4.4", "MANTO ASFALTICO", "m2", 170, 50, [["Manto asfáltico 3 mm (rollo 10 m2)", 0.1, 12], ["Imprimante asfáltico (galón)", 0.06, 0], ["Gas propano (bombona 10 kg)", 0.01, 0]], [["Soplete para manto", 1, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Ayudante", 1]]],
      ["4.5", "DOMO ACRILICO 5,00*1,00 m", "und", 1, 1, [["Domo acrílico 5,00 x 1,00 m con marco", 1, 0], ["Sellador de poliuretano (cartucho)", 3, 0]], [["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Ayudante", 2]]],
      ["5.1", "PUNTO AGUA FRIA, 1/2\"", "pto", 10, 5, [["Tubería PVC presión 1/2\" (6 m)", 0.5, 5], ["Conexiones PVC presión 1/2\" (juego)", 1.5, 0], ["Cinta teflón (rollo)", 0.5, 0], ["Pega para PVC/CPVC (1/4 gal)", 0.05, 0], ["Limpiador para PVC (1/4 gal)", 0.05, 0]], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["5.2", "REGISTRO DE 1/2\"", "und", 3, 12, [["Llave de paso (registro) 1/2\"", 1, 0], ["Cinta teflón (rollo)", 0.3, 0]], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 0.5]]],
      ["5.3", "REGISTRO DE 3/4\"", "und", 3, 12, [["Llave de paso (registro) 3/4\"", 1, 0], ["Cinta teflón (rollo)", 0.3, 0]], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 0.5]]],
      ["5.4", "REGISTRO DE 1\"", "und", 3, 12, [["Llave de paso (registro) 1\"", 1, 0], ["Cinta teflón (rollo)", 0.3, 0]], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 0.5]]],
      ["5.5", "REGISTRO DE 1 1/2\"", "und", 3, 12, [["Llave de paso (registro) 1 1/2\"", 1, 0], ["Cinta teflón (rollo)", 0.3, 0]], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 0.5]]],
      ["5.6", "TUBERIA PVC, 1/2\"", "ml", 51, 45, [["Tubería PVC presión 1/2\" (6 m)", 0.167, 5], ["Conexiones PVC presión 1/2\" (juego)", 0.15, 0], ["Pega para PVC/CPVC (1/4 gal)", 0.01, 0], ["Limpiador para PVC (1/4 gal)", 0.01, 0]], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["5.7", "TUBERIA PVC, 3/4\"", "ml", 59, 45, [["Tubería PVC presión 3/4\" (6 m)", 0.167, 5], ["Conexiones PVC presión 3/4\" (juego)", 0.15, 0], ["Pega para PVC/CPVC (1/4 gal)", 0.01, 0], ["Limpiador para PVC (1/4 gal)", 0.01, 0]], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["5.8", "TUBERIA PVC 1\"", "ml", 11, 45, [["Tubería PVC presión 1\" (6 m)", 0.167, 5], ["Conexiones PVC presión 1\" (juego)", 0.15, 0], ["Pega para PVC/CPVC (1/4 gal)", 0.01, 0], ["Limpiador para PVC (1/4 gal)", 0.01, 0]], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["5.9", "TUBERIA PVC 1 1/2\" RDE 21", "ml", 35, 35, [["Tubería PVC presión 1 1/2\" (6 m)", 0.167, 5], ["Conexiones PVC presión 1 1/2\" (juego)", 0.15, 0], ["Pega para PVC/CPVC (1/4 gal)", 0.01, 0], ["Limpiador para PVC (1/4 gal)", 0.01, 0]], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["5.10", "TUBERIA PVC 2\" RDE 21", "ml", 73, 35, [["Tubería PVC presión 2\" (6 m)", 0.167, 5], ["Conexiones PVC presión 2\" (juego)", 0.15, 0], ["Pega para PVC/CPVC (1/4 gal)", 0.01, 0], ["Limpiador para PVC (1/4 gal)", 0.01, 0]], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["5.11", "TAPA REGISTRO", "und", 12, 16, [["Tapa registro plástica 15x15 cm", 1, 0], ["Cemento blanco", 0.1, 0]], [["Herramientas menores", 1, 1]], [["Albañil oficial", 1]]],
      ["5.12", "VALVULA DE COMPUERTA DE 2\"", "und", 1, 6, [["Válvula de compuerta 2\"", 1, 0], ["Cinta teflón (rollo)", 1, 0]], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["5.13", "VALVULA CHEQUE DE 2\"", "und", 1, 6, [["Válvula cheque 2\"", 1, 0], ["Cinta teflón (rollo)", 1, 0]], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["5.14", "CAJA PARA VALVULAS DE 0,6X1,0 m", "und", 1, 1, [["Ladrillo de arcilla", 123, 5], ["Cemento Portland tipo I saco 42,5 kg", 0.952, 3], ["Arena lavada", 0.125, 5], ["Agua", 0.028, 0], ["Cemento Portland tipo I saco 42,5 kg", 1.717, 3], ["Arena lavada", 0.101, 5], ["Piedra picada 3/4\"", 0.162, 5], ["Agua", 0.038, 0], ["Cabilla corrugada 1/2\"", 8.4, 5], ["Alambre dulce N° 18", 0.2, 0], ["Impermeabilizante integral para mortero", 0.5, 0]], [["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Ayudante", 1]]],
      ["5.15", "TANQUE AEREO DE 1000 LITROS", "und", 1, 2, [["Tanque plástico 1000 L", 1, 0], ["Flotador y accesorios de conexión de tanque", 1, 0]], [["Winche o pluma de elevación (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 2]]],
      ["5.16", "EMPAME TUBERIA DE 2\"", "und", 1, 4, [["Tubería PVC presión 2\" (6 m)", 0.2, 0], ["Conexiones PVC presión 2\" (juego)", 1, 0], ["Pega para PVC/CPVC (1/4 gal)", 0.1, 0], ["Limpiador para PVC (1/4 gal)", 0.1, 0]], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["5.17", "ATRAQUES EN CONCRETO RED DE DISTRIBUCION", "und", 6, 10, [["Cemento Portland tipo I saco 42,5 kg", 0.255, 3], ["Arena lavada", 0.015, 5], ["Piedra picada 3/4\"", 0.024, 5], ["Agua", 0.006, 0], ["Tabla de encofrado 1\"x10\"x3 m", 0.105, 5], ["Listón de madera 2\"x2\"x3 m", 0.09, 5], ["Clavos de 2 1/2\"", 0.045, 5]], [["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Ayudante", 1]]],
      ["5.18", "DESMONTE DE TUBERIA DE 1\" PVC", "ml", 7, 60, [], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["5.19", "DESMONTE DE TUBERIA DE 2\" PVC", "ml", 6, 50, [], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["5.20", "SUMINISTRO E INSTALACIÓN DE EQUIPO DE BOMBEO DE AGUA POTABLE, INCLUYE DOS BOMBAS Q=6,47 L/S @ P=36,43 MCA, TANQUE HIDRONEUMÁTICO 450 LTS, ACCESORIOS DE SUCCIÓN Y DESCARGA, ADAPTADORES, ADECUACIÓN AMPLIACIÓN Y RESANE DE PASES EXISTENTES", "und", 1, 0.25, [["Bomba centrífuga Q=6,47 l/s a 36 mca", 2, 0], ["Tanque hidroneumático 450 L", 1, 0], ["Accesorios de succión y descarga para equipo de bombeo", 1, 0], ["Tablero de control alternado para 2 bombas", 1, 0], ["Cemento Portland tipo I saco 42,5 kg", 0.425, 3], ["Arena lavada", 0.056, 5], ["Agua", 0.013, 0]], [["Taladro percutor (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Plomero", 1], ["Electricista", 1], ["Ayudante", 2]]],
      ["5.21", "PUNTO SANITARIO PVC 2-3\"", "pto", 14, 4, [["Tubería PVC sanitaria 2\" (6 m)", 0.25, 5], ["Tubería PVC sanitaria 3\" (6 m)", 0.25, 5], ["Conexiones PVC sanitarias (juego)", 1, 0], ["Pega para PVC/CPVC (1/4 gal)", 0.1, 0], ["Limpiador para PVC (1/4 gal)", 0.1, 0]], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["5.22", "TUBERIA PVC 2\" SANITARIA", "ml", 24, 35, [["Tubería PVC sanitaria 2\" (6 m)", 0.167, 5], ["Conexiones PVC sanitarias (juego)", 0.15, 0], ["Pega para PVC/CPVC (1/4 gal)", 0.015, 0], ["Limpiador para PVC (1/4 gal)", 0.015, 0]], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["5.23", "TUBERIA PVC 3\" SANITARIA", "ml", 90, 30, [["Tubería PVC sanitaria 3\" (6 m)", 0.167, 5], ["Conexiones PVC sanitarias (juego)", 0.15, 0], ["Pega para PVC/CPVC (1/4 gal)", 0.015, 0], ["Limpiador para PVC (1/4 gal)", 0.015, 0]], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["5.24", "TUBERIA PVC 4\" SANITARIA", "ml", 37, 25, [["Tubería PVC 4\" (6 m)", 0.167, 5], ["Conexiones PVC sanitarias (juego)", 0.15, 0], ["Pega para PVC/CPVC (1/4 gal)", 0.015, 0], ["Limpiador para PVC (1/4 gal)", 0.015, 0]], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["5.25", "TUBERIA SANITARIA NOVAFORT DE 8\"", "ml", 33, 20, [["Tubería PVC Novafort 8\" (6 m)", 0.167, 3], ["Lubricante para tubería PVC (1/4 gal)", 0.02, 0], ["Limpiador para PVC (1/4 gal)", 0.01, 0]], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 2]]],
      ["5.26", "ABRAZADERAS PARA TUBERIA PVC", "und", 80, 40, [["Abrazadera metálica con perno de anclaje", 1, 0]], [["Taladro percutor (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["5.27", "PUNTO DE VENTILACION DE 2\"", "und", 10, 6, [["Tubería PVC sanitaria 2\" (6 m)", 0.25, 5], ["Conexiones PVC sanitarias (juego)", 0.5, 0], ["Pega para PVC/CPVC (1/4 gal)", 0.05, 0], ["Limpiador para PVC (1/4 gal)", 0.05, 0]], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["5.28", "TUBERIA DE VENTILACION DE 2\"", "ml", 48, 35, [["Tubería PVC sanitaria 2\" (6 m)", 0.167, 5], ["Conexiones PVC sanitarias (juego)", 0.1, 0], ["Pega para PVC/CPVC (1/4 gal)", 0.015, 0], ["Limpiador para PVC (1/4 gal)", 0.015, 0]], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["5.29", "CAJA DE INSPECCION DE 0,6X0,6 m", "und", 5, 1.5, [["Ladrillo de arcilla", 92, 5], ["Cemento Portland tipo I saco 42,5 kg", 0.714, 3], ["Arena lavada", 0.094, 5], ["Agua", 0.021, 0], ["Cemento Portland tipo I saco 42,5 kg", 1.105, 3], ["Arena lavada", 0.065, 5], ["Piedra picada 3/4\"", 0.104, 5], ["Agua", 0.025, 0], ["Cabilla corrugada 1/2\"", 5.0, 5], ["Alambre dulce N° 18", 0.2, 0], ["Impermeabilizante integral para mortero", 0.5, 0]], [["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Ayudante", 1]]],
      ["5.30", "CAJA DE INSPECCION DE 1,0X0,6 m", "und", 1, 1, [["Ladrillo de arcilla", 123, 5], ["Cemento Portland tipo I saco 42,5 kg", 0.952, 3], ["Arena lavada", 0.125, 5], ["Agua", 0.028, 0], ["Cemento Portland tipo I saco 42,5 kg", 1.717, 3], ["Arena lavada", 0.101, 5], ["Piedra picada 3/4\"", 0.162, 5], ["Agua", 0.038, 0], ["Cabilla corrugada 1/2\"", 8.4, 5], ["Alambre dulce N° 18", 0.2, 0], ["Impermeabilizante integral para mortero", 0.5, 0]], [["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Ayudante", 1]]],
      ["5.31", "EXCAVACION MANUAL", "m3", 50, 3, [], [["Herramientas menores", 1, 1]], [["Obrero general", 2]]],
      ["5.32", "COLCHON DE ARENA", "m3", 6, 10, [["Arena lavada", 1.1, 0], ["Agua", 0.05, 0]], [["Compactadora tipo canguro (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Obrero general", 2]]],
      ["5.33", "RELLENO CON MATERIAL DE EXCAVACION", "m3", 44, 10, [["Agua", 0.05, 0]], [["Compactadora tipo canguro (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Obrero general", 2]]],
      ["5.34", "REJILLAS DE PISO", "und", 7, 16, [["Rejilla de piso plástica 3\"", 1, 0], ["Cemento blanco", 0.1, 0]], [["Herramientas menores", 1, 1]], [["Albañil oficial", 1]]],
      ["5.35", "DESAGUE DE AIRES ACONDICIONADOS", "ml", 108, 45, [["Tubería PVC presión 1\" (6 m)", 0.167, 5], ["Conexiones PVC presión 1\" (juego)", 0.15, 0], ["Pega para PVC/CPVC (1/4 gal)", 0.01, 0], ["Limpiador para PVC (1/4 gal)", 0.01, 0]], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["5.36", "PUNTO AGUAS LLUVIAS CUBIERTA 3\"", "und", 5, 5, [["Tubería PVC sanitaria 3\" (6 m)", 0.3, 5], ["Conexiones PVC sanitarias (juego)", 1, 0], ["Pega para PVC/CPVC (1/4 gal)", 0.1, 0], ["Limpiador para PVC (1/4 gal)", 0.1, 0]], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["5.37", "TUBERIA AGUAS LLUVIAS 4\"", "ml", 43, 25, [["Tubería PVC 4\" (6 m)", 0.167, 5], ["Conexiones PVC sanitarias (juego)", 0.1, 0], ["Pega para PVC/CPVC (1/4 gal)", 0.015, 0], ["Limpiador para PVC (1/4 gal)", 0.015, 0]], [["Andamio tubular, cuerpo (alquiler)", 2, 1], ["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["5.38", "TUBERIA AGUAS LLUVIAS 3\"", "ml", 31, 30, [["Tubería PVC sanitaria 3\" (6 m)", 0.167, 5], ["Conexiones PVC sanitarias (juego)", 0.1, 0], ["Pega para PVC/CPVC (1/4 gal)", 0.015, 0], ["Limpiador para PVC (1/4 gal)", 0.015, 0]], [["Andamio tubular, cuerpo (alquiler)", 2, 1], ["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["5.39", "ABRAZADERAS RED AGUAS LLUVIAS Y RED AIRES ACONDICIONADOS", "und", 70, 40, [["Abrazadera metálica con perno de anclaje", 1, 0]], [["Taladro percutor (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["5.40", "INSTALACION DE LAVAPLATOS", "und", 7, 4, [["Fregadero de acero inoxidable", 1, 0], ["Grifería para fregadero", 1, 0], ["Sifón y llave de arresto para lavamanos", 1, 0], ["Cemento blanco", 0.2, 0]], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["6.1", "TUBERIA CPVC BM 3\"", "ml", 30, 20, [["Tubería CPVC BlazeMaster 3\"", 1, 3], ["Accesorios CPVC BlazeMaster 3\" (juego)", 0.2, 0], ["Pega para PVC/CPVC (1/4 gal)", 0.03, 0]], [["Andamio tubular, cuerpo (alquiler)", 2, 1], ["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["6.2", "TUBERIA DE ACERO DE 1\"", "ml", 20, 25, [["Tubería de acero SCH 40 1\" (6 m)", 0.167, 3], ["Accesorios de acero 1\" (juego)", 0.2, 0], ["Cinta teflón (rollo)", 0.1, 0]], [["Roscadora o ranuradora de tubería (alquiler)", 1, 1], ["Andamio tubular, cuerpo (alquiler)", 2, 1], ["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["6.3", "TUBERIA DE ACERO DE 1 1/2\"", "ml", 30, 22, [["Tubería de acero SCH 40 1 1/2\" (6 m)", 0.167, 3], ["Accesorios de acero 1 1/2\" (juego)", 0.2, 0], ["Cinta teflón (rollo)", 0.1, 0]], [["Roscadora o ranuradora de tubería (alquiler)", 1, 1], ["Andamio tubular, cuerpo (alquiler)", 2, 1], ["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["6.4", "TUBERIA DE ACERO DE 2\"", "ml", 30, 18, [["Tubería de acero SCH 40 2\" (6 m)", 0.167, 3], ["Accesorios de acero 2\" (juego)", 0.2, 0], ["Cinta teflón (rollo)", 0.1, 0]], [["Roscadora o ranuradora de tubería (alquiler)", 1, 1], ["Andamio tubular, cuerpo (alquiler)", 2, 1], ["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["6.5", "SIAMESA", "und", 1, 2, [["Siamesa 4\" x 2 1/2\" x 2 1/2\" con tapas", 1, 0], ["Accesorios de acero 3\" (juego)", 1, 0]], [["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["6.6", "ROCIADOR COLGANTE S.C.I", "und", 60, 20, [["Rociador colgante 1/2\" K5.6", 1, 0], ["Accesorios de acero 1\" (juego)", 0.5, 0], ["Cinta teflón (rollo)", 0.1, 0]], [["Andamio tubular, cuerpo (alquiler)", 2, 1], ["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["6.7", "GABINETE PARA EQUIPO CONTRAINCENDIO FABRICADO EN LAMINA COLD ROLLED CAL.20 EN PINTURA ELECTROSTATICA ROJA CON CERRADURA", "und", 3, 2, [["Gabinete contra incendio en lámina cold rolled cal. 20 con manguera, válvula y pitón", 1, 0], ["Cemento Portland tipo I saco 42,5 kg", 0.085, 3], ["Arena lavada", 0.011, 5], ["Agua", 0.003, 0]], [["Taladro percutor (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Plomero", 1], ["Albañil oficial", 1], ["Ayudante", 1]]],
      ["6.8", "EXTINTOR SOKAFLAM", "und", 3, 12, [["Extintor Solkaflam 123 de 10 lb con soporte", 1, 0]], [["Taladro percutor (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Ayudante", 1]]],
      ["6.9", "BAJANTES TUBERIA DE ACERO 3\"", "ml", 34, 12, [["Tubería de acero SCH 40 3\" (6 m)", 0.167, 3], ["Accesorios de acero 3\" (juego)", 0.2, 0]], [["Roscadora o ranuradora de tubería (alquiler)", 1, 1], ["Andamio tubular, cuerpo (alquiler)", 4, 1], ["Herramientas menores", 1, 1]], [["Plomero", 1], ["Soldador", 1], ["Ayudante", 2]]],
      ["6.10", "SOPORTE TUBERIA COLGANTE", "und", 52, 25, [["Soporte tipo pera con varilla roscada y anclaje", 1, 0]], [["Taladro percutor (alquiler)", 1, 1], ["Andamio tubular, cuerpo (alquiler)", 2, 1], ["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["6.11", "SOPORTE ANTISISMICO LONGITUDINAL 1 1/2\" A 2 1/2\"", "und", 80, 16, [["Soporte antisísmico longitudinal 1 1/2\" a 2 1/2\"", 1, 0]], [["Taladro percutor (alquiler)", 1, 1], ["Andamio tubular, cuerpo (alquiler)", 2, 1], ["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["6.12", "SOPORTE ANTISISMICO LONGITUDINAL 2 1/2\" A 3\"", "und", 20, 14, [["Soporte antisísmico longitudinal 2 1/2\" a 3\"", 1, 0]], [["Taladro percutor (alquiler)", 1, 1], ["Andamio tubular, cuerpo (alquiler)", 2, 1], ["Herramientas menores", 1, 1]], [["Plomero", 1], ["Ayudante", 1]]],
      ["6.13", "SISTEMA DE BOMBEO CONTRA INCENDIOS CON BOMBAS RCI Y AP", "und", 1, 0.2, [["Sistema de bombeo contra incendio: bomba principal, bomba jockey y accesorios", 1, 0]], [["Winche o pluma de elevación (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Plomero", 1], ["Electricista", 1], ["Soldador", 1], ["Ayudante", 2]]],
      ["6.14", "TABLERO CONTROLADOR PRINCIPAL CI", "und", 1, 0.5, [["Tablero controlador para bomba contra incendio", 1, 0]], [["Herramientas menores", 1, 1]], [["Electricista", 1], ["Ayudante", 1]]],
      ["7.1", "MALLA PUESTA A TIERRA PARA TABLEROS", "und", 1, 0.5, [["Barra copperweld 5/8\" x 2,40 m", 4, 0], ["Cable de cobre desnudo 2/0", 30, 5], ["Soldadura exotérmica (carga)", 6, 0], ["Mejorador de suelo tipo Hidrosolta (saco)", 2, 0]], [["Telurómetro (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Electricista", 1], ["Ayudante", 2]]],
      ["7.2", "AVISOS EN ACRILICO DE SEGURIDAD Y PELIGRO", "und", 6, 24, [["Aviso en acrílico de seguridad", 1, 0]], [["Herramientas menores", 1, 1]], [["Ayudante", 1]]],
      ["7.3", "CAJA DE INSPECCION TRIFASICA BAJA TENSION 80*80 CM", "und", 3, 1, [["Ladrillo de arcilla", 123, 5], ["Cemento Portland tipo I saco 42,5 kg", 0.952, 3], ["Arena lavada", 0.125, 5], ["Agua", 0.028, 0], ["Cemento Portland tipo I saco 42,5 kg", 1.802, 3], ["Arena lavada", 0.106, 5], ["Piedra picada 3/4\"", 0.17, 5], ["Agua", 0.04, 0], ["Cabilla corrugada 1/2\"", 9.0, 5], ["Alambre dulce N° 18", 0.2, 0], ["Impermeabilizante integral para mortero", 0.5, 0], ["Marco y tapa metálica 80x80 cm para caja eléctrica", 1, 0]], [["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Ayudante", 1]]],
      ["7.4", "GABINETE PRINCIPAL PARA SEIS TOTALIZADORES CON BARRAJE DE 200 AMP.", "und", 1, 0.5, [["Gabinete principal para 6 totalizadores con barraje de 200 A", 1, 0]], [["Taladro percutor (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Electricista", 1], ["Ayudante", 1]]],
      ["7.5", "TABLERO TRIFASICO CON ESPACIO PARA TOTALIZADOR DE PISOS DE 36 CIRCUITOS PISO", "und", 3, 1.5, [["Tablero trifásico de 36 circuitos con espacio para totalizador", 1, 0]], [["Taladro percutor (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Electricista", 1], ["Ayudante", 1]]],
      ["7.6", "TABLERO TRIFASICO CON ESPACIO PARA TOTALIZADOR DE PISOS DE 42 CIRCUITOS PISO", "und", 1, 1.5, [["Tablero trifásico de 42 circuitos con espacio para totalizador", 1, 0]], [["Taladro percutor (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Electricista", 1], ["Ayudante", 1]]],
      ["7.7", "TABLERO TRIFASICO CON ESPACIO PARA TOTALIZADOR DE PISOS DE 12 CIRCUITOS", "und", 1, 2.5, [["Tablero trifásico de 12 circuitos con espacio para totalizador", 1, 0]], [["Taladro percutor (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Electricista", 1], ["Ayudante", 1]]],
      ["7.8", "ACOMETIDA DE CABLE 5#8 PARA TABLEROS REGULADO", "ml", 30, 80, [["Cable de cobre THHN #8 AWG", 5, 3], ["Ducto PVC eléctrico 1\" (3 m)", 0.34, 3], ["Pega para PVC/CPVC (1/4 gal)", 0.005, 0]], [["Herramientas menores", 1, 1]], [["Electricista", 1], ["Ayudante", 2]]],
      ["7.9", "ACOMETIDA DE CABLE 5#2 PARA TABLEROS GENERAL", "ml", 80, 50, [["Cable de cobre THHN #2 AWG", 5, 3], ["Ducto PVC eléctrico 2\" (3 m)", 0.34, 3], ["Pega para PVC/CPVC (1/4 gal)", 0.005, 0]], [["Herramientas menores", 1, 1]], [["Electricista", 1], ["Ayudante", 2]]],
      ["7.10", "ACOMETIDA DE CABLE 5#6 PARA TABLEROS MOTOBOMBAS", "ml", 40, 70, [["Cable de cobre THHN #6 AWG", 5, 3], ["Ducto PVC eléctrico 1\" (3 m)", 0.34, 3], ["Pega para PVC/CPVC (1/4 gal)", 0.005, 0]], [["Herramientas menores", 1, 1]], [["Electricista", 1], ["Ayudante", 2]]],
      ["7.11", "ACOMETIDA DE CABLE 5#2/0 PARA TABLEROS DE A.A.", "ml", 80, 35, [["Cable de cobre THHN #2/0 AWG", 5, 3], ["Ducto PVC eléctrico 3\" (3 m)", 0.34, 3], ["Pega para PVC/CPVC (1/4 gal)", 0.005, 0]], [["Herramientas menores", 1, 1]], [["Electricista", 1], ["Ayudante", 2]]],
      ["7.12", "ACOMETIDA DE CABLE 5#4/0 PARA GABINETE PRINCIPAL.", "ml", 100, 30, [["Cable de cobre THHN #4/0 AWG", 5, 3], ["Ducto PVC eléctrico 3\" (3 m)", 0.34, 3], ["Pega para PVC/CPVC (1/4 gal)", 0.005, 0]], [["Herramientas menores", 1, 1]], [["Electricista", 1], ["Ayudante", 2]]],
      ["7.13", "TOTALIZADORES TIPO PESADO 3X120 AMP REGULABLES", "und", 3, 8, [["Totalizador tipo pesado 3x120 A regulable", 1, 0]], [["Herramientas menores", 1, 1]], [["Electricista", 1]]],
      ["7.14", "TOTALIZADORES TIPO PESADO 3X150 AMP REGULABLES", "und", 1, 8, [["Totalizador tipo pesado 3x150 A regulable", 1, 0]], [["Herramientas menores", 1, 1]], [["Electricista", 1]]],
      ["7.15", "TOTALIZADORES TIPO PESADO 3X50 AMP REGULABLES", "und", 1, 8, [["Totalizador tipo pesado 3x50 A regulable", 1, 0]], [["Herramientas menores", 1, 1]], [["Electricista", 1]]],
      ["7.16", "SALIDA PARA LUMINARIA TUBERIA MTE O SHC40 LIBRE DE HALOGENOS (SOLO DUCTO)", "und", 102, 10, [["Tubo conduit PVC 1/2\" (3 m)", 2, 5], ["Tubería conduit, cajetín y accesorios (por punto)", 1, 0]], [["Andamio tubular, cuerpo (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Electricista", 1], ["Ayudante", 1]]],
      ["7.17", "ACOMETIDA DE RED TRENZADA REGULADA(SOLO DUCTO)", "ml", 360, 60, [["Ducto PVC eléctrico 1\" (3 m)", 0.34, 3], ["Pega para PVC/CPVC (1/4 gal)", 0.005, 0], ["Limpiador para PVC (1/4 gal)", 0.005, 0]], [["Herramientas menores", 1, 1]], [["Electricista", 1], ["Ayudante", 1]]],
      ["7.18", "SALIDA PARA TOMAS REGULADOS 110V NARANJA (SOLO DUCTO)", "und", 44, 10, [["Tubo conduit PVC 1/2\" (3 m)", 2, 5], ["Tubería conduit, cajetín y accesorios (por punto)", 1, 0]], [["Herramientas menores", 1, 1]], [["Electricista", 1], ["Ayudante", 1]]],
      ["7.19", "SALIDA PARA TOMAS 110V NORMAL (SOLO DUCTO)", "und", 110, 10, [["Tubo conduit PVC 1/2\" (3 m)", 2, 5], ["Tubería conduit, cajetín y accesorios (por punto)", 1, 0]], [["Herramientas menores", 1, 1]], [["Electricista", 1], ["Ayudante", 1]]],
      ["7.20", "SALIDAS PARA AIRES ACONDICIONADOS (SOLO DUCTO)", "und", 21, 8, [["Tubo conduit PVC 3/4\" (3 m)", 3, 5], ["Tubería conduit, cajetín y accesorios (por punto)", 1, 0]], [["Herramientas menores", 1, 1]], [["Electricista", 1], ["Ayudante", 1]]],
      ["8.1", "TUBERIA DE COBRE AISLADA CON RUBATEX, AISLADA CON CINTA VINILO, CABLE ENCAUCHETADO DE CONTROL, PARA AIRE ACONDICIONADO DESDE 12000 BTU HASTA 23000 BTU", "ml", 160, 30, [["Tubería de cobre 1/4\" y 1/2\" con aislante Rubatex (par, por ml)", 1, 5], ["Cable encauchetado de control 4x16 AWG", 1, 5], ["Cinta de vinilo para aislamiento (rollo)", 0.1, 0]], [["Winche o pluma de elevación (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Técnico en refrigeración", 1], ["Ayudante", 1]]],
      ["8.2", "TUBERIA DE COBRE AISLADA CON RUBATEX, AISLADA CON CINTA VINILO, CABLE ENCAUCHETADO DE CONTROL, PARA AIRES ACONDICIONADOS CASSETTE DESDE DE 36001 BTU HASTA 60000 BTU", "ml", 120, 25, [["Tubería de cobre 3/8\" y 3/4\" con aislante Rubatex (par, por ml)", 1, 5], ["Cable encauchetado de control 4x16 AWG", 1, 5], ["Cinta de vinilo para aislamiento (rollo)", 0.1, 0]], [["Winche o pluma de elevación (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Técnico en refrigeración", 1], ["Ayudante", 1]]],
      ["9.1", "PASTA DE EXTERIORES", "m2", 680, 30, [["Estuco acrílico para exteriores (cuñete 5 gal)", 0.02, 5]], [["Andamio tubular, cuerpo (alquiler)", 4, 1], ["Herramientas menores", 1, 1]], [["Pintor", 1], ["Ayudante", 0.5]]],
      ["9.2", "PINTURA EXTERIOR", "m2", 680, 40, [["Pintura de caucho exterior (galón)", 0.08, 5]], [["Andamio tubular, cuerpo (alquiler)", 4, 1], ["Herramientas menores", 1, 1]], [["Pintor", 1], ["Ayudante", 0.5]]],
      ["9.3", "PASTA DE ELEMENTOS LINEALES EXTERIORES", "ml", 350, 60, [["Estuco acrílico para exteriores (cuñete 5 gal)", 0.008, 5]], [["Andamio tubular, cuerpo (alquiler)", 4, 1], ["Herramientas menores", 1, 1]], [["Pintor", 1], ["Ayudante", 0.5]]],
      ["9.4", "PINTURA LINEAL EXTERIOR", "ml", 342.5, 80, [["Pintura de caucho exterior (galón)", 0.03, 5]], [["Andamio tubular, cuerpo (alquiler)", 4, 1], ["Herramientas menores", 1, 1]], [["Pintor", 1], ["Ayudante", 0.5]]],
      ["10.1", "ALISTADO DE PISO E=0,04m", "m2", 756, 40, [["Cemento Portland tipo I saco 42,5 kg", 0.28, 3], ["Arena lavada", 0.045, 5], ["Agua", 0.01, 0]], [["Mezcladora de 1 saco (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Ayudante", 2]]],
      ["10.2", "PISO AFINADO EN CEMENTO", "m2", 0, 35, [["Cemento Portland tipo I saco 42,5 kg", 0.255, 3], ["Arena lavada", 0.034, 5], ["Agua", 0.007, 0], ["Cemento Portland tipo I saco 42,5 kg", 0.05, 0]], [["Mezcladora de 1 saco (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Ayudante", 1]]],
      ["10.3", "ANDEN EN CONCRETO E=0,10m CON MALLA ELECTROSOLDADA", "m2", 292, 25, [["Cemento Portland tipo I saco 42,5 kg", 0.85, 3], ["Arena lavada", 0.05, 5], ["Piedra picada 3/4\"", 0.08, 5], ["Agua", 0.019, 0], ["Malla electrosoldada 6x6 (rollo 40 m2)", 0.025, 10], ["Curador de concreto tipo Antisol", 0.2, 0], ["Tabla de encofrado 1\"x10\"x3 m", 0.035, 5], ["Listón de madera 2\"x2\"x3 m", 0.03, 5], ["Clavos de 2 1/2\"", 0.015, 5]], [["Mezcladora de 1 saco (alquiler)", 1, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 2], ["Ayudante", 3]]],
      ["11.1", "VENTANAS DE SALONES EN ALUMINIO T8000 Y T4000 CON VIDRIO TEMPLADO 6mm FIJOS O BATIENTES", "m2", 37.2, 8, [["Ventana de aluminio T8000/T4000 con vidrio templado 6 mm (por m2)", 1, 0], ["Sellador de poliuretano (cartucho)", 0.3, 0]], [["Andamio tubular, cuerpo (alquiler)", 2, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Ayudante", 1]]],
      ["11.2", "PUERTAS SALONES, EN ALUMINIO T8000 CON VIDRIO TEMPLADO 5mm", "m2", 21.9, 6, [["Puerta de aluminio T8000 con vidrio templado 5 mm (por m2)", 1, 0], ["Sellador de poliuretano (cartucho)", 0.3, 0]], [["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Ayudante", 1]]],
      ["11.3", "PANEL FACHADA EN ACCESORIOS TIPO PESADO EN VIDRIO TEMPLADO DE 8-10 mm", "m2", 0, 5, [["Vidrio templado 10 mm con herrajes y puerta (por m2)", 1, 0]], [["Andamio tubular, cuerpo (alquiler)", 4, 1], ["Herramientas menores", 1, 1]], [["Albañil oficial", 1], ["Ayudante", 2]]]
  ];
  return {id: uid8(), numero, estado: "borrador", fecha: today(), validez: num(c.validez) || 7, tasa: num(c.tasa), vals: [], antPct: 50,
    cliente: "Universidad Francisco de Paula Santander", clienteRif: "", clienteTel: "", clienteEmail: "", clienteDir: "",
    obra: "Construcción, estructura, mampostería y electricidad del Edificio de Biotecnología, Fase I (Licitación Privada 09 de 2022)", ubicacion: "Sede Campos Elíseos, UFPS (Colombia)",
    notas: "Partidas, unidades y cantidades tomadas del Anexo 4 del pliego de condiciones. Las partidas 10.2 y 11.3 no traen cantidad en el pliego. Precios y rendimientos estimados en USD con insumos de referencia de Venezuela: deben verificarse antes de ofertar. El pliego prevé 50 % de anticipo.",
    fcas: c.fcas, bono: c.bono, admin: c.admin, utilidad: c.utilidad, iva: c.iva, updated: Date.now(),
    partidas: rows.map(([codigo, desc, unidad, cantidad, rend, mat, eq, mo]) => {
      const capMap = {
        "1": "1. Obras Preliminares", "2": "2. Estructura", "3": "3. Mampostería y Pañetes",
        "4": "4. Cubierta e Impermeabilización", "5": "5. Instalaciones Hidrosanitarias",
        "6": "6. Red Contra Incendio", "7": "7. Instalaciones Eléctricas",
        "8": "8. Aire Acondicionado", "9": "9. Pintura Exterior",
        "10": "10. Pisos y Andenes", "11": "11. Ventanería y Puertas"
      };
      const capKey = String(codigo).split(".")[0];
      return {id: uid8(), capitulo: capMap[capKey] || "", codigo, desc, unidad, cantidad, rend,
        mat: mat.map(([d, cant, desp]) => { const r = ref("mat", d); return {desc: d, unidad: r[2], cant, desp, costo: r[3]}; }),
        eq: eq.map(([d, cant, dep]) => ({desc: d, cant, costo: ref("eq", d)[3], dep})),
        mo: mo.map(([d, cant]) => ({desc: d, cant, jornal: ref("mo", d)[3]}))};
    })};
}
function officeQuote(c, numero){
  const ref = (t, d) => { const r = REF.find(x => x[0] === t && x[1] === d); if(!r) throw new Error("Insumo no encontrado: " + d); return r; };
  const m = (d, cant, desp = 0) => { const r = ref("mat", d); return {desc: d, unidad: r[2], cant, desp, costo: r[3]}; };
  const e = (d, cant = 1, dep = 1) => ({desc: d, cant, costo: ref("eq", d)[3], dep});
  const w = (d, cant = 1) => ({desc: d, cant, jornal: ref("mo", d)[3]});
  const P = (codigo, desc, unidad, cantidad, rend, mat, eq, mo) => ({id: uid8(), codigo, desc, unidad, cantidad, rend, mat, eq, mo});
  const H = () => e("Herramientas menores");
  const punto = [m("Tubería conduit, cajetín y accesorios (por punto)", 1)];
  return {id: uid8(), numero, estado: "borrador", fecha: today(), validez: num(c.validez) || 7, tasa: num(c.tasa), vals: [],
    cliente: "Por definir", clienteRif: "", clienteTel: "", clienteEmail: "", clienteDir: "",
    obra: "Remodelación de oficina moderna para 10 puestos de trabajo", ubicacion: "Por definir",
    notas: "Base de cálculo: oficina de 90 m2 en planta libre con 10 puestos de trabajo y sala de reuniones para 8 personas, estilo moderno y minimalista. Incluye piso SPC sobre el piso existente, cielo raso modular con paneles LED, 2 aires acondicionados de 24.000 BTU y 1 de 12.000 BTU, electricidad y red de datos Cat 6 por puesto, y mobiliario. No incluye computadoras, recepción ni baños.",
    fcas: c.fcas, bono: c.bono, admin: c.admin, utilidad: c.utilidad, iva: c.iva, updated: Date.now(),
    partidas: [
      P("01", "Desmontaje de cielo raso, luminarias y mobiliario existentes", "m2", 90, 40, [], [H()], [w("Albañil oficial"), w("Ayudante", 2)]),
      P("02", "Preparación y nivelación de piso existente para piso SPC", "m2", 90, 40, [m("Nivelador de piso (saco 25 kg)", 0.08, 5)], [H()], [w("Albañil oficial"), w("Ayudante")]),
      P("03", "Carga y bote de escombros", "m3", 4, 12, [], [e("Camión volteo 6 m3 con chofer (alquiler)")], [w("Obrero general", 2)]),
      P("04", "Tabiquería de drywall para sala de reuniones", "m2", 24, 12, [m("Sistema drywall por m2 de cara (lámina, perfilería, tornillos, masilla)", 2, 8)], [H()], [w("Instalador de drywall"), w("Ayudante")]),
      P("05", "Frente de vidrio templado 10 mm con puerta para sala de reuniones", "m2", 10, 4, [m("Vidrio templado 10 mm con herrajes y puerta (por m2)", 1)], [H()], [w("Albañil oficial"), w("Ayudante")]),
      P("06", "Empaste y pintura de paredes, pintura de caucho satinada a dos manos", "m2", 160, 35,
        [m("Pasta de empaste (galón)", 0.06, 5), m("Pintura de caucho clase A (cuñete 4 gal)", 0.02, 5)], [H()], [w("Pintor"), w("Ayudante", 0.5)]),
      P("07", "Cielo raso suspendido modular 60x60 cm", "m2", 90, 20, [m("Cielo raso modular 60x60 (perfilería y placa)", 1, 5)], [H()], [w("Instalador de drywall"), w("Ayudante")]),
      P("08", "Piso vinílico SPC 4 mm tipo madera, sistema click, con manta", "m2", 90, 30,
        [m("Piso vinílico SPC 4 mm, sistema click", 1, 7), m("Manta de foam para piso", 1, 5)], [H()], [w("Albañil oficial"), w("Ayudante")]),
      P("09", "Zócalo de PVC 7 cm", "ml", 40, 40, [m("Zócalo de PVC 7 cm", 1, 5)], [H()], [w("Albañil oficial")]),
      P("10", "Punto de tomacorriente doble 110 V (2 por puesto y áreas comunes)", "pto", 24, 8,
        [m("Cable eléctrico #12 AWG", 10, 5), ...punto, m("Tomacorriente doble con placa", 1)], [H()], [w("Electricista"), w("Ayudante")]),
      P("11", "Punto de 220 V para aire acondicionado con breaker", "pto", 3, 3,
        [m("Cable eléctrico #10 AWG", 15, 5), ...punto, m("Breaker 2x30 A", 1), m("Toma 220 V con placa", 1)], [H()], [w("Electricista"), w("Ayudante")]),
      P("12", "Punto de iluminación con panel LED 60x60 cm 40 W", "pto", 16, 8,
        [m("Cable eléctrico #12 AWG", 6, 5), ...punto, m("Panel LED 60x60 cm 40 W", 1)], [H()], [w("Electricista"), w("Ayudante")]),
      P("13", "Iluminación lineal LED en perfil de aluminio (sala de reuniones)", "ml", 12, 15, [m("Perfil LED de aluminio con cinta (por ml)", 1, 5)], [H()], [w("Electricista")]),
      P("14", "Tablero eléctrico de 24 circuitos con breakers", "und", 1, 1, [m("Tablero eléctrico de 24 circuitos con breakers", 1)], [H()], [w("Electricista"), w("Ayudante")]),
      P("15", "Punto de red de datos Cat 6", "pto", 14, 8,
        [m("Cable UTP Cat 6", 25, 5), ...punto, m("Jack RJ45 Cat 6 con placa", 1)], [H()], [w("Técnico en redes"), w("Ayudante")]),
      P("16", "Rack de comunicaciones con switch de 24 puertos y patch panel", "und", 1, 1,
        [m("Rack de pared 9U", 1), m("Switch de 24 puertos gigabit", 1), m("Patch panel de 24 puertos Cat 6", 1), m("Patch cords Cat 6 (juego)", 1)], [H()], [w("Técnico en redes")]),
      P("17", "Suministro e instalación de aire acondicionado split inverter 24.000 BTU", "und", 2, 1,
        [m("Aire acondicionado split inverter 24.000 BTU 220 V", 1), m("Kit de instalación de split (tubería de cobre, aislante, soporte)", 1)], [H()], [w("Técnico en refrigeración"), w("Ayudante")]),
      P("18", "Suministro e instalación de aire acondicionado split inverter 12.000 BTU (sala de reuniones)", "und", 1, 1,
        [m("Aire acondicionado split inverter 12.000 BTU 220 V", 1), m("Kit de instalación de split (tubería de cobre, aislante, soporte)", 1)], [H()], [w("Técnico en refrigeración"), w("Ayudante")]),
      P("19", "Estación de trabajo: escritorio modular en L con panel divisor y cajonera", "und", 10, 4,
        [m("Escritorio modular en L", 1), m("Panel divisor de escritorio", 1), m("Cajonera móvil de 3 gavetas", 1)], [H()], [w("Carpintero de obra"), w("Ayudante")]),
      P("20", "Silla ejecutiva ergonómica", "und", 10, 20, [m("Silla ejecutiva ergonómica", 1)], [], [w("Ayudante")]),
      P("21", "Mesa de reuniones para 8 personas", "und", 1, 2, [m("Mesa de reuniones 2,40 x 1,00 m", 1)], [H()], [w("Carpintero de obra"), w("Ayudante")]),
      P("22", "Silla de reunión (interlocutora)", "und", 8, 20, [m("Silla de reunión (interlocutora)", 1)], [], [w("Ayudante")]),
      P("23", "Archivador metálico de 4 gavetas", "und", 2, 6, [m("Archivador metálico de 4 gavetas", 1)], [], [w("Ayudante")]),
      P("24", "Cortinas roller screen en ventanas", "m2", 18, 15, [m("Cortina roller screen (instalada)", 1)], [H()], [w("Ayudante")]),
      P("25", "Limpieza final y entrega", "m2", 90, 120, [], [H()], [w("Obrero general", 2)])
    ]};
}
function superOctanosQuote(c, numero){
  const ref = (t, d) => { const r = REF.find(x => x[0] === t && x[1] === d); if(!r) throw new Error("Insumo no encontrado: " + d); return r; };
  const m = (d, cant, desp = 0) => { const r = ref("mat", d); return {desc: d, unidad: r[2], cant, desp, costo: r[3]}; };
  const e = (d, cant = 1, dep = 1) => ({desc: d, cant, costo: ref("eq", d)[3], dep});
  const w = (d, cant = 1) => ({desc: d, cant, jornal: ref("mo", d)[3]});
  const P = (capitulo, codigo, desc, unidad, cantidad, rend, mat, eq, mo) => ({id: uid8(), capitulo, codigo, desc, unidad, cantidad, rend, mat, eq, mo});
  const eqQA = [
    e("Kit de metrología e inspección dimensional QA/QC (micrómetro, vernier, galgas)", 1, 1),
    e("Transporte y entrega en Planta Super Octanos (Complejo José Antonio Anzoátegui)", 1, 1)
  ];
  const moQA = [
    w("Especialista en equipos rotativos / inspección QA-QC (API 610/682)", 1),
    w("Coordinador de procura técnica y logística aduanal", 1)
  ];
  const emb = () => m("Embalaje industrial anticorrosivo, preservación VCI y etiquetado trazable", 1, 0);
  return {
    id: uid8(), numero, estado: "borrador", fecha: today(), validez: 90, tasa: REF_TASA, vals: [],
    cliente: "Super Octanos, C.A.",
    clienteRif: "J-00250601-6",
    clienteTel: "0426-582.52.43",
    clienteEmail: "SOCTANOS@SUPEROCTANOS.COM.VE",
    clienteDir: "Complejo Petroquímico José Antonio Anzoátegui, Av. Rómulo Betancourt, Edificio Administrativo Super Octanos, Barcelona, Edo. Anzoátegui",
    obra: "RDC 1214184 — Repuestos Flowserve para Bomba 800-P-2AB",
    ubicacion: "Complejo Petroquímico José Antonio Anzoátegui, Barcelona, Edo. Anzoátegui",
    notas: "Contratación Directa con Comparación de Oferta N.° RDC 1214184 (Super Octanos, C.A.). Plazo de entrega: 30 días continuos. Validez de la oferta: 90 días continuos. Forma de pago: En Bolívares a tasa BCV del día de pago (o multimoneda según disponibilidad), sin anticipo (Puntos 12, 13 y 27.8). Tasa oficial BCV aplicada: Bs. 928,5454 / US$ (fecha valor 30/11/2026). Presupuesto Base del pliego: US$ 7.160,00 sin IVA (US$ 8.305,60 con IVA). Nota: La pág. 29 del pliego (Anexo B – Especificaciones Técnicas) no incluía números de parte; las 6 partidas corresponden al kit de mantenimiento mayor referencial para bomba centrífuga vertical Flowserve 800-P-2AB (servicio de isobutano, API 610 / API 682) con precios de mercado noviembre 2026.",
    fcas: 110, bono: 0, admin: 15, utilidad: 10, iva: 16, antPct: 0, retPct: 0,
    updated: Date.now(),
    partidas: [
      P("01. Sello Mecánico API 682", "1", "Sello Mecánico de Cartucho API 682, OEM Flowserve (Serie ISC2-682 o equivalente para servicio de isobutano, caras SiC/Carbón, elastómeros FKM/Viton) — Bomba 800-P-2AB", "und", 1, 2,
        [m("Sello mecánico de cartucho API 682 OEM Flowserve (Bomba 800-P-2AB)", 1), emb()], eqQA, moQA),
      P("02. Componentes Hidráulicos y de Desgaste", "2", "Camisa de Eje (Shaft Sleeve) en acero inoxidable AISI 316L endurecido, OEM Flowserve — Bomba 800-P-2AB", "und", 1, 3,
        [m("Camisa de eje (Shaft Sleeve) AISI 316L OEM Flowserve (Bomba 800-P-2AB)", 1), emb()], eqQA, moQA),
      P("02. Componentes Hidráulicos y de Desgaste", "3", "Juego de Anillos de Desgaste de Carcasa e Impulsor (Wear Rings) en aleación API 610, OEM Flowserve — Bomba 800-P-2AB", "jgo", 1, 3,
        [m("Juego de anillos de desgaste (Wear Rings) API 610 OEM Flowserve", 1), emb()], eqQA, moQA),
      P("02. Componentes Hidráulicos y de Desgaste", "4", "Bujes de Garganta y Cojinetes de Eje de Línea (Throat & Line Shaft Bushings) en carbón-grafito/bronce, OEM Flowserve — Bomba 800-P-2AB", "jgo", 2, 4,
        [m("Bujes de garganta y cojinetes de eje de línea carbón-grafito/bronce OEM Flowserve", 1), emb()], eqQA, moQA),
      P("03. Rodamientos y Kit de Sellado", "5", "Juego de Rodamientos Radiales y de Empuje Axial (Thrust & Radial Bearings) servicio pesado API 610 — Bomba 800-P-2AB", "jgo", 1, 3,
        [m("Juego de rodamientos radiales y de empuje axial servicio pesado API 610", 1), emb()], eqQA, moQA),
      P("03. Rodamientos y Kit de Sellado", "6", "Kit Completo de Empacaduras, Juntas Espirometálicas y O-Rings (Overhaul Gasket & O-Ring Kit) — Bomba 800-P-2AB", "jgo", 1, 4,
        [m("Kit completo de empacaduras, juntas espirometálicas y O-Rings (Bomba 800-P-2AB)", 1), emb()], eqQA, moQA)
    ]
  };
}
function toModel(p){ const c = JSON.parse(JSON.stringify(p)); c.id = uid8(); c.cantidad = 1; delete c.codigo; delete c.medidas; return c; }
function seedLibrary(c){
  const seen = new Set(), out = [];
  [...seedQuotes(c, ["a", "b", "c"]), officeQuote(c, "d"), pliegoQuote(c, "e"), superOctanosQuote(c, "f")].forEach(q => q.partidas.forEach(p => { const k = p.desc.toLowerCase(); if(!seen.has(k)){ seen.add(k); out.push(toModel(p)); } }));
  return out;
}
function migrateSeed(){
  if(!Array.isArray(state.library)) state.library = [];
  const v = num(state.config.seedVersion);
  if(v >= SEED_VERSION) return false;
  let removedKeys = [];
  if(v < 2){
    if(!state.library.length) state.library = seedLibrary(state.config);
    const removed = state.quotes.filter(q => q.obra === "Remodelación de baño principal" && /^Ejemplo/.test(q.cliente || ""));
    state.quotes = state.quotes.filter(q => !removed.includes(q));
    const nums = []; for(let i = 0; i < 3; i++){ const n = nextNumero(nums); nums.push(n); }
    state.quotes = [...seedQuotes(state.config, nums), ...state.quotes];
    removedKeys = removed.map(q => "q-" + q.id);
  } else if(v < 3 && !state.library.length) state.library = seedLibrary(state.config);
  if(v < 4){
    const oq = officeQuote(state.config, nextNumero());
    state.quotes = [oq, ...state.quotes];
    const have = new Set(state.library.map(p => String(p.desc).toLowerCase()));
    oq.partidas.forEach(p => { if(!have.has(p.desc.toLowerCase())) state.library.push(toModel(p)); });
  }
  if(v < 5){
    const pq = pliegoQuote(state.config, nextNumero());
    state.quotes = [pq, ...state.quotes];
    const have = new Set(state.library.map(p => String(p.desc).toLowerCase()));
    pq.partidas.forEach(p => { if(!have.has(p.desc.toLowerCase())){ have.add(p.desc.toLowerCase()); state.library.push(toModel(p)); } });
  }
  if(v < 6){
    const sq = superOctanosQuote(state.config, nextNumero());
    state.quotes = [sq, ...state.quotes];
    if(num(state.config.tasa) < REF_TASA) state.config.tasa = REF_TASA;
    const have = new Set(state.library.map(p => String(p.desc).toLowerCase()));
    sq.partidas.forEach(p => { if(!have.has(p.desc.toLowerCase())){ have.add(p.desc.toLowerCase()); state.library.push(toModel(p)); } });
  }
  mergeRef();
  state.config.seedVersion = SEED_VERSION;
  ui.sel = state.quotes[0].id; ui.open = {}; ui.tab = "presupuesto";
  return removedKeys;
}
