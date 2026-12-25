package com.mosttest.app.data

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

class LocalStorage(context: Context) {
    private val prefs = context.getSharedPreferences("mosttest_app_store_v1", Context.MODE_PRIVATE)

    fun loadFreeTestsUsed(): Int = prefs.getInt(KEY_FREE_TESTS_USED, 0)

    fun incrementFreeTestsUsed(): Int {
        val next = loadFreeTestsUsed() + 1
        prefs.edit().putInt(KEY_FREE_TESTS_USED, next).apply()
        return next
    }

    fun loadCandidateName(): String = prefs.getString(KEY_CANDIDATE_NAME, "Student") ?: "Student"

    fun saveCandidateName(name: String) {
        prefs.edit().putString(KEY_CANDIDATE_NAME, name.trim().ifEmpty { "Student" }).apply()
    }

    fun loadNotificationsEnabled(): Boolean = prefs.getBoolean(KEY_NOTIFICATIONS_ENABLED, true)

    fun saveNotificationsEnabled(enabled: Boolean) {
        prefs.edit().putBoolean(KEY_NOTIFICATIONS_ENABLED, enabled).apply()
    }

    fun loadNotifiedLiveRoomIds(): Set<String> {
        val raw = prefs.getString(KEY_NOTIFIED_LIVE_ROOMS, null) ?: return emptySet()
        return try {
            val arr = JSONArray(raw)
            (0 until arr.length())
                .mapNotNull { i -> arr.optString(i).takeIf { it.isNotBlank() } }
                .toSet()
        } catch (_: Exception) {
            emptySet()
        }
    }

    fun saveNotifiedLiveRoomIds(ids: Set<String>) {
        val arr = JSONArray()
        ids.filter { it.isNotBlank() }.forEach { arr.put(it) }
        prefs.edit().putString(KEY_NOTIFIED_LIVE_ROOMS, arr.toString()).apply()
    }

    fun loadSavedUser(): SignedInAccount? {
        val email = prefs.getString(KEY_USER_EMAIL, null) ?: return null
        val name = prefs.getString(KEY_USER_NAME, "Student") ?: "Student"
        val isGuest = prefs.getBoolean(KEY_USER_GUEST, false)
        val idToken = prefs.getString(KEY_USER_GOOGLE_TOKEN, "").orEmpty()
        val firebaseIdToken = prefs.getString(KEY_USER_FB_TOKEN, "").orEmpty()
        val firebaseRefreshToken = prefs.getString(KEY_USER_FB_REFRESH, "").orEmpty()
        val firebaseUid = prefs.getString(KEY_USER_FB_UID, "").orEmpty()
        return SignedInAccount(
            displayName = name,
            email = email,
            idToken = idToken,
            firebaseIdToken = firebaseIdToken,
            firebaseRefreshToken = firebaseRefreshToken,
            firebaseUid = firebaseUid,
            isGuest = isGuest
        )
    }

    fun saveUser(account: SignedInAccount?) {
        val editor = prefs.edit()
        if (account == null) {
            editor.remove(KEY_USER_EMAIL)
                .remove(KEY_USER_NAME)
                .remove(KEY_USER_GUEST)
                .remove(KEY_USER_GOOGLE_TOKEN)
                .remove(KEY_USER_FB_TOKEN)
                .remove(KEY_USER_FB_REFRESH)
                .remove(KEY_USER_FB_UID)
        } else {
            editor.putString(KEY_USER_EMAIL, account.email)
                .putString(KEY_USER_NAME, account.displayName)
                .putBoolean(KEY_USER_GUEST, account.isGuest)
                .putString(KEY_USER_GOOGLE_TOKEN, account.idToken)
                .putString(KEY_USER_FB_TOKEN, account.firebaseIdToken)
                .putString(KEY_USER_FB_REFRESH, account.firebaseRefreshToken)
                .putString(KEY_USER_FB_UID, account.firebaseUid)
        }
        editor.apply()
    }

    fun loadAttempts(): List<SavedAttemptRecord> {
        val raw = prefs.getString(KEY_ATTEMPTS, null) ?: return emptyList()
        return try {
            val arr = JSONArray(raw)
            (0 until arr.length()).mapNotNull { i ->
                val o = arr.optJSONObject(i) ?: return@mapNotNull null
                SavedAttemptRecord(
                    id = o.optString("id"),
                    paperId = o.optString("paperId"),
                    paperTitle = o.optString("paperTitle"),
                    examCategory = o.optString("examCategory"),
                    netScore = o.optDouble("netScore", 0.0),
                    maxScore = o.optDouble("maxScore", 0.0),
                    correctCount = o.optInt("correctCount", 0),
                    wrongCount = o.optInt("wrongCount", 0),
                    skippedCount = o.optInt("skippedCount", 0),
                    accuracyPercent = o.optInt("accuracyPercent", 0),
                    timeTakenSeconds = o.optInt("timeTakenSeconds", 0),
                    submittedAt = o.optString("submittedAt")
                )
            }
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun saveAttempt(summary: TestResultSummary): List<SavedAttemptRecord> {
        val current = loadAttempts().toMutableList()
        val record = SavedAttemptRecord(
            id = summary.id,
            paperId = summary.paper.id,
            paperTitle = summary.paper.title,
            examCategory = summary.paper.examCategory,
            netScore = summary.netScore,
            maxScore = summary.maxScore,
            correctCount = summary.correctCount,
            wrongCount = summary.wrongCount,
            skippedCount = summary.skippedCount,
            accuracyPercent = summary.accuracyPercent,
            timeTakenSeconds = summary.timeTakenSeconds,
            submittedAt = summary.submittedAt.ifBlank { "Just now" }
        )
        current.add(0, record)
        val trimmed = current.take(40)
        val arr = JSONArray()
        trimmed.forEach { a ->
            arr.put(
                JSONObject()
                    .put("id", a.id)
                    .put("paperId", a.paperId)
                    .put("paperTitle", a.paperTitle)
                    .put("examCategory", a.examCategory)
                    .put("netScore", a.netScore)
                    .put("maxScore", a.maxScore)
                    .put("correctCount", a.correctCount)
                    .put("wrongCount", a.wrongCount)
                    .put("skippedCount", a.skippedCount)
                    .put("accuracyPercent", a.accuracyPercent)
                    .put("timeTakenSeconds", a.timeTakenSeconds)
                    .put("submittedAt", a.submittedAt)
            )
        }
        prefs.edit().putString(KEY_ATTEMPTS, arr.toString()).apply()
        return trimmed
    }

    fun clearAttempts() {
        prefs.edit().remove(KEY_ATTEMPTS).apply()
    }

    fun loadSavedPaperTitles(): List<ExamPaper> {
        val raw = prefs.getString(KEY_SAVED_PAPERS, null) ?: return emptyList()
        return try {
            val arr = JSONArray(raw)
            (0 until arr.length()).mapNotNull { i ->
                val o = arr.optJSONObject(i) ?: return@mapNotNull null
                val qArr = o.optJSONArray("questions") ?: JSONArray()
                val qs = (0 until qArr.length()).mapNotNull { qi ->
                    val qo = qArr.optJSONObject(qi) ?: return@mapNotNull null
                    val optsArr = qo.optJSONArray("options") ?: JSONArray()
                    val opts = (0 until optsArr.length()).map { oi -> optsArr.optString(oi) }
                    ExamQuestion(
                        id = qo.optString("id"),
                        number = qo.optInt("number", qi + 1),
                        section = qo.optString("section", "General"),
                        questionText = qo.optString("questionText"),
                        options = opts,
                        correctOptionIndex = qo.optInt("correctOptionIndex", 0),
                        explanation = qo.optString("explanation"),
                        difficulty = qo.optString("difficulty", "Moderate")
                    )
                }
                ExamPaper(
                    id = o.optString("id"),
                    title = o.optString("title"),
                    examCategory = o.optString("examCategory"),
                    subject = o.optString("subject"),
                    language = o.optString("language"),
                    suggestedDurationMinutes = o.optInt("suggestedDurationMinutes", 15),
                    marksPerQuestion = o.optDouble("marksPerQuestion", 2.0),
                    negativeMarking = o.optDouble("negativeMarking", 0.5),
                    summaryNote = o.optString("summaryNote"),
                    source = o.optString("source", "generated"),
                    createdAt = o.optString("createdAt"),
                    questions = qs
                )
            }
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun savePaper(paper: ExamPaper): List<ExamPaper> {
        val current = loadSavedPaperTitles().filter { it.id != paper.id }.toMutableList()
        current.add(0, paper)
        val trimmed = current.take(20)
        persistPapers(trimmed)
        return trimmed
    }

    fun deletePaper(paperId: String): List<ExamPaper> {
        val next = loadSavedPaperTitles().filter { it.id != paperId }
        persistPapers(next)
        return next
    }

    private fun persistPapers(list: List<ExamPaper>) {
        val arr = JSONArray()
        list.forEach { p ->
            val qArr = JSONArray()
            p.questions.forEach { q ->
                qArr.put(
                    JSONObject()
                        .put("id", q.id)
                        .put("number", q.number)
                        .put("section", q.section)
                        .put("questionText", q.questionText)
                        .put("options", JSONArray(q.options))
                        .put("correctOptionIndex", q.correctOptionIndex)
                        .put("explanation", q.explanation)
                        .put("difficulty", q.difficulty)
                )
            }
            arr.put(
                JSONObject()
                    .put("id", p.id)
                    .put("title", p.title)
                    .put("examCategory", p.examCategory)
                    .put("subject", p.subject)
                    .put("language", p.language)
                    .put("suggestedDurationMinutes", p.suggestedDurationMinutes)
                    .put("marksPerQuestion", p.marksPerQuestion)
                    .put("negativeMarking", p.negativeMarking)
                    .put("summaryNote", p.summaryNote)
                    .put("source", p.source)
                    .put("createdAt", p.createdAt)
                    .put("questions", qArr)
            )
        }
        prefs.edit().putString(KEY_SAVED_PAPERS, arr.toString()).apply()
    }

    fun loadSubscription(): ActiveSubscription? {
        val raw = prefs.getString(KEY_SUBSCRIPTION, null) ?: return null
        return try {
            val o = JSONObject(raw)
            ActiveSubscription(
                planId = o.optString("planId"),
                planTitle = o.optString("planTitle"),
                paymentMethod = o.optString("paymentMethod", "UPI"),
                upiId = o.optString("upiId", ""),
                activatedAtMillis = o.optLong("activatedAtMillis", 0L),
                expiresAtMillis = o.optLong("expiresAtMillis", 0L),
                isAutopayTrial = o.optBoolean("isAutopayTrial", false)
            )
        } catch (_: Exception) {
            null
        }
    }

    fun saveSubscription(sub: ActiveSubscription?) {
        if (sub == null) {
            prefs.edit().remove(KEY_SUBSCRIPTION).apply()
            return
        }
        val o = JSONObject()
            .put("planId", sub.planId)
            .put("planTitle", sub.planTitle)
            .put("paymentMethod", sub.paymentMethod)
            .put("upiId", sub.upiId)
            .put("activatedAtMillis", sub.activatedAtMillis)
            .put("expiresAtMillis", sub.expiresAtMillis)
            .put("isAutopayTrial", sub.isAutopayTrial)
        prefs.edit().putString(KEY_SUBSCRIPTION, o.toString()).apply()
    }

    fun loadPayments(): List<SubscriptionPaymentEntry> {
        val raw = prefs.getString(KEY_PAYMENTS, null) ?: return emptyList()
        return try {
            val arr = JSONArray(raw)
            (0 until arr.length()).mapNotNull { i ->
                val o = arr.optJSONObject(i) ?: return@mapNotNull null
                SubscriptionPaymentEntry(
                    id = o.optString("id"),
                    planTitle = o.optString("planTitle"),
                    amountInr = o.optInt("amountInr", 0),
                    method = o.optString("method", "UPI"),
                    dateLabel = o.optString("dateLabel", "")
                )
            }
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun recordPayment(entry: SubscriptionPaymentEntry): List<SubscriptionPaymentEntry> {
        val next = (listOf(entry) + loadPayments()).take(20)
        val arr = JSONArray()
        next.forEach { p ->
            arr.put(
                JSONObject()
                    .put("id", p.id)
                    .put("planTitle", p.planTitle)
                    .put("amountInr", p.amountInr)
                    .put("method", p.method)
                    .put("dateLabel", p.dateLabel)
            )
        }
        prefs.edit().putString(KEY_PAYMENTS, arr.toString()).apply()
        return next
    }

    fun loadSchedule(): List<ScheduledTestSlot>? {
        val raw = prefs.getString(KEY_SCHEDULE, null) ?: return null
        return try {
            val arr = JSONArray(raw)
            (0 until arr.length()).mapNotNull { i ->
                val o = arr.optJSONObject(i) ?: return@mapNotNull null
                ScheduledTestSlot(
                    id = o.optString("id"),
                    startTime = o.optString("startTime", "08:00"),
                    endTime = o.optString("endTime", "09:00"),
                    subject = o.optString("subject"),
                    examName = o.optString("examName"),
                    questionCount = o.optInt("questionCount", 15),
                    language = o.optString("language", "bilingual"),
                    bookTitle = o.optString("bookTitle", ""),
                    chapterTitle = o.optString("chapterTitle", ""),
                    notifyEnabled = o.optBoolean("notifyEnabled", true),
                    completedDateKey = o.optString("completedDateKey", "")
                )
            }
        } catch (_: Exception) {
            null
        }
    }

    fun saveSchedule(slots: List<ScheduledTestSlot>) {
        val arr = JSONArray()
        slots.forEach { s ->
            arr.put(
                JSONObject()
                    .put("id", s.id)
                    .put("startTime", s.startTime)
                    .put("endTime", s.endTime)
                    .put("subject", s.subject)
                    .put("examName", s.examName)
                    .put("questionCount", s.questionCount)
                    .put("language", s.language)
                    .put("bookTitle", s.bookTitle)
                    .put("chapterTitle", s.chapterTitle)
                    .put("notifyEnabled", s.notifyEnabled)
                    .put("completedDateKey", s.completedDateKey)
            )
        }
        prefs.edit().putString(KEY_SCHEDULE, arr.toString()).apply()
    }

    companion object {
        private const val KEY_FREE_TESTS_USED = "free_tests_used"
        private const val KEY_CANDIDATE_NAME = "candidate_name"
        private const val KEY_USER_EMAIL = "user_email"
        private const val KEY_USER_NAME = "user_name"
        private const val KEY_USER_GUEST = "user_guest"
        private const val KEY_USER_GOOGLE_TOKEN = "user_google_id_token"
        private const val KEY_USER_FB_TOKEN = "user_firebase_id_token"
        private const val KEY_USER_FB_REFRESH = "user_firebase_refresh_token"
        private const val KEY_USER_FB_UID = "user_firebase_uid"
        private const val KEY_ATTEMPTS = "attempts_json"
        private const val KEY_SAVED_PAPERS = "saved_papers_json"
        private const val KEY_SUBSCRIPTION = "subscription_json"
        private const val KEY_PAYMENTS = "payments_json"
        private const val KEY_SCHEDULE = "schedule_json"
        private const val KEY_NOTIFICATIONS_ENABLED = "notifications_enabled"
        private const val KEY_NOTIFIED_LIVE_ROOMS = "notified_live_rooms_json"
    }
}

