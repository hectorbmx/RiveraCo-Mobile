import { DestroyRef as RefreshDestroyRef, inject as refreshInject } from '@angular/core';
import type { RefresherCustomEvent } from '@ionic/core';
import { RefrescoConsultaService } from 'src/app/services/refresco-consulta.service';
import { IonRefresher, IonRefresherContent } from '@ionic/angular/standalone';
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import { Router, RouterLink } from '@angular/router';
import { IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonModal, IonPopover, IonSpinner, IonTitle, IonToolbar } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { analytics, buildOutline, chevronForward, constructOutline, cubeOutline, notificationsOutline, people, personCircle, receiptOutline } from 'ionicons/icons';
import { ProfileMenuComponent } from 'src/app/components/profile-menu/profile-menu.component';
import { EmpleadosPorObra, GerencialDashboardData } from 'src/app/models/gerencial/dashboard.dto';
import { GerencialDashboardService } from 'src/app/services/gerencial-dashboard.service';
@Component({
  selector: 'app-gerencial-home',
  templateUrl: './gerencial-home.page.html',
  styleUrls: ['./gerencial-home.page.scss'],
  standalone: true,
  imports: [IonRefresher, IonRefresherContent, IonIcon, IonContent, IonHeader, IonTitle, IonPopover, IonButton, IonButtons, IonModal, IonSpinner, IonToolbar, CommonModule, FormsModule, RouterLink, ProfileMenuComponent]
})



export class GerencialHomePage implements OnInit {
  private refrescoApp = refreshInject(RefrescoConsultaService);
  private destroyRefrescoApp = refreshInject(RefreshDestroyRef);
  private consultaEmpleados?: Subscription;
  resumenEmpleadosAbierto = false;
  empleadosPorObra: EmpleadosPorObra[] | null = null;
  errorEmpleados = false;

  abrirResumenEmpleados(): void {
    this.resumenEmpleadosAbierto = true;
    this.cargarResumenEmpleados();
  }

  cargarResumenEmpleados(): void {
    this.consultaEmpleados?.unsubscribe();
    this.empleadosPorObra = null;
    this.errorEmpleados = false;
    this.consultaEmpleados = this.dashApi.getEmpleadosEnObra()
      .pipe(takeUntilDestroyed(this.destroyRefrescoApp))
      .subscribe({
        next: respuesta => this.empleadosPorObra = respuesta.data,
        error: () => this.errorEmpleados = true,
      });
  }

  cerrarResumenEmpleados(): void {
    this.resumenEmpleadosAbierto = false;
    this.consultaEmpleados?.unsubscribe();
  }

  refrescarApp(event: RefresherCustomEvent) {
    if (this.loading) { void event.target.complete(); return; }
    this.refrescoApp.ejecutar(event, completar => { this.loadDashboard({ target: { complete: completar } }); }, this.destroyRefrescoApp);
  }

dashboard?: GerencialDashboardData;
loading =false;


  // Mock Data - Stats
  stats = {
    proyectos: {
      total: 12,
      estado: 'Activos',
      icono: 'people-outline'
    },
    empleados: {
      total: 85,
      estado: 'Presentes',
      icono: 'people'
    },
    maquinaria: {
      total: 24,
      estado: 'En Uso',
      icono: 'construct'
    },
    inventario: {
      porcentaje: 92,
      estado: 'Stock',
      icono: 'archive'
    }
  };

  // Mock Data - Quick Actions
  quickActions = [
    {
      id: 1,
      titulo: 'Ver Reporte Mensual',
      icono: 'stats-chart',
      ruta: '/reportes',
      badge: null
    },
    {
      id: 2,
      titulo: 'Alertas de Obra',
      icono: 'notifications',
      ruta: '/alertas',
      badge: 3
    }
  ];

  // Mock Data - User Info
  usuario = {
    nombre: 'Administrador',
    empresa: 'Rivera Construcciones',
    rol: 'Executive'
  };

   constructor(
    private dashApi: GerencialDashboardService,
    private router: Router
   ) {
    addIcons({
      chevronForward,
      notificationsOutline,people,cubeOutline,analytics,personCircle,constructOutline,buildOutline,receiptOutline
    });
  }


ngOnInit() {
  console.log('Dashboard cargado con datos mock');
  this.loadDashboard();
}
ionViewWillEnter() {
  this.loadDashboard();
}

loadDashboard(event?: any) {
  this.loading = true;

  this.dashApi.getDashboard().subscribe({
    next: (res) => {
      console.log('Dashboard API response:', res);
      this.dashboard = res.data;
      console.log('Dashboard data:', this.dashboard);

      this.loading = false;
      event?.target?.complete?.();
    },
    error: (err) => {
      console.error('Dashboard API error:', err);
      this.loading = false;
      event?.target?.complete?.();
    }
  });
}

  /**
   * Navega a la página de reportes mensuales
   */
 verReporte() {
  console.log('Navegando a reporte de checadas...');
 this.router.navigate(['/tabs-gerencial/reportes/checadas']);
}

  /**
   * Navega a la página de alertas de obra
   */
  verAlertas() {
    console.log('Navegando a alertas de obra...');
    // Aquí implementarás la navegación real
    // this.router.navigate(['/alertas']);
  }

  /**
   * Maneja el click en una tarjeta de estadística
   * @param tipo - Tipo de estadística (proyectos, empleados, maquinaria, inventario)
   */
  verDetalleEstadistica(tipo: string) {
    console.log(`Mostrando detalle de: ${tipo}`);

    if (tipo === 'obras' || tipo === 'proyectos') {
      this.router.navigate(['/tabs-gerencial/obras'], {
        queryParams: { solo_activas: 1 }
      });
      return;
    }

    if (tipo === 'maquinaria') {
      this.router.navigate(['/tabs-gerencial/maquinas'], {
        queryParams: { en_uso: 1 }
      });
    }
  }

  /**
   * Navega a diferentes tabs del footer
   * @param tab - Nombre del tab (inicio, obra, comisiones, salir)
   */
  navegarTab(tab: string) {
    console.log(`Navegando a tab: ${tab}`);
    
    if (tab === 'salir') {
      this.cerrarSesion();
    } else {
      // Implementar navegación a otros tabs
      // this.router.navigate([`/${tab}`]);
    }
  }

  /**
   * Cierra la sesión del usuario
   */
  cerrarSesion() {
    console.log('Cerrando sesión...');
    // Aquí implementarás la lógica de logout
    // this.authService.logout();
  }
isProfileOpen = false;
profileEvent: any;
user: any = {
  name: 'Héctor Barreto' // luego lo conectamos a tu AuthService
};

openProfile(ev: any) {
  this.profileEvent = ev;
  this.isProfileOpen = true;
}

logout() {
  console.log('Cerrar sesión');

  // aquí luego llamamos tu AuthService
  // this.auth.logout();

  this.isProfileOpen = false;
}
}