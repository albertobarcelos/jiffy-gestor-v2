package br.com.nexsyn.fredy

import android.app.Application
import android.webkit.CookieManager
import android.webkit.WebView

class FredyApp : Application() {
    override fun onCreate() {
        super.onCreate()
        CookieManager.getInstance().setAcceptCookie(true)
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
    }
}
