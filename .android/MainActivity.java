package online.youxuansi.aigzt;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import android.view.WindowInsets;

public final class MainActivity extends Activity {
 private static final String HOME = "https://aigzt.youxuansi.online/";
 private WebView web;
 private ValueCallback<Uri[]> files;
 static boolean official(Uri url) {
  return "https".equalsIgnoreCase(url.getScheme()) && "aigzt.youxuansi.online".equalsIgnoreCase(url.getHost())
   && url.getUserInfo()==null && (url.getPort()==-1 || url.getPort()==443);
 }
 @Override public void onCreate(Bundle state) {
  super.onCreate(state);
  web=new WebView(this);
  web.setOnApplyWindowInsetsListener((v,insets)->{
   if(android.os.Build.VERSION.SDK_INT>=30){
    android.graphics.Insets bars=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
    v.setPadding(bars.left,bars.top,bars.right,bars.bottom);
   }
   return insets;
  });
  setContentView(web);
  WebView.setWebContentsDebuggingEnabled(false);
  WebSettings s=web.getSettings();
  s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
  s.setAllowFileAccess(false); s.setAllowContentAccess(false);
  s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  s.setJavaScriptCanOpenWindowsAutomatically(false); s.setSupportMultipleWindows(false);
  CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
  web.setWebViewClient(new WebViewClient() {
   @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
    Uri u=req.getUrl();
    if(!req.isForMainFrame()) return !official(u);
    if(official(u)) return false;
    if(req.hasGesture() && "https".equalsIgnoreCase(u.getScheme()) && u.getHost()!=null && u.getUserInfo()==null)
     try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(android.content.ActivityNotFoundException ignored){}
    return true;
   }
   @Override public void onPageFinished(WebView view,String url){
    if(official(Uri.parse(url))) view.evaluateJavascript("Boolean(document.querySelector('#shell'))",value->{
     if("true".equals(value))android.util.Log.i("IMAIStartup","official_shell_ready");
    });
   }
  });
  web.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> callback,FileChooserParams params){
    if(!official(Uri.parse(view.getUrl()==null?"":view.getUrl())))return false;
    if(files!=null)files.onReceiveValue(null);
    files=callback;
    try{Intent i=params.createIntent();startActivityForResult(i,71);return true;}
    catch(android.content.ActivityNotFoundException e){files=null;return false;}
   }
  });
  if(state==null || web.restoreState(state)==null) web.loadUrl(HOME);
 }
 @Override protected void onActivityResult(int request,int result,Intent data){
  super.onActivityResult(request,result,data);
  if(request!=71||files==null)return;
  ValueCallback<Uri[]> cb=files;files=null;
  Uri[] selection=WebChromeClient.FileChooserParams.parseResult(result,data);
  if(selection!=null)for(Uri uri:selection)if(uri==null||!"content".equals(uri.getScheme())){selection=null;break;}
  cb.onReceiveValue(selection);
 }
 @Override protected void onSaveInstanceState(Bundle out){super.onSaveInstanceState(out);web.saveState(out);}
 @Override public void onBackPressed(){if(web.canGoBack())web.goBack();else super.onBackPressed();}
 @Override protected void onDestroy(){if(files!=null){files.onReceiveValue(null);files=null;}web.destroy();super.onDestroy();}
}
