package in.gramsetu.ROLE;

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

/** Single offline HTML asset. Speech calls are restricted to the bundled page. */
public final class FieldActivity extends Activity {
    private WebView view;
    private android.webkit.GeolocationPermissions.Callback gps;
    private String gpsOrigin;
    private android.webkit.PermissionRequest mic;
    private void finishPermission() {
        if(mic==null)return;
        if(checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)==0)
            mic.grant(new String[]{android.webkit.PermissionRequest.RESOURCE_AUDIO_CAPTURE});
        else mic.deny();
        mic=null;
    }
    @Override public void onRequestPermissionsResult(int code,String[] names,int[] values) {
        super.onRequestPermissionsResult(code,names,values);
        if(code==45)finishPermission();
        if(code==44 && gps!=null){
            gps.invoke(gpsOrigin,checkSelfPermission(android.Manifest.permission.ACCESS_COARSE_LOCATION)==0,false);
            gps=null;
        }
    }
    private android.speech.tts.TextToSpeech voice;
    private boolean ttsReady;
    private void notifyPage(String method, String value) {
        view.evaluateJavascript("window."+method+"("+org.json.JSONObject.quote(value)+")", null);
    }
    public final class Speech {
        @android.webkit.JavascriptInterface public void copyCode(final String value) {
            if(value==null||!value.matches("[A-Z0-9]{8,64}"))return;
            runOnUiThread(new Runnable(){public void run(){
                android.content.ClipboardManager cm=(android.content.ClipboardManager)getSystemService(CLIPBOARD_SERVICE);
                cm.setPrimaryClip(android.content.ClipData.newPlainText("GramSetu pilot code",value));}});
        }
        private String locale(String lang) {
            return "te".equals(lang)?"te-IN":"hi".equals(lang)?"hi-IN":"en-IN";
        }
        @android.webkit.JavascriptInterface public void listen(final String lang) {
            runOnUiThread(new Runnable() { public void run() {
                android.content.Intent i = new android.content.Intent(android.speech.RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                i.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_MODEL,android.speech.RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                i.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE,locale(lang));
                i.putExtra(android.speech.RecognizerIntent.EXTRA_PREFER_OFFLINE,true);
                try { startActivityForResult(i, 43); }
                catch (RuntimeException e) { notifyPage("heard",""); }
            }});
        }
        @android.webkit.JavascriptInterface public void speak(final String lang, final String text) {
            runOnUiThread(new Runnable() { public void run() {
                try {
                    if(ttsReady && text!=null && text.length()<450 &&
                       voice.setLanguage(java.util.Locale.forLanguageTag(locale(lang)))>=0 &&
                       voice.speak(text,android.speech.tts.TextToSpeech.QUEUE_FLUSH,null,"offer")==0) return;
                } catch(RuntimeException ignored){}
                notifyPage("voiceFailed","");
            }});
        }
        @android.webkit.JavascriptInterface public void stop() {
            runOnUiThread(new Runnable() { public void run(){ if(voice!=null)voice.stop(); }});
        }
    }
    @Override protected void onActivityResult(int request,int result,android.content.Intent data) {
        super.onActivityResult(request,result,data);
        if(request==43) {
            java.util.ArrayList<String> results = result==RESULT_OK && data!=null ?
                data.getStringArrayListExtra(android.speech.RecognizerIntent.EXTRA_RESULTS):null;
            notifyPage("heard",results==null||results.isEmpty()?"":results.get(0));
        }
    }

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setStatusBarColor(Color.rgb(7,86,67));
        getWindow().setNavigationBarColor(Color.rgb(7,86,67));
        view = new WebView(this);
        setContentView(view);
        WebSettings settings = view.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(false);
        settings.setGeolocationEnabled(true);
        settings.setUserAgentString(settings.getUserAgentString()+" GramSetu/4.0 (+https://github.com/PraneethNyk/gramsetu-ai)");
        view.setWebChromeClient(new android.webkit.WebChromeClient(){
            @Override public void onPermissionRequest(android.webkit.PermissionRequest request) {
                String origin=request.getOrigin().toString();
                if(mic!=null||!("APP_ORIGIN".equals(origin)||"APP_ORIGIN/".equals(origin))||
                    request.getResources().length!=1||
                    !android.webkit.PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(request.getResources()[0])){
                    request.deny();
                    return;
                }
                mic=request;
                if(checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)==0)finishPermission();
                else requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO},45);
            }
            @Override public void onPermissionRequestCanceled(android.webkit.PermissionRequest request){
                if(mic==request)mic=null;
            }
            @Override public void onGeolocationPermissionsShowPrompt(String origin,android.webkit.GeolocationPermissions.Callback cb) {
                if(!"APP_ORIGIN".equals(origin)&&!"APP_ORIGIN/".equals(origin)){
                    cb.invoke(origin,false,false);return;
                }
                if(checkSelfPermission(android.Manifest.permission.ACCESS_COARSE_LOCATION)==0){cb.invoke(origin,true,false);return;}
                gps=cb;gpsOrigin=origin;
                requestPermissions(new String[]{android.Manifest.permission.ACCESS_COARSE_LOCATION,android.Manifest.permission.ACCESS_FINE_LOCATION},44);
            }
        });
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        view.addJavascriptInterface(new Speech(),"PhoneVoice");
        voice = new android.speech.tts.TextToSpeech(this, new android.speech.tts.TextToSpeech.OnInitListener(){
            public void onInit(int status){ ttsReady=status==android.speech.tts.TextToSpeech.SUCCESS; }
        });
        settings.setMediaPlaybackRequiresUserGesture(false);
        view.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
                String url=request.getUrl().toString();
                if(!request.isForMainFrame() || !request.hasGesture())return true;
                try {
                    if(url.matches("tel:(112|[+]91[6-9][0-9]{9})"))
                        startActivity(new android.content.Intent(android.content.Intent.ACTION_DIAL,request.getUrl()));
                    else if(url.startsWith("https://") && request.getUrl().getHost()!=null)
                        startActivity(new android.content.Intent(android.content.Intent.ACTION_VIEW,request.getUrl()));
                }catch(RuntimeException err){ android.widget.Toast.makeText(FieldActivity.this,"Could not open link",android.widget.Toast.LENGTH_SHORT).show(); }
                return true;
            }
            @Override public android.webkit.WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest request) {
                String s=request.getUrl().toString();
                if(s.startsWith("APP_ORIGIN/api/")||s.startsWith("https://0.peerjs.com/")||s.startsWith("blob:")||s.startsWith("data:")||s.matches("https://tile[.]openstreetmap[.]org/[0-9]+/[0-9]+/[0-9]+[.]png"))return null;
                return new android.webkit.WebResourceResponse("text/plain","UTF-8",new java.io.ByteArrayInputStream(new byte[0]));
            }
        });
        try (InputStream in = getAssets().open("index.html");
             ByteArrayOutputStream data = new ByteArrayOutputStream()) {
            byte[] buf = new byte[8192];
            for (int n; (n=in.read(buf))!=-1;) data.write(buf,0,n);
            String html=data.toString("UTF-8");
            view.loadDataWithBaseURL("APP_ORIGIN/",html,"text/html","UTF-8",null);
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
        if(voice!=null) voice.stop();
        view.onPause();
        super.onPause();
    }
    @Override protected void onStop() {
        view.evaluateJavascript("if(typeof hangup==='function')hangup()",null);
        super.onStop();
    }
    @Override protected void onResume() { super.onResume(); view.onResume(); }
    @Override protected void onDestroy() { if(voice!=null)voice.shutdown(); view.destroy(); super.onDestroy(); }
}
