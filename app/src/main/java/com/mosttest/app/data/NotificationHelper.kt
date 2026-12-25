package com.mosttest.app.data

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.mosttest.app.MainActivity
import com.mosttest.app.R
import org.json.JSONArray
import java.util.Calendar
import java.util.TimeZone

object NotificationHelper {

    const val CHANNEL_LIVE_ALERTS = "mock_test_live_alerts_v1"
    const val EXTRA_TARGET_TAB = "extra_target_tab"
    const val EXTRA_ROOM_ID = "extra_room_id"
    private const val PREFS_ALERTS = "mosttest_alerts_state_v1"
    private const val KEY_FIRED_KEYS = "fired_keys_json"
    private const val KEY_SCHEDULED_CODES = "scheduled_alarm_codes_json"

    fun ensureChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
            if (nm.getNotificationChannel(CHANNEL_LIVE_ALERTS) != null) return

            val soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
            val attrs = AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build()

            val channel = NotificationChannel(
                CHANNEL_LIVE_ALERTS,
                "Live Exam & Timetable Alerts",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Instant heads-up alerts when Live Tests open or daily scheduled tests start."
                enableLights(true)
                enableVibration(true)
                vibrationPattern = longArrayOf(0L, 180L, 120L, 220L)
                setSound(soundUri, attrs)
            }
            nm.createNotificationChannel(channel)
        }
    }

    fun hasNotificationPermission(context: Context): Boolean {
        val osGranted = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) ==
                PackageManager.PERMISSION_GRANTED
        } else {
            true
        }
        return osGranted && NotificationManagerCompat.from(context).areNotificationsEnabled()
    }

    fun showLiveNotification(
        context: Context,
        idKey: String,
        title: String,
        message: String,
        targetTab: String = "LIVE",
        roomId: String? = null
    ) {
        ensureChannel(context)
        if (!hasNotificationPermission(context)) return

        val intent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra(EXTRA_TARGET_TAB, targetTab)
            if (!roomId.isNullOrBlank()) {
                putExtra(EXTRA_ROOM_ID, roomId)
            }
        }
        val notifId = (idKey.hashCode() and 0x7FFFFFFF).coerceAtLeast(100)
        val pendingFlags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        val pendingIntent = PendingIntent.getActivity(context, notifId, intent, pendingFlags)

        val builder = NotificationCompat.Builder(context, CHANNEL_LIVE_ALERTS)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(message)
            .setStyle(NotificationCompat.BigTextStyle().bigText(message))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setAutoCancel(true)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setContentIntent(pendingIntent)

        try {
            NotificationManagerCompat.from(context).notify(notifId, builder.build())
        } catch (_: SecurityException) {
            // Permission revoked mid-flight
        }
    }

    fun getIstClockSnapshot(): IstClockSnapshot {
        val tz = TimeZone.getTimeZone("Asia/Kolkata")
        val cal = Calendar.getInstance(tz)
        val hour24 = cal.get(Calendar.HOUR_OF_DAY)
        val minute = cal.get(Calendar.MINUTE)
        val second = cal.get(Calendar.SECOND)
        val calDow = cal.get(Calendar.DAY_OF_WEEK) // Sun=1..Sat=7
        val jsDow = (calDow - 1).coerceIn(0, 6) // 0=Sun..6=Sat

        val dayNames = arrayOf("Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat")
        val monthNames = arrayOf("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")
        val dateLabel = "${dayNames[jsDow]}, ${"%02d".format(cal.get(Calendar.DAY_OF_MONTH))} ${monthNames[cal.get(Calendar.MONTH).coerceIn(0, 11)]}"
        val dateKey = "%04d-%02d-%02d".format(cal.get(Calendar.YEAR), cal.get(Calendar.MONTH) + 1, cal.get(Calendar.DAY_OF_MONTH))

        val period = if (hour24 >= 12) "PM" else "AM"
        val h12 = if (hour24 % 12 == 0) 12 else hour24 % 12
        val clock12 = "%02d:%02d:%02d %s".format(h12, minute, second, period)
        val hhmm24 = "%02d:%02d".format(hour24, minute)

        return IstClockSnapshot(
            dayOfWeek = jsDow,
            minutesOfDay = hour24 * 60 + minute,
            dateLabel = dateLabel,
            dateKey = dateKey,
            clock12 = clock12,
            hhmm24 = hhmm24
        )
    }

    fun parseHHMMToMinutes(hhmm: String): Int? {
        val m = Regex("^(\\d{1,2}):(\\d{2})$").find(hhmm.trim()) ?: return null
        val h = m.groupValues[1].toIntOrNull() ?: return null
        val min = m.groupValues[2].toIntOrNull() ?: return null
        if (h !in 0..23 || min !in 0..59) return null
        return h * 60 + min
    }

    fun addMinutesHHMM(baseMinutes: Int, addMinutes: Int): String {
        val wrapped = ((baseMinutes + addMinutes) % (24 * 60) + (24 * 60)) % (24 * 60)
        return "%02d:%02d".format(wrapped / 60, wrapped % 60)
    }

    fun formatMinutesGap(minutes: Int): String {
        val safe = minutes.coerceAtLeast(1)
        val h = safe / 60
        val m = safe % 60
        return when {
            h > 0 && m > 0 -> "${h}h ${m}m"
            h > 0 -> "${h}h"
            else -> "${m}m"
        }
    }

    fun hasAlreadyFiredToday(context: Context, key: String): Boolean {
        val prefs = context.getSharedPreferences(PREFS_ALERTS, Context.MODE_PRIVATE)
        val arr = try {
            JSONArray(prefs.getString(KEY_FIRED_KEYS, "[]") ?: "[]")
        } catch (_: Exception) {
            JSONArray()
        }
        for (i in 0 until arr.length()) {
            if (arr.optString(i) == key) return true
        }
        return false
    }

    fun markFiredToday(context: Context, key: String) {
        val prefs = context.getSharedPreferences(PREFS_ALERTS, Context.MODE_PRIVATE)
        val today = getIstClockSnapshot().dateKey
        val arr = try {
            JSONArray(prefs.getString(KEY_FIRED_KEYS, "[]") ?: "[]")
        } catch (_: Exception) {
            JSONArray()
        }
        val kept = mutableListOf<String>()
        for (i in 0 until arr.length()) {
            val v = arr.optString(i)
            if (v.contains(today) && v != key) {
                kept.add(v)
            }
        }
        kept.add(key)
        prefs.edit().putString(KEY_FIRED_KEYS, JSONArray(kept.takeLast(80)).toString()).apply()
    }

    fun clearFiredAlertForRoom(context: Context, roomId: String) {
        val prefs = context.getSharedPreferences(PREFS_ALERTS, Context.MODE_PRIVATE)
        val arr = try {
            JSONArray(prefs.getString(KEY_FIRED_KEYS, "[]") ?: "[]")
        } catch (_: Exception) {
            JSONArray()
        }
        val kept = mutableListOf<String>()
        for (i in 0 until arr.length()) {
            val v = arr.optString(i)
            if (!v.contains(roomId)) {
                kept.add(v)
            }
        }
        prefs.edit().putString(KEY_FIRED_KEYS, JSONArray(kept).toString()).apply()
    }

    private fun computeNextIstTriggerMillis(
        hhmm: String,
        daysOfWeek: List<Int> = listOf(0, 1, 2, 3, 4, 5, 6)
    ): Long? {
        val totalMin = parseHHMMToMinutes(hhmm) ?: return null
        val targetHour = totalMin / 60
        val targetMinute = totalMin % 60
        val tz = TimeZone.getTimeZone("Asia/Kolkata")
        val nowMillis = System.currentTimeMillis()
        val allowedDays = if (daysOfWeek.isEmpty()) listOf(0, 1, 2, 3, 4, 5, 6) else daysOfWeek

        for (dayOffset in 0..7) {
            val candidate = Calendar.getInstance(tz).apply {
                timeInMillis = nowMillis
                add(Calendar.DAY_OF_YEAR, dayOffset)
                set(Calendar.HOUR_OF_DAY, targetHour)
                set(Calendar.MINUTE, targetMinute)
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
            }
            val dow = (candidate.get(Calendar.DAY_OF_WEEK) - 1).coerceIn(0, 6)
            if (allowedDays.contains(dow) && candidate.timeInMillis > nowMillis + 2_000L) {
                return candidate.timeInMillis
            }
        }
        return null
    }

    fun syncExamAlarms(
        context: Context,
        notificationsEnabled: Boolean,
        liveRooms: List<LiveExamRoom>,
        notifiedRoomIds: Set<String>,
        scheduleSlots: List<ScheduledTestSlot>
    ) {
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
        val prefs = context.getSharedPreferences(PREFS_ALERTS, Context.MODE_PRIVATE)

        // Cancel previously registered alarms first
        val prevCodes = try {
            JSONArray(prefs.getString(KEY_SCHEDULED_CODES, "[]") ?: "[]")
        } catch (_: Exception) {
            JSONArray()
        }
        val cancelFlags = PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
        for (i in 0 until prevCodes.length()) {
            val code = prevCodes.optInt(i, -1)
            if (code >= 0) {
                val cancelIntent = Intent(context, ExamAlertReceiver::class.java)
                val pi = PendingIntent.getBroadcast(context, code, cancelIntent, cancelFlags)
                if (pi != null) {
                    alarmManager.cancel(pi)
                    pi.cancel()
                }
            }
        }

        if (!notificationsEnabled || !hasNotificationPermission(context)) {
            prefs.edit().putString(KEY_SCHEDULED_CODES, "[]").apply()
            return
        }

        val scheduledCodes = mutableListOf<Int>()
        val updateFlags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE

        fun scheduleSingle(
            codeSeed: String,
            triggerAtMillis: Long,
            baseKey: String,
            title: String,
            message: String,
            targetTab: String,
            roomId: String?,
            kind: String
        ) {
            val requestCode = (codeSeed.hashCode() and 0x7FFFFFFF).coerceAtLeast(1000)
            val intent = Intent(context, ExamAlertReceiver::class.java).apply {
                putExtra(ExamAlertReceiver.EXTRA_ALERT_BASE_KEY, baseKey)
                putExtra(ExamAlertReceiver.EXTRA_TITLE, title)
                putExtra(ExamAlertReceiver.EXTRA_MESSAGE, message)
                putExtra(ExamAlertReceiver.EXTRA_TARGET_TAB, targetTab)
                putExtra(ExamAlertReceiver.EXTRA_ROOM_ID, roomId ?: "")
                putExtra(ExamAlertReceiver.EXTRA_KIND, kind)
            }
            val pi = PendingIntent.getBroadcast(context, requestCode, intent, updateFlags)
            try {
                val canExact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarmManager.canScheduleExactAlarms()
                if (canExact) {
                    alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi)
                } else {
                    alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi)
                }
                scheduledCodes.add(requestCode)
            } catch (_: SecurityException) {
                try {
                    alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi)
                    scheduledCodes.add(requestCode)
                } catch (_: Exception) {
                    // Ignore OS alarm quota restrictions
                }
            }
        }

        liveRooms
            .filter { it.id in notifiedRoomIds }
            .forEach { room ->
                val triggerMillis = computeNextIstTriggerMillis(room.startTime, room.daysOfWeek)
                if (triggerMillis != null) {
                    scheduleSingle(
                        codeSeed = "alarm-live-${room.id}",
                        triggerAtMillis = triggerMillis,
                        baseKey = "room-live-${room.id}",
                        title = "LIVE NOW: ${room.examName}",
                        message = "${room.subject} · ${room.questionCount} Qs (${room.startTimeLabel}–${room.endTimeLabel} IST) abhi LIVE shuru ho gaya hai!",
                        targetTab = "LIVE",
                        roomId = room.id,
                        kind = "live"
                    )
                }
            }

        scheduleSlots
            .filter { it.notifyEnabled }
            .forEach { slot ->
                val triggerMillis = computeNextIstTriggerMillis(slot.startTime)
                if (triggerMillis != null) {
                    scheduleSingle(
                        codeSeed = "alarm-slot-${slot.id}",
                        triggerAtMillis = triggerMillis,
                        baseKey = "slot-live-${slot.id}",
                        title = "Scheduled Test Live: ${slot.subject}",
                        message = "${slot.examName} (${slot.startTime}–${slot.endTime} IST) ab shuru ho gaya hai.",
                        targetTab = "SCHEDULE",
                        roomId = null,
                        kind = "schedule"
                    )
                }
            }

        prefs.edit().putString(KEY_SCHEDULED_CODES, JSONArray(scheduledCodes).toString()).apply()
    }
}

data class IstClockSnapshot(
    val dayOfWeek: Int,
    val minutesOfDay: Int,
    val dateLabel: String,
    val dateKey: String,
    val clock12: String,
    val hhmm24: String
)
