# OG — Bilingual Audio, Music & Voice Production Sheet

Generated: 29 December 2026 (IST) · **Zero audio credits spent.**
No music or voice files are present in `assets/audio/` yet; the runtime plays silent fallback for missing music/voice and synthesized nonmusical Web Audio SFX + gentle wind ambience.

## 1. Original Music Cues (`assets/audio/music/`)
- `aven_peace.ogg` — Peaceful Aven clifftop exploration & home garden (loopable, 60–90 s)
- `transit_mystery.ogg` — Star map, Neris docks & Thalos research mystery (loopable, 60–90 s)
- `combat_tension.ogg` — Active encounters & Veyra invasion (loopable, 60–90 s)
- `boss_encounter.ogg` — Training Warden & The Sentinel 3-phase fights (loopable, 60–90 s)
- `cliffhanger_end.ogg` — Boundary 01 observatory reveal & completion (loopable, 45–60 s)

Music automatically loops seamlessly, crossfades between states, ducks to ~35% volume during dialogue/voice playback, and respects the independent **Music** slider & Master Mute.

## 2. Distinct Character Voice Casting (ElevenLabs / Google AI Studio)
Use original synthetic voices only. Never clone real people without written permission.

| Speaker | Voice Direction |
|---|---|
| **NICRIS** | Young adult male (20s), warm clear tenor, calm dry wit, protective urgency in crisis. No real-person cloning. |
| **Lina** | Young adult female (early 20s), expressive bright mezzo, teasing warmth & grounded concern. |
| **Jan** | Mature male (50s–60s), gentle baritone, composed estate steward warmth. |
| **Rook** | Young adult male (20s), slightly raspy friendly mid-range, nimble conversational pace, dry humor under stress. |
| **Ivara** | Mature female (40s–50s), authoritative crisp alto, restrained stillness, quiet dread on 12.8. |
| **Iris** | Synthetic neutral AI voice, calm precise cadence, subtle crisp chime EQ, zero villainous distortion. |
| **Sol** | Older male (50s), thoughtful slightly breathless tenor, perceptive researcher urgency. |
| **Sera** | Adult female (30s), capable grounded alto, pragmatic dockside resilience. |
| **Sentinel** | Androgynous / masked non-human resonant timbre, slow regal calm, faint harmonic layer (never growling monster). |
| **Dock operator** | Adult (30s–40s), tired practical mid-range, urgent harbor call. |
| **Survivor** | Adult female (30s), breathless startled mid-high, restrained shock. |
| **Radio** | Filtered comms voice (bandpass 400–3200 Hz, faint static tick). On 12.10, neutral dispatcher announcing NICRIS Vale. |

> [!NOTE]
> Canon pronoun check preserved: Line `08.10` English script reads `"You saw his face when you said Veyra."` while `docs/02` Cast Bible describes Ivara as `"she"`. Hindi line `08.10` uses respectful gender-neutral `"उनका चेहरा"`. Confirm with creator before generating final `08.10` voice audio.

## 3. Complete 114-Line Bilingual Recording Script
Target folder structure: `assets/audio/voice/en/<ID>.ogg` (or `.mp3`/`.wav`) and `assets/audio/voice/hi/<ID>.ogg`.

| ID | Speaker | Emotion | Est. s | EN File / HI File | English (Canonical) | Hindi (Devanagari) |
|---|---|---|---|---|---|---|
| `01.1` | Jan | warm | 3.8 | `en/01.1.ogg` / `hi/01.1.ogg` | Your father's envoy coat is pressed. Your plants are not. | तुम्हारे पिता का दूत कोट इस्त्री हो चुका है। तुम्हारे पौधे नहीं। |
| `01.2` | NICRIS | warm | 1.9 | `en/01.2.ogg` / `hi/01.2.ogg` | They don't seem to mind. | इन्हें ज़्यादा फ़र्क पड़ता नहीं लगता। |
| `01.3` | Lina | warm | 3.1 | `en/01.3.ogg` / `hi/01.3.ogg` | Don't let the commander hear you say that. | कमांडर ने सुन लिया तो ख़ैर नहीं। |
| `01.4` | NICRIS | neutral | 1.9 | `en/01.4.ogg` / `hi/01.4.ogg` | How is the little one? | यह नन्हा पौधा कैसा है? |
| `01.5` | Lina | warm | 3.8 | `en/01.5.ogg` / `hi/01.5.ogg` | Stubborn. Like you. One more day and it might bloom. | ज़िद्दी है। बिलकुल तुम्हारे जैसा। एक और दिन, शायद खिल उठे। |
| `01.6` | NICRIS | determined | 1.9 | `en/01.6.ogg` / `hi/01.6.ogg` | I'll be back before then. | तब तक मैं वापस आ जाऊँगा। |
| `01.7` | Iris | neutral | 3.5 | `en/01.7.ogg` / `hi/01.7.ogg` | Departure briefing in four minutes. Probability of punctuality: low. | प्रस्थान ब्रीफ़िंग चार मिनट में। समय पर पहुँचने की संभावना: कम। |
| `01.8` | NICRIS | neutral | 1.5 | `en/01.8.ogg` / `hi/01.8.ogg` | You could try encouragement. | थोड़ा हौसला बढ़ाकर भी देख सकती हो। |
| `01.9` | Iris | neutral | 1.2 | `en/01.9.ogg` / `hi/01.9.ogg` | You are improving. | तुम पहले से बेहतर हो रहे हो। |
| `02.1` | Rook | worried | 3.1 | `en/02.1.ogg` / `hi/02.1.ogg` | Neris called again. Something hit the outer dock. | नेरिस से फिर संदेश आया है। बाहरी डॉक पर किसी चीज़ ने हमला किया। |
| `02.2` | NICRIS | neutral | 1.5 | `en/02.2.ogg` / `hi/02.2.ogg` | Did they see what? | क्या उन्होंने देखा कि वह क्या था? |
| `02.3` | Rook | worried | 2.7 | `en/02.3.ogg` / `hi/02.3.ogg` | Two reports. Two different answers. Same building. | दो रिपोर्टें। दो अलग जवाब। वही एक इमारत। |
| `02.4` | Iris | alert | 4.6 | `en/02.4.ogg` / `hi/02.4.ogg` | Training systems ready. Move, aim, dash. Do not confuse confidence with control. | प्रशिक्षण प्रणाली तैयार है। चलो, निशाना लगाओ, डॉज करो। आत्मविश्वास को नियंत्रण मत समझना। |
| `02.5` | NICRIS | neutral | 1.5 | `en/02.5.ogg` / `hi/02.5.ogg` | That's almost a compliment. | यह लगभग तारीफ़ जैसा लगा। |
| `02.6` | Rook | neutral | 3.5 | `en/02.6.ogg` / `hi/02.6.ogg` | Try not to break the training wall this time. | इस बार प्रशिक्षण दीवार मत तोड़ देना। |
| `02.7` | Iris | neutral | 1.5 | `en/02.7.ogg` / `hi/02.7.ogg` | Training complete. Equipment checked. | प्रशिक्षण पूरा। उपकरण जाँचे गए। |
| `03.1` | Ivara | determined | 4.6 | `en/03.1.ogg` / `hi/03.1.ogg` | Four worlds. Four borders. We don't send armies through them on rumors. | चार दुनियाएँ। चार सीमाएँ। हम अफ़वाहों पर वहाँ सेना नहीं भेजते। |
| `03.2` | NICRIS | determined | 2.7 | `en/03.2.ogg` / `hi/03.2.ogg` | Then send me to find the truth. | तो सच ढूँढने के लिए मुझे भेज दीजिए। |
| `03.3` | Ivara | determined | 6.5 | `en/03.3.ogg` / `hi/03.3.ogg` | You are an envoy, not a war hero. Investigate Neris, Thalos and Veyra. Bring evidence, not theories. | तुम दूत हो, युद्ध-नायक नहीं। नेरिस, थालोस और वेरा की जाँच करो। सिद्धांत नहीं, सबूत लाओ। |
| `03.4` | Iris | neutral | 1.2 | `en/03.4.ogg` / `hi/03.4.ogg` | Transit route confirmed. | ट्रांज़िट मार्ग की पुष्टि हो गई। |
| `03.5` | Rook | neutral | 2.3 | `en/03.5.ogg` / `hi/03.5.ogg` | And bring me back my ship. | और मेरा जहाज़ सही-सलामत लौटा लाना। |
| `03.6` | NICRIS | neutral | 1.2 | `en/03.6.ogg` / `hi/03.6.ogg` | I'm borrowing it. | मैं बस उधार ले रहा हूँ। |
| `03.7` | Rook | warm | 1.9 | `en/03.7.ogg` / `hi/03.7.ogg` | That's what makes me nervous. | यही बात तो मुझे परेशान करती है। |
| `04.1` | Dock operator | alert | 4.2 | `en/04.1.ogg` / `hi/04.1.ogg` | They came before the alarms. Half the port is locked down. | वे अलार्म बजने से पहले ही आ गए। आधा बंदरगाह बंद पड़ा है। |
| `04.2` | NICRIS | neutral | 1.5 | `en/04.2.ogg` / `hi/04.2.ogg` | Where are the survivors? | बचे हुए लोग कहाँ हैं? |
| `04.3` | Dock operator | neutral | 3.5 | `en/04.3.ogg` / `hi/04.3.ogg` | Past the cargo lift. There are still people trapped. | कार्गो लिफ़्ट के उस पार। कुछ लोग अभी भी अंदर फँसे हैं। |
| `04.4` | Iris | neutral | 2.7 | `en/04.4.ogg` / `hi/04.4.ogg` | Objective: secure the route and escort survivors. | लक्ष्य: रास्ता सुरक्षित करो और बचे हुए लोगों को बाहर निकालो। |
| `04.5` | Survivor | worried | 1.2 | `en/04.5.ogg` / `hi/04.5.ogg` | You... you're back? | तुम... तुम वापस आ गए? |
| `04.6` | NICRIS | neutral | 1.2 | `en/04.6.ogg` / `hi/04.6.ogg` | Have we met? | क्या हम पहले मिले हैं? |
| `04.7` | Survivor | worried | 1.9 | `en/04.7.ogg` / `hi/04.7.ogg` | No. I must be mistaken. | नहीं। ज़रूर मुझे ग़लतफ़हमी हुई होगी। |
| `04.8` | Rook | neutral | 1.5 | `en/04.8.ogg` / `hi/04.8.ogg` | Let's get her out. | चलो, इन्हें बाहर निकालते हैं। |
| `04.9` | Iris | alert | 3.8 | `en/04.9.ogg` / `hi/04.9.ogg` | Evidence packet one archived. Witness statement inconsistent with mission history. | सबूत पैकेट एक सुरक्षित किया गया। गवाह का बयान मिशन इतिहास से मेल नहीं खाता। |
| `05.1` | Sol | worried | 4.2 | `en/05.1.ogg` / `hi/05.1.ogg` | The signal arrived nine seconds before we sent the distress call. | डिस्ट्रेस कॉल भेजने से नौ सेकंड पहले ही सिग्नल आ गया था। |
| `05.2` | NICRIS | neutral | 1.5 | `en/05.2.ogg` / `hi/05.2.ogg` | That doesn't make sense. | यह कैसे मुमकिन है? |
| `05.3` | Sol | worried | 5.4 | `en/05.3.ogg` / `hi/05.3.ogg` | Neither does finding this object in the wreckage. It has your world's manufacturer's mark. | यह भी कैसे मुमकिन है कि मलबे में यह चीज़ मिली। इस पर तुम्हारी दुनिया के निर्माता की मुहर है। |
| `05.4` | Rook | neutral | 1.9 | `en/05.4.ogg` / `hi/05.4.ogg` | We need facts, not nightmares. | हमें तथ्य चाहिए, डरावने सपने नहीं। |
| `05.5` | Iris | alert | 2.3 | `en/05.5.ogg` / `hi/05.5.ogg` | Timestamp anomaly retained. No explanation verified. | टाइमस्टैम्प विसंगति दर्ज की गई। कोई स्पष्टीकरण प्रमाणित नहीं। |
| `05.6` | Sol | neutral | 3.1 | `en/05.6.ogg` / `hi/05.6.ogg` | Take the recording. Veyra may have another receiver. | यह रिकॉर्डिंग ले जाओ। वेरा में शायद एक और रिसीवर हो। |
| `05.7` | NICRIS | neutral | 1.2 | `en/05.7.ogg` / `hi/05.7.ogg` | You coming? | तुम साथ चल रहे हो? |
| `05.8` | Sol | quiet | 2.7 | `en/05.8.ogg` / `hi/05.8.ogg` | Someone has to keep the station alive. | किसी न किसी को स्टेशन ज़िंदा रखना होगा। |
| `05.9` | Iris | neutral | 2.3 | `en/05.9.ogg` / `hi/05.9.ogg` | Evidence packet two and three saved. | सबूत पैकेट दो और तीन सुरक्षित किए गए। |
| `06.1` | Sera | warm | 1.9 | `en/06.1.ogg` / `hi/06.1.ogg` | You're late for the festival. | तुम उत्सव के लिए देर से आए हो। |
| `06.2` | NICRIS | neutral | 2.3 | `en/06.2.ogg` / `hi/06.2.ogg` | We're not here for the festival. | हम उत्सव के लिए नहीं आए हैं। |
| `06.3` | Sera | neutral | 3.8 | `en/06.3.ogg` / `hi/06.3.ogg` | That's a shame. Last good day we've had in weeks. | अफ़सोस। हफ़्तों बाद आज का दिन ठीक था। |
| `06.4` | Iris | alert | 1.2 | `en/06.4.ogg` / `hi/06.4.ogg` | Unidentified energy fluctuation. | अज्ञात ऊर्जा उतार-चढ़ाव। |
| `06.5` | Sera | alert | 2.3 | `en/06.5.ogg` / `hi/06.5.ogg` | That isn't one of our ships. | वह हमारे जहाज़ों में से नहीं है। |
| `06.6` | Rook | alert | 2.7 | `en/06.6.ogg` / `hi/06.6.ogg` | All civilians to the transit gate, now! | सभी नागरिक तुरंत ट्रांज़िट गेट की ओर बढ़ो! |
| `06.7` | NICRIS | neutral | 1.9 | `en/06.7.ogg` / `hi/06.7.ogg` | Iris, mark the safe routes. | आइरिस, सुरक्षित रास्ते चिह्नित करो। |
| `06.8` | Iris | neutral | 2.7 | `en/06.8.ogg` / `hi/06.8.ogg` | Route one compromised. Proceed to the station. | मार्ग एक असुरक्षित है। स्टेशन की ओर बढ़ो। |
| `07.1` | Sera | worried | 4.2 | `en/07.1.ogg` / `hi/07.1.ogg` | The north gate is down. Research vault has a backup exit. | उत्तरी गेट ढह गया। रिसर्च वॉल्ट में एक बैकअप रास्ता है। |
| `07.2` | Rook | neutral | 3.8 | `en/07.2.ogg` / `hi/07.2.ogg` | I'll keep the shuttle open. You get the last group. | मैं शटल खुला रखता हूँ। तुम आख़िरी समूह को ले आओ। |
| `07.3` | NICRIS | determined | 2.3 | `en/07.3.ogg` / `hi/07.3.ogg` | Don't wait if the gate collapses. | गेट टूटे तो इंतज़ार मत करना। |
| `07.4` | Rook | neutral | 2.3 | `en/07.4.ogg` / `hi/07.4.ogg` | Don't give me orders like that. | मुझे ऐसे आदेश मत दो। |
| `07.5` | Iris | neutral | 1.2 | `en/07.5.ogg` / `hi/07.5.ogg` | Civilian group located. | नागरिक समूह का स्थान मिल गया। |
| `07.6` | Iris | alert | 1.9 | `en/07.6.ogg` / `hi/07.6.ogg` | Unknown object. No registered origin. | अज्ञात वस्तु। कोई पंजीकृत उत्पत्ति नहीं। |
| `07.7` | NICRIS | neutral | 1.9 | `en/07.7.ogg` / `hi/07.7.ogg` | It's reacting to my hand. | यह मेरे हाथ पर प्रतिक्रिया कर रही है। |
| `07.8` | Rook | alert | 1.9 | `en/07.8.ogg` / `hi/07.8.ogg` | We're running out of road! | हमारे पास रास्ता ख़त्म हो रहा है! |
| `07.9` | NICRIS | determined | 3.5 | `en/07.9.ogg` / `hi/07.9.ogg` | If it gets them out, I'll carry the risk. | अगर इससे ये लोग बाहर निकल सकें, तो जोखिम मैं उठाऊँगा। |
| `07.10` | Iris | alert | 2.3 | `en/07.10.ogg` / `hi/07.10.ogg` | New ability acquired. Visual anomaly detected. | नई क्षमता प्राप्त हुई। दृश्य विसंगति पाई गई। |
| `07.11` | NICRIS | worried | 1.2 | `en/07.11.ogg` / `hi/07.11.ogg` | What was that? | वह क्या था? |
| `07.12` | Iris | neutral | 1.9 | `en/07.12.ogg` / `hi/07.12.ogg` | Insufficient data. Focus on extraction. | अपर्याप्त डेटा। निकासी पर ध्यान केंद्रित करो। |
| `07.13` | Sera | neutral | 1.5 | `en/07.13.ogg` / `hi/07.13.ogg` | Everybody through! Keep moving! | सब लोग अंदर निकलो! चलते रहो! |
| `08.1` | Ivara | alert | 2.3 | `en/08.1.ogg` / `hi/08.1.ogg` | You returned with an unregistered weapon? | तुम एक अपंजीकृत हथियार के साथ लौटे हो? |
| `08.2` | NICRIS | determined | 2.7 | `en/08.2.ogg` / `hi/08.2.ogg` | I returned with people. This saved them. | मैं लोगों के साथ लौटा हूँ। इसने उन्हें बचाया। |
| `08.3` | Ivara | neutral | 1.9 | `en/08.3.ogg` / `hi/08.3.ogg` | Where did you find it? | यह तुम्हें कहाँ मिला? |
| `08.4` | NICRIS | neutral | 1.2 | `en/08.4.ogg` / `hi/08.4.ogg` | Veyra. Research station. | वेरा। रिसर्च स्टेशन में। |
| `08.5` | Ivara | quiet | 1.2 | `en/08.5.ogg` / `hi/08.5.ogg` | That pattern... | वह आकृति... |
| `08.6` | NICRIS | neutral | 1.2 | `en/08.6.ogg` / `hi/08.6.ogg` | You know it? | क्या आप इसे जानती हैं? |
| `08.7` | Ivara | determined | 1.5 | `en/08.7.ogg` / `hi/08.7.ogg` | No. Put it down. | नहीं। इसे नीचे रख दो। |
| `08.8` | Iris | neutral | 2.3 | `en/08.8.ogg` / `hi/08.8.ogg` | Relic energy signature synchronized with envoy. | रेलिक ऊर्जा हस्ताक्षर दूत के साथ सिंक हो चुका है। |
| `08.9` | Ivara | neutral | 2.3 | `en/08.9.ogg` / `hi/08.9.ogg` | A medical check. Then we decide. | पहले मेडिकल जाँच होगी। फिर फ़ैसला। |
| `08.10` | Rook | worried | 3.1 | `en/08.10.ogg` / `hi/08.10.ogg` | You saw his face when you said Veyra. | वेरा का नाम लेते ही तुमने उनका चेहरा देखा था। |
| `08.11` | NICRIS | quiet | 1.2 | `en/08.11.ogg` / `hi/08.11.ogg` | I saw it. | हाँ, मैंने देखा था। |
| `09.1` | Lina | warm | 1.2 | `en/09.1.ogg` / `hi/09.1.ogg` | You made it. | तुम लौट आए। |
| `09.2` | NICRIS | neutral | 1.9 | `en/09.2.ogg` / `hi/09.2.ogg` | I told you I would. | मैंने कहा था न, लौटूँगा। |
| `09.3` | Lina | worried | 1.2 | `en/09.3.ogg` / `hi/09.3.ogg` | You're shaking. | तुम काँप रहे हो। |
| `09.4` | NICRIS | neutral | 1.5 | `en/09.4.ogg` / `hi/09.4.ogg` | Just a long ride. | बस लंबा सफ़र था। |
| `09.5` | Lina | quiet | 1.9 | `en/09.5.ogg` / `hi/09.5.ogg` | The plant hasn't bloomed yet. | पौधा अभी तक खिला नहीं है। |
| `09.6` | Iris | alert | 2.3 | `en/09.6.ogg` / `hi/09.6.ogg` | New emergency report: Aven outer port. | नया आपात संदेश: एवेन बाहरी बंदरगाह। |
| `09.7` | Rook | neutral | 1.9 | `en/09.7.ogg` / `hi/09.7.ogg` | Didn't we just get home? | हम अभी-अभी तो घर पहुँचे हैं? |
| `09.8` | NICRIS | neutral | 1.9 | `en/09.8.ogg` / `hi/09.8.ogg` | People are still out there. | लोग अभी भी बाहर फँसे हैं। |
| `09.9` | Lina | worried | 2.3 | `en/09.9.ogg` / `hi/09.9.ogg` | Then come back. Properly this time. | तो वापस आओ। इस बार ठीक से। |
| `09.10` | NICRIS | determined | 1.2 | `en/09.10.ogg` / `hi/09.10.ogg` | I will. | मैं आऊँगा। |
| `10.1` | Radio | alert | 2.3 | `en/10.1.ogg` / `hi/10.1.ogg` | Evacuation shuttle stalled. Gate integrity falling. | निकासी शटल अटक गया है। गेट की सुरक्षा गिर रही है। |
| `10.2` | NICRIS | neutral | 1.9 | `en/10.2.ogg` / `hi/10.2.ogg` | Keep the civilians behind me. | नागरिकों को मेरे पीछे रखो। |
| `10.3` | Iris | neutral | 1.9 | `en/10.3.ogg` / `hi/10.3.ogg` | Objective: defend three evacuation waves. | लक्ष्य: तीन निकासी लहरों से रक्षा करो। |
| `10.4` | Rook | neutral | 2.3 | `en/10.4.ogg` / `hi/10.4.ogg` | Two more shuttles, then we're gone. | बस दो शटल और, फिर हम निकल जाएँगे। |
| `10.5` | Radio | alert | 1.2 | `en/10.5.ogg` / `hi/10.5.ogg` | Enemy signal approaching! | शत्रु सिग्नल नज़दीक आ रहा है! |
| `10.6` | Iris | neutral | 3.5 | `en/10.6.ogg` / `hi/10.6.ogg` | Relic output available. Early activation may increase rescue probability. | रेलिक ऊर्जा उपलब्ध है। समय से पहले प्रयोग बचाव की संभावना बढ़ा सकता है। |
| `10.7` | NICRIS | determined | 1.9 | `en/10.7.ogg` / `hi/10.7.ogg` | Not unless we have to. | जब तक ज़रूरी न हो, तब तक नहीं। |
| `10.8` | Iris | neutral | 1.5 | `en/10.8.ogg` / `hi/10.8.ogg` | Wave secure. Survivors transported. | लहर सुरक्षित। बचे हुए लोग रवाना हुए। |
| `10.9` | Rook | warm | 2.3 | `en/10.9.ogg` / `hi/10.9.ogg` | One good decision at a time. | एक बार में एक सही फ़ैसला। |
| `11.1` | Sentinel | quiet | 1.9 | `en/11.1.ogg` / `hi/11.1.ogg` | You carry what we lost. | तुम वह लिए घूम रहे हो जो हमने खो दिया। |
| `11.2` | NICRIS | neutral | 1.2 | `en/11.2.ogg` / `hi/11.2.ogg` | Who are you? | तुम कौन हो? |
| `11.3` | Sentinel | determined | 1.2 | `en/11.3.ogg` / `hi/11.3.ogg` | Put it down. | इसे नीचे रख दो। |
| `11.4` | NICRIS | determined | 1.9 | `en/11.4.ogg` / `hi/11.4.ogg` | Not until everyone gets out. | जब तक सब बाहर नहीं निकल जाते, तब तक नहीं। |
| `11.5` | Sentinel | neutral | 1.5 | `en/11.5.ogg` / `hi/11.5.ogg` | Then you have chosen. | तो फिर तुमने अपना रास्ता चुन लिया। |
| `11.6` | Iris | neutral | 3.1 | `en/11.6.ogg` / `hi/11.6.ogg` | Evacuation route obstructed. Defensive objective: defeat the sentinel. | निकासी मार्ग अवरुद्ध। रक्षात्मक लक्ष्य: सेंटिनल को हराओ। |
| `11.7` | Rook | neutral | 1.5 | `en/11.7.ogg` / `hi/11.7.ogg` | The shuttle is ready! | शटल तैयार है! |
| `11.8` | Sentinel | quiet | 2.3 | `en/11.8.ogg` / `hi/11.8.ogg` | You still think this is salvation. | तुम अब भी इसे मुक्ति समझते हो। |
| `11.9` | NICRIS | worried | 2.3 | `en/11.9.ogg` / `hi/11.9.ogg` | I don't know what you mean. | मुझे नहीं पता तुम्हारा क्या मतलब है। |
| `11.10` | Iris | neutral | 1.5 | `en/11.10.ogg` / `hi/11.10.ogg` | Threat repelled. Evacuation complete. | ख़तरा टल गया। निकासी पूर्ण। |
| `12.1` | Sol | quiet | 3.1 | `en/12.1.ogg` / `hi/12.1.ogg` | If the readings disagree, trust the raw signal. | अगर आँकड़े आपस में मेल न खाएँ, तो असली कच्चे सिग्नल पर भरोसा करना। |
| `12.2` | Ivara | neutral | 1.2 | `en/12.2.ogg` / `hi/12.2.ogg` | Pull up Veyra. | वेरा को सामने लाओ। |
| `12.3` | Iris | alert | 1.5 | `en/12.3.ogg` / `hi/12.3.ogg` | No matching planetary entry. | कोई मेल खाती ग्रह प्रविष्टि नहीं मिली। |
| `12.4` | Rook | worried | 1.5 | `en/12.4.ogg` / `hi/12.4.ogg` | We were just there. | हम अभी वहीं से लौटे हैं। |
| `12.5` | NICRIS | neutral | 1.2 | `en/12.5.ogg` / `hi/12.5.ogg` | Try the coordinates. | निर्देशांक डालकर देखो। |
| `12.6` | Iris | alert | 1.5 | `en/12.6.ogg` / `hi/12.6.ogg` | Boundary 01. No record. | सीमा 01। कोई रिकॉर्ड नहीं। |
| `12.7` | Lina | worried | 2.7 | `en/12.7.ogg` / `hi/12.7.ogg` | Why is no one else seeing it? | बाक़ी किसी को यह क्यों नहीं दिख रहा? |
| `12.8` | Ivara | quiet | 1.2 | `en/12.8.ogg` / `hi/12.8.ogg` | Not again. | फिर से नहीं। |
| `12.9` | NICRIS | neutral | 1.9 | `en/12.9.ogg` / `hi/12.9.ogg` | Commander. What do you mean? | कमांडर। आपका क्या मतलब है? |
| `12.10` | Radio | alert | 2.3 | `en/12.10.ogg` / `hi/12.10.ogg` | Distress transmission recovered. Signatory: NICRIS Vale. | डिस्ट्रेस प्रसारण प्राप्त हुआ। हस्ताक्षरकर्ता: निक्रिस वेल। |
| `12.11` | NICRIS | worried | 1.2 | `en/12.11.ogg` / `hi/12.11.ogg` | That's my voice. | यह मेरी आवाज़ है। |
| `12.12` | Iris | alert | 1.9 | `en/12.12.ogg` / `hi/12.12.ogg` | Recorded timestamp predates your birth. | दर्ज टाइमस्टैम्प तुम्हारे जन्म से पहले का है। |
