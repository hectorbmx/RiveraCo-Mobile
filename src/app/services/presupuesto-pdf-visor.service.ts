import { Injectable, inject } from '@angular/core';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { firstValueFrom } from 'rxjs';
import { PresupuestoDetalle } from '../models/gerencial/presupuestos.dto';
import { GerencialPresupuestosService } from './gerencial-presupuestos.service';

const visorAndroid = registerPlugin<{
  abrir(opciones: { nombre: string; base64: string }): Promise<void>;
}>('PresupuestoPdf');

@Injectable({ providedIn: 'root' })
export class PresupuestoPdfVisorService {
  private readonly presupuestos = inject(GerencialPresupuestosService);

  async abrir(presupuesto: PresupuestoDetalle): Promise<void> {
    const android = Capacitor.getPlatform() === 'android';
    const ventana = android ? null : window.open('', '_blank');
    if (ventana) ventana.opener = null;

    try {
      const pdf = await firstValueFrom(this.presupuestos.getPdf(presupuesto));
      if (await pdf.slice(0, 5).text() !== '%PDF-') throw new Error('El archivo recibido no es un PDF.');

      const folio = presupuesto.folio.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 64);
      const nombre = `Presupuesto_${folio}${presupuesto.version ? '_v' + presupuesto.version.id : ''}`;

      if (android) {
        await visorAndroid.abrir({ nombre, base64: await this.codificar(pdf) });
      } else if (!ventana?.closed) {
        this.abrirEnNavegador(pdf, nombre, ventana);
      }
    } catch (error) {
      ventana?.close();
      throw error;
    }
  }

  private abrirEnNavegador(pdf: Blob, nombre: string, ventana: Window | null): void {
    const url = URL.createObjectURL(pdf.type === 'application/pdf' ? pdf : new Blob([pdf], { type: 'application/pdf' }));
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);

    if (ventana) {
      ventana.location.replace(url);
      return;
    }

    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `${nombre}.pdf`;
    document.body.append(enlace);
    try {
      enlace.click();
    } finally {
      enlace.remove();
    }
  }

  private codificar(pdf: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const lector = new FileReader();
      lector.onload = () => {
        const dataUrl = String(lector.result);
        resolve(dataUrl.slice(dataUrl.indexOf(',') + 1));
      };
      lector.onerror = () => reject(lector.error);
      lector.readAsDataURL(pdf);
    });
  }
}
