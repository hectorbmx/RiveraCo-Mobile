import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { PresupuestoDetalleRespuesta } from '../../../models/gerencial/presupuestos.dto';
import { GerencialPresupuestosService } from '../../../services/gerencial-presupuestos.service';
import { PresupuestoPdfVisorService } from '../../../services/presupuesto-pdf-visor.service';
import { PresupuestoDetallePage } from './presupuesto-detalle.page';

describe('PresupuestoDetallePage', () => {
  let servicio: jasmine.SpyObj<GerencialPresupuestosService>;
  let visor: jasmine.SpyObj<PresupuestoPdfVisorService>;
  let query: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let params: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let fixture: ComponentFixture<PresupuestoDetallePage>;

  function respuesta(): PresupuestoDetalleRespuesta {
    return {
      ok: true,
      data: {
        id: 12, folio: 'PI-012', cliente: 'Constructora Rivera', obra: 'Obra de prueba',
        tipo: 'PILAS', estatus: 'aprobado', origen: 'sirico', fuente: 'version',
        version: { id: 8, folio: '#1.2', revision: 2, aprobada: true },
        subtotal: 100, tasa_iva: 16, iva: 16, total: 116,
        descripcion_perforacion: 'Perforación con equipo rotatorio',
        conceptos: [{
          numero: 'a', numero_encabezado: '1', partida: 'perforacion', concepto: 'Pila de 80 cm',
          unidad: 'm', cantidad: 2, precio_unitario: 50, importe: 100,
        }],
        pdf_disponible: true, pdf_url: '/api/v1/gerencial/presupuestos/12/versiones/8/pdf',
      },
    };
  }

  function abrir(): HTMLElement {
    fixture = TestBed.createComponent(PresupuestoDetallePage);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  beforeEach(async () => {
    servicio = jasmine.createSpyObj<GerencialPresupuestosService>('GerencialPresupuestosService', ['getDetalle', 'getVersion', 'getVersiones']);
    visor = jasmine.createSpyObj<PresupuestoPdfVisorService>('PresupuestoPdfVisorService', ['abrir']);
    params = new BehaviorSubject(convertToParamMap({ id: 12 }));
    query = new BehaviorSubject(convertToParamMap({}));
    await TestBed.configureTestingModule({
      imports: [PresupuestoDetallePage],
      providers: [
        provideIonicAngular({ animated: false }),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: params, queryParamMap: query } },
        { provide: GerencialPresupuestosService, useValue: servicio },
        { provide: PresupuestoPdfVisorService, useValue: visor },
      ],
    }).compileComponents();
  });

  it('abre la versión indicada y muestra sus conceptos e importes', () => {
    query.next(convertToParamMap({ version: 8 }));
    servicio.getVersion.and.returnValue(of(respuesta()));

    const pantalla = abrir();
    const contenido = pantalla.textContent?.replace(/\s+/g, ' ');

    expect(servicio.getVersion).toHaveBeenCalledOnceWith(12, 8);
    expect(servicio.getDetalle).not.toHaveBeenCalled();
    expect(contenido).toContain('Versión aprobada #1.2');
    expect(contenido).toContain('Obra de prueba');
    expect(contenido).toContain('Pila de 80 cm');
    const importes = Array.from(pantalla.querySelectorAll('.importes > div'), fila => [
      fila.querySelector('dt')?.textContent?.replace(/\s+/g, ' ').trim(),
      fila.querySelector('dd')?.textContent?.trim(),
    ]);
    expect(importes).toEqual([
      ['Subtotal', '$100.00'], ['IVA (16 %)', '$16.00'], ['Total', '$116.00'],
    ]);
  });

  it('muestra las subpartidas y el subtotal bajo el encabezado de cada partida', () => {
    const dato = respuesta();
    servicio.getDetalle.and.returnValue(of({
      ...dato,
      data: {
        ...dato.data,
        partidas: [
          { clave: 'A', nombre: 'Preliminares', subtotal: 100, conceptos: dato.data.conceptos },
          { clave: 'B', nombre: 'Anclas', subtotal: 0, conceptos: [] },
        ],
      },
    }));

    const grupos = abrir().querySelectorAll('.grupo-partida');
    expect(grupos[0].querySelector('h3')?.textContent).toBe('A. Preliminares');
    expect(grupos[0].querySelector('h4')?.textContent).toContain('Pila de 80 cm');
    expect(grupos[0].querySelector('.subtotal-partida')?.textContent).toContain('$100.00');
    expect(grupos[1].querySelector('h3')?.textContent).toBe('B. Anclas');
  });

  it('identifica un importado y omite el desglose fiscal ausente', () => {
    const dato = respuesta();
    servicio.getDetalle.and.returnValue(of({
      ...dato,
      data: { ...dato.data, origen: 'excel', fuente: 'excel', version: null,
        subtotal: null, iva: null, tasa_iva: null, conceptos: [], pdf_disponible: false, pdf_url: null },
    }));

    const contenido = abrir().textContent;

    expect(servicio.getDetalle).toHaveBeenCalledOnceWith(12);
    expect(contenido).toContain('Importado de Excel');
    expect(contenido).toContain('aún no tiene conceptos de venta');
    expect(contenido).not.toContain('Subtotal');
    expect(contenido).not.toContain('IVA');
    expect(contenido).toContain('PDF no disponible');
    expect(contenido).not.toContain('Abrir PDF');
  });

  it('reintenta errores de carga y muestra cuándo falta el presupuesto', () => {
    servicio.getDetalle.and.returnValues(
      throwError(() => ({ status: 500 })),
      throwError(() => ({ status: 404 })),
    );
    const pantalla = abrir();

    expect(pantalla.querySelector('[role="alert"]')?.textContent).toContain('No se pudo cargar');
    pantalla.querySelector<HTMLElement>('ion-button')?.click();
    fixture.detectChanges();

    expect(servicio.getDetalle).toHaveBeenCalledTimes(2);
    expect(pantalla.querySelector('[role="alert"]')?.textContent).toContain('No se encontró');
  });

  it('carga el historial al abrirlo y enlaza cada versión a la ficha del mismo presupuesto', () => {
    servicio.getDetalle.and.returnValue(of(respuesta()));
    servicio.getVersiones.and.returnValue(of({
      ok: true,
      data: [
        { id: 8, folio: '#1.2', revision: 2, aprobada: true, total: 116,
          motivo: null, fecha: '2026-11-26T12:00:00Z', ultimo_evento: null },
        { id: 7, folio: '#1.1', revision: 1, aprobada: false, total: 90,
          motivo: 'Cambio de plazo', fecha: '2026-11-25T12:00:00Z', ultimo_evento: null },
      ],
      meta: { current_page: 1, last_page: 2, per_page: 10, total: 12 },
    }));
    const pantalla = abrir();
    expect(servicio.getVersiones).not.toHaveBeenCalled();

    pantalla.querySelector<HTMLElement>('.acciones ion-button')?.click();
    fixture.detectChanges();
    expect(servicio.getVersiones).toHaveBeenCalledOnceWith(12, { page: 1, per_page: 10 });
    expect(pantalla.querySelector('a[aria-current="page"]')?.getAttribute('href'))
      .toBe('/tabs-gerencial/presupuestos/12?version=8');
    expect(pantalla.querySelector('a[href$="version=7"]')?.textContent).toContain('Cambio de plazo');

    const controles = pantalla.querySelectorAll<HTMLElement>('app-presupuesto-historial nav ion-button');
    controles[1].click();
    expect(servicio.getVersiones).toHaveBeenCalledWith(12, { page: 2, per_page: 10 });
  });

  it('abre el PDF de la ficha visible y avisa si Android carece de visor', async () => {
    const seleccion = respuesta();
    servicio.getDetalle.and.returnValue(of(seleccion));
    visor.abrir.and.rejectWith({ code: 'SIN_VISOR' });
    const pantalla = abrir();

    await fixture.componentInstance.abrirPdf(seleccion.data);
    fixture.detectChanges();

    expect(visor.abrir).toHaveBeenCalledOnceWith(seleccion.data);
    expect(pantalla.querySelector('[role="alert"]')?.textContent).toContain('Instala una aplicación');
  });
});
