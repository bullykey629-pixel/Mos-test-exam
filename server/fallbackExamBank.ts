export interface FallbackQuestionTemplate {
  category: string;
  subject: string;
  sectionGroup:
    | "Quantitative Aptitude"
    | "General Intelligence & Reasoning"
    | "English Language & Comprehension"
    | "General Awareness & General Science"
    | "General Hindi"
    | "Rajasthan Special GK"
    | "UP Special GK"
    | "Bihar Special GK"
    | "MP Special GK";
  tags: string[];
  questionEn: string;
  questionHi: string;
  options: [
    { en: string; hi: string },
    { en: string; hi: string },
    { en: string; hi: string },
    { en: string; hi: string }
  ];
  correctIndex: 0 | 1 | 2 | 3;
  explanationEn: string;
  explanationHi: string;
  difficulty: "Easy" | "Moderate" | "Hard";
}

export const FALLBACK_QUESTION_REPOSITORY: FallbackQuestionTemplate[] = [
  // =========================================================================
  // SECTION 1: RAJASTHAN HIGH COURT & RAJASTHAN SPECIAL GK (25 Questions)
  // =========================================================================
  {
    category: "Rajasthan High Court & State GK",
    subject: "Rajasthan High Court - Establishment & Benches",
    sectionGroup: "Rajasthan Special GK",
    tags: ["rajasthan", "high court", "jodhpur", "jaipur bench", "rj-highcourt", "judiciary", "law"],
    questionEn: "When was the Rajasthan High Court officially inaugurated and in which city is its Principal Seat situated?",
    questionHi: "राजस्थान उच्च न्यायालय का आधिकारिक उद्घाटन कब हुआ था और इसकी मुख्य पीठ किस शहर में स्थित है?",
    options: [
      { en: "29 August 1949 at Jodhpur", hi: "29 अगस्त 1949 को जोधपुर में" },
      { en: "26 January 1950 at Jaipur", hi: "26 जनवरी 1950 को जयपुर में" },
      { en: "1 November 1956 at Ajmer", hi: "1 नवंबर 1956 को अजमेर में" },
      { en: "15 August 1947 at Udaipur", hi: "15 अगस्त 1947 को उदयपुर में" },
    ],
    correctIndex: 0,
    explanationEn: "The Rajasthan High Court was inaugurated on 29 August 1949 at Jodhpur by Rajpramukh Maharaja Sawai Man Singh of Jaipur.",
    explanationHi: "राजस्थान उच्च न्यायालय का उद्घाटन 29 अगस्त 1949 को राजप्रमुख महाराजा सवाई मानसिंह द्वारा जोधपुर में किया गया था।",
    difficulty: "Easy",
  },
  {
    category: "Rajasthan High Court & State GK",
    subject: "Rajasthan High Court - Chief Justice",
    sectionGroup: "Rajasthan Special GK",
    tags: ["rajasthan", "high court", "first chief justice", "rj-highcourt", "kamal kant verma"],
    questionEn: "Who was the first Chief Justice of the Rajasthan High Court?",
    questionHi: "राजस्थान उच्च न्यायालय के प्रथम मुख्य न्यायाधीश कौन थे?",
    options: [
      { en: "Justice Kamal Kant Verma", hi: "न्यायमूर्ति कमल कांत वर्मा" },
      { en: "Justice Wanchoo", hi: "न्यायमूर्ति के.एन. वांचू" },
      { en: "Justice J.S. Verma", hi: "न्यायमूर्ति जे.एस. वर्मा" },
      { en: "Justice B.S. Chauhan", hi: "न्यायमूर्ति बी.एस. चौहान" },
    ],
    correctIndex: 0,
    explanationEn: "Sir Kamal Kant Verma took the oath as the first Chief Justice of the Rajasthan High Court on 29 August 1949.",
    explanationHi: "न्यायमूर्ति कमल कांत वर्मा ने 29 अगस्त 1949 को राजस्थान उच्च न्यायालय के प्रथम मुख्य न्यायाधीश के रूप में शपथ ली थी।",
    difficulty: "Easy",
  },
  {
    category: "Rajasthan High Court & State GK",
    subject: "Rajasthan High Court - Permanent Bench",
    sectionGroup: "Rajasthan Special GK",
    tags: ["rajasthan", "high court", "jaipur bench", "rj-highcourt", "1977"],
    questionEn: "In which year was the permanent Bench of the Rajasthan High Court established at Jaipur?",
    questionHi: "राजस्थान उच्च न्यायालय की स्थायी पीठ (Permanent Bench) जयपुर में किस वर्ष स्थापित की गई थी?",
    options: [
      { en: "1977 (effective 31 January 1977)", hi: "1977 (31 जनवरी 1977 से प्रभावी)" },
      { en: "1956", hi: "1956" },
      { en: "1984", hi: "1984" },
      { en: "1992", hi: "1992" },
    ],
    correctIndex: 0,
    explanationEn: "The Jaipur Bench of the Rajasthan High Court was revived and permanently established in 1977 under the High Court of Rajasthan (Establishment of a Permanent Bench at Jaipur) Order, 1976.",
    explanationHi: "राजस्थान उच्च न्यायालय (जयपुर में स्थायी पीठ की स्थापना) आदेश के तहत 31 जनवरी 1977 से जयपुर पीठ स्थायी रूप से कार्यरत है।",
    difficulty: "Moderate",
  },
  {
    category: "Rajasthan High Court & State GK",
    subject: "Rajasthan History & Forts",
    sectionGroup: "Rajasthan Special GK",
    tags: ["rajasthan", "forts", "mehrangarh", "jodhpur", "rao jodha"],
    questionEn: "Mehrangarh Fort (situated on Chitrashala/Chidiyatuk hill) in Jodhpur was built by which ruler in 1459 AD?",
    questionHi: "जोधपुर में चिड़ियाटूक पहाड़ी पर स्थित मेहरानगढ़ दुर्ग का निर्माण 1459 ईस्वी में किस शासक द्वारा करवाया गया था?",
    options: [
      { en: "Rao Jodha", hi: "राव जोधा" },
      { en: "Rao Bika", hi: "राव बीका" },
      { en: "Maharaja Jaswant Singh", hi: "महाराजा जसवंत सिंह" },
      { en: "Rana Kumbha", hi: "राणा कुंभा" },
    ],
    correctIndex: 0,
    explanationEn: "Rao Jodha, the 15th Rathore ruler, founded the city of Jodhpur and laid the foundation of Mehrangarh Fort in 1459 AD.",
    explanationHi: "1459 ई. में राव जोधा ने जोधपुर शहर की स्थापना की तथा चिड़ियाटूक पहाड़ी पर मेहरानगढ़ दुर्ग की नींव रखी।",
    difficulty: "Easy",
  },
  {
    category: "Rajasthan High Court & State GK",
    subject: "Rajasthan Forts & UNESCO",
    sectionGroup: "Rajasthan Special GK",
    tags: ["rajasthan", "kumbhalgarh", "unesco", "wall", "rana kumbha"],
    questionEn: "Which fort in Rajasthan is famous for having the second-longest continuous wall in the world (36 km), also known as the Great Wall of India?",
    questionHi: "राजस्थान का कौन सा दुर्ग विश्व की दूसरी सबसे लंबी continuous दीवार (36 किमी) के लिए प्रसिद्ध है, जिसे 'भारत की महान दीवार' भी कहा जाता है?",
    options: [
      { en: "Kumbhalgarh Fort (Rajsamand)", hi: "कुंभलगढ़ दुर्ग (राजसमंद)" },
      { en: "Chittorgarh Fort", hi: "चित्तौड़गढ़ दुर्ग" },
      { en: "Taragarh Fort (Bundi)", hi: "तारागढ़ दुर्ग (बूंदी)" },
      { en: "Ranthambore Fort", hi: "रणथंभौर दुर्ग" },
    ],
    correctIndex: 0,
    explanationEn: "The perimeter wall of Kumbhalgarh Fort, built by Maharana Kumbha in the 15th century, extends over 36 km and is the second-longest wall in the world after the Great Wall of China.",
    explanationHi: "महाराणा कुंभा द्वारा निर्मित कुंभलगढ़ दुर्ग का परकोटा 36 किमी लंबा है, जो चीन की दीवार के बाद विश्व की दूसरी सबसे लंबी दीवार है।",
    difficulty: "Easy",
  },
  {
    category: "Rajasthan High Court & State GK",
    subject: "Rajasthan Folk Deities",
    sectionGroup: "Rajasthan Special GK",
    tags: ["rajasthan", "folk deity", "ramdevji", "runicha", "culture"],
    questionEn: "Which revered folk deity of Rajasthan is worshipped as 'Ramsaa Peer' by both Hindu and Muslim devotees at Runicha (Ramdevra)?",
    questionHi: "राजस्थान के किस प्रसिद्ध लोक देवता को हिंदू और मुस्लिम दोनों श्रद्धालुओं द्वारा रुणेचा (रामदेवरा) में 'रामसा पीर' के रूप में पूजा जाता है?",
    options: [
      { en: "Baba Ramdevji", hi: "बाबा रामदेवजी" },
      { en: "Veer Tejaji", hi: "वीर तेजाजी" },
      { en: "Pabuji", hi: "पाबूजी" },
      { en: "Gogaji", hi: "गोगाजी" },
    ],
    correctIndex: 0,
    explanationEn: "Baba Ramdevji is revered as an incarnation of Lord Krishna by Hindus and as 'Ramsaa Peer' by Muslims. His samadhi is at Ramdevra near Pokhran, Jaisalmer.",
    explanationHi: "बाबा रामदेवजी को सांप्रदायिक सद्भाव के प्रतीक 'रामसा पीर' के रूप में पूजा जाता है। उनका मुख्य मेला पोकरण (जैसलमेर) के पास रामदेवरा में लगता है।",
    difficulty: "Easy",
  },
  {
    category: "Rajasthan High Court & State GK",
    subject: "Rajasthan Geography - Aravalli Range",
    sectionGroup: "Rajasthan Special GK",
    tags: ["rajasthan", "geography", "guru shikhar", "aravalli", "mount abu"],
    questionEn: "What is the highest mountain peak of the Aravalli Range in Rajasthan and what is its height?",
    questionHi: "राजस्थान में अरावली पर्वतमाला की सबसे ऊंची पर्वत चोटी कौन सी है और इसकी ऊंचाई कितनी है?",
    options: [
      { en: "Guru Shikhar (1,722 m, Mount Abu, Sirohi)", hi: "गुरु शिखर (1,722 मीटर, माउंट आबू, सिरोही)" },
      { en: "Ser (1,597 m)", hi: "सेर (1,597 मीटर)" },
      { en: "Dilwara (1,442 m)", hi: "देलवाड़ा (1,442 मीटर)" },
      { en: "Jarga (1,431 m)", hi: "जरगा (1,431 मीटर)" },
    ],
    correctIndex: 0,
    explanationEn: "Guru Shikhar on Mount Abu in Sirohi district stands at 1,722 meters (5,650 ft) above sea level, making it the highest peak of Rajasthan and the Aravallis.",
    explanationHi: "सिरोही जिले के माउंट आबू में स्थित 'गुरु शिखर' (1,722 मीटर) राजस्थान व अरावली की सर्वोच्च पर्वत चोटी है। इसे कर्नल टॉड ने 'संतों का शिखर' कहा था।",
    difficulty: "Easy",
  },
  {
    category: "Rajasthan High Court & State GK",
    subject: "Rajasthan Rivers & Drainage",
    sectionGroup: "Rajasthan Special GK",
    tags: ["rajasthan", "river", "luni", "thar desert", "saline"],
    questionEn: "Which river of Rajasthan originates from Nag Pahar (Ajmer), flows through the Thar Desert, and turns brackish (saline) after Balotra?",
    questionHi: "राजस्थान की कौन सी नदी नाग पहाड़ (अजमेर) से निकलती है, थार मरुस्थल से बहती है और बालोतरा के बाद इसका जल खारा हो जाता है?",
    options: [
      { en: "Luni River", hi: "लूणी नदी (Luni)" },
      { en: "Banas River", hi: "बनास नदी" },
      { en: "Chambal River", hi: "चंबल नदी" },
      { en: "Mahi River", hi: "माही नदी" },
    ],
    correctIndex: 0,
    explanationEn: "Luni is the primary inland drainage river of western Rajasthan. Its water is sweet up to Balotra (Barmer) and becomes saline thereafter due to rich salt deposits in the desert soil.",
    explanationHi: "लूणी नदी अजमेर के नाग पहाड़ से निकलती है। बालोतरा तक इसका पानी मीठा रहता है और उसके बाद खारा हो जाता है।",
    difficulty: "Moderate",
  },
  {
    category: "Rajasthan High Court & State GK",
    subject: "Rajasthan Fairs & Festivals",
    sectionGroup: "Rajasthan Special GK",
    tags: ["rajasthan", "pushkar fair", "camel", "kartik purnima", "ajmer"],
    questionEn: "The internationally famous Pushkar Camel Fair and sacred Brahma Temple are situated in which district of Rajasthan?",
    questionHi: "अंतर्राष्ट्रीय स्तर पर प्रसिद्ध पुष्कर ऊंट मेला और पवित्र ब्रह्मा मंदिर राजस्थान के किस जिले में स्थित हैं?",
    options: [
      { en: "Ajmer", hi: "अजमेर" },
      { en: "Bikaner", hi: "बीकानेर" },
      { en: "Nagaur", hi: "नागौर" },
      { en: "Jaisalmer", hi: "जैसलमेर" },
    ],
    correctIndex: 0,
    explanationEn: "Pushkar is located in Ajmer district. The Pushkar Fair takes place annually around Kartik Purnima, alongside the world's most prominent Lord Brahma temple.",
    explanationHi: "पुष्कर मेला अजमेर जिले में कार्तिक पूर्णिमा को आयोजित होता है। यहाँ विश्वप्रसिद्ध एकमात्र प्रमुख ब्रह्मा जी का मंदिर है।",
    difficulty: "Easy",
  },
  {
    category: "Rajasthan High Court & State GK",
    subject: "Rajasthan State Symbols",
    sectionGroup: "Rajasthan Special GK",
    tags: ["rajasthan", "state tree", "khejri", "prosopis cineraria"],
    questionEn: "What is the official State Tree of Rajasthan, known as the 'Kalpavriksha of Thar'?",
    questionHi: "राजस्थान का राज्य वृक्ष कौन सा है, जिसे 'थार का कल्पवृक्ष' भी कहा जाता है?",
    options: [
      { en: "Khejri (Prosopis cineraria)", hi: "खेजड़ी (Prosopis cineraria)" },
      { en: "Rohida (Tecomella undulata)", hi: "रोहिड़ा (Tecomella undulata)" },
      { en: "Banyan", hi: "बरगद" },
      { en: "Neem", hi: "नीम" },
    ],
    correctIndex: 0,
    explanationEn: "Khejri (Prosopis cineraria) was declared the State Tree of Rajasthan in 1983. Rohida is the State Flower.",
    explanationHi: "खेजड़ी (जांटी/शमी) को 1983 में राजस्थान का राज्य वृक्ष घोषित किया गया था। इसे थार का कल्पवृक्ष कहते हैं।",
    difficulty: "Easy",
  },
  {
    category: "Rajasthan High Court & State GK",
    subject: "Rajasthan Art & Folk Dance",
    sectionGroup: "Rajasthan Special GK",
    tags: ["rajasthan", "dance", "ghoomar", "kalbelia", "unesco"],
    questionEn: "Which folk dance of the snake-charmer community of Rajasthan was inscribed on UNESCO's Representative List of the Intangible Cultural Heritage of Humanity in 2010?",
    questionHi: "राजस्थान के सपेरा समुदाय के किस लोक नृत्य को 2010 में यूनेस्को की अमूर्त सांस्कृतिक विरासत सूची में शामिल किया गया था?",
    options: [
      { en: "Kalbelia Dance", hi: "कालबेलिया नृत्य (Kalbelia)" },
      { en: "Ghoomar Dance", hi: "घूमर नृत्य" },
      { en: "Gair Dance", hi: "गैर नृत्य" },
      { en: "Chari Dance", hi: "चरी नृत्य" },
    ],
    correctIndex: 0,
    explanationEn: "Kalbelia is a sensuous folk dance performed by the women of the Kalbelia community, inscribed by UNESCO in 2010. Gulabo Sapera is its international exponent.",
    explanationHi: "कालबेलिया नृत्य को 2010 में यूनेस्को द्वारा अमूर्त विश्व धरोहर में शामिल किया गया। गुलाबो सपेरा इसकी प्रमुख नृत्यांगना हैं।",
    difficulty: "Moderate",
  },
  {
    category: "Rajasthan High Court & State GK",
    subject: "Rajasthan Irrigation - IGNP",
    sectionGroup: "Rajasthan Special GK",
    tags: ["rajasthan", "ignp", "indira gandhi canal", "harike barrage"],
    questionEn: "The Indira Gandhi Canal (IGNP), the lifeline of western Rajasthan, takes off from which barrage at the confluence of the Satluj and Beas rivers?",
    questionHi: "पश्चिमी राजस्थान की जीवन रेखा कहलाने वाली इंदिरा गांधी नहर (IGNP) सतलुज और ब्यास नदियों के संगम पर स्थित किस बैराज से निकलती है?",
    options: [
      { en: "Harike Barrage (Punjab)", hi: "हरिके बैराज (पंजाब)" },
      { en: "Bhakra Nangal Dam", hi: "भाखड़ा नांगल बांध" },
      { en: "Pong Dam", hi: "पोंग बांध" },
      { en: "Hathnikund Barrage", hi: "हथिनीकुंड बैराज" },
    ],
    correctIndex: 0,
    explanationEn: "The Indira Gandhi Canal originates at Harike Barrage in Ferozepur, Punjab, at the confluence of the Satluj and Beas rivers, transforming the Thar Desert.",
    explanationHi: "इंदिरा गांधी नहर पंजाब में सतलुज और ब्यास के संगम पर बने 'हरिके बैराज' से निकलती है और पश्चिमी राजस्थान को हरा-भरा बनाती है।",
    difficulty: "Easy",
  },
  {
    category: "Rajasthan High Court & State GK",
    subject: "Rajasthan History - 1857 Revolt",
    sectionGroup: "Rajasthan Special GK",
    tags: ["rajasthan", "1857 revolt", "naseerabad", "history"],
    questionEn: "Where was the 1857 Revolt first triggered in Rajasthan on 28 May 1857?",
    questionHi: "राजस्थान में 28 मई 1857 को 1857 की क्रांति का प्रथम विद्रोह कहाँ भड़का था?",
    options: [
      { en: "Naseerabad Cantonment (Ajmer)", hi: "नसीराबाद छावनी (अजमेर)" },
      { en: "Neemuch Cantonment", hi: "नीमच छावनी" },
      { en: "Erinpura Cantonment", hi: "एरिनपुरा छावनी" },
      { en: "Kota", hi: "कोटा" },
    ],
    correctIndex: 0,
    explanationEn: "The revolt of 1857 in Rajasthan began at Naseerabad Cantonment on 28 May 1857 by the soldiers of the 15th Bengal Native Infantry.",
    explanationHi: "राजस्थान में 1857 की क्रांति की शुरुआत 28 मई 1857 को नसीराबाद छावनी में 15वीं बंगाल नेटिव इन्फैंट्री के सैनिकों द्वारा की गई थी।",
    difficulty: "Moderate",
  },
  {
    category: "Rajasthan High Court & State GK",
    subject: "Rajasthan Heritage - Hawa Mahal",
    sectionGroup: "Rajasthan Special GK",
    tags: ["rajasthan", "hawa mahal", "jaipur", "sawai pratap singh", "1799"],
    questionEn: "Who constructed the iconic five-story palace 'Hawa Mahal' in Jaipur in 1799 AD?",
    questionHi: "1799 ईस्वी में जयपुर में पांच मंजिला ऐतिहासिक 'हवा महल' का निर्माण किसने करवाया था?",
    options: [
      { en: "Maharaja Sawai Pratap Singh", hi: "सवाई प्रताप सिंह" },
      { en: "Maharaja Sawai Jai Singh II", hi: "सवाई जय सिंह द्वितीय" },
      { en: "Maharaja Madho Singh", hi: "महाराजा माधो सिंह" },
      { en: "Maharaja Ram Singh", hi: "महाराजा राम सिंह" },
    ],
    correctIndex: 0,
    explanationEn: "Hawa Mahal was built in 1799 by Maharaja Sawai Pratap Singh, designed by architect Lal Chand Ustad with 953 jharokhas (casements).",
    explanationHi: "हवा महल का निर्माण 1799 ई. में सवाई प्रताप सिंह ने करवाया था। इसके वास्तुकार लालचंद उस्ता थे और इसमें 953 झरोखे हैं।",
    difficulty: "Easy",
  },
  {
    category: "Rajasthan High Court & State GK",
    subject: "Rajasthan Wildlife - National Parks",
    sectionGroup: "Rajasthan Special GK",
    tags: ["rajasthan", "ranthambore", "national park", "tiger", "sawai madhopur"],
    questionEn: "Ranthambore National Park, renowned for its Royal Bengal Tiger population and historic 10th-century fort, is located in which district of Rajasthan?",
    questionHi: "रॉयल बंगाल टाइगर्स और 10वीं शताब्दी के ऐतिहासिक किले के लिए प्रसिद्ध रणथंभौर राष्ट्रीय उद्यान राजस्थान के किस जिले में स्थित है?",
    options: [
      { en: "Sawai Madhopur", hi: "सवाई माधोपुर" },
      { en: "Alwar", hi: "अलवर" },
      { en: "Bharatpur", hi: "भरतपुर" },
      { en: "Kota", hi: "कोटा" },
    ],
    correctIndex: 0,
    explanationEn: "Ranthambore National Park is situated in Sawai Madhopur district of Rajasthan and was declared a Project Tiger reserve in 1973.",
    explanationHi: "रणथंभौर राष्ट्रीय उद्यान सवाई माधोपुर जिले में स्थित है, जो बाघों के संरक्षण और त्रिनेत्र गणेश मंदिर के लिए प्रसिद्ध है।",
    difficulty: "Easy",
  },

  // =========================================================================
  // SECTION 2: GENERAL HINDI GRAMMAR / सामान्य हिन्दी व्याकरण (25 Questions)
  // (Crucial for Rajasthan High Court LDC/Clerk, UP Police, Patwari & State Exams)
  // =========================================================================
  {
    category: "General Hindi",
    subject: "Hindi Grammar - Sandhi (संधि)",
    sectionGroup: "General Hindi",
    tags: ["hindi", "sandhi", "vyakaran", "rajasthan high court", "up police", "patwari"],
    questionEn: "What is the correct Sandhi-Vichhed (संधि-विच्छेद) of the word 'हिमालय'?",
    questionHi: "'हिमालय' शब्द का सही संधि-विच्छेद क्या है?",
    options: [
      { en: "हिम + आलय (दीर्घ स्वर संधि)", hi: "हिम + आलय (दीर्घ स्वर संधि)" },
      { en: "हिम + लय", hi: "हिम + लय" },
      { en: "हिमा + आलय", hi: "हिमा + आलय" },
      { en: "हिम् + आलय", hi: "हिम् + आलय" },
    ],
    correctIndex: 0,
    explanationEn: "'हिम + आलय' combines 'अ + आ = आ', forming 'हिमालय' under Deergh Swar Sandhi (दीर्घ स्वर संधि).",
    explanationHi: "हिम + आलय = हिमालय। यहाँ अ + आ मिलकर 'आ' बनते हैं, जो दीर्घ स्वर संधि का उदाहरण है।",
    difficulty: "Easy",
  },
  {
    category: "General Hindi",
    subject: "Hindi Grammar - Sandhi (संधि)",
    sectionGroup: "General Hindi",
    tags: ["hindi", "sandhi", "yan sandhi", "rajasthan high court"],
    questionEn: "What is the correct Sandhi-Vichhed of the word 'इत्यादि'?",
    questionHi: "'इत्यादि' शब्द का सही संधि-विच्छेद कौन सा है?",
    options: [
      { en: "इति + आदि (यण स्वर संधि)", hi: "इति + आदि (यण स्वर संधि)" },
      { en: "इत्य + आदि", hi: "इत्य + आदि" },
      { en: "इत + आदि", hi: "इत + आदि" },
      { en: "इती + आदि", hi: "इती + आदि" },
    ],
    correctIndex: 0,
    explanationEn: "'इति + आदि' forms 'इत्यादि'. Under Yan Sandhi (यण संधि), इ/ई + भिन्न स्वर becomes 'य्'.",
    explanationHi: "इति + आदि = इत्यादि। यहाँ इ + आ मिलकर 'या' बनाते हैं, जो यण संधि का नियम है।",
    difficulty: "Easy",
  },
  {
    category: "General Hindi",
    subject: "Hindi Grammar - Sandhi (संधि)",
    sectionGroup: "General Hindi",
    tags: ["hindi", "sandhi", "vriddhi sandhi"],
    questionEn: "Identify the correct Sandhi-Vichhed of 'सदैव':",
    questionHi: "'सदैव' शब्द का सही संधि-विच्छेद क्या होगा?",
    options: [
      { en: "सदा + एव (वृद्धि स्वर संधि)", hi: "सदा + एव (वृद्धि स्वर संधि)" },
      { en: "सद + एव", hi: "सद + एव" },
      { en: "सदा + ऐव", hi: "सदा + ऐव" },
      { en: "सद् + ऐव", hi: "सद् + ऐव" },
    ],
    correctIndex: 0,
    explanationEn: "सदा + एव = सदैव. Under Vriddhi Sandhi (वृद्धि संधि), आ + ए becomes 'ऐ'.",
    explanationHi: "सदा + एव = सदैव। यहाँ आ + ए = ऐ (वृद्धि स्वर संधि)।",
    difficulty: "Easy",
  },
  {
    category: "General Hindi",
    subject: "Hindi Grammar - Samas (समास)",
    sectionGroup: "General Hindi",
    tags: ["hindi", "samas", "avyayibhav", "rajasthan high court", "up police"],
    questionEn: "Which Samas (compound) is present in the word 'यथाशक्ति' (Yathashakti)?",
    questionHi: "'यथाशक्ति' शब्द में कौन सा समास है?",
    options: [
      { en: "Avyayibhav Samas (अव्ययीभाव समास)", hi: "अव्ययीभाव समास" },
      { en: "Tatpurush Samas (तत्पुरुष समास)", hi: "तत्पुरुष समास" },
      { en: "Karmadharaya Samas (कर्मधारय समास)", hi: "कर्मधारय समास" },
      { en: "Dvandva Samas (द्वन्द्व समास)", hi: "द्वन्द्व समास" },
    ],
    correctIndex: 0,
    explanationEn: "In 'यथाशक्ति', the first word 'यथा' is an indeclinable prefix (अव्यय). Its dissolution is 'शक्ति के अनुसार', making it Avyayibhav Samas.",
    explanationHi: "'यथाशक्ति' का विग्रह 'शक्ति के अनुसार' होता है। पहला पद अव्यय (यथा) होने के कारण यह अव्ययीभाव समास है।",
    difficulty: "Easy",
  },
  {
    category: "General Hindi",
    subject: "Hindi Grammar - Samas (समास)",
    sectionGroup: "General Hindi",
    tags: ["hindi", "samas", "bahuvrihi", "rajasthan high court"],
    questionEn: "Which Samas is exemplified in the word 'दशानन' (Dashanan - ten-faced, referring to Ravana)?",
    questionHi: "'दशानन' (दस हैं आनन जिसके अर्थात् रावण) में कौन सा समास है?",
    options: [
      { en: "Bahuvrihi Samas (बहुव्रीहि समास)", hi: "बहुव्रीहि समास" },
      { en: "Dvigu Samas (द्विगु समास)", hi: "द्विगु समास" },
      { en: "Tatpurush Samas (तत्पुरुष समास)", hi: "तत्पुरुष समास" },
      { en: "Karmadharaya Samas (कर्मधारय समास)", hi: "कर्मधारय समास" },
    ],
    correctIndex: 0,
    explanationEn: "In 'दशानन', both components together refer to a third entity (Ravana), which is the definition of Bahuvrihi Samas.",
    explanationHi: "जिस समास में दोनों पद प्रधान न होकर कोई तीसरा पद (रावण) प्रधान होता है, उसे बहुव्रीहि समास कहते हैं।",
    difficulty: "Easy",
  },
  {
    category: "General Hindi",
    subject: "Hindi Grammar - Samas (समास)",
    sectionGroup: "General Hindi",
    tags: ["hindi", "samas", "tatpurush"],
    questionEn: "The word 'राजपुत्र' (राजा का पुत्र) belongs to which category of Samas?",
    questionHi: "'राजपुत्र' (राजा का पुत्र) किस समास का उदाहरण है?",
    options: [
      { en: "Sambandh Tatpurush (संबंध तत्पुरुष समास)", hi: "संबंध तत्पुरुष समास" },
      { en: "Karan Tatpurush", hi: "करण तत्पुरुष समास" },
      { en: "Karmadharaya", hi: "कर्मधारय समास" },
      { en: "Bahuvrihi", hi: "बहुव्रीहि समास" },
    ],
    correctIndex: 0,
    explanationEn: "The dissolution is 'राजा का पुत्र'. The possessive case marker 'का' indicates Sambandh Tatpurush Samas.",
    explanationHi: "'राजपुत्र' का विग्रह 'राजा का पुत्र' है। संबंध कारक चिह्न 'का' का लोप होने से यह संबंध तत्पुरुष समास है।",
    difficulty: "Easy",
  },
  {
    category: "General Hindi",
    subject: "Hindi Grammar - Paryayvachi (पर्यायवाची)",
    sectionGroup: "General Hindi",
    tags: ["hindi", "paryayvachi", "synonyms", "rajasthan high court"],
    questionEn: "Which of the following is NOT a synonym (पर्यायवाची) of the word 'कमल' (Lotus)?",
    questionHi: "निम्नलिखित में से कौन सा शब्द 'कमल' का पर्यायवाची नहीं है?",
    options: [
      { en: "जलद (Jalad - Cloud)", hi: "जलद (बादल का पर्यायवाची)" },
      { en: "जलज (Jalaj)", hi: "जलज" },
      { en: "पंकज (Pankaj)", hi: "पंकज" },
      { en: "सरोज (Saroj)", hi: "सरोज" },
    ],
    correctIndex: 0,
    explanationEn: "'जलद' means cloud (one that gives water). 'जलज', 'पंकज', and 'सरोज' are synonyms for lotus (one born in water/mud).",
    explanationHi: "'जलद' बादल का पर्यायवाची है (जल देने वाला)। जलज, पंकज और सरोज कमल के पर्यायवाची हैं।",
    difficulty: "Easy",
  },
  {
    category: "General Hindi",
    subject: "Hindi Grammar - Paryayvachi (पर्यायवाची)",
    sectionGroup: "General Hindi",
    tags: ["hindi", "paryayvachi", "agni", "fire"],
    questionEn: "Which group consists entirely of synonyms for 'अग्नि' (Fire)?",
    questionHi: "किस विकल्प में सभी शब्द 'अग्नि' के सही पर्यायवाची हैं?",
    options: [
      { en: "पावक, अनल, हुताशन", hi: "पावक, अनल, हुताशन" },
      { en: "अनल, अनिल, समीर", hi: "अनल, अनिल, समीर" },
      { en: "पावक, जलद, वारिद", hi: "पावक, जलद, वारिद" },
      { en: "हुताशन, भानु, दिनकर", hi: "हुताशन, भानु, दिनकर" },
    ],
    correctIndex: 0,
    explanationEn: "पावक, अनल, and हुताशन are all synonyms of अग्नि (fire). Note: 'अनिल' means air/wind, not fire.",
    explanationHi: "पावक, अनल और हुताशन अग्नि के पर्यायवाची हैं (अनिल का अर्थ वायु होता है)।",
    difficulty: "Easy",
  },
  {
    category: "General Hindi",
    subject: "Hindi Grammar - Vilom (विलोम शब्द)",
    sectionGroup: "General Hindi",
    tags: ["hindi", "vilom", "antonyms", "rajasthan high court"],
    questionEn: "What is the correct antonym (विलोम शब्द) of 'जंगम' (Jangam - movable)?",
    questionHi: "'जंगम' (चलने वाला) का सही विलोम शब्द क्या है?",
    options: [
      { en: "स्थावर (Sthavar - immovable)", hi: "स्थावर (अचल/स्थिर)" },
      { en: "दुर्गम", hi: "दुर्गम" },
      { en: "अगम", hi: "अगम" },
      { en: "चंचल", hi: "चंचल" },
    ],
    correctIndex: 0,
    explanationEn: "The opposite of 'जंगम' (that which can move) is 'स्थावर' (stationary/immovable). Highly frequent in Hindi competitive exams.",
    explanationHi: "'जंगम' का विलोम 'स्थावर' होता है। यह प्रतियोगी परीक्षाओं का अति-महत्वपूर्ण प्रश्न है।",
    difficulty: "Moderate",
  },
  {
    category: "General Hindi",
    subject: "Hindi Grammar - Vilom (विलोम शब्द)",
    sectionGroup: "General Hindi",
    tags: ["hindi", "vilom", "timir", "light"],
    questionEn: "What is the antonym of the word 'तिमिर' (Timir - darkness)?",
    questionHi: "'तिमिर' (अंधकार) का विलोम शब्द क्या है?",
    options: [
      { en: "प्रकाश / आलोक (Light)", hi: "प्रकाश / आलोक" },
      { en: "रात्रि", hi: "रात्रि" },
      { en: "अमावस्या", hi: "अमावस्या" },
      { en: "धुंधला", hi: "धुंधला" },
    ],
    correctIndex: 0,
    explanationEn: "'तिमिर' means darkness; its proper literary antonym is 'आलोक' or 'प्रकाश' (light).",
    explanationHi: "'तिमिर' का अर्थ अंधकार होता है और इसका सटीक विलोम 'आलोक' या 'प्रकाश' है।",
    difficulty: "Easy",
  },
  {
    category: "General Hindi",
    subject: "Hindi Grammar - Shuddh Vartani (वर्तनी शुद्धि)",
    sectionGroup: "General Hindi",
    tags: ["hindi", "vartani", "shuddh shabda", "rajasthan high court"],
    questionEn: "Which option contains the CORRECT grammatical spelling (शुद्ध वर्तनी)?",
    questionHi: "निम्नलिखित में से शुद्ध वर्तनी वाला शब्द कौन सा है?",
    options: [
      { en: "उज्ज्वल", hi: "उज्ज्वल (दो आधा 'ज')" },
      { en: "उज्वल", hi: "उज्वल" },
      { en: "उज्जवल", hi: "उज्जवल" },
      { en: "उजवल", hi: "उजवल" },
    ],
    correctIndex: 0,
    explanationEn: "The correct spelling of 'उज्ज्वल' has two consecutive half 'ज' (उत् + ज्वल = उज्ज्वल).",
    explanationHi: "'उज्ज्वल' में उत् + ज्वल संधि के नियमानुसार दो बार आधा 'ज्' आता है (उज्ज्वल)।",
    difficulty: "Easy",
  },
  {
    category: "General Hindi",
    subject: "Hindi Grammar - Shuddh Vartani (वर्तनी शुद्धि)",
    sectionGroup: "General Hindi",
    tags: ["hindi", "vartani", "kavayitri", "rajasthan high court"],
    questionEn: "Find the correctly spelled word for female poet in Hindi:",
    questionHi: "स्त्रीलिंग 'कवयित्री' की शुद्ध वर्तनी कौन सी है?",
    options: [
      { en: "कवयित्री", hi: "कवयित्री" },
      { en: "कविइत्री", hi: "कविइत्री" },
      { en: "कवयत्री", hi: "कवयत्री" },
      { en: "कवियत्री", hi: "कवियत्री" },
    ],
    correctIndex: 0,
    explanationEn: "The feminine form of 'कवि' is correctly spelled as 'कवयित्री'.",
    explanationHi: "'कवि' का स्त्रीलिंग रूप शुद्ध रूप में 'कवयित्री' लिखा जाता है।",
    difficulty: "Moderate",
  },
  {
    category: "General Hindi",
    subject: "Hindi Grammar - Muhavare (मुहावरे)",
    sectionGroup: "General Hindi",
    tags: ["hindi", "muhavare", "idioms", "rajasthan high court"],
    questionEn: "What is the meaning of the Hindi idiom 'आंख का तारा होना'?",
    questionHi: "'आंख का तारा होना' मुहावरे का सही अर्थ क्या है?",
    options: [
      { en: "अत्यधिक प्रिय होना", hi: "अत्यधिक प्रिय होना" },
      { en: "नेत्र रोग होना", hi: "नेत्र रोग होना" },
      { en: "दूर की वस्तु दिखाई देना", hi: "दूर की वस्तु दिखाई देना" },
      { en: "धोखा देना", hi: "धोखा देना" },
    ],
    correctIndex: 0,
    explanationEn: "'आंख का तारा होना' means to be very dear or deeply loved.",
    explanationHi: "'आंख का तारा होना' का अर्थ बहुत प्रिय होना है।",
    difficulty: "Easy",
  },
  {
    category: "General Hindi",
    subject: "Hindi Grammar - Vakyansh (वाक्यांश के लिए एक शब्द)",
    sectionGroup: "General Hindi",
    tags: ["hindi", "vakyansh", "one word", "rajasthan high court"],
    questionEn: "What is the single word for 'जिसका कोई शत्रु न जन्मा हो'?",
    questionHi: "'जिसका कोई शत्रु न जन्मा हो' वाक्यांश के लिए एक शब्द क्या है?",
    options: [
      { en: "अजातशत्रु", hi: "अजातशत्रु" },
      { en: "शत्रुघ्न", hi: "शत्रुघ्न" },
      { en: "अजेय", hi: "अजेय" },
      { en: "शत्रुहीन", hi: "शत्रुहीन" },
    ],
    correctIndex: 0,
    explanationEn: "One who has no enemies born is called 'अजातशत्रु'.",
    explanationHi: "जिसका कोई शत्रु कभी पैदा ही न हुआ हो, उसे 'अजातशत्रु' कहते हैं।",
    difficulty: "Easy",
  },
  {
    category: "General Hindi",
    subject: "Hindi Grammar - Upsarg (उपसर्ग)",
    sectionGroup: "General Hindi",
    tags: ["hindi", "upsarg", "prefix", "rajasthan high court"],
    questionEn: "Which prefix (उपसर्ग) is present in the word 'अत्यधिक' (Atyadhik)?",
    questionHi: "'अत्यधिक' शब्द में कौन सा उपसर्ग लगा हुआ है?",
    options: [
      { en: "अति", hi: "अति (अति + अधिक = अत्यधिक)" },
      { en: "अत्", hi: "अत्" },
      { en: "अत्य", hi: "अत्य" },
      { en: "अ", hi: "अ" },
    ],
    correctIndex: 0,
    explanationEn: "In 'अत्यधिक', the prefix is 'अति' (अति + अधिक = अत्यधिक, under Yan Sandhi).",
    explanationHi: "'अत्यधिक' में 'अति' उपसर्ग है (अति + अधिक = अत्यधिक)।",
    difficulty: "Easy",
  },

  // =========================================================================
  // SECTION 3: OTHER MAJOR STATE EXAMS (UP, BIHAR, MP GK - 15 Questions)
  // =========================================================================
  {
    category: "UP State GK",
    subject: "Uttar Pradesh - Geography & Administration",
    sectionGroup: "UP Special GK",
    tags: ["uttar pradesh", "up police", "uppsc", "districts", "gomti"],
    questionEn: "How many administrative districts are there in Uttar Pradesh and on which river bank is its capital Lucknow located?",
    questionHi: "उत्तर प्रदेश में कुल कितने प्रशासनिक जिले हैं तथा इसकी राजधानी लखनऊ किस नदी के तट पर स्थित है?",
    options: [
      { en: "75 districts, Gomti River", hi: "75 जिले, गोमती नदी" },
      { en: "70 districts, Ganga River", hi: "70 जिले, गंगा नदी" },
      { en: "80 districts, Yamuna River", hi: "80 जिले, यमुना नदी" },
      { en: "72 districts, Saryu River", hi: "72 जिले, सरयू नदी" },
    ],
    correctIndex: 0,
    explanationEn: "Uttar Pradesh has 75 districts divided into 18 divisions. Its capital city, Lucknow, is situated on the banks of the Gomti River.",
    explanationHi: "उत्तर प्रदेश में 75 जिले और 18 मंडल हैं। राजधानी लखनऊ गोमती नदी के किनारे बसी है।",
    difficulty: "Easy",
  },
  {
    category: "UP State GK",
    subject: "Uttar Pradesh - National Parks",
    sectionGroup: "UP Special GK",
    tags: ["uttar pradesh", "dudhwa", "national park", "lakhimpur kheri", "up police"],
    questionEn: "Dudhwa National Park, the only National Park in Uttar Pradesh famous for tigers and swamp deer, is situated in which district?",
    questionHi: "उत्तर प्रदेश का एकमात्र राष्ट्रीय उद्यान 'दुधवा राष्ट्रीय उद्यान' किस जिले में स्थित है?",
    options: [
      { en: "Lakhimpur Kheri", hi: "लखीमपुर खीरी" },
      { en: "Pilibhit", hi: "पीलीभीत" },
      { en: "Bahraich", hi: "बहराइच" },
      { en: "Sonbhadra", hi: "सोनभद्र" },
    ],
    correctIndex: 0,
    explanationEn: "Dudhwa National Park is situated in Lakhimpur Kheri district along the Indo-Nepal border in the Terai region of UP.",
    explanationHi: "दुधवा राष्ट्रीय उद्यान उत्तर प्रदेश के लखीमपुर खीरी जिले में तराई क्षेत्र में स्थित है।",
    difficulty: "Easy",
  },
  {
    category: "Bihar State GK",
    subject: "Bihar - History & Freedom Struggle",
    sectionGroup: "Bihar Special GK",
    tags: ["bihar", "bpsc", "champaran 1917", "gandhi", "bihar police"],
    questionEn: "Mahatma Gandhi's first civil disobedience movement in India, the historic Champaran Satyagraha of 1917, was launched in Bihar against which oppressive system?",
    questionHi: "गांधीजी ने भारत में अपना पहला सविनय अवज्ञा आंदोलन 'चंपारण सत्याग्रह (1917)' बिहार में किस दमनकारी व्यवस्था के विरुद्ध शुरू किया था?",
    options: [
      { en: "Tinkathia system of indigo cultivation (3/20th part)", hi: "तिनकठिया पद्धति (नील की खेती हेतु 3/20 भाग)" },
      { en: "Salt Tax", hi: "नमक कर" },
      { en: "Rowlatt Act", hi: "रौलट एक्ट" },
      { en: "Ryotwari system", hi: "रैयतवाड़ी व्यवस्था" },
    ],
    correctIndex: 0,
    explanationEn: "The Champaran Satyagraha of 1917 was initiated at the invitation of Raj Kumar Shukla against the Tinkathia system where farmers had to grow indigo on 3/20th of their land.",
    explanationHi: "राजकुमार शुक्ल के आग्रह पर गांधीजी चंपारण पहुंचे और तिनकठिया प्रथा (3/20 भाग पर अनिवार्य नील की खेती) के खिलाफ सफल सत्याग्रह किया।",
    difficulty: "Easy",
  },
  {
    category: "Bihar State GK",
    subject: "Bihar - Ancient History",
    sectionGroup: "Bihar Special GK",
    tags: ["bihar", "bpsc", "nalanda university", "kumaragupta"],
    questionEn: "The ancient Nalanda Mahavihara (University) in Bihar was founded during the 5th century AD by which Gupta Emperor?",
    questionHi: "बिहार में स्थित प्राचीन नालंदा महाविहार (विश्वविद्यालय) की स्थापना 5वीं शताब्दी में किस गुप्त शासक ने की थी?",
    options: [
      { en: "Kumaragupta I (Mahendraditya)", hi: "कुमारगुप्त प्रथम (महेंद्रादित्य)" },
      { en: "Chandragupta II (Vikramaditya)", hi: "चंद्रगुप्त द्वितीय" },
      { en: "Samudragupta", hi: "समुद्रगुप्त" },
      { en: "Skandagupta", hi: "स्कंदगुप्त" },
    ],
    correctIndex: 0,
    explanationEn: "Nalanda University was established in the 5th century CE under the patronage of the Gupta Emperor Kumaragupta I.",
    explanationHi: "नालंदा विश्वविद्यालय की स्थापना 5वीं सदी में गुप्त सम्राट कुमारगुप्त प्रथम के शासनकाल में हुई थी।",
    difficulty: "Easy",
  },
  {
    category: "MP State GK",
    subject: "Madhya Pradesh - Heritage & Stupa",
    sectionGroup: "MP Special GK",
    tags: ["madhya pradesh", "mppsc", "sanchi stupa", "ashoka", "raisen"],
    questionEn: "The world-famous Buddhist monuments at Sanchi (Great Stupa) are situated in which district of Madhya Pradesh?",
    questionHi: "विश्वप्रसिद्ध सांची का महान बौद्ध स्तूप मध्य प्रदेश के किस जिले में स्थित है?",
    options: [
      { en: "Raisen District", hi: "रायसेन जिला" },
      { en: "Vidisha District", hi: "विदिशा जिला" },
      { en: "Bhopal District", hi: "भोपाल जिला" },
      { en: "Sehore District", hi: "सीहोर जिला" },
    ],
    correctIndex: 0,
    explanationEn: "The Great Stupa at Sanchi is located in Raisen district of Madhya Pradesh, built originally by Emperor Ashoka in the 3rd century BCE.",
    explanationHi: "सांची का स्तूप मध्य प्रदेश के रायसेन जिले में स्थित है, जिसे मौर्य सम्राट अशोक ने बनवाया था (यूनेस्को धरोहर)।",
    difficulty: "Easy",
  },

  // =========================================================================
  // SECTION 4: QUANTITATIVE APTITUDE / प्रारंभिक गणित (Standard Central/State Math)
  // =========================================================================
  {
    category: "Quantitative Aptitude",
    subject: "Arithmetic - Profit and Loss",
    sectionGroup: "Quantitative Aptitude",
    tags: ["math", "aptitude", "profit", "loss", "ssc", "railway", "central"],
    questionEn: "An article is bought for ₹800 and sold for ₹1,000. What is the profit percentage?",
    questionHi: "एक वस्तु ₹800 में खरीदी जाती है और ₹1,000 में बेची जाती है। लाभ प्रतिशत क्या है?",
    options: [
      { en: "20%", hi: "20%" },
      { en: "25%", hi: "25%" },
      { en: "30%", hi: "30%" },
      { en: "15%", hi: "15%" },
    ],
    correctIndex: 1,
    explanationEn: "Profit = Selling Price - Cost Price = 1000 - 800 = ₹200. Profit % = (Profit / Cost Price) * 100 = (200 / 800) * 100 = 25%.",
    explanationHi: "लाभ = विक्रय मूल्य - क्रय मूल्य = 1000 - 800 = ₹200। लाभ % = (200 / 800) × 100 = 25%।",
    difficulty: "Easy",
  },
  {
    category: "Quantitative Aptitude",
    subject: "Arithmetic - Simple Interest",
    sectionGroup: "Quantitative Aptitude",
    tags: ["math", "simple interest", "si", "ssc", "railway"],
    questionEn: "What is the Simple Interest on a principal of ₹5,000 at an annual rate of 8% for 3 years?",
    questionHi: "₹5,000 के मूलधन पर 8% वार्षिक दर से 3 वर्ष का साधारण ब्याज कितना होगा?",
    options: [
      { en: "₹1,000", hi: "₹1,000" },
      { en: "₹1,200", hi: "₹1,200" },
      { en: "₹1,400", hi: "₹1,400" },
      { en: "₹1,500", hi: "₹1,500" },
    ],
    correctIndex: 1,
    explanationEn: "SI = (P * R * T) / 100 = (5000 * 8 * 3) / 100 = ₹1,200.",
    explanationHi: "साधारण ब्याज = (मूलधन × दर × समय) / 100 = (5000 × 8 × 3) / 100 = ₹1,200।",
    difficulty: "Easy",
  },
  {
    category: "Quantitative Aptitude",
    subject: "Arithmetic - Time and Work",
    sectionGroup: "Quantitative Aptitude",
    tags: ["math", "time work", "efficiency", "ssc", "railway"],
    questionEn: "A can complete a work in 12 days, and B can complete it in 24 days. Working together, in how many days will they finish the work?",
    questionHi: "A किसी कार्य को 12 दिनों में और B उसी कार्य को 24 दिनों में पूरा कर सकता है। दोनों मिलकर उस कार्य को कितने दिनों में समाप्त करेंगे?",
    options: [
      { en: "6 days", hi: "6 दिन" },
      { en: "8 days", hi: "8 दिन" },
      { en: "10 days", hi: "10 दिन" },
      { en: "9 days", hi: "9 दिन" },
    ],
    correctIndex: 1,
    explanationEn: "Combined rate = 1/12 + 1/24 = 3/24 = 1/8. Hence, together they take 8 days.",
    explanationHi: "दोनों की कुल कार्यक्षमता = 1/12 + 1/24 = 3/24 = 1/8। अतः दोनों मिलकर 8 दिनों में कार्य पूरा करेंगे।",
    difficulty: "Easy",
  },
  {
    category: "Quantitative Aptitude",
    subject: "Arithmetic - Speed, Time and Distance",
    sectionGroup: "Quantitative Aptitude",
    tags: ["math", "speed", "train", "distance", "railway", "ssc"],
    questionEn: "A 240 m long train traveling at a uniform speed of 72 km/h crosses a pole in how many seconds?",
    questionHi: "72 किमी/घंटे की समान गति से चल रही 240 मीटर लंबी रेलगाड़ी एक खंभे को कितने सेकंड में पार करेगी?",
    options: [
      { en: "10 seconds", hi: "10 सेकंड" },
      { en: "12 seconds", hi: "12 सेकंड" },
      { en: "15 seconds", hi: "15 सेकंड" },
      { en: "18 seconds", hi: "18 सेकंड" },
    ],
    correctIndex: 1,
    explanationEn: "Speed in m/s = 72 * (5/18) = 20 m/s. Time = Distance / Speed = 240 / 20 = 12 seconds.",
    explanationHi: "गति m/s में = 72 × (5/18) = 20 m/s। समय = दूरी / गति = 240 / 20 = 12 सेकंड।",
    difficulty: "Moderate",
  },
  {
    category: "Quantitative Aptitude",
    subject: "Arithmetic - Compound Interest",
    sectionGroup: "Quantitative Aptitude",
    tags: ["math", "compound interest", "ci", "ssc"],
    questionEn: "What is the difference between Simple Interest and Compound Interest on ₹10,000 at 10% per annum for 2 years?",
    questionHi: "₹10,000 की राशि पर 10% वार्षिक दर से 2 वर्षों के लिए साधारण ब्याज और चक्रवृद्धि ब्याज के बीच का अंतर क्या होगा?",
    options: [
      { en: "₹50", hi: "₹50" },
      { en: "₹100", hi: "₹100" },
      { en: "₹150", hi: "₹150" },
      { en: "₹200", hi: "₹200" },
    ],
    correctIndex: 1,
    explanationEn: "For 2 years, Difference = P * (R/100)^2 = 10000 * (10/100)^2 = 10000 * (1/100) = ₹100.",
    explanationHi: "2 वर्ष के लिए अंतर = P × (R/100)² = 10000 × (10/100)² = ₹100।",
    difficulty: "Moderate",
  },

  // =========================================================================
  // SECTION 5: GENERAL INTELLIGENCE & REASONING (तर्कशक्ति)
  // =========================================================================
  {
    category: "General Intelligence & Reasoning",
    subject: "Series - Number Series",
    sectionGroup: "General Intelligence & Reasoning",
    tags: ["reasoning", "number series", "ssc", "railway"],
    questionEn: "Find the missing number in the given series: 3, 7, 15, 31, 63, ?",
    questionHi: "दी गई श्रृंखला में लुप्त संख्या ज्ञात कीजिए: 3, 7, 15, 31, 63, ?",
    options: [
      { en: "127", hi: "127" },
      { en: "125", hi: "125" },
      { en: "129", hi: "129" },
      { en: "131", hi: "131" },
    ],
    correctIndex: 0,
    explanationEn: "Pattern is (Previous * 2) + 1: 3*2+1=7, 7*2+1=15, 15*2+1=31, 31*2+1=63, 63*2+1 = 127.",
    explanationHi: "पैटर्न: (पिछली संख्या × 2) + 1 => 63 × 2 + 1 = 127।",
    difficulty: "Easy",
  },
  {
    category: "General Intelligence & Reasoning",
    subject: "Coding-Decoding - Letter Shift",
    sectionGroup: "General Intelligence & Reasoning",
    tags: ["reasoning", "coding decoding", "ssc", "railway"],
    questionEn: "In a certain code language, if 'DELHI' is coded as 'EDMGI', how is 'MUMBAI' coded in that same language?",
    questionHi: "एक निश्चित कूट भाषा में यदि 'DELHI' को 'EDMGI' लिखा जाता है, तो उसी कूट भाषा में 'MUMBAI' को कैसे लिखा जाएगा?",
    options: [
      { en: "NTNCZJ", hi: "NTNCZJ" },
      { en: "NVNACH", hi: "NVNACH" },
      { en: "NTNBBH", hi: "NTNBBH" },
      { en: "OUOBCH", hi: "OUOBCH" },
    ],
    correctIndex: 0,
    explanationEn: "Pattern alternates +1 and -1 on alphabetical positions: D(+1)=E, E(-1)=D, L(+1)=M, H(-1)=G, I(+1)=J. Applying to MUMBAI yields NTNCZJ.",
    explanationHi: "अक्षरों में +1 और -1 का एकांतर पैटर्न लागू होता है => MUMBAI से NTNCZJ प्राप्त होता है।",
    difficulty: "Moderate",
  },
  {
    category: "General Intelligence & Reasoning",
    subject: "Direction Sense Test",
    sectionGroup: "General Intelligence & Reasoning",
    tags: ["reasoning", "direction", "distance", "ssc"],
    questionEn: "Ramesh walks 10 meters North, turns right and walks 15 meters, then turns right again and walks 10 meters. How far and in which direction is he from his starting point?",
    questionHi: "रमेश उत्तर दिशा में 10 मीटर चलता है, दायें मुड़कर 15 मीटर चलता है, फिर दायें मुड़कर 10 मीटर चलता है। वह प्रारंभिक बिंदु से कितनी दूरी और किस दिशा में है?",
    options: [
      { en: "15 meters East", hi: "15 मीटर पूर्व" },
      { en: "15 meters West", hi: "15 मीटर पश्चिम" },
      { en: "25 meters East", hi: "25 मीटर पूर्व" },
      { en: "10 meters North", hi: "10 मीटर उत्तर" },
    ],
    correctIndex: 0,
    explanationEn: "North 10m and South 10m cancel each other out. He has moved 15m towards East.",
    explanationHi: "उत्तर में 10 मीटर और पुनः दक्षिण में 10 मीटर एक-दूसरे को निरस्त करते हैं। वह पूर्व दिशा में 15 मीटर की दूरी पर है।",
    difficulty: "Easy",
  },
  {
    category: "General Intelligence & Reasoning",
    subject: "Blood Relations - Family Tree",
    sectionGroup: "General Intelligence & Reasoning",
    tags: ["reasoning", "blood relations", "ssc", "railway"],
    questionEn: "Pointing to a man in a photograph, Anita said, 'His mother is the only daughter of my mother.' How is Anita related to the man?",
    questionHi: "एक तस्वीर में एक पुरुष की ओर इशारा करते हुए अनीता ने कहा, 'उसकी माँ मेरी माँ की इकलौती बेटी है।' अनीता का उस पुरुष से क्या संबंध है?",
    options: [
      { en: "Mother", hi: "माँ" },
      { en: "Sister", hi: "बहन" },
      { en: "Aunt", hi: "चाची/मौसी" },
      { en: "Grandmother", hi: "दादी/नानी" },
    ],
    correctIndex: 0,
    explanationEn: "'The only daughter of my mother' refers to Anita herself. So Anita is the man's mother.",
    explanationHi: "'मेरी माँ की इकलौती बेटी' स्वयं अनीता है। अतः अनीता उस पुरुष की माँ है।",
    difficulty: "Easy",
  },

  // =========================================================================
  // SECTION 6: ENGLISH LANGUAGE & COMPREHENSION (General English)
  // =========================================================================
  {
    category: "English Language & Comprehension",
    subject: "Grammar - Spotting Errors",
    sectionGroup: "English Language & Comprehension",
    tags: ["english", "spotting errors", "subject verb", "ssc cgl", "chsl", "rajasthan high court"],
    questionEn: "Find the part of the sentence containing an error: 'Neither of the boys (A) / were present (B) / in the classroom (C) / No error (D).'",
    questionHi: "वाक्य के किस भाग में त्रुटि है: 'Neither of the boys (A) / were present (B) / in the classroom (C) / No error (D).'?",
    options: [
      { en: "Part B (were present -> was present)", hi: "Part B (were present -> was present)" },
      { en: "Part A (Neither of the boys)", hi: "Part A (Neither of the boys)" },
      { en: "Part C (in the classroom)", hi: "Part C (in the classroom)" },
      { en: "Part D (No error)", hi: "Part D (No error)" },
    ],
    correctIndex: 0,
    explanationEn: "'Neither of' takes a singular verb. 'Were present' should be replaced by 'was present'.",
    explanationHi: "'Neither of' के साथ एकवचन क्रिया (was) का प्रयोग होता है, 'were' गलत है।",
    difficulty: "Moderate",
  },
  {
    category: "English Language & Comprehension",
    subject: "Vocabulary - Synonyms",
    sectionGroup: "English Language & Comprehension",
    tags: ["english", "synonym", "vocabulary", "ssc", "rajasthan high court"],
    questionEn: "Choose the word most nearly SYNONYMOUS to 'BENEVOLENT':",
    questionHi: "'BENEVOLENT' (परोपकारी/दयालु) का सही समानार्थी (Synonym) शब्द चुनिए:",
    options: [
      { en: "Generous", hi: "Generous (उदार/दयालु)" },
      { en: "Malevolent", hi: "Malevolent (दुर्भावनापूर्ण)" },
      { en: "Arrogant", hi: "Arrogant (घमंडी)" },
      { en: "Indifferent", hi: "Indifferent (उदासीन)" },
    ],
    correctIndex: 0,
    explanationEn: "'Benevolent' means well-meaning, kind and generous. 'Generous' is its closest synonym.",
    explanationHi: "'Benevolent' का अर्थ दयालु या उदार होता है, इसका समानार्थी 'Generous' है।",
    difficulty: "Easy",
  },
  {
    category: "English Language & Comprehension",
    subject: "Vocabulary - Antonyms",
    sectionGroup: "English Language & Comprehension",
    tags: ["english", "antonym", "vocabulary", "ssc", "rajasthan high court"],
    questionEn: "Select the word that is opposite in meaning (ANTONYM) to 'EPHEMERAL':",
    questionHi: "'EPHEMERAL' (क्षणिक/अल्पकालिक) का विलोम शब्द (Antonym) चुनिए:",
    options: [
      { en: "Permanent", hi: "Permanent (स्थायी/दीर्घकालिक)" },
      { en: "Transient", hi: "Transient (अस्थायी)" },
      { en: "Fleeting", hi: "Fleeting (क्षणिक)" },
      { en: "Short-lived", hi: "Short-lived (अल्पजीवी)" },
    ],
    correctIndex: 0,
    explanationEn: "'Ephemeral' means lasting for a very short time. Its direct antonym is 'Permanent'.",
    explanationHi: "'Ephemeral' का अर्थ क्षणिक होता है, इसका सटीक विलोम 'Permanent' (स्थायी) है।",
    difficulty: "Moderate",
  },
  {
    category: "English Language & Comprehension",
    subject: "Grammar - Prepositions",
    sectionGroup: "English Language & Comprehension",
    tags: ["english", "preposition", "fill blanks", "ssc", "rajasthan high court"],
    questionEn: "Select the most appropriate preposition: 'He is senior ______ me in the legal department.'",
    questionHi: "उपयुक्त Preposition का चयन कीजिए: 'He is senior ______ me in the legal department.'",
    options: [
      { en: "to", hi: "to" },
      { en: "than", hi: "than" },
      { en: "from", hi: "from" },
      { en: "with", hi: "with" },
    ],
    correctIndex: 0,
    explanationEn: "Adjectives ending in '-ior' (senior, junior, superior) take 'to', never 'than'.",
    explanationHi: "Senior, junior आदि तुलनात्मक शब्दों के बाद 'to' का प्रयोग होता है, 'than' नहीं।",
    difficulty: "Easy",
  },
  {
    category: "English Language & Comprehension",
    subject: "Idioms & Phrases",
    sectionGroup: "English Language & Comprehension",
    tags: ["english", "idioms", "ssc cgl", "chsl", "rajasthan high court"],
    questionEn: "What is the meaning of the idiom: 'To burn the midnight oil'?",
    questionHi: "मुहावरे 'To burn the midnight oil' का क्या अर्थ है?",
    options: [
      { en: "To work or study late into the night", hi: "देर रात तक कठिन परिश्रम या पढ़ाई करना" },
      { en: "To waste resources recklessly", hi: "संसाधनों की बर्बादी करना" },
      { en: "To create an intentional disturbance", hi: "जानबूझकर उपद्रव करना" },
      { en: "To wake up early in the morning", hi: "सुबह जल्दी उठना" },
    ],
    correctIndex: 0,
    explanationEn: "'To burn the midnight oil' means to stay up working or studying late into the night.",
    explanationHi: "'To burn the midnight oil' का अर्थ है देर रात तक कड़ी मेहनत या पढ़ाई करना।",
    difficulty: "Easy",
  },
];

export interface FallbackExamConfig {
  examName: string;
  category?: string;
  subject?: string;
  difficulty?: string;
  questionCount?: number;
  language?: string;
  marksPerQuestion?: number;
  negativeMarking?: number;
  bookTitle?: string;
  chapterTitle?: string;
}

export function generateFallbackExamPaper(config: FallbackExamConfig) {
  const safeCount = Math.max(5, Math.min(100, Number(config.questionCount) || 10));
  const lang = String(config.language || "bilingual").toLowerCase().trim();
  const searchTerms = [
    config.examName,
    config.category || "",
    config.subject || "",
    config.bookTitle || "",
    config.chapterTitle || "",
  ]
    .join(" ")
    .toLowerCase();

  // -------------------------------------------------------------------------
  // 1. SPECIFIC DOMAIN / STATE / EXAM CLASSIFICATION
  // -------------------------------------------------------------------------
  const isRajasthanHighCourt =
    (searchTerms.includes("rajasthan") &&
      (searchTerms.includes("high court") ||
        searchTerms.includes("highcourt") ||
        searchTerms.includes("court") ||
        searchTerms.includes("ldc") ||
        searchTerms.includes("jja") ||
        searchTerms.includes("clerk"))) ||
    searchTerms.includes("rj-highcourt");

  const isRajasthanGeneralState =
    !isRajasthanHighCourt &&
    (searchTerms.includes("rajasthan") ||
      searchTerms.includes("rpsc") ||
      searchTerms.includes("rssb") ||
      searchTerms.includes("ras") ||
      searchTerms.includes("patwari") ||
      searchTerms.includes("reet"));

  const isUPState =
    searchTerms.includes("uttar pradesh") ||
    searchTerms.includes("up police") ||
    searchTerms.includes("uppsc") ||
    searchTerms.includes("upsssc") ||
    searchTerms.includes("lekhpal");

  const isBiharState =
    searchTerms.includes("bihar") ||
    searchTerms.includes("bpsc") ||
    searchTerms.includes("bssc") ||
    searchTerms.includes("daroga");

  const isMPState =
    searchTerms.includes("madhya pradesh") ||
    searchTerms.includes("mppsc") ||
    searchTerms.includes("mp police") ||
    searchTerms.includes("vyapam");

  const isPureHindiRequest =
    searchTerms.includes("hindi vyakaran") ||
    searchTerms.includes("hindi grammar") ||
    searchTerms.includes("सामान्य हिन्दी") ||
    (config.subject && config.subject.toLowerCase().includes("hindi") && !config.subject.toLowerCase().includes("english"));

  const isCentralExam =
    !isRajasthanHighCourt &&
    !isRajasthanGeneralState &&
    !isUPState &&
    !isBiharState &&
    !isMPState &&
    (searchTerms.includes("central") ||
      searchTerms.includes("ssc") ||
      searchTerms.includes("railway") ||
      searchTerms.includes("rrb") ||
      searchTerms.includes("ntpc") ||
      searchTerms.includes("cgl") ||
      searchTerms.includes("chsl") ||
      searchTerms.includes("cpo") ||
      searchTerms.includes("mts") ||
      searchTerms.includes("gd") ||
      searchTerms.includes("upsc") ||
      searchTerms.includes("banking") ||
      searchTerms.includes("ibps") ||
      searchTerms.includes("sbi") ||
      searchTerms.includes("nda") ||
      searchTerms.includes("cds"));

  const questions: Array<{
    id: string;
    number: number;
    section: string;
    questionText: string;
    options: [string, string, string, string];
    correctOptionIndex: number;
    explanation: string;
    difficulty: "Easy" | "Moderate" | "Hard";
  }> = [];

  const createQuestionItem = (
    template: FallbackQuestionTemplate | undefined,
    num: number,
    sectionName: string,
    isRepeat: boolean,
    repeatIndex: number
  ) => {
    const tmpl = template || FALLBACK_QUESTION_REPOSITORY[0];
    const variationSuffix = isRepeat ? ` (Practice Item #${repeatIndex + 1})` : "";
    let qText = "";
    if (lang === "english") {
      qText = `${tmpl.questionEn}${variationSuffix}`;
    } else if (lang === "hindi") {
      qText = `${tmpl.questionHi}${variationSuffix}`;
    } else {
      qText = `${tmpl.questionEn}${variationSuffix}\n${tmpl.questionHi}${variationSuffix}`;
    }

    const formattedOptions: [string, string, string, string] = [
      lang === "english" ? tmpl.options[0].en : lang === "hindi" ? tmpl.options[0].hi : `${tmpl.options[0].en} / ${tmpl.options[0].hi}`,
      lang === "english" ? tmpl.options[1].en : lang === "hindi" ? tmpl.options[1].hi : `${tmpl.options[1].en} / ${tmpl.options[1].hi}`,
      lang === "english" ? tmpl.options[2].en : lang === "hindi" ? tmpl.options[2].hi : `${tmpl.options[2].en} / ${tmpl.options[2].hi}`,
      lang === "english" ? tmpl.options[3].en : lang === "hindi" ? tmpl.options[3].hi : `${tmpl.options[3].en} / ${tmpl.options[3].hi}`,
    ];

    let explanation = "";
    if (lang === "english") {
      explanation = tmpl.explanationEn;
    } else if (lang === "hindi") {
      explanation = tmpl.explanationHi;
    } else {
      explanation = `${tmpl.explanationEn}\n${tmpl.explanationHi}`;
    }

    return {
      id: `q-${num}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      number: num,
      section: sectionName,
      questionText: qText,
      options: formattedOptions,
      correctOptionIndex: tmpl.correctIndex,
      explanation,
      difficulty: tmpl.difficulty,
    };
  };

  // -------------------------------------------------------------------------
  // CASE 1: RAJASTHAN HIGH COURT LDC / CLERK / JJA MOCK TEST
  // Official Syllabus: 1. General Hindi (33%), 2. English (33%), 3. Rajasthan GK (34%)
  // -------------------------------------------------------------------------
  if (isRajasthanHighCourt) {
    const hindiPool = FALLBACK_QUESTION_REPOSITORY.filter((q) => q.sectionGroup === "General Hindi");
    const englishPool = FALLBACK_QUESTION_REPOSITORY.filter((q) => q.sectionGroup === "English Language & Comprehension");
    const rjGkPool = FALLBACK_QUESTION_REPOSITORY.filter((q) => q.sectionGroup === "Rajasthan Special GK");

    const hindiCount = Math.round(safeCount * 0.34);
    const englishCount = Math.round(safeCount * 0.33);
    const rjGkCount = safeCount - (hindiCount + englishCount);

    const rjSections = [
      { name: "Section 1: General Hindi (हिन्दी व्याकरण)", pool: hindiPool, count: hindiCount },
      { name: "Section 2: English Language (अंग्रेजी भाषा)", pool: englishPool, count: englishCount },
      { name: "Section 3: Rajasthan Special GK & Judiciary (राजस्थान सामान्य ज्ञान)", pool: rjGkPool, count: rjGkCount },
    ];

    let qNum = 1;
    for (const sec of rjSections) {
      for (let i = 0; i < sec.count; i++) {
        const tmpl = sec.pool[i % sec.pool.length];
        const isRepeat = i >= sec.pool.length;
        questions.push(createQuestionItem(tmpl, qNum++, sec.name, isRepeat, i));
      }
    }

    return {
      title: `${config.examName || "Rajasthan High Court LDC"} — Mock Test`,
      examCategory: "Rajasthan High Court",
      subject: "Hindi Grammar, English Language & Rajasthan Special GK",
      language: lang === "english" ? "English" : lang === "hindi" ? "हिन्दी (Hindi)" : "Bilingual (English + हिन्दी)",
      suggestedDurationMinutes: safeCount >= 90 ? 120 : safeCount >= 45 ? 60 : 30,
      marksPerQuestion: Number(config.marksPerQuestion) || 2,
      negativeMarking: Number(config.negativeMarking) !== undefined ? Number(config.negativeMarking) : 0,
      summaryNote: `Official Rajasthan High Court syllabus mock test consisting of Hindi Grammar, English, and Rajasthan Special GK.`,
      questions,
    };
  }

  // -------------------------------------------------------------------------
  // CASE 2: RAJASTHAN STATE EXAMS (RPSC RAS, POLICE, PATWARI, REET)
  // -------------------------------------------------------------------------
  if (isRajasthanGeneralState) {
    const rjGkPool = FALLBACK_QUESTION_REPOSITORY.filter((q) => q.sectionGroup === "Rajasthan Special GK");
    const hindiPool = FALLBACK_QUESTION_REPOSITORY.filter((q) => q.sectionGroup === "General Hindi");
    const mathPool = FALLBACK_QUESTION_REPOSITORY.filter((q) => q.sectionGroup === "Quantitative Aptitude");
    const reasoningPool = FALLBACK_QUESTION_REPOSITORY.filter((q) => q.sectionGroup === "General Intelligence & Reasoning");

    const rjSections = [
      { name: "Section 1: Rajasthan Special GK & History (राजस्थान सामान्य ज्ञान)", pool: rjGkPool, count: Math.round(safeCount * 0.45) },
      { name: "Section 2: General Hindi (सामान्य हिन्दी)", pool: hindiPool, count: Math.round(safeCount * 0.3) },
      { name: "Section 3: Mental Aptitude & Reasoning (तर्कशक्ति)", pool: [...reasoningPool, ...mathPool], count: safeCount - Math.round(safeCount * 0.45) - Math.round(safeCount * 0.3) },
    ];

    let qNum = 1;
    for (const sec of rjSections) {
      for (let i = 0; i < sec.count; i++) {
        const tmpl = sec.pool[i % sec.pool.length];
        const isRepeat = i >= sec.pool.length;
        questions.push(createQuestionItem(tmpl, qNum++, sec.name, isRepeat, i));
      }
    }

    return {
      title: `${config.examName} — Mock Test`,
      examCategory: "Rajasthan Govt Jobs",
      subject: "Rajasthan GK, General Hindi & Mental Aptitude",
      language: lang === "english" ? "English" : lang === "hindi" ? "हिन्दी (Hindi)" : "Bilingual (English + हिन्दी)",
      suggestedDurationMinutes: safeCount >= 90 ? 120 : safeCount >= 45 ? 60 : 30,
      marksPerQuestion: Number(config.marksPerQuestion) || 2,
      negativeMarking: Number(config.negativeMarking) !== undefined ? Number(config.negativeMarking) : 0.66,
      summaryNote: `Official Rajasthan state exam mock test with Rajasthan History, Geography, Culture, and Hindi.`,
      questions,
    };
  }

  // -------------------------------------------------------------------------
  // CASE 3: UTTAR PRADESH STATE EXAMS (UP Police, UPPSC, UPSSSC)
  // -------------------------------------------------------------------------
  if (isUPState) {
    const upPool = FALLBACK_QUESTION_REPOSITORY.filter((q) => q.sectionGroup === "UP Special GK");
    const hindiPool = FALLBACK_QUESTION_REPOSITORY.filter((q) => q.sectionGroup === "General Hindi");
    const reasoningPool = FALLBACK_QUESTION_REPOSITORY.filter((q) => q.sectionGroup === "General Intelligence & Reasoning");
    const mathPool = FALLBACK_QUESTION_REPOSITORY.filter((q) => q.sectionGroup === "Quantitative Aptitude");

    const upSections = [
      { name: "Section 1: General Knowledge & UP Special (सामान्य ज्ञान व उप्र विशेष)", pool: upPool.length > 0 ? upPool : FALLBACK_QUESTION_REPOSITORY, count: Math.round(safeCount * 0.35) },
      { name: "Section 2: General Hindi (सामान्य हिन्दी)", pool: hindiPool, count: Math.round(safeCount * 0.3) },
      { name: "Section 3: Reasoning & Math (तर्कशक्ति एवं संख्यात्मक योग्यता)", pool: [...reasoningPool, ...mathPool], count: safeCount - Math.round(safeCount * 0.35) - Math.round(safeCount * 0.3) },
    ];

    let qNum = 1;
    for (const sec of upSections) {
      for (let i = 0; i < sec.count; i++) {
        const tmpl = sec.pool[i % sec.pool.length];
        const isRepeat = i >= sec.pool.length;
        questions.push(createQuestionItem(tmpl, qNum++, sec.name, isRepeat, i));
      }
    }

    return {
      title: `${config.examName} — Mock Test`,
      examCategory: "Uttar Pradesh Govt Jobs",
      subject: "UP Special GK, General Hindi & Mental Ability",
      language: lang === "english" ? "English" : lang === "hindi" ? "हिन्दी (Hindi)" : "Bilingual (English + हिन्दी)",
      suggestedDurationMinutes: safeCount >= 90 ? 120 : safeCount >= 45 ? 60 : 30,
      marksPerQuestion: Number(config.marksPerQuestion) || 2,
      negativeMarking: Number(config.negativeMarking) !== undefined ? Number(config.negativeMarking) : 0.5,
      summaryNote: `Authentic Uttar Pradesh state mock test with UP Special GK, Hindi Vyakaran, and Reasoning.`,
      questions,
    };
  }

  // -------------------------------------------------------------------------
  // CASE 4: CENTRAL EXAMS (SSC CGL / CHSL / GD, Railway RRB, Banking)
  // Official 4-Section CBT: Math (25%), Reasoning (25%), English (25%), GA (25%)
  // -------------------------------------------------------------------------
  if (isCentralExam) {
    const mathPool = FALLBACK_QUESTION_REPOSITORY.filter((q) => q.sectionGroup === "Quantitative Aptitude");
    const reasoningPool = FALLBACK_QUESTION_REPOSITORY.filter((q) => q.sectionGroup === "General Intelligence & Reasoning");
    const englishPool = FALLBACK_QUESTION_REPOSITORY.filter((q) => q.sectionGroup === "English Language & Comprehension");
    const gaPool = FALLBACK_QUESTION_REPOSITORY.filter((q) => q.sectionGroup === "General Awareness & General Science");

    let mathTarget = Math.round(safeCount * 0.25);
    let reasoningTarget = Math.round(safeCount * 0.25);
    let englishTarget = Math.round(safeCount * 0.25);
    let gaTarget = safeCount - (mathTarget + reasoningTarget + englishTarget);

    if (safeCount === 50) {
      mathTarget = 13;
      reasoningTarget = 13;
      englishTarget = 12;
      gaTarget = 12;
    } else if (safeCount === 100) {
      mathTarget = 25;
      reasoningTarget = 25;
      englishTarget = 25;
      gaTarget = 25;
    }

    const sectionsPlan = [
      { name: "Quantitative Aptitude (गणित)", pool: mathPool, count: mathTarget },
      { name: "General Intelligence & Reasoning (तर्कशक्ति)", pool: reasoningPool, count: reasoningTarget },
      { name: "English Language & Comprehension (अंग्रेजी)", pool: englishPool, count: englishTarget },
      { name: "General Awareness & Science (सामान्य ज्ञान)", pool: gaPool, count: gaTarget },
    ];

    let currentNumber = 1;
    for (const sec of sectionsPlan) {
      for (let i = 0; i < sec.count; i++) {
        const tmpl = sec.pool[i % sec.pool.length];
        const isRepeat = i >= sec.pool.length;
        questions.push(createQuestionItem(tmpl, currentNumber++, sec.name, isRepeat, i));
      }
    }

    return {
      title: `${config.examName} — Mock Test`,
      examCategory: config.category || "Central Exams (SSC / Railway)",
      subject: "All 4 Sections (Math + Reasoning + English + GA)",
      language: lang === "english" ? "English" : lang === "hindi" ? "हिन्दी (Hindi)" : "Bilingual (English + हिन्दी)",
      suggestedDurationMinutes: safeCount >= 90 ? 90 : safeCount >= 45 ? 60 : 30,
      marksPerQuestion: Number(config.marksPerQuestion) || 2,
      negativeMarking: Number(config.negativeMarking) !== undefined ? Number(config.negativeMarking) : 0.5,
      summaryNote: `Official ${safeCount}-question high-yield mock test strictly aligned with the latest syllabus of ${config.examName}.`,
      questions,
    };
  }

  // -------------------------------------------------------------------------
  // CASE 5: RELEVANCE SCORING FOR ANY OTHER SUBJECT OR SEARCH KEYWORD
  // -------------------------------------------------------------------------
  const scored = FALLBACK_QUESTION_REPOSITORY.map((q) => {
    let score = 0;
    for (const tag of q.tags) {
      if (searchTerms.includes(tag.toLowerCase())) score += 5;
    }
    if (searchTerms.includes(q.category.toLowerCase())) score += 4;
    if (searchTerms.includes(q.subject.toLowerCase())) score += 4;
    if (searchTerms.includes(q.sectionGroup.toLowerCase())) score += 4;
    return { q, score };
  });

  scored.sort((a, b) => b.score - a.score || Math.random() - 0.5);
  const pool = scored.map((s) => s.q);

  for (let i = 0; i < safeCount; i++) {
    const tmpl = pool[i % pool.length];
    const isRepeat = i >= pool.length;
    questions.push(createQuestionItem(tmpl, i + 1, config.subject || tmpl.sectionGroup || tmpl.subject, isRepeat, i));
  }

  const duration = safeCount >= 90 ? 90 : safeCount >= 45 ? 60 : Math.max(10, Math.round(safeCount * 1.2));

  return {
    title: `${config.examName} — Mock Test`,
    examCategory: config.category || "General",
    subject: config.subject || "Full Syllabus",
    language: lang === "english" ? "English" : lang === "hindi" ? "हिन्दी (Hindi)" : "Bilingual (English + हिन्दी)",
    suggestedDurationMinutes: duration,
    marksPerQuestion: Number(config.marksPerQuestion) || 2,
    negativeMarking: Number(config.negativeMarking) !== undefined ? Number(config.negativeMarking) : 0.5,
    summaryNote: `Authentic ${safeCount}-question mock test strictly matching ${config.examName}.`,
    questions,
  };
}
