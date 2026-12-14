import { Injectable, inject } from '@angular/core';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { firstValueFrom } from 'rxjs';
import { ApiService } from './api';

export interface EmpleadoDocumentoDto {
  id: number;
  nombre: string;
  fecha_documento: string | null;
  fecha_vencimiento: string | null;
  archivo: boolean;
}

interface ArchivoDocumento {
  nombre: string;
  mime: string;
  base64: string;
}

const documentosAndroid = registerPlugin<{
  abrirDocumento(archivo: ArchivoDocumento): Promise<void>;
  guardarDocumento(archivo: ArchivoDocumento): Promise<void>;
}>('PresupuestoPdf');

const extensiones: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

@Injectable({ providedIn: 'root' })
export class EmpleadoDocumentosService {
  private readonly api = inject(ApiService);

  async consultar(empleado: string, documento: EmpleadoDocumentoDto, descargar: boolean): Promise<void> {
    const android = Capacitor.getPlatform() === 'android';
    const ventana = !android && !descargar ? window.open('', '_blank') : null;
    if (ventana) ventana.opener = null;

    try {
      const archivo = await firstValueFrom(this.api.getBlob(
        'gerencial/empleados/' + empleado + '/documentos/' + documento.id
      ));
      const extension = extensiones[archivo.type];
      if (!extension || archivo.size === 0) throw new Error('Archivo no compatible.');

      const base = documento.nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 70) || 'Documento';
      const nombre = base + '_' + documento.id + '.' + extension;

      if (android) {
        const opciones = { nombre, mime: archivo.type, base64: await this.codificar(archivo) };
        await (descargar ? documentosAndroid.guardarDocumento(opciones) : documentosAndroid.abrirDocumento(opciones));
      } else if (ventana && !ventana.closed) {
        ventana.location.replace(this.crearUrl(archivo));
      } else if (descargar) {
        this.descargarEnNavegador(archivo, nombre);
      } else {
        throw new Error('Permite las ventanas emergentes para abrir el documento.');
      }
    } catch (error) {
      ventana?.close();
      throw error;
    }
  }

  private crearUrl(archivo: Blob): string {
    const url = URL.createObjectURL(archivo);
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return url;
  }

  private descargarEnNavegador(archivo: Blob, nombre: string): void {
    const enlace = document.createElement('a');
    enlace.href = this.crearUrl(archivo);
    enlace.download = nombre;
    document.body.append(enlace);
    try {
      enlace.click();
    } finally {
      enlace.remove();
    }
  }

  private codificar(archivo: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const lector = new FileReader();
      lector.onload = () => {
        const datos = String(lector.result);
        resolve(datos.slice(datos.indexOf(',') + 1));
      };
      lector.onerror = () => reject(lector.error);
      lector.readAsDataURL(archivo);
    });
  }
}
