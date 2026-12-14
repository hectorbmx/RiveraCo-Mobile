import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { firstValueFrom, of, throwError } from 'rxjs';

import { ApiService } from './api';
import { AuthService, MeResponse } from './auth';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AuthService,
        {
          provide: ApiService,
          useValue: {
            get: () => of({}),
            post: () => of({}),
          },
        },
        {
          provide: Router,
          useValue: {
            navigate: () => Promise.resolve(true),
          },
        },
      ],
    });
    service = TestBed.inject(AuthService);
  });


  describe('refresco del contexto del residente', () => {
    const cerrada = 21;
    const otra = 22;
    const tercera = 23;

    function respuesta(obras: number[], obra: number | null = null): MeResponse {
      return {
        ok: true,
        user: { id: 1, email: 'residente@example.test', name: 'Residente' },
        app: { user_app_id: 1, empleado_id: 1, is_active: true },
        contexto: obra ? {
          obra: { id: obra, nombre: 'Obra ' + obra, clave_obra: 'TEST', cliente_id: 1, cliente_nombre: '',
            ubicacion: null, estatus_nuevo: 2, fecha_inicio_programada: null, fecha_inicio_real: null },
          empleados: [], maquina: null, vehiculo: null, pilas: [],
        } : null,
        authz: { roles: ['residente'], permissions: [] },
        paneles_disponibles: [{ key: 'residente', label: 'Residente' }],
        obras_residente: obras.map(id => ({ id, nombre: 'Obra ' + id, clave_obra: 'TEST', cliente_id: 1, cliente_nombre: '' })),
        defaults: { panel: 'residente', obra_id: obras[0] ?? null },
      };
    }

    async function seleccionarObraInicial() {
      const get = spyOn(TestBed.inject(ApiService), 'get');
      get.and.returnValue(of(respuesta([cerrada], cerrada)));
      service.setSelectedObraId(cerrada);
      await firstValueFrom(service.getMe());
      get.calls.reset();
      return get;
    }

    it('limpia la obra guardada cuando ya no hay asignaciones disponibles', async () => {
      const get = await seleccionarObraInicial();
      get.and.returnValue(of(respuesta([])));

      await firstValueFrom(service.refreshResidentContext());

      expect(get.calls.allArgs()).toEqual([['me', { with_context: 0 }]]);
      expect(service.selectedObraIdValue).toBeNull();
      expect(service.contextoValue).toBeNull();
      expect(service.obrasResidenteValue).toEqual([]);
    });

    it('carga el contexto de la única obra que sigue disponible', async () => {
      const get = await seleccionarObraInicial();
      get.and.returnValues(of(respuesta([otra])), of(respuesta([otra], otra)));

      await firstValueFrom(service.refreshResidentContext());

      expect(get.calls.allArgs()).toEqual([['me', { with_context: 0 }], ['me', { obra_id: otra }]]);
      expect(service.selectedObraIdValue).toBe(otra);
      expect(service.contextoValue?.obra.id).toBe(otra);
    });

    it('deja la selección pendiente cuando hay varias obras disponibles', async () => {
      const get = await seleccionarObraInicial();
      get.and.returnValue(of(respuesta([otra, tercera])));

      await firstValueFrom(service.refreshResidentContext());

      expect(get.calls.count()).toBe(1);
      expect(service.selectedObraIdValue).toBeNull();
      expect(service.contextoValue).toBeNull();
      expect(service.obrasResidenteValue.map(obra => obra.id)).toEqual([otra, tercera]);
    });

    it('vuelve a consultar opciones si la obra se cierra durante el refresco', async () => {
      const get = await seleccionarObraInicial();
      get.and.returnValues(of(respuesta([cerrada])), throwError(() => ({ status: 403 })), of(respuesta([])));

      await firstValueFrom(service.refreshResidentContext());

      expect(get.calls.allArgs()).toEqual([['me', { with_context: 0 }], ['me', { obra_id: cerrada }], ['me', { with_context: 0 }]]);
      expect(service.selectedObraIdValue).toBeNull();
      expect(service.contextoValue).toBeNull();
    });
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
