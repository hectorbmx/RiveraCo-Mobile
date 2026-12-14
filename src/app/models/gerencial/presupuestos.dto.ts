export type TipoPresupuesto = 'PILAS' | 'POZOS' | 'MUROS' | 'ANCLAS';
export type FuentePresupuesto = 'version' | 'excel' | 'borrador';

export interface PresupuestosPaginacion {
  page?: number;
  per_page?: number;
}

export interface PresupuestosFiltros extends PresupuestosPaginacion {
  buscar?: string;
  tipo?: TipoPresupuesto;
}

export interface PresupuestoVersionReferencia {
  id: number;
  folio: string;
  revision: number;
  aprobada: boolean;
}

interface PresupuestoCabecera {
  id: number;
  folio: string;
  cliente: string;
  obra: string | null;
  tipo: TipoPresupuesto | null;
  estatus: string;
  origen: 'excel' | 'sirico';
  fuente: FuentePresupuesto;
  version: PresupuestoVersionReferencia | null;
}

export interface PresupuestoListadoItem extends PresupuestoCabecera {
  costo_directo: number | null;
  total: number | null;
  versiones_count: number;
}

export interface PresupuestoConcepto {
  numero: string | null;
  numero_encabezado: string | null;
  partida: string;
  concepto: string;
  unidad: string | null;
  cantidad: number | null;
  precio_unitario: number | null;
  importe: number | null;
}

export interface PresupuestoPartidaComercial {
  clave: string;
  nombre: string;
  subtotal: number;
  conceptos: PresupuestoConcepto[];
}

export interface PresupuestoDetalle extends PresupuestoCabecera {
  partidas?: PresupuestoPartidaComercial[] | null;
  conceptos: PresupuestoConcepto[];
  descripcion_perforacion: string | null;
  subtotal: number | null;
  tasa_iva: number | null;
  iva: number | null;
  total: number | null;
  pdf_disponible: boolean;
  pdf_url: string | null;
}

export interface PresupuestoVersionHistorial extends PresupuestoVersionReferencia {
  motivo: string | null;
  fecha: string;
  total: number | null;
  ultimo_evento: { tipo: string; etiqueta: string } | null;
}

interface PresupuestosRespuesta<T> {
  ok: true;
  data: T;
}

interface PresupuestosRespuestaPaginada<T> extends PresupuestosRespuesta<T[]> {
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export type PresupuestosListadoRespuesta = PresupuestosRespuestaPaginada<PresupuestoListadoItem>;
export type PresupuestoDetalleRespuesta = PresupuestosRespuesta<PresupuestoDetalle>;
export type PresupuestoVersionesRespuesta = PresupuestosRespuestaPaginada<PresupuestoVersionHistorial>;
