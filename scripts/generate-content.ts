/**
 * Draft course generator. ALWAYS writes JSON to content/<code>/course.json
 * for human review — it never publishes reviewed content by itself.
 * Provider is pluggable: set TRANSLATE_API_URL to a LibreTranslate-compatible
 * endpoint ({q, source:"en", target}) and it will be used to draft glosses;
 * otherwise the built-in dictionary below is used. All output is
 * reviewStatus:"draft" (Beta) until a native-speaker reviewer approves it
 * (see docs/CONTENT_REVIEW.md). Low-resource languages are error-prone here.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

export const CONCEPTS = ["hello","goodbye","thank you","yes","no","please","water","food","man","woman","boy","girl","friend","mother","father","family","house","book","school","cat","dog","sun","moon","today","tomorrow","love","happy","one","two","three","four","five","morning","night","day","eat","go","name","how","where"] as const;

type LangMeta = { code:string; title:string; nativeName:string; script:string; direction:"ltr"|"rtl"; ttsLocale:string; category:string; rank:number; icon:string; words:string[] };
const L = (code:string,title:string,nativeName:string,script:string,ttsLocale:string,category:string,rank:number,icon:string,words:string[],direction:"ltr"|"rtl"="ltr"):LangMeta=>({code,title,nativeName,script,ttsLocale,category,rank,icon,words,direction});

export const LANGS: LangMeta[] = [
L("es","Spanish","Español","Latin","es-ES","European",1,"/es.svg",["hola","adiós","gracias","sí","no","por favor","agua","comida","hombre","mujer","chico","chica","amigo","madre","padre","familia","casa","libro","escuela","gato","perro","sol","luna","hoy","mañana","amor","feliz","uno","dos","tres","cuatro","cinco","mañana por la mañana","noche","día","comer","ir","nombre","cómo","dónde"]),
L("fr","French","Français","Latin","fr-FR","European",2,"/fr.svg",["bonjour","au revoir","merci","oui","non","s'il vous plaît","eau","nourriture","homme","femme","garçon","fille","ami","mère","père","famille","maison","livre","école","chat","chien","soleil","lune","aujourd'hui","demain","amour","heureux","un","deux","trois","quatre","cinq","matin","nuit","jour","manger","aller","nom","comment","où"]),
L("de","German","Deutsch","Latin","de-DE","European",3,"/de.svg",["Hallo","auf Wiedersehen","danke","ja","nein","bitte","Wasser","Essen","Mann","Frau","Junge","Mädchen","Freund","Mutter","Vater","Familie","Haus","Buch","Schule","Katze","Hund","Sonne","Mond","heute","morgen","Liebe","glücklich","eins","zwei","drei","vier","fünf","Morgen","Nacht","Tag","essen","gehen","Name","wie","wo"]),
L("ja","Japanese","日本語","Japanese","ja-JP","Asian",4,"/jp.svg",["こんにちは","さようなら","ありがとう","はい","いいえ","お願いします","水","食べ物","男の人","女の人","男の子","女の子","友達","母","父","家族","家","本","学校","猫","犬","太陽","月","今日","明日","愛","うれしい","一","二","三","四","五","朝","夜","昼","食べる","行く","名前","どう","どこ"]),
L("ko","Korean","한국어","Hangul","ko-KR","Asian",5,"/mascot.svg",["안녕하세요","안녕히 가세요","감사합니다","네","아니요","주세요","물","음식","남자","여자","소년","소녀","친구","어머니","아버지","가족","집","책","학교","고양이","개","태양","달","오늘","내일","사랑","행복","하나","둘","셋","넷","다섯","아침","밤","낮","먹다","가다","이름","어떻게","어디"]),
L("ru","Russian","Русский","Cyrillic","ru-RU","European",6,"/mascot.svg",["привет","до свидания","спасибо","да","нет","пожалуйста","вода","еда","мужчина","женщина","мальчик","девочка","друг","мать","отец","семья","дом","книга","школа","кошка","собака","солнце","луна","сегодня","завтра","любовь","счастливый","один","два","три","четыре","пять","утро","ночь","день","есть","идти","имя","как","где"]),
L("zh-Hans","Chinese (Simplified)","简体中文","Han","zh-CN","Asian",7,"/mascot.svg",["你好","再见","谢谢","是","不是","请","水","食物","男人","女人","男孩","女孩","朋友","妈妈","爸爸","家庭","房子","书","学校","猫","狗","太阳","月亮","今天","明天","爱","高兴","一","二","三","四","五","早上","夜里","白天","吃","去","名字","怎么","哪里"]),
L("hi","Hindi","हिन्दी","Devanagari","hi-IN","Indian languages",8,"/mascot.svg",["नमस्ते","अलविदा","धन्यवाद","हाँ","नहीं","कृपया","पानी","भोजन","आदमी","औरत","लड़का","लड़की","दोस्त","माँ","पिता","परिवार","घर","किताब","स्कूल","बिल्ली","कुत्ता","सूरज","चाँद","आज","कल","प्यार","खुश","एक","दो","तीन","चार","पाँच","सुबह","रात","दिन","खाना","जाना","नाम","कैसे","कहाँ"]),
L("bn","Bengali","বাংলা","Bengali","bn-IN","Indian languages",9,"/mascot.svg",["নমস্কার","বিদায়","ধন্যবাদ","হ্যাঁ","না","অনুগ্রহ করে","জল","খাবার","পুরুষ","মহিলা","ছেলে","মেয়ে","বন্ধু","মা","বাবা","পরিবার","বাড়ি","বই","স্কুল","বিড়াল","কুকুর","সূর্য","চাঁদ","আজ","আগামীকাল","ভালোবাসা","সুখী","এক","দুই","তিন","চার","পাঁচ","সকাল","রাত","দিন","খাওয়া","যাওয়া","নাম","কীভাবে","কোথায়"]),
L("te","Telugu","తెలుగు","Telugu","te-IN","Indian languages",10,"/mascot.svg",["నమస్కారం","వీడ్కోలు","ధన్యవాదాలు","అవును","కాదు","దయచేసి","నీరు","ఆహారం","మనిషి","స్త్రీ","అబ్బాయి","అమ్మాయి","స్నేహితుడు","అమ్మ","నాన్న","కుటుంబం","ఇల్లు","పుస్తకం","పాఠశాల","పిల్లి","కుక్క","సూర్యుడు","చంద్రుడు","ఈరోజు","రేపు","ప్రేమ","సంతోషం","ఒకటి","రెండు","మూడు","నాలుగు","ఐదు","ఉదయం","రాత్రి","రోజు","తినడం","వెళ్లడం","పేరు","ఎలా","ఎక్కడ"]),
L("mr","Marathi","मराठी","Devanagari","mr-IN","Indian languages",11,"/mascot.svg",["नमस्कार","निरोप","धन्यवाद","होय","नाही","कृपया","पाणी","अन्न","माणूस","स्त्री","मुलगा","मुलगी","मित्र","आई","बाबा","कुटुंब","घर","पुस्तक","शाळा","मांजर","कुत्रा","सूर्य","चंद्र","आज","उद्या","प्रेम","आनंदी","एक","दोन","तीन","चार","पाच","सकाळ","रात्र","दिवस","खाणे","जाणे","नाव","कसे","कुठे"]),
L("ta","Tamil","தமிழ்","Tamil","ta-IN","Indian languages",12,"/mascot.svg",["வணக்கம்","பிரியாவிடை","நன்றி","ஆம்","இல்லை","தயவுசெய்து","தண்ணீர்","உணவு","மனிதன்","பெண்","பையன்","சிறுமி","நண்பன்","அம்மா","அப்பா","குடும்பம்","வீடு","புத்தகம்","பள்ளி","பூனை","நாய்","சூரியன்","நிலா","இன்று","நாளை","காதல்","மகிழ்ச்சி","ஒன்று","இரண்டு","மூன்று","நான்கு","ஐந்து","காலை","இரவு","பகல்","சாப்பிடு","செல்","பெயர்","எப்படி","எங்கே"]),
L("ur","Urdu","اردو","Arabic","ur-PK","Indian languages",13,"/mascot.svg",["سلام","الوداع","شکریہ","ہاں","نہیں","براہ کرم","پانی","غذا","آدمی","عورت","لڑکا","لڑکی","دوست","ماں","باپ","خاندان","گھر","کتاب","اسکول","بلی","کتا","سورج","چاند","آج","کل","محبت","خوش","ایک","دو","تین","چار","پانچ","صبح","رات","دن","کھانا","جانا","نام","کیسے","کہاں"],"rtl"),
L("gu","Gujarati","ગુજરાતી","Gujarati","gu-IN","Indian languages",14,"/mascot.svg",["નમસ્તે","વિદાય","આભાર","હા","ના","કૃપા કરીને","પાણી","ખોરાક","માણસ","સ્ત્રી","છોકરો","છોકરી","મિત્ર","માતા","પિતા","પરિવાર","ઘર","પુસ્તક","શાળા","બિલાડી","કૂતરો","સૂર્ય","ચંદ્ર","આજે","આવતીકાલે","પ્રેમ","ખુશ","એક","બે","ત્રણ","ચાર","પાંચ","સવાર","રાત","દિવસ","ખાવું","જવું","નામ","કેવી રીતે","ક્યાં"]),
L("kn","Kannada","ಕನ್ನಡ","Kannada","kn-IN","Indian languages",15,"/mascot.svg",["ನಮಸ್ಕಾರ","ವಿದಾಯ","ಧನ್ಯವಾದಗಳು","ಹೌದು","ಇಲ್ಲ","ದಯವಿಟ್ಟು","ನೀರು","ಆಹಾರ","ಮನುಷ್ಯ","ಸ್ತ್ರೀ","ಹುಡುಗ","ಹುಡುಗಿ","ಗೆಳೆಯ","ತಾಯಿ","ತಂದೆ","ಕುಟುಂಬ","ಮನೆ","ಪುಸ್ತಕ","ಶಾಲೆ","ಬೆಕ್ಕು","ನಾಯಿ","ಸೂರ್ಯ","ಚಂದ್ರ","ಇಂದು","ನಾಳೆ","ಪ್ರೀತಿ","ಸಂತೋಷ","ಒಂದು","ಎರಡು","ಮೂರು","ನಾಲ್ಕು","ಐದು","ಬೆಳಿಗ್ಗೆ","ರಾತ್ರಿ","ಹಗಲು","ತಿನ್ನುವುದು","ಹೋಗುವುದು","ಹೆಸರು","ಹೇಗೆ","ಎಲ್ಲಿ"]),
L("or","Odia","ଓଡ଼ିଆ","Odia","or-IN","Indian languages",16,"/mascot.svg",["ନମସ୍କାର","ବିଦାୟ","ଧନ୍ୟବାଦ","ହଁ","ନା","ଦୟାକରି","ପାଣି","ଖାଦ୍ୟ","ମଣିଷ","ମହିଳା","ପୁଅ","ଝିଅ","ବନ୍ଧୁ","ମା","ବାପା","ପରିବାର","ଘର","ପୁସ୍ତକ","ବିଦ୍ୟାଳୟ","ବିଲେଇ","କୁକୁର","ସୂର୍ଯ୍ୟ","ଚନ୍ଦ୍ର","ଆଜି","କାଲି","ପ୍ରେମ","ଖୁସି","ଏକ","ଦୁଇ","ତିନି","ଚାରି","ପାଞ୍ଚ","ସକାଳ","ରାତି","ଦିନ","ଖାଇବା","ଯିବା","ନାମ","କିପରି","କେଉଁଠି"]),
L("ml","Malayalam","മലയാളം","Malayalam","ml-IN","Indian languages",17,"/mascot.svg",["നമസ്കാരം","വിട","നന്ദി","അതെ","ഇല്ല","ദയവായി","വെള്ളം","ഭക്ഷണം","മനുഷ്യൻ","സ്ത്രീ","ആൺകുട്ടി","പെൺകുട്ടി","സുഹൃത്ത്","അമ്മ","അച്ഛൻ","കുടുംബം","വീട്","പുസ്തകം","സ്കൂൾ","പൂച്ച","നായ","സൂര്യൻ","ചന്ദ്രൻ","ഇന്ന്","നാളെ","സ്നേഹം","സന്തോഷം","ഒന്ന്","രണ്ട്","മൂന്ന്","നാല്","അഞ്ച്","രാവിലെ","രാത്രി","പകൽ","കഴിക്കുക","പോകുക","പേര്","എങ്ങനെ","എവിടെ"]),
L("pa","Punjabi","ਪੰਜਾਬੀ","Gurmukhi","pa-IN","Indian languages",18,"/mascot.svg",["ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ","ਅਲਵਿਦਾ","ਧੰਨਵਾਦ","ਹਾਂ","ਨਹੀਂ","ਕਿਰਪਾ ਕਰਕੇ","ਪਾਣੀ","ਭੋਜਨ","ਆਦਮੀ","ਔਰਤ","ਮੁੰਡਾ","ਕੁੜੀ","ਦੋਸਤ","ਮਾਂ","ਪਿਤਾ","ਪਰਿਵਾਰ","ਘਰ","ਕਿਤਾਬ","ਸਕੂਲ","ਬਿੱਲੀ","ਕੁੱਤਾ","ਸੂਰਜ","ਚੰਦ","ਅੱਜ","ਕੱਲ੍ਹ","ਪਿਆਰ","ਖੁਸ਼","ਇੱਕ","ਦੋ","ਤਿੰਨ","ਚਾਰ","ਪੰਜ","ਸਵੇਰ","ਰਾਤ","ਦਿਨ","ਖਾਣਾ","ਜਾਣਾ","ਨਾਮ","ਕਿਵੇਂ","ਕਿੱਥੇ"]),
L("as","Assamese","অসমীয়া","Bengali","as-IN","Indian languages",19,"/mascot.svg",["নমস্কাৰ","বিদায়","ধন্যবাদ","হয়","নহয়","অনুগ্ৰহ কৰি","পানী","খাদ্য","মানুহ","মহিলা","ল'ৰা","ছোৱালী","বন্ধু","মা","দেউতা","পৰিয়াল","ঘৰ","কিতাপ","বিদ্যালয়","মেকুৰী","কুকুৰ","সূৰ্য","চন্দ্ৰ","আজি","কাইলৈ","প্ৰেম","সুখী","এটা","দুটা","তিনিটা","চাৰিটা","পাঁচটা","পুৱা","ৰাতি","দিন","খোৱা","যোৱা","নাম","কেনেকৈ","ক'ত"]),
L("mai","Maithili","मैथिली","Devanagari","mai-IN","Indian languages",20,"/mascot.svg",["नमस्ते","विदा","धन्यवाद","हँ","नहि","कृपया","पानि","खाना","आदमी","औरत","लड़का","लड़की","दोस्त","माय","बाबू","परिवार","घर","किताब","स्कूल","बिलाय","कुक्कुर","सूरज","चान","आइ","काल्हि","प्रेम","खुश","एक","दू","तीन","चाइर","पाँच","भोर","राति","दिन","खाइ","जाइ","नाम","कोना","कहाँ"]),
L("sa","Sanskrit","संस्कृतम्","Devanagari","sa-IN","Indian languages",21,"/mascot.svg",["नमः","विदा","धन्यवादः","आम्","न","कृपया","जलम्","भोजनम्","पुरुषः","स्त्री","बालकः","बालिका","मित्रम्","माता","पिता","कुटुम्बम्","गृहम्","पुस्तकम्","विद्यालयः","मार्जारः","श्वा","सूर्यः","चन्द्रः","अद्य","श्वः","प्रेम","प्रसन्नः","एकः","द्वौ","त्रयः","चत्वारः","पञ्च","प्रातः","रात्रिः","दिवसः","खादनम्","गमनम्","नाम","कथम्","कुत्र"]),
L("ne","Nepali","नेपाली","Devanagari","ne-NP","Indian languages",22,"/mascot.svg",["नमस्ते","बिदा","धन्यवाद","हो","होइन","कृपया","पानी","खाना","मान्छे","महिला","केटा","केटी","साथी","आमा","बुबा","परिवार","घर","किताब","विद्यालय","बिरालो","कुकुर","सूर्य","चन्द्रमा","आज","भोलि","माया","खुसी","एक","दुई","तीन","चार","पाँच","बिहान","रात","दिन","खानु","जानु","नाम","कसरी","कहाँ"]),
L("kok","Konkani","कोंकणी","Devanagari","kok-IN","Indian languages",23,"/mascot.svg",["नमस्कार","निरोप","देव बरे करू","होय","ना","कृपा करून","उदक","जेवण","मनिस","बायल","भुरगो","भुरगी","इश्ट","आवय","बाबुय","कुटुंब","घर","पुस्तक","शाळा","माजर","कुल्लो","सूर्य","चंद्र","आयज","फाल्या","मोग","खुशाल","एक","दोन","तीन","चार","पाच","सकाळ","रात्र","दिस","जेवप","वचप","नाव","कशें","खंय"]),
L("sd","Sindhi","سنڌي","Arabic","sd-PK","Indian languages",24,"/mascot.svg",["سلام","الوداع","مہرباني","ہا","نہ","مہرباني ڪري","پاڻي","کاڌو","ماڻهو","عورت","ڇوڪرو","ڇوڪري","دوست","ماءُ","پيءُ","خاندان","گھر","ڪتاب","اسڪول","ٻلي","ڪتو","سج","چنڊ","اڄ","سڀاڻي","محبت","خوش","هڪ","ٻه","ٽي","چار","پنج","صبح","رات","ڏينهن","کائڻ","وڃڻ","نالو","ڪيئن","ڪٿي"],"rtl"),
L("brx","Bodo","बड़ो","Devanagari","brx-IN","Indian languages",25,"/mascot.svg",["नमस्कार","बिदाय","धन्यवाद","होय","नङाय","अननान ला","दै","जादुवा","मानसि","आइजो","फिसा","फिसाजो","लोगो","मा","बिफा","नखर","न","बिजाब","फरायसालि","बिलाइ","सै","सुं","आफा","दिनै","फुबा","आन्दु","खुसि","से","नै","थाम","बा","बा","फुं","राति","दिन","जायो","थाङ","मुं","माबोरै","बेथाय"]),
L("sat","Santali","ᱥᱟᱱᱛᱟᱲᱤ","Ol Chiki","sat-IN","Indian languages",26,"/mascot.svg",["ᱡᱚᱦᱟᱨ","ᱵᱤᱫᱟᱹᱭ","ᱥᱟᱨᱟᱣ","ᱦᱚᱠᱟᱱ","ᱵᱟᱝ","ᱫᱟᱭᱟ ᱠᱟᱛᱮ","ᱫᱟᱜ","ᱡᱚᱢᱟᱜ","ᱦᱚᱲ","ᱠᱩᱲᱤ","ᱦᱚᱯᱚᱱ","ᱦᱚᱯᱚᱱᱟᱜ","ᱜᱟᱛᱮ","ᱟᱭᱟ","ᱵᱟᱵᱟ","ᱜᱷᱟᱨᱚᱸᱡ","ᱚᱲᱟᱜ","ᱯᱩᱛᱷᱤ","ᱤᱥᱠᱩᱞ","ᱯᱤᱞᱤ","ᱥᱮᱛᱟ","ᱥᱤᱧ","ᱪᱟᱸᱫᱚ","ᱛᱮᱦᱮᱧ","ᱦᱤᱞᱟᱹᱜ","ᱫᱩᱞᱟᱹᱲ","ᱨᱟᱹᱥᱠᱟᱹ","ᱢᱤᱫ","ᱵᱟᱨ","ᱯᱮ","ᱯᱩᱱ","ᱢᱚᱬᱮ","ᱥᱮᱛᱟᱜ","ᱧᱤᱫᱟᱹ","ᱢᱟᱦᱟᱸ","ᱡᱚᱢ","ᱥᱮᱱ","ᱧᱩᱛᱩᱢ","ᱪᱮᱫᱟᱜ","ᱚᱠᱟᱨᱮ"]),
L("mni","Manipuri (Meitei)","ꯃꯅꯤꯄꯨꯔꯤ","Meitei Mayek","mni-IN","Indian languages",27,"/mascot.svg",["ꯅꯃꯁꯀꯥꯔ","ꯕꯤꯗꯥꯌ","ꯊꯥꯒꯠꯆꯔꯤ","ꯍꯣꯢ","ꯅꯠꯇꯦ","ꯆꯥꯅꯕꯤꯗꯨꯅ","ꯏꯁꯤꯡ","ꯆꯥꯅꯕ","ꯃꯤ","ꯅꯨꯄꯤ","ꯃꯆꯥꯅꯨꯄꯥ","ꯃꯆꯥꯅꯨꯄꯤ","ꯃꯔꯨꯞ","ꯃꯃꯥ","ꯄꯥꯄꯥ","ꯏꯃꯨꯡ","ꯌꯨꯝ","ꯂꯥꯢꯔꯤꯛ","ꯁꯨꯜ","ꯍꯨꯢ","ꯍꯨꯢꯗꯣꯡ","ꯅꯣꯡꯗꯥꯟ","ꯊꯥ","ꯍꯧꯖꯤꯛ","ꯍꯥꯟꯅ","ꯅꯨꯡꯁꯤ","ꯅꯨꯡꯉꯥꯢꯕ","ꯑꯃꯥ","ꯅꯤꯃꯥ","ꯑꯍꯨꯝ","ꯃꯔꯤ","ꯃꯉꯥ","ꯑꯌꯨꯛ","ꯅꯨꯡꯁꯤꯕ","ꯅꯨꯡꯊꯤꯜ","ꯆꯥꯕ","ꯆꯠꯄ","ꯃꯃꯤꯡ","ꯀꯔꯝꯅ","ꯀꯗꯥꯢ"]),
];

const UNIT_THEMES = ["Basics and Greetings","Numbers","Family","Food","Travel","Daily Routine","Shopping","Questions & Small Talk","Introductions & Extended Small Talk","Home, City & Directions","Past Experiences & Storytelling","Future Plans & Intentions","Work, School & Money","Health & Emergencies","Technology & Media","Opinions, Feelings & Agreements","Stories & Lived Experiences","Hypotheticals & Conditional Speaking","Formal & Polite Register","Fluency: Debate, Idioms & Proverbs"] as const;
const UNIT_LEVELS = ["foundation","foundation","foundation","foundation","elementary","elementary","elementary","elementary","elementary","elementary","intermediate","intermediate","intermediate","intermediate","intermediate","advanced","advanced","advanced","fluency","fluency"] as const;
const TYPES = ["SELECT","ASSIST","LISTEN","TRANSLATE","MATCH_PAIRS","SPEAK","TYPE","SELECT"] as const;
const IMAGE_BY_CONCEPT: Record<string,string> = { man:"/man.svg", woman:"/woman.svg", boy:"/man.svg", girl:"/woman.svg", cat:"/mascot.svg", dog:"/mascot.svg", sun:"/mascot.svg", moon:"/mascot.svg", house:"/mascot.svg", book:"/mascot.svg" };

function buildCourse(lang: LangMeta) {
  if (lang.words.length !== CONCEPTS.length) throw new Error(`${lang.code}: expected ${CONCEPTS.length} words, got ${lang.words.length}`);
  const units = UNIT_THEMES.map((theme, ui) => ({
    title: `Unit ${ui+1}: ${theme}`, description: theme, order: ui+1, level: UNIT_LEVELS[ui],
    lessons: Array.from({length:5}, (_, li) => {
      const lessonGlobal = ui*5+li;
      const poolIdx = Array.from({length:8},(_,k)=>(lessonGlobal*3+k)%CONCEPTS.length);
      const challenges = Array.from({length:8},(_,ci)=>{
        const conceptIdx = poolIdx[ci % poolIdx.length];
        const en = CONCEPTS[conceptIdx]; const word = lang.words[conceptIdx];
        const distractors = [lang.words[(conceptIdx+7)%CONCEPTS.length], lang.words[(conceptIdx+13)%CONCEPTS.length]];
        const isAdvanced = ui >= 8;
        const phraseWord = lang.words[(conceptIdx+5)%CONCEPTS.length];
        const phraseEn = CONCEPTS[(conceptIdx+5)%CONCEPTS.length];
        const asPhrase = (w:string, w2:string) => `${w} ${w2}`;
        const optsRaw = isAdvanced
          ? [{text:asPhrase(word,phraseWord),correct:true},{text:asPhrase(distractors[0],phraseWord),correct:false},{text:asPhrase(word,distractors[1]),correct:false}]
          : [{text:word,correct:true},{text:distractors[0],correct:false},{text:distractors[1],correct:false}];
        const shift = (lessonGlobal+ci)%3;
        const options = [...optsRaw.slice(shift), ...optsRaw.slice(0,shift)].map(o=>({ ...o, imageSrc: o.correct ? (IMAGE_BY_CONCEPT[en] ?? null) : null, audioSrc: `/tts/${lang.code}/${en.replace(/[^a-z0-9]+/gi,"-").toLowerCase()}.mp3`, romanization: null as string|null }));
        const type = TYPES[ci % TYPES.length];
        const question = ui >= 8
          ? (type==="SPEAK" ? `Say it fluently: “${en} ${phraseEn}”` : type==="LISTEN" ? `Listen and pick the phrase for “${en} ${phraseEn}”` : type==="TYPE" ? `Type the phrase meaning “${en} ${phraseEn}”` : `In conversation (“${theme}”), which phrase means “${en} ${phraseEn}”?`)
          : (type==="ASSIST" ? `"${en}"` : type==="LISTEN" ? "Listen and pick the word you hear" : type==="SPEAK" ? `Say: ${word}` : type==="TYPE" ? `Type “${en}” in ${lang.title}` : `Which one of these is “${en}”?`);
        return { type, question, order: ci+1, explanation: ui >= 8 ? `Fluent phrase: “${en} ${phraseEn}” = “${asPhrase(word,phraseWord)}” in ${lang.title} (${UNIT_LEVELS[ui]} level, ${theme}).` : `“${en}” means “${word}” in ${lang.title}.`, tag: `${UNIT_LEVELS[ui]}-${theme.toLowerCase().replace(/[^a-z0-9]+/g,"-")}`, romanization: null as string|null, audioSrc: `/tts/${lang.code}/${en.replace(/[^a-z0-9]+/gi,"-").toLowerCase()}.mp3`, options };
      });
      return { title: li===0 && ui===0 ? `Writing & greetings (${lang.script})` : `${theme} ${li+1}`, order: li+1, challenges };
    }),
  }));
  return { course: { code: lang.code, title: lang.title, nativeName: lang.nativeName, imageSrc: lang.icon, icon: lang.icon, script: lang.script, direction: lang.direction, ttsLocale: lang.ttsLocale, difficulty: "beginner", sourceLanguage: "en", category: lang.category, popularityRank: lang.rank, reviewStatus: "draft", isPublished: false }, units };
}

async function draftWordsViaProvider(lang: LangMeta): Promise<string[]> {
  const url = process.env.TRANSLATE_API_URL;
  if (!url) return lang.words;
  const out: string[] = [];
  for (const en of CONCEPTS) {
    const res = await fetch(url, { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ q: en, source:"en", target: lang.ttsLocale.split("-")[0] }) });
    const data = (await res.json()) as { translatedText?: string };
    out.push(data.translatedText && data.translatedText.trim() ? data.translatedText.trim() : lang.words[CONCEPTS.indexOf(en as typeof CONCEPTS[number])]);
  }
  return out;
}

async function main() {
  const only = process.argv.find(a=>a.startsWith("--lang="))?.split("=")[1];
  for (const lang of LANGS) {
    if (only && lang.code !== only) continue;
    const words = await draftWordsViaProvider(lang);
    const course = buildCourse({ ...lang, words });
    const dir = path.join("content", lang.code); mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, "course.json"), JSON.stringify(course)+"\n");
    console.log("wrote", path.join(dir,"course.json"), "(draft/Beta until native-speaker review)");
  }
}
main().catch(e=>{ console.error(e); process.exit(1); });
