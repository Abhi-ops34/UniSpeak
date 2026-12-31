export interface StructuredQuestion {
  id: string;
  hindi: string;
  english: string;
  focusSkill: string;
  targetHint: string;
}

export const STRUCTURED_QUESTIONS: Record<string, StructuredQuestion[]> = {
  // ---- EXAMS & STUDY ----
  'stamp-exam-mock': [
    {
      id: 'stamp-q1',
      hindi: 'नमस्ते! सबसे पहले अपना परिचय दीजिए — आपका नाम क्या है, आप कहाँ रहते हैं, और खाली समय में आपको क्या करना पसंद है?',
      english: 'Hello! First introduce yourself — what is your name, where do you live, and what do you like doing in your free time?',
      focusSkill: 'Introduction & Present Tense',
      targetHint: 'Give 3–4 full sentences using "मेरा नाम… है", "मैं… में रहता/रहती हूँ", and "मुझे… पसंद है".',
    },
    {
      id: 'stamp-q2',
      hindi: 'अपने स्कूल या रोज़ाना की दिनचर्या के बारे में बताइए। सुबह से शाम तक आप क्या-क्या करते हैं?',
      english: 'Tell me about your school or daily routine. What do you do from morning to evening?',
      focusSkill: 'Daily Routine & Connectors',
      targetHint: 'Use time connectors like सबसे पहले, उसके बाद, दोपहर में, and रात को.',
    },
    {
      id: 'stamp-q3',
      hindi: 'पिछले सप्ताहांत (weekend) पर आपने क्या किया? विस्तार से बताइए — आप कहाँ गए और आपको कैसा लगा?',
      english: 'What did you do last weekend? Explain in detail — where did you go and how did you feel?',
      focusSkill: 'Past Tense & ने Rule',
      targetHint: 'Use past tense verbs accurately: मैंने देखा, हमने खाया, मैं गया/गई, बहुत मज़ा आया.',
    },
    {
      id: 'stamp-q4',
      hindi: 'आपकी राय में एक अच्छे दोस्त में कौन से गुण होने चाहिए, और क्यों? एक उदाहरण दीजिए।',
      english: 'In your opinion, what qualities should a good friend have, and why? Give one example.',
      focusSkill: 'Opinions & Reasoning',
      targetHint: 'Use मेरे हिसाब से, क्योंकि, इसलिए, and चाहिए (should).',
    },
    {
      id: 'stamp-q5',
      hindi: 'आने वाले पाँच सालों में आपकी क्या योजनाएँ हैं? पढ़ाई या काम के बारे में आप क्या करना चाहते हैं?',
      english: 'What are your plans for the next five years? What do you want to do for your studies or career?',
      focusSkill: 'Future Tense & Goals',
      targetHint: 'Use future tense: मैं… बनना चाहता/चाहती हूँ, मैं… करूँगा/करूँगी, और मुझे उम्मीद है कि…',
    },
  ],

  'stamp-past-narration': [
    {
      id: 'past-q1',
      hindi: 'आपकी सबसे यादगार यात्रा कौन सी थी? आप कब, कहाँ और किसके साथ गए थे?',
      english: 'What was your most memorable trip? When, where, and with whom did you go?',
      focusSkill: 'Setting the Scene',
      targetHint: 'Start with a clear time frame (पिछली गर्मियों में / पिछले साल) and who came with you.',
    },
    {
      id: 'past-q2',
      hindi: 'वहाँ पहुँचने के लिए आपने कैसे यात्रा की और सफ़र के दौरान क्या हुआ?',
      english: 'How did you travel to get there, and what happened during the journey?',
      focusSkill: 'Past Narrative & ने',
      targetHint: 'Use हमने ट्रेन/हवाई जहाज़ पकड़ा, मैंने देखा, रास्ते में…',
    },
    {
      id: 'past-q3',
      hindi: 'वहाँ जाकर आपने कौन सी नई चीज़ें देखीं या खाईं? सबसे अच्छा अनुभव क्या रहा?',
      english: 'What new things did you see or eat there? What was the best experience?',
      focusSkill: 'Transitive Past (ने)',
      targetHint: 'Watch agreement: मैंने नई जगहें देखीं, मैंने स्वादिष्ट खाना खाया.',
    },
    {
      id: 'past-q4',
      hindi: 'क्या उस यात्रा में कोई छोटी-मोटी परेशानी या मज़ेदार घटना हुई थी? उसे कैसे सुलझाया?',
      english: 'Did any small problem or funny incident happen on that trip? How did you handle it?',
      focusSkill: 'Problem & Solution Narration',
      targetHint: 'Use अचानक, फिर, इसलिए, और आखिरकार to narrate the sequence.',
    },
    {
      id: 'past-q5',
      hindi: 'अगर आपको फिर से वहाँ जाने का मौका मिले, तो आप क्या अलग करना चाहेंगे?',
      english: 'If you got a chance to go there again, what would you like to do differently?',
      focusSkill: 'Conditional (अगर…तो)',
      targetHint: 'Try: अगर मुझे फिर से मौका मिले, तो मैं… ज़रूर करूँगा/करूँगी.',
    },
  ],

  'stamp-future-goals': [
    {
      id: 'fut-q1',
      hindi: 'आप भविष्य में कौन सा करियर या क्षेत्र चुनना चाहते हैं और आपको इसमें दिलचस्पी क्यों है?',
      english: 'Which career or field do you want to choose in the future, and why are you interested in it?',
      focusSkill: 'Future Goals & Reasons',
      targetHint: 'Use मेरा सपना है कि…, मुझे… में रुचि है, और क्योंकि…',
    },
    {
      id: 'fut-q2',
      hindi: 'इस लक्ष्य को पूरा करने के लिए आप अभी क्या तैयारी कर रहे हैं?',
      english: 'What preparation are you doing right now to achieve this goal?',
      focusSkill: 'Present Continuous',
      targetHint: 'Link your current actions: आजकल मैं… सीख रहा/रही हूँ और… की तैयारी कर रहा/रही हूँ.',
    },
    {
      id: 'fut-q3',
      hindi: 'इस रास्ते में आपको कौन सी मुश्किलें आ सकती हैं और आप उनका सामना कैसे करेंगे?',
      english: 'What challenges might come up on this path, and how will you face them?',
      focusSkill: 'Possibility & Future Tense',
      targetHint: 'Use …हो सकता है, लेकिन मैं मेहनत करूँगा/करूँगी और…',
    },
    {
      id: 'fut-q4',
      hindi: 'आज से दस साल बाद आप खुद को किस शहर या देश में देखते हैं? क्यों?',
      english: 'Ten years from now, which city or country do you see yourself in? Why?',
      focusSkill: 'Extended Future Description',
      targetHint: 'Compare two places or explain lifestyle, family, or work reasons.',
    },
  ],

  'exam-stress-habits': [
    {
      id: 'stress-q1',
      hindi: 'परीक्षा से पहले आमतौर पर आपको कैसा महसूस होता है — तनाव, उत्साह, या दोनों? क्यों?',
      english: 'How do you usually feel before an exam — stress, excitement, or both? Why?',
      focusSkill: 'Feelings & Causes',
      targetHint: 'Use मुझे… महसूस होता है / कभी-कभी तनाव होता है क्योंकि…',
    },
    {
      id: 'stress-q2',
      hindi: 'पढ़ाई के लिए आप अपना समय कैसे बाँटते हैं? एक अच्छे टाइम-टेबल में क्या होना चाहिए?',
      english: 'How do you divide your time for studying? What should a good timetable include?',
      focusSkill: 'Study Habits & चाहिए',
      targetHint: 'Include concrete habits: आराम करना, नोट्स बनाना, बार-बार अभ्यास करना.',
    },
    {
      id: 'stress-q3',
      hindi: 'जब पढ़ाई करते-करते बहुत थकान हो जाती है, तो तनाव कम करने के लिए आप क्या करते हैं?',
      english: 'When you get very tired while studying, what do you do to reduce stress?',
      focusSkill: 'Subordinate Clauses (जब…तब)',
      targetHint: 'Use जब मुझे थकान होती है, तब मैं… करता/करती हूँ.',
    },
    {
      id: 'stress-q4',
      hindi: 'किसी छोटे छात्र को परीक्षा की तैयारी के लिए आप दो ज़रूरी सलाहें क्या देंगे?',
      english: 'What two important pieces of advice would you give a younger student preparing for exams?',
      focusSkill: 'Giving Advice',
      targetHint: 'Use तुम्हें… चाहिए and याद रखो कि…',
    },
  ],

  'school-life-compare': [
    {
      id: 'school-q1',
      hindi: 'आपके स्कूल या कॉलेज में कौन सा विषय आपको सबसे ज़्यादा पसंद है और कौन सा सबसे कठिन लगता है? क्यों?',
      english: 'Which subject do you like most in your school or college, and which feels hardest? Why?',
      focusSkill: 'Comparisons & Preferences',
      targetHint: 'Use मुझे… सबसे ज़्यादा पसंद है, जबकि… थोड़ा कठिन लगता है.',
    },
    {
      id: 'school-q2',
      hindi: 'दो साल पहले की आपकी पढ़ाई और आज की पढ़ाई में क्या बड़ा बदलाव आया है?',
      english: 'What big change has happened between your studies two years ago and today?',
      focusSkill: 'Past vs. Present Compare',
      targetHint: 'Contrast पहले मैं… करता/करती था/थी, लेकिन अब मैं…',
    },
    {
      id: 'school-q3',
      hindi: 'क्या आपको लगता है कि आजकल छात्रों को ज़रूरत से ज़्यादा होमवर्क मिलता है? अपने विचार स्पष्ट कीजिए।',
      english: 'Do you think students nowadays get more homework than necessary? Explain your view.',
      focusSkill: 'Argument & Evidence',
      targetHint: 'Give one reason why homework helps and one drawback if it is too much.',
    },
    {
      id: 'school-q4',
      hindi: 'अगर आप अपने स्कूल में एक नया नियम या सुविधा जोड़ सकते, तो वह क्या होती?',
      english: 'If you could add one new rule or facility to your school, what would it be?',
      focusSkill: 'Hypotheticals',
      targetHint: 'Try: अगर मैं बदलाव कर पाता/पाती, तो मैं… जोड़ता/जोड़ती.',
    },
  ],

  'describing-photo-exam': [
    {
      id: 'photo-q1',
      hindi: 'कल्पना कीजिए एक व्यस्त भारतीय बाज़ार का दृश्य है। वहाँ सामने (foreground) आपको क्या-क्या दिखाई दे रहा है?',
      english: 'Imagine a busy Indian market scene. What things do you see in the foreground?',
      focusSkill: 'Spatial Description',
      targetHint: 'Use सामने, बाईं ओर, दाईं ओर, और पीछे to place people and stalls.',
    },
    {
      id: 'photo-q2',
      hindi: 'इस बाज़ार में लोग क्या कर रहे हैं और उनके चेहरे के भाव कैसे लग रहे हैं?',
      english: 'What are the people doing in this market, and how do their facial expressions look?',
      focusSkill: 'Present Continuous Actions',
      targetHint: 'Use रहे हैं/रही हैं: दुकानदार सब्ज़ियाँ बेच रहे हैं, ग्राहक मोल-भाव कर रहे हैं.',
    },
    {
      id: 'photo-q3',
      hindi: 'मौसम, रंग और माहौल के बारे में बताइए। यह दृश्य आपको किस शहर या त्योहार की याद दिलाता है?',
      english: 'Describe the weather, colors, and atmosphere. What city or festival does it remind you of?',
      focusSkill: 'Adjectives & Atmosphere',
      targetHint: 'Use vivid adjectives like रंग-बिरंगा, भीड़-भाड़ वाला, खुश, ताज़ा.',
    },
    {
      id: 'photo-q4',
      hindi: 'आपके हिसाब से यहाँ से पाँच मिनट बाद क्या होने वाला है? एक छोटी सी कहानी बनाइए।',
      english: 'In your opinion, what is about to happen here five minutes from now? Make a short prediction.',
      focusSkill: 'Predicting Events',
      targetHint: 'Use शायद, थोड़ी देर में, और वाला है/वाली है.',
    },
  ],

  // ---- GRAMMAR PRACTICE ----
  'gender-agreement-drill': [
    {
      id: 'gen-q1',
      hindi: 'सही का/की/के लगाकर अपने परिवार के तीन लोगों के बारे में वाक्य बनाइए।',
      english: 'Make sentences about three people in your family using the correct form of का / की / के.',
      focusSkill: 'का / की / के Possession',
      targetHint: 'Match the gender/number of the FOLLOWING noun: मेरी माँ की किताब, मेरे पिता का नाम, मेरे भाई के दोस्त.',
    },
    {
      id: 'gen-q2',
      hindi: 'अपने कमरे की तीन चीज़ों का वर्णन कीजिए और हर एक के साथ एक विशेषण (जैसे बड़ा/बड़ी, नया/नई, अच्छा/अच्छी) लगाइए।',
      english: 'Describe three things in your room, using an adjective (like big, new, nice) with each one.',
      focusSkill: 'Adjective-Noun Gender',
      targetHint: 'Check gender: बड़ा कमरा (m.), बड़ी मेज़ (f.), नई किताब (f.), पुराना फ़ोन (m.).',
    },
    {
      id: 'gen-q3',
      hindi: 'आपकी पसंदीदा फ़िल्म या किताब के बारे में दो वाक्य बोलिए — उसमें स्त्रीलिंग और पुल्लिंग दोनों शब्दों का ध्यान रखिए।',
      english: 'Say two sentences about your favorite movie or book — watch both masculine and feminine words.',
      focusSkill: 'Mixed Gender Control',
      targetHint: 'Remember फ़िल्म (f.), किताब (f.), कहानी (f.), गाना (m.), किरदार (m.).',
    },
    {
      id: 'gen-q4',
      hindi: 'इस वाक्य को सही करके दोबारा बोलिए और बताइए कि बदलाव क्यों किया: "मेरा बहन का नया घर बहुत बड़ी है।"',
      english: 'Fix this sentence and say it again (explain why you changed it): "मेरा बहन का नया घर बहुत बड़ी है।"',
      focusSkill: 'Error Correction',
      targetHint: 'Check बहन (f. → मेरी), घर (m. → बड़ा).',
    },
  ],

  'past-tense-ne-drill': [
    {
      id: 'ne-q1',
      hindi: 'कल सुबह से रात तक आपने जो तीन काम किए (जैसे खाना खाना, किताब पढ़ना, फ़िल्म देखना), उन्हें "मैंने…" से शुरू करके बताइए।',
      english: 'Describe three things you did yesterday (like eating, reading, watching a movie) starting with "मैंने…".',
      focusSkill: 'Ergative मैंने Agreement',
      targetHint: 'The verb agrees with the OBJECT: मैंने रोटी खाई (f.), मैंने चाय पी (f.), मैंने पत्र लिखा (m.).',
    },
    {
      id: 'ne-q2',
      hindi: 'अपने किसी दोस्त या परिवार के सदस्य ने पिछले हफ़्ते क्या खरीदा या बनाया? दो वाक्य बताइए।',
      english: 'What did a friend or family member buy or make last week? Say two sentences.',
      focusSkill: 'उसने / उन्होंने + ने',
      targetHint: 'Use मेरी माँ ने… बनाया/बनाई or मेरे दोस्त ने… खरीदा/खरीदी.',
    },
    {
      id: 'ne-q3',
      hindi: 'एक वाक्य "मैं गया/गई" (बिना ने के) और एक वाक्य "मैंने देखा/खाया" (ने के साथ) बनाकर दोनों का फ़र्क दिखाइए।',
      english: 'Make one sentence with "मैं गया/गई" (no ने) and one with "मैंने…" (with ने) to show the difference.',
      focusSkill: 'Intransitive vs. Transitive',
      targetHint: 'Movement verbs like जाना, आना, सोना never take ने.',
    },
    {
      id: 'ne-q4',
      hindi: 'क्या आपने हाल ही में कोई नई चीज़ सीखी या किसी की मदद की? बताइए कैसे।',
      english: 'Have you recently learned something new or helped someone? Tell how.',
      focusSkill: 'ने + को / की मदद की',
      targetHint: 'Remember मदद (f.) → मैंने उसकी मदद की.',
    },
  ],

  'subjunctive-drill': [
    {
      id: 'subj-q1',
      hindi: 'अगर कल आपको पूरी छुट्टी मिल जाए, तो शायद आप क्या करें? "शायद मैं…" का प्रयोग करके बताइए।',
      english: 'If you get the whole day off tomorrow, what might you do? Answer using "शायद मैं…".',
      focusSkill: 'शायद + Subjunctive',
      targetHint: 'Use subjunctive endings: शायद मैं घूमने जाऊँ / आराम करूँ / फ़िल्म देखूँ.',
    },
    {
      id: 'subj-q2',
      hindi: 'अपने दोस्त को दो सुझाव दीजिए कि वह हिंदी जल्दी कैसे सीख सकता है — "ताकि…" या "कि तुम…" लगाकर बोलिए।',
      english: 'Give a friend two suggestions on how to learn Hindi faster using "ताकि…" or "कि तुम…".',
      focusSkill: 'मैं चाहता हूँ कि…',
      targetHint: 'Try: मैं चाहता/चाहती हूँ कि तुम रोज़ बोलो ताकि तुम्हारी हिंदी सुधरे.',
    },
    {
      id: 'subj-q3',
      hindi: 'आप अपने परिवार या भविष्य के लिए क्या इच्छा रखते हैं? "काश…" या "मुझे उम्मीद है कि…" से शुरू कीजिए।',
      english: 'What wish do you have for your family or future? Start with "काश…" or "मुझे उम्मीद है कि…".',
      focusSkill: 'Wishes & Hopes',
      targetHint: 'Keep the verb in subjunctive after मुझे उम्मीद है कि / भगवान करे कि.',
    },
    {
      id: 'subj-q4',
      hindi: 'यह मौसम देखकर आपको क्या लगता है — आज शाम को क्या हो सकता है?',
      english: 'Looking at the weather, what do you think might happen this evening?',
      focusSkill: 'Possibility (शायद / संभव है)',
      targetHint: 'Try: शायद आज शाम बारिश हो / हवा चले.',
    },
  ],

  'postpositions-oblique-drill': [
    {
      id: 'obl-q1',
      hindi: 'अपने घर के पास की दो जगहों का नाम लेकर बताइए कि वे कहाँ हैं (जैसे बाज़ार में, पार्क के सामने, स्कूल के पास)।',
      english: 'Name two places near your home and say where they are (in the market, across from the park, near school).',
      focusSkill: 'Oblique Case + Postpositions',
      targetHint: 'Masculine -आ nouns change to -ए before postpositions: कमरा → कमरे में, लड़का → लड़के को.',
    },
    {
      id: 'obl-q2',
      hindi: 'इन शब्दों के साथ सही वाक्य बनाइए: "किताबें → किताबों में", "बच्चे → बच्चों के लिए"।',
      english: 'Make natural sentences using the oblique plural forms: "किताबों में" and "बच्चों के लिए".',
      focusSkill: 'Plural Oblique (-ओं)',
      targetHint: 'Always use -ओं before में, से, को, पर, के लिए.',
    },
    {
      id: 'obl-q3',
      hindi: 'आज आपने किससे बात की, किसको संदेश भेजा, और आप किसके बारे में सोच रहे थे?',
      english: 'Who did you talk to today, who did you message, and who were you thinking about?',
      focusSkill: 'किससे / किसको / किसके बारे में',
      targetHint: 'Watch pronouns: मैंने उससे बात की, मेरे दोस्त को संदेश भेजा.',
    },
    {
      id: 'obl-q4',
      hindi: 'इस वाक्य को सही कीजिए: "वह बड़ा लड़का को दो अच्छा किताबें दिया।"',
      english: 'Fix this sentence carefully: "वह बड़ा लड़का को दो अच्छा किताबें दिया।"',
      focusSkill: 'Combined Oblique Fix',
      targetHint: 'Fix उस बड़े लड़के को, दो अच्छी किताबें, दीं.',
    },
  ],

  'passive-and-sakna-drill': [
    {
      id: 'sak-q1',
      hindi: 'ऐसी दो चीज़ें बताइए जो आप आसानी से कर सकते हैं, और एक चीज़ जो आप अभी तक नहीं कर पाते।',
      english: 'Share two things you can do easily, and one thing you still haven’t been able to do.',
      focusSkill: 'सकना vs. पाना',
      targetHint: 'Use सकना for general ability and पाना for managing/being able in context.',
    },
    {
      id: 'sak-q2',
      hindi: 'आज सुबह से अभी तक आप कौन से दो काम पूरा कर चुके हैं? "चुकना" का प्रयोग कीजिए।',
      english: 'Which two tasks have you already finished since this morning? Use "चुकना".',
      focusSkill: 'चुकना (Already Done)',
      targetHint: 'Pattern: verb stem + चुका/चुकी/चुके + हूँ (मैं नाश्ता कर चुका/चुकी हूँ).',
    },
    {
      id: 'sak-q3',
      hindi: 'क्या कभी ऐसा हुआ है कि आप किसी जगह जाना चाहते थे लेकिन नहीं जा पाए? छोटा किस्सा बताइए।',
      english: 'Has there ever been a time you wanted to go somewhere but couldn’t make it? Tell a short story.',
      focusSkill: 'नहीं जा पाया/पायी',
      targetHint: 'Use पाना in the past tense: बारिश की वजह से मैं नहीं जा पाया/पायी.',
    },
    {
      id: 'sak-q4',
      hindi: 'अपने स्कूल या घर में कोई एक काम बताइए जो हर हफ्ते किया जाता है (passive voice का प्रयास कीजिए)।',
      english: 'Describe one task at your school or home that is done every week (try using passive voice).',
      focusSkill: 'Passive (किया जाता है)',
      targetHint: 'Pattern: past participle + जाना (जैसे: हिंदी पढ़ाई जाती है, खाना बनाया जाता है).',
    },
  ],

  'relative-jo-to-drill': [
    {
      id: 'rel-q1',
      hindi: '"जो…वह" जोड़कर उस एक शिक्षक या दोस्त के बारे में बताइए जो आपको सबसे ज़्यादा प्रेरित करता है।',
      english: 'Use "जो… वह" to describe a teacher or friend who inspires you the most.',
      focusSkill: 'जो… वह Connector',
      targetHint: 'Example: जो शिक्षक हमें पढ़ाते हैं, वे बहुत धैर्यवान हैं.',
    },
    {
      id: 'rel-q2',
      hindi: '"जब… तब" का उपयोग करके बताइए कि जब परीक्षाएँ पास आती हैं, तब आपकी दिनचर्या कैसे बदलती है।',
      english: 'Use "जब… तब" to explain how your routine changes when exams get close.',
      focusSkill: 'जब… तब Connector',
      targetHint: 'Pair them cleanly: जब परीक्षाएँ आती हैं, तब मैं…',
    },
    {
      id: 'rel-q3',
      hindi: '"जहाँ… वहाँ" का प्रयोग करके अपनी पसंदीदा जगह के बारे में दो वाक्य बोलिए।',
      english: 'Use "जहाँ… वहाँ" to say two sentences about your favorite place.',
      focusSkill: 'जहाँ… वहाँ Connector',
      targetHint: 'Example: जहाँ मैं घूमने जाता हूँ, वहाँ बहुत शांति है.',
    },
    {
      id: 'rel-q4',
      hindi: '"जितना… उतना" लगाकर पढ़ाई या खेल के बारे में एक विचार बताइए।',
      english: 'Use "जितना… उतना" to share a thought about studying or sports.',
      focusSkill: 'जितना… उतना Connector',
      targetHint: 'Example: हम जितना अभ्यास करते हैं, उतना अच्छा बोलते हैं.',
    },
  ],

  'conditional-agar-to-drill': [
    {
      id: 'cond-q1',
      hindi: '"अगर… तो…" लगाकर बताइए कि अगर आज बारिश हो जाए, तो आप अपनी योजना कैसे बदलेंगे।',
      english: 'Use "अगर… तो…" to explain how you will change your plan if it rains today.',
      focusSkill: 'Real Future Conditional',
      targetHint: 'Pattern: अगर बारिश होगी / हो जाए, तो मैं… करूँगा/करूँगी.',
    },
    {
      id: 'cond-q2',
      hindi: 'अगर आप एक दिन के लिए किसी दूसरे देश जा सकें, तो आप कहाँ जाएँगे और क्यों?',
      english: 'If you could visit another country for one day, where would you go and why?',
      focusSkill: 'Hypothetical Conditional',
      targetHint: 'Use अगर मैं… जा सकूँ / जा पाऊँ, तो मैं… जाऊँगा/जाऊँगी.',
    },
    {
      id: 'cond-q3',
      hindi: 'पिछली किसी घटना के बारे में एक वाक्य बोलिए: "अगर मैंने समय पर… किया होता, तो… होता।"',
      english: 'Make one sentence about a past event: "अगर मैंने समय पर… किया होता, तो… होता।"',
      focusSkill: 'Past Counterfactual',
      targetHint: 'Pattern: अगर + past participle + होता, तो + past participle + होता.',
    },
    {
      id: 'cond-q4',
      hindi: 'अगर आपके पास खुद का एक नियम बनाने की शक्ति हो, तो आप अपने शहर के लिए क्या नियम बनाएँगे?',
      english: 'If you had the power to make one rule, what rule would you create for your city?',
      focusSkill: 'Opinion + Conditional',
      targetHint: 'Explain both the rule and the positive result it would create.',
    },
  ],

  // ---- DEBATES ----
  'debate-smartphones-schools': [
    {
      id: 'phone-q1',
      hindi: 'आपकी साफ राय क्या है — क्या स्कूलों में स्मार्टफ़ोन पर पूरी तरह रोक लगनी चाहिए? एक कारण बताइए।',
      english: 'What is your clear stance — should smartphones be completely banned in schools? Give one reason.',
      focusSkill: 'Clear Position Statement',
      targetHint: 'Start with मेरे विचार में / मेरा मानना है कि…',
    },
    {
      id: 'phone-q2',
      hindi: 'दूसरी तरफ़ का पक्ष कहता है कि फ़ोन पढ़ाई और सुरक्षा (safety) के लिए ज़रूरी है। आप इस तर्क का क्या जवाब देंगे?',
      english: 'The other side argues phones are needed for studying and safety. How would you respond?',
      focusSkill: 'Counter-Argument',
      targetHint: 'Use हालाँकि यह सच है कि…, फिर भी…',
    },
    {
      id: 'phone-q3',
      hindi: 'पूरी रोक लगाने के बजाय क्या कोई बीच का रास्ता (compromise) हो सकता है? एक ठोस नियम सुझाइए।',
      english: 'Instead of a total ban, could there be a middle ground? Suggest one practical rule.',
      focusSkill: 'Solution & Compromise',
      targetHint: 'Suggest exact times/places (जैसे: क्लास के दौरान लॉकर में, ब्रेक में इमरजेंसी के लिए).',
    },
    {
      id: 'phone-q4',
      hindi: 'अंत में, एक वाक्य में अपना सबसे मज़बूत तर्क दोहराइए ताकि सुनने वाला सहमत हो जाए।',
      english: 'To conclude, repeat your strongest argument in one persuasive sentence.',
      focusSkill: 'Closing Persuasion',
      targetHint: 'Use इसलिए, अंततः, मेरा मानना है कि…',
    },
  ],

  'environment-monsoon': [
    {
      id: 'env-q1',
      hindi: 'आपके शहर में पिछले कुछ सालों में मौसम या प्रदूषण में क्या बदलाव आए हैं?',
      english: 'What changes in weather or pollution have happened in your city in recent years?',
      focusSkill: 'Describing Trends',
      targetHint: 'Use पिछले कुछ सालों में… बढ़ गया/गई है.',
    },
    {
      id: 'env-q2',
      hindi: 'पर्यावरण बचाने के लिए आम लोग रोज़ाना कौन से दो आसान कदम उठा सकते हैं?',
      english: 'What two easy daily steps can ordinary people take to protect the environment?',
      focusSkill: 'Actionable Ideas',
      targetHint: 'Mention plastic, public transport, water, or electricity.',
    },
    {
      id: 'env-q3',
      hindi: 'प्रदूषण कम करने की ज़िम्मेदारी ज़्यादा किसकी है — सरकार की या नागरिकों की? तर्क दीजिए।',
      english: 'Whose responsibility is it more to reduce pollution — the government or citizens? Argue your point.',
      focusSkill: 'Balanced Debate',
      targetHint: 'Compare both sides with एक तरफ़… तो दूसरी तरफ़…',
    },
    {
      id: 'env-q4',
      hindi: 'अगर आप अपने शहर में मानसून की बाढ़ या गर्मी की समस्या हल करना चाहें, तो सबसे पहले क्या करेंगे?',
      english: 'If you wanted to solve monsoon flooding or heat in your city, what would you do first?',
      focusSkill: 'Policy Suggestion',
      targetHint: 'Use सबसे पहले… करना ज़रूरी है ताकि…',
    },
  ],

  'city-vs-village': [
    {
      id: 'cv-q1',
      hindi: 'आपको कहाँ रहना ज़्यादा पसंद है — बड़े शहर में या शांत गाँव में? दो मुख्य कारण बताइए।',
      english: 'Where do you prefer living — a big city or a quiet village? Give two main reasons.',
      focusSkill: 'Preference & Reasons',
      targetHint: 'Compare convenience, jobs, air, peace, or community.',
    },
    {
      id: 'cv-q2',
      hindi: 'शहरों में नौकरी और शिक्षा के बेहतर अवसर होते हैं, लेकिन कौन सी दो बड़ी परेशानियाँ भी होती हैं?',
      english: 'Cities offer better job and education opportunities, but what two big problems do they also have?',
      focusSkill: 'Advantages vs. Disadvantages',
      targetHint: 'Use ट्रैफ़िक, महँगाई, प्रदूषण, भीड़, अकेलापन.',
    },
    {
      id: 'cv-q3',
      hindi: 'एक गाँव में बच्चों के बड़े होने के फ़ायदे और नुकसान क्या हैं?',
      english: 'What are the pros and cons of children growing up in a village?',
      focusSkill: 'Perspective Taking',
      targetHint: 'Mention fresh environment/community vs. limited facilities.',
    },
    {
      id: 'cv-q4',
      hindi: 'आने वाले समय में इंटरनेट और वर्क-फ्रॉम-होम से क्या गाँवों का भविष्य बदल सकता है? बताइए।',
      english: 'Could the internet and work-from-home change the future of villages? Explain.',
      focusSkill: 'Future Impact',
      targetHint: 'Use भविष्य में… बढ़ सकता है क्योंकि…',
    },
  ],

  'debate-remote-school': [
    {
      id: 'rem-q1',
      hindi: 'ऑनलाइन क्लास और स्कूल जाकर पढ़ाई करने में से आपको कौन सा तरीका ज़्यादा असरदार लगता है? क्यों?',
      english: 'Between online classes and in-person school, which method feels more effective to you? Why?',
      focusSkill: 'Opening Position',
      targetHint: 'Give one learning benefit and one personal example.',
    },
    {
      id: 'rem-q2',
      hindi: 'ऑनलाइन पढ़ाई के दौरान छात्रों का ध्यान क्यों भटक जाता है और इसे कैसे सुधारा जा सकता है?',
      english: 'Why do students get distracted during online study, and how can it be improved?',
      focusSkill: 'Cause & Fix',
      targetHint: 'Use की वजह से and उपाय है कि…',
    },
    {
      id: 'rem-q3',
      hindi: 'क्या हाइब्रिड मॉडल (कुछ दिन स्कूल, कुछ दिन ऑनलाइन) सबसे अच्छा समाधान है? पक्ष या विपक्ष में बोलिए।',
      english: 'Is a hybrid model (some days in-person, some online) the best solution? Argue for or against.',
      focusSkill: 'Evaluating Options',
      targetHint: 'Explain who benefits most from a hybrid setup.',
    },
    {
      id: 'rem-q4',
      hindi: 'शिक्षक के साथ आमने-सामने बात करने से कौन सा कौशल मिलता है जो स्क्रीन पर नहीं मिलता?',
      english: 'What skill do students gain from face-to-face interaction with teachers that screens cannot replace?',
      focusSkill: 'Nuanced Explanation',
      targetHint: 'Think about confidence, teamwork, or quick doubts.',
    },
  ],

  'debate-homework-ban': [
    {
      id: 'hw-q1',
      hindi: 'क्या आपको लगता है कि होमवर्क सच में सीखने में मदद करता है या सिर्फ़ तनाव बढ़ाता है?',
      english: 'Do you think homework genuinely helps learning or only increases stress?',
      focusSkill: 'Stance & Evidence',
      targetHint: 'Use मेरे अनुभव से… / कभी-कभी… लेकिन ज़्यादातर…',
    },
    {
      id: 'hw-q2',
      hindi: 'कुछ देश होमवर्क बहुत कम देते हैं। क्या हमारे यहाँ भी रोज़ एक घंटे से कम होमवर्क होना चाहिए?',
      english: 'Some countries assign very little homework. Should students here have less than one hour daily?',
      focusSkill: 'Comparing Standards',
      targetHint: 'Include time for sports, sleep, hobbies, and family.',
    },
    {
      id: 'hw-q3',
      hindi: 'किस तरह का होमवर्क आपको सबसे उपयोगी लगता है — लिखने वाला, प्रोजेक्ट, या बोलने वाला अभ्यास?',
      english: 'What kind of homework feels most useful — writing, projects, or speaking practice?',
      focusSkill: 'Concrete Examples',
      targetHint: 'Compare two types and say why one helps more.',
    },
    {
      id: 'hw-q4',
      hindi: 'यदि आप स्कूल के प्रिंसिपल होते, तो होमवर्क पर क्या नियम लागू करते?',
      english: 'If you were the school principal, what homework policy would you enforce?',
      focusSkill: 'Policy Proposal',
      targetHint: 'Use अगर मैं प्रिंसिपल होता/होती, तो…',
    },
  ],

  'debate-social-media': [
    {
      id: 'sm-q1',
      hindi: 'युवाओं के लिए सोशल मीडिया ज़्यादा फ़ायदेमंद है या ज़्यादा नुकसानदायक? अपना पक्ष रखिए।',
      english: 'Is social media more helpful or more harmful for young people? State your side.',
      focusSkill: 'Clear Thesis',
      targetHint: 'State your side clearly in sentence 1, then give 2 reasons.',
    },
    {
      id: 'sm-q2',
      hindi: 'सोशल मीडिया पर दूसरों की ज़िंदगी देखकर लोगों के आत्मविश्वास पर क्या असर पड़ता है?',
      english: 'How does seeing other people’s lives on social media affect self-confidence?',
      focusSkill: 'Cause & Effect',
      targetHint: 'Use तुलना करना, दबाव, आत्मविश्वास, असली ज़िंदगी.',
    },
    {
      id: 'sm-q3',
      hindi: 'इसका एक सकारात्मक उपयोग बताइए जिससे समाज या छात्रों को वास्तव में लाभ हुआ हो।',
      english: 'Share one positive use of social media that has genuinely helped society or students.',
      focusSkill: 'Counter-Perspective',
      targetHint: 'Mention learning channels, awareness campaigns, or staying in touch.',
    },
    {
      id: 'sm-q4',
      hindi: 'एक छात्र को रोज़ सोशल मीडिया का इस्तेमाल कितना करना चाहिए और कैसे संतुलन बनाएँ?',
      english: 'How much daily social media should a student use, and how do we keep balance?',
      focusSkill: 'Closing Recommendation',
      targetHint: 'Suggest a concrete limit and an offline replacement habit.',
    },
  ],

  'debate-vegetarianism': [
    {
      id: 'veg-q1',
      hindi: 'आपकी राय में शाकाहारी और मांसाहारी भोजन में से स्वास्थ्य के लिए क्या बेहतर है? क्यों?',
      english: 'In your opinion, which is better for health — vegetarian or non-vegetarian food? Why?',
      focusSkill: 'Balanced Comparison',
      targetHint: 'Mention balanced diet (संतुलित आहार), protein, and vegetables.',
    },
    {
      id: 'veg-q2',
      hindi: 'क्या भोजन की आदतें पर्यावरण और जानवरों की सुरक्षा से भी जुड़ी हैं? समझाकर बताइए।',
      english: 'Are food habits also connected to the environment and animal welfare? Explain.',
      focusSkill: 'Connecting Ideas',
      targetHint: 'Use …से जुड़ा हुआ है, इसलिए…',
    },
    {
      id: 'veg-q3',
      hindi: 'दूसरी तरफ़, कई लोग कहते हैं कि खाना निजी पसंद और संस्कृति का हिस्सा है। आप इससे कितना सहमत हैं?',
      english: 'On the other hand, many say food is a matter of personal choice and culture. How much do you agree?',
      focusSkill: 'Nuanced Agreement',
      targetHint: 'Use मैं इस बात से काफ़ी हद तक सहमत हूँ कि…, हालाँकि…',
    },
    {
      id: 'veg-q4',
      hindi: 'दुनिया भर के स्कूलों और कॉलेजों की कैंटीन में कैसा भोजन उपलब्ध होना चाहिए?',
      english: 'What kind of food should be available in school and college cafeterias around the world?',
      focusSkill: 'Final Recommendation',
      targetHint: 'Recommend clear options that respect health and personal choices.',
    },
  ],

  // ---- B2 / INTERMEDIATE-HIGH EXAMS, DRILLS & DEBATES ----
  'causative-karwana-drill': [
    {
      id: 'caus-q1',
      hindi: 'ऐसी दो चीज़ें बताइए जो आपने खुद नहीं कीं, बल्कि किसी और से करवाईं (जैसे बाल कटवाना, फ़ोन ठीक करवाना, खाना बनवाना)।',
      english: 'Share two things you did not do yourself, but had someone else do for you (haircut, phone repair, cooking).',
      focusSkill: 'Causative (-वाना)',
      targetHint: 'Use pattern: मैंने [person] से [noun] [verb]-वाया/वाई (e.g., मैंने मिस्त्री से फ़ोन ठीक करवाया).',
    },
    {
      id: 'caus-q2',
      hindi: '"मैंने पाठ पढ़ा" और "शिक्षक ने हमें पाठ पढ़वाया" में क्या अंतर है? अपने स्कूल का एक ऐसा ही जोड़ा बनाइए।',
      english: 'What is the difference between "I read the lesson" and "The teacher had us read the lesson"? Create one pair from your school life.',
      focusSkill: 'Simple vs. Causative Contrast',
      targetHint: 'Show clearly who did the action vs. who caused it.',
    },
    {
      id: 'caus-q3',
      hindi: 'अगर आपके घर में मरम्मत या कोई बड़ा कार्यक्रम हो, तो आप किन तीन कामों को बाहर से करवाएँगे?',
      english: 'If there is a repair or big event at your home, which three tasks will you hire someone to handle?',
      focusSkill: 'Future Causative (-वाऊँगा/वाऊँगी)',
      targetHint: 'Try: सफ़ाई करवाना, सजावट करवाना, खाना बनवाना, कार्ड छपवाना.',
    },
    {
      id: 'caus-q4',
      hindi: 'किसी छोटे भाई या दोस्त को आपने कुछ नया कैसे सिखाया या समझाया? "समझाना / दिखवाना" का प्रयोग कीजिए।',
      english: 'How did you explain or teach something new to a younger sibling or friend? Use "समझाना / दिखवाना".',
      focusSkill: 'First vs. Second Causative',
      targetHint: 'Remember सीखना (learn) → सिखाना (teach); समझना (understand) → समझाना (explain).',
    },
  ],

  'b2-opinion-exam-mock': [
    {
      id: 'b2op-q1',
      hindi: 'क्या आपको लगता है कि आजकल सफलता के लिए कॉलेज की डिग्री पहले जितनी ज़रूरी है? कारण और एक उदाहरण दीजिए।',
      english: 'Do you think a college degree is still as necessary for success today as before? Give reasons and one example.',
      focusSkill: 'Defended Opinion & Evidence',
      targetHint: 'Use मेरा मानना है कि…, क्योंकि…, और उदाहरण के तौर पर…',
    },
    {
      id: 'b2op-q2',
      hindi: 'दूसरी तरफ़, कई नियोक्ता (employers) कहते हैं कि डिग्री अनुशासन और बुनियादी ज्ञान दिखाती है। इस तर्क का जवाब कैसे देंगे?',
      english: 'On the other hand, many employers say a degree proves discipline and core knowledge. How do you address that argument?',
      focusSkill: 'Counterargument (हालाँकि / बावजूद)',
      targetHint: 'Acknowledge their point first using हालाँकि / इसके बावजूद, then explain your nuance.',
    },
    {
      id: 'b2op-q3',
      hindi: 'पिछले दस सालों में काम करने के तरीकों में कौन सा बड़ा बदलाव आया है और समाज पर इसका क्या असर पड़ा है?',
      english: 'What major change in how people work has happened over the past ten years, and how has it affected society?',
      focusSkill: 'Trend Analysis & Impact',
      targetHint: 'Compare पहले and आजकल using जबकि (whereas) and परिणामस्वरूप (as a result).',
    },
    {
      id: 'b2op-q4',
      hindi: 'यदि किसी युवा को दो विकल्प मिलें — सुरक्षित कम-वेतन वाली नौकरी या जोखिम भरा अपना काम — तो उसे क्या सोचना चाहिए?',
      english: 'If a young person has two choices — a safe lower-paying job or a risky startup — what factors should they weigh?',
      focusSkill: 'Weighing Trade-offs',
      targetHint: 'Contrast both choices fairly using एक ओर… दूसरी ओर…',
    },
    {
      id: 'b2op-q5',
      hindi: 'अपने पूरे विचार का निचोड़ दो स्पष्ट वाक्यों में बताइए — शिक्षा और अनुभव के बीच सबसे अच्छा संतुलन क्या है?',
      english: 'Summarize your view in two crisp sentences — what is the best balance between education and real-world experience?',
      focusSkill: 'Structured Conclusion',
      targetHint: 'Start with निष्कर्षतः / अंत में, इसलिए…',
    },
  ],

  'participles-hue-drill': [
    {
      id: 'part-q1',
      hindi: '"हुए" लगाकर एक वाक्य बनाइए जो बताए कि पढ़ाई या यात्रा करते समय आप साथ-साथ क्या करते हैं (जैसे संगीत सुनते हुए)।',
      english: 'Make one sentence using "हुए" to describe what you do simultaneously while studying or traveling (e.g., while listening to music).',
      focusSkill: 'Simultaneous Action (-ते हुए)',
      targetHint: 'Always use oblique masculine plural -ते हुए regardless of subject gender: वह गाते हुए काम करती है.',
    },
    {
      id: 'part-q2',
      hindi: 'सुबह उठने से स्कूल/काम पहुँचने तक के तीन काम "कर" लगाकर एक ही प्रवाहपूर्ण वाक्य में बोलिए।',
      english: 'Combine three morning actions from waking up to reaching school/work into ONE flowing sentence using "कर".',
      focusSkill: 'Sequence (-कर)',
      targetHint: 'Example: मैं जल्दी उठकर, नाश्ता करके, और बैग लेकर निकलता हूँ.',
    },
    {
      id: 'part-q3',
      hindi: 'किसी जगह या व्यक्ति की स्थिति का वर्णन "हुआ/हुई/हुए" से कीजिए (जैसे थका हुआ, खुली हुई खिड़की, सजे हुए कमरे)।',
      english: 'Describe a state using "हुआ / हुई / हुए" (like tired, open window, decorated rooms).',
      focusSkill: 'Stative Participle Agreement',
      targetHint: 'Here हुआ/हुई/हुए agrees with the noun: खुली हुई किताब (f.), टूटा हुआ फ़ोन (m.), सजे हुए घर (m. pl.).',
    },
    {
      id: 'part-q4',
      hindi: 'इन दो छोटे वाक्यों को जोड़कर एक अच्छा B2 वाक्य बनाइए: "मैंने यह ख़बर सुनी। मैं तुरंत अपने दोस्त के घर गया।"',
      english: 'Combine these two short sentences into one smooth B2 sentence: "I heard this news. I immediately went to my friend’s house."',
      focusSkill: 'Sentence Combining',
      targetHint: 'Use यह ख़बर सुनकर / सुनते ही…',
    },
  ],

  'debate-ai-education': [
    {
      id: 'aied-q1',
      hindi: 'क्या AI भविष्य में पारंपरिक लिखित परीक्षाओं की जगह ले सकता है? अपना पक्ष स्पष्ट कारणों के साथ रखिए।',
      english: 'Can AI replace traditional written exams in the future? State your side with clear reasons.',
      focusSkill: 'Nuanced Position',
      targetHint: 'Explain both learning efficiency and real-world limits.',
    },
    {
      id: 'aied-q2',
      hindi: 'कुछ शिक्षक कहते हैं कि AI से छात्रों की मौलिक सोच (creativity) और लेखन क्षमता कमज़ोर होगी। आप क्या सोचते हैं?',
      english: 'Some teachers worry AI will weaken students’ original thinking and writing ability. What do you think?',
      focusSkill: 'Addressing Concerns',
      targetHint: 'Use हालाँकि यह चिंता जायज़ है…, फिर भी…',
    },
    {
      id: 'aied-q3',
      hindi: 'भाषा सीखने या गणित का अभ्यास करने में AI से कौन सी निष्पक्ष मदद मिल सकती है जो बड़ी क्लास में कठिन होती है?',
      english: 'In language or math practice, what fair help can AI offer that is hard in a crowded classroom?',
      focusSkill: 'Concrete Examples',
      targetHint: 'Mention instant feedback, pacing, and low-pressure practice.',
    },
    {
      id: 'aied-q4',
      hindi: 'आप स्कूलों में AI के सही उपयोग के लिए कौन से दो सख़्त नियम बनाएँगे ताकि दुरुपयोग न हो?',
      english: 'What two strict rules would you set for using AI properly in schools so it is not misused?',
      focusSkill: 'Policy Formulation',
      targetHint: 'Be concrete about transparency, oral checks, or when AI is allowed.',
    },
  ],

  'b2-final-mastery-exam': [
    {
      id: 'b2f-q1',
      hindi: 'अपनी पिछली किसी ऐसी चुनौती (challenge) की कहानी विस्तार से बताइए जिसने आपकी सोच बदल दी — पहले क्या हुआ, आपने क्या किया, और क्या सीखा?',
      english: 'Tell the full story of a past challenge that changed how you think — what happened, what you did, and what you learned.',
      focusSkill: 'Extended Past Narration',
      targetHint: 'Keep ने, past tense agreement, and time connectors sharp throughout.',
    },
    {
      id: 'b2f-q2',
      hindi: 'एक शहर के अधिकारी से औपचारिक (formal) हिंदी में शिकायत करते हुए बताइए कि आपके इलाके में सड़क या पानी की समस्या क्यों तुरंत ठीक होनी चाहिए।',
      english: 'Speak formally to a city official explaining why a road or water problem in your area needs urgent repair.',
      focusSkill: 'Formal Register & Persuasion',
      targetHint: 'Use आप, कृपया, अनुरोध है कि, असुविधा, और शीघ्र समाधान.',
    },
    {
      id: 'b2f-q3',
      hindi: 'आज के दौर में ऑनलाइन जानकारी बहुत तेज़ी से फैलती है — एक व्यक्ति अफ़वाह (rumor) और सच में फ़र्क कैसे करे?',
      english: 'Information spreads very fast online today — how should someone distinguish rumors from truth?',
      focusSkill: 'Analytical Reasoning',
      targetHint: 'Explain 2–3 clear steps using सबसे पहले, इसके अलावा, and सुनिश्चित करना.',
    },
    {
      id: 'b2f-q4',
      hindi: 'अगर कल आपके स्कूल या शहर की मुख्य कार्यक्रम योजना अचानक रद्द हो जाए, तो आप टीम को कैसे सँभालेंगे और क्या वैकल्पिक योजना बनाएँगे?',
      english: 'If your school or city’s main event plan gets canceled suddenly tomorrow, how would you lead the team and create a backup plan?',
      focusSkill: 'Hypothetical Problem-Solving',
      targetHint: 'Use अगर… हो जाए, तो मैं…, साथ ही…, और सबसे पहले…',
    },
    {
      id: 'b2f-q5',
      hindi: 'अंतिम प्रश्न: हिंदी सीखने के अपने इस सफ़र के बारे में बताइए — B1 से आगे बढ़ते हुए आपके लिए क्या सबसे कठिन था और अगला लक्ष्य क्या है?',
      english: 'Final question: reflect on your Hindi learning journey — moving beyond B1, what felt hardest and what is your next goal?',
      focusSkill: 'Self-Reflection (Past → Future)',
      targetHint: 'Blend past challenges, current confidence, and future goals smoothly.',
    },
  ],

  'formal-register-aap-drill': [
    {
      id: 'form-q1',
      hindi: 'अपने शिक्षक को औपचारिक हिंदी में बताइए कि तबीयत ठीक न होने के कारण आप कल कक्षा में नहीं आ सके, और नोट्स माँगिए।',
      english: 'Tell your teacher in formal Hindi that you could not attend class yesterday due to illness, and politely request the notes.',
      focusSkill: 'Formal Apology & Request',
      targetHint: 'Use मैं क्षमा चाहता/चाहती हूँ, अनुरोध है कि, and कृपया.',
    },
    {
      id: 'form-q2',
      hindi: 'इस अनौपचारिक वाक्य को सम्मानजनक/औपचारिक हिंदी में बदलिए: "तुम मुझे यह फ़ाइल जल्दी भेजो और बात सुनो।"',
      english: 'Convert this casual sentence into respectful formal Hindi: "तुम मुझे यह फ़ाइल जल्दी भेजो और बात सुनो।"',
      focusSkill: 'Register Shifting (तुम → आप)',
      targetHint: 'Use क्या आप कृपया… भेज सकते हैं / दीजिएगा / सुनिए.',
    },
    {
      id: 'form-q3',
      hindi: 'किसी मेहमान या वरिष्ठ अधिकारी का स्वागत करते हुए दो शिष्ट वाक्य बोलिए।',
      english: 'Say two polite sentences welcoming a guest or senior official.',
      focusSkill: 'Respectful Hospitality',
      targetHint: 'Use आपका स्वागत है, कृपया आइए/विराजिए, मुझे खुशी है कि आप पधारे.',
    },
    {
      id: 'form-q4',
      hindi: 'किसी की मदद मिलने के बाद औपचारिक आभार व्यक्त करते हुए बताइए कि उस मदद से आपका काम कैसे बना।',
      english: 'Express formal gratitude after receiving help and explain how it helped complete your work.',
      focusSkill: 'Formal Gratitude',
      targetHint: 'Use मैं आपका बहुत आभारी हूँ कि… / आपके सहयोग के लिए धन्यवाद.',
    },
  ],

  'compound-verbs-lena-dena-drill': [
    {
      id: 'cmp-q1',
      hindi: 'तीन ऐसे काम बताइए जो आप अपने लिए तुरंत पूरा कर लेते हैं — "कर लेना / खा लेना / पढ़ लेना" जैसा प्रयोग कीजिए।',
      english: 'Mention three tasks you complete for yourself promptly using compound verbs like "कर लेना / खा लेना / पढ़ लेना".',
      focusSkill: 'लेना (For Oneself)',
      targetHint: 'Remember लेना highlights self-benefit or completion: मैंने नोट्स बना लिए.',
    },
    {
      id: 'cmp-q2',
      hindi: 'किसी दूसरे की मदद में आपने जो काम किए, उन्हें "भेज देना / बता देना / समझा देना" के साथ बोलिए।',
      english: 'Describe things you did for someone else using "भेज देना / बता देना / समझा देना".',
      focusSkill: 'देना (For Others)',
      targetHint: 'देना emphasizes outward direction toward another person.',
    },
    {
      id: 'cmp-q3',
      hindi: 'किसी अचानक हुई घटना के बारे में बताइए जिसमें "हो जाना / छूट जाना / भूल जाना" आए।',
      english: 'Tell about a sudden event using "हो जाना / छूट जाना / भूल जाना".',
      focusSkill: 'जाना (Completion / Suddenness)',
      targetHint: 'Watch agreement: मेरी ट्रेन छूट गई, मैं चाबी भूल गया/गई.',
    },
    {
      id: 'cmp-q4',
      hindi: 'सामान्य "मैंने किताब पढ़ी" और "मैंने पूरी किताब पढ़ डाली" के भाव में क्या अंतर है? अपना उदाहरण दीजिए।',
      english: 'Explain the nuance between plain "मैंने किताब पढ़ी" and "मैंने पूरी किताब पढ़ डाली". Give your own example.',
      focusSkill: 'Nuance (डालना / बैठना)',
      targetHint: 'डालना adds intensity/effort ("read the whole thing right through!").',
    },
  ],

  'b2-hypothesis-problem-exam': [
    {
      id: 'hyp-q1',
      hindi: 'आप एक महत्वपूर्ण ऑनलाइन प्रेज़ेंटेशन दे रहे हैं और अचानक इंटरनेट बंद हो जाता है। आप स्थिति को कैसे सँभालेंगे?',
      english: 'You are giving an important online presentation and the internet suddenly cuts out. How will you handle it?',
      focusSkill: 'Crisis Response',
      targetHint: 'Give a step-by-step calm plan using सबसे पहले, फ़ोन हॉटस्पॉट / संदेश भेजकर, फिर…',
    },
    {
      id: 'hyp-q2',
      hindi: 'आपके समूह प्रोजेक्ट में एक सदस्य ने समय पर अपना हिस्सा पूरा नहीं किया और कल अंतिम दिन है। आप उससे क्या कहेंगे?',
      english: 'In your group project, one teammate did not finish their part on time and tomorrow is the deadline. What will you say to them?',
      focusSkill: 'Firm Yet Polite Leadership',
      targetHint: 'Balance clarity and teamwork without sounding harsh.',
    },
    {
      id: 'hyp-q3',
      hindi: 'यदि किसी अनजान शहर में आपका पर्स या फ़ोन खो जाए, तो पहले घंटे में आप कौन से तीन कदम उठाएँगे?',
      english: 'If you lose your wallet or phone in an unfamiliar city, what three steps will you take in the first hour?',
      focusSkill: 'Structured Sequence',
      targetHint: 'Use पहले, उसके तुरंत बाद, और आखिर में.',
    },
    {
      id: 'hyp-q4',
      hindi: 'ऐसी समस्या दोबारा न हो, इसके लिए आप भविष्य में पहले से क्या तैयारी रखेंगे?',
      english: 'What preparation will you keep in place so that this kind of problem does not happen again?',
      focusSkill: 'Prevention & Future Planning',
      targetHint: 'Link cause to prevention using ताकि भविष्य में… न हो.',
    },
  ],

  'cultural-etiquette-debate': [
    {
      id: 'cult-q1',
      hindi: 'क्या संयुक्त परिवार आज के समय में छोटे परिवार से बेहतर है? अपने एक ठोस कारण के साथ जवाब दीजिए।',
      english: 'Are joint families better than nuclear families today? Answer with one solid reason.',
      focusSkill: 'Opinion with Reason',
      targetHint: 'Use मेरे विचार से… क्योंकि… and compare both briefly.',
    },
    {
      id: 'cult-q2',
      hindi: 'माता-पिता की उम्मीदों और अपनी आज़ादी के बीच सही संतुलन कैसे बनाया जा सकता है?',
      english: 'How can a healthy balance be built between parents’ expectations and personal independence?',
      focusSkill: 'Balanced Argument',
      targetHint: 'Use एक तरफ़… वहीं दूसरी तरफ़… to present both sides.',
    },
    {
      id: 'cult-q3',
      hindi: 'क्या नई पीढ़ी को पुरानी परंपराएँ वैसी ही निभानी चाहिए या उन्हें समय के साथ बदलना चाहिए?',
      english: 'Should the younger generation follow old traditions as they are, or adapt them to modern times?',
      focusSkill: 'Nuanced Contrast',
      targetHint: 'Use हालाँकि… फिर भी… or समय के साथ….',
    },
    {
      id: 'cult-q4',
      hindi: 'आपके अपने परिवार की ऐसी कौन सी परंपरा है जिसे आप भविष्य में हमेशा बचाकर रखना चाहेंगे और क्यों?',
      english: 'Which tradition from your own family would you always want to preserve in the future, and why?',
      focusSkill: 'Personal Example & Future Tense',
      targetHint: 'Connect a specific memory with future intent (मैं चाहूँगा/चाहूँगी कि…).',
    },
  ],

  'b1-checkpoint-quiz': [
    {
      id: 'b1q-1',
      hindi: 'सही का/की/के लगाकर पूरा वाक्य बोलिए: मेरे दोस्त (किताब) और मेरी बहन (कंप्यूटर) मेज़ पर हैं।',
      english: 'Complete and say with the right का/की/के: My friend’s book and my sister’s computer are on the table.',
      focusSkill: 'Gender Agreement (का / की / के)',
      targetHint: 'किताब is feminine (की किताब); कंप्यूटर is masculine (का कंप्यूटर).',
    },
    {
      id: 'b1q-2',
      hindi: 'कल शाम को आपने और आपके परिवार ने क्या किया? दो भूतकाल वाक्य "ने" का उपयोग करके बताइए।',
      english: 'What did you and your family do yesterday evening? Give two past-tense sentences using ने.',
      focusSkill: 'Ergative Past Tense (ने)',
      targetHint: 'Use मैंने / हमने + object + past verb (खाया, देखी, बनाया).',
    },
    {
      id: 'b1q-3',
      hindi: 'अगर कल पूरे दिन भारी बारिश हो, तो आप अपना समय कैसे बिताएँगे?',
      english: 'If it rains heavily all day tomorrow, how will you spend your time?',
      focusSkill: 'If/Then Conditionals (अगर...तो)',
      targetHint: 'Use अगर… हुई तो मैं… करूँगा/करूँगी.',
    },
    {
      id: 'b1q-4',
      hindi: 'एक काम बताइए जो आप अच्छी तरह कर सकते हैं और एक काम जो आप अभी नहीं कर पाते।',
      english: 'Name one thing you can do well and one thing you still cannot manage to do.',
      focusSkill: 'Ability Verbs (सकना / पाना)',
      targetHint: 'Contrast कर सकता/सकती हूँ with नहीं कर पाता/पाती.',
    },
    {
      id: 'b1q-5',
      hindi: 'आप होटल के रिसेप्शन पर हैं और आपके कमरे में गर्म पानी नहीं आ रहा। आप कर्मचारियों से क्या कहेंगे?',
      english: 'You are at a hotel reception and there is no hot water in your room. What do you say to the staff?',
      focusSkill: 'Practical Problem Solving',
      targetHint: 'Politely state the problem and ask for a fix or room change.',
    },
    {
      id: 'b1q-6',
      hindi: 'ऑनलाइन पढ़ाई और स्कूल जाकर पढ़ाई में से आपको कौन सी बेहतर लगती है? एक कारण और एक उदाहरण दीजिए।',
      english: 'Between online study and going to school, which do you prefer? Give one reason and one example.',
      focusSkill: 'Opinion + Reason + Example',
      targetHint: 'Use मुझे… बेहतर लगती है क्योंकि… उदाहरण के लिए….',
    },
  ],

  'b1plus-mastery-quiz': [
    {
      id: 'b1pq-1',
      hindi: 'अपने मैनेजर को औपचारिक हिंदी में बताइए कि आपको मीटिंग में पाँच मिनट की देरी होगी और माफ़ी माँगिए।',
      english: 'Tell your manager in formal Hindi that you will be 5 minutes late to the meeting and apologize politely.',
      focusSkill: 'Formal Register (आप)',
      targetHint: 'Use कृपया, खेद/क्षमा, and पाँच मिनट की देरी हो जाएगी.',
    },
    {
      id: 'b1pq-2',
      hindi: 'इन दोनों शब्दों में फ़र्क़ दिखाते हुए दो वाक्य बनाइए: "मरम्मत करना" और "मरम्मत करवाना"।',
      english: 'Make two sentences showing the difference between doing a repair yourself (करना) and having someone else do it (करवाना).',
      focusSkill: 'Causative Verbs (करना / करवाना)',
      targetHint: 'Use मैंने खुद… की vs मैंने मैकेनिक से… करवाई.',
    },
    {
      id: 'b1pq-3',
      hindi: 'लेना, देना या जाना का सही संयुक्त क्रिया रूप लगाकर बताइए कि आपने किसी दोस्त की क्या मदद की।',
      english: 'Using a compound verb (लेना / देना / जाना), describe how you helped a friend.',
      focusSkill: 'Compound Verbs (लेना / देना / जाना)',
      targetHint: 'Try समझा दिया, भेज दिया, कर लिया, or हो गया.',
    },
    {
      id: 'b1pq-4',
      hindi: 'आप शहर में या गाँव में कहाँ रहना पसंद करेंगे? दोनों के एक-एक फ़ायदे या नुकसान बताइए।',
      english: 'Would you prefer living in a city or a village? Give one pro or con of each.',
      focusSkill: 'Comparison & Trade-offs',
      targetHint: 'Use जहाँ… वहीं दूसरी ओर….',
    },
    {
      id: 'b1pq-5',
      hindi: 'शहरों में प्रदूषण कम करने के लिए आम लोग कौन से दो कदम उठा सकते हैं?',
      english: 'What two steps can ordinary people take to reduce pollution in cities?',
      focusSkill: 'Solutions & Recommendations',
      targetHint: 'Use लोगों को… करना चाहिए ताकि….',
    },
    {
      id: 'b1pq-6',
      hindi: 'संक्षिप्त में बताइए कि क्या एक नए छात्र को कॉलेज के पहले साल में पार्ट-टाइम काम करना चाहिए?',
      english: 'Briefly explain whether a new student should work part-time during their first year of college.',
      focusSkill: 'Supported Opinion (B1+)',
      targetHint: 'Give a clear stance, one reason, and acknowledge one opposing point.',
    },
  ],

  'b2-connectors-nuance-quiz': [
    {
      id: 'b2c-1',
      hindi: '"हालाँकि… फिर भी…" का सही उपयोग करके अपने दिन या पढ़ाई के बारे में एक वाक्य बोलिए।',
      english: 'Make one sentence about your day or studies correctly using "हालाँकि… फिर भी…" (although… still…).',
      focusSkill: 'Concession (हालाँकि… फिर भी)',
      targetHint: 'Keep both clauses connected smoothly in one sentence.',
    },
    {
      id: 'b2c-2',
      hindi: '"इसके बावजूद" (despite this) लगाकर किसी मुश्किल के बाद मिली सफलता का एक वाक्य बनाइए।',
      english: 'Use "इसके बावजूद" (despite this) to describe a success achieved after a difficulty.',
      focusSkill: 'Contrast (इसके बावजूद)',
      targetHint: 'Example pattern: समय कम था। इसके बावजूद मैंने पूरा प्रोजेक्ट समय पर जमा कर दिया।',
    },
    {
      id: 'b2c-3',
      hindi: '"जबकि" (whereas) का प्रयोग करके अपनी दो आदतों या दो शहरों की तुलना कीजिए।',
      english: 'Use "जबकि" (whereas) to compare two habits or two cities.',
      focusSkill: 'Direct Contrast (जबकि)',
      targetHint: 'Put जबकि between the two contrasting facts.',
    },
    {
      id: 'b2c-4',
      hindi: '"न केवल… बल्कि… भी" लगाकर हिंदी सीखने के दो फ़ायदे बताइए।',
      english: 'Use "न केवल… बल्कि… भी" (not only… but also) to state two benefits of learning Hindi.',
      focusSkill: 'Additive Emphasis (न केवल… बल्कि)',
      targetHint: 'Structure: हिंदी सीखना न केवल… बल्कि… भी है।',
    },
    {
      id: 'b2c-5',
      hindi: '"जहाँ तक मेरी राय की बात है…" से शुरू करते हुए टेक्नोलॉजी पर अपनी एक स्पष्ट राय दीजिए।',
      english: 'Start with "जहाँ तक मेरी राय की बात है…" (as far as my opinion goes…) and give one clear view on technology.',
      focusSkill: 'Discourse Framing (जहाँ तक)',
      targetHint: 'Follow the opening frame with a clear claim and reason.',
    },
  ],

  'b2-rapid-fire-review-quiz': [
    {
      id: 'b2rf-1',
      hindi: 'एक वाक्य में "हुए" या "कर" (participle) का प्रयोग करके सुबह की अपनी तैयारी बताइए।',
      english: 'Describe your morning routine in one connected sentence using a participle ("हुए" or "कर").',
      focusSkill: 'Participles (कर / हुए)',
      targetHint: 'Example: चाय पीते हुए मैंने समाचार पढ़े और तैयार होकर बाहर निकला।',
    },
    {
      id: 'b2rf-2',
      hindi: 'आपकी उड़ान रद्द हो गई है और कल आपका महत्वपूर्ण इंटरव्यू है। एयरलाइन अधिकारी से औपचारिक और दृढ़ लहजे में क्या कहेंगे?',
      english: 'Your flight was canceled and you have an important interview tomorrow. What do you say firmly yet politely to the airline agent?',
      focusSkill: 'Formal Complaint & Negotiation',
      targetHint: 'Explain urgency and request a specific solution (अगली उड़ान / होटल).',
    },
    {
      id: 'b2rf-3',
      hindi: '"करवाना" (causative) का सही उपयोग करके बताइए कि किसी बड़े कार्यक्रम से पहले आपने क्या-क्या इंतज़ाम करवाए।',
      english: 'Using the causative "करवाना", say what arrangements you got done before a big event.',
      focusSkill: 'Causative Accuracy (करवाना)',
      targetHint: 'Use किसी से… करवाया / करवाई matching noun gender.',
    },
    {
      id: 'b2rf-4',
      hindi: 'अगर सरकार स्कूलों में आर्टिफिशियल इंटेलिजेंस को पूरी तरह अनुमति दे दे, तो उसका एक फायदा और एक खतरा क्या होगा?',
      english: 'If the government fully allowed AI in schools, what would be one benefit and one risk?',
      focusSkill: 'Hypothetical & Balanced View',
      targetHint: 'Use यदि… दे दे तो… एक ओर… दूसरी ओर….',
    },
    {
      id: 'b2rf-5',
      hindi: 'अपने दोस्त के इस विचार से शालीनता से असहमत होइए: "विदेशी भाषा सीखने की अब कोई ज़रूरत नहीं है।"',
      english: 'Politely disagree with your friend’s claim: "There is no longer any need to learn a foreign language."',
      focusSkill: 'Polite Disagreement',
      targetHint: 'Use मैं आपकी बात समझता/समझती हूँ, लेकिन मेरे विचार से….',
    },
    {
      id: 'b2rf-6',
      hindi: 'तीन वाक्यों में बताइए कि पिछले छह महीनों में आपकी हिंदी में क्या सुधार आया है और आपका अगला लक्ष्य क्या है।',
      english: 'In three sentences, explain how your Hindi has improved in the past six months and what your next goal is.',
      focusSkill: 'Past-to-Future Synthesis (B2)',
      targetHint: 'Mix past progress, present comfort, and future B2 goal cleanly.',
    },
  ],
};

export function getStructuredQuestionsForTopic(topicId: string): StructuredQuestion[] | null {
  return STRUCTURED_QUESTIONS[topicId] ?? null;
}

/**
 * Extracts the active structured question index from the session messages.
 * Structured question messages use the deterministic id prefix `sq_<index>_<timestamp>`.
 */
export function getLatestStructuredQuestionIndex(
  messages: Array<{ id: string }>,
  totalQuestions: number
): number {
  let latest = 0;
  for (const msg of messages) {
    const match = /^sq_(\d+)_/.exec(msg.id);
    if (match) {
      const idx = Number(match[1]);
      if (Number.isInteger(idx) && idx >= 0 && idx < totalQuestions) {
        latest = idx;
      }
    }
  }
  return latest;
}

/**
 * Detects if the learner is asking to move to the next question.
 * Distinguishes pure "next question" commands from full answers that end with "अगला सवाल दो".
 */
export function detectNextQuestionIntent(rawText: string): {
  wantsNext: boolean;
  answerWithoutCommand: string;
} {
  const text = rawText.trim();
  const trailingRe =
    /(?:[,।.\s]+)?(?:ठीक है\s*)?(?:अब|अभी)?\s*(?:मुझे\s*)?(?:अगला|अगले|दूसरा|दूसरे|नेक्स्ट)\s*(?:सवाल|प्रश्न|question)\s*(?:दो|दीजिए|दें|पूछो|पूछिए|please|plz)?[\s।.!?]*$/i;
  const englishOnlyRe = /^(?:next|next question|skip|skip question|move on)[\s.!?]*$/i;

  if (englishOnlyRe.test(text)) {
    return { wantsNext: true, answerWithoutCommand: '' };
  }

  const match = trailingRe.exec(text);
  if (!match) {
    return { wantsNext: false, answerWithoutCommand: text };
  }

  const stripped = text.slice(0, match.index).trim();
  const wordCount = stripped.split(/\s+/).filter(Boolean).length;
  return {
    wantsNext: true,
    answerWithoutCommand: wordCount >= 3 ? stripped : '',
  };
}
