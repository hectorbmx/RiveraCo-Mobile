import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { EmpleadosEnObraResponse, GerencialDashboardResponse } from 'src/app/models/gerencial/dashboard.dto';
import { ApiService } from './api'; // ajusta ruta

@Injectable({ providedIn: 'root' })
export class GerencialDashboardService {
  constructor(private api: ApiService) {}

  getEmpleadosEnObra(): Observable<EmpleadosEnObraResponse> {
    return this.api.get<EmpleadosEnObraResponse>('gerencial/dashboard/empleados-en-obra');
  }

  getDashboard(): Observable<GerencialDashboardResponse> {
    return this.api.get<GerencialDashboardResponse>('gerencial/dashboard');
  }
}
