import { Routes } from '@angular/router';
import { authGuard } from '../guards/auth-guard';
import { gerencialGuard } from '../guards/gerencial-guard';

export const routes: Routes = [
  {
    path: '',
    canActivate: [authGuard,gerencialGuard],
    loadComponent: () =>
      import('./tabs-gerencial.page').then(m => m.TabsGerencialPage),
    children: [
      {
        path: 'home',
        loadComponent: () =>
          import('../pages/gerencial-home/gerencial-home.page').then(m => m.GerencialHomePage),
      },
      {
        path: 'presupuestos',
        canActivate: [authGuard, gerencialGuard],
        loadComponent: () =>
          import('../pages/gerencial-presupuestos/gerencial-presupuestos.page').then(m => m.GerencialPresupuestosPage),
      },
      {
        path: 'presupuestos/:id',
        canActivate: [authGuard, gerencialGuard],
        loadComponent: () =>
          import('../pages/gerencial-presupuestos/presupuesto-detalle/presupuesto-detalle.page')
            .then(m => m.PresupuestoDetallePage),
      },
       {
        path: 'obras',
        loadComponent: () =>
          import('../pages/gerencial-obras/gerencial-obras.page').then(m => m.GerencialObrasPage),
      },
      {
        path: 'obras-detalles/:id',
        loadComponent: () =>
          import('../pages/gerencial-obras/obras-detalles/obras-detalles.page')
            .then(m => m.ObrasDetallesPage),
      },
      {
        path: 'obras-detalles/:id/pilas-detalles',
        loadComponent: () =>
          import('../pages/gerencial-obras/obras-detalles/pilas-detalles/pilas-detalles.page')
            .then(m => m.PilasDetallesPage),
      },
     
      {
        path: 'maquina-detalle/:maquinaId',
        loadComponent: () =>
          import('../pages/gerencial-obras/obras-detalles/maquinas-detalles/maquinas-detalles.page')
            .then(m => m.MaquinasDetallesPage),
      },


      {
        path: 'maquinas',
        loadComponent: () =>
          import('../pages/gerencial-maquinas/gerencial-maquinas.page').then(m => m.GerencialMaquinasPage),
      },
      {
        path: 'vehiculos',
        loadComponent: () =>
          import('../pages/gerencial-vehiculos/gerencial-vehiculos.page').then(m => m.GerencialVehiculosPage),
      },
      {
        path: 'vehiculos/:id',
        loadComponent: () => import('../pages/gerencial-vehiculos/vehiculo-detalles/vehiculo-detalles.page')
          .then(m => m.VehiculoDetallesPage),
      },
       {
          path: 'maquina-detalles/:id',
          loadComponent: () => import('../pages/gerencial-maquinas/maquina-detalles/maquina-detalles.page').then( m => m.MaquinaDetallesPage)
        },
      {
        path: 'empleados',
        loadComponent: () =>
          import('../pages/gerencial-empleados/gerencial-empleados.page').then(m => m.GerencialEmpleadosPage),
      },
        {
        path: 'empleado-detalles/:id',
        loadComponent: () => import('../pages/gerencial-empleados/empleado-detalles/empleado-detalles.page').then( m => m.EmpleadoDetallesPage)
      },

      {
      path: 'inventario',
      children: [
        {
          path: '',
          loadComponent: () =>
            import('../pages/gerencial-inventario/gerencial-inventario.page')
              .then(m => m.GerencialInventarioPage),
        },
        {
          path: 'producto/:id',
          loadComponent: () =>
            import('../pages/gerencial-inventario/producto/producto.page')
              .then(m => m.ProductoPage),
        },
      ]
    },
  {
  path: 'reportes/checadas',
  loadComponent: () =>
    import('../pages/gerencial-reportes/checadas/checadas/checadas.page')
      .then(m => m.ChecadasPage)
},
{
  path: 'gerencial-reportes/checadas/:id', // Ruta con parámetro
  loadComponent: () =>
    import('../pages/gerencial-reportes/checadas/detalle-empleado/detalle-empleado.page')
      .then(m => m.DetalleEmpleadoPage)
},
      {
        path: '',
        redirectTo: 'home',
        pathMatch: 'full',
      },
    ],
  },
];


