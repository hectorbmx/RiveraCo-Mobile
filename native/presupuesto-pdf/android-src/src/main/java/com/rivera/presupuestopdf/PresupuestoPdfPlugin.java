package com.rivera.presupuestopdf;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

@CapacitorPlugin(name = "PresupuestoPdf")
public class PresupuestoPdfPlugin extends Plugin {
    private static final long VIGENCIA_CACHE_MS = 24L * 60 * 60 * 1000;

    @PluginMethod
    public void abrir(PluginCall call) {
        String nombre = call.getString("nombre");
        String base64 = call.getString("base64");
        if (nombre == null || !nombre.matches("Presupuesto_[a-zA-Z0-9_-]{1,96}") || base64 == null) {
            call.reject("Datos del PDF incompletos.");
            return;
        }

        File archivo = null;
        try {
            byte[] datos = Base64.decode(base64, Base64.DEFAULT);
            if (datos.length < 5 || datos[0] != '%' || datos[1] != 'P' || datos[2] != 'D'
                || datos[3] != 'F' || datos[4] != '-') {
                call.reject("El archivo recibido no es un PDF.");
                return;
            }

            File cache = new File(getContext().getCacheDir(), "presupuestos-pdf");
            if (!cache.isDirectory() && !cache.mkdirs()) {
                throw new IOException("No se pudo crear la caché de presupuestos.");
            }
            limpiarCache(cache);
            archivo = File.createTempFile(nombre + "_", ".pdf", cache);
            try (FileOutputStream salida = new FileOutputStream(archivo)) {
                salida.write(datos);
            }

            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", archivo);
            Intent intent = new Intent(Intent.ACTION_VIEW)
                .setDataAndType(uri, "application/pdf")
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(intent);
            call.resolve();
        } catch (ActivityNotFoundException error) {
            if (archivo != null) archivo.delete();
            call.reject("No hay una aplicación para abrir archivos PDF.", "SIN_VISOR");
        } catch (IOException | IllegalArgumentException error) {
            if (archivo != null) archivo.delete();
            call.reject("No se pudo abrir el PDF.", error);
        }
    }

    private void limpiarCache(File cache) {
        File[] archivos = cache.listFiles();
        if (archivos == null) return;

        long limite = System.currentTimeMillis() - VIGENCIA_CACHE_MS;
        for (File archivo : archivos) {
            if (archivo.isFile() && archivo.lastModified() < limite) {
                archivo.delete();
            }
        }
    }
}
