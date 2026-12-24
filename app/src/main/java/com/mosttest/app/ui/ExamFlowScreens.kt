package com.mosttest.app.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Cancel
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Flag
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Timer
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mosttest.app.data.ExamLanguage
import com.mosttest.app.data.ExamPaper
import com.mosttest.app.data.MostTestApi
import com.mosttest.app.data.TestResultSummary
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.roundToInt

@Composable
fun CbtExamRunnerScreen(
    paper: ExamPaper,
    onExit: () -> Unit,
    onSubmit: (TestResultSummary) -> Unit
) {
    val totalSeconds = (paper.suggestedDurationMinutes * 60).coerceAtLeast(60)
    var remainingSeconds by remember { mutableIntStateOf(totalSeconds) }
    var currentIndex by remember { mutableIntStateOf(0) }
    val answers = remember { mutableStateMapOf<Int, Int>() }
    val markedForReview = remember { mutableStateMapOf<Int, Boolean>() }
    var showSubmitDialog by remember { mutableStateOf(false) }

    fun finishTest() {
        var correct = 0
        var wrong = 0
        var skipped = 0
        paper.questions.forEachIndexed { idx, q ->
            val pick = answers[idx]
            when {
                pick == null -> skipped++
                pick == q.correctOptionIndex -> correct++
                else -> wrong++
            }
        }
        val net = (correct * paper.marksPerQuestion) - (wrong * paper.negativeMarking)
        val maxScore = paper.questions.size * paper.marksPerQuestion
        val attempted = correct + wrong
        val accuracy = if (attempted > 0) ((correct * 100.0) / attempted).roundToInt() else 0
        onSubmit(
            TestResultSummary(
                paper = paper,
                answers = answers.toMap(),
                correctCount = correct,
                wrongCount = wrong,
                skippedCount = skipped,
                netScore = net,
                maxScore = maxScore,
                accuracyPercent = accuracy,
                timeTakenSeconds = (totalSeconds - remainingSeconds).coerceAtLeast(1)
            )
        )
    }

    LaunchedEffect(Unit) {
        while (remainingSeconds > 0) {
            delay(1000)
            remainingSeconds -= 1
        }
        finishTest()
    }

    val currentQ = paper.questions.getOrNull(currentIndex) ?: return
    val mins = remainingSeconds / 60
    val secs = remainingSeconds % 60
    val timerText = "%02d:%02d".format(mins, secs)

    if (showSubmitDialog) {
        AlertDialog(
            onDismissRequest = { showSubmitDialog = false },
            containerColor = Color.White,
            title = { Text("Submit CBT Test?", fontWeight = FontWeight.Bold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text("Answered: ${answers.size} / ${paper.questions.size}", color = BrandEmerald, fontWeight = FontWeight.SemiBold)
                    Text("Unanswered: ${paper.questions.size - answers.size}", color = TextMuted)
                    Text("Marked for review: ${markedForReview.values.count { it }}", color = BrandAmber)
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        showSubmitDialog = false
                        finishTest()
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = BrandEmerald)
                ) { Text("Submit Now") }
            },
            dismissButton = {
                TextButton(onClick = { showSubmitDialog = false }) { Text("Continue Test") }
            }
        )
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(SurfaceBg)
    ) {
        // Dark Navy CBT Exam Top Header
        Surface(color = BrandNavy, modifier = Modifier.fillMaxWidth()) {
            Row(
                modifier = Modifier
                    .statusBarsPadding()
                    .fillMaxWidth()
                    .height(58.dp)
                    .padding(horizontal = 6.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(onClick = onExit) {
                    Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Exit", tint = Color.White)
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = paper.title,
                        color = Color.White,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Bold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Text(
                        text = "+${paper.marksPerQuestion} / -${paper.negativeMarking} · ${paper.language}",
                        color = TextSubtle,
                        fontSize = 11.sp
                    )
                }
                Surface(
                    color = if (remainingSeconds < 120) BrandRed else BrandSlate,
                    shape = RoundedCornerShape(8.dp),
                    modifier = Modifier.padding(end = 8.dp)
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        Icon(Icons.Rounded.Timer, contentDescription = null, tint = Color.White, modifier = Modifier.size(15.dp))
                        Text(timerText, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                    }
                }
            }
        }

        LinearProgressIndicator(
            progress = { (currentIndex + 1).toFloat() / paper.questions.size.toFloat() },
            color = BrandBlue,
            trackColor = BorderSoft,
            modifier = Modifier.fillMaxWidth()
        )

        // Question Palette Strip
        Surface(color = Color.White, modifier = Modifier.fillMaxWidth()) {
            Column {
                LazyRow(
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 9.dp),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    itemsIndexed(paper.questions) { idx, _ ->
                        val isCurrent = idx == currentIndex
                        val isAnswered = answers.containsKey(idx)
                        val isMarked = markedForReview[idx] == true
                        val bg = when {
                            isCurrent -> BrandBlue
                            isMarked -> BrandAmberBright
                            isAnswered -> BrandEmeraldBright
                            else -> SurfaceBg
                        }
                        val fg = if (isCurrent || isMarked || isAnswered) Color.White else TextPrimary
                        Box(
                            modifier = Modifier
                                .size(34.dp)
                                .clip(CircleShape)
                                .background(bg)
                                .clickable { currentIndex = idx },
                            contentAlignment = Alignment.Center
                        ) {
                            Text("${idx + 1}", color = fg, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                        }
                    }
                }
                HorizontalDivider(color = BorderSoft)
            }
        }

        LazyColumn(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(16.dp),
                    border = BorderStroke(1.dp, BorderSoft),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text("Q${currentIndex + 1} of ${paper.questions.size} · ${currentQ.section}", color = BrandBlue, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                            Text(currentQ.difficulty, color = TextMuted, fontSize = 11.sp)
                        }
                        Text(currentQ.questionText, fontSize = 16.sp, lineHeight = 23.sp, color = TextPrimary, fontWeight = FontWeight.Medium)
                    }
                }
            }

            itemsIndexed(currentQ.options) { optIdx, optText ->
                val selected = answers[currentIndex] == optIdx
                val letter = ('A' + optIdx).toString()
                Card(
                    shape = RoundedCornerShape(12.dp),
                    colors = CardDefaults.cardColors(containerColor = if (selected) BrandBlueTint else Color.White),
                    border = BorderStroke(if (selected) 2.dp else 1.dp, if (selected) BrandBlue else BorderSoft),
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { answers[currentIndex] = optIdx }
                ) {
                    Row(
                        modifier = Modifier.padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Box(
                            modifier = Modifier
                                .size(28.dp)
                                .clip(CircleShape)
                                .background(if (selected) BrandBlue else SurfaceBg),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(letter, color = if (selected) Color.White else TextPrimary, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                        }
                        Spacer(Modifier.width(12.dp))
                        Text(optText, color = TextPrimary, fontSize = 14.sp, lineHeight = 20.sp)
                    }
                }
            }
        }

        // Bottom CBT Action Bar
        Surface(color = Color.White, shadowElevation = 8.dp) {
            Row(
                modifier = Modifier
                    .navigationBarsPadding()
                    .fillMaxWidth()
                    .padding(horizontal = 12.dp, vertical = 10.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                OutlinedButton(
                    onClick = { markedForReview[currentIndex] = !(markedForReview[currentIndex] ?: false) },
                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 10.dp),
                    shape = RoundedCornerShape(10.dp)
                ) {
                    Icon(
                        Icons.Rounded.Flag,
                        contentDescription = "Mark",
                        tint = if (markedForReview[currentIndex] == true) BrandAmber else TextMuted,
                        modifier = Modifier.size(18.dp)
                    )
                }
                OutlinedButton(
                    onClick = { if (currentIndex > 0) currentIndex-- },
                    enabled = currentIndex > 0,
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.weight(1f)
                ) { Text("Prev") }

                if (currentIndex < paper.questions.lastIndex) {
                    Button(
                        onClick = { currentIndex++ },
                        colors = ButtonDefaults.buttonColors(containerColor = BrandBlue),
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.weight(1f)
                    ) { Text("Save & Next", fontSize = 12.sp) }
                } else {
                    Button(
                        onClick = { showSubmitDialog = true },
                        colors = ButtonDefaults.buttonColors(containerColor = BrandEmerald),
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.weight(1f)
                    ) { Text("Submit") }
                }

                TextButton(onClick = { showSubmitDialog = true }) {
                    Text("Finish", color = BrandEmerald, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                }
            }
        }
    }
}

@Composable
fun AnswerKeyScreen(
    paper: ExamPaper,
    api: MostTestApi,
    language: ExamLanguage,
    onStartExam: () -> Unit,
    onBack: () -> Unit
) {
    val scope = rememberCoroutineScope()
    val extraExplanations = remember { mutableStateMapOf<Int, String>() }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(SurfaceBg)
    ) {
        Surface(color = Color.White, modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.statusBarsPadding()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(56.dp)
                        .padding(horizontal = 6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Back", tint = TextPrimary)
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Verified Answer Key", fontSize = 16.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                        Text("${paper.questions.size} Questions · ${paper.examCategory}", fontSize = 11.sp, color = TextMuted)
                    }
                    Button(
                        onClick = onStartExam,
                        colors = ButtonDefaults.buttonColors(containerColor = BrandBlue),
                        shape = RoundedCornerShape(10.dp),
                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                        modifier = Modifier.padding(end = 10.dp)
                    ) {
                        Icon(Icons.Rounded.PlayArrow, contentDescription = null, modifier = Modifier.size(15.dp))
                        Spacer(Modifier.width(3.dp))
                        Text("Start CBT", fontSize = 12.sp)
                    }
                }
                HorizontalDivider(color = BorderSoft)
            }
        }

        LazyColumn(
            modifier = Modifier
                .weight(1f)
                .navigationBarsPadding(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = BrandNavy),
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(paper.title, color = Color.White, fontSize = 16.sp, fontWeight = FontWeight.Bold)
                        Text(
                            "+${paper.marksPerQuestion} / -${paper.negativeMarking} · ${paper.suggestedDurationMinutes} min · ${paper.language}",
                            color = BrandSky,
                            fontSize = 12.sp
                        )
                    }
                }
            }

            itemsIndexed(paper.questions) { idx, q ->
                val correctLetter = ('A' + q.correctOptionIndex).toString()
                val explanation = extraExplanations[idx] ?: q.explanation
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(14.dp),
                    border = BorderStroke(1.dp, BorderSoft),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("Q${idx + 1} · ${q.section}", color = BrandBlue, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                        Text(q.questionText, color = TextPrimary, fontWeight = FontWeight.Medium, fontSize = 14.sp, lineHeight = 20.sp)
                        q.options.forEachIndexed { optIdx, opt ->
                            val isAns = optIdx == q.correctOptionIndex
                            Surface(
                                color = if (isAns) BrandEmeraldSoft else SurfaceBg,
                                shape = RoundedCornerShape(8.dp),
                                border = if (isAns) BorderStroke(1.dp, BrandEmeraldBorder) else null,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Text(
                                    text = "${'A' + optIdx}) $opt",
                                    fontSize = 12.sp,
                                    fontWeight = if (isAns) FontWeight.Bold else FontWeight.Normal,
                                    color = if (isAns) BrandEmerald else TextSecondary,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp)
                                )
                            }
                        }
                        HorizontalDivider(color = Color(0xFFF1F5F9))
                        Text(
                            text = "Answer ($correctLetter): ${explanation.ifBlank { "Verified syllabus solution." }}",
                            fontSize = 12.sp,
                            color = TextMuted,
                            lineHeight = 18.sp
                        )
                        TextButton(
                            onClick = {
                                scope.launch {
                                    extraExplanations[idx] = api.explainQuestion(q, null, language)
                                }
                            },
                            contentPadding = PaddingValues(0.dp)
                        ) {
                            Icon(Icons.Rounded.AutoAwesome, contentDescription = null, modifier = Modifier.size(15.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Refresh Explanation", fontSize = 12.sp)
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun TestResultScreen(
    summary: TestResultSummary,
    api: MostTestApi,
    language: ExamLanguage,
    onBackHome: () -> Unit,
    onViewAnswerKey: () -> Unit,
    onRetake: () -> Unit
) {
    val scope = rememberCoroutineScope()
    val extraExplanations = remember { mutableStateMapOf<Int, String>() }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(SurfaceBg)
    ) {
        Surface(color = BrandNavy, modifier = Modifier.fillMaxWidth()) {
            Row(
                modifier = Modifier
                    .statusBarsPadding()
                    .fillMaxWidth()
                    .height(56.dp)
                    .padding(horizontal = 6.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(onClick = onBackHome) {
                    Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Home", tint = Color.White)
                }
                Text("Test Scorecard & Analysis", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 17.sp)
            }
        }

        LazyColumn(
            modifier = Modifier
                .weight(1f)
                .navigationBarsPadding(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = BrandNavy),
                    shape = RoundedCornerShape(20.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text(summary.paper.title, color = Color(0xFFCBD5E1), fontSize = 13.sp)
                        Text(
                            text = "${"%.2f".format(summary.netScore)} / ${"%.0f".format(summary.maxScore)}",
                            color = Color.White,
                            fontSize = 32.sp,
                            fontWeight = FontWeight.ExtraBold
                        )
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            ScoreStat("Correct", "${summary.correctCount}", Color(0xFF6EE7B7))
                            ScoreStat("Wrong", "${summary.wrongCount}", Color(0xFFFCA5A5))
                            ScoreStat("Skipped", "${summary.skippedCount}", Color(0xFFFCD34D))
                            ScoreStat("Accuracy", "${summary.accuracyPercent}%", BrandSky)
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(
                                onClick = onRetake,
                                colors = ButtonDefaults.buttonColors(containerColor = BrandBlue),
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier.weight(1f)
                            ) { Text("Retake", fontSize = 12.sp) }
                            OutlinedButton(
                                onClick = onViewAnswerKey,
                                border = BorderStroke(1.dp, Color.White.copy(alpha = 0.35f)),
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier.weight(1f)
                            ) { Text("Answer Key", color = Color.White, fontSize = 12.sp) }
                            OutlinedButton(
                                onClick = onBackHome,
                                border = BorderStroke(1.dp, Color.White.copy(alpha = 0.35f)),
                                shape = RoundedCornerShape(10.dp)
                            ) { Text("Home", color = Color.White, fontSize = 12.sp) }
                        }
                    }
                }
            }

            item {
                Text("Question-by-Question Review", fontWeight = FontWeight.Bold, fontSize = 16.sp, color = TextPrimary)
            }

            itemsIndexed(summary.paper.questions) { idx, q ->
                val userPick = summary.answers[idx]
                val isCorrect = userPick == q.correctOptionIndex
                val correctLetter = ('A' + q.correctOptionIndex).toString()
                val explanation = extraExplanations[idx] ?: q.explanation

                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(14.dp),
                    border = BorderStroke(1.dp, BorderSoft),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("Q${idx + 1} • ${q.section}", color = BrandBlue, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                            Icon(
                                imageVector = if (isCorrect) Icons.Rounded.CheckCircle else Icons.Rounded.Cancel,
                                contentDescription = null,
                                tint = when {
                                    userPick == null -> BrandAmber
                                    isCorrect -> BrandEmerald
                                    else -> BrandRed
                                },
                                modifier = Modifier.size(18.dp)
                            )
                        }
                        Text(q.questionText, fontWeight = FontWeight.Medium, color = TextPrimary, fontSize = 14.sp)
                        Text(
                            text = "Correct: ($correctLetter) ${q.options.getOrElse(q.correctOptionIndex) { "" }}",
                            color = BrandEmerald,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 12.sp
                        )
                        if (userPick != null && !isCorrect) {
                            Text(
                                text = "Your Answer: (${'A' + userPick}) ${q.options.getOrElse(userPick) { "" }}",
                                color = BrandRed,
                                fontSize = 12.sp
                            )
                        }
                        HorizontalDivider(color = Color(0xFFF1F5F9))
                        Text(explanation.ifBlank { "Verified explanation." }, color = TextMuted, fontSize = 12.sp, lineHeight = 17.sp)
                        TextButton(
                            onClick = {
                                scope.launch {
                                    extraExplanations[idx] = api.explainQuestion(q, userPick, language)
                                }
                            },
                            contentPadding = PaddingValues(0.dp)
                        ) {
                            Icon(Icons.Rounded.AutoAwesome, contentDescription = null, modifier = Modifier.size(15.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Refresh Explanation", fontSize = 12.sp)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun ScoreStat(label: String, value: String, color: Color) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(value, color = color, fontWeight = FontWeight.Bold, fontSize = 17.sp)
        Text(label, color = Color(0xFFCBD5E1), fontSize = 11.sp)
    }
}
