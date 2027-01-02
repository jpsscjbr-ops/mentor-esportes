package br.com.mentoresportes.app;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/** Baixa o APK novo (com progresso) e abre o instalador do Android. */
@CapacitorPlugin(name = "ApkUpdater")
public class ApkUpdaterPlugin extends Plugin {

    private boolean baixando = false;

    private boolean podeInstalar() {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.O
            || getContext().getPackageManager().canRequestPackageInstalls();
    }

    private void abrirPermissao() {
        Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
            Uri.parse("package:" + getContext().getPackageName()));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(i);
    }

    @PluginMethod
    public void versaoInstalada(PluginCall call) {
        JSObject r = new JSObject();
        try {
            r.put("versionName", getContext().getPackageManager()
                .getPackageInfo(getContext().getPackageName(), 0).versionName);
        } catch (Exception e) {
            r.put("versionName", "");
        }
        call.resolve(r);
    }

    @PluginMethod
    public void baixarEInstalar(final PluginCall call) {
        final String url = call.getString("url");
        if (url == null || url.isEmpty()) { call.reject("url ausente"); return; }
        if (!podeInstalar()) {
            abrirPermissao();
            call.reject("PERMISSAO");
            return;
        }
        if (baixando) { call.reject("JA_BAIXANDO"); return; }
        baixando = true;
        new Thread(() -> {
            try {
                File pasta = new File(getContext().getCacheDir(), "apk");
                pasta.mkdirs();
                File arquivo = new File(pasta, "mentor.apk");
                if (arquivo.exists()) arquivo.delete();

                HttpURLConnection c = null;
                String atual = url;
                for (int salto = 0; salto < 8; salto++) {
                    c = (HttpURLConnection) new URL(atual).openConnection();
                    c.setInstanceFollowRedirects(false);
                    c.setConnectTimeout(20000);
                    c.setReadTimeout(30000);
                    c.setRequestProperty("User-Agent", "MentorEsportes");
                    int cod = c.getResponseCode();
                    if (cod >= 300 && cod < 400) {
                        atual = new URL(new URL(atual), c.getHeaderField("Location")).toString();
                        c.disconnect();
                        continue;
                    }
                    if (cod != 200) throw new Exception("HTTP " + cod);
                    break;
                }
                final long total = c.getContentLengthLong();
                long lido = 0;
                int ultimo = -1;
                try (InputStream in = c.getInputStream(); FileOutputStream out = new FileOutputStream(arquivo)) {
                    byte[] buf = new byte[32 * 1024];
                    int n;
                    while ((n = in.read(buf)) > 0) {
                        out.write(buf, 0, n);
                        lido += n;
                        int pct = total > 0 ? (int) (lido * 100 / total) : -1;
                        if (pct != ultimo) {
                            ultimo = pct;
                            JSObject ev = new JSObject();
                            ev.put("percent", pct);
                            ev.put("baixado", lido);
                            ev.put("total", total);
                            notifyListeners("progresso", ev);
                        }
                    }
                }
                c.disconnect();

                Context ctx = getContext();
                Uri uri = FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".fileprovider", arquivo);
                Intent i = new Intent(Intent.ACTION_VIEW);
                i.setDataAndType(uri, "application/vnd.android.package-archive");
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(i);
                baixando = false;
                call.resolve();
            } catch (Exception e) {
                baixando = false;
                call.reject(e.getMessage() == null ? e.toString() : e.getMessage());
            }
        }).start();
    }
}
