package com.mosttest.app.data

import com.mosttest.app.BuildConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import org.json.JSONArray
import org.json.JSONObject
import java.net.URLEncoder
import java.util.concurrent.TimeUnit

class MostTestApi {

    private val jsonType = "application/json; charset=utf-8".toMediaType()
    private val baseUrl: String = BuildConfig.API_BASE_URL.trim().trimEnd('/')

    private val client = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(90, TimeUnit.SECONDS)
        .writeTimeout(30, TimeUnit.SECONDS)
        .build()

    fun hasRemoteServer(): Boolean = baseUrl.startsWith("https://") || baseUrl.startsWith("http://")

    suspend fun generateExam(
        examName: String,
        category: String,
        subject: String,
        questionCount: Int,
        language: ExamLanguage,
        difficulty: String = "exam-level",
        marksPerQuestion: Double = 2.0,
        negativeMarking: Double = 0.5
    ): ExamPaper = withContext(Dispatchers.IO) {
        if (!hasRemoteServer()) {
            return@withContext LocalFallbackBank.generatePaper(
                examName = examName,
                category = category,
                questionCount = questionCount,
                language = language,
                subject = subject,
                marksPerQuestion = marksPerQuestion,
                negativeMarking = negativeMarking
            )
        }
        try {
            val payload = JSONObject()
                .put("examName", examName)
                .put("category", category)
                .put("subject", subject)
                .put("difficulty", difficulty)
                .put("questionCount", questionCount)
                .put("language", language.apiValue)
                .put("marksPerQuestion", marksPerQuestion)
                .put("negativeMarking", negativeMarking)

            val req = Request.Builder()
                .url("$baseUrl/api/generate-exam")
                .post(payload.toString().toRequestBody(jsonType))
                .header("Accept", "application/json")
                .build()

            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) throw IllegalStateException("HTTP ${res.code}")
                val body = res.body?.string().orEmpty()
                val paperObj = JSONObject(body).optJSONObject("paper")
                    ?: throw IllegalStateException("Missing paper payload")
                val parsed = parsePaper(paperObj)
                if (parsed.questions.isNotEmpty()) parsed
                else LocalFallbackBank.generatePaper(examName, category, questionCount, language, subject, marksPerQuestion, negativeMarking)
            }
        } catch (_: Exception) {
            LocalFallbackBank.generatePaper(examName, category, questionCount, language, subject, marksPerQuestion, negativeMarking)
        }
    }

    suspend fun scanPaper(
        rawText: String,
        examHint: String,
        imageBase64: String?,
        imageMimeType: String?,
        language: ExamLanguage
    ): ExamPaper = withContext(Dispatchers.IO) {
        if (!hasRemoteServer()) {
            return@withContext LocalFallbackBank.parseRawTextFallback(rawText, examHint, language)
        }
        try {
            val payload = JSONObject()
                .put("rawText", rawText)
                .put("examHint", examHint)
                .put("language", language.apiValue)

            if (!imageBase64.isNullOrBlank() && !imageMimeType.isNullOrBlank()) {
                val filesArr = JSONArray().put(
                    JSONObject()
                        .put("data", imageBase64)
                        .put("mimeType", imageMimeType)
                        .put("name", "scanned_paper.jpg")
                )
                payload.put("files", filesArr)
            }

            val req = Request.Builder()
                .url("$baseUrl/api/scan-paper")
                .post(payload.toString().toRequestBody(jsonType))
                .header("Accept", "application/json")
                .build()

            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) throw IllegalStateException("HTTP ${res.code}")
                val body = res.body?.string().orEmpty()
                val paperObj = JSONObject(body).optJSONObject("paper")
                    ?: throw IllegalStateException("Missing paper payload")
                val parsed = parsePaper(paperObj)
                if (parsed.questions.isNotEmpty()) parsed
                else LocalFallbackBank.parseRawTextFallback(rawText, examHint, language)
            }
        } catch (_: Exception) {
            LocalFallbackBank.parseRawTextFallback(rawText, examHint, language)
        }
    }

    suspend fun explainQuestion(
        question: ExamQuestion,
        userSelectedIndex: Int?,
        language: ExamLanguage
    ): String = withContext(Dispatchers.IO) {
        if (!hasRemoteServer()) return@withContext question.explanation
        try {
            val payload = JSONObject()
                .put("questionText", question.questionText)
                .put("options", JSONArray(question.options))
                .put("correctOptionIndex", question.correctOptionIndex)
                .put("language", language.apiValue)
            if (userSelectedIndex != null) {
                payload.put("userSelectedIndex", userSelectedIndex)
            }
            val req = Request.Builder()
                .url("$baseUrl/api/explain-question")
                .post(payload.toString().toRequestBody(jsonType))
                .header("Accept", "application/json")
                .build()

            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@withContext question.explanation
                JSONObject(res.body?.string().orEmpty()).optString("explanation").ifBlank { question.explanation }
            }
        } catch (_: Exception) {
            question.explanation
        }
    }

    suspend fun fetchLiveHubSnapshot(): LiveHubSnapshot = withContext(Dispatchers.IO) {
        if (!hasRemoteServer()) {
            return@withContext LiveHubSnapshot(LocalFallbackBank.defaultLiveRooms(), 184)
        }
        try {
            val req = Request.Builder()
                .url("$baseUrl/api/live-exams?_t=${System.currentTimeMillis()}")
                .get()
                .header("Accept", "application/json")
                .build()

            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) {
                    return@withContext LiveHubSnapshot(LocalFallbackBank.defaultLiveRooms(), 184)
                }
                val root = JSONObject(res.body?.string().orEmpty())
                val arr = root.optJSONArray("rooms")
                    ?: return@withContext LiveHubSnapshot(LocalFallbackBank.defaultLiveRooms(), 184)
                val list = mutableListOf<LiveExamRoom>()
                for (i in 0 until arr.length()) {
                    val obj = arr.optJSONObject(i) ?: continue
                    list.add(parseLiveRoom(obj, i))
                }
                val rooms = if (list.isNotEmpty()) list else LocalFallbackBank.defaultLiveRooms()
                val online = root.optInt("onlineUsers", 1).coerceAtLeast(1)
                LiveHubSnapshot(rooms, online)
            }
        } catch (_: Exception) {
            LiveHubSnapshot(LocalFallbackBank.defaultLiveRooms(), 184)
        }
    }

    suspend fun fetchLiveRooms(): List<LiveExamRoom> = fetchLiveHubSnapshot().rooms

    suspend fun startLiveRoom(room: LiveExamRoom, language: ExamLanguage): ExamPaper =
        withContext(Dispatchers.IO) {
            val liveCount = room.questionCount.coerceAtLeast(100)
            if (!hasRemoteServer() || room.id.startsWith("live-local-")) {
                return@withContext generateExam(
                    examName = room.examName,
                    category = room.category,
                    subject = room.subject,
                    questionCount = liveCount,
                    language = language,
                    marksPerQuestion = room.marksPerQuestion,
                    negativeMarking = room.negativeMarking
                )
            }
            try {
                val payload = JSONObject()
                    .put("questionCount", liveCount)
                    .put("language", language.apiValue)
                val req = Request.Builder()
                    .url("$baseUrl/api/live-exams/${room.id}/start")
                    .post(payload.toString().toRequestBody(jsonType))
                    .header("Accept", "application/json")
                    .build()

                client.newCall(req).execute().use { res ->
                    if (!res.isSuccessful) throw IllegalStateException("HTTP ${res.code}")
                    val paperObj = JSONObject(res.body?.string().orEmpty()).optJSONObject("paper")
                        ?: throw IllegalStateException("Missing paper")
                    val parsed = parsePaper(paperObj)
                    if (parsed.questions.size >= liveCount) parsed
                    else LocalFallbackBank.generatePaper(room.examName, room.category, liveCount, language, room.subject, room.marksPerQuestion, room.negativeMarking)
                }
            } catch (_: Exception) {
                LocalFallbackBank.generatePaper(room.examName, room.category, liveCount, language, room.subject, room.marksPerQuestion, room.negativeMarking)
            }
        }

    suspend fun createAndBroadcastLiveRoom(
        examName: String,
        category: String,
        subject: String,
        language: ExamLanguage,
        questionCount: Int,
        durationMinutes: Int,
        startTime: String,
        endTime: String,
        daysOfWeek: List<Int> = listOf(0, 1, 2, 3, 4, 5, 6),
        strictTimetable: Boolean,
        createdBy: String,
        marksPerQuestion: Double = 2.0,
        negativeMarking: Double = 0.5
    ): Result<Pair<LiveExamRoom, NotificationLogItem?>> = withContext(Dispatchers.IO) {
        val safeLiveCount = questionCount.coerceAtLeast(100)
        val safeDuration = durationMinutes.coerceAtLeast(90)
        val localRoom = LiveExamRoom(
            id = "live-local-${System.currentTimeMillis()}",
            examName = examName,
            category = category.ifBlank { "Custom" },
            subject = subject.ifBlank { "Full Syllabus" },
            questionCount = safeLiveCount,
            durationMinutes = safeDuration,
            status = "LIVE",
            startTime = startTime,
            endTime = endTime,
            startTimeLabel = "LIVE NOW",
            endTimeLabel = endTime,
            daysOfWeek = daysOfWeek,
            scheduleLabel = "Daily",
            strictTimetable = strictTimetable,
            marksPerQuestion = marksPerQuestion,
            negativeMarking = negativeMarking,
            activeLearners = 1
        )
        if (!hasRemoteServer()) {
            return@withContext Result.success(localRoom to null)
        }
        try {
            val payload = JSONObject()
                .put("examName", examName)
                .put("category", category.ifBlank { "Custom" })
                .put("subject", subject.ifBlank { "Full Syllabus" })
                .put("language", language.apiValue)
                .put("questionCount", safeLiveCount)
                .put("durationMinutes", safeDuration)
                .put("marksPerQuestion", marksPerQuestion)
                .put("negativeMarking", negativeMarking)
                .put("startTime", startTime)
                .put("endTime", endTime)
                .put("daysOfWeek", JSONArray(daysOfWeek))
                .put("strictTimetable", strictTimetable)
                .put("createdBy", createdBy.ifBlank { "Mock Test Host" })

            val req = Request.Builder()
                .url("$baseUrl/api/live-exams/broadcast")
                .post(payload.toString().toRequestBody(jsonType))
                .header("Accept", "application/json")
                .build()

            client.newCall(req).execute().use { res ->
                val raw = res.body?.string().orEmpty()
                val obj = try { JSONObject(raw) } catch (_: Exception) { JSONObject() }
                if (!res.isSuccessful) {
                    return@withContext Result.failure(
                        IllegalStateException(obj.optString("error").ifBlank { "Failed to launch live room (HTTP ${res.code})" })
                    )
                }
                val roomObj = obj.optJSONObject("room")
                val notifObj = obj.optJSONObject("notification")
                val parsedRoom = if (roomObj != null) parseLiveRoom(roomObj, 0) else localRoom
                val parsedNotif = notifObj?.let { parseLiveNotification(it) }
                Result.success(parsedRoom to parsedNotif)
            }
        } catch (_: Exception) {
            Result.success(localRoom to null)
        }
    }

    suspend fun updateLiveRoomTimetable(
        roomId: String,
        startTime: String,
        endTime: String,
        daysOfWeek: List<Int>,
        strictTimetable: Boolean
    ): Result<LiveExamRoom> = withContext(Dispatchers.IO) {
        if (!hasRemoteServer()) {
            return@withContext Result.failure(IllegalStateException("Server URL is not configured."))
        }
        try {
            val payload = JSONObject()
                .put("startTime", startTime)
                .put("endTime", endTime)
                .put("daysOfWeek", JSONArray(daysOfWeek))
                .put("strictTimetable", strictTimetable)

            val req = Request.Builder()
                .url("$baseUrl/api/live-exams/$roomId/timetable")
                .put(payload.toString().toRequestBody(jsonType))
                .header("Accept", "application/json")
                .build()

            client.newCall(req).execute().use { res ->
                val raw = res.body?.string().orEmpty()
                val obj = try { JSONObject(raw) } catch (_: Exception) { JSONObject() }
                if (!res.isSuccessful) {
                    return@withContext Result.failure(
                        IllegalStateException(obj.optString("error").ifBlank { "Failed to update timetable (HTTP ${res.code})" })
                    )
                }
                val roomObj = obj.optJSONObject("room")
                    ?: return@withContext Result.failure(IllegalStateException("Invalid room response"))
                Result.success(parseLiveRoom(roomObj, 0))
            }
        } catch (e: Exception) {
            Result.failure(IllegalStateException(e.localizedMessage ?: "Network error updating timetable."))
        }
    }

    suspend fun broadcastLiveRoomAlert(roomId: String): Result<NotificationLogItem> =
        withContext(Dispatchers.IO) {
            if (!hasRemoteServer()) {
                return@withContext Result.failure(IllegalStateException("Server URL is not configured."))
            }
            try {
                val req = Request.Builder()
                    .url("$baseUrl/api/live-exams/$roomId/notify")
                    .post("{}".toRequestBody(jsonType))
                    .header("Accept", "application/json")
                    .build()

                client.newCall(req).execute().use { res ->
                    val raw = res.body?.string().orEmpty()
                    val obj = try { JSONObject(raw) } catch (_: Exception) { JSONObject() }
                    if (!res.isSuccessful) {
                        return@withContext Result.failure(
                            IllegalStateException(obj.optString("error").ifBlank { "Failed to send alert (HTTP ${res.code})" })
                        )
                    }
                    val notifObj = obj.optJSONObject("notification")
                        ?: return@withContext Result.failure(IllegalStateException("No notification payload"))
                    Result.success(parseLiveNotification(notifObj))
                }
            } catch (e: Exception) {
                Result.failure(IllegalStateException(e.localizedMessage ?: "Network error sending alert."))
            }
        }

    fun connectLiveWebSocket(
        onInit: (rooms: List<LiveExamRoom>, onlineUsers: Int) -> Unit,
        onRoomUpdated: (LiveExamRoom) -> Unit,
        onLeaderboardUpdated: (roomId: String, leaderboard: List<LiveLeaderboardEntry>, totalSubmissions: Int) -> Unit,
        onPresenceUpdate: (onlineUsers: Int) -> Unit,
        onNotification: (NotificationLogItem) -> Unit,
        onConnectionChanged: (Boolean) -> Unit
    ): WebSocket? {
        if (!hasRemoteServer()) return null
        val wsBase = baseUrl
            .replaceFirst("https://", "wss://")
            .replaceFirst("http://", "ws://")
        val req = Request.Builder()
            .url("$wsBase/ws/live-exams")
            .build()

        return client.newWebSocket(req, object : WebSocketListener() {
            override fun onOpen(webSocket: WebSocket, response: Response) {
                onConnectionChanged(true)
            }

            override fun onMessage(webSocket: WebSocket, text: String) {
                try {
                    val msg = JSONObject(text)
                    when (msg.optString("type")) {
                        "live:init" -> {
                            val arr = msg.optJSONArray("rooms") ?: JSONArray()
                            val list = (0 until arr.length()).mapNotNull { i ->
                                arr.optJSONObject(i)?.let { parseLiveRoom(it, i) }
                            }
                            onInit(list, msg.optInt("onlineUsers", 1).coerceAtLeast(1))
                        }
                        "presence:update" -> {
                            onPresenceUpdate(msg.optInt("onlineUsers", 1).coerceAtLeast(1))
                        }
                        "live:room_updated" -> {
                            msg.optJSONObject("room")?.let { onRoomUpdated(parseLiveRoom(it, 0)) }
                        }
                        "live:leaderboard_updated" -> {
                            val roomId = msg.optString("roomId")
                            if (roomId.isNotBlank()) {
                                val board = parseLeaderboard(msg.optJSONArray("leaderboard"))
                                val totalSub = msg.optInt("totalSubmissions", board.size)
                                onLeaderboardUpdated(roomId, board, totalSub)
                            }
                        }
                        "live:notification" -> {
                            msg.optJSONObject("notification")?.let {
                                onNotification(parseLiveNotification(it))
                            }
                        }
                    }
                } catch (_: Exception) {
                    // Ignore malformed WebSocket frames
                }
            }

            override fun onClosing(webSocket: WebSocket, code: Int, reason: String) {
                onConnectionChanged(false)
            }

            override fun onClosed(webSocket: WebSocket, code: Int, reason: String) {
                onConnectionChanged(false)
            }

            override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
                onConnectionChanged(false)
            }
        })
    }

    private fun parseLiveRoom(obj: JSONObject, index: Int): LiveExamRoom {
        val daysArr = obj.optJSONArray("daysOfWeek")
        val days = if (daysArr != null && daysArr.length() > 0) {
            (0 until daysArr.length()).map { daysArr.optInt(it) }.distinct().sorted()
        } else {
            listOf(0, 1, 2, 3, 4, 5, 6)
        }
        return LiveExamRoom(
            id = obj.optString("id", "live-$index"),
            examName = obj.optString("examName", "Live Mock Test"),
            category = obj.optString("category", "All Exams"),
            subject = obj.optString("subject", "Full Syllabus"),
            questionCount = obj.optInt("questionCount", 100).coerceAtLeast(100),
            durationMinutes = obj.optInt("durationMinutes", 90).coerceAtLeast(60),
            status = obj.optString("status", "live").uppercase(),
            startTime = obj.optString("startTime", "09:00"),
            endTime = obj.optString("endTime", "23:00"),
            startTimeLabel = obj.optString("startTimeLabel", "09:00 AM"),
            endTimeLabel = obj.optString("endTimeLabel", "11:00 PM"),
            daysOfWeek = days,
            scheduleLabel = obj.optString("scheduleLabel", "Daily"),
            strictTimetable = obj.optBoolean("strictTimetable", true),
            marksPerQuestion = obj.optDouble("marksPerQuestion", 2.0),
            negativeMarking = obj.optDouble("negativeMarking", 0.5),
            activeLearners = obj.optInt("activeCandidates", obj.optInt("participantCount", 120 + index * 35)),
            totalSubmissions = obj.optInt("totalSubmissions", 0),
            leaderboard = parseLeaderboard(obj.optJSONArray("leaderboard"))
        )
    }

    private fun parseLeaderboard(arr: JSONArray?): List<LiveLeaderboardEntry> {
        if (arr == null) return emptyList()
        return (0 until arr.length()).mapNotNull { idx ->
            val e = arr.optJSONObject(idx) ?: return@mapNotNull null
            LiveLeaderboardEntry(
                id = e.optString("id", "lb-$idx"),
                candidateName = e.optString("candidateName", "Student"),
                score = e.optDouble("score", 0.0),
                maxScore = e.optDouble("maxScore", 0.0),
                accuracyPercent = e.optInt("accuracyPercent", 0),
                timeTakenSeconds = e.optInt("timeTakenSeconds", 0),
                submittedAt = e.optString("submittedAt", "")
            )
        }
    }

    private fun parseLiveNotification(obj: JSONObject): NotificationLogItem =
        NotificationLogItem(
            id = obj.optString("id", "notif-${System.currentTimeMillis()}"),
            roomId = obj.optString("roomId").takeIf { it.isNotBlank() },
            title = obj.optString("title", "Live Test Alert"),
            message = obj.optString("message", "A live exam is open now!"),
            timeWindow = obj.optString("timeWindow", "Live Now"),
            category = obj.optString("category", "Live Exam"),
            kind = "live",
            read = false
        )

    suspend fun submitLiveResult(
        roomId: String,
        candidateName: String,
        score: Double,
        maxScore: Double,
        accuracyPercent: Int,
        timeTakenSeconds: Int
    ): Int? = withContext(Dispatchers.IO) {
        if (!hasRemoteServer()) return@withContext null
        try {
            val payload = JSONObject()
                .put("candidateName", candidateName.ifBlank { "Student" })
                .put("score", score)
                .put("maxScore", maxScore)
                .put("accuracyPercent", accuracyPercent)
                .put("timeTakenSeconds", timeTakenSeconds)
            val req = Request.Builder()
                .url("$baseUrl/api/live-exams/$roomId/submit")
                .post(payload.toString().toRequestBody(jsonType))
                .header("Accept", "application/json")
                .build()
            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@withContext null
                val rank = JSONObject(res.body?.string().orEmpty()).optInt("rank", -1)
                if (rank > 0) rank else null
            }
        } catch (_: Exception) {
            null
        }
    }

    suspend fun exchangeGoogleTokenForFirebase(googleIdToken: String): Triple<String, String, String>? =
        withContext(Dispatchers.IO) {
            val apiKey = BuildConfig.FIREBASE_WEB_API_KEY.trim()
            if (apiKey.isBlank() || googleIdToken.isBlank()) return@withContext null
            try {
                val encodedToken = URLEncoder.encode(googleIdToken, "UTF-8")
                val payload = JSONObject()
                    .put("postBody", "id_token=$encodedToken&providerId=google.com")
                    .put("requestUri", "http://localhost")
                    .put("returnIdpCredential", true)
                    .put("returnSecureToken", true)
                val req = Request.Builder()
                    .url("https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=${URLEncoder.encode(apiKey, "UTF-8")}")
                    .post(payload.toString().toRequestBody(jsonType))
                    .header("Accept", "application/json")
                    .build()
                client.newCall(req).execute().use { res ->
                    if (!res.isSuccessful) return@withContext null
                    val obj = JSONObject(res.body?.string().orEmpty())
                    val idToken = obj.optString("idToken")
                    val refreshToken = obj.optString("refreshToken")
                    val localId = obj.optString("localId")
                    if (idToken.isNotBlank() && localId.isNotBlank()) Triple(idToken, refreshToken, localId) else null
                }
            } catch (_: Exception) {
                null
            }
        }

    suspend fun refreshFirebaseToken(refreshToken: String): Pair<String, String>? =
        withContext(Dispatchers.IO) {
            val apiKey = BuildConfig.FIREBASE_WEB_API_KEY.trim()
            if (apiKey.isBlank() || refreshToken.isBlank()) return@withContext null
            try {
                val formType = "application/x-www-form-urlencoded; charset=utf-8".toMediaType()
                val formBody = "grant_type=refresh_token&refresh_token=${URLEncoder.encode(refreshToken, "UTF-8")}"
                val req = Request.Builder()
                    .url("https://securetoken.googleapis.com/v1/token?key=${URLEncoder.encode(apiKey, "UTF-8")}")
                    .post(formBody.toRequestBody(formType))
                    .header("Accept", "application/json")
                    .build()
                client.newCall(req).execute().use { res ->
                    if (!res.isSuccessful) return@withContext null
                    val obj = JSONObject(res.body?.string().orEmpty())
                    val newIdToken = obj.optString("id_token")
                    val newRefreshToken = obj.optString("refresh_token").ifBlank { refreshToken }
                    if (newIdToken.isNotBlank()) Pair(newIdToken, newRefreshToken) else null
                }
            } catch (_: Exception) {
                null
            }
        }

    suspend fun createRazorpayOrder(
        firebaseIdToken: String,
        purpose: String,
        upiId: String
    ): Result<RazorpayOrderInfo> = withContext(Dispatchers.IO) {
        if (!hasRemoteServer()) {
            return@withContext Result.failure(IllegalStateException("Payment server URL is not configured."))
        }
        try {
            val payload = JSONObject()
                .put("purpose", purpose)
                .put("upiId", upiId)
            val req = Request.Builder()
                .url("$baseUrl/api/payments/razorpay/create-order")
                .post(payload.toString().toRequestBody(jsonType))
                .header("Accept", "application/json")
                .header("Authorization", "Bearer $firebaseIdToken")
                .build()
            client.newCall(req).execute().use { res ->
                val raw = res.body?.string().orEmpty()
                val obj = try { JSONObject(raw) } catch (_: Exception) { JSONObject() }
                if (!res.isSuccessful) {
                    val errMsg = obj.optString("error").ifBlank { "Order creation failed (HTTP ${res.code})." }
                    return@withContext Result.failure(IllegalStateException(errMsg))
                }
                val orderId = obj.optString("orderId")
                val keyId = obj.optString("keyId")
                if (orderId.isBlank() || keyId.isBlank()) {
                    return@withContext Result.failure(IllegalStateException("Invalid Razorpay order response from server."))
                }
                Result.success(
                    RazorpayOrderInfo(
                        orderId = orderId,
                        amount = obj.optInt("amount", 0),
                        currency = obj.optString("currency", "INR"),
                        keyId = keyId,
                        planName = obj.optString("planName", "Mock Test Pass"),
                        description = obj.optString("description", "Unlimited CBT exam mock tests")
                    )
                )
            }
        } catch (e: Exception) {
            Result.failure(IllegalStateException(e.localizedMessage ?: "Network error while creating Razorpay order."))
        }
    }

    suspend fun verifyRazorpayPayment(
        firebaseIdToken: String,
        orderId: String,
        paymentId: String,
        signature: String,
        purpose: String
    ): Result<RazorpayVerifiedPayment> = withContext(Dispatchers.IO) {
        if (!hasRemoteServer()) {
            return@withContext Result.failure(IllegalStateException("Payment server URL is not configured."))
        }
        try {
            val payload = JSONObject()
                .put("razorpay_order_id", orderId)
                .put("razorpay_payment_id", paymentId)
                .put("razorpay_signature", signature)
                .put("purpose", purpose)
            val req = Request.Builder()
                .url("$baseUrl/api/payments/razorpay/verify")
                .post(payload.toString().toRequestBody(jsonType))
                .header("Accept", "application/json")
                .header("Authorization", "Bearer $firebaseIdToken")
                .build()
            client.newCall(req).execute().use { res ->
                val raw = res.body?.string().orEmpty()
                val obj = try { JSONObject(raw) } catch (_: Exception) { JSONObject() }
                if (!res.isSuccessful || !obj.optBoolean("verified", false)) {
                    val errMsg = obj.optString("error").ifBlank { "Payment verification failed (HTTP ${res.code})." }
                    return@withContext Result.failure(IllegalStateException(errMsg))
                }
                Result.success(
                    RazorpayVerifiedPayment(
                        paymentId = obj.optString("paymentId", paymentId),
                        orderId = obj.optString("orderId", orderId),
                        planId = obj.optString("planId", purpose),
                        purpose = obj.optString("purpose", purpose),
                        amountInr = obj.optInt("amountInr", 0),
                        methodLabel = obj.optString("methodLabel", "Razorpay"),
                        vpa = obj.optString("vpa", "")
                    )
                )
            }
        } catch (e: Exception) {
            Result.failure(IllegalStateException(e.localizedMessage ?: "Network error while verifying Razorpay payment."))
        }
    }

    private fun parsePaper(obj: JSONObject): ExamPaper {
        val qArr = obj.optJSONArray("questions") ?: JSONArray()
        val questions = mutableListOf<ExamQuestion>()
        for (i in 0 until qArr.length()) {
            val q = qArr.optJSONObject(i) ?: continue
            val optsArr = q.optJSONArray("options") ?: JSONArray()
            val opts = mutableListOf<String>()
            for (j in 0 until optsArr.length()) {
                opts.add(optsArr.optString(j, "Option ${j + 1}"))
            }
            while (opts.size < 4) opts.add("Option ${('A' + opts.size)}")
            questions.add(
                ExamQuestion(
                    id = q.optString("id", "q-${i + 1}"),
                    number = q.optInt("number", i + 1),
                    section = q.optString("section", "General"),
                    questionText = q.optString("questionText", ""),
                    options = opts.take(4),
                    correctOptionIndex = q.optInt("correctOptionIndex", 0).coerceIn(0, 3),
                    explanation = q.optString("explanation", ""),
                    difficulty = q.optString("difficulty", "Moderate")
                )
            )
        }
        return ExamPaper(
            id = obj.optString("id", "api-${System.currentTimeMillis()}"),
            title = obj.optString("title", "Mock Test"),
            examCategory = obj.optString("examCategory", "General"),
            subject = obj.optString("subject", "Full Syllabus"),
            language = obj.optString("language", "Bilingual"),
            suggestedDurationMinutes = obj.optInt("suggestedDurationMinutes", 30).coerceAtLeast(5),
            marksPerQuestion = obj.optDouble("marksPerQuestion", 2.0),
            negativeMarking = obj.optDouble("negativeMarking", 0.5),
            summaryNote = obj.optString("summaryNote", ""),
            source = "generated",
            questions = questions
        )
    }
}
