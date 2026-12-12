package __PKG__;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobParameters;
import android.app.job.JobService;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.Locale;

/**
 * Va a buscar els avisos a la bústia de cada servidor de club on s'ha subscrit l'app (AvisosClub) i els mostra.
 * Els avisos porten el títol de la sortida, el dia i l'hora (mai noms, telèfons ni dades de salut); el servidor els esborra quan es lliuren.
 */
public class AvisosJob extends JobService {
    private static final String CANAL = "avisos";

    @Override
    public boolean onStartJob(JobParameters p) {
        Context c = getApplicationContext();
        new Thread(() -> { comprova(c); jobFinished(p, false); }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters p) { return true; }

    static synchronized void comprova(Context c) {
        JSONArray l = AvisosClub.llista(c), queden = new JSONArray();
        boolean canvi = false;
        for (int i = 0; i < l.length(); i++) {
            JSONObject b = l.optJSONObject(i);
            if (b == null) continue;
            String url = b.optString("url"), endpoint = b.optString("endpoint"), pont = b.optString("pont", "");
            int estat = 0;
            String cos = null;
            try {
                String ruta = "/push/bustia?t=" + URLEncoder.encode(endpoint.replaceFirst("^bustia:", ""), "UTF-8");
                try {
                    HttpURLConnection h = obre(url, ruta, pont.isEmpty() ? 15000 : 10000);
                    estat = h.getResponseCode();
                    if (estat == 200) cos = llegeix(h.getInputStream());
                    h.disconnect();
                } catch (Exception e) {
                    // el servidor del club no respon (p. ex. bloquejos de Cloudflare els caps de setmana de futbol): pel pont del club, si en té
                    // (Google Apps Script: la petició va dins d'un POST i la resposta és {pont, s, b})
                    if (!pont.startsWith("https://")) throw e;
                    JSONObject j = alPont(pont, ruta);
                    if (j != null && "xoriguer-club".equals(j.optString("pont")) && j.has("s") && !j.has("error")) {
                        estat = j.optInt("s");
                        if (estat == 200) cos = j.optString("b", "");
                    }
                }
                if (cos != null) {
                    JSONArray av = new JSONObject(cos).optJSONArray("avisos");
                    for (int k = 0; av != null && k < av.length(); k++) mostra(c, av.getJSONObject(k));
                }
            } catch (Exception e) { /* sense connexió: la propera vegada */ }
            // 404: el servidor ja no té la subscripció (s'ha tret l'accés): no s'hi torna
            if (estat == 404) canvi = true; else queden.put(b);
        }
        if (canvi) AvisosClub.desa(c, queden);
    }

    /** POST al pont (Apps Script respon amb una redirecció 302 cap al resultat, que es va a buscar amb GET). */
    private static JSONObject alPont(String pont, String ruta) throws Exception {
        byte[] cos = new JSONObject().put("v", 1).put("m", "GET").put("r", ruta).put("h", new JSONObject()).toString().getBytes("UTF-8");
        HttpURLConnection h = (HttpURLConnection) new URL(pont).openConnection();
        h.setConnectTimeout(15000);
        h.setReadTimeout(30000);
        h.setInstanceFollowRedirects(false);
        h.setRequestMethod("POST");
        h.setDoOutput(true);
        h.setRequestProperty("Content-Type", "text/plain;charset=utf-8");
        h.getOutputStream().write(cos);
        int e = h.getResponseCode();
        for (int salts = 0; e >= 300 && e < 400 && salts < 5; salts++) {
            String on = h.getHeaderField("Location");
            h.disconnect();
            if (on == null) return null;
            h = (HttpURLConnection) new URL(new URL(pont), on).openConnection();
            h.setConnectTimeout(15000);
            h.setReadTimeout(30000);
            h.setInstanceFollowRedirects(false);
            e = h.getResponseCode();
        }
        JSONObject j = e == 200 ? new JSONObject(llegeix(h.getInputStream())) : null;
        h.disconnect();
        return j;
    }

    private static HttpURLConnection obre(String base, String ruta, int espera) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(base.replaceAll("/+$", "") + ruta).openConnection();
        h.setConnectTimeout(espera);
        h.setReadTimeout(15000);
        return h;
    }

    private static String llegeix(InputStream in) throws Exception {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
        in.close();
        return o.toString("UTF-8");
    }

    private static String llengua(Context c) {
        String l = c.getSharedPreferences("avis_apk", Context.MODE_PRIVATE).getString("idioma", null);
        if (l == null) l = Locale.getDefault().getLanguage();
        return l.startsWith("ca") || l.startsWith("es") || l.startsWith("fr") ? l.substring(0, 2) : "en";
    }

    private static void mostra(Context c, JSONObject m) {
        String l = llengua(c);
        boolean resposta = "resposta".equals(m.optString("t"));
        String titol = resposta ? (l.equals("ca") ? "Sortida" : l.equals("es") ? "Salida" : l.equals("fr") ? "Sortie" : "Ride")
                : m.optString("titol", "Club");
        String text = resposta ? (l.equals("ca") ? "Un soci ha respost a una sortida." : l.equals("es") ? "Un socio ha respondido a una salida."
                : l.equals("fr") ? "Un membre a répondu à une sortie." : "A member has replied to a ride.") : m.optString("text", "");
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CANAL) == null) {
            nm.createNotificationChannel(new NotificationChannel(CANAL, "Avisos", NotificationManager.IMPORTANCE_HIGH));
        }
        Intent obrir = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
        PendingIntent pi = PendingIntent.getActivity(c, 0, obrir, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, CANAL)
                .setSmallIcon(c.getApplicationInfo().icon)
                .setContentTitle(titol)
                .setContentText(text)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(text))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setAutoCancel(true)
                .setContentIntent(pi);
        String tag = "xc-" + m.optString("p", m.optString("t", "avis"));
        try { NotificationManagerCompat.from(c).notify(tag, 1, b.build()); } catch (SecurityException e) { /* sense permís */ }
    }
}
