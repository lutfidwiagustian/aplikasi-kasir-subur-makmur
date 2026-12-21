package com.suburmakmur.pos;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.activity.EdgeToEdge;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final int CAMERA_PERMISSION_REQUEST_CODE = 1001;
    private WebView mPrintWebView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().addJavascriptInterface(new AndroidNativeBridge(), "AndroidNative");
        }

        ensureCameraPermission();
    }

    private boolean hasCameraPermission() {
        return ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA)
                == PackageManager.PERMISSION_GRANTED;
    }

    private void ensureCameraPermission() {
        if (!hasCameraPermission()) {
            ActivityCompat.requestPermissions(
                    this,
                    new String[]{Manifest.permission.CAMERA},
                    CAMERA_PERMISSION_REQUEST_CODE
            );
        }
    }

    public class AndroidNativeBridge {
        @JavascriptInterface
        public boolean hasCameraAccess() {
            return hasCameraPermission();
        }

        @JavascriptInterface
        public void requestCameraPermission() {
            runOnUiThread(() -> ensureCameraPermission());
        }

        @JavascriptInterface
        public void printReceipt(final String htmlContent, final String jobName) {
            final String safeJobName = (jobName != null && !jobName.trim().isEmpty())
                    ? jobName.trim()
                    : "Nota-Subur-Makmur";

            runOnUiThread(() -> {
                WebView webView = new WebView(MainActivity.this);
                webView.getSettings().setAllowFileAccess(true);
                webView.setWebViewClient(new WebViewClient() {
                    @Override
                    public void onPageFinished(WebView view, String url) {
                        PrintManager printManager =
                                (PrintManager) getSystemService(Context.PRINT_SERVICE);
                        if (printManager != null) {
                            PrintDocumentAdapter adapter =
                                    view.createPrintDocumentAdapter(safeJobName);
                            printManager.print(
                                    safeJobName,
                                    adapter,
                                    new PrintAttributes.Builder().build()
                            );
                        }
                        mPrintWebView = null;
                    }
                });
                mPrintWebView = webView;
                webView.loadDataWithBaseURL(
                        "file:///android_asset/public/",
                        htmlContent,
                        "text/html",
                        "UTF-8",
                        null
                );
            });
        }

        @JavascriptInterface
        public boolean printViaRawBt(final String textReceipt) {
            try {
                Intent intent = new Intent(
                        Intent.ACTION_VIEW,
                        Uri.parse("rawbt:" + Uri.encode(textReceipt))
                );
                startActivity(intent);
                return true;
            } catch (Exception e) {
                return false;
            }
        }
    }
}
