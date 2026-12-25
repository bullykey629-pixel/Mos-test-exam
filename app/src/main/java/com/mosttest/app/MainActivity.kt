package com.mosttest.app

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.mutableStateOf
import com.mosttest.app.data.NotificationHelper
import com.mosttest.app.ui.MostTestApp
import com.mosttest.app.ui.MostTestTheme
import com.razorpay.Checkout
import com.razorpay.PaymentData
import com.razorpay.PaymentResultWithDataListener

object RazorpayCheckoutBridge {
    var onSuccess: ((orderId: String, paymentId: String, signature: String) -> Unit)? = null
    var onError: ((code: Int, message: String) -> Unit)? = null

    fun clear() {
        onSuccess = null
        onError = null
    }
}

class MainActivity : ComponentActivity(), PaymentResultWithDataListener {
    private val deepLinkTabState = mutableStateOf<String?>(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        NotificationHelper.ensureChannel(applicationContext)
        deepLinkTabState.value = intent?.getStringExtra(NotificationHelper.EXTRA_TARGET_TAB)
        try {
            Checkout.preload(applicationContext)
        } catch (_: Exception) {
            // Safe ignore if Play Services WebView initializes lazily
        }
        enableEdgeToEdge()
        setContent {
            MostTestTheme {
                MostTestApp(
                    requestedTabName = deepLinkTabState.value,
                    onConsumeRequestedTab = { deepLinkTabState.value = null }
                )
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        val tab = intent.getStringExtra(NotificationHelper.EXTRA_TARGET_TAB)
        if (!tab.isNullOrBlank()) {
            deepLinkTabState.value = tab
        }
    }

    override fun onPaymentSuccess(razorpayPaymentId: String?, paymentData: PaymentData?) {
        val dataJson = paymentData?.data
        val paymentId = razorpayPaymentId
            ?: paymentData?.paymentId
            ?: dataJson?.optString("razorpay_payment_id")
            .orEmpty()
        val orderId = paymentData?.orderId
            ?: dataJson?.optString("razorpay_order_id")
            .orEmpty()
        val signature = paymentData?.signature
            ?: dataJson?.optString("razorpay_signature")
            .orEmpty()
        val cb = RazorpayCheckoutBridge.onSuccess
        RazorpayCheckoutBridge.clear()
        cb?.invoke(orderId, paymentId, signature)
    }

    override fun onPaymentError(errorCode: Int, response: String?, paymentData: PaymentData?) {
        val msg = when {
            !response.isNullOrBlank() -> response
            errorCode == Checkout.PAYMENT_CANCELED -> "Razorpay payment was cancelled before completion."
            errorCode == Checkout.NETWORK_ERROR -> "Network error during Razorpay checkout. Please check internet connection."
            else -> "Razorpay payment could not be completed (code $errorCode)."
        }
        val cb = RazorpayCheckoutBridge.onError
        RazorpayCheckoutBridge.clear()
        cb?.invoke(errorCode, msg)
    }
}
