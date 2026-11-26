import { CurrencyPipe, TitleCasePipe } from '@angular/common';
import { Component, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonSearchbar,
  IonSelect, IonSelectOption, IonSpinner, IonTitle, IonToolbar,
} from '@ionic/angular/standalone';
import { BehaviorSubject, catchError, map, of, startWith, switchMap } from 'rxjs';
import {
  PresupuestosFiltros, PresupuestosListadoRespuesta, TipoPresupuesto,
} from '../../models/gerencial/presupuestos.dto';
import { GerencialPresupuestosService } from '../../services/gerencial-presupuestos.service';

type EstadoListado =
  | { tipo: 'cargando' }
  | { tipo: 'error' }
  | { tipo: 'listo'; respuesta: PresupuestosListadoRespuesta };

@Component({
  selector: 'app-gerencial-presupuestos',
  standalone: true,
  imports: [
    CurrencyPipe, TitleCasePipe, RouterLink, IonBackButton, IonButton, IonButtons, IonContent, IonHeader,
    IonSearchbar, IonSelect, IonSelectOption, IonSpinner, IonTitle, IonToolbar,
  ],
  templateUrl: './gerencial-presupuestos.page.html',
  styleUrl: './gerencial-presupuestos.page.scss',
})
export class GerencialPresupuestosPage {
  private readonly presupuestos = inject(GerencialPresupuestosService);
  private readonly contenido = viewChild(IonContent);
  private readonly consulta = new BehaviorSubject<PresupuestosFiltros>({ page: 1 });
  private readonly cargando: EstadoListado = { tipo: 'cargando' };

  readonly estado = toSignal(this.consulta.pipe(
    switchMap(filtros => this.presupuestos.getListado(filtros).pipe(
      map((respuesta): EstadoListado => ({ tipo: 'listo', respuesta })),
      catchError(() => of<EstadoListado>({ tipo: 'error' })),
      startWith(this.cargando),
    )),
  ), { initialValue: this.cargando });

  cambiarBusqueda(valor: string | null | undefined): void {
    const buscar = Array.from(valor?.trim() ?? '').slice(0, 255).join('');
    const filtros = this.consulta.value;
    if (buscar !== (filtros.buscar ?? '')) {
      this.consulta.next({ ...filtros, buscar, page: 1 });
    }
  }

  cambiarTipo(valor: TipoPresupuesto | ''): void {
    const tipo = valor || undefined;
    const filtros = this.consulta.value;
    if (tipo !== filtros.tipo) {
      this.consulta.next({ ...filtros, tipo, page: 1 });
    }
  }

  cambiarPagina(pagina: number): void {
    const actual = this.estado();
    if (actual.tipo !== 'listo' || pagina < 1 || pagina > actual.respuesta.meta.last_page) return;

    this.consulta.next({ ...this.consulta.value, page: pagina });
    void this.contenido()?.scrollToTop(0);
  }

  reintentar(): void {
    this.consulta.next(this.consulta.value);
  }
}
