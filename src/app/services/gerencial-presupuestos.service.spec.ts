import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { GerencialPresupuestosService } from './gerencial-presupuestos.service';

describe('GerencialPresupuestosService', () => {
  const endpoint = `${environment.apiUrl}/gerencial/presupuestos`;
  const meta = { current_page: 1, last_page: 1, per_page: 20, total: 0 };
  let service: GerencialPresupuestosService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(GerencialPresupuestosService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('envía los filtros con los nombres del contrato gerencial', () => {
    service.getListado({ buscar: '  Rivera  ', tipo: 'PILAS', page: 2, per_page: 15 })
      .subscribe(respuesta => expect(respuesta.meta.total).toBe(0));

    const request = http.expectOne(req => req.url === endpoint && req.method === 'GET');
    expect(request.request.params.get('buscar')).toBe('Rivera');
    expect(request.request.params.get('tipo')).toBe('PILAS');
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('per_page')).toBe('15');
    request.flush({ ok: true, data: [], meta });
  });

  it('consulta el detalle y distingue el historial de una versión específica', () => {
    service.getDetalle(12).subscribe(respuesta => expect(respuesta.data.id).toBe(12));
    http.expectOne(`${endpoint}/12`).flush({ ok: true, data: { id: 12 } });

    service.getVersiones(12, { page: 2 }).subscribe(respuesta => expect(respuesta.meta.current_page).toBe(2));
    http.expectOne(`${endpoint}/12/versiones?page=2`).flush({ ok: true, data: [], meta: { ...meta, current_page: 2 } });

    service.getVersion(12, 8).subscribe(respuesta => expect(respuesta.data.version?.id).toBe(8));
    http.expectOne(`${endpoint}/12/versiones/8`).flush({ ok: true, data: { version: { id: 8 } } });
  });

  it('descarga por la sesión de la app el PDF de la misma versión o del borrador', () => {
    const tokenAnterior = localStorage.getItem('auth_token');
    localStorage.setItem('auth_token', 'token-de-prueba');
    try {
      const pdf = new Blob(['%PDF-'], { type: 'application/pdf' });
      const version = { id: 8, folio: '#1', revision: 0, aprobada: true };
      service.getPdf({ id: 12, version }).subscribe(resultado => expect(resultado).toBe(pdf));
      const request = http.expectOne(`${endpoint}/12/versiones/8/pdf`);
      expect(request.request.responseType).toBe('blob');
      expect(request.request.headers.get('Authorization')).toBe('Bearer token-de-prueba');
      request.flush(pdf);

      service.getPdf({ id: 12, version: null }).subscribe();
      http.expectOne(`${endpoint}/12/pdf?borrador=1`).flush(pdf);
    } finally {
      if (tokenAnterior === null) {
        localStorage.removeItem('auth_token');
      } else {
        localStorage.setItem('auth_token', tokenAnterior);
      }
    }
  });
});
