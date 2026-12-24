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
import androidx.compose.material.icons.rounded.DocumentScanner
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.MenuBook
import androidx.compose.material.icons.rounded.Radio
import androidx.compose.material.icons.rounded.Sensors
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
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
import com.mosttest.app.data.MainNavTab
import com.mosttest.app.data.SignedInAccount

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
    onSignInWithGoogle: () -> Unit,
    onContinueAsGuest: () -> Unit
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
                            text = "Most Test",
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

                    Button(
                        onClick = onContinueAsGuest,
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = BrandBlue),
                        contentPadding = PaddingValues(vertical = 12.dp, horizontal = 16.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = "Continue without Google (2 Free Tests)",
                            fontSize = 13.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = Color.White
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
                            text = "Monthly ₹51 · Yearly ₹599 · ₹1 UPI Autopay",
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
                    text = "Most Test · Online CBT Mock Tests & Answer Key Studio",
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

@Composable
fun SubscriptionPassDialog(
    user: SignedInAccount?,
    freeTestsRemaining: Int,
    hasActivePass: Boolean,
    pendingLabel: String?,
    onDismiss: () -> Unit,
    onSignOut: () -> Unit
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = Color.White,
        title = {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Icon(
                    imageVector = Icons.Rounded.AccountCircle,
                    contentDescription = null,
                    tint = BrandBlue
                )
                Text(
                    text = if (hasActivePass) "Most Test Pass Active" else "All-Exam Pass & Account",
                    fontSize = 18.sp,
                    fontWeight = FontWeight.Bold,
                    color = TextPrimary
                )
            }
        },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                if (user != null) {
                    Surface(
                        color = SurfaceBg,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(12.dp)) {
                            Text(user.displayName, fontWeight = FontWeight.Bold, fontSize = 14.sp, color = TextPrimary)
                            Text(user.email, fontSize = 12.sp, color = TextMuted)
                        }
                    }
                }
                if (!pendingLabel.isNullOrBlank()) {
                    Text(
                        text = "Free quota completed for \"$pendingLabel\". Upgrade anytime for unlimited CBT mock tests.",
                        fontSize = 12.sp,
                        color = BrandAmber
                    )
                } else {
                    Text(
                        text = "Free tests remaining: $freeTestsRemaining / 2",
                        fontSize = 13.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = if (freeTestsRemaining > 0) BrandEmerald else BrandRed
                    )
                }

                PlanRow("Monthly Pass", "₹51 / month", "All 28 States + Central Exams")
                PlanRow("Yearly Pass", "₹599 / year", "Save best value · Full CBT access")
                PlanRow("UPI Autopay Trial", "₹1 trial", "Instant unlock · Cancel anytime")
            }
        },
        confirmButton = {
            Button(
                onClick = onDismiss,
                colors = ButtonDefaults.buttonColors(containerColor = BrandBlue)
            ) {
                Text("Done")
            }
        },
        dismissButton = {
            if (user != null) {
                TextButton(onClick = onSignOut) {
                    Text("Sign Out", color = BrandRed)
                }
            }
        }
    )
}

@Composable
private fun PlanRow(title: String, price: String, subtitle: String) {
    Surface(
        color = Color.White,
        shape = RoundedCornerShape(12.dp),
        border = BorderStroke(1.dp, BorderSoft),
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(title, fontSize = 13.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                Text(subtitle, fontSize = 11.sp, color = TextMuted)
            }
            Text(price, fontSize = 13.sp, fontWeight = FontWeight.Bold, color = BrandBlue)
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
