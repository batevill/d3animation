package uz.tinymind.studio

import android.annotation.SuppressLint
import android.app.UiModeManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Color
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Bundle
import android.view.KeyEvent
import android.view.View
import android.view.WindowManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.LinearLayout
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var loadingPanel: LinearLayout
    private lateinit var offlinePanel: LinearLayout
    private lateinit var retryBtn: Button

    private var isTvDevice: Boolean = false
    private var hasMainFrameError: Boolean = false

    private val allowedHost: String by lazy {
        Uri.parse(BuildConfig.BASE_URL).host.orEmpty().lowercase()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        isTvDevice = detectTvDevice()
        if (isTvDevice) {
            applyFullscreenTvMode()
        }

        webView = findViewById(R.id.web_view)
        loadingPanel = findViewById(R.id.loading_panel)
        offlinePanel = findViewById(R.id.offline_panel)
        retryBtn = findViewById(R.id.retry_btn)

        configureWebView()

        retryBtn.setOnClickListener {
            loadHome()
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (offlinePanel.visibility != View.VISIBLE && webView.canGoBack()) {
                    webView.goBack()
                    return
                }
                showExitDialog()
            }
        })

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
            loadingPanel.visibility = View.GONE
        } else {
            loadHome()
        }
    }

    private fun detectTvDevice(): Boolean {
        val uiMode = getSystemService(Context.UI_MODE_SERVICE) as? UiModeManager
        if (uiMode?.currentModeType == Configuration.UI_MODE_TYPE_TELEVISION) return true
        return packageManager.hasSystemFeature(PackageManager.FEATURE_LEANBACK)
    }

    private fun applyFullscreenTvMode() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.hide(WindowInsetsCompat.Type.systemBars())
        controller.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
    }

    private fun buildStartUrl(): String {
        val base = Uri.parse(BuildConfig.BASE_URL).buildUpon()
            .appendQueryParameter("app", "1")
        if (isTvDevice) {
            base.appendQueryParameter("tv", "1")
        }
        return base.build().toString()
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView() {
        webView.setBackgroundColor(Color.parseColor("#0B1120"))
        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.mediaPlaybackRequiresUserGesture = false
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = true
        settings.builtInZoomControls = false
        settings.displayZoomControls = false
        settings.cacheMode = WebSettings.LOAD_DEFAULT
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        val isNgrokHost = allowedHost.contains("ngrok")
        settings.userAgentString = if (isNgrokHost) {
            if (isTvDevice) "TinyMindStudioApp/1.0 (Linux; AndroidTV)"
            else "TinyMindStudioApp/1.0 (Linux; Android; Mobile)"
        } else {
            settings.userAgentString +
                if (isTvDevice) " TinyMindStudioApp/1.0 AndroidTV" else " TinyMindStudioApp/1.0"
        }

        webView.webChromeClient = WebChromeClient()
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val uri = request?.url ?: return false
                val host = uri.host?.lowercase().orEmpty()
                if (host == allowedHost) {
                    return false
                }
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, uri))
                } catch (_: Exception) {
                    // ignore if no external browser on TV
                }
                return true
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                if (!hasMainFrameError) {
                    loadingPanel.visibility = View.GONE
                    offlinePanel.visibility = View.GONE
                    webView.requestFocus()
                }
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                super.onReceivedError(view, request, error)
                if (request?.isForMainFrame == true) {
                    showOfflineState()
                }
            }
        }
    }

    private fun isNetworkAvailable(): Boolean {
        val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager ?: return true
        val net = cm.activeNetwork ?: return false
        val caps = cm.getNetworkCapabilities(net) ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }

    private fun loadHome() {
        if (!isNetworkAvailable()) {
            showOfflineState()
            return
        }
        hasMainFrameError = false
        offlinePanel.visibility = View.GONE
        loadingPanel.visibility = View.VISIBLE
        if (allowedHost.contains("ngrok")) {
            webView.loadUrl(buildStartUrl(), mapOf("ngrok-skip-browser-warning" to "1"))
        } else {
            webView.loadUrl(buildStartUrl())
        }
    }

    private fun showOfflineState() {
        hasMainFrameError = true
        loadingPanel.visibility = View.GONE
        offlinePanel.visibility = View.VISIBLE
        retryBtn.requestFocus()
    }

    private fun showExitDialog() {
        AlertDialog.Builder(this)
            .setTitle(R.string.app_name)
            .setMessage("Ilovadan chiqasizmi? / Exit app?")
            .setPositiveButton("Ha / Yes") { _, _ -> finish() }
            .setNegativeButton("Yo‘q / No", null)
            .show()
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        if (keyCode == KeyEvent.KEYCODE_DPAD_CENTER ||
            keyCode == KeyEvent.KEYCODE_ENTER ||
            keyCode == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE
        ) {
            if (offlinePanel.visibility != View.VISIBLE && !webView.hasFocus()) {
                webView.requestFocus()
            }
        }
        return super.onKeyDown(keyCode, event)
    }

    override fun onPause() {
        super.onPause()
        webView.onPause()
    }

    override fun onResume() {
        super.onResume()
        webView.onResume()
        if (isTvDevice) applyFullscreenTvMode()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onDestroy() {
        webView.destroy()
        super.onDestroy()
    }
}
