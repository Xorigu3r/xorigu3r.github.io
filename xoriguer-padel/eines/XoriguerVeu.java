package __PKG__;

import android.speech.tts.TextToSpeech;
import android.webkit.JavascriptInterface;

import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.Locale;

/** Veu del marcador a l'APK: el WebView d'Android no té speechSynthesis, així que fem servir el TextToSpeech del sistema.
 *  A la web: window.XoriguerVeu.disponible() i window.XoriguerVeu.parla(text, idioma). */
@CapacitorPlugin(name = "XoriguerVeu")
public class XoriguerVeu extends Plugin {
    private TextToSpeech tts;
    private volatile boolean llest = false;

    @Override
    public void load() {
        tts = new TextToSpeech(getContext(), estat -> llest = (estat == TextToSpeech.SUCCESS));
        getBridge().getWebView().addJavascriptInterface(new Veu(), "XoriguerVeu");
    }

    @Override
    protected void handleOnDestroy() {
        if (tts != null) { tts.stop(); tts.shutdown(); }
    }

    private class Veu {
        @JavascriptInterface
        public boolean disponible() { return tts != null; }

        @JavascriptInterface
        public boolean parla(String text, String idioma) {
            if (tts == null || !llest) return false;
            try {
                Locale l = Locale.forLanguageTag(idioma == null || idioma.isEmpty() ? "ca-ES" : idioma);
                int r = tts.isLanguageAvailable(l);
                if (r >= TextToSpeech.LANG_AVAILABLE) tts.setLanguage(l);
                tts.setSpeechRate(1.05f);
                return tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "xoriguer-padel") == TextToSpeech.SUCCESS;
            } catch (Exception e) { return false; }
        }

        @JavascriptInterface
        public void calla() { if (tts != null) tts.stop(); }
    }
}
