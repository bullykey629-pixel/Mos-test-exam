package com.mosttest.app.data

data class ExamQuestion(
    val id: String,
    val number: Int,
    val section: String,
    val questionText: String,
    val options: List<String>,
    val correctOptionIndex: Int,
    val explanation: String,
    val difficulty: String
)

data class ExamPaper(
    val id: String = "paper-${System.currentTimeMillis()}",
    val title: String,
    val examCategory: String,
    val subject: String,
    val language: String,
    val suggestedDurationMinutes: Int,
    val marksPerQuestion: Double,
    val negativeMarking: Double,
    val summaryNote: String,
    val source: String = "generated",
    val createdAt: String = "",
    val questions: List<ExamQuestion>
)

data class ExamPreset(
    val id: String,
    val name: String,
    val category: String,
    val subjects: List<String>,
    val defaultQuestionCount: Int = 15,
    val durationMinutes: Int = 15,
    val marksPerQuestion: Double = 2.0,
    val negativeMarking: Double = 0.5,
    val description: String = ""
)

data class StateExamOption(
    val id: String,
    val examName: String,
    val shortLabel: String,
    val subjects: String,
    val marksPerQuestion: Double,
    val negativeMarking: Double
)

data class StateJobGroup(
    val stateCode: String,
    val stateName: String,
    val stateNameHi: String,
    val region: String,
    val exams: List<StateExamOption>
)

data class LiveLeaderboardEntry(
    val id: String,
    val candidateName: String,
    val score: Double,
    val maxScore: Double,
    val accuracyPercent: Int,
    val timeTakenSeconds: Int,
    val submittedAt: String = ""
)

data class LiveExamRoom(
    val id: String,
    val examName: String,
    val category: String,
    val subject: String,
    val questionCount: Int,
    val durationMinutes: Int,
    val status: String,
    val startTime: String = "09:00",
    val endTime: String = "23:00",
    val startTimeLabel: String = "09:00 AM",
    val endTimeLabel: String = "11:00 PM",
    val daysOfWeek: List<Int> = listOf(0, 1, 2, 3, 4, 5, 6),
    val scheduleLabel: String = "Daily",
    val strictTimetable: Boolean = true,
    val marksPerQuestion: Double = 2.0,
    val negativeMarking: Double = 0.5,
    val activeLearners: Int = 128,
    val totalSubmissions: Int = 0,
    val leaderboard: List<LiveLeaderboardEntry> = emptyList()
) {
    fun computeIstStatus(istDay: Int, istMinutes: Int): String {
        if (!strictTimetable) return "LIVE"
        val days = daysOfWeek.ifEmpty { listOf(0, 1, 2, 3, 4, 5, 6) }
        if (!days.contains(istDay)) return "UPCOMING"
        val startMin = NotificationHelper.parseHHMMToMinutes(startTime) ?: return status.uppercase()
        val endMin = NotificationHelper.parseHHMMToMinutes(endTime) ?: return status.uppercase()
        return when {
            endMin > startMin -> when {
                istMinutes in startMin until endMin -> "LIVE"
                istMinutes < startMin -> "UPCOMING"
                else -> "ENDED"
            }
            endMin < startMin -> {
                if (istMinutes >= startMin || istMinutes < endMin) "LIVE" else "UPCOMING"
            }
            else -> "LIVE"
        }
    }

    fun countdownLabel(computedStatus: String, istDay: Int, istMinutes: Int): String {
        if (!strictTimetable) return "Open anytime"
        val days = daysOfWeek.ifEmpty { listOf(0, 1, 2, 3, 4, 5, 6) }
        val startMin = NotificationHelper.parseHHMMToMinutes(startTime) ?: return scheduleLabel
        val endMin = NotificationHelper.parseHHMMToMinutes(endTime) ?: return scheduleLabel
        return when (computedStatus) {
            "LIVE" -> {
                val remaining = when {
                    endMin > startMin -> endMin - istMinutes
                    istMinutes >= startMin -> 24 * 60 - istMinutes + endMin
                    else -> endMin - istMinutes
                }
                "Ends in ${NotificationHelper.formatMinutesGap(remaining)}"
            }
            "UPCOMING" -> {
                if (days.contains(istDay) && startMin > istMinutes) {
                    "Starts in ${NotificationHelper.formatMinutesGap(startMin - istMinutes)}"
                } else {
                    "Scheduled $scheduleLabel"
                }
            }
            else -> "Next slot $startTimeLabel IST"
        }
    }
}

data class NotificationLogItem(
    val id: String,
    val roomId: String? = null,
    val title: String,
    val message: String,
    val timeWindow: String,
    val category: String,
    val kind: String = "live",
    val read: Boolean = false
)

data class LiveHubSnapshot(
    val rooms: List<LiveExamRoom>,
    val onlineUsers: Int
)

data class ScheduledTestSlot(
    val id: String,
    val startTime: String,
    val endTime: String,
    val subject: String,
    val examName: String,
    val questionCount: Int = 15,
    val language: String = "bilingual",
    val bookTitle: String = "",
    val chapterTitle: String = "",
    val notifyEnabled: Boolean = true,
    val completedDateKey: String = ""
)

data class BookChapter(
    val chapterNumber: Int,
    val title: String,
    val keyTopics: String,
    val completed: Boolean = false,
    val lastScorePercent: Int? = null
)

data class BookPlan(
    val id: String,
    val bookTitle: String,
    val subject: String,
    val examTarget: String,
    val language: String = "bilingual",
    val activeChapterIndex: Int = 0,
    val chapters: List<BookChapter>
)

data class TestResultSummary(
    val id: String = "attempt-${System.currentTimeMillis()}",
    val paper: ExamPaper,
    val answers: Map<Int, Int>,
    val correctCount: Int,
    val wrongCount: Int,
    val skippedCount: Int,
    val netScore: Double,
    val maxScore: Double,
    val accuracyPercent: Int,
    val timeTakenSeconds: Int,
    val submittedAt: String = "",
    val liveRank: Int? = null
)

data class SavedAttemptRecord(
    val id: String,
    val paperId: String,
    val paperTitle: String,
    val examCategory: String,
    val netScore: Double,
    val maxScore: Double,
    val correctCount: Int,
    val wrongCount: Int,
    val skippedCount: Int,
    val accuracyPercent: Int,
    val timeTakenSeconds: Int,
    val submittedAt: String
)

data class SignedInAccount(
    val displayName: String,
    val email: String,
    val idToken: String = "",
    val firebaseIdToken: String = "",
    val firebaseRefreshToken: String = "",
    val firebaseUid: String = "",
    val isGuest: Boolean = false
)

enum class ExamLanguage(val apiValue: String, val label: String) {
    BILINGUAL("bilingual", "Bilingual"),
    ENGLISH("english", "English"),
    HINDI("hindi", "हिन्दी")
}

enum class MainNavTab(val shortLabel: String, val topBarTitle: String) {
    HOME("Home", "Mock Test"),
    LIVE("Live", "Live Rank Tests"),
    SCHEDULE("Schedule", "Daily Timetable"),
    SCANNER("Scan", "Paper Scanner"),
    PAPERS("Papers", "My Saved Papers")
}

data class SubscriptionPlanOption(
    val id: String,
    val title: String,
    val priceLabel: String,
    val amountInr: Int,
    val durationDays: Int,
    val subtitle: String,
    val badge: String = ""
)

data class ActiveSubscription(
    val planId: String,
    val planTitle: String,
    val paymentMethod: String,
    val upiId: String = "",
    val activatedAtMillis: Long,
    val expiresAtMillis: Long,
    val isAutopayTrial: Boolean = false
) {
    fun isActive(nowMillis: Long = System.currentTimeMillis()): Boolean = expiresAtMillis > nowMillis
    fun daysLeft(nowMillis: Long = System.currentTimeMillis()): Int =
        (((expiresAtMillis - nowMillis).coerceAtLeast(0L)) / 86_400_000L).toInt().coerceAtLeast(0)
}

data class SubscriptionPaymentEntry(
    val id: String,
    val planTitle: String,
    val amountInr: Int,
    val method: String,
    val dateLabel: String
)

data class RazorpayOrderInfo(
    val orderId: String,
    val amount: Int,
    val currency: String,
    val keyId: String,
    val planName: String,
    val description: String
)

data class RazorpayVerifiedPayment(
    val paymentId: String,
    val orderId: String,
    val planId: String,
    val purpose: String,
    val amountInr: Int,
    val methodLabel: String,
    val vpa: String
)

