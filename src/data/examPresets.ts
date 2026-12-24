import { ExamPaper, ExamPreset } from "../types/exam";

export const EXAM_CATEGORIES = [
  "All",
  "SSC",
  "UPSC",
  "Medical",
  "Engineering",
  "Railway",
  "Banking",
  "State & Police",
  "Boards & Entrance",
] as const;

export const EXAM_PRESETS: ExamPreset[] = [
  {
    id: "ssc-cgl",
    examName: "SSC CGL Tier-1",
    category: "SSC",
    subjects: ["Full Syllabus", "General Intelligence & Reasoning", "Quantitative Aptitude", "General Awareness", "English Comprehension"],
    defaultQuestionCount: 15,
    marksPerQuestion: 2,
    negativeMarking: 0.5,
    durationMinutes: 15,
    description: "Combined Graduate Level mock test with exact +2 / -0.5 marking scheme.",
  },
  {
    id: "ssc-gd",
    examName: "SSC GD Constable",
    category: "SSC",
    subjects: ["Full Syllabus", "Reasoning", "General Knowledge", "Elementary Mathematics", "Hindi / English"],
    defaultQuestionCount: 15,
    marksPerQuestion: 2,
    negativeMarking: 0.25,
    durationMinutes: 15,
    description: "Staff Selection Commission GD Constable pattern with quick aptitude and GK sets.",
  },
  {
    id: "upsc-prelims",
    examName: "UPSC CSE Prelims GS-1",
    category: "UPSC",
    subjects: ["Full Syllabus", "Indian Polity & Constitution", "Modern History", "Geography & Environment", "Indian Economy", "Science & Tech"],
    defaultQuestionCount: 10,
    marksPerQuestion: 2,
    negativeMarking: 0.66,
    durationMinutes: 15,
    description: "Statement-based conceptual Prelims questions with one-third negative marking.",
  },
  {
    id: "neet-ug",
    examName: "NEET UG Medical",
    category: "Medical",
    subjects: ["Full Syllabus", "Biology (Botany & Zoology)", "Physics", "Chemistry"],
    defaultQuestionCount: 15,
    marksPerQuestion: 4,
    negativeMarking: 1,
    durationMinutes: 20,
    description: "NCERT-aligned Biology, Physics, and Chemistry questions with +4 / -1 scoring.",
  },
  {
    id: "jee-main",
    examName: "JEE Main (B.E./B.Tech)",
    category: "Engineering",
    subjects: ["Full Syllabus", "Physics", "Chemistry", "Mathematics"],
    defaultQuestionCount: 12,
    marksPerQuestion: 4,
    negativeMarking: 1,
    durationMinutes: 24,
    description: "NTA JEE Main standard numerical and conceptual problem set with +4 / -1 marking.",
  },
  {
    id: "rrb-ntpc",
    examName: "Railway RRB NTPC CBT-1",
    category: "Railway",
    subjects: ["Full Syllabus", "General Awareness", "Mathematics", "General Intelligence & Reasoning"],
    defaultQuestionCount: 15,
    marksPerQuestion: 1,
    negativeMarking: 0.33,
    durationMinutes: 15,
    description: "Railway Recruitment Board CBT simulation with 1/3rd negative deduction.",
  },
  {
    id: "ibps-po",
    examName: "IBPS PO / SBI Clerk Prelims",
    category: "Banking",
    subjects: ["Full Syllabus", "Reasoning Ability", "Quantitative Aptitude", "English Language", "Banking Awareness"],
    defaultQuestionCount: 15,
    marksPerQuestion: 1,
    negativeMarking: 0.25,
    durationMinutes: 15,
    description: "High-speed Banking prelims practice covering puzzles, DI, and verbal reasoning.",
  },
  {
    id: "up-police-state-psc",
    examName: "State PSC & Police Bharti",
    category: "State & Police",
    subjects: ["Full Syllabus", "General Studies", "Hindi Grammar", "Mental Aptitude & Reasoning", "Numerical Ability"],
    defaultQuestionCount: 15,
    marksPerQuestion: 2,
    negativeMarking: 0.5,
    durationMinutes: 15,
    description: "Tailored for UPPSC, BPSC, MPPSC, UP Police Constable, and SI recruitments.",
  },
  {
    id: "board-cuet",
    examName: "Class 12 Board & CUET UG",
    category: "Boards & Entrance",
    subjects: ["General Test", "Physics", "Mathematics", "Accountancy", "Economics", "English"],
    defaultQuestionCount: 15,
    marksPerQuestion: 5,
    negativeMarking: 1,
    durationMinutes: 20,
    description: "NCERT Class 12 & CUET UG entrance pattern with +5 / -1 evaluation.",
  },
];

export const BUILT_IN_PAPERS: ExamPaper[] = [
  {
    id: "sample-ssc-cgl-2026",
    title: "SSC CGL Tier-1 Rapid Mock Test (Bilingual)",
    examCategory: "SSC",
    subject: "Full Syllabus",
    language: "Bilingual (English + हिन्दी)",
    suggestedDurationMinutes: 12,
    marksPerQuestion: 2,
    negativeMarking: 0.5,
    summaryNote:
      "Ready-to-take 10-question bilingual (English + हिन्दी) SSC CGL Tier-1 mock covering Reasoning, Quant, General Awareness, and English.",
    source: "built-in",
    createdAt: "2026-03-10T09:00:00.000Z",
    questions: [
      {
        id: "ssc-q1",
        number: 1,
        section: "General Awareness",
        questionText:
          "Which Article of the Constitution of India deals with the Right to Constitutional Remedies, termed by Dr. B. R. Ambedkar as the 'heart and soul' of the Constitution?\nभारतीय संविधान का कौन सा अनुच्छेद 'संवैधानिक उपचारों के अधिकार' से संबंधित है, जिसे डॉ. बी. आर. अम्बेडकर ने संविधान का 'हृदय और आत्मा' कहा था?",
        options: [
          "Article 19 / अनुच्छेद 19",
          "Article 21 / अनुच्छेद 21",
          "Article 32 / अनुच्छेद 32",
          "Article 44 / अनुच्छेद 44",
        ],
        correctOptionIndex: 2,
        explanation:
          "Article 32 empowers citizens to move the Supreme Court directly for the enforcement of Fundamental Rights through writs.\nअनुच्छेद 32 नागरिकों को मौलिक अधिकारों के प्रवर्तन के लिए सीधे सर्वोच्च न्यायालय जाने का अधिकार देता है।",
        difficulty: "Easy",
      },
      {
        id: "ssc-q2",
        number: 2,
        section: "Quantitative Aptitude",
        questionText:
          "A shopkeeper marks an article 25% above its cost price and allows a discount of 12% on the marked price. What is his net profit percentage?\nएक दुकानदार किसी वस्तु का अंकित मूल्य उसके क्रय मूल्य से 25% अधिक रखता है और अंकित मूल्य पर 12% की छूट देता है। उसका शुद्ध लाभ प्रतिशत क्या है?",
        options: ["10%", "12%", "13%", "15%"],
        correctOptionIndex: 0,
        explanation:
          "Let Cost Price = 100. Marked Price = 125. Selling Price = 125 × 0.88 = 110. Net Profit = 10%.\nमाना क्रय मूल्य = 100, अंकित मूल्य = 125, विक्रय मूल्य = 125 × 0.88 = 110। शुद्ध लाभ = 10%।",
        difficulty: "Easy",
      },
      {
        id: "ssc-q3",
        number: 3,
        section: "Reasoning",
        questionText:
          "Find the missing number in the series: 7, 15, 32, 67, 138, ?\nदी गई श्रृंखला में लुप्त संख्या ज्ञात कीजिए: 7, 15, 32, 67, 138, ?",
        options: ["276", "281", "279", "285"],
        correctOptionIndex: 1,
        explanation:
          "Pattern is (Previous × 2) + 1, +2, +3, +4, +5: 7×2+1=15, 15×2+2=32, 32×2+3=67, 67×2+4=138, so 138×2+5 = 281.\nपैटर्न है (पिछली संख्या × 2) + 1, +2, +3, +4, +5: अतः 138×2 + 5 = 281।",
        difficulty: "Moderate",
      },
      {
        id: "ssc-q4",
        number: 4,
        section: "General Awareness",
        questionText:
          "Which river is known as the 'Dakshin Ganga' (Ganga of the South) due to its large basin and length in Peninsular India?\nप्रायद्वीपीय भारत में अपने बड़े बेसिन और लंबाई के कारण किस नदी को 'दक्षिण गंगा' कहा जाता है?",
        options: [
          "Krishna / कृष्णा",
          "Kaveri / कावेरी",
          "Godavari / गोदावरी",
          "Mahanadi / महानदी",
        ],
        correctOptionIndex: 2,
        explanation:
          "The Godavari is India's second-longest river (1,465 km) and has the largest river basin in Peninsular India.\nगोदावरी भारत की दूसरी सबसे लंबी नदी (1,465 किमी) है और प्रायद्वीपीय भारत का सबसे बड़ा नदी बेसिन बनाती है।",
        difficulty: "Easy",
      },
      {
        id: "ssc-q5",
        number: 5,
        section: "Quantitative Aptitude",
        questionText:
          "A train 180 meters long crosses a telegraph pole in 9 seconds. What is the speed of the train in km/h?\n180 मीटर लंबी एक ट्रेन एक खंभे को 9 सेकंड में पार करती है। ट्रेन की गति किमी/घंटा में क्या है?",
        options: ["60 km/h", "64 km/h", "72 km/h", "80 km/h"],
        correctOptionIndex: 2,
        explanation:
          "Speed = 180 / 9 = 20 m/s. Converting to km/h: 20 × (18/5) = 72 km/h.\nचाल = 180 / 9 = 20 मी/सेकंड। किमी/घंटा में बदलने पर: 20 × (18/5) = 72 किमी/घंटा।",
        difficulty: "Easy",
      },
      {
        id: "ssc-q6",
        number: 6,
        section: "English Comprehension",
        questionText:
          "Choose the word most nearly OPPOSITE in meaning to 'EPHEMERAL'.\n'EPHEMERAL' (क्षणभंगुर) शब्द का सही विलोम (Antonym) चुनें।",
        options: [
          "Transient / अस्थायी",
          "Perpetual / स्थायी (शाश्वत)",
          "Fragile / नाज़ुक",
          "Fleeting / क्षणिक",
        ],
        correctOptionIndex: 1,
        explanation:
          "'Ephemeral' means lasting for a very short time; its antonym is 'Perpetual' (lasting forever).\n'Ephemeral' का अर्थ बहुत कम समय तक रहने वाला होता है, जिसका विलोम 'Perpetual' (स्थायी/शाश्वत) है।",
        difficulty: "Moderate",
      },
      {
        id: "ssc-q7",
        number: 7,
        section: "Reasoning",
        questionText:
          "In a certain code language, 'SYSTEM' is written as 'SYSMET'. How will 'NEARER' be written in that code?\nएक निश्चित कूट भाषा में 'SYSTEM' को 'SYSMET' लिखा जाता है। उसी कूट भाषा में 'NEARER' को कैसे लिखा जाएगा?",
        options: ["AENRER", "NEARRE", "NAERER", "NEAREQ"],
        correctOptionIndex: 0,
        explanation:
          "Split into two halves and reverse each half: 'SYS'→'SYS' & 'TEM'→'MET'. For 'NEARER': 'NEA'→'AEN' & 'RER'→'RER' = 'AENRER'.\nशब्द को दो बराबर भागों में बांटकर प्रत्येक भाग को उल्टा करने पर 'NEA'→'AEN' और 'RER'→'RER' = 'AENRER' बनता है।",
        difficulty: "Moderate",
      },
      {
        id: "ssc-q8",
        number: 8,
        section: "General Awareness",
        questionText:
          "Which vitamin is chemically known as Ascorbic Acid and prevents scurvy?\nकिस विटामिन को रासायनिक रूप से एस्कॉर्बिक एसिड कहा जाता है और यह स्कर्वी रोग से बचाता है?",
        options: [
          "Vitamin A / विटामिन A",
          "Vitamin B12 / विटामिन B12",
          "Vitamin C / विटामिन C",
          "Vitamin D / विटामिन D",
        ],
        correctOptionIndex: 2,
        explanation:
          "Vitamin C (Ascorbic Acid) is a water-soluble vitamin essential for collagen synthesis; its deficiency causes scurvy.\nविटामिन C (एस्कॉर्बिक एसिड) जल में घुलनशील विटामिन है; इसकी कमी से स्कर्वी रोग होता है।",
        difficulty: "Easy",
      },
      {
        id: "ssc-q9",
        number: 9,
        section: "Quantitative Aptitude",
        questionText:
          "If x + 1/x = 5, then what is the value of x² + 1/x²?\nयदि x + 1/x = 5 है, तो x² + 1/x² का मान क्या होगा?",
        options: ["23", "25", "27", "21"],
        correctOptionIndex: 0,
        explanation:
          "Squaring both sides: (x + 1/x)² = x² + 1/x² + 2 = 25 ⇒ x² + 1/x² = 25 - 2 = 23.\nदोनों पक्षों का वर्ग करने पर: x² + 1/x² + 2 = 25 ⇒ x² + 1/x² = 23।",
        difficulty: "Easy",
      },
      {
        id: "ssc-q10",
        number: 10,
        section: "English Comprehension",
        questionText:
          "Select the correct meaning of the idiom: 'To burn the midnight oil'.\nमुहावरे 'To burn the midnight oil' का सही अर्थ चुनें।",
        options: [
          "To waste valuable resources / संसाधन बर्बाद करना",
          "To work or study late into the night / देर रात तक मेहनत या पढ़ाई करना",
          "To start an unnecessary argument / व्यर्थ बहस शुरू करना",
          "To celebrate a sudden victory / अचानक जीत का जश्न मनाना",
        ],
        correctOptionIndex: 1,
        explanation:
          "The idiom 'to burn the midnight oil' means to stay up late working or studying diligently.\n'To burn the midnight oil' का अर्थ देर रात तक जागकर मेहनत या पढ़ाई करना होता है।",
        difficulty: "Easy",
      },
    ],
  },
  {
    id: "sample-neet-bio-phy",
    title: "NEET UG Sprint Test — Biology & Physics (Bilingual)",
    examCategory: "Medical",
    subject: "Biology & Physics",
    language: "Bilingual (English + हिन्दी)",
    suggestedDurationMinutes: 12,
    marksPerQuestion: 4,
    negativeMarking: 1,
    summaryNote:
      "High-yield bilingual (English + हिन्दी) NCERT Biology & Physics questions modeled on NTA NEET UG +4 / -1 scoring.",
    source: "built-in",
    createdAt: "2026-03-11T09:00:00.000Z",
    questions: [
      {
        id: "neet-q1",
        number: 1,
        section: "Biology",
        questionText:
          "Which organelle contains its own circular DNA and 70S ribosomes, enabling semi-autonomous replication in animal cells?\nकिस कोशिकांग में अपना स्वयं का वृत्ताकार DNA और 70S राइबोसोम होता है, जिससे वह जंतु कोशिकाओं में अर्ध-स्वायत्त प्रतिकृति कर सकता है?",
        options: [
          "Golgi apparatus / गॉल्जीकाय",
          "Mitochondria / माइटोकॉन्ड्रिया",
          "Lysosome / लाइसोसोम",
          "Peroxisome / परॉक्सिसोम",
        ],
        correctOptionIndex: 1,
        explanation:
          "Mitochondria are semi-autonomous organelles possessing double membranes, circular dsDNA, and 70S ribosomes.\nमाइटोकॉन्ड्रिया अर्ध-स्वायत्त कोशिकांग हैं जिनमें दोहरी झिल्ली, वृत्ताकार DNA और 70S राइबोसोम होते हैं।",
        difficulty: "Easy",
      },
      {
        id: "neet-q2",
        number: 2,
        section: "Biology",
        questionText:
          "In the human heart, the pacemaker responsible for initiating and maintaining rhythmic contractile activity is the:\nमानव हृदय में लयबद्ध संकुचन गतिविधि शुरू करने और बनाए रखने वाला पेसमेकर कौन सा है?",
        options: [
          "AV Node / एवी नोड",
          "Purkinje fibres / पुरकिंजे तंतु",
          "SA Node / एसए नोड",
          "Bundle of His / हिस का बंडल",
        ],
        correctOptionIndex: 2,
        explanation:
          "The Sino-Atrial (SA) node generates 70–75 action potentials per minute and acts as the natural pacemaker.\nसाइनो-एट्रियल (SA) नोड प्रति मिनट 70–75 आवेग उत्पन्न करता है और प्राकृतिक पेसमेकर के रूप में कार्य करता है।",
        difficulty: "Easy",
      },
      {
        id: "neet-q3",
        number: 3,
        section: "Physics",
        questionText:
          "Two resistors of 6 Ω and 3 Ω are connected in parallel across a 12 V battery. What is the total current drawn from the battery?\n6 Ω और 3 Ω के दो प्रतिरोधक 12 V की बैटरी के समानांतर (parallel) जुड़े हैं। बैटरी से प्रवाहित कुल विद्युत धारा कितनी होगी?",
        options: ["2 A", "4 A", "6 A", "9 A"],
        correctOptionIndex: 2,
        explanation:
          "Parallel resistance R_eq = (6 × 3) / (6 + 3) = 2 Ω. By Ohm's law, I = V / R_eq = 12 / 2 = 6 A.\nसमानांतर तुल्य प्रतिरोध R = (6 × 3)/(6 + 3) = 2 Ω। ओम के नियम से I = 12 / 2 = 6 A।",
        difficulty: "Moderate",
      },
      {
        id: "neet-q4",
        number: 4,
        section: "Biology",
        questionText:
          "During DNA replication, Okazaki fragments are synthesized on the lagging strand in which direction?\nDNA प्रतिकृति के दौरान लैगिंग स्ट्रैंड पर ओकाजाकी खंड किस दिशा में संश्लेषित होते हैं?",
        options: [
          "3' to 5' direction / 3' से 5' दिशा में",
          "5' to 3' direction / 5' से 3' दिशा में",
          "Both directions simultaneously / दोनों दिशाओं में एक साथ",
          "Randomly from centromere / सेंट्रोमियर से अनियमित रूप से",
        ],
        correctOptionIndex: 1,
        explanation:
          "DNA polymerase only catalyzes synthesis in the 5' → 3' direction, so every Okazaki fragment is synthesized 5' → 3'.\nDNA पॉलीमरेज़ केवल 5' → 3' दिशा में ही संश्लेषण करता है, इसलिए प्रत्येक ओकाजाकी खंड 5' → 3' दिशा में बनता है।",
        difficulty: "Moderate",
      },
      {
        id: "neet-q5",
        number: 5,
        section: "Physics",
        questionText:
          "A ball is projected vertically upward with an initial velocity of 20 m/s. Taking g = 10 m/s², what is the maximum height reached?\nएक गेंद को 20 मी/सेकंड के प्रारंभिक वेग से ऊर्ध्वाधर ऊपर फेंका जाता है। g = 10 मी/सेकंड² मानते हुए, अधिकतम ऊँचाई क्या होगी?",
        options: ["10 m", "20 m", "40 m", "15 m"],
        correctOptionIndex: 1,
        explanation:
          "At maximum height v = 0. Using v² = u² - 2gh: 0 = 400 - 20h ⇒ h = 20 m.\nअधिकतम ऊँचाई पर v = 0 होता है। v² = u² - 2gh से: 0 = 400 - 20h ⇒ h = 20 मीटर।",
        difficulty: "Easy",
      },
      {
        id: "neet-q6",
        number: 6,
        section: "Chemistry",
        questionText:
          "Which of the following molecules has a linear geometry according to VSEPR theory?\nVSEPR सिद्धांत के अनुसार निम्नलिखित में से किस अणु की ज्यामिति रेखीय (linear) है?",
        options: ["H₂O", "SO₂", "CO₂", "NH₃"],
        correctOptionIndex: 2,
        explanation:
          "CO₂ has sp hybridization on carbon with 2 bond pairs and 0 lone pairs, giving a 180° linear geometry.\nCO₂ में कार्बन पर sp संकरण (2 बंध युग्म, 0 एकाकी युग्म) होता है, जिससे इसकी संरचना 180° रेखीय होती है।",
        difficulty: "Easy",
      },
    ],
  },
  {
    id: "sample-upsc-gs-hindi",
    title: "UPSC / State PCS सामान्य अध्ययन मॉडल पेपर (Bilingual)",
    examCategory: "UPSC",
    subject: "राजव्यवस्था, इतिहास एवं भूगोल (Polity, History & Geography)",
    language: "Bilingual (English + हिन्दी)",
    suggestedDurationMinutes: 10,
    marksPerQuestion: 2,
    negativeMarking: 0.66,
    summaryNote:
      "UPSC और राज्य PCS परीक्षाओं के लिए Bilingual (English + हिन्दी) सामान्य अध्ययन मॉडल पेपर — उत्तर कुंजी व व्याख्या सहित।",
    source: "built-in",
    createdAt: "2026-03-12T09:00:00.000Z",
    questions: [
      {
        id: "upsc-h1",
        number: 1,
        section: "Indian Polity / भारतीय राजव्यवस्था",
        questionText:
          "Which Schedule of the Indian Constitution contains provisions relating to the Anti-Defection Law?\nभारतीय संविधान की किस अनुसूची में 'दल-बदल विरोधी कानून' (Anti-Defection Law) के प्रावधान शामिल हैं?",
        options: [
          "Eighth Schedule / आठवीं अनुसूची",
          "Ninth Schedule / नौवीं अनुसूची",
          "Tenth Schedule / दसवीं अनुसूची",
          "Eleventh Schedule / ग्यारहवीं अनुसूची",
        ],
        correctOptionIndex: 2,
        explanation:
          "The Tenth Schedule was added by the 52nd Constitutional Amendment Act, 1985 to address disqualification on grounds of defection.\n52वें संविधान संशोधन अधिनियम, 1985 द्वारा संविधान में दसवीं अनुसूची जोड़ी गई, जो दल-बदल के आधार पर अयोग्यता से संबंधित है।",
        difficulty: "Easy",
      },
      {
        id: "upsc-h2",
        number: 2,
        section: "Modern History / आधुनिक इतिहास",
        questionText:
          "Due to which incident did Mahatma Gandhi withdraw the Non-Cooperation Movement started in 1920?\nमहात्मा गांधी ने 1920 में शुरू किया गया असहयोग आंदोलन किस घटना के कारण वापस ले लिया था?",
        options: [
          "Jallianwala Bagh Massacre / जलियांवाला बाग हत्याकांड",
          "Chauri Chaura Incident / चौरी-चौरा कांड",
          "Kakori Conspiracy / काकोरी कांड",
          "Gandhi-Irwin Pact / गांधी-इरविन समझौता",
        ],
        correctOptionIndex: 1,
        explanation:
          "Following the violent Chauri Chaura incident in Gorakhpur on 4 February 1922, Mahatma Gandhi suspended the Non-Cooperation Movement.\n4 फरवरी 1922 को गोरखपुर के चौरी-चौरा में हुई हिंसक घटना के बाद गांधीजी ने असहयोग आंदोलन स्थगित कर दिया था।",
        difficulty: "Easy",
      },
      {
        id: "upsc-h3",
        number: 3,
        section: "Geography / भूगोल",
        questionText:
          "Through which of the following states does the Indian Standard Meridian (82°30' E) NOT pass?\nभारत की मानक मध्याह्न रेखा (82°30' पूर्वी देशांतर) निम्नलिखित में से किस राज्य से होकर नहीं गुजरती है?",
        options: [
          "Uttar Pradesh / उत्तर प्रदेश",
          "Madhya Pradesh / मध्य प्रदेश",
          "Odisha / ओडिशा",
          "Jharkhand / झारखंड",
        ],
        correctOptionIndex: 3,
        explanation:
          "The 82°30' E meridian passes through 5 states: UP, MP, Chhattisgarh, Odisha, and Andhra Pradesh — not Jharkhand.\nभारत की मानक मध्याह्न रेखा 5 राज्यों — उत्तर प्रदेश, मध्य प्रदेश, छत्तीसगढ़, ओडिशा और आंध्र प्रदेश से होकर गुजरती है, झारखंड से नहीं।",
        difficulty: "Moderate",
      },
      {
        id: "upsc-h4",
        number: 4,
        section: "Indian Economy / भारतीय अर्थव्यवस्था",
        questionText:
          "Which institution formulates and conducts Monetary Policy in India?\nभारत में मौद्रिक नीति (Monetary Policy) का निर्माण और संचालन किस संस्था द्वारा किया जाता है?",
        options: [
          "Ministry of Finance / वित्त मंत्रालय",
          "NITI Aayog / नीति आयोग",
          "Reserve Bank of India (RBI) / भारतीय रिज़र्व बैंक (RBI)",
          "SEBI / सेबी",
        ],
        correctOptionIndex: 2,
        explanation:
          "The Monetary Policy Committee (MPC) of the Reserve Bank of India (RBI) sets policy repo rates to manage inflation and growth.\nभारतीय रिज़र्व बैंक (RBI) की मौद्रिक नीति समिति (MPC) मुद्रास्फीति नियंत्रण और आर्थिक स्थिरता हेतु नीतिगत दरें तय करती है।",
        difficulty: "Easy",
      },
      {
        id: "upsc-h5",
        number: 5,
        section: "Environment / पर्यावरण",
        questionText:
          "Kaziranga National Park is world-famous primarily for the conservation of which wildlife species?\nकाजीरंगा राष्ट्रीय उद्यान मुख्य रूप से किस वन्यजीव के संरक्षण के लिए विश्व प्रसिद्ध है?",
        options: [
          "Asiatic Lion / एशियाई शेर",
          "One-horned Rhinoceros / एक सींग वाला गैंडा",
          "Bengal Tiger / बंगाल टाइगर",
          "Snow Leopard / हिम तेंदुआ",
        ],
        correctOptionIndex: 1,
        explanation:
          "Located in Assam, Kaziranga National Park is a UNESCO World Heritage Site home to the world's largest population of Indian one-horned rhinoceroses.\nअसम में स्थित काजीरंगा राष्ट्रीय उद्यान यूनेस्को विश्व धरोहर स्थल है, जो भारतीय एक सींग वाले गैंडे के लिए प्रसिद्ध है।",
        difficulty: "Easy",
      },
    ],
  },
];

export const SAMPLE_SCAN_TEXT = `RAILWAY RRB NTPC — GENERAL STUDIES & MATH PRACTICE PAPER (BILINGUAL)

Q1. Which planet in our solar system rotates from east to west (retrograde rotation) along with Uranus?
हमारे सौरमंडल का कौन सा ग्रह यूरेनस के साथ पूर्व से पश्चिम दिशा में घूमता है?
(A) Mars / मंगल
(B) Venus / शुक्र
(C) Mercury / बुध
(D) Jupiter / बृहस्पति

Q2. If the simple interest on a sum of money for 3 years at 8% per annum is Rs. 1,200, what is the principal amount?
यदि किसी धनराशि पर 8% वार्षिक दर से 3 वर्षों का साधारण ब्याज ₹1,200 है, तो मूलधन क्या होगा?
(A) Rs. 4,500
(B) Rs. 5,000
(C) Rs. 5,500
(D) Rs. 6,000

Q3. Who was the first Indian woman to win an Olympic medal?
ओलंपिक पदक जीतने वाली पहली भारतीय महिला कौन थीं?
(A) P. T. Usha
(B) Mary Kom
(C) Karnam Malleswari
(D) Saina Nehwal

Q4. The SI unit of electric charge is:
विद्युत आवेश की SI इकाई क्या है?
(A) Ampere
(B) Volt
(C) Coulomb
(D) Ohm

Q5. A and B together can complete a piece of work in 12 days. If A alone can do it in 20 days, in how many days can B alone finish the work?
A और B मिलकर किसी कार्य को 12 दिनों में पूरा करते हैं। यदि A अकेले उसे 20 दिनों में कर सकता है, तो B अकेले कितने दिनों में पूरा करेगा?
(A) 25 days
(B) 30 days
(C) 32 days
(D) 36 days`;
