package com.mosttest.app.data

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class ExamAlertReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val roomId = intent.getStringExtra(EXTRA_ROOM_ID).orEmpty()
        val kind = intent.getStringExtra(EXTRA_KIND).orEmpty().ifBlank { "live" }
        val baseKey = intent.getStringExtra(EXTRA_ALERT_BASE_KEY).orEmpty()
        val title = intent.getStringExtra(EXTRA_TITLE).orEmpty().ifBlank { "Live Exam Open" }
        val message = intent.getStringExtra(EXTRA_MESSAGE).orEmpty().ifBlank {
            "Aapka selected exam ab LIVE shuru ho gaya hai. Tap to join!"
        }
        val targetTab = intent.getStringExtra(EXTRA_TARGET_TAB).orEmpty().ifBlank { "LIVE" }

        val ist = NotificationHelper.getIstClockSnapshot()
        val todayKey = "$baseKey-${ist.dateKey}"

        if (!NotificationHelper.hasNotificationPermission(context)) return
        if (NotificationHelper.hasAlreadyFiredToday(context, todayKey)) return

        NotificationHelper.markFiredToday(context, todayKey)
        NotificationHelper.showLiveNotification(
            context = context,
            idKey = todayKey,
            title = title,
            message = message,
            targetTab = targetTab,
            roomId = roomId.ifBlank { null }
        )
    }

    companion object {
        const val EXTRA_ALERT_BASE_KEY = "extra_alert_base_key"
        const val EXTRA_TITLE = "extra_alert_title"
        const val EXTRA_MESSAGE = "extra_alert_message"
        const val EXTRA_TARGET_TAB = "extra_alert_target_tab"
        const val EXTRA_ROOM_ID = "extra_alert_room_id"
        const val EXTRA_KIND = "extra_alert_kind"
    }
}
