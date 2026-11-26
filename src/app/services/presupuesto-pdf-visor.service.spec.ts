import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { PresupuestoDetalle } from '../models/gerencial/presupuestos.dto';
import { GerencialPresupuestosService } from './gerencial-presupuestos.service';
import { PresupuestoPdfVisorService } from './presupuesto-pdf-visor.service';

describe('PresupuestoPdfVisorService en navegador', () => {
  const presupuesto: PresupuestoDetalle = {
    id: 12, folio: 'PI-012', cliente: 'Rivera', obra: null, tipo: 'PILAS',
    estatus: 'aprobado', fuente: 'version', origen: 'sirico',
    version: { id: 8, folio: '#1', revision: 0, aprobada: true },
    subtotal: 100, tasa_iva: 16, iva: 16, total: 116, conceptos: [],
    descripcion_perforacion: null, pdf_disponible: true, pdf_url: null,
  };
  let api: jasmine.SpyObj<GerencialPresupuestosService>;
  let visor: PresupuestoPdfVisorService;
  let ventana: { opener: object | null; closed: boolean; location: { replace: jasmine.Spy }; close: jasmine.Spy };

  beforeEach(() => {
    ventana = { opener: {}, closed: false, location: { replace: jasmine.createSpy() }, close: jasmine.createSpy() };
    spyOn(window, 'open').and.returnValue(ventana as unknown as Window);
    api = jasmine.createSpyObj<GerencialPresupuestosService>('GerencialPresupuestosService', ['getPdf']);
    TestBed.configureTestingModule({ providers: [{ provide: GerencialPresupuestosService, useValue: api }] });
    visor = TestBed.inject(PresupuestoPdfVisorService);
  });

  it('abre el PDF autenticado como archivo local en una pestaña independiente', async () => {
    const pdf = new Blob(['%PDF-'], { type: 'application/pdf' });
    api.getPdf.and.returnValue(of(pdf));
    const crearUrl = spyOn(URL, 'createObjectURL').and.returnValue('blob:prueba');

    await visor.abrir(presupuesto);

    expect(api.getPdf).toHaveBeenCalledOnceWith(presupuesto);
    expect(crearUrl).toHaveBeenCalledOnceWith(pdf);
    expect(ventana.opener).toBeNull();
    expect(ventana.location.replace).toHaveBeenCalledOnceWith('blob:prueba');
  });

  it('cierra la pestaña si la respuesta no contiene un PDF', async () => {
    api.getPdf.and.returnValue(of(new Blob(['{ "error": true }'], { type: 'application/json' })));
    await expectAsync(visor.abrir(presupuesto)).toBeRejectedWithError('El archivo recibido no es un PDF.');
    expect(ventana.close).toHaveBeenCalled();
    expect(ventana.location.replace).not.toHaveBeenCalled();
  });
});
