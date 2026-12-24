package com.mosttest.app.ui

import android.app.Activity
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Scaffold
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.mosttest.app.BuildConfig
import com.mosttest.app.data.ExamLanguage
import com.mosttest.app.data.ExamPaper
import com.mosttest.app.data.IndianExamsCatalog
import com.mosttest.app.data.LocalFallbackBank
import com.mosttest.app.data.LocalStorage
import com.mosttest.app.data.MainNavTab
import com.mosttest.app.data.MostTestApi
import com.mosttest.app.data.SignedInAccount
import com.mosttest.app.data.SubscriptionPaymentEntry
import com.mosttest.app.data.SubscriptionPlanOption
import com.mosttest.app.data.TestResultSummary
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlinx.coroutines.launch

private sealed interface AppRoute {
    data object MainTabs : AppRoute
    data class RunningCbt(val paper: ExamPaper, val liveRoomId: String? = null) : AppRoute
    data class AnswerKey(val paper: ExamPaper) : AppRoute
    data class Result(val summary: TestResultSummary) : AppRoute
}

@Composable
fun MostTestApp() {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val api = remember { MostTestApi() }
    val storage = remember {
        LocalFallbackBank.init(context)
        LocalStorage(context)
    }

    var signedInUser by remember { mutableStateOf(storage.loadSavedUser()) }
    var authProcessing by remember { mutableStateOf(false) }
    var authError by remember { mutableStateOf<String?>(null) }

    var activeTab by remember { mutableStateOf(MainNavTab.HOME) }
    var route by remember { mutableStateOf<AppRoute>(AppRoute.MainTabs) }
    var selectedLanguage by remember { mutableStateOf(ExamLanguage.BILINGUAL) }
    var selectedCount by remember { mutableIntStateOf(15) }

    var isLoading by remember { mutableStateOf(false) }
    var loadingMessage by remember { mutableStateOf("Preparing test paper...") }

    var freeTestsUsed by remember { mutableIntStateOf(storage.loadFreeTestsUsed()) }
    val freeTestsRemaining = (2 - freeTestsUsed).coerceAtLeast(0)
    var activeSubscription by remember {
        mutableStateOf(storage.loadSubscription()?.takeIf { it.isActive() })
    }
    var payments by remember { mutableStateOf(storage.loadPayments()) }
    val hasActivePass = activeSubscription?.isActive() == true

    var showPassDialog by remember { mutableStateOf(false) }
    var pendingPassLabel by remember { mutableStateOf<String?>(null) }
    var pendingPassAction by remember { mutableStateOf<(() -> Unit)?>(null) }

    var liveRooms by remember { mutableStateOf(LocalFallbackBank.defaultLiveRooms()) }
    var schedule by remember { mutableStateOf(storage.loadSchedule() ?: IndianExamsCatalog.defaultSchedule()) }
    val books = remember { IndianExamsCatalog.defaultBookPlans() }
    val builtInPapers = remember { IndianExamsCatalog.defaultBuiltInPapers() }
    var savedPapers by remember { mutableStateOf(storage.loadSavedPaperTitles()) }
    var attempts by remember { mutableStateOf(storage.loadAttempts()) }

    LaunchedEffect(Unit) {
        liveRooms = api.fetchLiveRooms()
    }

    fun signInWithGoogle() {
        val activity = context as? Activity
        if (activity == null) {
            authError = "Unable to open Google Sign-In dialog."
            return
        }
        val clientId = BuildConfig.GOOGLE_WEB_CLIENT_ID
        if (clientId.isBlank()) {
            authError = "Google Web Client ID is not configured."
            return
        }
        scope.launch {
            authProcessing = true
            authError = null
            try {
                val credentialManager = CredentialManager.create(activity)
                val signInOption = GetSignInWithGoogleOption.Builder(serverClientId = clientId)
                    .build()
                val request = GetCredentialRequest.Builder()
                    .addCredentialOption(signInOption)
                    .build()
                val response = credentialManager.getCredential(request = request, context = activity)
                val cred = response.credential
                if (cred is CustomCredential &&
                    cred.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
                ) {
                    val gCred = GoogleIdTokenCredential.createFrom(cred.data)
                    val account = SignedInAccount(
                        displayName = gCred.displayName ?: "Student",
                        email = gCred.id,
                        idToken = gCred.idToken
                    )
                    storage.saveUser(account)
                    storage.saveCandidateName(account.displayName)
                    signedInUser = account
                } else {
                    authError = "Unexpected credential returned by Google. Please try again."
                }
            } catch (_: GetCredentialCancellationException) {
                authError = null
            } catch (e: GetCredentialException) {
                val raw = e.errorMessage?.toString().orEmpty()
                authError = if (raw.contains("28444") || raw.contains("Developer console", ignoreCase = true) || raw.contains("10:")) {
                    "Google Sign-In ke liye Firebase/Google Cloud mein package 'com.mosttest.app' aur is APK ka SHA-1 add karna hoga. Abhi test karne ke liye neeche 'Continue without Google (2 Free Tests)' dabaiye."
                } else {
                    raw.ifBlank { "Google Sign-In unavailable on this build. Tap 'Continue without Google (2 Free Tests)' below." }
                }
            } catch (e: Exception) {
                authError = e.localizedMessage ?: "Google Sign-In failed. Please try again."
            } finally {
                authProcessing = false
            }
        }
    }

    fun requireSubscription(label: String, action: () -> Unit) {
        if (hasActivePass || freeTestsUsed < 2) {
            action()
        } else {
            pendingPassLabel = label
            pendingPassAction = action
            showPassDialog = true
        }
    }

    fun launchCbt(paper: ExamPaper, liveRoomId: String? = null) {
        if (!hasActivePass) {
            freeTestsUsed = storage.incrementFreeTestsUsed()
        }
        route = AppRoute.RunningCbt(paper, liveRoomId)
    }

    fun saveAndOpenPaper(paper: ExamPaper, startNow: Boolean) {
        savedPapers = storage.savePaper(paper)
        if (startNow) launchCbt(paper) else route = AppRoute.AnswerKey(paper)
    }

    // Match Preview: show Google Sign-In Entry Page before entering the app
    if (signedInUser == null) {
        GoogleSignInScreen(
            processing = authProcessing,
            authError = authError,
            onSignInWithGoogle = { signInWithGoogle() },
            onContinueAsGuest = {
                val guest = SignedInAccount(
                    displayName = "Student",
                    email = "student@mosttest.app",
                    isGuest = true
                )
                storage.saveUser(guest)
                signedInUser = guest
                authError = null
            }
        )
        return
    }

    if (showPassDialog) {
        SubscriptionPassDialog(
            user = signedInUser,
            freeTestsRemaining = freeTestsRemaining,
            activeSubscription = activeSubscription,
            payments = payments,
            pendingLabel = pendingPassLabel,
            onDismiss = {
                showPassDialog = false
                pendingPassLabel = null
                pendingPassAction = null
            },
            onActivatePlan = { plan: SubscriptionPlanOption, method: String, upiId: String ->
                val now = System.currentTimeMillis()
                val isAutopay = plan.id == "autopay_1_699"
                val sub = com.mosttest.app.data.ActiveSubscription(
                    planId = plan.id,
                    planTitle = plan.title,
                    paymentMethod = method,
                    upiId = upiId,
                    activatedAtMillis = now,
                    expiresAtMillis = now + plan.durationDays.toLong() * 86_400_000L,
                    isAutopayTrial = isAutopay
                )
                storage.saveSubscription(sub)
                activeSubscription = sub
                val dateLabel = SimpleDateFormat("dd MMM yyyy", Locale.ENGLISH).format(Date(now))
                val entry = SubscriptionPaymentEntry(
                    id = "pay-$now",
                    planTitle = plan.title,
                    amountInr = plan.amountInr,
                    method = method,
                    dateLabel = dateLabel
                )
                payments = storage.recordPayment(entry)
                val nextAction = pendingPassAction
                showPassDialog = false
                pendingPassLabel = null
                pendingPassAction = null
                nextAction?.invoke()
            },
            onCancelPass = {
                storage.saveSubscription(null)
                activeSubscription = null
            },
            onSignOut = {
                storage.saveUser(null)
                signedInUser = null
                showPassDialog = false
                pendingPassLabel = null
                pendingPassAction = null
                route = AppRoute.MainTabs
            }
        )
    }

    when (val current = route) {
        is AppRoute.RunningCbt -> {
            CbtExamRunnerScreen(
                paper = current.paper,
                onExit = { route = AppRoute.MainTabs },
                onSubmit = { summary ->
                    scope.launch {
                        val roomId = current.liveRoomId
                        val finalSummary = if (roomId != null) {
                            val serverRank = api.submitLiveResult(
                                roomId = roomId,
                                candidateName = signedInUser?.displayName ?: "Student",
                                score = summary.netScore,
                                maxScore = summary.maxScore,
                                accuracyPercent = summary.accuracyPercent,
                                timeTakenSeconds = summary.timeTakenSeconds
                            )
                            val fallbackRank = (100 - summary.accuracyPercent).coerceAtLeast(1)
                            summary.copy(liveRank = serverRank ?: fallbackRank)
                        } else {
                            summary
                        }
                        attempts = storage.saveAttempt(finalSummary)
                        route = AppRoute.Result(finalSummary)
                    }
                }
            )
        }

        is AppRoute.AnswerKey -> {
            AnswerKeyScreen(
                paper = current.paper,
                api = api,
                language = selectedLanguage,
                onStartExam = {
                    requireSubscription(current.paper.title) {
                        launchCbt(current.paper)
                    }
                },
                onBack = { route = AppRoute.MainTabs }
            )
        }

        is AppRoute.Result -> {
            TestResultScreen(
                summary = current.summary,
                api = api,
                language = selectedLanguage,
                onBackHome = {
                    activeTab = MainNavTab.HOME
                    route = AppRoute.MainTabs
                },
                onViewAnswerKey = { route = AppRoute.AnswerKey(current.summary.paper) },
                onRetake = {
                    requireSubscription(current.summary.paper.title) {
                        launchCbt(current.summary.paper)
                    }
                }
            )
        }

        AppRoute.MainTabs -> {
            val activeSub = activeSubscription
            val passLabel = when {
                activeSub != null && activeSub.isActive() -> {
                    val days = activeSub.daysLeft()
                    if (activeSub.isAutopayTrial) "Autopay · ${days}d" else "Pass · ${days}d"
                }
                freeTestsRemaining > 0 -> "Unlock Pass"
                else -> "Renew Pass"
            }
            Scaffold(
                containerColor = SurfaceBg,
                topBar = {
                    MostTestTopBar(
                        title = activeTab.topBarTitle,
                        passLabel = passLabel,
                        hasActivePass = hasActivePass,
                        onLogoClick = { activeTab = MainNavTab.HOME },
                        onPassClick = {
                            pendingPassLabel = null
                            pendingPassAction = null
                            showPassDialog = true
                        }
                    )
                },
                bottomBar = {
                    MostTestBottomBar(
                        activeTab = activeTab,
                        liveCount = liveRooms.size,
                        onSelectTab = { activeTab = it }
                    )
                }
            ) { innerPadding ->
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(innerPadding)
                ) {
                    when (activeTab) {
                        MainNavTab.HOME -> HomeScreen(
                            candidateName = signedInUser?.displayName ?: "Student",
                            liveRooms = liveRooms,
                            schedule = schedule,
                            builtInPapers = builtInPapers,
                            attemptCount = attempts.size,
                            questionCount = selectedCount,
                            onQuestionCountChange = { selectedCount = it },
                            language = selectedLanguage,
                            onLanguageChange = { selectedLanguage = it },
                            freeTestsRemaining = freeTestsRemaining,
                            hasActivePass = hasActivePass,
                            onOpenLiveTab = { activeTab = MainNavTab.LIVE },
                            onOpenScannerTab = { activeTab = MainNavTab.SCANNER },
                            onOpenScheduleTab = { activeTab = MainNavTab.SCHEDULE },
                            onLaunchStateExam = { group, exam ->
                                requireSubscription("${group.stateName} · ${exam.shortLabel}") {
                                    scope.launch {
                                        isLoading = true
                                        loadingMessage = "Building ${group.stateName} · ${exam.shortLabel} ($selectedCount Q)..."
                                        val paper = api.generateExam(
                                            examName = "${group.stateName} — ${exam.examName}",
                                            category = "${group.stateName} Govt Job",
                                            subject = exam.subjects,
                                            questionCount = selectedCount,
                                            language = selectedLanguage,
                                            marksPerQuestion = exam.marksPerQuestion,
                                            negativeMarking = exam.negativeMarking
                                        )
                                        isLoading = false
                                        saveAndOpenPaper(paper, startNow = true)
                                    }
                                }
                            },
                            onLaunchPreset = { preset, startNow ->
                                val runner = {
                                    scope.launch {
                                        isLoading = true
                                        loadingMessage = "Building ${preset.name} ($selectedCount Q)..."
                                        val paper = api.generateExam(
                                            examName = preset.name,
                                            category = preset.category,
                                            subject = preset.subjects.firstOrNull() ?: "Full Syllabus",
                                            questionCount = selectedCount,
                                            language = selectedLanguage,
                                            marksPerQuestion = preset.marksPerQuestion,
                                            negativeMarking = preset.negativeMarking
                                        )
                                        isLoading = false
                                        saveAndOpenPaper(paper, startNow = startNow)
                                    }
                                }
                                if (startNow) requireSubscription(preset.name) { runner() } else runner()
                            },
                            onLaunchCustom = { name, subj, diff, startNow ->
                                val runner = {
                                    scope.launch {
                                        isLoading = true
                                        loadingMessage = "Building $name ($selectedCount Q)..."
                                        val paper = api.generateExam(
                                            examName = name,
                                            category = "Custom",
                                            subject = subj,
                                            questionCount = selectedCount,
                                            language = selectedLanguage,
                                            difficulty = diff
                                        )
                                        isLoading = false
                                        saveAndOpenPaper(paper, startNow = startNow)
                                    }
                                }
                                if (startNow) requireSubscription(name) { runner() } else runner()
                            },
                            onLaunchPaper = { paper ->
                                requireSubscription(paper.title) { launchCbt(paper) }
                            },
                            onViewAnswerKey = { paper -> route = AppRoute.AnswerKey(paper) },
                            onJoinLiveRoom = { room ->
                                requireSubscription(room.examName) {
                                    scope.launch {
                                        isLoading = true
                                        loadingMessage = "Joining ${room.examName}..."
                                        val paper = api.startLiveRoom(room, selectedLanguage)
                                        isLoading = false
                                        launchCbt(paper, liveRoomId = room.id)
                                    }
                                }
                            },
                            onStartSlot = { slot ->
                                requireSubscription(slot.subject) {
                                    scope.launch {
                                        isLoading = true
                                        loadingMessage = "Starting ${slot.subject}..."
                                        val paper = api.generateExam(
                                            examName = slot.examName,
                                            category = "Daily Schedule",
                                            subject = slot.subject,
                                            questionCount = slot.questionCount,
                                            language = selectedLanguage
                                        )
                                        isLoading = false
                                        saveAndOpenPaper(paper, startNow = true)
                                    }
                                }
                            }
                        )

                        MainNavTab.LIVE -> LiveArenaScreen(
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
                                requireSubscription(room.examName) {
                                    scope.launch {
                                        isLoading = true
                                        loadingMessage = "Loading ${room.examName}..."
                                        val paper = api.startLiveRoom(room, selectedLanguage)
                                        isLoading = false
                                        launchCbt(paper, liveRoomId = room.id)
                                    }
                                }
                            }
                        )

                        MainNavTab.SCHEDULE -> DailyScheduleScreen(
                            schedule = schedule,
                            books = books,
                            onStartSlot = { slot ->
                                requireSubscription(slot.subject) {
                                    scope.launch {
                                        isLoading = true
                                        loadingMessage = "Preparing ${slot.subject}..."
                                        val paper = api.generateExam(
                                            examName = slot.examName,
                                            category = "Daily Schedule",
                                            subject = slot.subject,
                                            questionCount = slot.questionCount,
                                            language = selectedLanguage
                                        )
                                        isLoading = false
                                        saveAndOpenPaper(paper, startNow = true)
                                    }
                                }
                            },
                            onToggleNotify = { id ->
                                schedule = schedule.map { if (it.id == id) it.copy(notifyEnabled = !it.notifyEnabled) else it }
                                storage.saveSchedule(schedule)
                            },
                            onDeleteSlot = { id ->
                                schedule = schedule.filter { it.id != id }
                                storage.saveSchedule(schedule)
                            },
                            onAddSlot = { slot ->
                                schedule = schedule + slot
                                storage.saveSchedule(schedule)
                            },
                            onStartBookChapter = { book, idx ->
                                val ch = book.chapters.getOrNull(idx) ?: return@DailyScheduleScreen
                                requireSubscription("${book.bookTitle} Ch. ${ch.chapterNumber}") {
                                    scope.launch {
                                        isLoading = true
                                        loadingMessage = "Building Ch. ${ch.chapterNumber}: ${ch.title}..."
                                        val paper = api.generateExam(
                                            examName = "${book.bookTitle} — Ch. ${ch.chapterNumber}",
                                            category = book.examTarget,
                                            subject = ch.title,
                                            questionCount = 10,
                                            language = selectedLanguage
                                        )
                                        isLoading = false
                                        saveAndOpenPaper(paper, startNow = true)
                                    }
                                }
                            }
                        )

                        MainNavTab.SCANNER -> PaperScannerScreen(
                            language = selectedLanguage,
                            onLanguageChange = { selectedLanguage = it },
                            onScanPaper = { rawText, hint, b64, mime ->
                                scope.launch {
                                    isLoading = true
                                    loadingMessage = "Scanning paper & building verified Answer Key..."
                                    val paper = api.scanPaper(rawText, hint, b64, mime, selectedLanguage)
                                    isLoading = false
                                    saveAndOpenPaper(paper, startNow = false)
                                }
                            }
                        )

                        MainNavTab.PAPERS -> MyPapersHistoryScreen(
                            savedPapers = savedPapers,
                            builtInPapers = builtInPapers,
                            attempts = attempts,
                            onStartPaper = { paper ->
                                requireSubscription(paper.title) { launchCbt(paper) }
                            },
                            onViewAnswerKey = { paper -> route = AppRoute.AnswerKey(paper) },
                            onDeletePaper = { id -> savedPapers = storage.deletePaper(id) },
                            onClearHistory = {
                                storage.clearAttempts()
                                attempts = emptyList()
                            },
                            onOpenScanner = { activeTab = MainNavTab.SCANNER }
                        )
                    }

                    if (isLoading) {
                        LoadingOverlay(loadingMessage)
                    }
                }
            }
        }
    }
}
