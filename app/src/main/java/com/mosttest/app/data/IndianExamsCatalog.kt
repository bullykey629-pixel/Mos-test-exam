package com.mosttest.app.data

object IndianExamsCatalog {

    val STATE_REGIONS = listOf(
        "All States",
        "North",
        "Central & West",
        "East",
        "South",
        "Northeast & UTs"
    )

    val NATIONAL_CATEGORIES = listOf(
        "All",
        "SSC",
        "UPSC",
        "Medical",
        "Engineering",
        "Railway",
        "Banking",
        "State & Police",
        "Boards & Entrance"
    )

    val QUESTION_COUNT_OPTIONS = listOf(
        10 to "10m",
        15 to "15m",
        25 to "25m",
        50 to "45m",
        100 to "90m"
    )

    val SAMPLE_SCAN_TEXT = """
        1. Which Article of the Indian Constitution abolishes untouchability?
        A) Article 15  B) Article 17  C) Article 19  D) Article 21

        2. What is the SI unit of Electric Current?
        A) Volt  B) Ohm  C) Ampere  D) Watt

        3. Find the missing number in the series: 3, 7, 15, 31, ?
        A) 62  B) 63  C) 59  D) 64
    """.trimIndent()

    val EXAM_PRESETS: List<ExamPreset> = listOf(
        ExamPreset(
            id = "ssc-cgl",
            name = "SSC CGL Tier-1",
            category = "SSC",
            subjects = listOf("Full Syllabus", "General Intelligence & Reasoning", "Quantitative Aptitude", "General Awareness", "English Comprehension"),
            defaultQuestionCount = 15,
            durationMinutes = 15,
            marksPerQuestion = 2.0,
            negativeMarking = 0.5,
            description = "Combined Graduate Level mock test with exact +2 / -0.5 marking scheme."
        ),
        ExamPreset(
            id = "ssc-gd",
            name = "SSC GD Constable",
            category = "SSC",
            subjects = listOf("Full Syllabus", "Reasoning", "General Knowledge", "Elementary Mathematics", "Hindi / English"),
            defaultQuestionCount = 15,
            durationMinutes = 15,
            marksPerQuestion = 2.0,
            negativeMarking = 0.25,
            description = "Staff Selection Commission GD Constable pattern with quick aptitude and GK sets."
        ),
        ExamPreset(
            id = "upsc-prelims",
            name = "UPSC CSE Prelims GS-1",
            category = "UPSC",
            subjects = listOf("Full Syllabus", "Indian Polity & Constitution", "Modern History", "Geography & Environment", "Indian Economy", "Science & Tech"),
            defaultQuestionCount = 10,
            durationMinutes = 15,
            marksPerQuestion = 2.0,
            negativeMarking = 0.66,
            description = "Statement-based conceptual Prelims questions with one-third negative marking."
        ),
        ExamPreset(
            id = "neet-ug",
            name = "NEET UG Medical",
            category = "Medical",
            subjects = listOf("Full Syllabus", "Biology (Botany & Zoology)", "Physics", "Chemistry"),
            defaultQuestionCount = 15,
            durationMinutes = 20,
            marksPerQuestion = 4.0,
            negativeMarking = 1.0,
            description = "NCERT-aligned Biology, Physics, and Chemistry questions with +4 / -1 scoring."
        ),
        ExamPreset(
            id = "jee-main",
            name = "JEE Main (B.E./B.Tech)",
            category = "Engineering",
            subjects = listOf("Full Syllabus", "Physics", "Chemistry", "Mathematics"),
            defaultQuestionCount = 12,
            durationMinutes = 24,
            marksPerQuestion = 4.0,
            negativeMarking = 1.0,
            description = "NTA JEE Main standard numerical and conceptual problem set with +4 / -1 marking."
        ),
        ExamPreset(
            id = "rrb-ntpc",
            name = "Railway RRB NTPC CBT-1",
            category = "Railway",
            subjects = listOf("Full Syllabus", "General Awareness", "Mathematics", "General Intelligence & Reasoning"),
            defaultQuestionCount = 15,
            durationMinutes = 15,
            marksPerQuestion = 1.0,
            negativeMarking = 0.33,
            description = "Railway Recruitment Board CBT simulation with 1/3rd negative deduction."
        ),
        ExamPreset(
            id = "ibps-po",
            name = "IBPS PO / SBI Clerk Prelims",
            category = "Banking",
            subjects = listOf("Full Syllabus", "Reasoning Ability", "Quantitative Aptitude", "English Language", "Banking Awareness"),
            defaultQuestionCount = 15,
            durationMinutes = 15,
            marksPerQuestion = 1.0,
            negativeMarking = 0.25,
            description = "High-speed Banking prelims practice covering puzzles, DI, and verbal reasoning."
        ),
        ExamPreset(
            id = "up-police-state-psc",
            name = "State PSC & Police Bharti",
            category = "State & Police",
            subjects = listOf("Full Syllabus", "General Studies", "Hindi Grammar", "Mental Aptitude & Reasoning", "Numerical Ability"),
            defaultQuestionCount = 15,
            durationMinutes = 15,
            marksPerQuestion = 2.0,
            negativeMarking = 0.5,
            description = "Tailored for UPPSC, BPSC, MPPSC, UP Police Constable, and SI recruitments."
        ),
        ExamPreset(
            id = "board-cuet",
            name = "Class 12 Board & CUET UG",
            category = "Boards & Entrance",
            subjects = listOf("General Test", "Physics", "Mathematics", "Accountancy", "Economics", "English"),
            defaultQuestionCount = 15,
            durationMinutes = 20,
            marksPerQuestion = 5.0,
            negativeMarking = 1.0,
            description = "NCERT Class 12 & CUET UG entrance pattern with +5 / -1 evaluation."
        )
    )

    val ALL_STATE_JOB_EXAMS: List<StateJobGroup> = listOf(
        StateJobGroup("UP", "Uttar Pradesh", "उत्तर प्रदेश", "North", listOf(
            StateExamOption("up-pcs", "UPPSC PCS / RO-ARO", "UPPSC PCS / RO-ARO", "UP Special GK, Polity, History & Geography", 2.0, 0.66),
            StateExamOption("up-police", "UP Police Constable & SI", "UP Police Constable & SI", "GK, Hindi Grammar, Reasoning & Maths", 2.0, 0.5),
            StateExamOption("upsssc-pet", "UPSSSC PET / Lekhpal / VDO", "UPSSSC PET / Lekhpal", "UP GK, Hindi, Maths, Reasoning & Rural Dev.", 1.0, 0.25),
            StateExamOption("up-tet", "UPTET / Super TET", "UPTET / Super TET", "CDP, Hindi, English, Maths & EVS", 1.0, 0.0)
        )),
        StateJobGroup("BR", "Bihar", "बिहार", "East", listOf(
            StateExamOption("bpsc-cce", "BPSC Combined Competitive (CCE)", "BPSC CCE Prelims", "Bihar Special GK, History, Polity & Science", 1.0, 0.33),
            StateExamOption("bihar-police", "Bihar Police Constable & Daroga (SI)", "Bihar Police & Daroga SI", "GS, Bihar GK, Science, Hindi & Reasoning", 2.0, 0.2),
            StateExamOption("bssc-cgl", "BSSC Inter Level & CGL", "BSSC Inter / CGL", "GA, Science, Mathematics & Mental Ability", 4.0, 1.0),
            StateExamOption("bpsc-tre", "Bihar Teacher (BPSC TRE)", "BPSC TRE Teacher", "GS, National Movement, Maths & Language", 1.0, 0.0)
        )),
        StateJobGroup("RJ", "Rajasthan", "राजस्थान", "North", listOf(
            StateExamOption("rj-highcourt", "Rajasthan High Court LDC / Clerk / JJA", "Rajasthan High Court", "General Hindi, English & Rajasthan GK", 2.0, 0.0),
            StateExamOption("rpsc-ras", "RPSC RAS Prelims", "RPSC RAS Prelims", "Rajasthan History, Art & Culture, Polity", 1.33, 0.44),
            StateExamOption("rj-police", "Rajasthan Police Constable & SI", "Rajasthan Police & SI", "Rajasthan GK, Reasoning, Computer & Hindi", 2.0, 0.5),
            StateExamOption("rssb-patwari", "RSSB Patwari / CET / VDO", "RSSB Patwari / CET", "Geography, Hindi, Maths, Reasoning & Computer", 2.0, 0.66),
            StateExamOption("rj-reet", "Rajasthan REET / Grade 3 Teacher", "REET Teacher", "Child Pedagogy, Rajasthan GK & Hindi", 2.0, 0.66)
        )),
        StateJobGroup("MP", "Madhya Pradesh", "मध्य प्रदेश", "Central & West", listOf(
            StateExamOption("mppsc-sse", "MPPSC State Services Prelims", "MPPSC Prelims", "MP History, Polity, Geography & ICT", 2.0, 0.0),
            StateExamOption("mp-police", "MP Police Constable & SI", "MP Police & SI", "MP GK, Reasoning, Science & Arithmetic", 1.0, 0.0),
            StateExamOption("mp-vyapam", "MPESB (Vyapam) Patwari & Group 2/4", "MP Patwari / Vyapam", "MP GK, Hindi, Computer & Maths", 1.0, 0.0)
        )),
        StateJobGroup("HR", "Haryana", "हरियाणा", "North", listOf(
            StateExamOption("hssc-cet", "HSSC CET Group C & D", "HSSC CET / Group D", "Haryana GK, Maths, Reasoning & Hindi/English", 0.95, 0.0),
            StateExamOption("hr-police", "Haryana Police Constable & SI", "Haryana Police", "Haryana GK, General Studies & Computer", 0.94, 0.0),
            StateExamOption("hpsc-hcs", "HPSC HCS Prelims", "HPSC HCS Prelims", "GS, Polity, History & Current Affairs", 1.0, 0.25)
        )),
        StateJobGroup("DL", "Delhi NCT", "दिल्ली", "North", listOf(
            StateExamOption("dsssb-prt", "DSSSB PRT / TGT / Clerk", "DSSSB Teacher & Clerk", "GA, Reasoning, Maths, Hindi & English", 1.0, 0.25),
            StateExamOption("dp-constable", "Delhi Police Constable & HC", "Delhi Police", "GK, Reasoning, Numerical & Computer", 1.0, 0.25)
        )),
        StateJobGroup("UK", "Uttarakhand", "उत्तराखंड", "North", listOf(
            StateExamOption("ukpsc-pcs", "UKPSC Upper/Lower PCS", "UKPSC PCS", "Uttarakhand GK, Polity, History & Science", 1.0, 0.25),
            StateExamOption("uksssc", "UKSSSC Patwari / Police / VDO", "UKSSSC Patwari & Police", "Hindi, Uttarakhand GK & Reasoning", 1.0, 0.25)
        )),
        StateJobGroup("PB", "Punjab", "पंजाब", "North", listOf(
            StateExamOption("psssb", "PSSSB Clerk / Patwari / Excise", "PSSSB Clerk & Patwari", "Punjab GK, English, Punjabi & Maths", 1.0, 0.25),
            StateExamOption("pb-police", "Punjab Police Constable & SI", "Punjab Police", "GA, Quantitative Aptitude & Reasoning", 1.0, 0.0)
        )),
        StateJobGroup("HP", "Himachal Pradesh", "हिमाचल प्रदेश", "North", listOf(
            StateExamOption("hppsc-has", "HPPSC HAS / Allied / Naib Tehsildar", "HPPSC HAS & Allied", "HP GK, History, Polity & Economy", 2.0, 0.66),
            StateExamOption("hp-police", "HP Police Constable & Patwari", "HP Police & Patwari", "HP GK, Hindi, English, Maths & Reasoning", 1.0, 0.0)
        )),
        StateJobGroup("JH", "Jharkhand", "झारखंड", "East", listOf(
            StateExamOption("jpsc", "JPSC Civil Services Prelims", "JPSC Prelims", "Jharkhand GK, History, Polity & Geography", 2.0, 0.0),
            StateExamOption("jssc-cgl", "JSSC CGL / Police Constable", "JSSC CGL & Police", "GS, Science, Maths, Reasoning & Jharkhand GK", 3.0, 1.0)
        )),
        StateJobGroup("CG", "Chhattisgarh", "छत्तीसगढ़", "Central & West", listOf(
            StateExamOption("cgpsc", "CGPSC State Services Prelims", "CGPSC Prelims", "CG GK, Polity, Geography & History", 2.0, 0.66),
            StateExamOption("cg-vyapam", "CG Vyapam Patwari / Police", "CG Vyapam & Police", "CG GK, Hindi, Computer & Maths", 1.0, 0.25)
        )),
        StateJobGroup("MH", "Maharashtra", "महाराष्ट्र", "Central & West", listOf(
            StateExamOption("mpsc", "MPSC Rajyaseva / Combine", "MPSC Rajyaseva", "Maharashtra GK, Polity, History & Economy", 2.0, 0.5),
            StateExamOption("mh-police", "Maharashtra Police Bharti / Talathi", "MH Police & Talathi", "Marathi/GK, Maths & Reasoning", 2.0, 0.0)
        )),
        StateJobGroup("GJ", "Gujarat", "गुजरात", "Central & West", listOf(
            StateExamOption("gpsc", "GPSC Class 1-2 Prelims", "GPSC Class 1-2", "Gujarat History, Polity, Science & Economy", 1.0, 0.33),
            StateExamOption("gj-police", "Gujarat Police Constable / Talati", "GJ Police & Talati", "Gujarat GK, Reasoning & Law", 1.0, 0.25)
        )),
        StateJobGroup("GA", "Goa", "गोवा", "Central & West", listOf(
            StateExamOption("goa-psc", "Goa PSC & Police Bharti", "GPSC & Police", "Goa GK, Reasoning & English", 1.0, 0.0)
        )),
        StateJobGroup("WB", "West Bengal", "पश्चिम बंगाल", "East", listOf(
            StateExamOption("wbcs", "WBCS Prelims & Mains", "WBCS Prelims", "History, Geography, Polity & WB GK", 1.0, 0.33),
            StateExamOption("wb-police", "WB Police Constable & SI", "WB Police & SI", "GK, Maths, Reasoning & English", 1.0, 0.25)
        )),
        StateJobGroup("OD", "Odisha", "ओडिशा", "East", listOf(
            StateExamOption("opsc", "OPSC OAS / OSSC CGL", "OPSC OAS & OSSC", "Odisha GK, Polity, Economy & Reasoning", 1.0, 0.25),
            StateExamOption("od-police", "Odisha Police Constable & SI", "Odisha Police", "GS, Reasoning & Quantitative Aptitude", 1.0, 0.25)
        )),
        StateJobGroup("TN", "Tamil Nadu", "तमिलनाडु", "South", listOf(
            StateExamOption("tnpsc", "TNPSC Group 1 / 2 / 4", "TNPSC Group 1/2/4", "TN History, Polity, Aptitude & Current Affairs", 1.5, 0.0),
            StateExamOption("tnusrb", "TNUSRB Police Constable & SI", "TNUSRB Police", "General Knowledge & Psychology", 1.0, 0.0)
        )),
        StateJobGroup("KA", "Karnataka", "कर्नाटक", "South", listOf(
            StateExamOption("kpsc", "KPSC KAS / FDA / SDA", "KPSC KAS & FDA", "Karnataka GK, Polity, Science & Economy", 2.0, 0.5),
            StateExamOption("ksp", "Karnataka Police Constable & PSI", "KSP Police & PSI", "GK, Mental Ability & Current Affairs", 1.0, 0.25)
        )),
        StateJobGroup("AP", "Andhra Pradesh", "आंध्र प्रदेश", "South", listOf(
            StateExamOption("appsc", "APPSC Group 1 & 2", "APPSC Group 1/2", "AP History, Polity, Economy & Reasoning", 1.0, 0.33),
            StateExamOption("ap-police", "AP Police Constable & SI", "AP Police", "Arithmetic, Reasoning & General Studies", 1.0, 0.2)
        )),
        StateJobGroup("TG", "Telangana", "तेलंगाना", "South", listOf(
            StateExamOption("tgpsc", "TGPSC Group 1 / 2 / 4", "TGPSC Group 1/2/4", "Telangana Movement, Polity & Economy", 1.0, 0.0),
            StateExamOption("tslprb", "TS Police Constable & SI", "TS Police", "Arithmetic, Reasoning & General Studies", 1.0, 0.2)
        )),
        StateJobGroup("KL", "Kerala", "केरल", "South", listOf(
            StateExamOption("kerala-psc", "Kerala PSC Degree / LDC", "Kerala PSC & LDC", "Kerala Renaissance, GK, Maths & English", 1.0, 0.33)
        )),
        StateJobGroup("AS", "Assam", "असम", "Northeast & UTs", listOf(
            StateExamOption("apsc", "APSC CCE / ADRE Grade 3 & 4", "APSC & ADRE", "Assam GK, History, Polity & Reasoning", 1.0, 0.25),
            StateExamOption("as-police", "Assam Police Constable & SI", "Assam Police", "Reasoning, Assam GK & Maths", 1.0, 0.25)
        )),
        StateJobGroup("JK", "Jammu & Kashmir + Ladakh", "जम्मू-कश्मीर एवं लद्दाख", "Northeast & UTs", listOf(
            StateExamOption("jkssb", "JKPSC & JKSSB VLW / Police", "JKPSC & JKSSB", "J&K GK, History, Geography & Reasoning", 1.0, 0.25)
        )),
        StateJobGroup("NE", "Northeast States", "पूर्वोत्तर राज्य", "Northeast & UTs", listOf(
            StateExamOption("ne-psc", "AR/MN/ML/MZ/NL/SK/TR PSC & Police", "Northeast PSC & Police", "Regional GK, Polity, Maths & English", 1.0, 0.25)
        )),
        StateJobGroup("UT", "Other UTs", "अन्य केंद्र शासित प्रदेश", "Northeast & UTs", listOf(
            StateExamOption("ut-jobs", "Chandigarh / Puducherry / A&N Jobs", "UT Police & Clerk", "GK, Reasoning, Maths & English", 1.0, 0.25)
        ))
    )

    fun defaultBuiltInPapers(): List<ExamPaper> = listOf(
        LocalFallbackBank.generatePaper(
            examName = "SSC CGL Tier-1 Rapid Mock Test (Bilingual)",
            category = "SSC",
            questionCount = 10,
            language = ExamLanguage.BILINGUAL,
            marksPerQuestion = 2.0,
            negativeMarking = 0.5
        ).copy(
            id = "sample-ssc-cgl-2026",
            source = "built-in",
            summaryNote = "Ready-to-take 10-question bilingual SSC CGL Tier-1 mock covering Reasoning, Quant, GA & English."
        ),
        LocalFallbackBank.generatePaper(
            examName = "Rajasthan High Court LDC Practice Set",
            category = "Rajasthan State",
            questionCount = 10,
            language = ExamLanguage.BILINGUAL,
            marksPerQuestion = 2.0,
            negativeMarking = 0.0
        ).copy(
            id = "sample-rj-highcourt-2026",
            source = "built-in",
            summaryNote = "Instant bilingual mock test for Rajasthan High Court LDC covering Hindi, English & Rajasthan GK."
        )
    )

    fun defaultSchedule(): List<ScheduledTestSlot> = listOf(
        ScheduledTestSlot(
            id = "slot-morning",
            startTime = "08:00",
            endTime = "09:00",
            subject = "General Awareness & Polity",
            examName = "SSC CGL Tier-1 Daily",
            questionCount = 15,
            bookTitle = "Lucent's GK",
            chapterTitle = "Ch. 1: Indian Constitution"
        ),
        ScheduledTestSlot(
            id = "slot-evening",
            startTime = "18:00",
            endTime = "19:00",
            subject = "Hindi & State GK",
            examName = "State Police / High Court Daily",
            questionCount = 15,
            bookTitle = "Rajasthan / UP Special",
            chapterTitle = "Ch. 2: Sandhi & Samas"
        )
    )

    fun defaultBookPlans(): List<BookPlan> = listOf(
        BookPlan(
            id = "book-lucent",
            bookTitle = "Lucent's General Knowledge",
            subject = "GK & Polity",
            examTarget = "SSC / Railway / State PSC",
            activeChapterIndex = 0,
            chapters = listOf(
                BookChapter(1, "Indian Constitution & Articles", "Fundamental Rights, Directive Principles, Writs"),
                BookChapter(2, "Modern Indian History", "1857 Revolt, INC Sessions, Freedom Movement"),
                BookChapter(3, "Indian Geography & Rivers", "Himalayas, Peninsular Rivers, National Parks")
            )
        ),
        BookPlan(
            id = "book-hindi",
            bookTitle = "Samanya Hindi Vyakaran",
            subject = "Hindi Grammar",
            examTarget = "High Court / Police / Patwari",
            activeChapterIndex = 0,
            chapters = listOf(
                BookChapter(1, "Sandhi & Samas", "Swar/Vyanjan Sandhi, Avyayibhav, Tatpurush"),
                BookChapter(2, "Vilom & Paryayvachi", "Frequently asked exam vocabulary pairs"),
                BookChapter(3, "Shuddh Vartani & Muhavare", "Common spelling & idiom questions")
            )
        )
    )
}
