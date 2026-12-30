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
import android.net.http.SslError
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.Patterns
import android.view.KeyEvent
import android.view.View
import android.view.WindowManager
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.webkit.SslErrorHandler
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

class MainActivity : AppCompatActivity() {

    private companion object {
        const val PREFS_NAME = "tiny_mind_studio_prefs"
        const val KEY_CUSTOM_URL = "custom_base_url"
        const val LOAD_TIMEOUT_MS = 15_000L
    }

    private lateinit var webView: WebView
    private lateinit var loadingPanel: LinearLayout
    private lateinit var loadingUrlText: TextView
    private lateinit var offlinePanel: ScrollView
    private lateinit var offlineDescText: TextView
    private lateinit var urlInput: EditText
    private lateinit var urlErrorText: TextView
    private lateinit var retryBtn: Button
    private lateinit var saveUrlBtn: Button
    private lateinit var resetUrlBtn: Button

    private val mainHandler = Handler(Looper.getMainLooper())
    private var activeTimeoutRunnable: Runnable? = null
    private var defaultUserAgent: String = ""
    private var isTvDevice: Boolean = false
    private var hasMainFrameError: Boolean = false
    private var ignoreNextLoadError: Boolean = false
    private var openedSettingsManually: Boolean = false
    private var currentLoadToken: Int = 0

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
        loadingUrlText = findViewById(R.id.loading_url_text)
        offlinePanel = findViewById(R.id.offline_panel)
        offlineDescText = findViewById(R.id.offline_desc_text)
        urlInput = findViewById(R.id.url_input)
        urlErrorText = findViewById(R.id.url_error_text)
        retryBtn = findViewById(R.id.retry_btn)
        saveUrlBtn = findViewById(R.id.save_url_btn)
        resetUrlBtn = findViewById(R.id.reset_url_btn)

        configureWebView()
        bindFallbackControls()

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (offlinePanel.visibility == View.VISIBLE && openedSettingsManually && !hasMainFrameError) {
                    openedSettingsManually = false
                    hideKeyboard()
                    offlinePanel.visibility = View.GONE
                    webView.requestFocus()
                    return
                }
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

    private fun bindFallbackControls() {
        retryBtn.setOnClickListener {
            val typed = urlInput.text?.toString()?.trim()?.trimEnd('/').orEmpty()
            if (typed.isNotEmpty() && typed != getActiveBaseUrl()) {
                submitManualUrl()
            } else {
                loadHome()
            }
        }

        saveUrlBtn.setOnClickListener {
            submitManualUrl()
        }

        resetUrlBtn.setOnClickListener {
            clearCustomBaseUrl()
            urlErrorText.visibility = View.GONE
            urlInput.setText(getActiveBaseUrl())
            loadHome()
        }

        urlInput.setOnEditorActionListener { _, actionId, event ->
            val isActionGo = actionId == EditorInfo.IME_ACTION_GO || actionId == EditorInfo.IME_ACTION_DONE
            val isEnterKey = event?.keyCode == KeyEvent.KEYCODE_ENTER && event.action == KeyEvent.ACTION_DOWN
            if (isActionGo || isEnterKey) {
                submitManualUrl()
                true
            } else {
                false
            }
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

    private fun prefs() = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    private fun getSavedCustomBaseUrl(): String? {
        val saved = prefs().getString(KEY_CUSTOM_URL, null)?.trim()?.trimEnd('/')
        return if (saved.isNullOrEmpty()) null else saved
    }

    private fun saveCustomBaseUrl(url: String) {
        prefs().edit().putString(KEY_CUSTOM_URL, url).apply()
    }

    private fun clearCustomBaseUrl() {
        prefs().edit().remove(KEY_CUSTOM_URL).apply()
    }

    private fun getDefaultBaseUrl(): String = BuildConfig.BASE_URL.trimEnd('/')

    private fun getActiveBaseUrl(): String = getSavedCustomBaseUrl() ?: getDefaultBaseUrl()

    private fun currentAllowedHost(): String =
        Uri.parse(getActiveBaseUrl()).host.orEmpty().lowercase()

    private fun normalizeUrlInput(raw: String): String? {
        val trimmed = raw.trim()
        if (trimmed.isEmpty() || trimmed.any { it.isWhitespace() }) return null

        val withScheme = when {
            trimmed.startsWith("http://", ignoreCase = true) ->
                "http://" + trimmed.substring(7)
            trimmed.startsWith("https://", ignoreCase = true) ->
                "https://" + trimmed.substring(8)
            trimmed.startsWith("localhost", ignoreCase = true) ||
                trimmed.matches(Regex("^\\d{1,3}(\\.\\d{1,3}){3}(:\\d+)?(/.*)?$")) ->
                "http://$trimmed"
            else -> "https://$trimmed"
        }.trimEnd('/')

        val parsed = Uri.parse(withScheme)
        val scheme = parsed.scheme?.lowercase()
        val host = parsed.host
        if ((scheme != "http" && scheme != "https") || host.isNullOrBlank()) {
            return null
        }
        if (!Patterns.WEB_URL.matcher(withScheme).matches() &&
            !host.equals("localhost", ignoreCase = true)
        ) {
            return null
        }
        return withScheme
    }

    private fun submitManualUrl() {
        val normalized = normalizeUrlInput(urlInput.text?.toString().orEmpty())
        if (normalized == null) {
            urlErrorText.text = getString(R.string.url_invalid)
            urlErrorText.visibility = View.VISIBLE
            urlInput.requestFocus()
            return
        }
        urlErrorText.visibility = View.GONE
        hideKeyboard()
        saveCustomBaseUrl(normalized)
        loadHome()
    }

    private fun buildStartUrl(): String {
        val base = Uri.parse(getActiveBaseUrl()).buildUpon()
            .appendQueryParameter("app", "1")
        if (isTvDevice) {
            base.appendQueryParameter("tv", "1")
        }
        return base.build().toString()
    }

    private fun applyDynamicUserAgent(host: String) {
        val isNgrokHost = host.contains("ngrok")
        webView.settings.userAgentString = if (isNgrokHost) {
            if (isTvDevice) "TinyMindStudioApp/1.0 (Linux; AndroidTV)"
            else "TinyMindStudioApp/1.0 (Linux; Android; Mobile)"
        } else {
            defaultUserAgent +
                if (isTvDevice) " TinyMindStudioApp/1.0 AndroidTV" else " TinyMindStudioApp/1.0"
        }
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
        defaultUserAgent = settings.userAgentString
        applyDynamicUserAgent(currentAllowedHost())

        webView.webChromeClient = WebChromeClient()
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val uri = request?.url ?: return false
                val host = uri.host?.lowercase().orEmpty()
                if (host == currentAllowedHost()) {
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
                cancelLoadTimeout()
                if (!hasMainFrameError && offlinePanel.visibility != View.VISIBLE) {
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
                if (request?.isForMainFrame == true && !ignoreNextLoadError) {
                    val desc = error?.description?.toString().orEmpty()
                    val reason = if (desc.contains("CLEARTEXT", ignoreCase = true)) {
                        "Release ilovada https:// manzil ishlating.\n(${getActiveBaseUrl()})"
                    } else if (desc.isNotBlank()) {
                        "Ulanib bo‘lmadi: $desc\n(${getActiveBaseUrl()})"
                    } else {
                        "${getString(R.string.offline_desc)}\n(${getActiveBaseUrl()})"
                    }
                    showFallbackPanel(reason)
                }
            }

            override fun onReceivedHttpError(
                view: WebView?,
                request: WebResourceRequest?,
                errorResponse: WebResourceResponse?
            ) {
                super.onReceivedHttpError(view, request, errorResponse)
                if (request?.isForMainFrame == true &&
                    !ignoreNextLoadError &&
                    errorResponse != null &&
                    errorResponse.statusCode >= 400
                ) {
                    stopWebLoadingSafely()
                    showFallbackPanel(
                        "Server javob bermadi (HTTP ${errorResponse.statusCode})\n(${getActiveBaseUrl()})"
                    )
                }
            }

            override fun onReceivedSslError(
                view: WebView?,
                handler: SslErrorHandler?,
                error: SslError?
            ) {
                handler?.cancel()
                if (!ignoreNextLoadError) {
                    stopWebLoadingSafely()
                    showFallbackPanel(
                        "HTTPS/SSL sertifikat xatosi — boshqa URL kiriting.\n(${getActiveBaseUrl()})"
                    )
                }
            }
        }
    }

    private fun hideKeyboard() {
        val imm = getSystemService(Context.INPUT_METHOD_SERVICE) as? InputMethodManager ?: return
        imm.hideSoftInputFromWindow(urlInput.windowToken, 0)
    }

    private fun stopWebLoadingSafely() {
        ignoreNextLoadError = true
        webView.stopLoading()
    }

    private fun cancelLoadTimeout() {
        activeTimeoutRunnable?.let { mainHandler.removeCallbacks(it) }
        activeTimeoutRunnable = null
    }

    private fun scheduleLoadTimeout(token: Int, baseUrl: String) {
        cancelLoadTimeout()
        val runnable = Runnable {
            if (token == currentLoadToken && loadingPanel.visibility == View.VISIBLE) {
                stopWebLoadingSafely()
                showFallbackPanel("Server javob berishi cho‘zilib ketdi.\n($baseUrl)")
            }
        }
        activeTimeoutRunnable = runnable
        mainHandler.postDelayed(runnable, LOAD_TIMEOUT_MS)
    }

    private fun isNetworkAvailable(): Boolean {
        val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager ?: return true
        val net = cm.activeNetwork ?: return false
        val caps = cm.getNetworkCapabilities(net) ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }

    private fun loadHome() {
        cancelLoadTimeout()
        hideKeyboard()
        openedSettingsManually = false
        val baseUrl = getActiveBaseUrl()
        val host = Uri.parse(baseUrl).host.orEmpty().lowercase()
        loadingUrlText.text = baseUrl
        resetUrlBtn.visibility = if (getSavedCustomBaseUrl() != null) View.VISIBLE else View.GONE

        if (!isNetworkAvailable()) {
            showFallbackPanel("${getString(R.string.offline_desc)}\n($baseUrl)")
            return
        }

        val token = ++currentLoadToken
        hasMainFrameError = false
        ignoreNextLoadError = false
        urlErrorText.visibility = View.GONE
        offlinePanel.visibility = View.GONE
        loadingPanel.visibility = View.VISIBLE
        applyDynamicUserAgent(host)
        scheduleLoadTimeout(token, baseUrl)

        if (host.contains("ngrok")) {
            webView.loadUrl(buildStartUrl(), mapOf("ngrok-skip-browser-warning" to "1"))
        } else {
            webView.loadUrl(buildStartUrl())
        }
    }

    private fun showFallbackPanel(reason: String? = null, focusUrlInput: Boolean = false) {
        cancelLoadTimeout()
        currentLoadToken++
        if (!openedSettingsManually) {
            hasMainFrameError = true
        }
        loadingPanel.visibility = View.GONE
        offlinePanel.visibility = View.VISIBLE
        offlineDescText.text = reason ?: getString(R.string.offline_desc)
        urlErrorText.visibility = View.GONE

        val activeUrl = getActiveBaseUrl()
        urlInput.setText(activeUrl)
        urlInput.setSelection(urlInput.text?.length ?: 0)
        resetUrlBtn.visibility = if (getSavedCustomBaseUrl() != null) View.VISIBLE else View.GONE

        if (focusUrlInput) {
            urlInput.requestFocus()
        } else {
            retryBtn.requestFocus()
        }
    }

    private fun showExitDialog() {
        AlertDialog.Builder(this)
            .setTitle(R.string.app_name)
            .setMessage("Ilovadan chiqasizmi? / Exit app?")
            .setPositiveButton("Ha / Yes") { _, _ -> finish() }
            .setNegativeButton("Yo‘q / No", null)
            .setNeutralButton("Server URL") { _, _ ->
                openedSettingsManually = true
                showFallbackPanel(getString(R.string.manual_url_desc), focusUrlInput = true)
            }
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
        cancelLoadTimeout()
        webView.destroy()
        super.onDestroy()
    }
}
