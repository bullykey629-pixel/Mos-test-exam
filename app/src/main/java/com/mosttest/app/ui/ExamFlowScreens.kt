package com.mosttest.app.ui

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Cancel
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Flag
import androidx.compose.material.icons.rounded.GridView
import androidx.compose.material.icons.rounded.Mic
import androidx.compose.material.icons.rounded.MicOff
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Stop
import androidx.compose.material.icons.rounded.Timer
import androidx.compose.material.icons.rounded.Tune
import androidx.compose.material.icons.rounded.VolumeOff
import androidx.compose.material.icons.rounded.VolumeUp
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.core.content.ContextCompat
import com.mosttest.app.data.ExamLanguage
import com.mosttest.app.data.ExamPaper
import com.mosttest.app.data.MostTestApi
import com.mosttest.app.data.TestResultSummary
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.util.Locale
import kotlin.math.roundToInt

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun CbtExamRunnerScreen(
    paper: ExamPaper,
    onExit: () -> Unit,
    onSubmit: (TestResultSummary) -> Unit
) {
    val context = LocalContext.current
    val totalSeconds = (paper.suggestedDurationMinutes * 60).coerceAtLeast(60)
    var remainingSeconds by remember { mutableIntStateOf(totalSeconds) }
    var currentIndex by remember { mutableIntStateOf(0) }
    val answers = remember { mutableStateMapOf<Int, Int>() }
    val visitedIndices = remember { mutableStateMapOf<Int, Boolean>().apply { put(0, true) } }
    val markedForReview = remember { mutableStateMapOf<Int, Boolean>() }

    var showSubmitDialog by remember { mutableStateOf(false) }
    var showExitDialog by remember { mutableStateOf(false) }
    var showPaletteDialog by remember { mutableStateOf(false) }
    var showVoiceSettings by remember { mutableStateOf(false) }
    var textScale by remember { mutableIntStateOf(0) } // 0=normal, 1=large, 2=xlarge

    // Preview-parity Voice Mode state (native Android SpeechRecognizer + TextToSpeech)
    var voiceModeEnabled by remember { mutableStateOf(false) }
    var autoAdvance by remember { mutableStateOf(true) }
    var voiceLang by remember {
        mutableStateOf(
            when {
                paper.language.contains("english", ignoreCase = true) && !paper.language.contains("bilingual", ignoreCase = true) -> "en"
                paper.language.contains("hindi", ignoreCase = true) && !paper.language.contains("bilingual", ignoreCase = true) -> "hi"
                else -> "both"
            }
        )
    }
    var isListening by remember { mutableStateOf(false) }
    var isSpeaking by remember { mutableStateOf(false) }
    var ttsReady by remember { mutableStateOf(false) }
    var voiceStatus by remember {
        mutableStateOf("Mic dabakar bolein: Option A/B/C/D, Repeat, Next, Prev, Mark, Clear, Submit")
    }
    var voiceTranscript by remember { mutableStateOf("") }
    var pendingStartMic by remember { mutableStateOf(false) }

    val speechAvailable = remember { SpeechRecognizer.isRecognitionAvailable(context) }
    val speechRecognizer = remember {
        if (speechAvailable) SpeechRecognizer.createSpeechRecognizer(context) else null
    }
    val ttsHolder = remember { arrayOfNulls<TextToSpeech>(1) }
    val mainHandler = remember { Handler(Looper.getMainLooper()) }

    val sections = remember(paper.questions) {
        val seen = LinkedHashMap<String, Int>()
        paper.questions.forEachIndexed { idx, q ->
            if (!seen.containsKey(q.section)) {
                seen[q.section] = idx
            }
        }
        seen.entries.map { it.key to it.value }
    }

    fun jumpTo(idx: Int) {
        val clamped = idx.coerceIn(0, paper.questions.lastIndex.coerceAtLeast(0))
        currentIndex = clamped
        visitedIndices[clamped] = true
    }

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

    val latestCurrentIndex by rememberUpdatedState(currentIndex)
    val latestQuestions by rememberUpdatedState(paper.questions)
    val latestVoiceLang by rememberUpdatedState(voiceLang)
    val latestAutoAdvance by rememberUpdatedState(autoAdvance)
    val latestVoiceMode by rememberUpdatedState(voiceModeEnabled)

    fun speakQuestionAt(index: Int, listenAfter: Boolean = false) {
        val tts = ttsHolder[0]
        if (tts == null || !ttsReady) {
            voiceStatus = "Text-to-Speech ready nahi hai is device par."
            return
        }
        val q = latestQuestions.getOrNull(index) ?: return
        val tag = if (latestVoiceLang == "en") "en-IN" else "hi-IN"
        tts.language = Locale.forLanguageTag(tag)
        val prompt = if (latestVoiceLang == "en") {
            val opts = q.options.mapIndexed { i, opt -> "Option ${'A' + i}: $opt" }.joinToString(". ")
            "Question ${index + 1}. ${q.questionText.substringBefore('\n')}. $opts"
        } else {
            val opts = q.options.mapIndexed { i, opt -> "विकल्प ${'A' + i}: $opt" }.joinToString(". ")
            val stem = if (latestVoiceLang == "hi") q.questionText.substringAfter('\n', q.questionText) else q.questionText.replace('\n', ' ')
            "प्रश्न ${index + 1}. $stem. $opts"
        }
        val utteranceId = if (listenAfter) "mosttest_listen_$index" else "mosttest_q_$index"
        tts.speak(prompt, TextToSpeech.QUEUE_FLUSH, null, utteranceId)
        isSpeaking = true
        voiceStatus = "Question ${index + 1} padh rahe hain..."
    }

    fun startSpeechListening() {
        val recognizer = speechRecognizer
        if (recognizer == null) {
            voiceStatus = "Is device par Speech Recognition service uplabdh nahi hai."
            isListening = false
            return
        }
        ttsHolder[0]?.stop()
        isSpeaking = false
        val tag = if (latestVoiceLang == "en") "en-IN" else "hi-IN"
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, tag)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, tag)
            putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
            putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3)
        }
        try {
            recognizer.startListening(intent)
            isListening = true
            voiceStatus = if (tag == "hi-IN") "Sun raha hoon... (हिन्दी)" else "Listening... (EN)"
        } catch (e: Exception) {
            isListening = false
            voiceStatus = "Mic start nahi ho saka: ${e.localizedMessage ?: "retry"}"
        }
    }

    val micPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) {
            if (pendingStartMic) {
                pendingStartMic = false
                startSpeechListening()
            }
        } else {
            pendingStartMic = false
            isListening = false
            voiceStatus = "Microphone permission deny hui. App settings mein jaakar mic allow karein."
        }
    }

    fun handleVoiceTranscript(rawTranscript: String) {
        val cleaned = rawTranscript.trim()
        if (cleaned.isEmpty()) return
        voiceTranscript = cleaned
        val lower = cleaned.lowercase(Locale.ROOT)
        val idx = latestCurrentIndex
        val q = latestQuestions.getOrNull(idx)

        if (listOf("repeat", "dubara", "dobara", "फिर से", "दोहरा").any { lower.contains(it) }) {
            speakQuestionAt(idx, listenAfter = latestVoiceMode)
            return
        }
        if (listOf("submit", "finish", "सबमिट", "फिनिश", "जमा").any { lower.contains(it) }) {
            voiceStatus = "Submit confirmation open kar rahe hain..."
            showSubmitDialog = true
            return
        }
        if (listOf("next", "agla", "aage", "अगला", "आगे").any { lower.contains(it) }) {
            if (idx < latestQuestions.lastIndex) {
                jumpTo(idx + 1)
                voiceStatus = "Question ${idx + 2} par gaye."
            } else {
                voiceStatus = "Yeh aakhiri question hai."
            }
            return
        }
        if (listOf("prev", "previous", "back", "pichla", "pichhla", "पिछला", "पीछे").any { lower.contains(it) }) {
            if (idx > 0) {
                jumpTo(idx - 1)
                voiceStatus = "Question $idx par wapas gaye."
            } else {
                voiceStatus = "Yeh pehla question hai."
            }
            return
        }
        if (listOf("clear", "remove", "hatao", "mita", "हटाओ", "मिटाओ").any { lower.contains(it) }) {
            answers.remove(idx)
            voiceStatus = "Selected option clear kar diya."
            return
        }
        if (listOf("mark", "flag", "review", "मार्क", "रिव्यू", "फ्लैग").any { lower.contains(it) }) {
            val nextMark = !(markedForReview[idx] ?: false)
            markedForReview[idx] = nextMark
            voiceStatus = if (nextMark) "Review ke liye mark kiya." else "Review mark hataya."
            return
        }

        val optionIdx: Int? = when {
            Regex("\\b(option\\s*a|ans\\w*\\s*a|answer\\s*a|a)\\b").containsMatchIn(lower) ||
                lower.contains("ऑप्शन ए") || lower.contains("विकल्प ए") || lower == "ए" ||
                lower.contains("पहला") || lower.contains("एक") || lower.contains("one") || lower.contains("first") || lower == "1" -> 0
            Regex("\\b(option\\s*b|ans\\w*\\s*b|answer\\s*b|b)\\b").containsMatchIn(lower) ||
                lower.contains("ऑप्शन बी") || lower.contains("विकल्प बी") || lower == "बी" ||
                lower.contains("दूसरा") || lower.contains("दो") || lower.contains("two") || lower.contains("second") || lower == "2" -> 1
            Regex("\\b(option\\s*c|ans\\w*\\s*c|answer\\s*c|c)\\b").containsMatchIn(lower) ||
                lower.contains("ऑप्शन सी") || lower.contains("विकल्प सी") || lower == "सी" ||
                lower.contains("तीसरा") || lower.contains("तीन") || lower.contains("three") || lower.contains("third") || lower == "3" -> 2
            Regex("\\b(option\\s*d|ans\\w*\\s*d|answer\\s*d|d)\\b").containsMatchIn(lower) ||
                lower.contains("ऑप्शन डी") || lower.contains("विकल्प डी") || lower == "डी" ||
                lower.contains("चौथा") || lower.contains("चार") || lower.contains("four") || lower.contains("fourth") || lower == "4" -> 3
            else -> {
                if (q != null && lower.length >= 3) {
                    q.options.indexOfFirst { opt ->
                        val optLower = opt.lowercase(Locale.ROOT)
                        optLower.contains(lower) || (optLower.length >= 4 && lower.contains(optLower))
                    }.takeIf { it >= 0 }
                } else null
            }
        }

        if (optionIdx != null && q != null && optionIdx in q.options.indices) {
            answers[idx] = optionIdx
            val letter = ('A' + optionIdx).toString()
            voiceStatus = "Option $letter select ho gaya."
            if (latestVoiceMode && latestAutoAdvance && idx < latestQuestions.lastIndex) {
                mainHandler.postDelayed({ jumpTo(idx + 1) }, 750L)
            }
        } else {
            voiceStatus = "Samajh nahi aaya: \"$cleaned\". Bolein: Option A/B/C/D ya Next."
        }
    }

    fun toggleMic() {
        if (isListening) {
            try {
                speechRecognizer?.stopListening()
            } catch (_: Exception) {
            }
            isListening = false
            voiceStatus = "Listening paused."
            return
        }
        if (!speechAvailable) {
            voiceStatus = "Is device par Speech Recognition service install nahi hai."
            return
        }
        val granted = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.RECORD_AUDIO
        ) == PackageManager.PERMISSION_GRANTED
        if (granted) startSpeechListening() else {
            pendingStartMic = true
            micPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
        }
    }

    DisposableEffect(Unit) {
        val tts = TextToSpeech(context) { status ->
            mainHandler.post { ttsReady = status == TextToSpeech.SUCCESS }
        }
        tts.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(utteranceId: String?) {}
            override fun onDone(utteranceId: String?) {
                mainHandler.post {
                    isSpeaking = false
                    if (utteranceId?.startsWith("mosttest_listen_") == true &&
                        latestVoiceMode &&
                        !showSubmitDialog &&
                        !showExitDialog
                    ) {
                        val granted = ContextCompat.checkSelfPermission(
                            context,
                            Manifest.permission.RECORD_AUDIO
                        ) == PackageManager.PERMISSION_GRANTED
                        if (granted && speechAvailable) startSpeechListening()
                    }
                }
            }
            @Deprecated("Deprecated in Java")
            override fun onError(utteranceId: String?) {
                mainHandler.post { isSpeaking = false }
            }
        })
        ttsHolder[0] = tts

        speechRecognizer?.setRecognitionListener(object : RecognitionListener {
            override fun onReadyForSpeech(params: Bundle?) { isListening = true }
            override fun onBeginningOfSpeech() {}
            override fun onRmsChanged(rmsdB: Float) {}
            override fun onBufferReceived(buffer: ByteArray?) {}
            override fun onEndOfSpeech() { isListening = false }
            override fun onError(error: Int) {
                isListening = false
                voiceStatus = when (error) {
                    SpeechRecognizer.ERROR_NO_MATCH -> "Aawaz saaf nahi sunai di. Dobara mic dabakar bolein."
                    SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> "Koi aawaz nahi aayi. Dobara try karein."
                    SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "Microphone permission required hai."
                    SpeechRecognizer.ERROR_AUDIO -> "Audio recording error. Dobara try karein."
                    SpeechRecognizer.ERROR_NETWORK, SpeechRecognizer.ERROR_NETWORK_TIMEOUT -> "Voice service ke liye internet ya offline pack check karein."
                    else -> "Voice input ruk gaya. Dobara mic dabayein."
                }
            }
            override fun onResults(results: Bundle?) {
                isListening = false
                val best = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull().orEmpty()
                if (best.isNotBlank()) handleVoiceTranscript(best)
            }
            override fun onPartialResults(partialResults: Bundle?) {
                val partial = partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull().orEmpty()
                if (partial.isNotBlank()) voiceTranscript = partial
            }
            override fun onEvent(eventType: Int, params: Bundle?) {}
        })

        onDispose {
            mainHandler.removeCallbacksAndMessages(null)
            try {
                speechRecognizer?.stopListening()
                speechRecognizer?.destroy()
            } catch (_: Exception) {
            }
            try {
                ttsHolder[0]?.stop()
                ttsHolder[0]?.shutdown()
            } catch (_: Exception) {
            }
        }
    }

    LaunchedEffect(Unit) {
        while (remainingSeconds > 0) {
            delay(1000)
            remainingSeconds -= 1
        }
        finishTest()
    }

    LaunchedEffect(currentIndex, voiceModeEnabled) {
        if (voiceModeEnabled && ttsReady && !showSubmitDialog && !showExitDialog) {
            speakQuestionAt(currentIndex, listenAfter = true)
        } else if (isSpeaking && !voiceModeEnabled) {
            ttsHolder[0]?.stop()
            isSpeaking = false
        }
    }

    val currentQ = paper.questions.getOrNull(currentIndex) ?: return
    val mins = remainingSeconds / 60
    val secs = remainingSeconds % 60
    val timerText = "%02d:%02d".format(mins, secs)
    val isLowTime = remainingSeconds <= 120

    val answeredCount = answers.size
    val markedCount = markedForReview.values.count { it }
    val notAnsweredCount = paper.questions.indices.count { !answers.containsKey(it) && visitedIndices[it] == true }
    val notVisitedCount = (paper.questions.size - visitedIndices.size).coerceAtLeast(0)

    if (showExitDialog) {
        AlertDialog(
            onDismissRequest = { showExitDialog = false },
            containerColor = Color.White,
            title = { Text("Exit Exam Test?", fontWeight = FontWeight.Bold) },
            text = { Text("Your current progress (${answeredCount}/${paper.questions.size} answered) will not be submitted if you exit now.") },
            confirmButton = {
                Button(
                    onClick = {
                        showExitDialog = false
                        onExit()
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = BrandRed)
                ) { Text("Exit Test") }
            },
            dismissButton = {
                TextButton(onClick = { showExitDialog = false }) { Text("Keep Testing") }
            }
        )
    }

    if (showSubmitDialog) {
        AlertDialog(
            onDismissRequest = { showSubmitDialog = false },
            containerColor = Color.White,
            title = { Text("Submit CBT Test?", fontWeight = FontWeight.Bold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text("Answered: $answeredCount / ${paper.questions.size}", color = BrandEmerald, fontWeight = FontWeight.SemiBold)
                    Text("Not Answered: $notAnsweredCount", color = BrandRed)
                    Text("Not Visited: $notVisitedCount", color = TextMuted)
                    Text("Marked for review: $markedCount", color = BrandAmber)
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        showSubmitDialog = false
                        finishTest()
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = BrandBlue)
                ) { Text("Submit Now") }
            },
            dismissButton = {
                TextButton(onClick = { showSubmitDialog = false }) { Text("Continue Test") }
            }
        )
    }

    if (showPaletteDialog) {
        Dialog(
            onDismissRequest = { showPaletteDialog = false },
            properties = DialogProperties(usePlatformDefaultWidth = false)
        ) {
            Card(
                colors = CardDefaults.cardColors(containerColor = Color.White),
                shape = RoundedCornerShape(20.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 24.dp)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Question Palette (${paper.questions.size})", fontWeight = FontWeight.Bold, fontSize = 16.sp, color = TextPrimary)
                        IconButton(onClick = { showPaletteDialog = false }) {
                            Icon(Icons.Rounded.Close, contentDescription = "Close", tint = TextMuted)
                        }
                    }

                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        PaletteLegendDot(BrandEmeraldBright, "Answered ($answeredCount)")
                        PaletteLegendDot(BrandAmberBright, "Marked ($markedCount)")
                        PaletteLegendDot(BrandRed, "Skipped ($notAnsweredCount)")
                        PaletteLegendDot(BorderStrong, "Unvisited ($notVisitedCount)")
                    }

                    HorizontalDivider(color = BorderSoft)

                    FlowRow(
                        modifier = Modifier
                            .fillMaxWidth()
                            .verticalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        paper.questions.indices.forEach { idx ->
                            val isCurrent = idx == currentIndex
                            val isAns = answers.containsKey(idx)
                            val isMarked = markedForReview[idx] == true
                            val isVisited = visitedIndices[idx] == true
                            val bg = when {
                                isCurrent -> BrandBlue
                                isMarked -> BrandAmberBright
                                isAns -> BrandEmeraldBright
                                isVisited -> BrandRedSoft
                                else -> SurfaceBg
                            }
                            val fg = when {
                                isCurrent || isMarked || isAns -> Color.White
                                isVisited -> BrandRed
                                else -> TextPrimary
                            }
                            Box(
                                modifier = Modifier
                                    .size(40.dp)
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(bg)
                                    .clickable {
                                        jumpTo(idx)
                                        showPaletteDialog = false
                                    },
                                contentAlignment = Alignment.Center
                            ) {
                                Text("${idx + 1}", fontWeight = FontWeight.Bold, fontSize = 13.sp, color = fg)
                            }
                        }
                    }
                }
            }
        }
    }

    val questionFontSize = when (textScale) {
        2 -> 20.sp
        1 -> 18.sp
        else -> 16.sp
    }
    val optionFontSize = when (textScale) {
        2 -> 17.sp
        1 -> 15.5.sp
        else -> 14.sp
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(SurfaceBg)
    ) {
        // White Preview-identical CBT Top Bar
        Surface(color = Color.White, modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.statusBarsPadding()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(58.dp)
                        .padding(horizontal = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    IconButton(onClick = { showExitDialog = true }, modifier = Modifier.size(36.dp)) {
                        Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Exit", tint = TextPrimary)
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = paper.title,
                            color = TextPrimary,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        Text(
                            text = "${paper.examCategory} · +${paper.marksPerQuestion} / -${paper.negativeMarking} · $answeredCount/${paper.questions.size}",
                            color = TextMuted,
                            fontSize = 11.sp,
                            maxLines = 1
                        )
                    }
                    Surface(
                        color = if (isLowTime) BrandRedSoft else Color(0xFFF8FAFC),
                        shape = RoundedCornerShape(8.dp),
                        border = BorderStroke(1.dp, if (isLowTime) BrandRedBorder else BorderSoft)
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Icon(
                                Icons.Rounded.Timer,
                                contentDescription = null,
                                tint = if (isLowTime) BrandRed else TextPrimary,
                                modifier = Modifier.size(14.dp)
                            )
                            Text(
                                text = timerText,
                                color = if (isLowTime) BrandRed else TextPrimary,
                                fontWeight = FontWeight.Bold,
                                fontSize = 12.sp
                            )
                        }
                    }
                    Button(
                        onClick = { showSubmitDialog = true },
                        colors = ButtonDefaults.buttonColors(containerColor = BrandBlue),
                        shape = RoundedCornerShape(8.dp),
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp)
                    ) {
                        Text("Submit", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                    }
                }
                LinearProgressIndicator(
                    progress = { answeredCount.toFloat() / paper.questions.size.coerceAtLeast(1).toFloat() },
                    color = BrandBlue,
                    trackColor = BorderSoft,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(3.dp)
                )
            }
        }

        // Section Switcher Bar (matching Preview CbtExamRunner.tsx)
        if (sections.size > 1) {
            Surface(color = Color.White, modifier = Modifier.fillMaxWidth()) {
                Column {
                    LazyRow(
                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 7.dp),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        items(sections) { (secName, firstIdx) ->
                            val active = currentQ.section == secName
                            Surface(
                                color = if (active) BrandNavy else SurfaceBg,
                                shape = RoundedCornerShape(8.dp),
                                modifier = Modifier.clickable { jumpTo(firstIdx) }
                            ) {
                                Text(
                                    text = secName,
                                    color = if (active) Color.White else TextSecondary,
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.SemiBold,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                                )
                            }
                        }
                    }
                    HorizontalDivider(color = BorderSoft)
                }
            }
        }

        // Question Meta Row + A-/A+ Text Size + Palette Trigger
        Surface(color = Color.White, modifier = Modifier.fillMaxWidth()) {
            Column {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 12.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text(
                        text = "Q ${currentIndex + 1} / ${paper.questions.size} · ${currentQ.difficulty}",
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        color = TextPrimary
                    )
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Surface(
                            color = SurfaceBg,
                            shape = RoundedCornerShape(8.dp),
                            border = BorderStroke(1.dp, BorderSoft)
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(
                                    text = "A-",
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = if (textScale > 0) TextPrimary else TextSubtle,
                                    modifier = Modifier
                                        .clickable(enabled = textScale > 0) { textScale-- }
                                        .padding(horizontal = 8.dp, vertical = 5.dp)
                                )
                                Text(
                                    text = "A+",
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = if (textScale < 2) TextPrimary else TextSubtle,
                                    modifier = Modifier
                                        .clickable(enabled = textScale < 2) { textScale++ }
                                        .padding(horizontal = 8.dp, vertical = 5.dp)
                                )
                            }
                        }

                        Surface(
                            color = BrandBlueTint,
                            shape = RoundedCornerShape(8.dp),
                            border = BorderStroke(1.dp, BrandBlue.copy(alpha = 0.25f)),
                            modifier = Modifier.clickable { showPaletteDialog = true }
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 5.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(4.dp)
                            ) {
                                Icon(Icons.Rounded.GridView, contentDescription = "Palette", tint = BrandBlue, modifier = Modifier.size(14.dp))
                                Text("$answeredCount/${paper.questions.size}", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = BrandBlue)
                            }
                        }
                    }
                }
                HorizontalDivider(color = BorderSoft)
            }
        }

        // Preview-identical Compact Voice Examiner Toolbar
        Surface(color = Color(0xFFF8FAFC), modifier = Modifier.fillMaxWidth()) {
            Column {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 12.dp, vertical = 7.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Surface(
                        color = if (voiceModeEnabled) BrandBlue else Color.White,
                        shape = RoundedCornerShape(8.dp),
                        border = BorderStroke(1.dp, if (voiceModeEnabled) BrandBlue else BorderStrong),
                        modifier = Modifier.clickable {
                            voiceModeEnabled = !voiceModeEnabled
                            if (!voiceModeEnabled) {
                                ttsHolder[0]?.stop()
                                isSpeaking = false
                                try { speechRecognizer?.stopListening() } catch (_: Exception) {}
                                isListening = false
                                voiceStatus = "Voice Mode OFF"
                            } else {
                                voiceStatus = "Voice Mode ON — Suno aur bolo: Option A/B/C/D"
                            }
                        }
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 9.dp, vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Icon(
                                if (voiceModeEnabled) Icons.Rounded.VolumeUp else Icons.Rounded.VolumeOff,
                                contentDescription = null,
                                tint = if (voiceModeEnabled) Color.White else TextPrimary,
                                modifier = Modifier.size(14.dp)
                            )
                            Text(
                                text = if (voiceModeEnabled) "Voice: ON" else "Voice Mode",
                                color = if (voiceModeEnabled) Color.White else TextPrimary,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                    }

                    Surface(
                        color = if (isSpeaking) BrandRedSoft else Color.White,
                        shape = RoundedCornerShape(8.dp),
                        border = BorderStroke(1.dp, if (isSpeaking) BrandRedBorder else BorderStrong),
                        modifier = Modifier.clickable {
                            if (isSpeaking) {
                                ttsHolder[0]?.stop()
                                isSpeaking = false
                                voiceStatus = "Reading stopped."
                            } else {
                                speakQuestionAt(currentIndex, listenAfter = voiceModeEnabled)
                            }
                        }
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 9.dp, vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Icon(
                                if (isSpeaking) Icons.Rounded.Stop else Icons.Rounded.VolumeUp,
                                contentDescription = null,
                                tint = if (isSpeaking) BrandRed else BrandBlue,
                                modifier = Modifier.size(14.dp)
                            )
                            Text(
                                text = if (isSpeaking) "Stop" else "Listen",
                                color = if (isSpeaking) BrandRed else TextPrimary,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                    }

                    Surface(
                        color = if (isListening) BrandRed else BrandEmeraldSoft,
                        shape = RoundedCornerShape(8.dp),
                        border = BorderStroke(1.dp, if (isListening) BrandRed else BrandEmeraldBorder),
                        modifier = Modifier.clickable { toggleMic() }
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 9.dp, vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Icon(
                                if (isListening) Icons.Rounded.MicOff else Icons.Rounded.Mic,
                                contentDescription = null,
                                tint = if (isListening) Color.White else BrandEmerald,
                                modifier = Modifier.size(14.dp)
                            )
                            Text(
                                text = if (isListening) "Stop Mic" else "Speak",
                                color = if (isListening) Color.White else BrandEmerald,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                    }

                    Spacer(Modifier.weight(1f))

                    IconButton(
                        onClick = { showVoiceSettings = !showVoiceSettings },
                        modifier = Modifier.size(30.dp)
                    ) {
                        Icon(
                            Icons.Rounded.Tune,
                            contentDescription = "Voice Settings",
                            tint = if (showVoiceSettings) BrandBlue else TextMuted,
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }

                if (showVoiceSettings || voiceModeEnabled) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(start = 12.dp, end = 12.dp, bottom = 7.dp),
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        listOf("hi" to "हिन्दी", "en" to "English", "both" to "Both").forEach { (id, label) ->
                            val active = voiceLang == id
                            Surface(
                                color = if (active) BrandNavy else Color.White,
                                shape = RoundedCornerShape(7.dp),
                                border = BorderStroke(1.dp, if (active) BrandNavy else BorderSoft),
                                modifier = Modifier.clickable { voiceLang = id }
                            ) {
                                Text(
                                    text = label,
                                    color = if (active) Color.White else TextSecondary,
                                    fontSize = 10.sp,
                                    fontWeight = FontWeight.SemiBold,
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                                )
                            }
                        }
                        Spacer(Modifier.weight(1f))
                        Surface(
                            color = if (autoAdvance) BrandBlueTint else Color.White,
                            shape = RoundedCornerShape(7.dp),
                            border = BorderStroke(1.dp, if (autoAdvance) BrandBlue.copy(alpha = 0.35f) else BorderSoft),
                            modifier = Modifier.clickable { autoAdvance = !autoAdvance }
                        ) {
                            Text(
                                text = "Auto-Next: ${if (autoAdvance) "ON" else "OFF"}",
                                color = if (autoAdvance) BrandBlue else TextMuted,
                                fontSize = 10.sp,
                                fontWeight = FontWeight.SemiBold,
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                            )
                        }
                    }
                }

                if (voiceModeEnabled || isListening || voiceTranscript.isNotBlank()) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(start = 12.dp, end = 12.dp, bottom = 7.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = if (isListening && voiceTranscript.isNotBlank()) "Heard: \"$voiceTranscript\"" else voiceStatus,
                            fontSize = 11.sp,
                            color = if (isListening) BrandRed else TextMuted,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
                HorizontalDivider(color = BorderSoft)
            }
        }

        // Main Question & Options Canvas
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
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(
                            text = currentQ.section,
                            color = BrandBlue,
                            fontWeight = FontWeight.Bold,
                            fontSize = 11.sp
                        )
                        Text(
                            text = currentQ.questionText,
                            fontSize = questionFontSize,
                            lineHeight = questionFontSize * 1.45f,
                            color = TextPrimary,
                            fontWeight = FontWeight.Medium
                        )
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
                                .size(30.dp)
                                .clip(CircleShape)
                                .background(if (selected) BrandBlue else SurfaceBg),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(letter, color = if (selected) Color.White else TextPrimary, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                        }
                        Spacer(Modifier.width(12.dp))
                        Text(
                            text = optText,
                            color = TextPrimary,
                            fontSize = optionFontSize,
                            lineHeight = optionFontSize * 1.38f
                        )
                    }
                }
            }
        }

        // Bottom Action Bar (Mark, Clear, Prev, Save & Next / Submit)
        Surface(color = Color.White, shadowElevation = 8.dp) {
            Row(
                modifier = Modifier
                    .navigationBarsPadding()
                    .fillMaxWidth()
                    .padding(horizontal = 10.dp, vertical = 10.dp),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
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

                if (answers.containsKey(currentIndex)) {
                    OutlinedButton(
                        onClick = { answers.remove(currentIndex) },
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 10.dp),
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        Text("Clear", fontSize = 11.sp, color = BrandRed)
                    }
                }

                OutlinedButton(
                    onClick = { if (currentIndex > 0) jumpTo(currentIndex - 1) },
                    enabled = currentIndex > 0,
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.weight(1f)
                ) { Text("Prev", fontSize = 12.sp) }

                if (currentIndex < paper.questions.lastIndex) {
                    Button(
                        onClick = { jumpTo(currentIndex + 1) },
                        colors = ButtonDefaults.buttonColors(containerColor = BrandBlue),
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.weight(1.25f)
                    ) { Text("Save & Next", fontSize = 12.sp) }
                } else {
                    Button(
                        onClick = { showSubmitDialog = true },
                        colors = ButtonDefaults.buttonColors(containerColor = BrandEmerald),
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.weight(1.25f)
                    ) { Text("Submit", fontSize = 12.sp) }
                }
            }
        }
    }
}

@Composable
private fun PaletteLegendDot(color: Color, label: String) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
        Box(
            modifier = Modifier
                .size(10.dp)
                .clip(CircleShape)
                .background(color)
        )
        Text(label, fontSize = 11.sp, color = TextSecondary)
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

@OptIn(ExperimentalMaterial3Api::class)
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
    var filter by remember { mutableStateOf("all") }

    val minsTaken = summary.timeTakenSeconds / 60
    val secsTaken = summary.timeTakenSeconds % 60
    val timeLabel = if (minsTaken > 0) "${minsTaken}m ${secsTaken}s" else "${secsTaken}s"

    val filteredQuestions = remember(summary, filter) {
        summary.paper.questions.mapIndexed { idx, q -> idx to q }.filter { (idx, q) ->
            val pick = summary.answers[idx]
            when (filter) {
                "correct" -> pick == q.correctOptionIndex
                "wrong" -> pick != null && pick != q.correctOptionIndex
                "skipped" -> pick == null
                else -> true
            }
        }
    }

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
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(summary.paper.title, color = Color(0xFFCBD5E1), fontSize = 13.sp, modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text("⏱ $timeLabel", color = BrandSky, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.Bottom
                        ) {
                            Text(
                                text = "${"%.2f".format(summary.netScore)} / ${"%.0f".format(summary.maxScore)}",
                                color = Color.White,
                                fontSize = 32.sp,
                                fontWeight = FontWeight.ExtraBold
                            )
                            if (summary.liveRank != null) {
                                Surface(color = BrandEmerald, shape = RoundedCornerShape(10.dp)) {
                                    Text(
                                        text = "Rank #${summary.liveRank}",
                                        color = Color.White,
                                        fontSize = 13.sp,
                                        fontWeight = FontWeight.Bold,
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                                    )
                                }
                            }
                        }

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
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Question-by-Question Review", fontWeight = FontWeight.Bold, fontSize = 16.sp, color = TextPrimary)
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        items(
                            listOf(
                                "all" to "All (${summary.paper.questions.size})",
                                "correct" to "Correct (${summary.correctCount})",
                                "wrong" to "Wrong (${summary.wrongCount})",
                                "skipped" to "Skipped (${summary.skippedCount})"
                            )
                        ) { (key, label) ->
                            FilterChip(
                                selected = filter == key,
                                onClick = { filter = key },
                                label = { Text(label, fontSize = 11.sp) },
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = BrandNavy,
                                    selectedLabelColor = Color.White
                                )
                            )
                        }
                    }
                }
            }

            items(filteredQuestions, key = { "${it.first}-${it.second.id}" }) { (idx, q) ->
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
