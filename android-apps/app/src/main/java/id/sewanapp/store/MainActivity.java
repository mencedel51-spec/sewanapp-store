package id.sewanapp.store;
import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Build;
import android.os.Environment;
import android.content.ContentValues;
import android.provider.MediaStore;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.util.Base64;
import android.view.ViewGroup;
import android.webkit.*;
import android.widget.*;
import androidx.core.content.FileProvider;
import java.io.*;
import java.nio.charset.StandardCharsets;
public class MainActivity extends Activity {
    private WebView web; private ProgressBar bar;
    private PermissionRequest pendingPermission;
    private ValueCallback<Uri[]> fileCallback;
    private static final int REQ_CAMERA = 41, REQ_FILE = 42;
    public class Bridge {
        @JavascriptInterface public void saveCsv(String name, String content) {
            runOnUiThread(() -> { Toast.makeText(MainActivity.this, "Menyiapkan CSV\u2026", Toast.LENGTH_SHORT).show(); shareFile(name, content); });
        }
        @JavascriptInterface public void printPage(String title) {
            runOnUiThread(() -> {
                Toast.makeText(MainActivity.this, "Membuka cetak\u2026", Toast.LENGTH_SHORT).show();
                try {
                    PrintManager pm = (PrintManager) getSystemService(PRINT_SERVICE);
                    PrintDocumentAdapter adapter = web.createPrintDocumentAdapter(title);
                    pm.print(title, adapter, new PrintAttributes.Builder().build());
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Cetak tidak tersedia di HP ini", Toast.LENGTH_LONG).show();
                }
            });
        }
        @JavascriptInterface public void shareText(String title, String text) {
            runOnUiThread(() -> {
                try {
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType("text/plain");
                    i.putExtra(Intent.EXTRA_SUBJECT, title);
                    i.putExtra(Intent.EXTRA_TEXT, text);
                    startActivity(Intent.createChooser(i, "Bagikan aplikasi"));
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Bagikan tidak tersedia di HP ini", Toast.LENGTH_LONG).show();
                }
            });
        }
        @JavascriptInterface public void saveImage(String name, String base64) {
            runOnUiThread(() -> saveImageToGallery(name, base64));
        }
    }
    private void saveImageToGallery(String name, String base64) {
        try {
            byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
            String safe = name.replaceAll("[^A-Za-z0-9._-]", "_");
            if (!safe.endsWith(".jpg")) safe += ".jpg";
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues values = new ContentValues();
                values.put(MediaStore.Images.Media.DISPLAY_NAME, safe);
                values.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
                values.put(MediaStore.Images.Media.RELATIVE_PATH,
                        Environment.DIRECTORY_PICTURES + "/SewanAppStore");
                Uri uri = getContentResolver().insert(
                        MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
                if (uri == null) throw new IOException("Galeri menolak berkas");
                try (OutputStream o = getContentResolver().openOutputStream(uri)) {
                    o.write(bytes);
                }
                Toast.makeText(this, "Foto tersimpan di galeri (Pictures/SewanAppStore)",
                        Toast.LENGTH_LONG).show();
            } else {
                File dir = new File(getCacheDir(), "shared"); dir.mkdirs();
                File f = new File(dir, safe);
                try (FileOutputStream o = new FileOutputStream(f)) { o.write(bytes); }
                Uri uri = FileProvider.getUriForFile(this, getPackageName() + ".fileprovider", f);
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("image/jpeg"); i.putExtra(Intent.EXTRA_STREAM, uri);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivity(Intent.createChooser(i, "Simpan / bagikan foto"));
            }
        } catch (Exception e) {
            Toast.makeText(this, "Gagal menyimpan foto ke galeri", Toast.LENGTH_LONG).show();
        }
    }
    private void shareFile(String name, String content) {
        try {
            File dir = new File(getCacheDir(), "shared"); dir.mkdirs();
            String safe = name.replaceAll("[^A-Za-z0-9._-]", "_");
            if (!safe.endsWith(".csv")) safe += ".csv";
            File f = new File(dir, safe);
            try (FileOutputStream o = new FileOutputStream(f)) { o.write(content.getBytes(StandardCharsets.UTF_8)); }
            Uri uri = FileProvider.getUriForFile(this, getPackageName() + ".fileprovider", f);
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("text/csv"); i.putExtra(Intent.EXTRA_STREAM, uri);
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivity(Intent.createChooser(i, "Simpan / bagikan CSV"));
        } catch (Exception e) { Toast.makeText(this, "Gagal menyiapkan CSV", Toast.LENGTH_SHORT).show(); }
    }
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        FrameLayout root = new FrameLayout(this);
        web = new WebView(this);
        bar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        bar.setMax(100);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        root.addView(bar, new FrameLayout.LayoutParams(-1, 8));
        setContentView(root);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE); web.clearCache(true);
        s.setLoadWithOverviewMode(true); s.setUseWideViewPort(true);
        web.addJavascriptInterface(new Bridge(), "SewanAndroid");
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onProgressChanged(WebView v, int p) {
                bar.setProgress(p); bar.setVisibility(p >= 100 ? android.view.View.GONE : android.view.View.VISIBLE);
            }
            @Override public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> {
                    boolean video = false;
                    for (String r : request.getResources())
                        if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r)) video = true;
                    if (!video) { request.deny(); return; }
                    if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                        request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                    } else {
                        pendingPermission = request;
                        requestPermissions(new String[]{Manifest.permission.CAMERA}, REQ_CAMERA);
                    }
                });
            }
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb,
                    FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("image/*");
                try { startActivityForResult(Intent.createChooser(i, "Pilih foto"), REQ_FILE); }
                catch (Exception e) { fileCallback = null; return false; }
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl(); String scheme = u.getScheme();
                if ("wa.me".equals(u.getHost()) || "api.whatsapp.com".equals(u.getHost())
                    || "whatsapp".equals(scheme) || "tel".equals(scheme) || "mailto".equals(scheme)) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) {}
                    return true;
                }
                return false;
            }
            @Override public void onPageFinished(WebView v, String url) {
                v.evaluateJavascript(
                  "(function(){if(window.__sewanCsv)return;window.__sewanCsv=1;"
                  + "document.addEventListener('click',function(e){var a=e.target.closest('a[download]');"
                  + "if(a&&a.href&&a.href.indexOf('blob:')===0){e.preventDefault();"
                  + "fetch(a.href).then(function(r){return r.text()}).then(function(t){"
                  + "SewanAndroid.saveCsv(a.download||'data.csv',t)});}},true);})();", null);
            }
        });
        web.setDownloadListener((url, ua, cd, mime, len) -> {
            if (url != null && (url.startsWith("http://") || url.startsWith("https://"))) {
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception ignored) {}
            }
        });
        if (b != null) web.restoreState(b); else web.loadUrl(BuildConfig.APP_URL);
    }
    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }
    @Override public void onRequestPermissionsResult(int code, String[] perms, int[] grants) {
        super.onRequestPermissionsResult(code, perms, grants);
        if (code == REQ_CAMERA && pendingPermission != null) {
            if (grants.length > 0 && grants[0] == PackageManager.PERMISSION_GRANTED)
                pendingPermission.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
            else pendingPermission.deny();
            pendingPermission = null;
        }
    }
    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code == REQ_FILE && fileCallback != null) {
            Uri[] hasil = null;
            if (result == RESULT_OK && data != null && data.getData() != null)
                hasil = new Uri[]{data.getData()};
            fileCallback.onReceiveValue(hasil);
            fileCallback = null;
        }
    }
    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }
}
