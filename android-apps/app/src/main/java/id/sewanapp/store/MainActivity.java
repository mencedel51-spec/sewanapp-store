package id.sewanapp.store;
import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothSocket;
import android.content.pm.PackageManager;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Build;
import android.os.Environment;
import android.content.ContentValues;
import android.provider.MediaStore;
import android.provider.Settings;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.util.Base64;
import android.view.ViewGroup;
import android.webkit.*;
import android.widget.*;
import androidx.core.content.FileProvider;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
public class MainActivity extends Activity {
    private WebView web; private ProgressBar bar;
    private PermissionRequest pendingPermission;
    private ValueCallback<Uri[]> fileCallback;
    private static final int REQ_CAMERA = 41, REQ_FILE = 42, REQ_BT = 43;
    private static final UUID BT_UUID_SPP =
            UUID.fromString("00001101-0000-1000-8000-00805F9B34FB");
    // Koneksi printer thermal Bluetooth (ESC/POS lewat SPP). Akses ke field
    // bt* di bawah dijaga btKunci; btGenerasi naik tiap putus/sambung baru
    // supaya thread lama tidak menimpa koneksi yang lebih baru.
    private final Object btKunci = new Object();
    private BluetoothSocket btSocket;
    private OutputStream btStream;
    private String btNamaTerhubung, btAlamatTerhubung;
    private boolean btMenghubungkan, btMencetak;
    private int btGenerasi;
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
        // Tanda pengenal perangkat untuk trial sekali per HP: Android ID
        // tetap sama walau data aplikasi dihapus/ganti nomor, berubah
        // hanya bila HP di-reset pabrik. JS hanya mengirim hash-nya.
        @JavascriptInterface public String deviceId() {
            try {
                String id = Settings.Secure.getString(getContentResolver(), Settings.Secure.ANDROID_ID);
                return id == null ? "" : id;
            } catch (Exception e) { return ""; }
        }
        @JavascriptInterface public void saveImage(String name, String base64) {
            runOnUiThread(() -> saveImageToGallery(name, base64));
        }
        // Status Bluetooth + printer yang sudah dipasangkan (bonded), sebagai
        // string JSON: {"tersedia":bool,"aktif":bool,"izin":bool,
        // "printer":[{"nama":..,"alamat":..}],"terhubung":nama|null}.
        // Sinkron, tanpa callback. Daftar printer kosong bila izin belum ada.
        @SuppressLint("MissingPermission")
        @JavascriptInterface public String btStatus() {
            JSONObject hasil = new JSONObject();
            try {
                BluetoothAdapter adapter = btAdapter();
                boolean izin = btPunyaIzin();
                hasil.put("tersedia", adapter != null);
                hasil.put("aktif", adapter != null && adapter.isEnabled());
                hasil.put("izin", izin);
                JSONArray daftar = new JSONArray();
                if (adapter != null && izin) {
                    try {
                        Set<BluetoothDevice> terpasang = adapter.getBondedDevices();
                        List<BluetoothDevice> urut = new ArrayList<>();
                        if (terpasang != null) urut.addAll(terpasang);
                        Collections.sort(urut, (a, b) -> btNamaPerangkat(a)
                                .compareToIgnoreCase(btNamaPerangkat(b)));
                        for (BluetoothDevice d : urut) {
                            JSONObject p = new JSONObject();
                            p.put("nama", btNamaPerangkat(d));
                            p.put("alamat", d.getAddress());
                            daftar.put(p);
                        }
                    } catch (SecurityException e) {
                        hasil.put("izin", false);
                    }
                }
                hasil.put("printer", daftar);
                String terhubung = null;
                synchronized (btKunci) {
                    if (!btMenghubungkan && btSocket != null && btSocket.isConnected()
                            && btStream != null) terhubung = btNamaTerhubung;
                }
                hasil.put("terhubung", terhubung == null ? JSONObject.NULL : terhubung);
            } catch (Exception e) {
                // Bentuk JSON tetap sama supaya JS tidak pecah.
                try {
                    if (!hasil.has("tersedia")) hasil.put("tersedia", false);
                    if (!hasil.has("aktif")) hasil.put("aktif", false);
                    if (!hasil.has("izin")) hasil.put("izin", false);
                    if (!hasil.has("printer")) hasil.put("printer", new JSONArray());
                    if (!hasil.has("terhubung")) hasil.put("terhubung", JSONObject.NULL);
                } catch (Exception ignored) {}
            }
            return hasil.toString();
        }
        // Minta izin BLUETOOTH_CONNECT (Android 12/API 31+). Hanya berjalan
        // saat dipanggil JS, tidak pernah otomatis. Mengembalikan true bila
        // izin sudah ada (atau tidak perlu di Android lama) dan tidak ada
        // callback; false bila dialog sistem ditampilkan, hasilnya datang
        // lewat window.__btHasil(ok, pesan).
        @JavascriptInterface public boolean btMintaIzin() {
            if (btPunyaIzin()) return true;
            runOnUiThread(() -> requestPermissions(
                    new String[]{Manifest.permission.BLUETOOTH_CONNECT}, REQ_BT));
            return false;
        }
        // Sambungkan ke printer terpasang beralamat MAC tsb lewat SPP.
        // Asinkron: window.__btHasil(ok, pesan) dipanggil tepat satu kali.
        @SuppressLint("MissingPermission")
        @JavascriptInterface public void btHubungkan(String alamat) {
            final String alamatBersih = alamat == null ? ""
                    : alamat.trim().toUpperCase(Locale.US);
            if (!BluetoothAdapter.checkBluetoothAddress(alamatBersih)) {
                btKirimHasil(false, "Alamat printer tidak valid. Pilih printer dari daftar.");
                return;
            }
            BluetoothAdapter adapter = btAdapter();
            if (adapter == null) {
                btKirimHasil(false, "HP ini tidak mendukung Bluetooth, jadi printer Bluetooth tidak bisa dipakai.");
                return;
            }
            if (!btPunyaIzin()) {
                btKirimHasil(false, "Izin Bluetooth belum diberikan. Izinkan dulu, lalu coba lagi.");
                return;
            }
            if (!adapter.isEnabled()) {
                btKirimHasil(false, "Bluetooth HP mati. Nyalakan Bluetooth, lalu coba lagi.");
                return;
            }
            BluetoothDevice perangkat = null;
            try {
                Set<BluetoothDevice> terpasang = adapter.getBondedDevices();
                if (terpasang != null) for (BluetoothDevice d : terpasang)
                    if (alamatBersih.equals(d.getAddress())) { perangkat = d; break; }
            } catch (SecurityException e) {
                btKirimHasil(false, "Izin Bluetooth belum diberikan. Izinkan dulu, lalu coba lagi.");
                return;
            }
            if (perangkat == null) {
                btKirimHasil(false, "Printer belum dipasangkan ke HP ini. Pasangkan (pairing) dulu lewat Pengaturan Bluetooth HP, lalu kembali ke aplikasi.");
                return;
            }
            final BluetoothDevice target = perangkat;
            final String nama = btNamaPerangkat(target);
            synchronized (btKunci) {
                if (btMenghubungkan) {
                    btKirimHasil(false, "Sedang menghubungkan ke printer, tunggu sebentar.");
                    return;
                }
                if (btSocket != null && btSocket.isConnected() && btStream != null
                        && alamatBersih.equals(btAlamatTerhubung)) {
                    btKirimHasil(true, "Sudah terhubung ke printer " + nama + ".");
                    return;
                }
            }
            btTutupKoneksi(); // putuskan printer lama bila ada
            final int generasi;
            synchronized (btKunci) { btMenghubungkan = true; generasi = ++btGenerasi; }
            Thread t = new Thread(() -> {
                BluetoothSocket socket = null;
                try {
                    // Pencarian perangkat mengganggu koneksi SPP; hanya di
                    // Android lama (API 31+ butuh izin BLUETOOTH_SCAN).
                    if (Build.VERSION.SDK_INT < 31) {
                        try { adapter.cancelDiscovery(); } catch (Exception ignored) {}
                    }
                    socket = target.createRfcommSocketToServiceRecord(BT_UUID_SPP);
                    synchronized (btKunci) {
                        // Simpan sebelum connect() supaya btPutuskan() bisa
                        // membatalkan koneksi yang sedang berjalan.
                        if (generasi == btGenerasi) btSocket = socket;
                    }
                    socket.connect();
                    OutputStream stream = socket.getOutputStream();
                    boolean diterima;
                    synchronized (btKunci) {
                        diterima = generasi == btGenerasi;
                        if (diterima) {
                            btSocket = socket; btStream = stream;
                            btNamaTerhubung = nama; btAlamatTerhubung = alamatBersih;
                            btMenghubungkan = false;
                        }
                    }
                    if (!diterima) {
                        btTutupSocket(socket, stream);
                        btKirimHasil(false, "Koneksi ke printer dibatalkan.");
                        return;
                    }
                    btKirimHasil(true, "Terhubung ke printer " + nama + ".");
                } catch (SecurityException e) {
                    btGagalHubung(generasi, socket);
                    btKirimHasil(false, "Izin Bluetooth belum diberikan. Izinkan dulu, lalu coba lagi.");
                } catch (Exception e) {
                    boolean dibatalkan;
                    synchronized (btKunci) { dibatalkan = generasi != btGenerasi; }
                    btGagalHubung(generasi, socket);
                    btKirimHasil(false, dibatalkan ? "Koneksi ke printer dibatalkan."
                            : "Gagal terhubung ke printer " + nama + ". Pastikan printer menyala, ada kertasnya, dan dekat dengan HP, lalu coba lagi.");
                }
            }, "sewan-bt-hubung");
            t.setDaemon(true);
            t.start();
        }
        // Putuskan koneksi printer; juga membatalkan koneksi yang sedang
        // berjalan. Tanpa callback, cek btStatus() untuk keadaan terbaru.
        @JavascriptInterface public void btPutuskan() { btTutupKoneksi(); }
        // Kirim byte ESC/POS (base64 mentah, tanpa awalan data:) ke printer
        // terhubung. Asinkron: window.__btHasil(ok, pesan) tepat satu kali.
        @JavascriptInterface public void btCetak(String base64) {
            final byte[] data;
            try {
                data = Base64.decode(base64 == null ? "" : base64, Base64.DEFAULT);
            } catch (Exception e) {
                btKirimHasil(false, "Data cetak tidak valid.");
                return;
            }
            if (data.length == 0) {
                btKirimHasil(false, "Tidak ada data untuk dicetak.");
                return;
            }
            final BluetoothSocket socket; final OutputStream stream;
            final String nama; final int generasi;
            synchronized (btKunci) {
                if (btMencetak) {
                    btKirimHasil(false, "Sedang mencetak, tunggu sampai selesai.");
                    return;
                }
                if (btMenghubungkan || btSocket == null || !btSocket.isConnected()
                        || btStream == null) {
                    btKirimHasil(false, "Printer belum terhubung. Hubungkan printer dulu, lalu cetak lagi.");
                    return;
                }
                btMencetak = true;
                socket = btSocket; stream = btStream;
                nama = btNamaTerhubung; generasi = btGenerasi;
            }
            Thread t = new Thread(() -> {
                try {
                    // Potong kecil-kecil: buffer printer thermal murah kecil.
                    for (int i = 0; i < data.length; i += 1024)
                        stream.write(data, i, Math.min(1024, data.length - i));
                    stream.flush();
                    synchronized (btKunci) { btMencetak = false; }
                    btKirimHasil(true, "Data terkirim ke printer " + nama + ".");
                } catch (Exception e) {
                    boolean dibatalkan;
                    synchronized (btKunci) {
                        btMencetak = false;
                        dibatalkan = generasi != btGenerasi;
                        if (!dibatalkan) {
                            // Stream rusak (printer mati/jauh): anggap putus
                            // supaya JS menghubungkan ulang, bukan mencetak
                            // ke koneksi yang sudah mati.
                            btSocket = null; btStream = null;
                            btNamaTerhubung = null; btAlamatTerhubung = null;
                        }
                    }
                    if (!dibatalkan) btTutupSocket(socket, stream);
                    btKirimHasil(false, dibatalkan ? "Cetak dibatalkan."
                            : "Gagal mencetak. Printer mungkin mati, kehabisan kertas, atau di luar jangkauan. Periksa printer dan hubungkan ulang; cetak lagi bila struk belum keluar.");
                }
            }, "sewan-bt-cetak");
            t.setDaemon(true);
            t.start();
        }
    }
    private BluetoothAdapter btAdapter() {
        try {
            BluetoothManager bm = (BluetoothManager) getSystemService(BLUETOOTH_SERVICE);
            return bm == null ? null : bm.getAdapter();
        } catch (Exception e) { return null; }
    }
    private boolean btPunyaIzin() {
        // Android 11 ke bawah: BLUETOOTH izin normal, tanpa dialog.
        return Build.VERSION.SDK_INT < 31
                || checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT)
                        == PackageManager.PERMISSION_GRANTED;
    }
    @SuppressLint("MissingPermission")
    private String btNamaPerangkat(BluetoothDevice d) {
        try {
            String nama = d.getName();
            if (nama != null && !nama.trim().isEmpty()) return nama.trim();
        } catch (SecurityException ignored) {}
        return "Printer tanpa nama";
    }
    private void btKirimHasil(boolean ok, String pesan) {
        runOnUiThread(() -> {
            if (web != null) web.evaluateJavascript(
                    "window.__btHasil&&window.__btHasil(" + ok + ","
                            + JSONObject.quote(pesan) + ");", null);
        });
    }
    private void btTutupSocket(BluetoothSocket socket, OutputStream stream) {
        if (stream != null) try { stream.close(); } catch (Exception ignored) {}
        if (socket != null) try { socket.close(); } catch (Exception ignored) {}
    }
    private void btGagalHubung(int generasi, BluetoothSocket socket) {
        synchronized (btKunci) {
            if (generasi == btGenerasi) {
                btSocket = null; btStream = null;
                btNamaTerhubung = null; btAlamatTerhubung = null;
                btMenghubungkan = false;
            }
        }
        btTutupSocket(socket, null);
    }
    private void btTutupKoneksi() {
        BluetoothSocket socket; OutputStream stream;
        synchronized (btKunci) {
            btGenerasi++; // batalkan thread hubung/cetak yang berjalan
            socket = btSocket; stream = btStream;
            btSocket = null; btStream = null;
            btNamaTerhubung = null; btAlamatTerhubung = null;
            btMenghubungkan = false;
        }
        btTutupSocket(socket, stream);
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
        if (code == REQ_BT) {
            boolean ok = grants.length > 0
                    && grants[0] == PackageManager.PERMISSION_GRANTED;
            btKirimHasil(ok, ok ? "Izin Bluetooth diberikan."
                    : "Izin Bluetooth ditolak. Tanpa izin ini aplikasi tidak bisa terhubung ke printer; izinkan lewat Pengaturan HP bila berubah pikiran.");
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
    @Override protected void onDestroy() { btTutupKoneksi(); super.onDestroy(); }
}
