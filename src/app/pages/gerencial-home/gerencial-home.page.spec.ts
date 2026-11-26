import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { of } from 'rxjs';
import { AuthService } from '../../services/auth';
import { GerencialDashboardService } from '../../services/gerencial-dashboard.service';
import { GerencialHomePage } from './gerencial-home.page';

describe('GerencialHomePage', () => {
  let fixture: ComponentFixture<GerencialHomePage>;
  let dashboard: jasmine.SpyObj<GerencialDashboardService>;

  beforeEach(async () => {
    dashboard = jasmine.createSpyObj<GerencialDashboardService>('GerencialDashboardService', [
      'getDashboard', 'getEmpleadosEnObra',
    ]);
    dashboard.getDashboard.and.returnValue(of({
      ok: true,
      data: { proyectos_activos: 2, empleados_presentes: 3, maquinaria_en_uso: 0, inventario_stock_pct: 0 },
    }));
    dashboard.getEmpleadosEnObra.and.returnValue(of({
      ok: true,
      data: [
        { id: 1, nombre: 'Obra Norte', empleados: [{ id: 11, nombre: 'Ana Prueba' }, { id: 12, nombre: 'Carlos Prueba' }] },
        { id: 2, nombre: 'Obra Sur', empleados: [{ id: 13, nombre: 'Beatriz Prueba' }] },
      ],
    }));
    await TestBed.configureTestingModule({
      imports: [GerencialHomePage],
      providers: [
        provideIonicAngular({ animated: false }),
        provideRouter([]),
        { provide: GerencialDashboardService, useValue: dashboard },
        { provide: AuthService, useValue: {} },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(GerencialHomePage);
    fixture.detectChanges();
  });

  it('carga y muestra los empleados por obra al tocar la tarjeta', async () => {
    const pagina: HTMLElement = fixture.nativeElement;
    const modal = pagina.querySelector<HTMLIonModalElement>('ion-modal.resumen-empleados')!;
    expect(dashboard.getEmpleadosEnObra).not.toHaveBeenCalled();
    const presentacion = new Promise<void>(resolve => {
      modal.addEventListener('ionModalDidPresent', () => resolve(), { once: true });
    });
    pagina.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]')!.click();
    fixture.detectChanges();
    await presentacion;
    fixture.detectChanges();

    expect(dashboard.getEmpleadosEnObra).toHaveBeenCalledTimes(1);
    const obras = Array.from(modal.querySelectorAll('.resumen-empleados-obra'));
    expect(obras.map(obra => obra.querySelector('h2')?.textContent)).toEqual(['Obra Norte', 'Obra Sur']);
    expect(Array.from(obras[0].querySelectorAll('li'), item => item.textContent)).toEqual(['Ana Prueba', 'Carlos Prueba']);
    expect(obras[1].querySelector('li')?.textContent).toBe('Beatriz Prueba');
    await modal.dismiss();
  });
});
