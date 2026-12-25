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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AccountCircle
import androidx.compose.material.icons.rounded.Bookmarks
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.DocumentScanner
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.MenuBook
import androidx.compose.material.icons.rounded.Notifications
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.NotificationsOff
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Radio
import androidx.compose.material.icons.rounded.ReceiptLong
import androidx.compose.material.icons.rounded.Sensors
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.mosttest.app.data.ActiveSubscription
import com.mosttest.app.data.MainNavTab
import com.mosttest.app.data.NotificationLogItem
import com.mosttest.app.data.SignedInAccount
import com.mosttest.app.data.SubscriptionPaymentEntry
import com.mosttest.app.data.SubscriptionPlanOption

@Composable
fun BrandLogoMark(sizeDp: Int = 36) {
    Box(
        modifier = Modifier
            .size(sizeDp.dp)
            .clip(RoundedCornerShape(10.dp))
            .background(BrandNavy),
        contentAlignment = Alignment.Center
    ) {
        Icon(
            imageVector = Icons.Rounded.CheckCircle,
            contentDescription = null,
            tint = BrandSky,
            modifier = Modifier.size((sizeDp * 0.56f).dp)
        )
    }
}

@Composable
fun MostTestTopBar(
    title: String,
    passLabel: String,
    hasActivePass: Boolean,
    unreadAlertsCount: Int = 0,
    notificationsEnabled: Boolean = true,
    onAlertsClick: () -> Unit = {},
    onLogoClick: () -> Unit,
    onPassClick: () -> Unit
) {
    Surface(
        color = Color.White,
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(modifier = Modifier.statusBarsPadding()) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(56.dp)
                    .padding(horizontal = 16.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(
                    modifier = Modifier
                        .weight(1f)
                        .clickable { onLogoClick() },
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    BrandLogoMark(34)
                    Spacer(Modifier.width(10.dp))
                    Text(
                        text = title,
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Bold,
                        color = TextPrimary,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }

                Spacer(Modifier.width(6.dp))

                Box {
                    Surface(
                        color = if (notificationsEnabled) BrandBlueTint else SurfaceBg,
                        shape = RoundedCornerShape(10.dp),
                        border = BorderStroke(1.dp, if (notificationsEnabled) BrandBlue.copy(alpha = 0.25f) else BorderSoft),
                        modifier = Modifier.clickable { onAlertsClick() }
                    ) {
                        Box(
                            modifier = Modifier.padding(8.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = if (notificationsEnabled) Icons.Rounded.NotificationsActive else Icons.Rounded.NotificationsOff,
                                contentDescription = "Live Notifications",
                                tint = if (notificationsEnabled) BrandBlue else TextMuted,
                                modifier = Modifier.size(18.dp)
                            )
                        }
                    }
                    if (unreadAlertsCount > 0) {
                        Box(
                            modifier = Modifier
                                .align(Alignment.TopEnd)
                                .size(16.dp)
                                .clip(RoundedCornerShape(8.dp))
                                .background(BrandRed),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = if (unreadAlertsCount > 9) "9+" else "$unreadAlertsCount",
                                color = Color.White,
                                fontSize = 9.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }

                Spacer(Modifier.width(8.dp))

                Surface(
                    color = if (hasActivePass) BrandEmeraldSoft else BrandBlue,
                    shape = RoundedCornerShape(10.dp),
                    border = if (hasActivePass) BorderStroke(1.dp, BrandEmeraldBorder) else null,
                    modifier = Modifier.clickable { onPassClick() }
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(5.dp)
                    ) {
                        Icon(
                            imageVector = if (hasActivePass) Icons.Rounded.VerifiedUser else Icons.Rounded.Lock,
                            contentDescription = null,
                            tint = if (hasActivePass) BrandEmerald else Color.White,
                            modifier = Modifier.size(14.dp)
                        )
                        Text(
                            text = passLabel,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = if (hasActivePass) BrandEmerald else Color.White,
                            maxLines = 1
                        )
                    }
                }
            }
            HorizontalDivider(color = BorderSoft, thickness = 1.dp)
        }
    }
}

@Composable
fun MostTestBottomBar(
    activeTab: MainNavTab,
    liveCount: Int,
    onSelectTab: (MainNavTab) -> Unit
) {
    Surface(
        color = Color.White,
        shadowElevation = 8.dp,
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(modifier = Modifier.navigationBarsPadding()) {
            HorizontalDivider(color = BorderSoft, thickness = 1.dp)
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(58.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                MainNavTab.entries.forEach { tab ->
                    val active = tab == activeTab
                    val icon: ImageVector = when (tab) {
                        MainNavTab.HOME -> Icons.Rounded.Home
                        MainNavTab.LIVE -> Icons.Rounded.Sensors
                        MainNavTab.SCHEDULE -> Icons.Rounded.CalendarMonth
                        MainNavTab.SCANNER -> Icons.Rounded.DocumentScanner
                        MainNavTab.PAPERS -> Icons.Rounded.Bookmarks
                    }
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxSize()
                            .clickable { onSelectTab(tab) },
                        contentAlignment = Alignment.Center
                    ) {
                        if (active) {
                            Box(
                                modifier = Modifier
                                    .align(Alignment.TopCenter)
                                    .width(34.dp)
                                    .height(3.dp)
                                    .clip(RoundedCornerShape(bottomStart = 4.dp, bottomEnd = 4.dp))
                                    .background(BrandBlue)
                            )
                        }
                        Column(
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.Center
                        ) {
                            Box {
                                Icon(
                                    imageVector = icon,
                                    contentDescription = tab.shortLabel,
                                    tint = if (active) BrandBlue else TextMuted,
                                    modifier = Modifier.size(20.dp)
                                )
                                if (tab == MainNavTab.LIVE && liveCount > 0) {
                                    Box(
                                        modifier = Modifier
                                            .align(Alignment.TopEnd)
                                            .size(7.dp)
                                            .clip(RoundedCornerShape(4.dp))
                                            .background(BrandEmerald)
                                    )
                                }
                            }
                            Spacer(Modifier.height(3.dp))
                            Text(
                                text = tab.shortLabel,
                                fontSize = 11.sp,
                                fontWeight = if (active) FontWeight.SemiBold else FontWeight.Medium,
                                color = if (active) BrandBlue else TextMuted,
                                maxLines = 1
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun GoogleSignInScreen(
    processing: Boolean,
    authError: String?,
    onSignInWithGoogle: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(SurfaceBg)
            .statusBarsPadding()
            .navigationBarsPadding()
    ) {
        // White single-row header mirroring GoogleSignInPage.tsx
        Surface(color = Color.White, modifier = Modifier.fillMaxWidth()) {
            Column {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(60.dp)
                        .padding(horizontal = 16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        BrandLogoMark(36)
                        Spacer(Modifier.width(10.dp))
                        Text(
                            text = "Mock Test",
                            fontSize = 20.sp,
                            fontWeight = FontWeight.Bold,
                            color = TextPrimary
                        )
                    }
                    Text(
                        text = "2 Free Tests · All-India CBT",
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Medium,
                        color = TextMuted
                    )
                }
                HorizontalDivider(color = BorderSoft)
            }
        }

        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 16.dp, vertical = 14.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            // Right Google Sign-In Card brought first on mobile for crisp conversion
            Card(
                colors = CardDefaults.cardColors(containerColor = SurfaceCard),
                shape = RoundedCornerShape(20.dp),
                border = BorderStroke(1.dp, BorderSoft),
                elevation = CardDefaults.cardElevation(defaultElevation = 1.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier.padding(18.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(
                            text = "Step 1 · Student Account",
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Medium,
                            color = TextMuted
                        )
                        Text(
                            text = "Sign in with Google",
                            fontSize = 23.sp,
                            fontWeight = FontWeight.Bold,
                            color = TextPrimary
                        )
                        Text(
                            text = "Sign in with your Google account to continue. Your first 2 exam tests are free after signing in.",
                            fontSize = 13.sp,
                            lineHeight = 19.sp,
                            color = TextSecondary
                        )
                    }

                    if (!authError.isNullOrBlank()) {
                        Surface(
                            color = BrandRedSoft,
                            shape = RoundedCornerShape(12.dp),
                            border = BorderStroke(1.dp, BrandRedBorder),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                modifier = Modifier.padding(12.dp),
                                verticalAlignment = Alignment.Top,
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.ErrorOutline,
                                    contentDescription = null,
                                    tint = BrandRed,
                                    modifier = Modifier.size(18.dp)
                                )
                                Text(
                                    text = authError,
                                    fontSize = 12.sp,
                                    color = BrandRed,
                                    lineHeight = 17.sp
                                )
                            }
                        }
                    }

                    OutlinedButton(
                        onClick = onSignInWithGoogle,
                        enabled = !processing,
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(1.dp, BorderStrong),
                        colors = ButtonDefaults.outlinedButtonColors(containerColor = Color.White),
                        contentPadding = PaddingValues(vertical = 13.dp, horizontal = 16.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        if (processing) {
                            CircularProgressIndicator(
                                color = BrandBlue,
                                strokeWidth = 2.dp,
                                modifier = Modifier.size(20.dp)
                            )
                        } else {
                            Box(
                                modifier = Modifier
                                    .size(22.dp)
                                    .clip(RoundedCornerShape(11.dp))
                                    .background(BrandBlueTint),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = "G",
                                    color = BrandBlue,
                                    fontWeight = FontWeight.ExtraBold,
                                    fontSize = 14.sp
                                )
                            }
                        }
                        Spacer(Modifier.width(10.dp))
                        Text(
                            text = if (processing) "Signing in with Google..." else "Continue with Google",
                            fontSize = 14.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = TextPrimary
                        )
                    }

                    HorizontalDivider(color = Color(0xFFF1F5F9))

                    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text(
                            text = "2 Free Exam Tests · फिर सब्सक्रिप्शन प्लान",
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = TextSecondary
                        )
                        Text(
                            text = "Monthly ₹51 · Yearly ₹599 · ₹1 UPI Autopay (Subscription में सिर्फ प्लान व पेमेंट चुनना होगा)",
                            fontSize = 11.sp,
                            color = TextMuted
                        )
                    }
                }
            }

            // Editorial Highlights mirroring GoogleSignInPage left panel
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                SignInFeatureRow(
                    icon = Icons.Rounded.Shield,
                    iconTint = BrandEmerald,
                    title = "2 Free Exam Tests on Sign-In",
                    body = "Take 2 full CBT mock tests immediately with no payment required; a plan applies from your 3rd test onward."
                )
                SignInFeatureRow(
                    icon = Icons.Rounded.MenuBook,
                    iconTint = BrandBlue,
                    title = "All 28 States + Central Govt Job Exams",
                    body = "UP Police, Bihar BPSC, Rajasthan High Court, SSC, UPSC, Railway, Banking, NEET, JEE, and Paper Scanner in Hindi and English."
                )
                SignInFeatureRow(
                    icon = Icons.Rounded.Radio,
                    iconTint = BrandBlue,
                    title = "Live All-India Rank & Saved History",
                    body = "Your saved papers, test results, and daily timetable stay organized right inside your phone."
                )
            }
        }

        Surface(color = Color(0xFFF8FAFC), modifier = Modifier.fillMaxWidth()) {
            Column {
                HorizontalDivider(color = BorderSoft)
                Text(
                    text = "Mock Test · Online CBT Mock Tests & Answer Key Studio",
                    fontSize = 11.sp,
                    color = TextMuted,
                    textAlign = TextAlign.Center,
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 12.dp, horizontal = 16.dp)
                )
            }
        }
    }
}

@Composable
private fun SignInFeatureRow(
    icon: ImageVector,
    iconTint: Color,
    title: String,
    body: String
) {
    Row(
        verticalAlignment = Alignment.Top,
        horizontalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = iconTint,
            modifier = Modifier
                .padding(top = 2.dp)
                .size(20.dp)
        )
        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(
                text = title,
                fontSize = 14.sp,
                fontWeight = FontWeight.SemiBold,
                color = TextPrimary
            )
            Text(
                text = body,
                fontSize = 12.sp,
                lineHeight = 17.sp,
                color = TextMuted
            )
        }
    }
}

private val SUBSCRIPTION_PLANS = listOf(
    SubscriptionPlanOption(
        id = "monthly_51",
        title = "Monthly Pass",
        priceLabel = "₹51 / month",
        amountInr = 51,
        durationDays = 30,
        subtitle = "All 28 States + Central Govt Exams · Full CBT & Voice Mode"
    ),
    SubscriptionPlanOption(
        id = "yearly_599",
        title = "Yearly Pass",
        priceLabel = "₹599 / year",
        amountInr = 599,
        durationDays = 365,
        subtitle = "Best Value · Unlimited mock tests, Answer Keys & Scanner",
        badge = "BEST VALUE"
    ),
    SubscriptionPlanOption(
        id = "autopay_1_699",
        title = "UPI Autopay Trial",
        priceLabel = "₹1 today · ₹699/yr",
        amountInr = 1,
        durationDays = 30,
        subtitle = "30-day instant trial via UPI mandate · Cancel anytime",
        badge = "₹1 TRIAL"
    )
)

private val UPI_ID_REGEX = Regex("^[\\w.\\-]{2,}@[a-zA-Z]{2,}$")

@Composable
fun SubscriptionPassDialog(
    user: SignedInAccount?,
    freeTestsRemaining: Int,
    activeSubscription: ActiveSubscription?,
    payments: List<SubscriptionPaymentEntry>,
    pendingLabel: String?,
    isProcessing: Boolean = false,
    paymentError: String? = null,
    onDismiss: () -> Unit,
    onActivatePlan: (plan: SubscriptionPlanOption, method: String, upiId: String) -> Unit,
    onCancelPass: () -> Unit,
    onSignOut: () -> Unit
) {
    val hasActivePass = activeSubscription?.isActive() == true
    var showPlanPicker by remember(hasActivePass) { mutableStateOf(!hasActivePass) }
    var selectedPlanId by remember { mutableStateOf("monthly_51") }
    var selectedMethod by remember { mutableStateOf("UPI") }
    var upiIdInput by remember { mutableStateOf(activeSubscription?.upiId.orEmpty()) }
    var autopayConsent by remember { mutableStateOf(false) }
    var validationError by remember { mutableStateOf<String?>(null) }

    val selectedPlan = SUBSCRIPTION_PLANS.firstOrNull { it.id == selectedPlanId } ?: SUBSCRIPTION_PLANS.first()

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Card(
            colors = CardDefaults.cardColors(containerColor = Color.White),
            shape = RoundedCornerShape(22.dp),
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 24.dp)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState())
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                // Header
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Icon(
                            imageVector = if (hasActivePass) Icons.Rounded.VerifiedUser else Icons.Rounded.AccountCircle,
                            contentDescription = null,
                            tint = if (hasActivePass) BrandEmerald else BrandBlue,
                            modifier = Modifier.size(24.dp)
                        )
                        Column {
                            Text(
                                text = if (hasActivePass) "Mock Test Pass Active" else "All-Exam Pass & Account",
                                fontSize = 17.sp,
                                fontWeight = FontWeight.Bold,
                                color = TextPrimary
                            )
                            Text(
                                text = "2 Free Tests · फिर Monthly ₹51 / Yearly ₹599 / ₹1 Autopay",
                                fontSize = 11.sp,
                                color = TextMuted,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Rounded.Close, contentDescription = "Close", tint = TextMuted)
                    }
                }

                // Account summary
                if (user != null) {
                    Surface(
                        color = SurfaceBg,
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(1.dp, BorderSoft),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 12.dp, vertical = 10.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(user.displayName, fontWeight = FontWeight.Bold, fontSize = 13.sp, color = TextPrimary)
                                Text(user.email, fontSize = 11.sp, color = TextMuted, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            }
                            TextButton(onClick = onSignOut) {
                                Text("Sign Out", color = BrandRed, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                            }
                        }
                    }
                }

                // Pending test gate warning
                if (!pendingLabel.isNullOrBlank() && !hasActivePass) {
                    Surface(
                        color = BrandAmberSoft,
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(1.dp, BrandAmberBright.copy(alpha = 0.5f)),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = "आपके 2 फ्री एग्जाम टेस्ट पूरे हो चुके हैं — \"$pendingLabel\" शुरू करने के लिए नीचे से एक प्लान चुनें।",
                            fontSize = 12.sp,
                            lineHeight = 17.sp,
                            color = BrandAmber,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.padding(12.dp)
                        )
                    }
                } else if (!hasActivePass) {
                    Surface(
                        color = if (freeTestsRemaining > 0) BrandEmeraldSoft else BrandRedSoft,
                        shape = RoundedCornerShape(10.dp),
                        border = BorderStroke(1.dp, if (freeTestsRemaining > 0) BrandEmeraldBorder else BrandRedBorder),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = if (freeTestsRemaining > 0) {
                                "Free tests remaining: $freeTestsRemaining / 2"
                            } else {
                                "Free quota complete (0 / 2 remaining). Activate a pass to continue."
                            },
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = if (freeTestsRemaining > 0) BrandEmerald else BrandRed,
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 9.dp)
                        )
                    }
                }

                // Active pass summary card
                if (activeSubscription != null && activeSubscription.isActive()) {
                    val days = activeSubscription.daysLeft()
                    Surface(
                        color = BrandEmeraldSoft,
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.dp, BrandEmeraldBorder),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(
                            modifier = Modifier.padding(14.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column {
                                    Text(
                                        text = activeSubscription.planTitle,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 15.sp,
                                        color = BrandEmerald
                                    )
                                    Text(
                                        text = if (activeSubscription.isAutopayTrial) {
                                            "Autopay active · $days days left in ₹1 trial"
                                        } else {
                                            "Active · $days days remaining"
                                        },
                                        fontSize = 12.sp,
                                        color = TextSecondary
                                    )
                                }
                                Surface(
                                    color = BrandEmerald,
                                    shape = RoundedCornerShape(8.dp)
                                ) {
                                    Text(
                                        text = if (activeSubscription.isAutopayTrial) "AUTOPAY" else "ACTIVE",
                                        color = Color.White,
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.Bold,
                                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                                    )
                                }
                            }
                            Text(
                                text = buildString {
                                    append("Method: ${activeSubscription.paymentMethod}")
                                    if (activeSubscription.upiId.isNotBlank()) {
                                        append(" (${activeSubscription.upiId})")
                                    }
                                },
                                fontSize = 11.sp,
                                color = TextMuted
                            )
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                OutlinedButton(
                                    onClick = { showPlanPicker = !showPlanPicker },
                                    shape = RoundedCornerShape(10.dp),
                                    border = BorderStroke(1.dp, BrandEmeraldBorder),
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Text(
                                        text = if (showPlanPicker) "Hide Plans" else "Change Plan",
                                        fontSize = 12.sp,
                                        color = BrandEmerald,
                                        fontWeight = FontWeight.SemiBold
                                    )
                                }
                                OutlinedButton(
                                    onClick = {
                                        onCancelPass()
                                        showPlanPicker = true
                                    },
                                    shape = RoundedCornerShape(10.dp),
                                    border = BorderStroke(1.dp, BrandRedBorder),
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Text(
                                        text = "Cancel Pass",
                                        fontSize = 12.sp,
                                        color = BrandRed,
                                        fontWeight = FontWeight.SemiBold
                                    )
                                }
                            }
                        }
                    }
                }

                // Plan Picker & Payment Section
                if (showPlanPicker) {
                    Text(
                        text = "Choose Subscription Plan",
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                        color = TextPrimary
                    )

                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        SUBSCRIPTION_PLANS.forEach { plan ->
                            val selected = plan.id == selectedPlanId
                            PlanOptionCard(
                                plan = plan,
                                selected = selected,
                                onClick = {
                                    selectedPlanId = plan.id
                                    validationError = null
                                    if (plan.id == "autopay_1_699") {
                                        selectedMethod = "UPI Autopay"
                                    } else if (selectedMethod == "UPI Autopay") {
                                        selectedMethod = "UPI"
                                    }
                                }
                            )
                        }
                    }

                    // Payment method selector
                    Text(
                        text = "Payment Method",
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                        color = TextPrimary
                    )
                    val methods = if (selectedPlan.id == "autopay_1_699") {
                        listOf("UPI Autopay")
                    } else {
                        listOf("UPI", "Card", "UPI Autopay")
                    }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        methods.forEach { method ->
                            val active = selectedMethod == method
                            Surface(
                                color = if (active) BrandBlueTint else Color.White,
                                shape = RoundedCornerShape(10.dp),
                                border = BorderStroke(if (active) 1.5.dp else 1.dp, if (active) BrandBlue else BorderSoft),
                                modifier = Modifier
                                    .weight(1f)
                                    .clickable {
                                        selectedMethod = method
                                        validationError = null
                                    }
                            ) {
                                Text(
                                    text = method,
                                    fontSize = 12.sp,
                                    fontWeight = if (active) FontWeight.Bold else FontWeight.Medium,
                                    color = if (active) BrandBlue else TextSecondary,
                                    textAlign = TextAlign.Center,
                                    modifier = Modifier.padding(vertical = 10.dp, horizontal = 4.dp),
                                    maxLines = 1
                                )
                            }
                        }
                    }

                    if (selectedMethod == "UPI" || selectedMethod == "UPI Autopay") {
                        OutlinedTextField(
                            value = upiIdInput,
                            onValueChange = {
                                upiIdInput = it.trim()
                                validationError = null
                            },
                            label = {
                                Text(
                                    if (selectedPlan.id == "autopay_1_699") "UPI ID (Required for Autopay)" else "UPI ID (Optional, e.g. name@okaxis)",
                                    fontSize = 12.sp
                                )
                            },
                            placeholder = { Text("student@okicici", fontSize = 13.sp) },
                            singleLine = true,
                            shape = RoundedCornerShape(12.dp),
                            colors = OutlinedTextFieldDefaults.colors(
                                focusedBorderColor = BrandBlue,
                                unfocusedBorderColor = BorderSoft
                            ),
                            modifier = Modifier.fillMaxWidth()
                        )
                    }

                    if (selectedPlan.id == "autopay_1_699") {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable {
                                    autopayConsent = !autopayConsent
                                    validationError = null
                                },
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Checkbox(
                                checked = autopayConsent,
                                onCheckedChange = {
                                    autopayConsent = it
                                    validationError = null
                                },
                                colors = CheckboxDefaults.colors(checkedColor = BrandBlue)
                            )
                            Text(
                                text = "I agree to ₹1 trial for 30 days, then ₹699/year UPI Autopay (cancel anytime).",
                                fontSize = 11.sp,
                                lineHeight = 16.sp,
                                color = TextSecondary
                            )
                        }
                    }

                    val displayError = paymentError ?: validationError
                    if (!displayError.isNullOrBlank()) {
                        Surface(
                            color = BrandRedSoft,
                            shape = RoundedCornerShape(10.dp),
                            border = BorderStroke(1.dp, BrandRedBorder),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                text = displayError,
                                fontSize = 12.sp,
                                color = BrandRed,
                                modifier = Modifier.padding(10.dp)
                            )
                        }
                    }

                    Button(
                        enabled = !isProcessing,
                        onClick = {
                            val cleanUpi = upiIdInput.trim()
                            when {
                                selectedPlan.id == "autopay_1_699" && cleanUpi.isEmpty() -> {
                                    validationError = "Please enter a valid UPI ID (e.g. name@okaxis) for ₹1 UPI Autopay."
                                }
                                cleanUpi.isNotEmpty() && !UPI_ID_REGEX.matches(cleanUpi) -> {
                                    validationError = "UPI ID format is invalid. Example: student@ybl or name@okicici."
                                }
                                selectedPlan.id == "autopay_1_699" && !autopayConsent -> {
                                    validationError = "Please tick the autopay mandate checkbox to continue."
                                }
                                else -> {
                                    validationError = null
                                    onActivatePlan(selectedPlan, selectedMethod, cleanUpi)
                                }
                            }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = BrandBlue),
                        shape = RoundedCornerShape(12.dp),
                        contentPadding = PaddingValues(vertical = 13.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        if (isProcessing) {
                            CircularProgressIndicator(
                                color = Color.White,
                                strokeWidth = 2.dp,
                                modifier = Modifier.size(18.dp)
                            )
                            Spacer(Modifier.width(8.dp))
                        }
                        Text(
                            text = if (isProcessing) {
                                "Opening Razorpay..."
                            } else {
                                "Pay ₹${selectedPlan.amountInr} with Razorpay"
                            },
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color.White
                        )
                    }

                    Text(
                        text = "Secured by Razorpay · Instant unlock synced to your account",
                        fontSize = 10.sp,
                        lineHeight = 14.sp,
                        color = TextMuted,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.fillMaxWidth()
                    )
                }

                // Payment History
                if (payments.isNotEmpty()) {
                    HorizontalDivider(color = BorderSoft)
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Icon(Icons.Rounded.ReceiptLong, contentDescription = null, tint = TextMuted, modifier = Modifier.size(16.dp))
                        Text("Payment History", fontSize = 13.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                    }
                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        payments.take(5).forEach { entry ->
                            Surface(
                                color = SurfaceBg,
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(horizontal = 12.dp, vertical = 8.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(entry.planTitle, fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = TextPrimary)
                                        Text("${entry.method} · ${entry.dateLabel}", fontSize = 10.sp, color = TextMuted)
                                    }
                                    Text("₹${entry.amountInr}", fontSize = 13.sp, fontWeight = FontWeight.Bold, color = BrandEmerald)
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun PlanOptionCard(
    plan: SubscriptionPlanOption,
    selected: Boolean,
    onClick: () -> Unit
) {
    Surface(
        color = if (selected) BrandBlueTint else Color.White,
        shape = RoundedCornerShape(12.dp),
        border = BorderStroke(if (selected) 2.dp else 1.dp, if (selected) BrandBlue else BorderSoft),
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onClick() }
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 11.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Text(plan.title, fontSize = 13.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                    if (plan.badge.isNotBlank()) {
                        Surface(
                            color = if (plan.id == "yearly_599") BrandEmerald else BrandAmberBright,
                            shape = RoundedCornerShape(6.dp)
                        ) {
                            Text(
                                text = plan.badge,
                                color = Color.White,
                                fontSize = 9.sp,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                            )
                        }
                    }
                }
                Text(plan.subtitle, fontSize = 11.sp, color = TextMuted, lineHeight = 15.sp)
            }
            Spacer(Modifier.width(8.dp))
            Text(
                text = plan.priceLabel,
                fontSize = 12.sp,
                fontWeight = FontWeight.Bold,
                color = if (selected) BrandBlue else TextPrimary,
                textAlign = TextAlign.End
            )
        }
    }
}

@Composable
fun LoadingOverlay(message: String) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color.Black.copy(alpha = 0.42f)),
        contentAlignment = Alignment.Center
    ) {
        Card(
            shape = RoundedCornerShape(18.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White)
        ) {
            Column(
                modifier = Modifier.padding(horizontal = 28.dp, vertical = 22.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                CircularProgressIndicator(color = BrandBlue, strokeWidth = 3.dp)
                Text(
                    text = message,
                    fontSize = 14.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = TextPrimary,
                    textAlign = TextAlign.Center
                )
            }
        }
    }
}

@Composable
fun InAppNotificationBanner(
    item: NotificationLogItem,
    onActionClick: () -> Unit,
    onDismiss: () -> Unit,
    modifier: Modifier = Modifier
) {
    Card(
        colors = CardDefaults.cardColors(containerColor = BrandNavy),
        shape = RoundedCornerShape(16.dp),
        border = BorderStroke(1.dp, BrandSky.copy(alpha = 0.4f)),
        elevation = CardDefaults.cardElevation(defaultElevation = 8.dp),
        modifier = modifier
            .fillMaxWidth()
            .padding(horizontal = 12.dp, vertical = 8.dp)
    ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Top
            ) {
                Row(
                    modifier = Modifier.weight(1f),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalAlignment = Alignment.Top
                ) {
                    Box(
                        modifier = Modifier
                            .size(34.dp)
                            .clip(RoundedCornerShape(10.dp))
                            .background(BrandEmerald.copy(alpha = 0.22f)),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.NotificationsActive,
                            contentDescription = null,
                            tint = Color(0xFF6EE7B7),
                            modifier = Modifier.size(18.dp)
                        )
                    }
                    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text(
                            text = "${item.timeWindow} · ${item.category}",
                            fontSize = 10.sp,
                            fontWeight = FontWeight.Bold,
                            color = BrandSky
                        )
                        Text(
                            text = item.title,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color.White,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis
                        )
                        Text(
                            text = item.message,
                            fontSize = 12.sp,
                            color = Color(0xFFCBD5E1),
                            lineHeight = 16.sp,
                            maxLines = 3,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }
                IconButton(onClick = onDismiss, modifier = Modifier.size(26.dp)) {
                    Icon(Icons.Rounded.Close, contentDescription = "Dismiss", tint = Color(0xFF94A3B8), modifier = Modifier.size(16.dp))
                }
            }
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End,
                verticalAlignment = Alignment.CenterVertically
            ) {
                TextButton(onClick = onDismiss) {
                    Text("Dismiss", fontSize = 12.sp, color = Color(0xFFCBD5E1))
                }
                Spacer(Modifier.width(6.dp))
                Button(
                    onClick = onActionClick,
                    colors = ButtonDefaults.buttonColors(containerColor = BrandEmerald),
                    shape = RoundedCornerShape(10.dp),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                ) {
                    Icon(Icons.Rounded.PlayArrow, contentDescription = null, modifier = Modifier.size(15.dp))
                    Spacer(Modifier.width(4.dp))
                    Text(if (item.roomId != null) "Join Live Test" else "Open Live", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}

@Composable
fun NotificationCenterDialog(
    notificationsEnabled: Boolean,
    hasOsPermission: Boolean,
    notifications: List<NotificationLogItem>,
    onEnableOrToggleAlerts: (Boolean) -> Unit,
    onSendTestAlert: () -> Unit,
    onClearAll: () -> Unit,
    onOpenRoomFromNotif: (NotificationLogItem) -> Unit,
    onDismiss: () -> Unit
) {
    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Card(
            colors = CardDefaults.cardColors(containerColor = Color.White),
            shape = RoundedCornerShape(22.dp),
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 24.dp)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState())
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Icon(Icons.Rounded.NotificationsActive, contentDescription = null, tint = BrandBlue, modifier = Modifier.size(22.dp))
                        Column {
                            Text("Live Exam & Daily Alerts", fontSize = 17.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                            Text("जब कोई Live Test चलेगा तब तुरंत अलर्ट मिलेगा", fontSize = 11.sp, color = TextMuted)
                        }
                    }
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Rounded.Close, contentDescription = "Close", tint = TextMuted)
                    }
                }

                Surface(
                    color = if (notificationsEnabled && hasOsPermission) BrandEmeraldSoft else BrandAmberSoft,
                    shape = RoundedCornerShape(14.dp),
                    border = BorderStroke(
                        1.dp,
                        if (notificationsEnabled && hasOsPermission) BrandEmeraldBorder else BrandAmber.copy(alpha = 0.3f)
                    ),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.padding(12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = when {
                                    !notificationsEnabled -> "Live Notifications OFF"
                                    !hasOsPermission -> "Phone Notification Permission Needed"
                                    else -> "Live Notifications Active"
                                },
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Bold,
                                color = TextPrimary
                            )
                            Text(
                                text = if (hasOsPermission) "Live exam open hote hi phone par notification aayega."
                                else "On karne par Android notification permission allow karein.",
                                fontSize = 11.sp,
                                color = TextSecondary
                            )
                        }
                        Switch(
                            checked = notificationsEnabled && hasOsPermission,
                            onCheckedChange = { onEnableOrToggleAlerts(it) }
                        )
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    OutlinedButton(
                        onClick = onSendTestAlert,
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Icon(Icons.Rounded.Notifications, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(5.dp))
                        Text("Check Live Alert", fontSize = 12.sp)
                    }
                    if (notifications.isNotEmpty()) {
                        TextButton(onClick = onClearAll) {
                            Text("Clear All", fontSize = 12.sp, color = BrandRed)
                        }
                    }
                }

                HorizontalDivider(color = BorderSoft)

                if (notifications.isEmpty()) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 22.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Icon(Icons.Rounded.Notifications, contentDescription = null, tint = TextSubtle, modifier = Modifier.size(30.dp))
                        Text("Abhi koi naya alert nahi hai", fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = TextSecondary)
                        Text("Live section khulte hi ya test start hote hi alerts yahan aur status bar me dikhenge.", fontSize = 11.sp, color = TextMuted, textAlign = TextAlign.Center)
                    }
                } else {
                    notifications.take(12).forEach { notif ->
                        Surface(
                            color = SurfaceBg,
                            shape = RoundedCornerShape(12.dp),
                            border = BorderStroke(1.dp, BorderSoft),
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { onOpenRoomFromNotif(notif) }
                        ) {
                            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text("${notif.timeWindow} · ${notif.category}", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = BrandBlue)
                                    Text("OPEN →", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = BrandEmerald)
                                }
                                Text(notif.title, fontSize = 13.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                                Text(notif.message, fontSize = 12.sp, color = TextSecondary, lineHeight = 16.sp)
                            }
                        }
                    }
                }
            }
        }
    }
}
