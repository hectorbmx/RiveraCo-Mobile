import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { Subject } from 'rxjs';
import { PresupuestosListadoRespuesta } from '../../models/gerencial/presupuestos.dto';
import { GerencialPresupuestosService } from '../../services/gerencial-presupuestos.service';
import { GerencialPresupuestosPage } from './gerencial-presupuestos.page';

describe('GerencialPresupuestosPage', () => {
  let fixture: ComponentFixture<GerencialPresupuestosPage>;
  let servicio: jasmine.SpyObj<GerencialPresupuestosService>;
  let solicitudes: Subject<PresupuestosListadoRespuesta>[];

  function respuesta(pagina = 1, ultima = 1): PresupuestosListadoRespuesta {
    return {
      ok: true,
      data: [{
        id: 12, folio: 'PI-012', cliente: 'Constructora Rivera', obra: null, tipo: 'PILAS',
        estatus: 'aprobado', origen: 'sirico', fuente: 'version',
        version: { id: 8, folio: '#1', revision: 0, aprobada: true },
        costo_directo: null, total: 0, versiones_count: 1,
      }],
      meta: { current_page: pagina, last_page: ultima, per_page: 20, total: 1 },
    };
  }

  beforeEach(async () => {
    solicitudes = [];
    servicio = jasmine.createSpyObj<GerencialPresupuestosService>('GerencialPresupuestosService', ['getListado']);
    servicio.getListado.and.callFake(() => {
      const solicitud = new Subject<PresupuestosListadoRespuesta>();
      solicitudes.push(solicitud);
      return solicitud;
    });

    await TestBed.configureTestingModule({
      imports: [GerencialPresupuestosPage],
      providers: [
        provideIonicAngular({ animated: false }),
        provideRouter([]),
        { provide: GerencialPresupuestosService, useValue: servicio },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(GerencialPresupuestosPage);
    fixture.detectChanges();
  });

  it('muestra carga, resultados y un total de cero como moneda', () => {
    const pantalla: HTMLElement = fixture.nativeElement;
    expect(pantalla.textContent).toContain('Cargando presupuestos');

    solicitudes[0].next(respuesta(1, 2));
    fixture.detectChanges();

    expect(pantalla.textContent).toContain('PI-012');
    expect(pantalla.textContent).toContain('Constructora Rivera');
    expect(pantalla.querySelector('.total')?.textContent?.trim()).toBe('$0.00');
    expect(pantalla.textContent).toContain('Página 1 de 2');
    expect(pantalla.querySelector('a.presupuesto')?.getAttribute('href')).toBe('/tabs-gerencial/presupuestos/12?version=8');
  });

  it('vuelve a la primera página al filtrar y descarta respuestas de solicitudes anteriores', () => {
    const pagina = fixture.componentInstance;
    solicitudes[0].next(respuesta(1, 2));
    pagina.cambiarPagina(2);
    expect(servicio.getListado).toHaveBeenCalledWith({ page: 2 });

    pagina.cambiarBusqueda('  Cliente  ');
    expect(servicio.getListado).toHaveBeenCalledWith({ page: 1, buscar: 'Cliente' });
    pagina.cambiarTipo('PILAS');
    expect(servicio.getListado).toHaveBeenCalledWith({ page: 1, buscar: 'Cliente', tipo: 'PILAS' });

    solicitudes[2].next(respuesta());
    expect(pagina.estado().tipo).toBe('cargando');

    solicitudes[3].next(respuesta());
    expect(pagina.estado().tipo).toBe('listo');
  });

  it('permite reintentar después de un error y muestra el estado vacío', () => {
    const pantalla: HTMLElement = fixture.nativeElement;
    solicitudes[0].error(new Error('Error de prueba'));
    fixture.detectChanges();
    expect(pantalla.querySelector('[role="alert"]')?.textContent).toContain('No se pudieron cargar');
    pantalla.querySelector<HTMLElement>('.estado ion-button')?.click();
    expect(servicio.getListado).toHaveBeenCalledTimes(2);

    const pagina = respuesta();
    solicitudes[1].next({ ...pagina, data: [], meta: { ...pagina.meta, total: 0 } });
    fixture.detectChanges();
    expect(pantalla.textContent).toContain('No se encontraron presupuestos');
  });
});
