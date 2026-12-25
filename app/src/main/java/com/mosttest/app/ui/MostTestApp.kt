package com.mosttest.app.ui

import android.Manifest
import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import android.content.pm.PackageManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Scaffold
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import com.google.android.gms.auth.api.signin.GoogleSignIn
import com.google.android.gms.auth.api.signin.GoogleSignInOptions
import com.google.android.gms.auth.api.signin.GoogleSignInStatusCodes
import com.google.android.gms.common.api.ApiException
import com.mosttest.app.BuildConfig
import com.mosttest.app.RazorpayCheckoutBridge
import com.mosttest.app.data.ActiveSubscription
import com.mosttest.app.data.ExamLanguage
import com.mosttest.app.data.ExamPaper
import com.mosttest.app.data.IndianExamsCatalog
import com.mosttest.app.data.LiveExamRoom
import com.mosttest.app.data.LocalFallbackBank
import com.mosttest.app.data.LocalStorage
import com.mosttest.app.data.MainNavTab
import com.mosttest.app.data.MostTestApi
import com.mosttest.app.data.NotificationHelper
import com.mosttest.app.data.NotificationLogItem
import com.mosttest.app.data.SignedInAccount
import com.mosttest.app.data.SubscriptionPaymentEntry
import com.mosttest.app.data.SubscriptionPlanOption
import com.mosttest.app.data.TestResultSummary
import com.razorpay.Checkout
import java.security.MessageDigest
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull
import org.json.JSONObject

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
fun MostTestApp(
    requestedTabName: String? = null,
    onConsumeRequestedTab: () -> Unit = {}
) {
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
    var onlineUsers by remember { mutableIntStateOf(1) }
    var isLiveConnected by remember { mutableStateOf(false) }
    var schedule by remember { mutableStateOf(storage.loadSchedule() ?: IndianExamsCatalog.defaultSchedule()) }
    val books = remember { IndianExamsCatalog.defaultBookPlans() }
    val builtInPapers = remember { IndianExamsCatalog.defaultBuiltInPapers() }
    var savedPapers by remember { mutableStateOf(storage.loadSavedPaperTitles()) }
    var attempts by remember { mutableStateOf(storage.loadAttempts()) }

    var notificationsEnabled by remember { mutableStateOf(storage.loadNotificationsEnabled()) }
    var notifiedLiveRoomIds by remember { mutableStateOf(storage.loadNotifiedLiveRoomIds()) }
    var hasNotificationPermission by remember { mutableStateOf(NotificationHelper.hasNotificationPermission(context)) }
    var askedPermissionOnce by remember { mutableStateOf(false) }
    var notificationLog by remember { mutableStateOf<List<NotificationLogItem>>(emptyList()) }
    var activeBannerNotif by remember { mutableStateOf<NotificationLogItem?>(null) }
    var showNotificationsDialog by remember { mutableStateOf(false) }
    val firedAlertKeys = remember { mutableSetOf<String>() }
    val mainHandler = remember { Handler(Looper.getMainLooper()) }

    fun pushAlert(
        idKey: String,
        title: String,
        message: String,
        timeWindow: String,
        category: String,
        roomId: String? = null,
        kind: String = "live",
        showSystem: Boolean = true,
        showBanner: Boolean = true
    ) {
        val item = NotificationLogItem(
            id = idKey,
            roomId = roomId,
            title = title,
            message = message,
            timeWindow = timeWindow,
            category = category,
            kind = kind,
            read = false
        )
        notificationLog = (listOf(item) + notificationLog.filterNot { it.id == idKey }).take(30)
        if (showBanner) {
            activeBannerNotif = item
        }
        if (showSystem && notificationsEnabled && NotificationHelper.hasNotificationPermission(context)) {
            hasNotificationPermission = true
            NotificationHelper.showLiveNotification(
                context = context,
                idKey = idKey,
                title = title,
                message = message,
                targetTab = if (kind == "schedule") "SCHEDULE" else "LIVE",
                roomId = roomId
            )
        }
    }

    fun checkAndTriggerAlerts() {
        val permGranted = NotificationHelper.hasNotificationPermission(context)
        hasNotificationPermission = permGranted
        if (!notificationsEnabled) return

        val ist = NotificationHelper.getIstClockSnapshot()

        liveRooms
            .filter { it.id in notifiedLiveRoomIds }
            .forEach { room ->
                val st = room.computeIstStatus(ist.dayOfWeek, ist.minutesOfDay)
                if (st == "LIVE") {
                    val key = "room-live-${room.id}-${ist.dateKey}"
                    if (firedAlertKeys.add(key) && !NotificationHelper.hasAlreadyFiredToday(context, key)) {
                        NotificationHelper.markFiredToday(context, key)
                        pushAlert(
                            idKey = key,
                            title = "LIVE NOW: ${room.examName}",
                            message = "${room.subject} · ${room.questionCount} Qs (${room.startTimeLabel}–${room.endTimeLabel} IST)",
                            timeWindow = "LIVE NOW",
                            category = room.category,
                            roomId = room.id,
                            kind = "live"
                        )
                    }
                } else if (st == "UPCOMING" && room.daysOfWeek.contains(ist.dayOfWeek)) {
                    val startMin = NotificationHelper.parseHHMMToMinutes(room.startTime)
                    if (startMin != null) {
                        val gap = startMin - ist.minutesOfDay
                        if (gap in 1..15) {
                            val key = "room-soon-${room.id}-${ist.dateKey}"
                            if (firedAlertKeys.add(key) && !NotificationHelper.hasAlreadyFiredToday(context, key)) {
                                NotificationHelper.markFiredToday(context, key)
                                pushAlert(
                                    idKey = key,
                                    title = "Starting in ${gap}m: ${room.examName}",
                                    message = "${room.subject} begins at ${room.startTimeLabel} IST.",
                                    timeWindow = room.startTimeLabel,
                                    category = room.category,
                                    roomId = room.id,
                                    kind = "live"
                                )
                            }
                        }
                    }
                }
            }

        schedule.forEach { slot ->
            if (!slot.notifyEnabled) return@forEach
            val startMin = NotificationHelper.parseHHMMToMinutes(slot.startTime) ?: return@forEach
            val endMin = NotificationHelper.parseHHMMToMinutes(slot.endTime) ?: (startMin + 60)
            if (ist.minutesOfDay in startMin..endMin) {
                val key = "slot-live-${slot.id}-${ist.dateKey}"
                if (firedAlertKeys.add(key) && !NotificationHelper.hasAlreadyFiredToday(context, key)) {
                    NotificationHelper.markFiredToday(context, key)
                    pushAlert(
                        idKey = key,
                        title = "Scheduled Test Live: ${slot.subject}",
                        message = "${slot.examName} (${slot.startTime}–${slot.endTime} IST) window is active now.",
                        timeWindow = "${slot.startTime}–${slot.endTime}",
                        category = "Daily Timetable",
                        kind = "schedule"
                    )
                }
            } else {
                val gap = startMin - ist.minutesOfDay
                if (gap in 1..15) {
                    val key = "slot-soon-${slot.id}-${ist.dateKey}"
                    if (firedAlertKeys.add(key)) {
                        pushAlert(
                            idKey = key,
                            title = "Daily Test in ${gap}m: ${slot.subject}",
                            message = "${slot.examName} starts at ${slot.startTime} IST.",
                            timeWindow = slot.startTime,
                            category = "Daily Timetable",
                            kind = "schedule"
                        )
                    }
                }
            }
        }
    }

    val notificationPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        val ok = granted || NotificationHelper.hasNotificationPermission(context)
        hasNotificationPermission = ok
        if (ok) {
            notificationsEnabled = true
            storage.saveNotificationsEnabled(true)
            NotificationHelper.ensureChannel(context)
            val ist = NotificationHelper.getIstClockSnapshot()
            pushAlert(
                idKey = "alerts-enabled-${System.currentTimeMillis()}",
                title = "Selective Exam Alerts Ready",
                message = if (notifiedLiveRoomIds.isEmpty()) {
                    "Jis bhi exam ka Bell ON karenge, sirf usi exam ka phone notification aayega."
                } else {
                    "Ab sirf aapke ${notifiedLiveRoomIds.size} Bell ON kiye exams ke notifications aayenge."
                },
                timeWindow = "${ist.hhmm24} IST",
                category = "Notifications ON",
                showSystem = false
            )
            checkAndTriggerAlerts()
        } else {
            notificationsEnabled = false
            storage.saveNotificationsEnabled(false)
            val ist = NotificationHelper.getIstClockSnapshot()
            pushAlert(
                idKey = "alerts-denied-${System.currentTimeMillis()}",
                title = "Notification Permission Required",
                message = "Settings → Apps → Mock Test → Notifications me jaakar permission Allow karein.",
                timeWindow = "${ist.hhmm24} IST",
                category = "Permission",
                showSystem = false
            )
        }
    }

    fun enableOrToggleAlerts(enable: Boolean) {
        if (!enable) {
            notificationsEnabled = false
            storage.saveNotificationsEnabled(false)
            return
        }
        NotificationHelper.ensureChannel(context)
        val grantedNow = NotificationHelper.hasNotificationPermission(context)
        hasNotificationPermission = grantedNow
        if (!grantedNow && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            askedPermissionOnce = true
            notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        } else {
            notificationsEnabled = true
            storage.saveNotificationsEnabled(true)
            val ist = NotificationHelper.getIstClockSnapshot()
            pushAlert(
                idKey = "alerts-enabled-${System.currentTimeMillis()}",
                title = "Selective Exam Alerts Ready",
                message = if (notifiedLiveRoomIds.isEmpty()) {
                    "Jis exam ka Bell ON karenge, sirf usi exam ka notification aayega."
                } else {
                    "Sirf ${notifiedLiveRoomIds.size} Bell ON kiye exams ka notification milega."
                },
                timeWindow = "${ist.hhmm24} IST",
                category = "Notifications ON",
                showSystem = false
            )
            checkAndTriggerAlerts()
        }
    }

    fun toggleRoomNotify(room: LiveExamRoom) {
        val currentlyOn = room.id in notifiedLiveRoomIds
        if (currentlyOn) {
            val next = notifiedLiveRoomIds - room.id
            notifiedLiveRoomIds = next
            storage.saveNotifiedLiveRoomIds(next)
            firedAlertKeys.removeAll { it.contains(room.id) }
            NotificationHelper.clearFiredAlertForRoom(context, room.id)
            val ist = NotificationHelper.getIstClockSnapshot()
            pushAlert(
                idKey = "bell-off-${room.id}-${System.currentTimeMillis()}",
                title = "Alert OFF: ${room.examName}",
                message = "Ab is exam ka notification nahi aayega.",
                timeWindow = "${ist.hhmm24} IST",
                category = room.category,
                roomId = room.id,
                showSystem = false
            )
            return
        }

        val next = notifiedLiveRoomIds + room.id
        notifiedLiveRoomIds = next
        storage.saveNotifiedLiveRoomIds(next)

        NotificationHelper.ensureChannel(context)
        val grantedNow = NotificationHelper.hasNotificationPermission(context)
        hasNotificationPermission = grantedNow
        notificationsEnabled = true
        storage.saveNotificationsEnabled(true)

        if (!grantedNow && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            askedPermissionOnce = true
            notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            return
        }

        val ist = NotificationHelper.getIstClockSnapshot()
        val statusNow = room.computeIstStatus(ist.dayOfWeek, ist.minutesOfDay)
        if (statusNow == "LIVE") {
            val key = "room-live-${room.id}-${ist.dateKey}"
            firedAlertKeys.add(key)
            NotificationHelper.markFiredToday(context, key)
            pushAlert(
                idKey = key,
                title = "LIVE NOW: ${room.examName}",
                message = "${room.subject} · ${room.questionCount} Qs (${room.startTimeLabel}–${room.endTimeLabel} IST)",
                timeWindow = "LIVE NOW",
                category = room.category,
                roomId = room.id,
                kind = "live"
            )
        } else {
            pushAlert(
                idKey = "bell-on-${room.id}-${System.currentTimeMillis()}",
                title = "Alert ON: ${room.examName}",
                message = "Jaise hi ${room.examName} (${room.startTimeLabel} IST) live shuru hoga, turant notification aa jayega.",
                timeWindow = "${room.startTimeLabel} IST",
                category = room.category,
                roomId = room.id,
                kind = "live"
            )
        }
    }

    fun sendTestAlert() {
        val grantedNow = NotificationHelper.hasNotificationPermission(context)
        if (!grantedNow && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            enableOrToggleAlerts(true)
            return
        }
        NotificationHelper.ensureChannel(context)
        hasNotificationPermission = true
        notificationsEnabled = true
        storage.saveNotificationsEnabled(true)
        val ist = NotificationHelper.getIstClockSnapshot()
        val optedRoom = liveRooms.firstOrNull { it.id in notifiedLiveRoomIds }
        val optedSlot = schedule.firstOrNull { it.notifyEnabled }
        when {
            optedRoom != null -> pushAlert(
                idKey = "test-alert-${System.currentTimeMillis()}",
                title = "Selected Exam Alert: ${optedRoom.examName}",
                message = "${optedRoom.subject} · ${optedRoom.questionCount} Qs (${optedRoom.startTimeLabel}–${optedRoom.endTimeLabel} IST) — is exam ka Bell ON hai.",
                timeWindow = "${optedRoom.startTimeLabel} IST",
                category = optedRoom.category,
                roomId = optedRoom.id
            )
            optedSlot != null -> pushAlert(
                idKey = "test-alert-${System.currentTimeMillis()}",
                title = "Selected Timetable Alert: ${optedSlot.subject}",
                message = "${optedSlot.examName} (${optedSlot.startTime}–${optedSlot.endTime} IST) ke alerts ON hain.",
                timeWindow = optedSlot.startTime,
                category = "Daily Timetable",
                kind = "schedule"
            )
            else -> pushAlert(
                idKey = "test-alert-none-${System.currentTimeMillis()}",
                title = "Koi Exam Alert Selected Nahi Hai",
                message = "Live section ya Daily Timetable me jis exam ka notification chahiye uska Bell ON karein.",
                timeWindow = "${ist.hhmm24} IST",
                category = "Selective Alerts",
                showSystem = false
            )
        }
    }

    LaunchedEffect(activeBannerNotif?.id) {
        val currentId = activeBannerNotif?.id ?: return@LaunchedEffect
        delay(6500L)
        if (activeBannerNotif?.id == currentId) {
            activeBannerNotif = null
        }
    }

    LaunchedEffect(requestedTabName) {
        if (!requestedTabName.isNullOrBlank()) {
            activeTab = when (requestedTabName.uppercase()) {
                "SCHEDULE" -> MainNavTab.SCHEDULE
                "SCANNER" -> MainNavTab.SCANNER
                "PAPERS" -> MainNavTab.PAPERS
                "LIVE" -> MainNavTab.LIVE
                else -> MainNavTab.HOME
            }
            route = AppRoute.MainTabs
            onConsumeRequestedTab()
        }
    }

    LaunchedEffect(Unit) {
        val snapshot = api.fetchLiveHubSnapshot()
        liveRooms = snapshot.rooms
        onlineUsers = snapshot.onlineUsers.coerceAtLeast(1)
    }

    DisposableEffect(Unit) {
        val ws = api.connectLiveWebSocket(
            onInit = { rooms, online ->
                mainHandler.post {
                    if (rooms.isNotEmpty()) liveRooms = rooms
                    onlineUsers = online.coerceAtLeast(1)
                    isLiveConnected = true
                }
            },
            onRoomUpdated = { updated ->
                mainHandler.post {
                    liveRooms = listOf(updated) + liveRooms.filterNot { it.id == updated.id }
                }
            },
            onLeaderboardUpdated = { roomId, board, totalSub ->
                mainHandler.post {
                    liveRooms = liveRooms.map {
                        if (it.id == roomId) it.copy(leaderboard = board, totalSubmissions = totalSub) else it
                    }
                }
            },
            onPresenceUpdate = { online ->
                mainHandler.post {
                    onlineUsers = online.coerceAtLeast(1)
                }
            },
            onNotification = { notif ->
                mainHandler.post {
                    val allowed = notificationsEnabled && (
                        notif.kind == "schedule" ||
                            (notif.roomId != null && notif.roomId in notifiedLiveRoomIds)
                        )
                    if (allowed) {
                        val ist = NotificationHelper.getIstClockSnapshot()
                        if (!notif.roomId.isNullOrBlank()) {
                            val key = "room-live-${notif.roomId}-${ist.dateKey}"
                            firedAlertKeys.add(key)
                            NotificationHelper.markFiredToday(context, key)
                        }
                        pushAlert(
                            idKey = notif.id,
                            title = notif.title,
                            message = notif.message,
                            timeWindow = notif.timeWindow,
                            category = notif.category,
                            roomId = notif.roomId,
                            kind = notif.kind
                        )
                    }
                }
            },
            onConnectionChanged = { connected ->
                mainHandler.post {
                    isLiveConnected = connected
                }
            }
        )
        onDispose {
            ws?.close(1000, "Compose disposed")
        }
    }

    LaunchedEffect(notificationsEnabled, hasNotificationPermission, liveRooms, notifiedLiveRoomIds, schedule) {
        NotificationHelper.syncExamAlarms(
            context = context,
            notificationsEnabled = notificationsEnabled,
            liveRooms = liveRooms,
            notifiedRoomIds = notifiedLiveRoomIds,
            scheduleSlots = schedule
        )
    }

    LaunchedEffect(signedInUser != null, activeTab, notificationsEnabled, notifiedLiveRoomIds, liveRooms, schedule) {
        if (signedInUser == null) return@LaunchedEffect
        val permNow = NotificationHelper.hasNotificationPermission(context)
        hasNotificationPermission = permNow
        if (!permNow && notificationsEnabled && !askedPermissionOnce && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && activeTab == MainNavTab.LIVE) {
            askedPermissionOnce = true
            notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
        checkAndTriggerAlerts()
        while (true) {
            delay(5_000L)
            checkAndTriggerAlerts()
        }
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
                    val unreadCount = notificationLog.count { !it.read }
                    MostTestTopBar(
                        title = activeTab.topBarTitle,
                        passLabel = passLabel,
                        hasActivePass = hasActivePass,
                        unreadAlertsCount = unreadCount,
                        notificationsEnabled = notificationsEnabled && hasNotificationPermission,
                        onAlertsClick = {
                            notificationLog = notificationLog.map { it.copy(read = true) }
                            showNotificationsDialog = true
                        },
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
                            onlineUsers = onlineUsers,
                            isLiveConnected = isLiveConnected,
                            notificationsEnabled = notificationsEnabled,
                            hasNotificationPermission = hasNotificationPermission,
                            notifiedRoomIds = notifiedLiveRoomIds,
                            questionCount = 100,
                            onToggleNotifications = {
                                enableOrToggleAlerts(!(notificationsEnabled && hasNotificationPermission))
                            },
                            onRefresh = {
                                scope.launch {
                                    isLoading = true
                                    loadingMessage = "Refreshing live exam rooms..."
                                    val snap = api.fetchLiveHubSnapshot()
                                    liveRooms = snap.rooms
                                    onlineUsers = snap.onlineUsers.coerceAtLeast(1)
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
                            },
                            onLaunchExamAsLive = { examName, category, subject, marksPerQuestion, negativeMarking ->
                                requireSubscription(examName) {
                                    scope.launch {
                                        val liveQCount = 100
                                        isLoading = true
                                        loadingMessage = "Starting Live Test: $examName ($liveQCount Q)..."
                                        val ist = NotificationHelper.getIstClockSnapshot()
                                        val endTime = NotificationHelper.addMinutesHHMM(ist.minutesOfDay, 120)
                                        val created = api.createAndBroadcastLiveRoom(
                                            examName = examName,
                                            category = category,
                                            subject = subject,
                                            language = selectedLanguage,
                                            questionCount = liveQCount,
                                            durationMinutes = 90,
                                            marksPerQuestion = marksPerQuestion,
                                            negativeMarking = negativeMarking,
                                            startTime = ist.hhmm24,
                                            endTime = endTime,
                                            daysOfWeek = listOf(0, 1, 2, 3, 4, 5, 6),
                                            strictTimetable = false,
                                            createdBy = signedInUser?.displayName ?: "Mock Test Student"
                                        )
                                        val room = created.getOrNull()?.first
                                        if (room != null) {
                                            liveRooms = listOf(room) + liveRooms.filterNot { it.id == room.id }
                                            val paper = api.startLiveRoom(room, selectedLanguage)
                                            isLoading = false
                                            launchCbt(paper, liveRoomId = room.id)
                                        } else {
                                            val paper = api.generateExam(
                                                examName = examName,
                                                category = category,
                                                subject = subject,
                                                questionCount = liveQCount,
                                                language = selectedLanguage,
                                                marksPerQuestion = marksPerQuestion,
                                                negativeMarking = negativeMarking
                                            )
                                            isLoading = false
                                            saveAndOpenPaper(paper, startNow = true)
                                        }
                                    }
                                }
                            },
                            onScheduleNewLiveRoom = { examName, category, subject, qCount, durMin, startTime, endTime, strictTimetable ->
                                scope.launch {
                                    val liveQCount = qCount.coerceAtLeast(100)
                                    val liveDuration = durMin.coerceAtLeast(90)
                                    isLoading = true
                                    loadingMessage = "Publishing Live Exam ($liveQCount Q): $examName..."
                                    val created = api.createAndBroadcastLiveRoom(
                                        examName = examName,
                                        category = category,
                                        subject = subject,
                                        language = selectedLanguage,
                                        questionCount = liveQCount,
                                        durationMinutes = liveDuration,
                                        startTime = startTime,
                                        endTime = endTime,
                                        daysOfWeek = listOf(0, 1, 2, 3, 4, 5, 6),
                                        strictTimetable = strictTimetable,
                                        createdBy = signedInUser?.displayName ?: "Mock Test Host"
                                    )
                                    isLoading = false
                                    created.onSuccess { (room, notif) ->
                                        liveRooms = listOf(room) + liveRooms.filterNot { it.id == room.id }
                                        val nextIds = notifiedLiveRoomIds + room.id
                                        notifiedLiveRoomIds = nextIds
                                        storage.saveNotifiedLiveRoomIds(nextIds)
                                        if (notif != null && notificationsEnabled) {
                                            pushAlert(
                                                idKey = notif.id,
                                                title = notif.title,
                                                message = notif.message,
                                                timeWindow = notif.timeWindow,
                                                category = notif.category,
                                                roomId = room.id
                                            )
                                        }
                                    }
                                }
                            },
                            onUpdateRoomTimetable = { roomId, startTime, endTime, daysOfWeek, strictTimetable ->
                                scope.launch {
                                    isLoading = true
                                    loadingMessage = "Saving IST timetable..."
                                    val res = api.updateLiveRoomTimetable(
                                        roomId = roomId,
                                        startTime = startTime,
                                        endTime = endTime,
                                        daysOfWeek = daysOfWeek,
                                        strictTimetable = strictTimetable
                                    )
                                    isLoading = false
                                    res.onSuccess { updated ->
                                        liveRooms = liveRooms.map { if (it.id == updated.id) updated else it }
                                    }
                                }
                            },
                            onToggleRoomNotify = { room ->
                                toggleRoomNotify(room)
                            }
                        )

                        MainNavTab.SCHEDULE -> DailyScheduleScreen(
                            schedule = schedule,
                            books = books,
                            notificationsEnabled = notificationsEnabled,
                            hasNotificationPermission = hasNotificationPermission,
                            onToggleGlobalAlerts = { enable -> enableOrToggleAlerts(enable) },
                            onTestAlert = { sendTestAlert() },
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
                                var toggledSlotTitle: String? = null
                                schedule = schedule.map {
                                    if (it.id == id) {
                                        val nextVal = !it.notifyEnabled
                                        if (nextVal) toggledSlotTitle = "${it.subject} (${it.startTime} IST)"
                                        it.copy(notifyEnabled = nextVal)
                                    } else it
                                }
                                storage.saveSchedule(schedule)
                                if (toggledSlotTitle != null) {
                                    if (!notificationsEnabled || !hasNotificationPermission) {
                                        enableOrToggleAlerts(true)
                                    } else {
                                        pushAlert(
                                            idKey = "slot-armed-$id-${System.currentTimeMillis()}",
                                            title = "Timetable Alert ON",
                                            message = "$toggledSlotTitle ke liye phone notification active hai.",
                                            timeWindow = "Daily Slot",
                                            category = "Timetable",
                                            kind = "schedule"
                                        )
                                    }
                                }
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

                    val banner = activeBannerNotif
                    if (banner != null) {
                        InAppNotificationBanner(
                            item = banner,
                            onActionClick = {
                                activeBannerNotif = null
                                val targetRoom = banner.roomId?.let { rid -> liveRooms.firstOrNull { it.id == rid } }
                                if (targetRoom != null) {
                                    requireSubscription(targetRoom.examName) {
                                        scope.launch {
                                            isLoading = true
                                            loadingMessage = "Loading ${targetRoom.examName}..."
                                            val paper = api.startLiveRoom(targetRoom, selectedLanguage)
                                            isLoading = false
                                            launchCbt(paper, liveRoomId = targetRoom.id)
                                        }
                                    }
                                } else {
                                    activeTab = if (banner.kind == "schedule") MainNavTab.SCHEDULE else MainNavTab.LIVE
                                }
                            },
                            onDismiss = { activeBannerNotif = null },
                            modifier = Modifier.align(Alignment.TopCenter)
                        )
                    }

                    if (showNotificationsDialog) {
                        NotificationCenterDialog(
                            notificationsEnabled = notificationsEnabled,
                            hasOsPermission = hasNotificationPermission,
                            notifications = notificationLog,
                            onEnableOrToggleAlerts = { enable -> enableOrToggleAlerts(enable) },
                            onSendTestAlert = { sendTestAlert() },
                            onClearAll = { notificationLog = emptyList() },
                            onOpenRoomFromNotif = { notif ->
                                showNotificationsDialog = false
                                val targetRoom = notif.roomId?.let { rid -> liveRooms.firstOrNull { it.id == rid } }
                                if (targetRoom != null) {
                                    requireSubscription(targetRoom.examName) {
                                        scope.launch {
                                            isLoading = true
                                            loadingMessage = "Loading ${targetRoom.examName}..."
                                            val paper = api.startLiveRoom(targetRoom, selectedLanguage)
                                            isLoading = false
                                            launchCbt(paper, liveRoomId = targetRoom.id)
                                        }
                                    }
                                } else {
                                    activeTab = if (notif.kind == "schedule") MainNavTab.SCHEDULE else MainNavTab.LIVE
                                }
                            },
                            onDismiss = { showNotificationsDialog = false }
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
