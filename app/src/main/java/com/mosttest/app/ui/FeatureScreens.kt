package com.mosttest.app.ui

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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.EditCalendar
import androidx.compose.material.icons.rounded.EmojiEvents
import androidx.compose.material.icons.rounded.Groups
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.NotificationsOff
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Radio
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.UploadFile
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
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
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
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
import com.mosttest.app.data.BookPlan
import com.mosttest.app.data.ExamLanguage
import com.mosttest.app.data.ExamPaper
import com.mosttest.app.data.IndianExamsCatalog
import com.mosttest.app.data.LiveExamRoom
import com.mosttest.app.data.NotificationHelper
import com.mosttest.app.data.SavedAttemptRecord
import com.mosttest.app.data.ScheduledTestSlot
import kotlinx.coroutines.delay

private data class QuickLiveSearchMatch(
    val title: String,
    val subtitle: String,
    val category: String,
    val subject: String,
    val marksPerQuestion: Double,
    val negativeMarking: Double
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LiveArenaScreen(
    rooms: List<LiveExamRoom>,
    onlineUsers: Int,
    isLiveConnected: Boolean,
    notificationsEnabled: Boolean,
    hasNotificationPermission: Boolean,
    notifiedRoomIds: Set<String>,
    questionCount: Int,
    onToggleNotifications: () -> Unit,
    onRefresh: () -> Unit,
    onJoinRoom: (LiveExamRoom) -> Unit,
    onLaunchExamAsLive: (
        examName: String,
        category: String,
        subject: String,
        marksPerQuestion: Double,
        negativeMarking: Double
    ) -> Unit,
    onScheduleNewLiveRoom: (
        examName: String,
        category: String,
        subject: String,
        questionCount: Int,
        durationMinutes: Int,
        startTime: String,
        endTime: String,
        strictTimetable: Boolean
    ) -> Unit,
    onUpdateRoomTimetable: (
        roomId: String,
        startTime: String,
        endTime: String,
        daysOfWeek: List<Int>,
        strictTimetable: Boolean
    ) -> Unit,
    onToggleRoomNotify: (LiveExamRoom) -> Unit
) {
    var searchQuery by remember { mutableStateOf("") }
    var selectedCategory by remember { mutableStateOf("All") }
    var statusFilter by remember { mutableStateOf("ALL") }
    var showCreateDialog by remember { mutableStateOf(false) }
    var editingRoom by remember { mutableStateOf<LiveExamRoom?>(null) }
    var leaderboardRoom by remember { mutableStateOf<LiveExamRoom?>(null) }

    var istSnapshot by remember { mutableStateOf(NotificationHelper.getIstClockSnapshot()) }
    LaunchedEffect(Unit) {
        while (true) {
            delay(1000L)
            istSnapshot = NotificationHelper.getIstClockSnapshot()
        }
    }

    val categories = remember {
        listOf(
            "All",
            "SSC",
            "UPSC",
            "Medical",
            "Engineering",
            "Railway",
            "Banking",
            "State & Police",
            "Boards & Entrance",
            "Custom"
        )
    }

    val computedRooms = remember(rooms, istSnapshot.dayOfWeek, istSnapshot.minutesOfDay) {
        rooms.map { r ->
            val st = r.computeIstStatus(istSnapshot.dayOfWeek, istSnapshot.minutesOfDay)
            r to st
        }
    }

    val liveCount = computedRooms.count { it.second == "LIVE" }
    val upcomingCount = computedRooms.count { it.second == "UPCOMING" }
    val endedCount = computedRooms.count { it.second == "ENDED" }

    val q = searchQuery.trim().lowercase()

    val filteredRooms = remember(computedRooms, selectedCategory, statusFilter, q) {
        computedRooms.filter { (room, status) ->
            val catOk = selectedCategory == "All" || room.category.equals(selectedCategory, ignoreCase = true)
            val stOk = statusFilter == "ALL" || status == statusFilter
            val searchOk = q.isEmpty() ||
                room.examName.lowercase().contains(q) ||
                room.subject.lowercase().contains(q) ||
                room.category.lowercase().contains(q)
            catOk && stOk && searchOk
        }
    }

    // Search ALL 28 States + UTs + National Exam Presets when user types in Live search bar
    val catalogLiveMatches = remember(q) {
        if (q.isBlank()) {
            emptyList()
        } else {
            buildList {
                for (group in IndianExamsCatalog.ALL_STATE_JOB_EXAMS) {
                    val stateHit = group.stateName.lowercase().contains(q) ||
                        group.stateNameHi.lowercase().contains(q) ||
                        group.stateCode.lowercase().contains(q)
                    for (exam in group.exams) {
                        if (stateHit || exam.examName.lowercase().contains(q) || exam.shortLabel.lowercase().contains(q) || exam.subjects.lowercase().contains(q)) {
                            add(
                                QuickLiveSearchMatch(
                                    title = "${group.stateName} — ${exam.shortLabel}",
                                    subtitle = "${exam.examName} · ${exam.subjects}",
                                    category = "State & Police",
                                    subject = exam.subjects,
                                    marksPerQuestion = exam.marksPerQuestion,
                                    negativeMarking = exam.negativeMarking
                                )
                            )
                            if (size >= 8) break
                        }
                    }
                    if (size >= 8) break
                }
                for (preset in IndianExamsCatalog.EXAM_PRESETS) {
                    if (preset.name.lowercase().contains(q) ||
                        preset.category.lowercase().contains(q) ||
                        preset.subjects.any { it.lowercase().contains(q) }
                    ) {
                        add(
                            QuickLiveSearchMatch(
                                title = preset.name,
                                subtitle = "${preset.category} · ${preset.subjects.joinToString(", ")}",
                                category = preset.category,
                                subject = preset.subjects.firstOrNull() ?: "Full Syllabus",
                                marksPerQuestion = preset.marksPerQuestion,
                                negativeMarking = preset.negativeMarking
                            )
                        )
                        if (size >= 12) break
                    }
                }
            }
        }
    }

    if (showCreateDialog) {
        var newName by remember { mutableStateOf(searchQuery.trim()) }
        var newCat by remember { mutableStateOf("SSC") }
        var newSubject by remember { mutableStateOf("Full Syllabus") }
        val newQCount = 100
        var newStart by remember { mutableStateOf(istSnapshot.hhmm24) }
        var newEnd by remember { mutableStateOf(NotificationHelper.addMinutesHHMM(istSnapshot.minutesOfDay, 120)) }
        var newStrict by remember { mutableStateOf(true) }

        AlertDialog(
            onDismissRequest = { showCreateDialog = false },
            containerColor = Color.White,
            title = { Text("Start or Schedule Live Test", fontWeight = FontWeight.Bold, fontSize = 17.sp) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = newName,
                        onValueChange = { newName = it },
                        label = { Text("Exam Name") },
                        placeholder = { Text("e.g. UP Police Constable, Bihar BPSC, SSC GD") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = newSubject,
                        onValueChange = { newSubject = it },
                        label = { Text("Subject / Syllabus") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Surface(
                        color = BrandBlueTint,
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            "Live Standard: 100 Questions · 90 Minutes (Minimum 100 Qs)",
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            color = BrandBlue,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp)
                        )
                    }
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        items(categories.filter { it != "All" }) { cat ->
                            FilterChip(
                                selected = newCat == cat,
                                onClick = { newCat = cat },
                                label = { Text(cat, fontSize = 11.sp) }
                            )
                        }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = newStart,
                            onValueChange = { newStart = it },
                            label = { Text("Start (IST HH:MM)") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedTextField(
                            value = newEnd,
                            onValueChange = { newEnd = it },
                            label = { Text("End (IST HH:MM)") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Checkbox(checked = newStrict, onCheckedChange = { newStrict = it })
                        Text("Enforce Timetable Lock (IST window)", fontSize = 12.sp, color = TextSecondary)
                    }
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        val clean = newName.trim().ifBlank { "All-India 100-Q Live Mock Test" }
                        onScheduleNewLiveRoom(
                            clean,
                            newCat,
                            newSubject.trim().ifBlank { "Full Syllabus" },
                            newQCount,
                            90,
                            newStart.trim().ifBlank { istSnapshot.hhmm24 },
                            newEnd.trim().ifBlank { NotificationHelper.addMinutesHHMM(istSnapshot.minutesOfDay, 120) },
                            newStrict
                        )
                        showCreateDialog = false
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = BrandBlue)
                ) { Text("Add & Bell ON") }
            },
            dismissButton = {
                TextButton(onClick = { showCreateDialog = false }) { Text("Cancel") }
            }
        )
    }

    editingRoom?.let { target ->
        var startStr by remember(target.id) { mutableStateOf(target.startTime) }
        var endStr by remember(target.id) { mutableStateOf(target.endTime) }
        var strictFlag by remember(target.id) { mutableStateOf(target.strictTimetable) }

        AlertDialog(
            onDismissRequest = { editingRoom = null },
            containerColor = Color.White,
            title = { Text("Set Live Test Timetable", fontWeight = FontWeight.Bold, fontSize = 17.sp) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(target.examName, fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = BrandBlue)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = startStr,
                            onValueChange = { startStr = it },
                            label = { Text("Start IST") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedTextField(
                            value = endStr,
                            onValueChange = { endStr = it },
                            label = { Text("End IST") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                    }
                    TextButton(
                        onClick = {
                            val now = NotificationHelper.getIstClockSnapshot()
                            startStr = now.hhmm24
                            endStr = NotificationHelper.addMinutesHHMM(now.minutesOfDay, 120)
                        }
                    ) {
                        Text("Quick Preset: Open Now (${istSnapshot.hhmm24} IST · 2h)", fontSize = 12.sp, color = BrandBlue)
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Checkbox(checked = strictFlag, onCheckedChange = { strictFlag = it })
                        Text("Follow Timetable Strictly", fontSize = 12.sp, color = TextSecondary)
                    }
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        onUpdateRoomTimetable(
                            target.id,
                            startStr.trim().ifBlank { target.startTime },
                            endStr.trim().ifBlank { target.endTime },
                            target.daysOfWeek.ifEmpty { listOf(0, 1, 2, 3, 4, 5, 6) },
                            strictFlag
                        )
                        editingRoom = null
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = BrandBlue)
                ) { Text("Save Time") }
            },
            dismissButton = {
                TextButton(onClick = { editingRoom = null }) { Text("Cancel") }
            }
        )
    }

    leaderboardRoom?.let { target ->
        val freshRoom = rooms.firstOrNull { it.id == target.id } ?: target
        Dialog(
            onDismissRequest = { leaderboardRoom = null },
            properties = DialogProperties(usePlatformDefaultWidth = false)
        ) {
            Card(
                colors = CardDefaults.cardColors(containerColor = Color.White),
                shape = RoundedCornerShape(20.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 24.dp)
            ) {
                Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Icon(Icons.Rounded.EmojiEvents, contentDescription = null, tint = BrandAmber)
                            Text("Live Rank Leaderboard", fontSize = 16.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                        }
                        IconButton(onClick = { leaderboardRoom = null }, modifier = Modifier.size(28.dp)) {
                            Icon(Icons.Rounded.Close, contentDescription = "Close")
                        }
                    }
                    Text(freshRoom.examName, fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = BrandBlue)
                    HorizontalDivider(color = BorderSoft)
                    if (freshRoom.leaderboard.isEmpty()) {
                        Text(
                            "No submissions yet. Join this Live Test now and claim Rank #1!",
                            fontSize = 12.sp,
                            color = TextMuted,
                            modifier = Modifier.padding(vertical = 12.dp)
                        )
                    } else {
                        freshRoom.leaderboard.take(15).forEachIndexed { idx, entry ->
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(vertical = 4.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Surface(
                                        color = if (idx == 0) BrandAmberSoft else SurfaceBg,
                                        shape = RoundedCornerShape(8.dp)
                                    ) {
                                        Text(
                                            "#${idx + 1}",
                                            fontSize = 11.sp,
                                            fontWeight = FontWeight.Bold,
                                            color = if (idx == 0) BrandAmber else TextPrimary,
                                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                                        )
                                    }
                                    Column {
                                        Text(entry.candidateName, fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = TextPrimary)
                                        Text("${entry.accuracyPercent}% acc · ${entry.timeTakenSeconds}s", fontSize = 11.sp, color = TextMuted)
                                    }
                                }
                                Text("${"%.1f".format(entry.score)} / ${"%.0f".format(entry.maxScore)}", fontSize = 13.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                            }
                        }
                    }
                    Button(
                        onClick = {
                            leaderboardRoom = null
                            onJoinRoom(freshRoom)
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = BrandBlue),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Icon(Icons.Rounded.PlayArrow, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Join Live Test Now")
                    }
                }
            }
        }
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(SurfaceBg),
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
                        Text(
                            text = if (isLiveConnected) "● LIVE HUB CONNECTED" else "ALL-INDIA LIVE RANK ARENA",
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color(0xFF6EE7B7)
                        )
                        IconButton(onClick = onRefresh, modifier = Modifier.size(30.dp)) {
                            Icon(Icons.Rounded.Refresh, contentDescription = "Refresh", tint = Color.White, modifier = Modifier.size(18.dp))
                        }
                    }
                    Text("Live Competitive Exam Arena", fontSize = 20.sp, fontWeight = FontWeight.Bold, color = Color.White)
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            Icon(Icons.Rounded.Groups, contentDescription = null, tint = BrandSky, modifier = Modifier.size(15.dp))
                            Text("$onlineUsers online · $liveCount live", fontSize = 11.sp, color = Color(0xFFCBD5E1))
                        }
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            Icon(Icons.Rounded.Schedule, contentDescription = null, tint = BrandSky, modifier = Modifier.size(14.dp))
                            Text("${istSnapshot.clock12} IST", fontSize = 11.sp, color = Color(0xFFCBD5E1))
                        }
                    }
                    Text(
                        text = if (notifiedRoomIds.isEmpty()) {
                            "Jis exam ka notification chahiye us par Bell ON karein."
                        } else {
                            "${notifiedRoomIds.size} exam Bell ON · Sirf select kiye exams ka notification aayega."
                        },
                        fontSize = 11.sp,
                        color = Color(0xFF93C5FD)
                    )

                    // Search Bar right inside Live Section to search & start Live Test for ANY exam!
                    Surface(
                        color = Color.White,
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 10.dp, vertical = 2.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Rounded.Search, contentDescription = null, tint = TextSubtle, modifier = Modifier.size(18.dp))
                            OutlinedTextField(
                                value = searchQuery,
                                onValueChange = { searchQuery = it },
                                placeholder = {
                                    Text(
                                        "Search any exam live test (UP Police, BPSC, SSC...)",
                                        fontSize = 12.sp,
                                        color = TextSubtle,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                },
                                singleLine = true,
                                colors = OutlinedTextFieldDefaults.colors(
                                    focusedBorderColor = Color.Transparent,
                                    unfocusedBorderColor = Color.Transparent,
                                    focusedContainerColor = Color.Transparent,
                                    unfocusedContainerColor = Color.Transparent,
                                    focusedTextColor = TextPrimary,
                                    unfocusedTextColor = TextPrimary
                                ),
                                trailingIcon = {
                                    if (searchQuery.isNotBlank()) {
                                        IconButton(onClick = { searchQuery = "" }) {
                                            Icon(Icons.Rounded.Close, contentDescription = "Clear", tint = TextMuted, modifier = Modifier.size(17.dp))
                                        }
                                    }
                                },
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }

                    // Notification ON/OFF + Host New Live Test buttons (matching Web Preview)
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        val alertsActive = notificationsEnabled && hasNotificationPermission
                        OutlinedButton(
                            onClick = onToggleNotifications,
                            shape = RoundedCornerShape(11.dp),
                            border = BorderStroke(1.dp, if (alertsActive) Color(0xFF34D399) else Color.White.copy(alpha = 0.25f)),
                            colors = ButtonDefaults.outlinedButtonColors(
                                containerColor = if (alertsActive) Color(0xFF065F46).copy(alpha = 0.6f) else Color.White.copy(alpha = 0.08f),
                                contentColor = Color.White
                            ),
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 8.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(
                                imageVector = if (alertsActive) Icons.Rounded.NotificationsActive else Icons.Rounded.NotificationsOff,
                                contentDescription = null,
                                tint = if (alertsActive) Color(0xFF6EE7B7) else Color(0xFFFBBF24),
                                modifier = Modifier.size(15.dp)
                            )
                            Spacer(Modifier.width(5.dp))
                            Text(
                                text = if (alertsActive) "Live Alerts ON" else "Enable Live Alerts",
                                fontSize = 11.sp,
                                fontWeight = FontWeight.SemiBold,
                                maxLines = 1
                            )
                        }

                        Button(
                            onClick = { showCreateDialog = true },
                            shape = RoundedCornerShape(11.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = BrandBlue),
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 8.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Start / Schedule Live", fontSize = 11.sp, fontWeight = FontWeight.SemiBold, maxLines = 1)
                        }
                    }
                }
            }
        }

        // Instant Search Results across ALL Exams when user types in Live Search!
        if (q.isNotBlank()) {
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(16.dp),
                    border = BorderStroke(1.dp, BrandBlue.copy(alpha = 0.25f)),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(
                            "Start Live Test for Any Matching Exam",
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                            color = BrandBlue
                        )
                        catalogLiveMatches.forEach { match ->
                            Surface(
                                color = SurfaceBg,
                                shape = RoundedCornerShape(12.dp),
                                border = BorderStroke(1.dp, BorderSoft),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable {
                                        onLaunchExamAsLive(
                                            match.title,
                                            match.category,
                                            match.subject,
                                            match.marksPerQuestion,
                                            match.negativeMarking
                                        )
                                    }
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(match.title, fontSize = 13.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                                        Text(match.subtitle, fontSize = 11.sp, color = TextMuted, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    }
                                    Spacer(Modifier.width(8.dp))
                                    Surface(color = BrandBlue, shape = RoundedCornerShape(8.dp)) {
                                        Row(
                                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(4.dp)
                                        ) {
                                            Icon(Icons.Rounded.Radio, contentDescription = null, tint = Color.White, modifier = Modifier.size(13.dp))
                                            Text("Live Test", color = Color.White, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                        }
                                    }
                                }
                            }
                        }

                        // Always allow launching ANY typed exam name as a Live Test!
                        Surface(
                            color = BrandBlueTint,
                            shape = RoundedCornerShape(12.dp),
                            border = BorderStroke(1.dp, BrandBlue.copy(alpha = 0.3f)),
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable {
                                    onLaunchExamAsLive(
                                        "${searchQuery.trim()} Live Mock Test",
                                        "Custom",
                                        "Full Syllabus",
                                        2.0,
                                        0.5
                                    )
                                }
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("Launch Live Test: \"${searchQuery.trim()}\"", fontSize = 13.sp, fontWeight = FontWeight.Bold, color = BrandBlue)
                                    Text("${questionCount.coerceAtLeast(100)}Q CBT · Full 100-question Live Rank Test", fontSize = 11.sp, color = TextSecondary)
                                }
                                Icon(Icons.Rounded.PlayArrow, contentDescription = null, tint = BrandBlue)
                            }
                        }
                    }
                }
            }
        }

        // Status Tabs (All / Live Now / Upcoming / Ended)
        item {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                val tabs = listOf(
                    "ALL" to "All (${rooms.size})",
                    "LIVE" to "Live Now ($liveCount)",
                    "UPCOMING" to "Upcoming ($upcomingCount)",
                    "ENDED" to "Ended ($endedCount)"
                )
                items(tabs) { (key, label) ->
                    FilterChip(
                        selected = statusFilter == key,
                        onClick = { statusFilter = key },
                        label = { Text(label, fontSize = 11.sp, fontWeight = FontWeight.SemiBold) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = BrandBlue,
                            selectedLabelColor = Color.White
                        )
                    )
                }
            }
        }

        // Category Filter Chips
        item {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                items(categories) { cat ->
                    FilterChip(
                        selected = selectedCategory == cat,
                        onClick = { selectedCategory = cat },
                        label = { Text(cat, fontSize = 12.sp) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = BrandNavy,
                            selectedLabelColor = Color.White
                        )
                    )
                }
            }
        }

        if (filteredRooms.isEmpty()) {
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(16.dp),
                    border = BorderStroke(1.dp, BorderSoft),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(
                        modifier = Modifier.padding(20.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Text("No timetable room matches this filter", fontSize = 14.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                        Text(
                            if (searchQuery.isNotBlank()) "Tap the Live Test button above to start \"${searchQuery.trim()}\" right now!"
                            else "Reset filters or launch a new Live Test above.",
                            fontSize = 12.sp,
                            color = TextMuted
                        )
                        OutlinedButton(onClick = {
                            searchQuery = ""
                            selectedCategory = "All"
                            statusFilter = "ALL"
                        }) {
                            Text("Show All Live Rooms", fontSize = 12.sp)
                        }
                    }
                }
            }
        }

        items(filteredRooms, key = { it.first.id }) { (room, computedStatus) ->
            val isLive = computedStatus == "LIVE"
            val isUpcoming = computedStatus == "UPCOMING"
            val countdown = room.countdownLabel(computedStatus, istSnapshot.dayOfWeek, istSnapshot.minutesOfDay)

            Card(
                colors = CardDefaults.cardColors(containerColor = Color.White),
                shape = RoundedCornerShape(16.dp),
                border = BorderStroke(1.dp, if (isLive) BrandEmeraldBorder else BorderSoft),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(15.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = when (computedStatus) {
                                "LIVE" -> "● LIVE NOW · ${room.category}"
                                "UPCOMING" -> "UPCOMING · ${room.category}"
                                else -> "TIME OVER · ${room.category}"
                            },
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            color = if (isLive) BrandEmerald else if (isUpcoming) BrandBlue else TextMuted
                        )
                        Text(countdown, fontSize = 11.sp, fontWeight = FontWeight.Medium, color = TextSecondary)
                    }
                    Text(room.examName, fontSize = 16.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                    Text(room.subject, fontSize = 12.sp, color = TextMuted)
                    Text(
                        "${room.questionCount} Qs · ${room.durationMinutes} min · +${room.marksPerQuestion} / -${room.negativeMarking} · ${room.startTimeLabel}–${room.endTimeLabel} IST · ${room.activeLearners} active",
                        fontSize = 11.sp,
                        color = TextSecondary
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        if (isLive) {
                            Button(
                                onClick = { onJoinRoom(room) },
                                colors = ButtonDefaults.buttonColors(containerColor = BrandBlue),
                                shape = RoundedCornerShape(11.dp),
                                modifier = Modifier.weight(1f)
                            ) {
                                Icon(Icons.Rounded.PlayArrow, contentDescription = null, modifier = Modifier.size(17.dp))
                                Spacer(Modifier.width(5.dp))
                                Text("Join Live Test", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                            }
                        } else {
                            OutlinedButton(
                                onClick = { editingRoom = room },
                                shape = RoundedCornerShape(11.dp),
                                modifier = Modifier.weight(1f)
                            ) {
                                Icon(Icons.Rounded.Lock, contentDescription = null, modifier = Modifier.size(15.dp))
                                Spacer(Modifier.width(4.dp))
                                Text(if (isUpcoming) "Opens ${room.startTimeLabel}" else "Closed · Set Time", fontSize = 11.sp)
                            }
                        }

                        IconButton(
                            onClick = { editingRoom = room },
                            modifier = Modifier
                                .size(38.dp)
                                .clip(RoundedCornerShape(10.dp))
                                .background(SurfaceBg)
                        ) {
                            Icon(Icons.Rounded.EditCalendar, contentDescription = "Set Time", tint = TextSecondary, modifier = Modifier.size(18.dp))
                        }
                        val isBellOn = notifiedRoomIds.contains(room.id)
                        Surface(
                            color = if (isBellOn) BrandEmeraldSoft else SurfaceBg,
                            shape = RoundedCornerShape(10.dp),
                            border = BorderStroke(1.dp, if (isBellOn) BrandEmeraldBorder else BorderSoft),
                            modifier = Modifier
                                .height(38.dp)
                                .clickable { onToggleRoomNotify(room) }
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 9.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(4.dp)
                            ) {
                                Icon(
                                    imageVector = if (isBellOn) Icons.Rounded.NotificationsActive else Icons.Rounded.NotificationsOff,
                                    contentDescription = if (isBellOn) "Alert ON" else "Notify Me",
                                    tint = if (isBellOn) BrandEmerald else TextMuted,
                                    modifier = Modifier.size(16.dp)
                                )
                                Text(
                                    text = if (isBellOn) "Alert ON" else "Notify",
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.SemiBold,
                                    color = if (isBellOn) BrandEmerald else TextMuted,
                                    maxLines = 1
                                )
                            }
                        }
                        IconButton(
                            onClick = { leaderboardRoom = room },
                            modifier = Modifier
                                .size(38.dp)
                                .clip(RoundedCornerShape(10.dp))
                                .background(BrandAmberSoft)
                        ) {
                            Icon(Icons.Rounded.EmojiEvents, contentDescription = "Rankings", tint = BrandAmber, modifier = Modifier.size(18.dp))
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun DailyScheduleScreen(
    schedule: List<ScheduledTestSlot>,
    books: List<BookPlan>,
    notificationsEnabled: Boolean,
    hasNotificationPermission: Boolean,
    onToggleGlobalAlerts: (Boolean) -> Unit,
    onTestAlert: () -> Unit,
    onStartSlot: (ScheduledTestSlot) -> Unit,
    onToggleNotify: (String) -> Unit,
    onDeleteSlot: (String) -> Unit,
    onAddSlot: (ScheduledTestSlot) -> Unit,
    onStartBookChapter: (BookPlan, Int) -> Unit
) {
    var activeSection by remember { mutableStateOf("timetable") }
    var showAddDialog by remember { mutableStateOf(false) }
    var newExam by remember { mutableStateOf("SSC CGL / State Exam") }
    var newSubject by remember { mutableStateOf("Polity & GK") }
    var newStart by remember { mutableStateOf("19:00") }
    var newEnd by remember { mutableStateOf("20:00") }

    if (showAddDialog) {
        AlertDialog(
            onDismissRequest = { showAddDialog = false },
            containerColor = Color.White,
            title = { Text("Add Daily Test Slot", fontWeight = FontWeight.Bold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = newExam, onValueChange = { newExam = it }, label = { Text("Exam Name") }, singleLine = true)
                    OutlinedTextField(value = newSubject, onValueChange = { newSubject = it }, label = { Text("Subject / Topic") }, singleLine = true)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(value = newStart, onValueChange = { newStart = it }, label = { Text("Start") }, singleLine = true, modifier = Modifier.weight(1f))
                        OutlinedTextField(value = newEnd, onValueChange = { newEnd = it }, label = { Text("End") }, singleLine = true, modifier = Modifier.weight(1f))
                    }
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        onAddSlot(
                            ScheduledTestSlot(
                                id = "slot-${System.currentTimeMillis()}",
                                startTime = newStart.ifBlank { "19:00" },
                                endTime = newEnd.ifBlank { "20:00" },
                                subject = newSubject.ifBlank { "Daily Revision" },
                                examName = newExam.ifBlank { "Daily Mock" },
                                questionCount = 15
                            )
                        )
                        showAddDialog = false
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = BrandBlue)
                ) { Text("Save Slot") }
            },
            dismissButton = {
                TextButton(onClick = { showAddDialog = false }) { Text("Cancel") }
            }
        )
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(SurfaceBg),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text("Daily Study Timetable", fontSize = 19.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                    Text("Scheduled slots & chapter-wise book tests", fontSize = 12.sp, color = TextMuted)
                }
                Button(
                    onClick = { showAddDialog = true },
                    shape = RoundedCornerShape(10.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = BrandNavy),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp)
                ) {
                    Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("Add", fontSize = 12.sp)
                }
            }
        }

        item {
            val alertsActive = notificationsEnabled && hasNotificationPermission
            Surface(
                color = if (alertsActive) BrandEmeraldSoft else BrandAmberSoft,
                shape = RoundedCornerShape(14.dp),
                border = BorderStroke(1.dp, if (alertsActive) BrandEmeraldBorder else BrandAmber.copy(alpha = 0.3f)),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = if (alertsActive) "Live & Timetable Alerts ON" else "Enable Phone Notifications",
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                            color = TextPrimary
                        )
                        Text(
                            text = if (alertsActive) "Live section chalte hi & scheduled time par alert milega."
                            else "Switch ON karein taaki Live Test chalte hi notification aaye.",
                            fontSize = 11.sp,
                            color = TextSecondary
                        )
                    }
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        TextButton(onClick = onTestAlert) {
                            Text("Test", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = BrandBlue)
                        }
                        Switch(
                            checked = alertsActive,
                            onCheckedChange = { onToggleGlobalAlerts(it) }
                        )
                    }
                }
            }
        }

        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(12.dp))
                    .background(Color.White)
                    .padding(4.dp)
            ) {
                listOf("timetable" to "Daily Slots (${schedule.size})", "books" to "Book Plans (${books.size})").forEach { (key, label) ->
                    val active = activeSection == key
                    Surface(
                        color = if (active) BrandNavy else Color.Transparent,
                        shape = RoundedCornerShape(9.dp),
                        modifier = Modifier
                            .weight(1f)
                            .clickable { activeSection = key }
                    ) {
                        Box(modifier = Modifier.padding(vertical = 10.dp), contentAlignment = Alignment.Center) {
                            Text(label, fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = if (active) Color.White else TextMuted)
                        }
                    }
                }
            }
        }

        if (activeSection == "timetable") {
            items(schedule, key = { it.id }) { slot ->
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(16.dp),
                    border = BorderStroke(1.dp, BorderSoft),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("${slot.startTime} – ${slot.endTime}", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = BrandBlue)
                            Row {
                                IconButton(onClick = { onToggleNotify(slot.id) }, modifier = Modifier.size(32.dp)) {
                                    Icon(
                                        imageVector = if (slot.notifyEnabled) Icons.Rounded.NotificationsActive else Icons.Rounded.NotificationsOff,
                                        contentDescription = "Toggle alert",
                                        tint = if (slot.notifyEnabled) BrandEmerald else TextSubtle,
                                        modifier = Modifier.size(18.dp)
                                    )
                                }
                                IconButton(onClick = { onDeleteSlot(slot.id) }, modifier = Modifier.size(32.dp)) {
                                    Icon(Icons.Rounded.DeleteOutline, contentDescription = "Delete", tint = TextSubtle, modifier = Modifier.size(18.dp))
                                }
                            }
                        }
                        Text(slot.subject, fontSize = 15.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                        Text(
                            "${slot.examName}${if (slot.chapterTitle.isNotBlank()) " · ${slot.chapterTitle}" else ""}",
                            fontSize = 12.sp,
                            color = TextMuted
                        )
                        Button(
                            onClick = { onStartSlot(slot) },
                            colors = ButtonDefaults.buttonColors(containerColor = BrandBlue),
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Icon(Icons.Rounded.PlayArrow, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Start Scheduled Test (${slot.questionCount}Q)", fontSize = 12.sp)
                        }
                    }
                }
            }
        } else {
            items(books, key = { it.id }) { book ->
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(16.dp),
                    border = BorderStroke(1.dp, BorderSoft),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(book.examTarget, fontSize = 11.sp, fontWeight = FontWeight.Bold, color = BrandBlue)
                        Text(book.bookTitle, fontSize = 15.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                        HorizontalDivider(color = Color(0xFFF1F5F9))
                        book.chapters.forEachIndexed { idx, ch ->
                            Surface(
                                color = SurfaceBg,
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable { onStartBookChapter(book, idx) }
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text("Ch. ${ch.chapterNumber}: ${ch.title}", fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = TextPrimary)
                                        Text(ch.keyTopics, fontSize = 11.sp, color = TextMuted, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    }
                                    Text("Test →", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = BrandBlue)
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
fun PaperScannerScreen(
    language: ExamLanguage,
    onLanguageChange: (ExamLanguage) -> Unit,
    onScanPaper: (rawText: String, examHint: String, imageBase64: String?, mimeType: String?) -> Unit
) {
    val context = LocalContext.current
    var mode by remember { mutableStateOf("files") }
    var examHint by remember { mutableStateOf("") }
    var rawText by remember { mutableStateOf("") }
    var imageBase64 by remember { mutableStateOf<String?>(null) }
    var imageMime by remember { mutableStateOf<String?>(null) }
    var imageLabel by remember { mutableStateOf<String?>(null) }

    val imagePicker = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri: Uri? ->
        if (uri != null) {
            try {
                val bytes = context.contentResolver.openInputStream(uri)?.use { it.readBytes() }
                if (bytes != null && bytes.isNotEmpty()) {
                    imageBase64 = Base64.encodeToString(bytes, Base64.NO_WRAP)
                    imageMime = context.contentResolver.getType(uri) ?: "image/jpeg"
                    imageLabel = "Attached (${bytes.size / 1024} KB)"
                }
            } catch (_: Exception) {
                imageLabel = "Could not read selected file."
            }
        }
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(SurfaceBg),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text("Question Paper Scanner", fontSize = 20.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                Text(
                    "Upload a question paper photo or paste questions to extract a verified Answer Key and launch a CBT test.",
                    fontSize = 13.sp,
                    color = TextMuted,
                    lineHeight = 18.sp
                )
            }
        }

        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(12.dp))
                    .background(Color.White)
                    .padding(4.dp)
            ) {
                listOf("files" to "Photo / Image Scan", "text" to "Paste Text").forEach { (k, label) ->
                    val active = mode == k
                    Surface(
                        color = if (active) BrandNavy else Color.Transparent,
                        shape = RoundedCornerShape(9.dp),
                        modifier = Modifier
                            .weight(1f)
                            .clickable { mode = k }
                    ) {
                        Box(modifier = Modifier.padding(vertical = 10.dp), contentAlignment = Alignment.Center) {
                            Text(label, fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = if (active) Color.White else TextMuted)
                        }
                    }
                }
            }
        }

        item {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(ExamLanguage.entries) { lang ->
                    FilterChip(
                        selected = language == lang,
                        onClick = { onLanguageChange(lang) },
                        label = { Text(lang.label, fontSize = 12.sp) }
                    )
                }
            }
        }

        item {
            OutlinedTextField(
                value = examHint,
                onValueChange = { examHint = it },
                label = { Text("Exam Name (Optional)") },
                placeholder = { Text("e.g. Rajasthan High Court LDC / SSC CGL") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )
        }

        if (mode == "files") {
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(18.dp),
                    border = BorderStroke(1.dp, BorderStrong),
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { imagePicker.launch("image/*") }
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 32.dp, horizontal = 20.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(48.dp)
                                .clip(RoundedCornerShape(14.dp))
                                .background(BrandAmberSoft),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(Icons.Rounded.UploadFile, contentDescription = null, tint = BrandAmber, modifier = Modifier.size(26.dp))
                        }
                        Text(
                            text = imageLabel ?: "Tap to select Question Paper Photo",
                            fontSize = 14.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = TextPrimary
                        )
                        Text("Supports JPG, PNG, WebP pages", fontSize = 12.sp, color = TextMuted)
                        if (imageBase64 != null) {
                            TextButton(onClick = {
                                imageBase64 = null
                                imageMime = null
                                imageLabel = null
                            }) {
                                Icon(Icons.Rounded.Close, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(4.dp))
                                Text("Remove photo", color = BrandRed)
                            }
                        }
                    }
                }
            }
        } else {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Question Paper Text", fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = TextSecondary)
                        TextButton(onClick = { rawText = IndianExamsCatalog.SAMPLE_SCAN_TEXT }) {
                            Text("Load Sample", fontSize = 12.sp, color = BrandBlue)
                        }
                    }
                    OutlinedTextField(
                        value = rawText,
                        onValueChange = { rawText = it },
                        placeholder = { Text("1. Question?\nA) ... B) ... C) ... D) ...") },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(210.dp)
                    )
                }
            }
        }

        item {
            Button(
                onClick = { onScanPaper(rawText, examHint, imageBase64, imageMime) },
                enabled = rawText.isNotBlank() || imageBase64 != null || examHint.isNotBlank(),
                colors = ButtonDefaults.buttonColors(containerColor = BrandBlue),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(52.dp)
            ) {
                Icon(Icons.Rounded.AutoAwesome, contentDescription = null)
                Spacer(Modifier.width(8.dp))
                Text("Scan & Generate Answer Key", fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
            }
        }
    }
}

@Composable
fun MyPapersHistoryScreen(
    savedPapers: List<ExamPaper>,
    builtInPapers: List<ExamPaper>,
    attempts: List<SavedAttemptRecord>,
    onStartPaper: (ExamPaper) -> Unit,
    onViewAnswerKey: (ExamPaper) -> Unit,
    onDeletePaper: (String) -> Unit,
    onClearHistory: () -> Unit,
    onOpenScanner: () -> Unit
) {
    var activeTab by remember { mutableStateOf("papers") }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(SurfaceBg),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(12.dp))
                    .background(Color.White)
                    .padding(4.dp)
            ) {
                listOf("papers" to "Saved Papers (${savedPapers.size + builtInPapers.size})", "history" to "Result History (${attempts.size})").forEach { (k, label) ->
                    val active = activeTab == k
                    Surface(
                        color = if (active) BrandNavy else Color.Transparent,
                        shape = RoundedCornerShape(9.dp),
                        modifier = Modifier
                            .weight(1f)
                            .clickable { activeTab = k }
                    ) {
                        Box(modifier = Modifier.padding(vertical = 10.dp), contentAlignment = Alignment.Center) {
                            Text(label, fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = if (active) Color.White else TextMuted)
                        }
                    }
                }
            }
        }

        if (activeTab == "papers") {
            if (savedPapers.isEmpty()) {
                item {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color.White),
                        shape = RoundedCornerShape(16.dp),
                        border = BorderStroke(1.dp, BorderSoft),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(
                            modifier = Modifier.padding(18.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Text("No custom papers saved yet", fontSize = 14.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                            Text("Generated mocks and scanned question papers are saved automatically for offline revision.", fontSize = 12.sp, color = TextMuted)
                            OutlinedButton(onClick = onOpenScanner, shape = RoundedCornerShape(10.dp)) {
                                Text("Scan a Paper", fontSize = 12.sp)
                            }
                        }
                    }
                }
            }
            items(savedPapers + builtInPapers, key = { it.id }) { paper ->
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(16.dp),
                    border = BorderStroke(1.dp, BorderSoft),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                "${paper.examCategory} · ${paper.questions.size} Qs",
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                                color = BrandBlue
                            )
                            if (paper.source != "built-in") {
                                IconButton(onClick = { onDeletePaper(paper.id) }, modifier = Modifier.size(28.dp)) {
                                    Icon(Icons.Rounded.DeleteOutline, contentDescription = "Delete", tint = TextSubtle, modifier = Modifier.size(18.dp))
                                }
                            }
                        }
                        Text(paper.title, fontSize = 14.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(
                                onClick = { onStartPaper(paper) },
                                colors = ButtonDefaults.buttonColors(containerColor = BrandBlue),
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier.weight(1f)
                            ) { Text("Start CBT", fontSize = 12.sp) }
                            OutlinedButton(
                                onClick = { onViewAnswerKey(paper) },
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier.weight(1f)
                            ) { Text("Answer Key", fontSize = 12.sp, color = TextPrimary) }
                        }
                    }
                }
            }
        } else {
            if (attempts.isNotEmpty()) {
                item {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                        TextButton(onClick = onClearHistory) {
                            Text("Clear History", color = BrandRed, fontSize = 12.sp)
                        }
                    }
                }
            } else {
                item {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color.White),
                        shape = RoundedCornerShape(16.dp),
                        border = BorderStroke(1.dp, BorderSoft),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text("No completed attempts yet", fontSize = 14.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                            Text("Finish any mock test to track your net score, accuracy, and speed here.", fontSize = 12.sp, color = TextMuted)
                        }
                    }
                }
            }

            items(attempts, key = { it.id }) { a ->
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(16.dp),
                    border = BorderStroke(1.dp, BorderSoft),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(a.examCategory, fontSize = 11.sp, fontWeight = FontWeight.Bold, color = BrandBlue)
                        Text(a.paperTitle, fontSize = 14.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text("${"%.2f".format(a.netScore)} / ${"%.0f".format(a.maxScore)}", fontSize = 15.sp, fontWeight = FontWeight.ExtraBold, color = TextPrimary)
                            Text("${a.accuracyPercent}% accuracy", fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = BrandEmerald)
                        }
                        Text(
                            "Correct: ${a.correctCount} · Wrong: ${a.wrongCount} · Skipped: ${a.skippedCount}",
                            fontSize = 11.sp,
                            color = TextMuted
                        )
                    }
                }
            }
        }
    }
}
