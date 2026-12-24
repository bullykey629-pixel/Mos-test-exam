package com.mosttest.app.data

import com.mosttest.app.BuildConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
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

    suspend fun fetchLiveRooms(): List<LiveExamRoom> = withContext(Dispatchers.IO) {
        if (!hasRemoteServer()) return@withContext LocalFallbackBank.defaultLiveRooms()
        try {
            val req = Request.Builder()
                .url("$baseUrl/api/live-exams")
                .get()
                .header("Accept", "application/json")
                .build()

            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@withContext LocalFallbackBank.defaultLiveRooms()
                val arr = JSONObject(res.body?.string().orEmpty()).optJSONArray("rooms")
                    ?: return@withContext LocalFallbackBank.defaultLiveRooms()
                val list = mutableListOf<LiveExamRoom>()
                for (i in 0 until arr.length()) {
                    val obj = arr.optJSONObject(i) ?: continue
                    list.add(
                        LiveExamRoom(
                            id = obj.optString("id", "live-$i"),
                            examName = obj.optString("examName", "Live Mock Test"),
                            category = obj.optString("category", "All Exams"),
                            subject = obj.optString("subject", "Full Syllabus"),
                            questionCount = obj.optInt("questionCount", 25),
                            durationMinutes = obj.optInt("durationMinutes", 30),
                            status = obj.optString("status", "live").uppercase(),
                            startTimeLabel = obj.optString("startTimeLabel", "09:00 AM"),
                            endTimeLabel = obj.optString("endTimeLabel", "11:00 PM"),
                            marksPerQuestion = obj.optDouble("marksPerQuestion", 2.0),
                            negativeMarking = obj.optDouble("negativeMarking", 0.5),
                            activeLearners = obj.optInt("activeCandidates", obj.optInt("participantCount", 120 + i * 35))
                        )
                    )
                }
                if (list.isNotEmpty()) list else LocalFallbackBank.defaultLiveRooms()
            }
        } catch (_: Exception) {
            LocalFallbackBank.defaultLiveRooms()
        }
    }

    suspend fun startLiveRoom(room: LiveExamRoom, language: ExamLanguage): ExamPaper =
        withContext(Dispatchers.IO) {
            if (!hasRemoteServer()) {
                return@withContext LocalFallbackBank.generatePaper(
                    room.examName, room.category, room.questionCount, language, room.subject, room.marksPerQuestion, room.negativeMarking
                )
            }
            try {
                val payload = JSONObject()
                    .put("questionCount", room.questionCount)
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
                    if (parsed.questions.isNotEmpty()) parsed
                    else LocalFallbackBank.generatePaper(room.examName, room.category, room.questionCount, language, room.subject, room.marksPerQuestion, room.negativeMarking)
                }
            } catch (_: Exception) {
                LocalFallbackBank.generatePaper(room.examName, room.category, room.questionCount, language, room.subject, room.marksPerQuestion, room.negativeMarking)
            }
        }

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
