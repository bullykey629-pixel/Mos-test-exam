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
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import com.google.android.gms.auth.api.signin.GoogleSignIn
import com.google.android.gms.auth.api.signin.GoogleSignInOptions
import com.google.android.gms.auth.api.signin.GoogleSignInStatusCodes
import com.google.android.gms.common.api.ApiException
import com.mosttest.app.BuildConfig
import com.mosttest.app.RazorpayCheckoutBridge
import com.mosttest.app.data.ActiveSubscription
import com.mosttest.app.data.ExamLanguage
import com.razorpay.Checkout
import org.json.JSONObject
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
import android.content.Context
import android.content.ContextWrapper
import android.content.pm.PackageManager
import android.os.Build
import java.security.MessageDigest
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull

private tailrec fun Context.findActivity(): Activity? = when (this) {
    is Activity -> this
    is ContextWrapper -> baseContext.findActivity()
    else -> null
}

private fun getInstalledApkSha1(context: Context): String {
    return try {
        val pm = context.packageManager
        val certBytes = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            val info = pm.getPackageInfo(context.packageName, PackageManager.GET_SIGNING_CERTIFICATES)
            val signingInfo = info.signingInfo ?: return "unknown"
            val sigs = if (signingInfo.hasMultipleSigners()) signingInfo.apkContentsSigners else signingInfo.signingCertificateHistory
            sigs.firstOrNull()?.toByteArray() ?: return "unknown"
        } else {
            @Suppress("DEPRECATION")
            val info = pm.getPackageInfo(context.packageName, PackageManager.GET_SIGNATURES)
            @Suppress("DEPRECATION")
            info.signatures?.firstOrNull()?.toByteArray() ?: return "unknown"
        }
        val digest = MessageDigest.getInstance("SHA-1").digest(certBytes)
        digest.joinToString(":") { "%02X".format(it) }
    } catch (_: Exception) {
        "unknown"
    }
}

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

    var signedInUser by remember { mutableStateOf(storage.loadSavedUser()?.takeIf { !it.isGuest }) }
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
    var payProcessing by remember { mutableStateOf(false) }
    var payError by remember { mutableStateOf<String?>(null) }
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

    LaunchedEffect(signedInUser?.idToken, signedInUser?.firebaseIdToken) {
        val currentUser = signedInUser
        if (currentUser != null && !currentUser.isGuest && currentUser.firebaseIdToken.isBlank() && currentUser.idToken.isNotBlank()) {
            val fbAuth = withTimeoutOrNull(10_000L) {
                api.exchangeGoogleTokenForFirebase(currentUser.idToken)
            }
            if (fbAuth != null && signedInUser?.email == currentUser.email) {
                val updated = currentUser.copy(
                    firebaseIdToken = fbAuth.first,
                    firebaseRefreshToken = fbAuth.second,
                    firebaseUid = fbAuth.third
                )
                storage.saveUser(updated)
                signedInUser = updated
            }
        }
    }

    val googleSignInClient = remember(context) {
        val gso = GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
            .requestIdToken(BuildConfig.GOOGLE_WEB_CLIENT_ID)
            .requestEmail()
            .requestProfile()
            .build()
        GoogleSignIn.getClient(context, gso)
    }

    val googleSignInLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.StartActivityForResult()
    ) { result ->
        authProcessing = false
        try {
            val task = GoogleSignIn.getSignedInAccountFromIntent(result.data)
            val gAccount = task.getResult(ApiException::class.java)
            val account = SignedInAccount(
                displayName = gAccount.displayName ?: gAccount.givenName ?: "Student",
                email = gAccount.email ?: "student@mosttest.app",
                idToken = gAccount.idToken.orEmpty()
            )
            storage.saveUser(account)
            storage.saveCandidateName(account.displayName)
            signedInUser = account
            authError = null
        } catch (e: ApiException) {
            val code = e.statusCode
            val codeName = GoogleSignInStatusCodes.getStatusCodeString(code)
            val activity = context.findActivity()
            val apkSha1 = if (activity != null) getInstalledApkSha1(activity) else "unknown"
            authError = when (code) {
                GoogleSignInStatusCodes.SIGN_IN_CANCELLED ->
                    "Google Sign-In cancel ho gaya ($codeName). Aage badhne ke liye apna Google account choose karke continue karein."
                GoogleSignInStatusCodes.DEVELOPER_ERROR ->
                    "Developer Error (10): Firebase me package 'com.mosttest.app' aur is APK ka SHA-1 match hona chahiye.\nAPK SHA-1: $apkSha1"
                GoogleSignInStatusCodes.SIGN_IN_FAILED ->
                    "Google Sign-In Failed (12500): Firebase Console → Authentication → Sign-in method me Google aur OAuth Consent Screen check karein.\nAPK SHA-1: $apkSha1"
                GoogleSignInStatusCodes.NETWORK_ERROR ->
                    "Network error: Internet connection check karke dubara try karein."
                else ->
                    "Google Sign-In error ($code: $codeName)\nAPK SHA-1: $apkSha1"
            }
        } catch (e: Exception) {
            authError = e.localizedMessage ?: "Google Sign-In failed. Please try again."
        }
    }

    fun signInWithGoogle() {
        val clientId = BuildConfig.GOOGLE_WEB_CLIENT_ID
        if (clientId.isBlank()) {
            authError = "Google Web Client ID is not configured."
            return
        }
        authProcessing = true
        authError = null
        googleSignInClient.signOut().addOnCompleteListener {
            try {
                googleSignInLauncher.launch(googleSignInClient.signInIntent)
            } catch (e: Exception) {
                authProcessing = false
                authError = e.localizedMessage ?: "Unable to open Google Sign-In."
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

    // Match Preview: show Google Sign-In Entry Page only (no guest bypass)
    if (signedInUser == null) {
        GoogleSignInScreen(
            processing = authProcessing,
            authError = authError,
            onSignInWithGoogle = { signInWithGoogle() }
        )
    } else {
        if (showPassDialog) {
            SubscriptionPassDialog(
                user = signedInUser,
                freeTestsRemaining = freeTestsRemaining,
                activeSubscription = activeSubscription,
                payments = payments,
                pendingLabel = pendingPassLabel,
                isProcessing = payProcessing,
                paymentError = payError,
                onDismiss = {
                    if (!payProcessing) {
                        showPassDialog = false
                        payError = null
                        pendingPassLabel = null
                        pendingPassAction = null
                    }
                },
                onActivatePlan = { plan: SubscriptionPlanOption, method: String, upiId: String ->
                    val activity = context.findActivity()
                val currentUser = signedInUser
                if (activity == null || currentUser == null) {
                    payError = "Please sign in with Google before paying."
                    return@SubscriptionPassDialog
                }
                scope.launch {
                    payProcessing = true
                    payError = null
                    try {
                        // Ensure we hold a valid Firebase ID token for the live Razorpay backend
                        var activeAccount = currentUser
                        val initialFbToken = when {
                            activeAccount.firebaseRefreshToken.isNotBlank() -> {
                                val refreshed = api.refreshFirebaseToken(activeAccount.firebaseRefreshToken)
                                if (refreshed != null) {
                                    activeAccount = activeAccount.copy(
                                        firebaseIdToken = refreshed.first,
                                        firebaseRefreshToken = refreshed.second
                                    )
                                    storage.saveUser(activeAccount)
                                    signedInUser = activeAccount
                                    refreshed.first
                                } else {
                                    activeAccount.firebaseIdToken
                                }
                            }
                            activeAccount.firebaseIdToken.isNotBlank() -> activeAccount.firebaseIdToken
                            activeAccount.idToken.isNotBlank() -> {
                                val exchanged = api.exchangeGoogleTokenForFirebase(activeAccount.idToken)
                                if (exchanged != null) {
                                    activeAccount = activeAccount.copy(
                                        firebaseIdToken = exchanged.first,
                                        firebaseRefreshToken = exchanged.second,
                                        firebaseUid = exchanged.third
                                    )
                                    storage.saveUser(activeAccount)
                                    signedInUser = activeAccount
                                    exchanged.first
                                } else ""
                            }
                            else -> ""
                        }

                        if (initialFbToken.isBlank()) {
                            payError = "Session expired. Please tap Sign Out and sign in with Google again before paying."
                            payProcessing = false
                            return@launch
                        }

                        val orderResult = api.createRazorpayOrder(
                            firebaseIdToken = initialFbToken,
                            purpose = plan.id,
                            upiId = upiId
                        )
                        val order = orderResult.getOrElse { err ->
                            payError = err.message ?: "Could not start Razorpay checkout."
                            payProcessing = false
                            return@launch
                        }

                        val tokenForVerify = initialFbToken
                        RazorpayCheckoutBridge.onSuccess = { orderId, paymentId, signature ->
                            scope.launch {
                                val finalOrderId = orderId.ifBlank { order.orderId }
                                val verifyResult = api.verifyRazorpayPayment(
                                    firebaseIdToken = tokenForVerify,
                                    orderId = finalOrderId,
                                    paymentId = paymentId,
                                    signature = signature,
                                    purpose = plan.id
                                )
                                val verified = verifyResult.getOrElse { err ->
                                    payError = err.message ?: "Payment verification failed. Contact support with ID: $paymentId"
                                    payProcessing = false
                                    return@launch
                                }
                                val now = System.currentTimeMillis()
                                val isAutopay = plan.id == "autopay_1_699"
                                val sub = ActiveSubscription(
                                    planId = plan.id,
                                    planTitle = plan.title,
                                    paymentMethod = verified.methodLabel.ifBlank { method },
                                    upiId = verified.vpa.ifBlank { upiId },
                                    activatedAtMillis = now,
                                    expiresAtMillis = now + plan.durationDays.toLong() * 86_400_000L,
                                    isAutopayTrial = isAutopay
                                )
                                storage.saveSubscription(sub)
                                activeSubscription = sub
                                val dateLabel = SimpleDateFormat("dd MMM yyyy", Locale.ENGLISH).format(Date(now))
                                val entry = SubscriptionPaymentEntry(
                                    id = verified.paymentId.ifBlank { "pay-$now" },
                                    planTitle = plan.title,
                                    amountInr = if (verified.amountInr > 0) verified.amountInr else plan.amountInr,
                                    method = verified.methodLabel.ifBlank { method },
                                    dateLabel = dateLabel
                                )
                                payments = storage.recordPayment(entry)
                                val nextAction = pendingPassAction
                                payProcessing = false
                                payError = null
                                showPassDialog = false
                                pendingPassLabel = null
                                pendingPassAction = null
                                nextAction?.invoke()
                            }
                        }
                        RazorpayCheckoutBridge.onError = { _, message ->
                            payProcessing = false
                            payError = message
                        }

                        val checkout = Checkout()
                        checkout.setKeyID(order.keyId)
                        val options = JSONObject()
                            .put("name", "Mock Test")
                            .put("description", order.description)
                            .put("order_id", order.orderId)
                            .put("currency", order.currency)
                            .put("amount", order.amount)
                            .put(
                                "prefill",
                                JSONObject().apply {
                                    put("email", activeAccount.email)
                                    put("name", activeAccount.displayName)
                                    if (upiId.isNotBlank()) put("vpa", upiId)
                                }
                            )
                            .put("theme", JSONObject().put("color", "#2563EB"))
                        checkout.open(activity, options)
                    } catch (e: Exception) {
                        RazorpayCheckoutBridge.clear()
                        payProcessing = false
                        payError = e.localizedMessage ?: "Unable to open Razorpay Checkout."
                    }
                }
            },
            onCancelPass = {
                storage.saveSubscription(null)
                activeSubscription = null
            },
            onSignOut = {
                RazorpayCheckoutBridge.clear()
                googleSignInClient.signOut()
                storage.saveUser(null)
                signedInUser = null
                showPassDialog = false
                payProcessing = false
                payError = null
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
}
