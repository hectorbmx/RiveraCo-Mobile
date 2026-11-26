import { Injectable } from '@angular/core';
import {
  PresupuestoDetalle,
  PresupuestoDetalleRespuesta,
  PresupuestosFiltros,
  PresupuestosListadoRespuesta,
  PresupuestosPaginacion,
  PresupuestoVersionesRespuesta,
} from '../models/gerencial/presupuestos.dto';
import { ApiService } from './api';

@Injectable({ providedIn: 'root' })
export class GerencialPresupuestosService {
  private readonly endpoint = 'gerencial/presupuestos';

  constructor(private readonly api: ApiService) {}

  getListado(filtros: PresupuestosFiltros = {}) {
    const buscar = filtros.buscar?.trim();
    return this.api.get<PresupuestosListadoRespuesta>(this.endpoint, { ...filtros, buscar });
  }

  getDetalle(id: number) {
    return this.api.get<PresupuestoDetalleRespuesta>(`${this.endpoint}/${id}`);
  }

  getVersiones(id: number, paginacion: PresupuestosPaginacion = {}) {
    return this.api.get<PresupuestoVersionesRespuesta>(`${this.endpoint}/${id}/versiones`, { ...paginacion });
  }

  getVersion(id: number, versionId: number) {
    return this.api.get<PresupuestoDetalleRespuesta>(`${this.endpoint}/${id}/versiones/${versionId}`);
  }

  getPdf({ id, version }: Pick<PresupuestoDetalle, 'id' | 'version'>) {
    const presupuesto = `${this.endpoint}/${id}`;
    return version
      ? this.api.getBlob(`${presupuesto}/versiones/${version.id}/pdf`)
      : this.api.getBlob(`${presupuesto}/pdf`, { borrador: 1 });
  }
}
