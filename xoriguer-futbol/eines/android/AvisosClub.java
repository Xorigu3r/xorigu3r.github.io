package __PKG__;

import android.Manifest;
import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Xoriguer Futbol · avisos del club a l'app d'Android (l'Android WebView no té Web Push).
 * La pàgina s'hi subscriu amb un testimoni secret (bustia:...) al servidor del club, que hi deixa els avisos;
 * AvisosJob hi va a buscar cada 15 minuts (encara que l'app estigui tancada) i els mostra.
 * JS: Capacitor.Plugins.AvisosClub.permis(), .activa({url, endpoint, pont}), .posaPont({url, pont}), .treu({endpoint}), .ara()
 * pont: el pont del club contra els bloquejos de LaLiga (https://script.google.com/macros/s/…/exec, Google Apps Script al compte del club); buit si no en té.
 */
@CapacitorPlugin(name = "AvisosClub", permissions = {
        @Permission(strings = { Manifest.permission.POST_NOTIFICATIONS }, alias = "avisos")
})
public class AvisosClub extends Plugin {
    static final String PREFS = "avisos_club";
    static final int JOB = 4517;

    @PluginMethod
    public void permis(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("avisos") != PermissionState.GRANTED) {
            requestPermissionForAlias("avisos", call, "permisFet");
            return;
        }
        permisFet(call);
    }

    @PermissionCallback
    private void permisFet(PluginCall call) {
        JSObject r = new JSObject();
        r.put("permis", Build.VERSION.SDK_INT < 33 || getPermissionState("avisos") == PermissionState.GRANTED ? "granted" : "denied");
        call.resolve(r);
    }

    @PluginMethod
    public void activa(PluginCall call) {
        String url = call.getString("url", ""), endpoint = call.getString("endpoint", ""), pont = net(call.getString("pont", ""));
        if (!(url.startsWith("https://") || url.matches("^http://(localhost|127\\.0\\.0\\.1|10\\.0\\.2\\.2)(:\\d+)?(/.*)?$")) || !endpoint.startsWith("bustia:")) { call.reject("dades"); return; }
        try {
            JSONArray l = llista(getContext()), nova = new JSONArray();
            for (int i = 0; i < l.length(); i++) if (!endpoint.equals(l.getJSONObject(i).optString("endpoint"))) nova.put(l.getJSONObject(i));
            nova.put(new JSONObject().put("url", url).put("endpoint", endpoint).put("pont", pont));
            desa(getContext(), nova);
        } catch (Exception e) { call.reject("prefs"); return; }
        programa(getContext());
        call.resolve();
    }

    /** El club ha posat (o tret) el pont: es desa a totes les bústies d'aquest servidor. */
    @PluginMethod
    public void posaPont(PluginCall call) {
        String url = call.getString("url", ""), pont = net(call.getString("pont", ""));
        try {
            JSONArray l = llista(getContext());
            for (int i = 0; i < l.length(); i++) if (url.equals(l.getJSONObject(i).optString("url"))) l.getJSONObject(i).put("pont", pont);
            desa(getContext(), l);
        } catch (Exception e) { call.reject("prefs"); return; }
        call.resolve();
    }

    private static String net(String p) { return p != null && p.startsWith("https://") ? p : ""; }

    @PluginMethod
    public void treu(PluginCall call) {
        String endpoint = call.getString("endpoint", "");
        try {
            JSONArray l = llista(getContext()), nova = new JSONArray();
            for (int i = 0; i < l.length(); i++) if (!endpoint.equals(l.getJSONObject(i).optString("endpoint"))) nova.put(l.getJSONObject(i));
            desa(getContext(), nova);
        } catch (Exception e) { /* res */ }
        call.resolve();
    }

    /** Mira la bústia ara mateix (en obrir l'app). */
    @PluginMethod
    public void ara(PluginCall call) {
        Context c = getContext().getApplicationContext();
        new Thread(() -> AvisosJob.comprova(c)).start();
        call.resolve();
    }

    /** 2.18: les claus d'avisos ({"av:<equip>": clau en base64}) per desxifrar el text dels avisos. */
    @PluginMethod
    public void claus(PluginCall call) {
        String j = call.getString("claus", "{}");
        try { new JSONObject(j); } catch (Exception e) { call.reject("dades"); return; }
        getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("claus_avisos", j).apply();
        call.resolve();
    }

    static JSONObject claus(Context c) {
        try { return new JSONObject(c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("claus_avisos", "{}")); }
        catch (Exception e) { return new JSONObject(); }
    }

    static JSONArray llista(Context c) {
        try { return new JSONArray(c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("busties", "[]")); }
        catch (Exception e) { return new JSONArray(); }
    }

    static void desa(Context c, JSONArray l) {
        SharedPreferences.Editor e = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit();
        e.putString("busties", l.toString()).apply();
    }

    /** Cada 15 minuts amb connexió (el mínim d'Android); sobreviu a reiniciar el mòbil. */
    static void programa(Context c) {
        JobScheduler js = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        if (js == null) return;
        for (JobInfo j : js.getAllPendingJobs()) if (j.getId() == JOB) return;
        JobInfo ji = new JobInfo.Builder(JOB, new ComponentName(c, AvisosJob.class))
                .setPeriodic(15L * 60 * 1000)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPersisted(true)
                .build();
        js.schedule(ji);
    }
}
