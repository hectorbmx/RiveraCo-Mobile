import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, input, output } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { IonButton, IonSpinner } from '@ionic/angular/standalone';
import { BehaviorSubject, catchError, map, of, startWith, switchMap } from 'rxjs';
import { PresupuestoVersionesRespuesta } from '../../../models/gerencial/presupuestos.dto';
import { GerencialPresupuestosService } from '../../../services/gerencial-presupuestos.service';

type EstadoHistorial =
  | { tipo: 'cargando' }
  | { tipo: 'error' }
  | { tipo: 'listo'; respuesta: PresupuestoVersionesRespuesta };

@Component({
  selector: 'app-presupuesto-historial',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, IonButton, IonSpinner, RouterLink],
  template: `
    @let actual = estado();
    @switch (actual.tipo) {
      @case ('cargando') {
        <p class="aviso" role="status"><ion-spinner name="crescent" aria-hidden="true"></ion-spinner>Cargando versiones…</p>
      }
      @case ('error') {
        <p role="alert" class="aviso">No se pudo cargar el historial.</p>
        <ion-button fill="outline" size="small" (click)="reintentar()">Reintentar</ion-button>
      }
      @case ('listo') {
        <ul>
          @for (version of actual.respuesta.data; track version.id) {
            <li>
              <a [routerLink]="['/tabs-gerencial/presupuestos', presupuestoId()]" [queryParams]="{ version: version.id }"
                [attr.aria-current]="version.id === versionActiva() ? 'page' : null"
                (click)="seleccion.emit()">
                <div>
                  <strong>{{ version.folio }}</strong>
                  @if (version.aprobada) { <span class="etiqueta">Aprobada</span> }
                  @if (version.id === versionActiva()) { <span class="etiqueta">En consulta</span> }
                  <time [attr.datetime]="version.fecha">{{ version.fecha | date:'dd/MM/yyyy' }}</time>
                  @if (version.ultimo_evento; as evento) {
                    <span class="evento">{{ evento.etiqueta }}</span>
                  }
                  @if (version.motivo) { <p class="motivo">{{ version.motivo }}</p> }
                </div>
                <strong class="importe">
                  {{ version.total === null ? 'Sin importe' : (version.total | currency:'MXN':'symbol-narrow') }}
                </strong>
              </a>
            </li>
          } @empty {
            <li class="aviso">Todavía no hay versiones guardadas.</li>
          }
        </ul>

        @let meta = actual.respuesta.meta;
        @if (meta.last_page > 1) {
          <nav aria-label="Páginas de versiones">
            <ion-button fill="outline" size="small" [disabled]="meta.current_page <= 1"
              (click)="pagina.next(meta.current_page - 1)">Anterior</ion-button>
            <span>Página {{ meta.current_page }} de {{ meta.last_page }}</span>
            <ion-button fill="outline" size="small" [disabled]="meta.current_page >= meta.last_page"
              (click)="pagina.next(meta.current_page + 1)">Siguiente</ion-button>
          </nav>
        }
      }
    }
  `,
  styles: `
    :host { display: block; margin-top: 8px; font-size: .875rem; }
    p, ul { margin: 0; }
    ul { list-style: none; padding: 0; }
    li + li { border-top: 1px solid var(--ficha-borde); }
    a {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 8px;
      padding: 12px 6px;
      border-radius: 6px;
      color: inherit;
      text-decoration: none;
    }
    a:focus-visible { outline: 2px solid var(--ficha-azul); outline-offset: -2px; }
    a[aria-current] { background: var(--ficha-fondo); }
    .etiqueta, .evento { margin-left: 8px; }
    time { display: block; margin-top: 3px; }
    .evento { margin-left: 0; }
    .etiqueta, .aviso, time, .evento, .motivo { color: var(--ficha-secundario); }
    .motivo { margin-top: 3px; }
    .importe { text-align: right; font-variant-numeric: tabular-nums; }
    .aviso, nav { display: flex; align-items: center; gap: 8px; }
    nav { justify-content: center; flex-wrap: wrap; }
  `,
})
export class PresupuestoHistorialComponent {
  private readonly servicio = inject(GerencialPresupuestosService);

  readonly presupuestoId = input.required<number>();
  readonly versionActiva = input<number | null>(null);
  readonly seleccion = output<void>();
  protected readonly pagina = new BehaviorSubject(1);
  private readonly cargando: EstadoHistorial = { tipo: 'cargando' };

  protected readonly estado = toSignal(toObservable(this.presupuestoId).pipe(
    switchMap(id => this.pagina.pipe(
      switchMap(page => this.servicio.getVersiones(id, { page, per_page: 10 }).pipe(
        map((respuesta): EstadoHistorial => ({ tipo: 'listo', respuesta })),
        catchError(() => of<EstadoHistorial>({ tipo: 'error' })),
        startWith(this.cargando),
      )),
    )),
  ), { initialValue: this.cargando });

  protected reintentar(): void {
    this.pagina.next(this.pagina.value);
  }
}
