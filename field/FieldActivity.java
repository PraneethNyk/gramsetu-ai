package in.gramsetu.fieldtest;

import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;

/** Single offline HTML asset. No native Javascript bridge or runtime permissions. */
public final class FieldActivity extends Activity {
    private WebView view;
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setStatusBarColor(Color.rgb(7,86,67));
        getWindow().setNavigationBarColor(Color.rgb(7,86,67));
        view = new WebView(this);
        setContentView(view);
        WebSettings settings = view.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setJavaScriptEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(true);
        view.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
                return true;
            }
        });
        try (InputStream in = getAssets().open("index.html");
             ByteArrayOutputStream data = new ByteArrayOutputStream()) {
            byte[] buf = new byte[8192];
            for (int n; (n=in.read(buf))!=-1;) data.write(buf,0,n);
            view.loadDataWithBaseURL("https://gramsetu.invalid/",data.toString("UTF-8"),"text/html","UTF-8",null);
        } catch (IOException failure) {
            view.loadData("Please reinstall GramSetu AI.", "text/plain", "UTF-8");
        }
    }
    @Override public void onBackPressed() {
        view.evaluateJavascript("typeof fieldBack==='function' && fieldBack()", new android.webkit.ValueCallback<String>() {
            public void onReceiveValue(String result) {
                if (!"true".equals(result)) finish();
            }
        });
    }
    @Override protected void onPause() {
        view.evaluateJavascript("if(typeof stopSound==='function')stopSound()",null);
        view.onPause();
        super.onPause();
    }
    @Override protected void onResume() { super.onResume(); view.onResume(); }
    @Override protected void onDestroy() { view.destroy(); super.onDestroy(); }
}
