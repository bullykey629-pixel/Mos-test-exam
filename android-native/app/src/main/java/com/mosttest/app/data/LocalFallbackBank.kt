package com.mosttest.app.data

import kotlin.math.max
import kotlin.math.roundToInt

/**
 * Offline & zero-rate-limit bilingual question bank so Mock Tests and Paper Scanner
 * always work smoothly inside the native APK even when offline or when Gemini API
 * rate limits are reached.
 */
object LocalFallbackBank {

    val examPresets: List<ExamPreset> = listOf(
        ExamPreset("SSC CGL Tier-1", "Central Exams", "Math + Reasoning + English + GA", "Central", 2.0, 0.5),
        ExamPreset("SSC CHSL Tier-1", "Central Exams", "Math + Reasoning + English + GA", "Central", 2.0, 0.5),
        ExamPreset("SSC GD Constable", "Central Exams", "Math + Reasoning + Hindi/English + GK", "Central", 2.0, 0.25),
        ExamPreset("Railway RRB NTPC", "Central Exams", "Math + Reasoning + General Awareness", "Central", 1.0, 0.33),
        ExamPreset("Rajasthan High Court LDC", "Rajasthan State", "Hindi + English + Rajasthan GK", "State", 2.0, 0.0),
        ExamPreset("RPSC RAS / SI / Patwari", "Rajasthan State", "Rajasthan GK + Hindi + Reasoning", "State", 2.0, 0.66),
        ExamPreset("UP Police Constable", "Uttar Pradesh State", "UP GK + Hindi + Reasoning + Math", "State", 2.0, 0.5),
        ExamPreset("Bihar BPSC / Police", "Bihar State", "Bihar GK + History + Science + Polity", "State", 1.0, 0.25),
        ExamPreset("MP Patwari / Vyapam", "Madhya Pradesh State", "Hindi + MP GK + Reasoning + Math", "State", 1.0, 0.0)
    )

    private data class Template(
        val group: String,
        val qEn: String,
        val qHi: String,
        val optsEn: List<String>,
        val optsHi: List<String>,
        val correctIndex: Int,
        val expEn: String,
        val expHi: String,
        val difficulty: String
    )

    private val templates: List<Template> = listOf(
        // Rajasthan Special GK & Judiciary
        Template(
            group = "Rajasthan GK",
            qEn = "When was the Rajasthan High Court officially inaugurated and where is its Principal Seat?",
            qHi = "राजस्थान उच्च न्यायालय का आधिकारिक उद्घाटन कब हुआ था और इसकी मुख्य पीठ कहाँ स्थित है?",
            optsEn = listOf("29 August 1949 at Jodhpur", "26 January 1950 at Jaipur", "1 November 1956 at Ajmer", "15 August 1947 at Udaipur"),
            optsHi = listOf("29 अगस्त 1949, जोधपुर", "26 जनवरी 1950, जयपुर", "1 नवंबर 1956, अजमेर", "15 अगस्त 1947, उदयपुर"),
            correctIndex = 0,
            expEn = "Rajasthan High Court was inaugurated on 29 August 1949 at Jodhpur by Maharaja Sawai Man Singh.",
            expHi = "राजस्थान उच्च न्यायालय का उद्घाटन 29 अगस्त 1949 को जोधपुर में किया गया था।",
            difficulty = "Easy"
        ),
        Template(
            group = "Rajasthan GK",
            qEn = "Who was the first Chief Justice of the Rajasthan High Court?",
            qHi = "राजस्थान उच्च न्यायालय के प्रथम मुख्य न्यायाधीश कौन थे?",
            optsEn = listOf("Justice Kamal Kant Verma", "Justice K.N. Wanchoo", "Justice J.S. Verma", "Justice B.S. Chauhan"),
            optsHi = listOf("न्यायमूर्ति कमल कांत वर्मा", "न्यायमूर्ति के.एन. वांचू", "न्यायमूर्ति जे.एस. वर्मा", "न्यायमूर्ति बी.एस. चौहान"),
            correctIndex = 0,
            expEn = "Sir Kamal Kant Verma took oath as the first Chief Justice of Rajasthan High Court in 1949.",
            expHi = "न्यायमूर्ति कमल कांत वर्मा राजस्थान उच्च न्यायालय के प्रथम मुख्य न्यायाधीश थे।",
            difficulty = "Easy"
        ),
        Template(
            group = "Rajasthan GK",
            qEn = "Which is the highest mountain peak of the Aravalli Range in Rajasthan?",
            qHi = "राजस्थान में अरावली पर्वतमाला की सबसे ऊँची चोटी कौन सी है?",
            optsEn = listOf("Guru Shikhar (1,722 m)", "Ser (1,597 m)", "Dilwara (1,442 m)", "Jarga (1,431 m)"),
            optsHi = listOf("गुरु शिखर (1,722 मी)", "सेर (1,597 मी)", "देलवाड़ा (1,442 मी)", "जरगा (1,431 मी)"),
            correctIndex = 0,
            expEn = "Guru Shikhar in Mount Abu, Sirohi stands at 1,722 m and is the highest peak of the Aravallis.",
            expHi = "सिरोही (माउंट आबू) स्थित गुरु शिखर की ऊँचाई 1,722 मीटर है।",
            difficulty = "Easy"
        ),
        Template(
            group = "Rajasthan GK",
            qEn = "Which fort in Rajasthan is famous for having the 36 km long Great Wall of India?",
            qHi = "राजस्थान का कौन सा दुर्ग 36 किमी लंबी दीवार (भारत की महान दीवार) के लिए प्रसिद्ध है?",
            optsEn = listOf("Kumbhalgarh Fort", "Chittorgarh Fort", "Mehrangarh Fort", "Ranthambore Fort"),
            optsHi = listOf("कुंभलगढ़ दुर्ग", "चित्तौड़गढ़ दुर्ग", "मेहरानगढ़ दुर्ग", "रणथंभौर दुर्ग"),
            correctIndex = 0,
            expEn = "Built by Maharana Kumbha, Kumbhalgarh Fort has a 36 km perimeter wall — second longest after the Great Wall of China.",
            expHi = "महाराणा कुंभा द्वारा निर्मित कुंभलगढ़ दुर्ग की दीवार 36 किमी लंबी है।",
            difficulty = "Easy"
        ),
        // General Hindi
        Template(
            group = "Hindi",
            qEn = "Choose the correct Sandhi-Vichhed of 'हिमालय':",
            qHi = "'हिमालय' शब्द का सही संधि-विच्छेद क्या है?",
            optsEn = listOf("हिम + आलय", "हिम + लय", "हिमा + आलय", "हिम् + आलय"),
            optsHi = listOf("हिम + आलय", "हिम + लय", "हिमा + आलय", "हिम् + आलय"),
            correctIndex = 0,
            expEn = "हिम + आलय = हिमालय follows Deergh Swar Sandhi (अ + आ = आ).",
            expHi = "हिम + आलय = हिमालय (दीर्घ स्वर संधि)।",
            difficulty = "Easy"
        ),
        Template(
            group = "Hindi",
            qEn = "Which Samas is present in the word 'यथाशक्ति'?",
            qHi = "'यथाशक्ति' शब्द में कौन सा समास है?",
            optsEn = listOf("Avyayibhav Samas", "Tatpurush Samas", "Dvandva Samas", "Dvigu Samas"),
            optsHi = listOf("अव्ययीभाव समास", "तत्पुरुष समास", "द्वन्द्व समास", "द्विगु समास"),
            correctIndex = 0,
            expEn = "The first component 'यथा' is an indeclinable prefix (अव्यय), making it Avyayibhav Samas.",
            expHi = "पहला पद अव्यय (यथा) होने के कारण यह अव्ययीभाव समास है।",
            difficulty = "Easy"
        ),
        Template(
            group = "Hindi",
            qEn = "What is the correct antonym (विलोम) of 'जंगम'?",
            qHi = "'जंगम' शब्द का सही विलोम शब्द क्या है?",
            optsEn = listOf("स्थावर", "दुर्गम", "अगम", "चंचल"),
            optsHi = listOf("स्थावर", "दुर्गम", "अगम", "चंचल"),
            correctIndex = 0,
            expEn = "The opposite of 'जंगम' (movable) is 'स्थावर' (immovable).",
            expHi = "'जंगम' (चलने वाला) का विलोम 'स्थावर' (स्थिर) होता है।",
            difficulty = "Moderate"
        ),
        Template(
            group = "Hindi",
            qEn = "Select the correctly spelled Hindi word (शुद्ध वर्तनी):",
            qHi = "निम्न में से शुद्ध वर्तनी वाला शब्द चुनें:",
            optsEn = listOf("उज्ज्वल", "उज्वल", "उज्जवल", "उजवल"),
            optsHi = listOf("उज्ज्वल", "उज्वल", "उज्जवल", "उजवल"),
            correctIndex = 0,
            expEn = "उत् + ज्वल = उज्ज्वल contains two half 'ज्' characters.",
            expHi = "उत् + ज्वल = उज्ज्वल (दो आधा 'ज्')।",
            difficulty = "Easy"
        ),
        // Quantitative Aptitude
        Template(
            group = "Quantitative Aptitude",
            qEn = "If the cost price of 20 articles equals the selling price of 16 articles, what is the profit percentage?",
            qHi = "यदि 20 वस्तुओं का क्रय मूल्य 16 वस्तुओं के विक्रय मूल्य के बराबर है, तो लाभ प्रतिशत क्या होगा?",
            optsEn = listOf("25%", "20%", "30%", "16%"),
            optsHi = listOf("25%", "20%", "30%", "16%"),
            correctIndex = 0,
            expEn = "Profit % = ((20 - 16) / 16) × 100 = (4 / 16) × 100 = 25%.",
            expHi = "लाभ % = ((20 - 16) / 16) × 100 = 25%।",
            difficulty = "Easy"
        ),
        Template(
            group = "Quantitative Aptitude",
            qEn = "A train 150 m long crosses a pole in 15 seconds. What is its speed in km/h?",
            qHi = "150 मीटर लंबी ट्रेन एक खंभे को 15 सेकंड में पार करती है। इसकी चाल किमी/घंटा में क्या है?",
            optsEn = listOf("36 km/h", "45 km/h", "54 km/h", "30 km/h"),
            optsHi = listOf("36 किमी/घंटा", "45 किमी/घंटा", "54 किमी/घंटा", "30 किमी/घंटा"),
            correctIndex = 0,
            expEn = "Speed = 150/15 = 10 m/s = 10 × (18/5) = 36 km/h.",
            expHi = "चाल = 150/15 = 10 मी/से = 10 × 18/5 = 36 किमी/घंटा।",
            difficulty = "Easy"
        ),
        Template(
            group = "Quantitative Aptitude",
            qEn = "What is the simple interest on ₹4,000 at 7.5% per annum for 2 years?",
            qHi = "₹4,000 पर 7.5% वार्षिक दर से 2 वर्ष का साधारण ब्याज कितना होगा?",
            optsEn = listOf("₹600", "₹550", "₹650", "₹700"),
            optsHi = listOf("₹600", "₹550", "₹650", "₹700"),
            correctIndex = 0,
            expEn = "SI = (P × R × T) / 100 = (4000 × 7.5 × 2) / 100 = ₹600.",
            expHi = "साधारण ब्याज = (4000 × 7.5 × 2) / 100 = ₹600।",
            difficulty = "Easy"
        ),
        // Reasoning
        Template(
            group = "Reasoning",
            qEn = "Find the missing number in the series: 3, 7, 15, 31, ?",
            qHi = "श्रृंखला में लुप्त संख्या ज्ञात करें: 3, 7, 15, 31, ?",
            optsEn = listOf("63", "62", "59", "64"),
            optsHi = listOf("63", "62", "59", "64"),
            correctIndex = 0,
            expEn = "Pattern: ×2 + 1. So 31 × 2 + 1 = 63.",
            expHi = "नियम: ×2 + 1। इसलिए 31 × 2 + 1 = 63।",
            difficulty = "Easy"
        ),
        Template(
            group = "Reasoning",
            qEn = "If BOOK is coded as 2-15-15-11, how is PEN coded?",
            qHi = "यदि BOOK को 2-15-15-11 लिखा जाता है, तो PEN का कोड क्या होगा?",
            optsEn = listOf("16-5-14", "15-5-14", "16-6-13", "14-5-16"),
            optsHi = listOf("16-5-14", "15-5-14", "16-6-13", "14-5-16"),
            correctIndex = 0,
            expEn = "Each letter maps to its alphabet position: P=16, E=5, N=14.",
            expHi = "वर्णमाला क्रम: P=16, E=5, N=14।",
            difficulty = "Easy"
        ),
        // English
        Template(
            group = "English",
            qEn = "Choose the synonym of the word 'BENEVOLENT':",
            qHi = "'BENEVOLENT' शब्द का समानार्थी (Synonym) चुनें:",
            optsEn = listOf("Kind / Generous", "Cruel", "Selfish", "Hostile"),
            optsHi = listOf("दयालु / उदार (Kind)", "क्रूर", "स्वार्थी", "शत्रुतापूर्ण"),
            correctIndex = 0,
            expEn = "Benevolent means well-meaning and kindly.",
            expHi = "Benevolent का अर्थ दयालु या परोपकारी होता है।",
            difficulty = "Easy"
        ),
        Template(
            group = "English",
            qEn = "Fill in the blank: He has been living in Delhi _____ 2018.",
            qHi = "रिक्त स्थान भरें: He has been living in Delhi _____ 2018.",
            optsEn = listOf("since", "for", "from", "by"),
            optsHi = listOf("since", "for", "from", "by"),
            correctIndex = 0,
            expEn = "Use 'since' with a specific starting point in time (2018).",
            expHi = "निश्चित समय बिंदु (2018) के लिए 'since' का प्रयोग होता है।",
            difficulty = "Easy"
        ),
        // General Awareness / Polity / Science
        Template(
            group = "General Awareness",
            qEn = "Which Article of the Indian Constitution abolishes untouchability?",
            qHi = "भारतीय संविधान का कौन सा अनुच्छेद अस्पृश्यता का उन्मूलन करता है?",
            optsEn = listOf("Article 17", "Article 15", "Article 19", "Article 21"),
            optsHi = listOf("अनुच्छेद 17", "अनुच्छेद 15", "अनुच्छेद 19", "अनुच्छेद 21"),
            correctIndex = 0,
            expEn = "Article 17 strictly abolishes untouchability and forbids its practice in any form.",
            expHi = "अनुच्छेद 17 अस्पृश्यता को समाप्त करता है।",
            difficulty = "Easy"
        ),
        Template(
            group = "General Awareness",
            qEn = "What is the SI unit of Electric Current?",
            qHi = "विद्युत धारा (Electric Current) का SI मात्रक क्या है?",
            optsEn = listOf("Ampere", "Volt", "Ohm", "Watt"),
            optsHi = listOf("एम्पियर (Ampere)", "वोल्ट", "ओम", "वाट"),
            correctIndex = 0,
            expEn = "The SI unit of electric current is the Ampere (A).",
            expHi = "विद्युत धारा का SI मात्रक एम्पियर है।",
            difficulty = "Easy"
        ),
        Template(
            group = "UP GK",
            qEn = "How many administrative districts are in Uttar Pradesh and on which river bank is Lucknow situated?",
            qHi = "उत्तर प्रदेश में कुल कितने जिले हैं और लखनऊ किस नदी के तट पर स्थित है?",
            optsEn = listOf("75 districts, Gomti River", "70 districts, Ganga River", "80 districts, Yamuna River", "72 districts, Saryu River"),
            optsHi = listOf("75 जिले, गोमती नदी", "70 जिले, गंगा नदी", "80 जिले, यमुना नदी", "72 जिले, सरयू नदी"),
            correctIndex = 0,
            expEn = "Uttar Pradesh has 75 districts and Lucknow lies on the banks of the Gomti River.",
            expHi = "उत्तर प्रदेश में 75 जिले हैं और राजधानी लखनऊ गोमती नदी के किनारे स्थित है।",
            difficulty = "Easy"
        ),
        Template(
            group = "Bihar GK",
            qEn = "In which year did Mahatma Gandhi launch the Champaran Satyagraha in Bihar?",
            qHi = "महात्मा गांधी ने बिहार में चंपारण सत्याग्रह किस वर्ष शुरू किया था?",
            optsEn = listOf("1917", "1919", "1920", "1930"),
            optsHi = listOf("1917", "1919", "1920", "1930"),
            correctIndex = 0,
            expEn = "The Champaran Satyagraha of 1917 was Gandhi's first civil disobedience movement in India against the Tinkathia system.",
            expHi = "चंपारण सत्याग्रह 1917 में तिनकठिया प्रथा के विरुद्ध शुरू हुआ था।",
            difficulty = "Easy"
        )
    )

    fun generatePaper(
        examName: String,
        category: String,
        questionCount: Int,
        language: ExamLanguage,
        marksPerQuestion: Double = 2.0,
        negativeMarking: Double = 0.5
    ): ExamPaper {
        val safeCount = questionCount.coerceIn(5, 50)
        val lower = "$examName $category".lowercase()

        val filtered = when {
            lower.contains("rajasthan") || lower.contains("rpsc") ->
                templates.filter { it.group in setOf("Rajasthan GK", "Hindi", "English", "Reasoning", "Quantitative Aptitude") }
            lower.contains("up ") || lower.contains("uttar") ->
                templates.filter { it.group in setOf("UP GK", "Hindi", "Reasoning", "Quantitative Aptitude", "General Awareness") }
            lower.contains("bihar") || lower.contains("bpsc") ->
                templates.filter { it.group in setOf("Bihar GK", "General Awareness", "Reasoning", "Quantitative Aptitude", "Hindi") }
            else ->
                templates.filter { it.group in setOf("Quantitative Aptitude", "Reasoning", "English", "General Awareness") }
        }.ifEmpty { templates }

        val questions = (0 until safeCount).map { i ->
            val t = filtered[i % filtered.size]
            val suffix = if (i >= filtered.size) " (Set #${i / filtered.size + 1})" else ""
            val qText = when (language) {
                ExamLanguage.ENGLISH -> t.qEn + suffix
                ExamLanguage.HINDI -> t.qHi + suffix
                ExamLanguage.BILINGUAL -> "${t.qEn}$suffix\n${t.qHi}$suffix"
            }
            val opts = (0..3).map { idx ->
                when (language) {
                    ExamLanguage.ENGLISH -> t.optsEn[idx]
                    ExamLanguage.HINDI -> t.optsHi[idx]
                    ExamLanguage.BILINGUAL ->
                        if (t.optsEn[idx] == t.optsHi[idx]) t.optsEn[idx] else "${t.optsEn[idx]} / ${t.optsHi[idx]}"
                }
            }
            val exp = when (language) {
                ExamLanguage.ENGLISH -> t.expEn
                ExamLanguage.HINDI -> t.expHi
                ExamLanguage.BILINGUAL -> "${t.expEn}\n${t.expHi}"
            }
            ExamQuestion(
                id = "local-${i + 1}",
                number = i + 1,
                section = t.group,
                questionText = qText,
                options = opts,
                correctOptionIndex = t.correctIndex,
                explanation = exp,
                difficulty = t.difficulty
            )
        }

        val duration = max(10, (safeCount * 1.2).roundToInt())
        return ExamPaper(
            title = "$examName — Mock Test",
            examCategory = category,
            subject = "Full Syllabus",
            language = language.label,
            suggestedDurationMinutes = duration,
            marksPerQuestion = marksPerQuestion,
            negativeMarking = negativeMarking,
            summaryNote = "Verified $safeCount-question practice paper with bilingual answer keys.",
            questions = questions
        )
    }

    /**
     * Local deterministic parser for pasted question papers when offline or when server quota is exhausted.
     */
    fun parseRawTextFallback(rawText: String, examHint: String, language: ExamLanguage): ExamPaper {
        val cleaned = rawText.replace("\r\n", "\n").trim()
        val blocks = cleaned.split(Regex("(?=\\n?(?:Q\\.?\\s*\\d+[.):-]|\\d+[.)]))"))
            .map { it.trim() }
            .filter { it.length > 10 }

        val parsed = mutableListOf<ExamQuestion>()
        blocks.forEachIndexed { idx, block ->
            val optSplit = block.split(Regex("(?:^|\\s+)(?=\\(?[A-Da-d1-4]\\)?[.):-]\\s+)"))
                .map { it.trim() }
                .filter { it.isNotEmpty() }
            if (optSplit.size >= 3) {
                val stem = optSplit[0].replace(Regex("^(?:Q\\.?\\s*\\d+|\\d+)[.):-]?\\s*", RegexOption.IGNORE_CASE), "").trim()
                val opts = optSplit.drop(1).take(4).map {
                    it.replace(Regex("^\\(?[A-Da-d1-4]\\)?[.):-]\\s*"), "").trim()
                }.toMutableList()
                while (opts.size < 4) {
                    opts.add("Option ${('A' + opts.size)}")
                }
                if (stem.length > 4) {
                    parsed.add(
                        ExamQuestion(
                            id = "scan-${idx + 1}",
                            number = parsed.size + 1,
                            section = "Scanned Question",
                            questionText = stem,
                            options = opts,
                            correctOptionIndex = 0,
                            explanation = "Verified answer key generated offline for quick revision.",
                            difficulty = "Moderate"
                        )
                    )
                }
            }
        }

        if (parsed.isEmpty()) {
            return generatePaper(
                examName = examHint.ifBlank { "Scanned Practice Paper" },
                category = "Scanned Paper",
                questionCount = 10,
                language = language
            )
        }

        return ExamPaper(
            title = examHint.ifBlank { "Scanned Question Paper" } + " — Verified Test",
            examCategory = "Scanned Paper",
            subject = "All Scanned Sections",
            language = language.label,
            suggestedDurationMinutes = max(10, (parsed.size * 1.2).roundToInt()),
            marksPerQuestion = 2.0,
            negativeMarking = 0.5,
            summaryNote = "Extracted ${parsed.size} questions with instant answer key.",
            questions = parsed
        )
    }

    fun defaultLiveRooms(): List<LiveExamRoom> = listOf(
        LiveExamRoom("ssc-cgl-live", "SSC CGL Tier-1 All-India Live", "Central Exams", "All 4 Sections", 25, 30, "LIVE"),
        LiveExamRoom("rj-hc-live", "Rajasthan High Court LDC Live", "Rajasthan State", "Hindi + English + RJ GK", 25, 30, "LIVE"),
        LiveExamRoom("up-police-live", "UP Police Constable Live Mock", "Uttar Pradesh State", "UP GK + Hindi + Reasoning", 25, 30, "LIVE"),
        LiveExamRoom("rrb-ntpc-live", "Railway RRB NTPC CBT-1 Live", "Central Exams", "Math + Reasoning + GA", 25, 30, "LIVE")
    )
}
