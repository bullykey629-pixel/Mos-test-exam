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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.ChevronRight
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.DocumentScanner
import androidx.compose.material.icons.rounded.Layers
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Place
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Radio
import androidx.compose.material.icons.rounded.School
import androidx.compose.material.icons.rounded.Search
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
import androidx.compose.material3.OutlinedTextFieldDefaults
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
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mosttest.app.data.ExamLanguage
import com.mosttest.app.data.ExamPaper
import com.mosttest.app.data.ExamPreset
import com.mosttest.app.data.IndianExamsCatalog
import com.mosttest.app.data.LiveExamRoom
import com.mosttest.app.data.ScheduledTestSlot
import com.mosttest.app.data.StateExamOption
import com.mosttest.app.data.StateJobGroup

private enum class StudioTab(val label: String) {
    STATE_JOBS("State Govt. Jobs"),
    NATIONAL("Central & National"),
    CUSTOM("Custom Test"),
    TIMELINE("Daily & Live")
}

private val POPULAR_PICKS = listOf(
    "Rajasthan High Court" to StudioTab.STATE_JOBS,
    "UP Police SI" to StudioTab.STATE_JOBS,
    "Bihar BPSC" to StudioTab.STATE_JOBS,
    "Rajasthan RAS" to StudioTab.STATE_JOBS,
    "MP Patwari" to StudioTab.STATE_JOBS,
    "SSC CGL" to StudioTab.NATIONAL
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    candidateName: String,
    liveRooms: List<LiveExamRoom>,
    schedule: List<ScheduledTestSlot>,
    builtInPapers: List<ExamPaper>,
    attemptCount: Int,
    questionCount: Int,
    onQuestionCountChange: (Int) -> Unit,
    language: ExamLanguage,
    onLanguageChange: (ExamLanguage) -> Unit,
    freeTestsRemaining: Int,
    hasActivePass: Boolean,
    onOpenLiveTab: () -> Unit,
    onOpenScannerTab: () -> Unit,
    onOpenScheduleTab: () -> Unit,
    onLaunchStateExam: (StateJobGroup, StateExamOption) -> Unit,
    onLaunchPreset: (ExamPreset, Boolean) -> Unit,
    onLaunchCustom: (examName: String, subject: String, difficulty: String, startNow: Boolean) -> Unit,
    onLaunchPaper: (ExamPaper) -> Unit,
    onViewAnswerKey: (ExamPaper) -> Unit,
    onJoinLiveRoom: (LiveExamRoom) -> Unit,
    onStartSlot: (ScheduledTestSlot) -> Unit
) {
    val firstName = candidateName.trim().split(Regex("\\s+")).firstOrNull()?.ifBlank { "Student" } ?: "Student"
    val totalStateExams = remember { IndianExamsCatalog.ALL_STATE_JOB_EXAMS.sumOf { it.exams.size } }
    val totalTestsLabel = "${totalStateExams + IndianExamsCatalog.EXAM_PRESETS.size}+"
    val onlineCount = remember(liveRooms) { liveRooms.sumOf { it.activeLearners }.coerceAtLeast(180) }

    var heroQuery by remember { mutableStateOf("") }
    var activeStudioTab by remember { mutableStateOf(StudioTab.STATE_JOBS) }
    var selectedRegion by remember { mutableStateOf("All States") }
    var stateSearch by remember { mutableStateOf("") }
    var showAllStates by remember { mutableStateOf(false) }

    var selectedNatCategory by remember { mutableStateOf("All") }
    var natSearch by remember { mutableStateOf("") }

    var customExamName by remember { mutableStateOf("SSC CGL Tier-1") }
    var customSubject by remember { mutableStateOf("Full Syllabus") }
    var customDifficulty by remember { mutableStateOf("exam-level") }

    val canStartFree = hasActivePass || freeTestsRemaining > 0

    val instantStateMatches = remember(heroQuery) {
        val q = heroQuery.trim().lowercase()
        if (q.isEmpty()) emptyList()
        else buildList {
            for (group in IndianExamsCatalog.ALL_STATE_JOB_EXAMS) {
                val gHit = group.stateName.lowercase().contains(q) ||
                    group.stateNameHi.lowercase().contains(q) ||
                    group.stateCode.lowercase().contains(q)
                for (exam in group.exams) {
                    if (gHit || exam.examName.lowercase().contains(q) || exam.shortLabel.lowercase().contains(q) || exam.subjects.lowercase().contains(q)) {
                        add(group to exam)
                        if (size >= 4) return@buildList
                    }
                }
            }
        }
    }

    val instantPresetMatches = remember(heroQuery) {
        val q = heroQuery.trim().lowercase()
        if (q.isEmpty()) emptyList()
        else IndianExamsCatalog.EXAM_PRESETS.filter { p ->
            p.name.lowercase().contains(q) || p.category.lowercase().contains(q) || p.subjects.any { it.lowercase().contains(q) }
        }.take(3)
    }

    val filteredStates = remember(selectedRegion, stateSearch) {
        val q = stateSearch.trim().lowercase()
        IndianExamsCatalog.ALL_STATE_JOB_EXAMS.filter { group ->
            val regionOk = selectedRegion == "All States" || group.region == selectedRegion
            val textOk = q.isEmpty() ||
                group.stateName.lowercase().contains(q) ||
                group.stateNameHi.lowercase().contains(q) ||
                group.stateCode.lowercase().contains(q) ||
                group.exams.any { it.examName.lowercase().contains(q) || it.shortLabel.lowercase().contains(q) || it.subjects.lowercase().contains(q) }
            regionOk && textOk
        }
    }
    val visibleStates = if (showAllStates || selectedRegion != "All States" || stateSearch.isNotBlank()) {
        filteredStates
    } else {
        filteredStates.take(6)
    }

    val filteredPresets = remember(selectedNatCategory, natSearch) {
        val q = natSearch.trim().lowercase()
        IndianExamsCatalog.EXAM_PRESETS.filter { p ->
            val catOk = selectedNatCategory == "All" || p.category == selectedNatCategory
            val textOk = q.isEmpty() || p.name.lowercase().contains(q) || p.category.lowercase().contains(q) || p.subjects.any { it.lowercase().contains(q) }
            catOk && textOk
        }
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(SurfaceBg),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // 1. Dark Navy Command Header Card (matches HomeCatalog.tsx exactly)
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = BrandNavy),
                shape = RoundedCornerShape(24.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier.padding(18.dp),
                    verticalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(
                            text = "नमस्ते, $firstName · 28 States + Central · English + हिन्दी",
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Medium,
                            color = BrandSky
                        )
                        Text(
                            text = "Which exam test would you like to take today?",
                            fontSize = 22.sp,
                            lineHeight = 27.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color.White
                        )
                    }

                    // Crisp Unboxed Stats Strip
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(18.dp)
                    ) {
                        HeaderStat(totalTestsLabel, "Tests", Color.White)
                        Box(Modifier.width(1.dp).height(26.dp).background(Color.White.copy(alpha = 0.16f)))
                        HeaderStat("${liveRooms.size}", "Live Now", Color(0xFF6EE7B7))
                        Box(Modifier.width(1.dp).height(26.dp).background(Color.White.copy(alpha = 0.16f)))
                        HeaderStat("$attemptCount", "Completed", Color.White)
                    }

                    // Prominent White Search Bar
                    Surface(
                        color = Color.White,
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(start = 10.dp, end = 6.dp, top = 4.dp, bottom = 4.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Search,
                                contentDescription = null,
                                tint = TextSubtle,
                                modifier = Modifier.size(19.dp)
                            )
                            OutlinedTextField(
                                value = heroQuery,
                                onValueChange = { heroQuery = it },
                                placeholder = {
                                    Text(
                                        "Search UP Police, BPSC, SSC CGL...",
                                        fontSize = 13.sp,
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
                                    if (heroQuery.isNotBlank()) {
                                        IconButton(onClick = { heroQuery = "" }) {
                                            Icon(Icons.Rounded.Close, contentDescription = "Clear", tint = TextMuted, modifier = Modifier.size(18.dp))
                                        }
                                    }
                                },
                                modifier = Modifier.weight(1f)
                            )
                            Button(
                                onClick = {
                                    val q = heroQuery.trim()
                                    if (q.isEmpty()) {
                                        activeStudioTab = StudioTab.STATE_JOBS
                                    } else if (instantStateMatches.isNotEmpty()) {
                                        activeStudioTab = StudioTab.STATE_JOBS
                                        stateSearch = q
                                    } else if (instantPresetMatches.isNotEmpty()) {
                                        activeStudioTab = StudioTab.NATIONAL
                                        natSearch = q
                                    } else {
                                        activeStudioTab = StudioTab.CUSTOM
                                        customExamName = q
                                    }
                                },
                                shape = RoundedCornerShape(12.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = BrandBlue),
                                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp)
                            ) {
                                Text("Find", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                                Spacer(Modifier.width(3.dp))
                                Icon(Icons.AutoMirrored.Rounded.ArrowForward, contentDescription = null, modifier = Modifier.size(14.dp))
                            }
                        }
                    }

                    // Instant Match Suggestions inside header when typing
                    if (heroQuery.isNotBlank()) {
                        Surface(
                            color = Color.White,
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(modifier = Modifier.padding(vertical = 4.dp)) {
                                instantStateMatches.forEach { (group, exam) ->
                                    Row(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .clickable {
                                                heroQuery = ""
                                                onLaunchStateExam(group, exam)
                                            }
                                            .padding(horizontal = 12.dp, vertical = 10.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.SpaceBetween
                                    ) {
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(
                                                "${group.stateName} · ${exam.shortLabel}",
                                                fontSize = 13.sp,
                                                fontWeight = FontWeight.SemiBold,
                                                color = TextPrimary,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                            Text(
                                                "${group.stateNameHi} · +${exam.marksPerQuestion} / -${exam.negativeMarking}",
                                                fontSize = 11.sp,
                                                color = TextMuted
                                            )
                                        }
                                        Surface(color = BrandBlue, shape = RoundedCornerShape(8.dp)) {
                                            Row(
                                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                                                verticalAlignment = Alignment.CenterVertically,
                                                horizontalArrangement = Arrangement.spacedBy(3.dp)
                                            ) {
                                                Icon(
                                                    if (canStartFree) Icons.Rounded.PlayArrow else Icons.Rounded.Lock,
                                                    contentDescription = null,
                                                    tint = Color.White,
                                                    modifier = Modifier.size(13.dp)
                                                )
                                                Text("${questionCount}Q", color = Color.White, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                            }
                                        }
                                    }
                                    HorizontalDivider(color = Color(0xFFF1F5F9))
                                }
                                instantPresetMatches.forEach { preset ->
                                    Row(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .clickable {
                                                heroQuery = ""
                                                onLaunchPreset(preset, true)
                                            }
                                            .padding(horizontal = 12.dp, vertical = 10.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.SpaceBetween
                                    ) {
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(preset.name, fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = TextPrimary)
                                            Text("${preset.category} · +${preset.marksPerQuestion} / -${preset.negativeMarking}", fontSize = 11.sp, color = TextMuted)
                                        }
                                        Surface(color = BrandBlue, shape = RoundedCornerShape(8.dp)) {
                                            Text("${questionCount}Q", color = Color.White, fontSize = 11.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp))
                                        }
                                    }
                                }
                                if (instantStateMatches.isEmpty() && instantPresetMatches.isEmpty()) {
                                    Row(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .clickable {
                                                customExamName = heroQuery.trim()
                                                heroQuery = ""
                                                activeStudioTab = StudioTab.CUSTOM
                                            }
                                            .padding(12.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.SpaceBetween
                                    ) {
                                        Text("Create custom test for \"${heroQuery.trim()}\"", fontSize = 12.sp, color = TextSecondary, modifier = Modifier.weight(1f))
                                        Text("Create →", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = BrandBlue)
                                    }
                                }
                            }
                        }
                    }

                    // Popular Quick Chips
                    LazyRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        item {
                            Text("Popular:", fontSize = 11.sp, color = TextSubtle, fontWeight = FontWeight.Medium)
                        }
                        items(POPULAR_PICKS) { (label, tab) ->
                            Surface(
                                color = Color.White.copy(alpha = 0.11f),
                                shape = RoundedCornerShape(10.dp),
                                border = BorderStroke(1.dp, Color.White.copy(alpha = 0.16f)),
                                modifier = Modifier.clickable {
                                    activeStudioTab = tab
                                    if (tab == StudioTab.STATE_JOBS) {
                                        selectedRegion = "All States"
                                        stateSearch = label
                                    } else {
                                        selectedNatCategory = "All"
                                        natSearch = label
                                    }
                                }
                            ) {
                                Text(
                                    text = label,
                                    color = Color(0xFFF1F5F9),
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Medium,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                                )
                            }
                        }
                    }
                }
            }
        }

        // 2. 2×2 Quick Launcher Grid (matches HomeCatalog.tsx exactly)
        item {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    QuickLauncherTile(
                        title = "State Jobs",
                        subtitle = "All 28 States + UTs",
                        icon = Icons.Rounded.Place,
                        iconBg = BrandBlue,
                        selected = activeStudioTab == StudioTab.STATE_JOBS,
                        onClick = { activeStudioTab = StudioTab.STATE_JOBS },
                        modifier = Modifier.weight(1f)
                    )
                    QuickLauncherTile(
                        title = "Central Exams",
                        subtitle = "SSC, UPSC, NEET",
                        icon = Icons.Rounded.School,
                        iconBg = BrandNavy,
                        selected = activeStudioTab == StudioTab.NATIONAL,
                        onClick = { activeStudioTab = StudioTab.NATIONAL },
                        modifier = Modifier.weight(1f)
                    )
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    QuickLauncherTile(
                        title = "Live Tests",
                        subtitle = "${liveRooms.size} live · $onlineCount online",
                        icon = Icons.Rounded.Radio,
                        iconBg = BrandEmerald,
                        selected = false,
                        onClick = onOpenLiveTab,
                        modifier = Modifier.weight(1f)
                    )
                    QuickLauncherTile(
                        title = "Scan Paper",
                        subtitle = "Photo / PDF to CBT",
                        icon = Icons.Rounded.DocumentScanner,
                        iconBg = BrandAmber,
                        selected = false,
                        onClick = onOpenScannerTab,
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }

        // 3. Segmented Studio Switcher + Shared Question Count Selector (10Q–100Q)
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = SurfaceCard),
                shape = RoundedCornerShape(18.dp),
                border = BorderStroke(1.dp, BorderSoft),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier.padding(10.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    LazyRow(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(SurfaceBg)
                            .padding(4.dp),
                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        items(StudioTab.entries) { tab ->
                            val selected = activeStudioTab == tab
                            val tabIcon = when (tab) {
                                StudioTab.STATE_JOBS -> Icons.Rounded.Place
                                StudioTab.NATIONAL -> Icons.Rounded.School
                                StudioTab.CUSTOM -> Icons.Rounded.Layers
                                StudioTab.TIMELINE -> Icons.Rounded.CalendarMonth
                            }
                            Surface(
                                color = if (selected) Color.White else Color.Transparent,
                                shape = RoundedCornerShape(9.dp),
                                shadowElevation = if (selected) 1.dp else 0.dp,
                                modifier = Modifier.clickable { activeStudioTab = tab }
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 9.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(5.dp)
                                ) {
                                    Icon(tabIcon, contentDescription = null, tint = BrandBlue, modifier = Modifier.size(15.dp))
                                    Text(
                                        text = tab.label,
                                        fontSize = 12.sp,
                                        fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                                        color = if (selected) TextPrimary else TextMuted,
                                        maxLines = 1
                                    )
                                }
                            }
                        }
                    }

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 4.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text("Questions:", fontSize = 12.sp, fontWeight = FontWeight.Medium, color = TextMuted)
                        Row(
                            modifier = Modifier
                                .clip(RoundedCornerShape(10.dp))
                                .background(SurfaceBg)
                                .padding(3.dp),
                            horizontalArrangement = Arrangement.spacedBy(3.dp)
                        ) {
                            IndianExamsCatalog.QUESTION_COUNT_OPTIONS.forEach { (count, _) ->
                                val active = questionCount == count
                                Surface(
                                    color = if (active) BrandNavy else Color.Transparent,
                                    shape = RoundedCornerShape(7.dp),
                                    modifier = Modifier.clickable { onQuestionCountChange(count) }
                                ) {
                                    Text(
                                        text = "${count}Q",
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = if (active) Color.White else TextMuted,
                                        modifier = Modifier.padding(horizontal = 9.dp, vertical = 6.dp)
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        // 4. Active Studio Tab Content
        when (activeStudioTab) {
            StudioTab.STATE_JOBS -> {
                item {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(
                            text = "All-India State Govt. Job Exams",
                            fontSize = 18.sp,
                            fontWeight = FontWeight.Bold,
                            color = TextPrimary
                        )
                        Text(
                            text = if (hasActivePass) "All 28 States + UTs · Pass Active"
                            else if (freeTestsRemaining > 0) "All 28 States + UTs · $freeTestsRemaining Free Test${if (freeTestsRemaining > 1) "s" else ""} Left"
                            else "All 28 States + UTs · Pass from ₹1 Autopay",
                            fontSize = 12.sp,
                            color = if (canStartFree) BrandEmerald else TextMuted,
                            fontWeight = FontWeight.Medium
                        )
                        OutlinedTextField(
                            value = stateSearch,
                            onValueChange = { stateSearch = it },
                            placeholder = { Text("Filter state or exam (Rajasthan, UP, BPSC...)", fontSize = 13.sp) },
                            leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null, modifier = Modifier.size(18.dp)) },
                            singleLine = true,
                            shape = RoundedCornerShape(12.dp),
                            colors = OutlinedTextFieldDefaults.colors(
                                focusedContainerColor = Color.White,
                                unfocusedContainerColor = Color.White,
                                focusedBorderColor = BrandBlue,
                                unfocusedBorderColor = BorderSoft
                            ),
                            modifier = Modifier.fillMaxWidth()
                        )
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            items(IndianExamsCatalog.STATE_REGIONS) { region ->
                                FilterChip(
                                    selected = selectedRegion == region,
                                    onClick = { selectedRegion = region },
                                    label = { Text(region, fontSize = 12.sp) },
                                    colors = FilterChipDefaults.filterChipColors(
                                        selectedContainerColor = BrandNavy,
                                        selectedLabelColor = Color.White
                                    )
                                )
                            }
                        }
                    }
                }

                items(visibleStates, key = { it.stateCode }) { group ->
                    val colorIndex = kotlin.math.abs(group.stateCode.hashCode()) % StateMonogramColors.size
                    StateMonogramCard(
                        group = group,
                        monogramColor = StateMonogramColors[colorIndex],
                        questionCount = questionCount,
                        onLaunchExam = { exam -> onLaunchStateExam(group, exam) }
                    )
                }

                if (filteredStates.size > 6 && selectedRegion == "All States" && stateSearch.isBlank()) {
                    item {
                        OutlinedButton(
                            onClick = { showAllStates = !showAllStates },
                            shape = RoundedCornerShape(12.dp),
                            border = BorderStroke(1.dp, BorderStrong),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                text = if (showAllStates) "Show Top 6 States" else "Show All ${filteredStates.size} States & UTs",
                                fontWeight = FontWeight.SemiBold,
                                color = TextPrimary
                            )
                        }
                    }
                }
            }

            StudioTab.NATIONAL -> {
                item {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(
                            text = "Central & National Exams",
                            fontSize = 18.sp,
                            fontWeight = FontWeight.Bold,
                            color = TextPrimary
                        )
                        OutlinedTextField(
                            value = natSearch,
                            onValueChange = { natSearch = it },
                            placeholder = { Text("Search SSC, UPSC, NEET, JEE, Railway...", fontSize = 13.sp) },
                            leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null, modifier = Modifier.size(18.dp)) },
                            singleLine = true,
                            shape = RoundedCornerShape(12.dp),
                            colors = OutlinedTextFieldDefaults.colors(
                                focusedContainerColor = Color.White,
                                unfocusedContainerColor = Color.White,
                                focusedBorderColor = BrandBlue,
                                unfocusedBorderColor = BorderSoft
                            ),
                            modifier = Modifier.fillMaxWidth()
                        )
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            items(IndianExamsCatalog.NATIONAL_CATEGORIES) { cat ->
                                FilterChip(
                                    selected = selectedNatCategory == cat,
                                    onClick = { selectedNatCategory = cat },
                                    label = { Text(cat, fontSize = 12.sp) },
                                    colors = FilterChipDefaults.filterChipColors(
                                        selectedContainerColor = BrandBlue,
                                        selectedLabelColor = Color.White
                                    )
                                )
                            }
                        }
                    }
                }

                items(filteredPresets, key = { it.id }) { preset ->
                    PresetCard(
                        preset = preset,
                        questionCount = questionCount,
                        onStartCbt = { onLaunchPreset(preset, true) },
                        onAnswerKey = { onLaunchPreset(preset, false) }
                    )
                }
            }

            StudioTab.CUSTOM -> {
                item {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color.White),
                        shape = RoundedCornerShape(18.dp),
                        border = BorderStroke(1.dp, BorderSoft),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(
                            modifier = Modifier.padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            Text("Custom Mock Test Builder", fontSize = 17.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                            Text("Create a timed CBT test for any exam, book chapter, or subject.", fontSize = 12.sp, color = TextMuted)

                            OutlinedTextField(
                                value = customExamName,
                                onValueChange = { customExamName = it },
                                label = { Text("Exam Name") },
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth()
                            )
                            OutlinedTextField(
                                value = customSubject,
                                onValueChange = { customSubject = it },
                                label = { Text("Subject / Topic") },
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth()
                            )
                            Text("Language Medium", fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = TextSecondary)
                            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                items(ExamLanguage.entries) { lang ->
                                    FilterChip(
                                        selected = language == lang,
                                        onClick = { onLanguageChange(lang) },
                                        label = { Text(lang.label, fontSize = 12.sp) }
                                    )
                                }
                            }
                            Text("Difficulty", fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = TextSecondary)
                            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                items(listOf("easy", "moderate", "exam-level", "hard")) { diff ->
                                    FilterChip(
                                        selected = customDifficulty == diff,
                                        onClick = { customDifficulty = diff },
                                        label = { Text(diff.replaceFirstChar { it.uppercase() }, fontSize = 12.sp) }
                                    )
                                }
                            }
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Button(
                                    onClick = {
                                        if (customExamName.isNotBlank()) {
                                            onLaunchCustom(customExamName.trim(), customSubject.trim(), customDifficulty, true)
                                        }
                                    },
                                    colors = ButtonDefaults.buttonColors(containerColor = BrandBlue),
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Icon(Icons.Rounded.PlayArrow, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.width(4.dp))
                                    Text("Start ${questionCount}Q CBT", fontSize = 13.sp)
                                }
                                OutlinedButton(
                                    onClick = {
                                        if (customExamName.isNotBlank()) {
                                            onLaunchCustom(customExamName.trim(), customSubject.trim(), customDifficulty, false)
                                        }
                                    },
                                    shape = RoundedCornerShape(12.dp)
                                ) {
                                    Text("Key", fontSize = 13.sp)
                                }
                            }
                        }
                    }
                }
            }

            StudioTab.TIMELINE -> {
                item {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Today's Schedule & Live Rooms", fontSize = 17.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                        TextButton(onClick = onOpenScheduleTab) {
                            Text("Manage", color = BrandBlue, fontSize = 12.sp)
                        }
                    }
                }
                items(schedule) { slot ->
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color.White),
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.dp, BorderSoft),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier.padding(14.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("${slot.startTime} – ${slot.endTime}", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = BrandBlue)
                                Text(slot.subject, fontSize = 14.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                                Text(slot.examName, fontSize = 12.sp, color = TextMuted)
                            }
                            Button(
                                onClick = { onStartSlot(slot) },
                                shape = RoundedCornerShape(10.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = BrandBlue),
                                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp)
                            ) {
                                Text("Start", fontSize = 12.sp)
                            }
                        }
                    }
                }
                items(liveRooms.take(2)) { room ->
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color.White),
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.dp, BrandEmeraldBorder),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier.padding(14.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("LIVE · ${room.activeLearners} online", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = BrandEmerald)
                                Text(room.examName, fontSize = 14.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                                Text("${room.questionCount} Qs · ${room.durationMinutes} min", fontSize = 12.sp, color = TextMuted)
                            }
                            Button(
                                onClick = { onJoinLiveRoom(room) },
                                shape = RoundedCornerShape(10.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = BrandEmerald),
                                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp)
                            ) {
                                Text("Join", fontSize = 12.sp)
                            }
                        }
                    }
                }
            }
        }

        // 5. Ready-to-Take Built-In Practice Papers
        item {
            Spacer(Modifier.height(4.dp))
            Text(
                text = "Ready-to-Take Sample Mock Tests",
                fontSize = 17.sp,
                fontWeight = FontWeight.Bold,
                color = TextPrimary
            )
        }
        items(builtInPapers, key = { it.id }) { paper ->
            Card(
                colors = CardDefaults.cardColors(containerColor = Color.White),
                shape = RoundedCornerShape(16.dp),
                border = BorderStroke(1.dp, BorderSoft),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier.padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(paper.examCategory, fontSize = 11.sp, fontWeight = FontWeight.Bold, color = BrandBlue)
                    Text(paper.title, fontSize = 15.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                    Text(paper.summaryNote, fontSize = 12.sp, color = TextMuted, lineHeight = 17.sp)
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Button(
                            onClick = { onLaunchPaper(paper) },
                            colors = ButtonDefaults.buttonColors(containerColor = BrandNavy),
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(Icons.Rounded.PlayArrow, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Start CBT", fontSize = 12.sp)
                        }
                        OutlinedButton(
                            onClick = { onViewAnswerKey(paper) },
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Text("Answer Key", fontSize = 12.sp, color = TextPrimary)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun HeaderStat(value: String, label: String, color: Color) {
    Column {
        Text(value, fontSize = 18.sp, fontWeight = FontWeight.Bold, color = color)
        Text(label, fontSize = 11.sp, color = TextSubtle)
    }
}

@Composable
private fun QuickLauncherTile(
    title: String,
    subtitle: String,
    icon: ImageVector,
    iconBg: Color,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Card(
        colors = CardDefaults.cardColors(containerColor = Color.White),
        shape = RoundedCornerShape(16.dp),
        border = BorderStroke(if (selected) 1.5.dp else 1.dp, if (selected) BrandBlue else BorderSoft),
        modifier = modifier.clickable { onClick() }
    ) {
        Row(
            modifier = Modifier.padding(12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(40.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(iconBg),
                contentAlignment = Alignment.Center
            ) {
                Icon(icon, contentDescription = null, tint = Color.White, modifier = Modifier.size(20.dp))
            }
            Column(modifier = Modifier.weight(1f)) {
                Text(title, fontSize = 13.sp, fontWeight = FontWeight.Bold, color = TextPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text(subtitle, fontSize = 11.sp, color = TextMuted, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
        }
    }
}

@Composable
private fun StateMonogramCard(
    group: StateJobGroup,
    monogramColor: Color,
    questionCount: Int,
    onLaunchExam: (StateExamOption) -> Unit
) {
    Card(
        colors = CardDefaults.cardColors(containerColor = Color.White),
        shape = RoundedCornerShape(16.dp),
        border = BorderStroke(1.dp, BorderSoft),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Box(
                    modifier = Modifier
                        .size(42.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(monogramColor),
                    contentAlignment = Alignment.Center
                ) {
                    Text(group.stateCode, color = Color.White, fontWeight = FontWeight.ExtraBold, fontSize = 14.sp)
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(group.stateName, fontSize = 15.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                    Text("${group.stateNameHi} · ${group.region}", fontSize = 12.sp, color = TextMuted)
                }
                Text("${group.exams.size} exams", fontSize = 11.sp, fontWeight = FontWeight.Medium, color = BrandBlue)
            }

            HorizontalDivider(color = Color(0xFFF1F5F9))

            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                group.exams.forEach { exam ->
                    Surface(
                        color = SurfaceBg,
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { onLaunchExam(exam) }
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(exam.shortLabel, fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = TextPrimary)
                                Text(
                                    text = "+${exam.marksPerQuestion} / -${exam.negativeMarking} · ${exam.subjects}",
                                    fontSize = 11.sp,
                                    color = TextMuted,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(2.dp)
                            ) {
                                Text("${questionCount}Q", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = BrandBlue)
                                Icon(Icons.Rounded.ChevronRight, contentDescription = null, tint = BrandBlue, modifier = Modifier.size(16.dp))
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun PresetCard(
    preset: ExamPreset,
    questionCount: Int,
    onStartCbt: () -> Unit,
    onAnswerKey: () -> Unit
) {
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
                Text(preset.category.uppercase(), fontSize = 11.sp, fontWeight = FontWeight.Bold, color = BrandBlue)
                Text("+${preset.marksPerQuestion} / -${preset.negativeMarking}", fontSize = 11.sp, fontWeight = FontWeight.Medium, color = TextMuted)
            }
            Text(preset.name, fontSize = 15.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
            if (preset.description.isNotBlank()) {
                Text(preset.description, fontSize = 12.sp, color = TextMuted, lineHeight = 17.sp)
            }
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Button(
                    onClick = onStartCbt,
                    colors = ButtonDefaults.buttonColors(containerColor = BrandBlue),
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.weight(1f)
                ) {
                    Icon(Icons.Rounded.PlayArrow, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("Start ${questionCount}Q CBT", fontSize = 12.sp)
                }
                OutlinedButton(
                    onClick = onAnswerKey,
                    shape = RoundedCornerShape(10.dp)
                ) {
                    Text("Answer Key", fontSize = 12.sp, color = TextPrimary)
                }
            }
        }
    }
}
