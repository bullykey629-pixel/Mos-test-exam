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
    val title: String,
    val examCategory: String,
    val subject: String,
    val language: String,
    val suggestedDurationMinutes: Int,
    val marksPerQuestion: Double,
    val negativeMarking: Double,
    val summaryNote: String,
    val questions: List<ExamQuestion>
)

data class ExamPreset(
    val name: String,
    val category: String,
    val subject: String,
    val level: String,
    val marksPerQuestion: Double = 2.0,
    val negativeMarking: Double = 0.5
)

data class LiveExamRoom(
    val id: String,
    val examName: String,
    val category: String,
    val subject: String,
    val questionCount: Int,
    val durationMinutes: Int,
    val status: String
)

data class TestResultSummary(
    val paper: ExamPaper,
    val answers: Map<Int, Int>,
    val correctCount: Int,
    val wrongCount: Int,
    val skippedCount: Int,
    val netScore: Double,
    val maxScore: Double,
    val accuracyPercent: Int,
    val timeTakenSeconds: Int
)

data class SignedInAccount(
    val displayName: String,
    val email: String,
    val idToken: String
)

enum class ExamLanguage(val apiValue: String, val label: String) {
    BILINGUAL("bilingual", "Bilingual"),
    ENGLISH("english", "English"),
    HINDI("hindi", "हिन्दी")
}
