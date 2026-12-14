import { CurrencyPipe, DecimalPipe, NgTemplateOutlet, TitleCasePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import {
  IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonSpinner, IonTitle, IonToolbar,
} from '@ionic/angular/standalone';
import { BehaviorSubject, catchError, combineLatest, map, of, startWith, switchMap } from 'rxjs';
import { PresupuestoDetalle } from '../../../models/gerencial/presupuestos.dto';
import { GerencialPresupuestosService } from '../../../services/gerencial-presupuestos.service';
import { PresupuestoPdfVisorService } from '../../../services/presupuesto-pdf-visor.service';
import { PresupuestoHistorialComponent } from './presupuesto-historial.component';

type EstadoDetalle =
  | { tipo: 'cargando' }
  | { tipo: 'error'; noEncontrado: boolean }
  | { tipo: 'listo'; presupuesto: PresupuestoDetalle };

function idValido(texto: string | null): number | null {
  const id = Number(texto);
  return texto !== null && /^\d+$/.test(texto) && Number.isSafeInteger(id) && id > 0 ? id : null;
}

@Component({
  selector: 'app-presupuesto-detalle',
  standalone: true,
  imports: [
    CurrencyPipe, DecimalPipe, NgTemplateOutlet, TitleCasePipe, IonBackButton, IonButton, IonButtons,
    IonContent, IonHeader, IonSpinner, IonTitle, IonToolbar, PresupuestoHistorialComponent,
  ],
  templateUrl: './presupuesto-detalle.page.html',
  styleUrl: './presupuesto-detalle.page.scss',
})
export class PresupuestoDetallePage {
  private readonly ruta = inject(ActivatedRoute);
  private readonly servicio = inject(GerencialPresupuestosService);
  private readonly visorPdf = inject(PresupuestoPdfVisorService);
  private readonly recargar = new BehaviorSubject<void>(undefined);
  private readonly cargando: EstadoDetalle = { tipo: 'cargando' };

  readonly mostrarHistorial = signal(false);
  readonly aperturaPdf = signal<{ presupuesto: PresupuestoDetalle; error?: string } | null>(null);

  readonly estado = toSignal(combineLatest([
    this.ruta.paramMap, this.ruta.queryParamMap, this.recargar,
  ]).pipe(
    switchMap(([params, query]) => {
      const id = idValido(params.get('id'));
      const version = idValido(query.get('version'));
      if (id === null || (query.has('version') && version === null)) {
        return of<EstadoDetalle>({ tipo: 'error', noEncontrado: true });
      }

      const consulta = version === null ? this.servicio.getDetalle(id) : this.servicio.getVersion(id, version);
      return consulta.pipe(
        map(({ data }): EstadoDetalle => ({ tipo: 'listo', presupuesto: data })),
        catchError((error: { status?: number }) => of<EstadoDetalle>({
          tipo: 'error', noEncontrado: error?.status === 404,
        })),
        startWith(this.cargando),
      );
    }),
  ), { initialValue: this.cargando });

  async abrirPdf(presupuesto: PresupuestoDetalle): Promise<void> {
    const actual = this.aperturaPdf();
    if (!presupuesto.pdf_disponible || (actual?.presupuesto === presupuesto && !actual.error)) return;

    const apertura = { presupuesto };
    this.aperturaPdf.set(apertura);
    try {
      await this.visorPdf.abrir(presupuesto);
      if (this.aperturaPdf() === apertura) this.aperturaPdf.set(null);
    } catch (error) {
      if (this.aperturaPdf() !== apertura) return;
      const { code, status } = (error ?? {}) as { code?: string; status?: number };
      const mensaje = code === 'SIN_VISOR'
        ? 'Instala una aplicación para abrir archivos PDF.'
        : status === 409 || status === 422
          ? 'El PDF ya no está disponible para esta consulta.'
          : 'No se pudo abrir el PDF. Intenta de nuevo.';
      this.aperturaPdf.set({ presupuesto, error: mensaje });
    }
  }

  reintentar(): void {
    this.recargar.next();
  }
}
