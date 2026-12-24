package com.mosttest.app.ui

import android.app.Activity
import android.net.Uri
import android.util.Base64
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.AccountCircle
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Cancel
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.DocumentScanner
import androidx.compose.material.icons.rounded.Flag
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.LiveTv
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Timer
import androidx.compose.material.icons.rounded.UploadFile
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialException
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.mosttest.app.BuildConfig
import com.mosttest.app.data.ExamLanguage
import com.mosttest.app.data.ExamPaper
import com.mosttest.app.data.ExamPreset
import com.mosttest.app.data.ExamQuestion
import com.mosttest.app.data.LiveExamRoom
import com.mosttest.app.data.LocalFallbackBank
import com.mosttest.app.data.MostTestApi
import com.mosttest.app.data.SignedInAccount
import com.mosttest.app.data.TestResultSummary
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.roundToInt

private enum class MainTab { HOME, SCANNER, LIVE }

private sealed interface AppScreen {
    data object Main : AppScreen
    data class RunningTest(val paper: ExamPaper) : AppScreen
    data class Result(val summary: TestResultSummary) : AppScreen
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MostTestApp() {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val api = remember { MostTestApi() }

    var activeTab by remember { mutableStateOf(MainTab.HOME) }
    var screen by remember { mutableStateOf<AppScreen>(AppScreen.Main) }
    var selectedLanguage by remember { mutableStateOf(ExamLanguage.BILINGUAL) }
    var selectedCount by remember { mutableIntStateOf(15) }
    var isLoading by remember { mutableStateOf(false) }
    var loadingMessage by remember { mutableStateOf("Preparing test paper...") }

    var liveRooms by remember { mutableStateOf(LocalFallbackBank.defaultLiveRooms()) }
    var signedInUser by remember { mutableStateOf<SignedInAccount?>(null) }
    var showAccountDialog by remember { mutableStateOf(false) }
    var authNotice by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(Unit) {
        liveRooms = api.fetchLiveRooms()
    }

    fun triggerNativeGoogleSignIn() {
        val activity = context as? Activity
        if (activity == null) {
            authNotice = "Unable to open Google Sign-In dialog."
            return
        }
        val clientId = BuildConfig.GOOGLE_WEB_CLIENT_ID
        if (clientId.isBlank()) {
            authNotice = "Google Web Client ID is not configured."
            return
        }
        scope.launch {
            try {
                val credentialManager = CredentialManager.create(activity)
                val googleIdOption = GetGoogleIdOption.Builder()
                    .setFilterByAuthorizedAccounts(false)
                    .setServerClientId(clientId)
                    .setAutoSelectEnabled(false)
                    .build()
                val request = GetCredentialRequest.Builder()
                    .addCredentialOption(googleIdOption)
                    .build()
                val response = credentialManager.getCredential(
                    request = request,
                    context = activity
                )
                val credential = response.credential
                if (credential is CustomCredential &&
                    credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
                ) {
                    val googleCred = GoogleIdTokenCredential.createFrom(credential.data)
                    signedInUser = SignedInAccount(
                        displayName = googleCred.displayName ?: "Student",
                        email = googleCred.id,
                        idToken = googleCred.idToken
                    )
                    authNotice = null
                } else {
                    authNotice = "Unexpected credential type returned by Google."
                }
            } catch (e: GetCredentialException) {
                authNotice = e.errorMessage?.toString()
                    ?: "Google Sign-In cancelled or debug SHA-1 is not yet added in Firebase Console."
            } catch (e: Exception) {
                authNotice = e.localizedMessage ?: "Google Sign-In failed."
            }
        }
    }

    if (showAccountDialog) {
        AlertDialog(
            onDismissRequest = { showAccountDialog = false },
            title = {
                Text(
                    text = if (signedInUser != null) "Student Account" else "Native Google Sign-In",
                    fontWeight = FontWeight.Bold
                )
            },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    val current = signedInUser
                    if (current != null) {
                        Text(current.displayName, fontWeight = FontWeight.SemiBold, fontSize = 16.sp)
                        Text(current.email, color = TextMuted, fontSize = 13.sp)
                    } else {
                        Text(
                            "Sign in directly using Android's native Credential Manager (zero WebView).",
                            color = TextMuted,
                            fontSize = 13.sp
                        )
                    }
                    val notice = authNotice
                    if (!notice.isNullOrBlank()) {
                        Text(notice, color = BrandRed, fontSize = 12.sp)
                    }
                }
            },
            confirmButton = {
                if (signedInUser != null) {
                    Button(
                        onClick = {
                            signedInUser = null
                            authNotice = null
                            showAccountDialog = false
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = BrandRed)
                    ) {
                        Text("Sign Out")
                    }
                } else {
                    Button(onClick = { triggerNativeGoogleSignIn() }) {
                        Text("Continue with Google")
                    }
                }
            },
            dismissButton = {
                TextButton(onClick = { showAccountDialog = false }) {
                    Text("Close")
                }
            }
        )
    }

    when (val currentScreen = screen) {
        is AppScreen.RunningTest -> {
            NativeTestRunnerScreen(
                paper = currentScreen.paper,
                onExit = { screen = AppScreen.Main },
                onSubmit = { summary -> screen = AppScreen.Result(summary) }
            )
        }

        is AppScreen.Result -> {
            NativeResultScreen(
                summary = currentScreen.summary,
                api = api,
                language = selectedLanguage,
                onBackHome = { screen = AppScreen.Main },
                onRetake = { screen = AppScreen.RunningTest(currentScreen.summary.paper) }
            )
        }

        AppScreen.Main -> {
            Scaffold(
                containerColor = SurfaceBg,
                topBar = {
                    TopAppBar(
                        title = {
                            Column {
                                Text(
                                    text = "Most Test",
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 20.sp,
                                    color = Color.White
                                )
                                Text(
                                    text = "All-Exam CBT & Paper Scanner",
                                    fontSize = 11.sp,
                                    color = Color(0xFF94A3B8)
                                )
                            }
                        },
                        colors = TopAppBarDefaults.topAppBarColors(containerColor = BrandNavy),
                        actions = {
                            IconButton(onClick = { showAccountDialog = true }) {
                                Icon(
                                    imageVector = Icons.Rounded.AccountCircle,
                                    contentDescription = "Account",
                                    tint = Color.White
                                )
                            }
                        }
                    )
                },
                bottomBar = {
                    NavigationBar(containerColor = SurfaceCard) {
                        NavigationBarItem(
                            selected = activeTab == MainTab.HOME,
                            onClick = { activeTab = MainTab.HOME },
                            icon = { Icon(Icons.Rounded.Home, contentDescription = null) },
                            label = { Text("Mock Tests") }
                        )
                        NavigationBarItem(
                            selected = activeTab == MainTab.SCANNER,
                            onClick = { activeTab = MainTab.SCANNER },
                            icon = { Icon(Icons.Rounded.DocumentScanner, contentDescription = null) },
                            label = { Text("Scanner") }
                        )
                        NavigationBarItem(
                            selected = activeTab == MainTab.LIVE,
                            onClick = { activeTab = MainTab.LIVE },
                            icon = { Icon(Icons.Rounded.LiveTv, contentDescription = null) },
                            label = { Text("Live") }
                        )
                    }
                }
            ) { innerPadding ->
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(innerPadding)
                ) {
                    when (activeTab) {
                        MainTab.HOME -> HomeTab(
                            selectedLanguage = selectedLanguage,
                            onLanguageChange = { selectedLanguage = it },
                            selectedCount = selectedCount,
                            onCountChange = { selectedCount = it },
                            onStartPreset = { preset ->
                                scope.launch {
                                    isLoading = true
                                    loadingMessage = "Building ${preset.name} ($selectedCount Q)..."
                                    val paper = api.generateExam(preset, selectedCount, selectedLanguage)
                                    isLoading = false
                                    screen = AppScreen.RunningTest(paper)
                                }
                            }
                        )

                        MainTab.SCANNER -> ScannerTab(
                            language = selectedLanguage,
                            onLanguageChange = { selectedLanguage = it },
                            onScanPaper = { rawText, examHint, imageBase64, mimeType ->
                                scope.launch {
                                    isLoading = true
                                    loadingMessage = "Scanning paper & generating verified answer key..."
                                    val paper = api.scanPaper(
                                        rawText = rawText,
                                        examHint = examHint,
                                        imageBase64 = imageBase64,
                                        imageMimeType = mimeType,
                                        language = selectedLanguage
                                    )
                                    isLoading = false
                                    screen = AppScreen.RunningTest(paper)
                                }
                            }
                        )

                        MainTab.LIVE -> LiveExamsTab(
                            rooms = liveRooms,
                            onRefresh = {
                                scope.launch {
                                    isLoading = true
                                    loadingMessage = "Refreshing live exam rooms..."
                                    liveRooms = api.fetchLiveRooms()
                                    isLoading = false
                                }
                            },
                            onJoinRoom = { room ->
                                scope.launch {
                                    isLoading = true
                                    loadingMessage = "Loading ${room.examName}..."
                                    val paper = api.startLiveRoom(room, selectedLanguage)
                                    isLoading = false
                                    screen = AppScreen.RunningTest(paper)
                                }
                            }
                        )
                    }

                    if (isLoading) {
                        Box(
                            modifier = Modifier
                                .fillMaxSize()
                                .background(Color.Black.copy(alpha = 0.45f)),
                            contentAlignment = Alignment.Center
                        ) {
                            Card(
                                shape = RoundedCornerShape(16.dp),
                                colors = CardDefaults.cardColors(containerColor = SurfaceCard)
                            ) {
                                Column(
                                    modifier = Modifier.padding(24.dp),
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    verticalArrangement = Arrangement.spacedBy(12.dp)
                                ) {
                                    CircularProgressIndicator(color = BrandBlue)
                                    Text(
                                        text = loadingMessage,
                                        fontWeight = FontWeight.Medium,
                                        color = BrandNavy
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun HomeTab(
    selectedLanguage: ExamLanguage,
    onLanguageChange: (ExamLanguage) -> Unit,
    selectedCount: Int,
    onCountChange: (Int) -> Unit,
    onStartPreset: (ExamPreset) -> Unit
) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = BrandNavy),
                shape = RoundedCornerShape(18.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(18.dp)) {
                    Text(
                        text = "Practice Central & State Exams",
                        color = Color.White,
                        fontWeight = FontWeight.Bold,
                        fontSize = 18.sp
                    )
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = "SSC, Railways, Rajasthan High Court, UP Police, Bihar BPSC & more with verified bilingual answer keys.",
                        color = Color(0xFFCBD5E1),
                        fontSize = 13.sp,
                        lineHeight = 18.sp
                    )
                }
            }
        }

        item {
            Text("Language Medium", fontWeight = FontWeight.SemiBold, fontSize = 14.sp, color = BrandNavy)
            Spacer(Modifier.height(6.dp))
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(ExamLanguage.entries) { lang ->
                    FilterChip(
                        selected = selectedLanguage == lang,
                        onClick = { onLanguageChange(lang) },
                        label = { Text(lang.label) }
                    )
                }
            }
        }

        item {
            Text("Question Count", fontWeight = FontWeight.SemiBold, fontSize = 14.sp, color = BrandNavy)
            Spacer(Modifier.height(6.dp))
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(listOf(10, 15, 25, 50)) { count ->
                    FilterChip(
                        selected = selectedCount == count,
                        onClick = { onCountChange(count) },
                        label = { Text("$count Qs") }
                    )
                }
            }
        }

        item {
            Text("Select Exam Mock Test", fontWeight = FontWeight.Bold, fontSize = 16.sp, color = BrandNavy)
        }

        items(LocalFallbackBank.examPresets) { preset ->
            Card(
                colors = CardDefaults.cardColors(containerColor = SurfaceCard),
                shape = RoundedCornerShape(14.dp),
                border = BorderStroke(1.dp, BorderSoft),
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { onStartPreset(preset) }
            ) {
                Row(
                    modifier = Modifier.padding(14.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = preset.name,
                            fontWeight = FontWeight.Bold,
                            fontSize = 15.sp,
                            color = BrandNavy
                        )
                        Spacer(Modifier.height(2.dp))
                        Text(
                            text = "${preset.category} • ${preset.subject}",
                            fontSize = 12.sp,
                            color = TextMuted,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        Spacer(Modifier.height(4.dp))
                        Text(
                            text = "+${preset.marksPerQuestion} / -${preset.negativeMarking} marking",
                            fontSize = 11.sp,
                            color = BrandBlue,
                            fontWeight = FontWeight.Medium
                        )
                    }
                    Spacer(Modifier.width(8.dp))
                    Button(
                        onClick = { onStartPreset(preset) },
                        contentPadding = PaddingValues(horizontal = 14.dp, vertical = 8.dp),
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        Icon(Icons.Rounded.PlayArrow, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Start")
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun ScannerTab(
    language: ExamLanguage,
    onLanguageChange: (ExamLanguage) -> Unit,
    onScanPaper: (rawText: String, examHint: String, imageBase64: String?, mimeType: String?) -> Unit
) {
    val context = LocalContext.current
    var examHint by remember { mutableStateOf("") }
    var rawText by remember { mutableStateOf("") }
    var selectedImageBase64 by remember { mutableStateOf<String?>(null) }
    var selectedImageMime by remember { mutableStateOf<String?>(null) }
    var selectedImageLabel by remember { mutableStateOf<String?>(null) }

    val imagePicker = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri: Uri? ->
        if (uri != null) {
            try {
                val bytes = context.contentResolver.openInputStream(uri)?.use { it.readBytes() }
                if (bytes != null && bytes.isNotEmpty()) {
                    selectedImageBase64 = Base64.encodeToString(bytes, Base64.NO_WRAP)
                    selectedImageMime = context.contentResolver.getType(uri) ?: "image/jpeg"
                    selectedImageLabel = "Image attached (${bytes.size / 1024} KB)"
                }
            } catch (_: Exception) {
                selectedImageLabel = "Could not read selected image."
            }
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Text("Paper Scanner & Answer Key", fontWeight = FontWeight.Bold, fontSize = 18.sp, color = BrandNavy)
            Text(
                "Upload a question paper photo or paste exam questions below to convert them into a timed CBT test with verified answers.",
                fontSize = 13.sp,
                color = TextMuted
            )
        }

        item {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(ExamLanguage.entries) { lang ->
                    FilterChip(
                        selected = language == lang,
                        onClick = { onLanguageChange(lang) },
                        label = { Text(lang.label) }
                    )
                }
            }
        }

        item {
            OutlinedTextField(
                value = examHint,
                onValueChange = { examHint = it },
                label = { Text("Exam Name (e.g. Rajasthan High Court / SSC CGL)") },
                modifier = Modifier.fillMaxWidth(),
                singleLine = true
            )
        }

        item {
            OutlinedButton(
                onClick = { imagePicker.launch("image/*") },
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(12.dp)
            ) {
                Icon(Icons.Rounded.UploadFile, contentDescription = null)
                Spacer(Modifier.width(8.dp))
                Text(selectedImageLabel ?: "Pick Question Paper Photo")
            }
            if (selectedImageBase64 != null) {
                TextButton(onClick = {
                    selectedImageBase64 = null
                    selectedImageMime = null
                    selectedImageLabel = null
                }) {
                    Icon(Icons.Rounded.Close, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("Remove image")
                }
            }
        }

        item {
            OutlinedTextField(
                value = rawText,
                onValueChange = { rawText = it },
                label = { Text("Or Paste Question Paper Text") },
                placeholder = { Text("1. Capital of India?\nA) Mumbai B) New Delhi C) Kolkata D) Chennai") },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(180.dp)
            )
        }

        item {
            Button(
                onClick = { onScanPaper(rawText, examHint, selectedImageBase64, selectedImageMime) },
                enabled = rawText.isNotBlank() || selectedImageBase64 != null || examHint.isNotBlank(),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp),
                shape = RoundedCornerShape(12.dp)
            ) {
                Icon(Icons.Rounded.AutoAwesome, contentDescription = null)
                Spacer(Modifier.width(8.dp))
                Text("Scan & Generate CBT Test", fontWeight = FontWeight.SemiBold)
            }
        }
    }
}

@Composable
private fun LiveExamsTab(
    rooms: List<LiveExamRoom>,
    onRefresh: () -> Unit,
    onJoinRoom: (LiveExamRoom) -> Unit
) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Live Exam Rooms", fontWeight = FontWeight.Bold, fontSize = 18.sp, color = BrandNavy)
                IconButton(onClick = onRefresh) {
                    Icon(Icons.Rounded.Refresh, contentDescription = "Refresh", tint = BrandBlue)
                }
            }
        }

        items(rooms) { room ->
            Card(
                colors = CardDefaults.cardColors(containerColor = SurfaceCard),
                shape = RoundedCornerShape(14.dp),
                border = BorderStroke(1.dp, BorderSoft),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(14.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = room.status.uppercase(),
                            color = BrandEmerald,
                            fontWeight = FontWeight.Bold,
                            fontSize = 11.sp
                        )
                        Text(
                            text = "${room.questionCount} Qs • ${room.durationMinutes} min",
                            color = TextMuted,
                            fontSize = 12.sp
                        )
                    }
                    Spacer(Modifier.height(6.dp))
                    Text(room.examName, fontWeight = FontWeight.Bold, fontSize = 15.sp, color = BrandNavy)
                    Text("${room.category} • ${room.subject}", fontSize = 12.sp, color = TextMuted)
                    Spacer(Modifier.height(10.dp))
                    Button(
                        onClick = { onJoinRoom(room) },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        Text("Start Live Test")
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun NativeTestRunnerScreen(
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
            val selected = answers[idx]
            when {
                selected == null -> skipped++
                selected == q.correctOptionIndex -> correct++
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
            title = { Text("Submit Test?", fontWeight = FontWeight.Bold) },
            text = {
                Text("Answered: ${answers.size} / ${paper.questions.size}\nUnanswered: ${paper.questions.size - answers.size}")
            },
            confirmButton = {
                Button(onClick = {
                    showSubmitDialog = false
                    finishTest()
                }) {
                    Text("Submit Now")
                }
            },
            dismissButton = {
                TextButton(onClick = { showSubmitDialog = false }) {
                    Text("Continue Test")
                }
            }
        )
    }

    Scaffold(
        containerColor = SurfaceBg,
        topBar = {
            TopAppBar(
                colors = TopAppBarDefaults.topAppBarColors(containerColor = BrandNavy),
                navigationIcon = {
                    IconButton(onClick = onExit) {
                        Icon(
                            imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                            contentDescription = "Exit",
                            tint = Color.White
                        )
                    }
                },
                title = {
                    Text(
                        text = paper.title,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        color = Color.White,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.SemiBold
                    )
                },
                actions = {
                    Surface(
                        color = if (remainingSeconds < 120) BrandRed else Color(0xFF1E293B),
                        shape = RoundedCornerShape(8.dp),
                        modifier = Modifier.padding(end = 10.dp)
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Rounded.Timer, contentDescription = null, tint = Color.White, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text(timerText, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                        }
                    }
                }
            )
        }
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            LinearProgressIndicator(
                progress = { (currentIndex + 1).toFloat() / paper.questions.size.toFloat() },
                modifier = Modifier.fillMaxWidth(),
                color = BrandBlue,
                trackColor = BorderSoft
            )

            // Compact Question Palette
            LazyRow(
                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                itemsIndexed(paper.questions) { idx, _ ->
                    val isCurrent = idx == currentIndex
                    val isAnswered = answers.containsKey(idx)
                    val isMarked = markedForReview[idx] == true
                    val bg = when {
                        isCurrent -> BrandBlue
                        isMarked -> BrandAmber
                        isAnswered -> BrandEmerald
                        else -> SurfaceCard
                    }
                    val fg = if (isCurrent || isMarked || isAnswered) Color.White else BrandNavy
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

            LazyColumn(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                item {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = SurfaceCard),
                        shape = RoundedCornerShape(16.dp),
                        border = BorderStroke(1.dp, BorderSoft),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Text(
                                    text = "Q${currentIndex + 1} • ${currentQ.section}",
                                    color = BrandBlue,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 12.sp
                                )
                                Text(
                                    text = currentQ.difficulty,
                                    color = TextMuted,
                                    fontSize = 11.sp
                                )
                            }
                            Spacer(Modifier.height(10.dp))
                            Text(
                                text = currentQ.questionText,
                                fontSize = 16.sp,
                                lineHeight = 23.sp,
                                color = BrandNavy,
                                fontWeight = FontWeight.Medium
                            )
                        }
                    }
                }

                itemsIndexed(currentQ.options) { optIdx, optText ->
                    val selected = answers[currentIndex] == optIdx
                    val label = ('A' + optIdx).toString()
                    Card(
                        shape = RoundedCornerShape(12.dp),
                        colors = CardDefaults.cardColors(
                            containerColor = if (selected) Color(0xFFEFF6FF) else SurfaceCard
                        ),
                        border = BorderStroke(
                            width = if (selected) 2.dp else 1.dp,
                            color = if (selected) BrandBlue else BorderSoft
                        ),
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
                                Text(
                                    text = label,
                                    color = if (selected) Color.White else BrandNavy,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 13.sp
                                )
                            }
                            Spacer(Modifier.width(12.dp))
                            Text(
                                text = optText,
                                color = BrandNavy,
                                fontSize = 14.sp,
                                lineHeight = 20.sp
                            )
                        }
                    }
                }
            }

            Surface(
                color = SurfaceCard,
                shadowElevation = 6.dp
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(12.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    OutlinedButton(
                        onClick = {
                            markedForReview[currentIndex] = !(markedForReview[currentIndex] ?: false)
                        },
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 10.dp)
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
                        modifier = Modifier.weight(1f)
                    ) {
                        Text("Prev")
                    }

                    if (currentIndex < paper.questions.lastIndex) {
                        Button(
                            onClick = { currentIndex++ },
                            modifier = Modifier.weight(1f)
                        ) {
                            Text("Next")
                        }
                    } else {
                        Button(
                            onClick = { showSubmitDialog = true },
                            colors = ButtonDefaults.buttonColors(containerColor = BrandEmerald),
                            modifier = Modifier.weight(1f)
                        ) {
                            Text("Submit")
                        }
                    }

                    TextButton(onClick = { showSubmitDialog = true }) {
                        Text("Finish", color = BrandEmerald, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun NativeResultScreen(
    summary: TestResultSummary,
    api: MostTestApi,
    language: ExamLanguage,
    onBackHome: () -> Unit,
    onRetake: () -> Unit
) {
    val scope = rememberCoroutineScope()
    val extraExplanations = remember { mutableStateMapOf<Int, String>() }

    Scaffold(
        containerColor = SurfaceBg,
        topBar = {
            TopAppBar(
                colors = TopAppBarDefaults.topAppBarColors(containerColor = BrandNavy),
                title = { Text("Result & Answer Key", color = Color.White, fontWeight = FontWeight.Bold) },
                navigationIcon = {
                    IconButton(onClick = onBackHome) {
                        Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Back", tint = Color.White)
                    }
                }
            )
        }
    ) { innerPadding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = BrandNavy),
                    shape = RoundedCornerShape(18.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(18.dp)) {
                        Text(summary.paper.title, color = Color(0xFFCBD5E1), fontSize = 13.sp)
                        Spacer(Modifier.height(6.dp))
                        Text(
                            text = "${"%.2f".format(summary.netScore)} / ${"%.0f".format(summary.maxScore)}",
                            color = Color.White,
                            fontSize = 30.sp,
                            fontWeight = FontWeight.Bold
                        )
                        Spacer(Modifier.height(10.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            StatPill("Correct", "${summary.correctCount}", BrandEmerald)
                            StatPill("Wrong", "${summary.wrongCount}", BrandRed)
                            StatPill("Skipped", "${summary.skippedCount}", BrandAmber)
                            StatPill("Accuracy", "${summary.accuracyPercent}%", BrandBlue)
                        }
                        Spacer(Modifier.height(14.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            Button(onClick = onRetake, modifier = Modifier.weight(1f)) {
                                Text("Retake")
                            }
                            OutlinedButton(
                                onClick = onBackHome,
                                modifier = Modifier.weight(1f),
                                border = BorderStroke(1.dp, Color(0xFF64748B))
                            ) {
                                Text("Home", color = Color.White)
                            }
                        }
                    }
                }
            }

            item {
                Text("Verified Answer Key", fontWeight = FontWeight.Bold, fontSize = 16.sp, color = BrandNavy)
            }

            itemsIndexed(summary.paper.questions) { idx, q: ExamQuestion ->
                val userPick = summary.answers[idx]
                val isCorrect = userPick == q.correctOptionIndex
                val correctLetter = ('A' + q.correctOptionIndex).toString()
                val shownExplanation = extraExplanations[idx] ?: q.explanation

                Card(
                    colors = CardDefaults.cardColors(containerColor = SurfaceCard),
                    shape = RoundedCornerShape(14.dp),
                    border = BorderStroke(1.dp, BorderSoft),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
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
                        Text(q.questionText, fontWeight = FontWeight.Medium, color = BrandNavy, fontSize = 14.sp)
                        Text(
                            text = "Correct Answer: ($correctLetter) ${q.options.getOrElse(q.correctOptionIndex) { "" }}",
                            color = BrandEmerald,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 13.sp
                        )
                        if (userPick != null && !isCorrect) {
                            Text(
                                text = "Your Answer: (${'A' + userPick}) ${q.options.getOrElse(userPick) { "" }}",
                                color = BrandRed,
                                fontSize = 12.sp
                            )
                        }
                        HorizontalDivider(color = BorderSoft)
                        Text(
                            text = shownExplanation.ifBlank { "Verified syllabus explanation." },
                            color = TextMuted,
                            fontSize = 12.sp,
                            lineHeight = 18.sp
                        )
                        TextButton(
                            onClick = {
                                scope.launch {
                                    extraExplanations[idx] = api.explainQuestion(q, userPick, language)
                                }
                            },
                            contentPadding = PaddingValues(0.dp)
                        ) {
                            Icon(Icons.Rounded.AutoAwesome, contentDescription = null, modifier = Modifier.size(16.dp))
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
private fun StatPill(label: String, value: String, color: Color) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(value, color = color, fontWeight = FontWeight.Bold, fontSize = 16.sp)
        Text(label, color = Color(0xFFCBD5E1), fontSize = 11.sp)
    }
}
