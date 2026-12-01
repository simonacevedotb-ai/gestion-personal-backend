// Generador del reporte en PDF con el paquete npm "pdfkit" (npm install pdfkit).
// - Se arma en memoria (Buffer) y se envía completo: nunca se manda un PDF a medias
//   ni se guarda en el disco del servidor.
// - bufferPages permite volver a cada página al final para escribir "Página X de Y".
// - Las fuentes estándar (Helvetica) usan la codificación WinAnsi, que incluye tildes,
//   eñes, ¿ y ¡. Los caracteres que no están en ella se reemplazan por "?".
import PDFDocument from 'pdfkit';
import { GeneradorReporte } from './GeneradorReporte.js';

const MARGEN = 50;
const MARGEN_INFERIOR = 60;
const RELLENO = 4;
const COLORES = Object.freeze({
  primario: '#1f3a5f',
  texto: '#1f2933',
  suave: '#667085',
  linea: '#d0d5dd',
  fondoEncabezado: '#eef2f6',
  activo: '#067647',
  inactivo: '#b42318',
});

const COLUMNAS_TELEFONOS = [
  { titulo: 'Número', ancho: 200 },
  { titulo: 'Tipo', ancho: 170 },
  { titulo: 'Activo', ancho: 142 },
];
const COLUMNAS_PERFILES = [
  { titulo: 'Red social', ancho: 130 },
  { titulo: 'Dirección del perfil', ancho: 382 },
];

// Deja solo caracteres que las fuentes estándar del PDF pueden dibujar.
const PERMITIDOS_EXTRA = new Set(['€', '‘', '’', '“', '”', '–', '—', '…', '•']);
function textoPdf(valor) {
  return Array.from(
    String(valor ?? '')
      .normalize('NFC')
      .replace(/[   ]/g, ' ')
      .replace(/[\u0000-\u001F\u007F]/g, ' '),
  )
    .map((c) => {
      const codigo = c.codePointAt(0);
      return (codigo >= 0x20 && codigo <= 0x7e) || (codigo >= 0xa1 && codigo <= 0xff) || PERMITIDOS_EXTRA.has(c)
        ? c
        : '?';
    })
    .join('')
    .trim();
}

// "1994-03-18" → "18/03/1994"
function fechaCorta(fechaIso) {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fechaIso ?? '');
  return partes ? `${partes[3]}/${partes[2]}/${partes[1]}` : 'Sin dato';
}

export class GeneradorReportePdf extends GeneradorReporte {
  get tipoContenido() {
    return 'application/pdf';
  }

  get extension() {
    return 'pdf';
  }

  generar({ titulo, personas, correoSolicitante, fechaGeneracion, zonaHoraria }) {
    return new Promise((resolver, rechazar) => {
      const doc = new PDFDocument({
        size: 'LETTER',
        margins: { top: MARGEN, bottom: MARGEN_INFERIOR, left: MARGEN, right: MARGEN },
        bufferPages: true,
        info: {
          Title: titulo,
          Author: 'Sistema de gestión de personal',
          Subject: 'Personal registrado',
          CreationDate: fechaGeneracion,
        },
      });

      const partes = [];
      doc.on('data', (parte) => partes.push(parte));
      doc.on('end', () => resolver(Buffer.concat(partes)));
      doc.on('error', rechazar);

      try {
        const fechaTexto = new Intl.DateTimeFormat('es-CO', {
          timeZone: zonaHoraria,
          dateStyle: 'long',
          timeStyle: 'short',
        }).format(fechaGeneracion);

        this.#encabezado(doc, { titulo, fechaTexto, correoSolicitante, total: personas.length });
        if (personas.length === 0) {
          this.#sinPersonas(doc);
        } else {
          personas.forEach((persona, indice) => this.#persona(doc, persona, indice + 1));
        }
        this.#piesDePagina(doc, fechaTexto);
        doc.end();
      } catch (error) {
        rechazar(error);
      }
    });
  }

  #anchoUtil(doc) {
    return doc.page.width - MARGEN * 2;
  }

  #limiteInferior(doc) {
    return doc.page.height - MARGEN_INFERIOR;
  }

  // Si no cabe un bloque de esta altura, pasa a una página nueva.
  #asegurarEspacio(doc, alto) {
    if (doc.y + alto > this.#limiteInferior(doc)) doc.addPage();
  }

  #linea(doc, grosor = 0.5, color = COLORES.linea) {
    doc
      .moveTo(MARGEN, doc.y)
      .lineTo(MARGEN + this.#anchoUtil(doc), doc.y)
      .lineWidth(grosor)
      .strokeColor(color)
      .stroke();
  }

  #encabezado(doc, { titulo, fechaTexto, correoSolicitante, total }) {
    const ancho = this.#anchoUtil(doc);
    doc.font('Helvetica-Bold').fontSize(18).fillColor(COLORES.primario).text(textoPdf(titulo), MARGEN, MARGEN, { width: ancho });
    doc.moveDown(0.4);

    const dato = (etiqueta, valor) => {
      doc.font('Helvetica-Bold').fontSize(10).fillColor(COLORES.texto).text(`${etiqueta}: `, { continued: true, width: ancho });
      doc.font('Helvetica').text(textoPdf(valor), { width: ancho });
    };
    dato('Fecha y hora de generación', `${fechaTexto} (hora de Colombia)`);
    dato('Solicitado por', correoSolicitante || 'Sin dato');
    dato('Total de personas', String(total));

    doc.moveDown(0.6);
    this.#linea(doc, 1.2, COLORES.primario);
    doc.moveDown(0.8);
  }

  #sinPersonas(doc) {
    doc
      .font('Helvetica-Oblique')
      .fontSize(12)
      .fillColor(COLORES.suave)
      .text('No hay personas registradas en el sistema.', MARGEN, doc.y, {
        width: this.#anchoUtil(doc),
        align: 'center',
      });
  }

  #persona(doc, persona, numero) {
    const ancho = this.#anchoUtil(doc);
    // Nombre + datos + un título de sección + encabezado y una fila de tabla.
    this.#asegurarEspacio(doc, 120);

    doc
      .font('Helvetica-Bold')
      .fontSize(12.5)
      .fillColor(COLORES.primario)
      .text(`${numero}. ${textoPdf(persona.nombreCompleto) || 'Sin nombre'}`, MARGEN, doc.y, { width: ancho });
    doc.moveDown(0.2);

    const edad = Number.isInteger(persona.edad) ? `${persona.edad} años` : 'Sin dato';
    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor(COLORES.texto)
      .text(
        `Fecha de nacimiento: ${fechaCorta(persona.fechaNacimiento)}     Edad: ${edad}     Ciudad: ${textoPdf(persona.ciudad) || 'Sin dato'}`,
        MARGEN,
        doc.y,
        { width: ancho },
      );
    doc.moveDown(0.5);

    this.#seccion(doc, 'Teléfonos');
    if (persona.telefonos.length === 0) {
      this.#sinRegistros(doc);
    } else {
      this.#tabla(
        doc,
        COLUMNAS_TELEFONOS,
        persona.telefonos.map((t) => [
          { texto: textoPdf(t.numero) },
          { texto: textoPdf(t.tipo) },
          { texto: t.activo ? 'Sí' : 'No', color: t.activo ? COLORES.activo : COLORES.inactivo },
        ]),
      );
    }
    doc.moveDown(0.5);

    this.#seccion(doc, 'Perfiles sociales');
    if (persona.perfilesSociales.length === 0) {
      this.#sinRegistros(doc);
    } else {
      this.#tabla(
        doc,
        COLUMNAS_PERFILES,
        persona.perfilesSociales.map((p) => [{ texto: textoPdf(p.red) }, { texto: textoPdf(p.url) }]),
      );
    }

    doc.moveDown(0.9);
    this.#asegurarEspacio(doc, 20);
    this.#linea(doc);
    doc.moveDown(0.9);
  }

  #seccion(doc, titulo) {
    this.#asegurarEspacio(doc, 60);
    doc.font('Helvetica-Bold').fontSize(10.5).fillColor(COLORES.texto).text(titulo, MARGEN, doc.y);
    doc.moveDown(0.25);
  }

  #sinRegistros(doc) {
    doc.font('Helvetica-Oblique').fontSize(9.5).fillColor(COLORES.suave).text('Sin registros', MARGEN + RELLENO, doc.y);
  }

  #tabla(doc, columnas, filas) {
    const encabezado = columnas.map((c) => ({ texto: c.titulo }));
    this.#fila(doc, columnas, encabezado, true);
    for (const fila of filas) {
      // Si la fila no cabe, nueva página y se repite el encabezado de la tabla.
      if (doc.y + this.#altoFila(doc, columnas, fila, false) > this.#limiteInferior(doc)) {
        doc.addPage();
        this.#fila(doc, columnas, encabezado, true);
      }
      this.#fila(doc, columnas, fila, false);
    }
  }

  #fuenteFila(doc, esEncabezado) {
    doc.font(esEncabezado ? 'Helvetica-Bold' : 'Helvetica').fontSize(9.5);
  }

  // Alto de la fila = la celda más alta (los textos largos, como las URL, ocupan varias líneas).
  #altoFila(doc, columnas, celdas, esEncabezado) {
    this.#fuenteFila(doc, esEncabezado);
    const alturas = celdas.map((celda, i) =>
      doc.heightOfString(celda.texto || ' ', { width: columnas[i].ancho - RELLENO * 2 }),
    );
    return Math.max(...alturas) + RELLENO * 2;
  }

  #fila(doc, columnas, celdas, esEncabezado) {
    const alto = this.#altoFila(doc, columnas, celdas, esEncabezado);
    const anchoTotal = columnas.reduce((suma, c) => suma + c.ancho, 0);
    if (esEncabezado) this.#asegurarEspacio(doc, alto * 2);
    const y = doc.y;

    if (esEncabezado) {
      doc.rect(MARGEN, y, anchoTotal, alto).fill(COLORES.fondoEncabezado);
    }

    this.#fuenteFila(doc, esEncabezado);
    let x = MARGEN;
    celdas.forEach((celda, i) => {
      doc.fillColor(celda.color ?? COLORES.texto).text(celda.texto || ' ', x + RELLENO, y + RELLENO, {
        width: columnas[i].ancho - RELLENO * 2,
      });
      x += columnas[i].ancho;
    });

    doc
      .moveTo(MARGEN, y + alto)
      .lineTo(MARGEN + anchoTotal, y + alto)
      .lineWidth(0.5)
      .strokeColor(COLORES.linea)
      .stroke();
    doc.x = MARGEN;
    doc.y = y + alto;
  }

  // Se recorre cada página ya creada y se escribe el pie. El margen inferior se pone
  // en 0 un momento para que pdfkit no cree páginas nuevas al escribir tan abajo.
  #piesDePagina(doc, fechaTexto) {
    const { start, count } = doc.bufferedPageRange();
    for (let i = start; i < start + count; i += 1) {
      doc.switchToPage(i);
      const margenOriginal = doc.page.margins.bottom;
      doc.page.margins.bottom = 0;
      const y = doc.page.height - 40;
      const ancho = this.#anchoUtil(doc);
      doc.font('Helvetica').fontSize(8.5).fillColor(COLORES.suave);
      doc.text(textoPdf(`Reporte de personal · ${fechaTexto}`), MARGEN, y, { width: ancho, align: 'left', lineBreak: false });
      doc.text(`Página ${i + 1} de ${count}`, MARGEN, y, { width: ancho, align: 'right', lineBreak: false });
      doc.page.margins.bottom = margenOriginal;
    }
  }
}
