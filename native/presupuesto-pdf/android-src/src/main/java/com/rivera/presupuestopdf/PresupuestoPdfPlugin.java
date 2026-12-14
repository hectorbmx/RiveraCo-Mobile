package com.rivera.presupuestopdf;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;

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

    @PluginMethod
    public void abrirDocumento(PluginCall call) {
        if (!validarDocumento(call)) return;

        File archivo = null;
        try {
            File cache = new File(getContext().getCacheDir(), "documentos-empleado");
            if (!cache.isDirectory() && !cache.mkdirs()) {
                throw new IOException("No se pudo preparar el documento.");
            }
            limpiarCache(cache);
            String nombre = call.getString("nombre");
            int punto = nombre.lastIndexOf('.');
            archivo = File.createTempFile(nombre.substring(0, punto) + "_", nombre.substring(punto), cache);
            try (FileOutputStream salida = new FileOutputStream(archivo)) {
                salida.write(Base64.decode(call.getString("base64"), Base64.DEFAULT));
            }

            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", archivo);
            Intent intent = new Intent(Intent.ACTION_VIEW)
                .setDataAndType(uri, call.getString("mime"))
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(intent);
            call.resolve();
        } catch (ActivityNotFoundException error) {
            if (archivo != null) archivo.delete();
            call.reject("No hay una aplicación para ver este documento.", "SIN_VISOR");
        } catch (IOException | IllegalArgumentException error) {
            if (archivo != null) archivo.delete();
            call.reject("No se pudo abrir el documento.", error);
        }
    }

    @PluginMethod
    public void guardarDocumento(PluginCall call) {
        if (!validarDocumento(call)) return;

        Intent elegirDestino = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(call.getString("mime"))
            .putExtra(Intent.EXTRA_TITLE, call.getString("nombre"));
        try {
            startActivityForResult(call, elegirDestino, "guardarDocumentoEnDestino");
        } catch (ActivityNotFoundException error) {
            call.reject("No hay un selector de archivos disponible.", error);
        }
    }

    @ActivityCallback
    private void guardarDocumentoEnDestino(PluginCall call, ActivityResult resultado) {
        if (call == null) return;
        Intent intent = resultado.getData();
        Uri destino = intent == null ? null : intent.getData();
        if (resultado.getResultCode() != Activity.RESULT_OK || destino == null) {
            call.resolve();
            return;
        }

        try (OutputStream salida = getContext().getContentResolver().openOutputStream(destino, "wt")) {
            if (salida == null) throw new IOException("No se pudo acceder al destino.");
            salida.write(Base64.decode(call.getString("base64"), Base64.DEFAULT));
        } catch (IOException | IllegalArgumentException | SecurityException error) {
            call.reject("No se pudo guardar el documento.", error);
            return;
        }
        call.resolve();
    }

    private boolean validarDocumento(PluginCall call) {
        String nombre = call.getString("nombre");
        String mime = call.getString("mime");
        if (nombre == null || !nombre.matches("[a-zA-Z0-9_-]{1,95}\\.(pdf|jpg|png|webp)")
            || mime == null || !mime.matches("application/pdf|image/(jpeg|png|webp)")
            || call.getString("base64") == null) {
            call.reject("Datos del documento incompletos.");
            return false;
        }
        return true;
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
