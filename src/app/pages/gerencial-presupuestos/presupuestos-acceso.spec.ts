import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { of } from 'rxjs';
import { routes as routesApp } from '../../app.routes';
import { AuthService } from '../../services/auth';
import { GerencialPresupuestosService } from '../../services/gerencial-presupuestos.service';
import { routes as routesGerencial } from '../../tabs-gerencial/tabs-gerencial.routes';

@Component({ imports: [RouterOutlet], template: '<router-outlet />' })
class ContenedorGerencial {}

@Component({ template: '' })
class DestinoExterno {}

describe('Acceso por perfil a Presupuestos', () => {
  const listado = '/tabs-gerencial/presupuestos';
  const ficha = '/tabs-gerencial/presupuestos/12?version=8';
  let autenticado: boolean;
  let permisos: string[];
  let servicio: jasmine.SpyObj<GerencialPresupuestosService>;
  let harness: RouterTestingHarness;
  let router: Router;

  beforeEach(async () => {
    autenticado = true;
    permisos = ['app.gerencial.access'];
    servicio = jasmine.createSpyObj<GerencialPresupuestosService>('GerencialPresupuestosService', ['getListado', 'getVersion']);
    servicio.getListado.and.returnValue(of({
      ok: true, data: [], meta: { current_page: 1, last_page: 1, per_page: 20, total: 0 },
    }));
    servicio.getVersion.and.returnValue(of({
      ok: true,
      data: {
        id: 12, folio: 'PI-012', cliente: 'Rivera', obra: null, tipo: 'PILAS',
        estatus: 'aprobado', origen: 'sirico', fuente: 'version',
        version: { id: 8, folio: '#1', revision: 0, aprobada: true },
        conceptos: [], descripcion_perforacion: null, subtotal: 100, tasa_iva: 16, iva: 16,
        total: 116, pdf_disponible: false, pdf_url: null,
      },
    }));
    const entradaGerencial = routesApp.find(route => route.path === 'tabs-gerencial')!;
    const contenedor = routesGerencial[0];
    const rutasPresupuestos = contenedor.children!.filter(route =>
      route.path === 'presupuestos' || route.path === 'presupuestos/:id');

    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular({ animated: false }),
        provideRouter([
          { ...entradaGerencial, loadChildren: undefined, children: [{
            ...contenedor, loadComponent: undefined, component: ContenedorGerencial, children: rutasPresupuestos,
          }] },
          { path: '', component: DestinoExterno },
          { path: 'home', component: DestinoExterno },
          { path: 'login', component: DestinoExterno },
        ]),
        { provide: AuthService, useValue: {
          hasToken: () => autenticado, hasPermission: (permiso: string) => permisos.includes(permiso),
        } },
        { provide: GerencialPresupuestosService, useValue: servicio },
      ],
    });
    router = TestBed.inject(Router);
    harness = await RouterTestingHarness.create();
  });

  it('permite al perfil gerencial cargar el listado y una versión por enlace directo', async () => {
    await harness.navigateByUrl(listado);
    expect(router.url).toBe(listado);
    expect(servicio.getListado).toHaveBeenCalledOnceWith({ page: 1 });

    await harness.navigateByUrl(ficha);
    expect(router.url).toBe(ficha);
    expect(servicio.getVersion).toHaveBeenCalledOnceWith(12, 8);
    expect(harness.routeNativeElement?.textContent).toContain('PI-012');
  });

  it('redirige a los perfiles exclusivamente operativo y mecánico sin consultar Presupuestos', async () => {
    for (const permiso of ['app.regular.access', 'app.mecanico.access']) {
      permisos = [permiso];
      for (const ruta of [listado, ficha]) {
        await harness.navigateByUrl(ruta);
        expect(router.url).toBe('/home');
      }
    }
    expect(servicio.getListado).not.toHaveBeenCalled();
    expect(servicio.getVersion).not.toHaveBeenCalled();
  });

  it('redirige al inicio de sesión si se abre un enlace sin token', async () => {
    autenticado = false;
    await harness.navigateByUrl(ficha);
    const destino = router.parseUrl(router.url);

    expect(destino.root.children['primary'].segments.map(segment => segment.path)).toEqual(['login']);
    expect(destino.queryParams['returnUrl']).toBe(ficha);
    expect(servicio.getVersion).not.toHaveBeenCalled();
  });

  it('revisa el permiso al pasar del listado a la ficha dentro del panel', async () => {
    await harness.navigateByUrl(listado);
    permisos = ['app.regular.access'];

    await harness.navigateByUrl(ficha);

    expect(router.url).toBe('/home');
    expect(servicio.getVersion).not.toHaveBeenCalled();
  });
});
