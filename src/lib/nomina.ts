export const ARRIENDO_ESTANDAR = 700_000;

export type DescuentosTAG = Record<string, number>;

export type DescuentoExtra = {
  descripcion: string;
  monto: number;
};

export type DatosNomina = {
  trabajadorId: string;
  nombre: string;
  email: string;
  rut: string;
  estadoConductor?: string;
  totalFacturado: number;
  gastoOperacional: number;
  diesel: number;
  tag: DescuentosTAG;
  arriendo: number;
  seguro: number;
  mantencion: number;
  anticipo: number;
  prestamo: number;
  descuentosExtra: DescuentoExtra[];
  efectivoMonto: number;
  vehicle_id: string;
  vehicle_plate: string;
  vehicle_make?: string | null;
  vehicle_model?: string | null;
  vehicle_year?: number | null;
  periodoCalculo?: string;
  fechaEmision?: string;
};

export type DetalleDescuento = {
  concepto: string;
  monto: number;
};

export type ResultadoNomina = {
  trabajadorId: string;
  nombre: string;
  email: string;
  rut: string;
  totalFacturado: number;
  descuentosPrimarios: DetalleDescuento[];
  subtotal: number;
  descuentosSecundarios: DetalleDescuento[];
  totalDescuentos: number;
  totalAPagar: number;
  vehicle_id?: string | null;
  vehicle_plate?: string | null;
  vehicle_make?: string | null;
  vehicle_model?: string | null;
  vehicle_year?: number | null;
};

export function crearDescuentosTAG(): DescuentosTAG {
  return {};
}

function totalTAG(tag: DescuentosTAG): number {
  return Object.values(tag).reduce((sum, v) => sum + v, 0);
}

function desgloseTAG(tag: DescuentosTAG): DetalleDescuento[] {
  return Object.entries(tag)
    .filter(([, monto]) => monto > 0)
    .map(([nombre, monto]) => ({
      concepto: `TAG - ${nombre}`,
      monto,
    }));
}

function resumenTAG(tag: DescuentosTAG): DetalleDescuento[] {
  const total = totalTAG(tag);
  return total > 0 ? [{ concepto: "Total TAGs", monto: total }] : [];
}

function montoValido(valor: unknown): valor is number {
  return typeof valor === "number" && !Number.isNaN(valor) && valor >= 0;
}

export type ErrorValidacion = {
  campo: string;
  mensaje: string;
};

export function validarDatosNomina(data: Partial<DatosNomina>): ErrorValidacion[] {
  const errores: ErrorValidacion[] = [];

  if (!data.trabajadorId?.trim()) {
    errores.push({ campo: "trabajadorId", mensaje: "Debe seleccionar un trabajador" });
  }

  if (!data.vehicle_id?.trim()) {
    errores.push({ campo: "vehiculo", mensaje: "Debe seleccionar el vehículo con el cual se realizará esta liquidación." });
  }

  const validarCampo = (campo: string, valor: unknown, etiqueta: string) => {
    if (typeof valor !== "number" || Number.isNaN(valor) || valor < 0) {
      errores.push({ campo, mensaje: `${etiqueta} debe ser un número mayor o igual a 0` });
    }
  };

  validarCampo("totalFacturado", data.totalFacturado, "Total facturado");
  validarCampo("gastoOperacional", data.gastoOperacional, "Gasto operacional");
  validarCampo("diesel", data.diesel, "Diesel");
  validarCampo("arriendo", data.arriendo, "Arriendo");
  validarCampo("seguro", data.seguro, "Seguro");
  validarCampo("mantencion", data.mantencion, "Mantención");
  validarCampo("anticipo", data.anticipo, "Anticipo");
  validarCampo("prestamo", data.prestamo, "Préstamo");
  validarCampo("efectivoMonto", data.efectivoMonto, "Efectivo");

  (data.descuentosExtra ?? []).forEach((descuento, index) => {
    if (typeof descuento.monto !== "number" || Number.isNaN(descuento.monto) || descuento.monto < 0) {
      errores.push({
        campo: `descuentoExtra.${index}`,
        mensaje: "El monto del descuento extra debe ser un número mayor o igual a 0",
      });
    }
  });

  if (data.tag) {
    for (const [key, val] of Object.entries(data.tag)) {
      if (typeof val !== "number" || Number.isNaN(val) || val < 0) {
        errores.push({ campo: `tag.${key}`, mensaje: `El valor de TAG en ${key} debe ser un número mayor o igual a 0` });
      }
    }
  }

  return errores;
}

const MESES_ES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

/** Fecha de hoy en formato local `YYYY-MM-DD` (sin desfase UTC). */
export function fechaHoyLocalISO(now: Date = new Date()): string {
  const anio = now.getFullYear();
  const mes = String(now.getMonth() + 1).padStart(2, "0");
  const dia = String(now.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

/** Período actual en formato `YYYY-MM`. */
export function periodoActualISO(now: Date = new Date()): string {
  return fechaHoyLocalISO(now).slice(0, 7);
}

export type PeriodoNomina = {
  /** Período normalizado `YYYY-MM`. */
  periodo: string;
  /** Etiqueta legible del período, ej. "diciembre 2025". */
  mes: string;
  /** Fecha de emisión legible, ej. "9 de diciembre de 2025". */
  fecha: string;
};

function parsePeriodoISO(periodo: string | null | undefined): { anio: number; mesIndex: number } | null {
  if (!periodo) return null;
  const match = /^(\d{4})-(\d{2})$/.exec(periodo.trim());
  if (!match) return null;
  const anio = Number(match[1]);
  const mesIndex = Number(match[2]) - 1;
  if (!Number.isInteger(anio) || mesIndex < 0 || mesIndex > 11) return null;
  return { anio, mesIndex };
}

function parseFechaISO(fecha: string | null | undefined): Date | null {
  if (!fecha) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha.trim());
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Construye las etiquetas de período y emisión a partir del período (`YYYY-MM`)
 * y de la fecha de emisión (`YYYY-MM-DD`). Si faltan datos, usa hoy.
 */
export function formatearPeriodo(
  periodo: string | null | undefined,
  fechaEmision?: string | null,
): PeriodoNomina | null {
  const parsed = parsePeriodoISO(periodo);
  if (!parsed) return null;

  const { anio, mesIndex } = parsed;
  const periodoNormalizado = `${anio}-${String(mesIndex + 1).padStart(2, "0")}`;
  const mes = `${MESES_ES[mesIndex]} ${anio}`;

  const emision = parseFechaISO(fechaEmision) ?? new Date();
  const fecha = emision.toLocaleDateString("es-CL", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return { periodo: periodoNormalizado, mes, fecha };
}

/**
 * Interpreta de forma flexible el campo `mes` guardado en una liquidación,
 * que puede ser solo el nombre del mes ("diciembre", legacy) o incluir el año
 * ("diciembre 2025"). Devuelve `null` si no se reconoce.
 */
export function parseMesGuardado(valor: string | null | undefined): {
  anio: number | null;
  mesIndex: number;
} | null {
  if (!valor) return null;
  const normalizado = valor.trim().toLowerCase();
  const match = /([a-záéíóú]+)\s*(\d{4})?/.exec(normalizado);
  if (!match) return null;
  const mesIndex = MESES_ES.indexOf(match[1]);
  if (mesIndex < 0) return null;
  const anio = match[2] ? Number(match[2]) : null;
  return { anio, mesIndex };
}

export function calcularNomina(data: DatosNomina): ResultadoNomina {
  const totalTAGValue = totalTAG(data.tag);

  const descuentosPrimarios: DetalleDescuento[] = [
    { concepto: "Gasto operacional", monto: data.gastoOperacional },
    { concepto: "Diesel", monto: data.diesel },
    ...resumenTAG(data.tag),
    { concepto: "Arriendo", monto: data.arriendo },
    { concepto: "Seguro", monto: data.seguro },
    ...(data.efectivoMonto > 0 ? [{ concepto: "Efectivo", monto: data.efectivoMonto }] : []),
  ];

  const totalDescuentosPrimarios =
    data.gastoOperacional +
    data.diesel +
    totalTAGValue +
    data.arriendo +
    data.seguro +
    data.efectivoMonto;

  const subtotal = data.totalFacturado;
  const esConductorNuevo = data.estadoConductor?.trim().toLocaleLowerCase("es-CL") === "nuevo";

  // Descuentos extra (uno o varios, definidos solo para este cálculo; no se persisten)
  const descuentosExtra: DetalleDescuento[] = (data.descuentosExtra ?? [])
    .filter((d) => d.monto > 0)
    .map((d) => ({
      concepto: d.descripcion.trim() ? `Descuento extra - ${d.descripcion.trim()}` : "Descuento extra",
      monto: d.monto,
    }));

  const totalDescuentosExtra = (data.descuentosExtra ?? []).reduce(
    (sum, d) => sum + (Number.isFinite(d.monto) ? d.monto : 0),
    0
  );

  const descuentosSecundarios: DetalleDescuento[] = [
    ...(esConductorNuevo
      ? [{
          concepto: "Conductor nuevo (50%)",
          monto: (subtotal - totalDescuentosPrimarios) / 2,
        }]
      : []),
    { concepto: "Mantención", monto: data.mantencion },
    { concepto: "Anticipo", monto: data.anticipo },
    { concepto: "Préstamo", monto: data.prestamo },
    ...descuentosExtra,
  ];

  const totalDescuentosSecundarios =
    (esConductorNuevo ? (subtotal - totalDescuentosPrimarios) / 2 : 0) +
    data.mantencion + data.anticipo + data.prestamo + totalDescuentosExtra;
  const totalDescuentos = totalDescuentosPrimarios + totalDescuentosSecundarios;
  const totalAPagar = subtotal - totalDescuentos;

  return {
    trabajadorId: data.trabajadorId,
    nombre: data.nombre,
    email: data.email,
    rut: data.rut,
    totalFacturado: data.totalFacturado,
    descuentosPrimarios,
    subtotal,
    descuentosSecundarios,
    totalDescuentos,
    totalAPagar,
    vehicle_id: data.vehicle_id,
    vehicle_plate: data.vehicle_plate,
    vehicle_make: data.vehicle_make,
    vehicle_model: data.vehicle_model,
    vehicle_year: data.vehicle_year,
  };
}
