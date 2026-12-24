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
import androidx.compose.material.icons.rounded.Groups
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.NotificationsOff
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.UploadFile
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
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mosttest.app.data.BookPlan
import com.mosttest.app.data.ExamLanguage
import com.mosttest.app.data.ExamPaper
import com.mosttest.app.data.IndianExamsCatalog
import com.mosttest.app.data.LiveExamRoom
import com.mosttest.app.data.SavedAttemptRecord
import com.mosttest.app.data.ScheduledTestSlot
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LiveArenaScreen(
    rooms: List<LiveExamRoom>,
    onRefresh: () -> Unit,
    onJoinRoom: (LiveExamRoom) -> Unit
) {
    var selectedCategory by remember { mutableStateOf("All") }
    val categories = remember { listOf("All", "SSC", "Railway", "State & Police", "UPSC", "Banking") }
    val filteredRooms = remember(rooms, selectedCategory) {
        if (selectedCategory == "All") rooms else rooms.filter { it.category == selectedCategory }
    }
    val istClock = remember {
        SimpleDateFormat("EEE, dd MMM · hh:mm a 'IST'", Locale.ENGLISH).apply {
            timeZone = TimeZone.getTimeZone("Asia/Kolkata")
        }.format(Date())
    }
    val totalOnline = remember(rooms) { rooms.sumOf { it.activeLearners }.coerceAtLeast(180) }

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
                Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("ALL-INDIA LIVE RANK ARENA", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = Color(0xFF6EE7B7))
                        IconButton(onClick = onRefresh, modifier = Modifier.size(30.dp)) {
                            Icon(Icons.Rounded.Refresh, contentDescription = "Refresh", tint = Color.White, modifier = Modifier.size(18.dp))
                        }
                    }
                    Text("Live Competitive Exam Rooms", fontSize = 20.sp, fontWeight = FontWeight.Bold, color = Color.White)
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(14.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            Icon(Icons.Rounded.Groups, contentDescription = null, tint = BrandSky, modifier = Modifier.size(16.dp))
                            Text("$totalOnline online", fontSize = 12.sp, color = Color(0xFFCBD5E1))
                        }
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            Icon(Icons.Rounded.Schedule, contentDescription = null, tint = BrandSky, modifier = Modifier.size(15.dp))
                            Text(istClock, fontSize = 12.sp, color = Color(0xFFCBD5E1))
                        }
                    }
                }
            }
        }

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

        items(filteredRooms, key = { it.id }) { room ->
            Card(
                colors = CardDefaults.cardColors(containerColor = Color.White),
                shape = RoundedCornerShape(16.dp),
                border = BorderStroke(1.dp, BorderSoft),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(15.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("● ${room.status.uppercase()} · ${room.category}", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = BrandEmerald)
                        Text("${room.activeLearners} active", fontSize = 11.sp, color = TextMuted)
                    }
                    Text(room.examName, fontSize = 16.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                    Text(room.subject, fontSize = 12.sp, color = TextMuted)
                    Text(
                        "${room.questionCount} Qs · ${room.durationMinutes} min · +${room.marksPerQuestion} / -${room.negativeMarking} · ${room.startTimeLabel}–${room.endTimeLabel}",
                        fontSize = 11.sp,
                        color = TextSecondary
                    )
                    Button(
                        onClick = { onJoinRoom(room) },
                        colors = ButtonDefaults.buttonColors(containerColor = BrandBlue),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Icon(Icons.Rounded.PlayArrow, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Join Live Test", fontWeight = FontWeight.SemiBold)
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
