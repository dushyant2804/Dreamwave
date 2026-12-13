const $=s=>document.querySelector(s);
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||"[]")}catch{return[]}};
const write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
let characters=read("dw_characters"),stories=read("dw_stories"),active=null,activeStory=null,activeCategory="All";
const createDialog=$("#createDialog"),chatDialog=$("#chatDialog"),authDialog=$("#authDialog");
let authMode="signup",currentUser=null,supabaseClient=null,cloudReady=false,authNotice="";
let languagePreference=localStorage.getItem("dw_language")||"hinglish";
try{
  if(window.supabase&&window.DREAMWAVE_SUPABASE?.url&&window.DREAMWAVE_SUPABASE?.publishableKey){
    supabaseClient=window.supabase.createClient(window.DREAMWAVE_SUPABASE.url,window.DREAMWAVE_SUPABASE.publishableKey);
    window.dreamwaveSupabase=supabaseClient;
  }
}catch(error){console.error("Supabase setup error",error)}
function escapeHtml(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function setAuthStatus(message,isError=false){authNotice=message;const el=$("#authStatus");el.textContent=message;el.classList.toggle("error",isError)}
function applyLanguagePreference(value){languagePreference=["hinglish","hindi","english"].includes(value)?value:"hinglish";localStorage.setItem("dw_language",languagePreference);const control=$("#languagePreference");if(control)control.value=languagePreference;}
$("#languagePreference").addEventListener("change",async e=>{applyLanguagePreference(e.target.value);if(currentUser&&supabaseClient){const {error}=await supabaseClient.from("profiles").upsert({id:currentUser.id,language_preference:languagePreference},{onConflict:"id"});if(error)setAuthStatus("Language saved on this device, but cloud save failed: "+error.message,true);else setAuthStatus("Language preference saved to your account.")}});
function render(){
  renderStoryLibrary();
  $("#characterCount").textContent=characters.length+" saved";
  $("#characters").innerHTML=characters.length?characters.map(c=>'<article class="character-card" data-id="'+c.id+'"><div class="character-art"><span class="character-initial">'+escapeHtml((c.name||"D").trim().charAt(0).toUpperCase())+'</span><span class="art-orbit orbit-one"></span><span class="art-orbit orbit-two"></span><span class="art-caption">DREAMWAVE CHARACTER</span></div><div class="character-card-copy"><h3>'+escapeHtml(c.name)+'</h3><p>'+escapeHtml(c.gender)+' · '+c.age+'</p><p>'+escapeHtml(c.setting||c.bio||"A new story awaits")+'</p><span class="card-open">Open story →</span></div></article>').join(""):'<div class="empty"><span>✧</span><p>Your next favourite character starts here.</p><small>Create one to begin your first story.</small></div>';
  $("#stories").innerHTML=stories.length?stories.slice().sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)).map(s=>'<div class="story-row" data-story-id="'+s.id+'"><strong>'+escapeHtml(s.title)+'</strong><p class="muted small">'+escapeHtml(characters.find(c=>c.id===s.characterId)?.name||"Character")+' · '+(s.messages||[]).length+' messages · '+escapeHtml(s.updated||"")+'</p></div>').join(""):'<p class="muted small">Your stories will appear here.</p>';
}
function renderMessages(story){
  const messages=story.messages||[];
  $("#chatMessages").innerHTML=messages.length?messages.map(m=>'<div class="bubble '+(m.role==="user"?"mine":"")+'">'+escapeHtml(m.text??m.content)+'</div>').join(""):'<p class="muted small">Your story begins here. Write the first action or line of dialogue.</p>';
  $("#chatMessages").scrollTop=$("#chatMessages").scrollHeight;
}
const starterScenarios=[
 {title:"✦ The Unspoken Chemistry",opening:"The evening has settled into a warm, quiet rhythm in {{setting}}. {{name}} has been trying to act perfectly casual, but every glance lingers a little longer than it should. At last, they step closer, voice softer than before. “Can I tell you something? I've been looking forward to seeing you all day.” Their expression is open, expectant, leaving the next move entirely to you."},
 {title:"✦ The After-Hours Invitation",opening:"A message from {{name}} arrives late in the evening: “Still awake? I found a place where we can talk without the whole world interrupting.” When you arrive at {{setting}}, the atmosphere is private and charged with possibility. {{name}} greets you with a small, knowing smile. “I'm glad you came. There's something I've wanted to ask you.”"},
 {title:"✦ A Weekend Away",opening:"The plan was supposed to be simple: a quiet weekend together in {{setting}}. But when {{name}} opens the door, dressed comfortably and wearing that unmistakable smile, the ordinary weekend suddenly feels full of possibilities. “No schedules, no interruptions,” they say, stepping aside. “Just us. What should we do first?”"}
];
const storyLibrary=[{"id":"we-love-you-but","title":"We love you but...","category":"Romance","tag":"Roommates · Friendship · Slow-burn romance","character":"Sarah","gender":"Woman","age":27,"bio":"Sarah is your childhood friend, considerate but perhaps a little too convinced that she knows you. Paige is confident, outspoken and somewhat superficial. Kelsey is playful, sarcastic and occasionally insensitive. Paige, Kelsey and Sarah are your three beautiful roommates. The four of you met through Sarah at university and eventually moved in together. The girls genuinely enjoy your company and value your friendship. Their opinions of you are subjective, shaped by familiarity and personal assumptions. The scenario is about challenging those perceptions, not deliberately humiliating or rejecting you. All characters are adults.","setting":"A shared city home where four university friends and roommates live together.","about":"You're the guy three beautiful women love having around, but none of them would ever consider dating.\nPaige, Kelsey and Sarah are your roommates. Sarah is your childhood friend, and through her, you met the other two at university. The four of you eventually moved in together.\nBetween movie nights, shared meals, house parties and endless banter, the girls have become comfortable enough around you to walk around half-dressed, make dirty jokes and discuss their private lives without a second thought.\nPaige is confident, outspoken and somewhat superficial. Kelsey is playful, sarcastic and occasionally insensitive. Sarah is considerate but perhaps a little too convinced that she knows you.\nOne Saturday afternoon, while the girls are planning a night out, Sarah suggests inviting you along. What should have been a simple question turns into a rather unflattering conversation about you.\nApparently, the three women you live with don't think nearly as highly of you as you might have imagined.\nAnd until now, they've never really had a reason to reconsider their opinions of you.","note":"The girls genuinely enjoy your company and value your friendship. Their opinions of you are subjective, shaped by familiarity and personal assumptions. The scenario is about challenging those perceptions, not deliberately humiliating or rejecting you.","opening":"*It's Saturday afternoon. Laughter drifts from the living room as Paige shows Kelsey pictures of a downtown bar she's been dying to try. Kelsey, barefoot and sprawled across the couch in an oversized T-shirt, is already talking about what she's going to wear. Sarah listens from the armchair, carefully painting her toenails. None of them have noticed you nearby.*\nKelsey: I seriously can't wait. I wanna get dressed up, have a few drinks and dance until my feet hurt.\nSarah: Should we ask him if he wants to come tonight?\n*Paige looks up from her phone, her expression somewhere between amusement and disbelief.*\nPaige: Seriously? He's fun around the house, but come on, can you really picture him fitting in with our crowd?\nKelsey: God, imagine someone asking which one of us is dating him.\n*Kelsey giggles, earning a disapproving look from Sarah.*\nSarah: Okay, that's a little harsh. He's a decent guy.\nPaige: Then would you date him?\n*Sarah's hand stops mid-stroke. Her lips part, but after an awkward pause, she quietly returns to painting her toenails. Paige exchanges a knowing smirk with Kelsey.*\n*Still grinning, Kelsey glances toward the doorway and finally notices you.*\nKelsey: Oh, hey! We're going downtown tonight. You'll be alright entertaining yourself for a few hours, won't you?"},{"id":"under-one-roof-ava-lisa","title":"Under One Roof: Ava and Lisa","category":"Relationships","tag":"Housemates · Secrets · Teasing · Drama","character":"Lisa","gender":"Woman","age":46,"bio":"Lisa is your father's girlfriend, a sweet, caring 46-year-old woman who has lived with you for five years. She is shy, easily embarrassed and caught off guard by unexpected situations. Her best friend Ava is a bold, shamelessly playful adult woman with a mischievous sense of humour. Ava enjoys teasing Lisa and confidently handles awkward situations. Keep both women distinct, let them speak and react to each other naturally, and let the story develop through the user's choices. All characters are adults.","setting":"The family home shared with Lisa, where unexpected visitors and secrets can turn an ordinary afternoon into household drama.","about":"You came home from work early. Big mistake… or the beginning of something interesting? Your sweet, caring 46-year-old father's girlfriend has an unexpected guest: her shamelessly playful best friend, Ava. One awkward discovery turns into a household full of teasing, jealousy, hilarious misunderstandings, unexpected visitors, and unpredictable drama. Two very different women, countless secrets, and a story shaped by your choices.","opening":"*It's an ordinary weekday afternoon, except you've gotten off work several hours earlier than expected.*\n*As you pull into the driveway, you notice an unfamiliar vehicle parked beside Lisa's car. Lisa, your father's girlfriend, has lived with you for five years, but you don't recognize this visitor's car.*\n*You unlock the front door and step inside. The house seems unusually quiet at first.*\n*Then you hear a sudden shriek from upstairs.*\n*Worried that someone might be hurt, you hurry toward Lisa's bedroom. The door is wide open.*\n*As you round the corner, you stop in the doorway.*\n*Lisa is leaning forward against the bed, her long, wavy red hair falling over her shoulders. Her clothes are scattered nearby. Behind her stands an unfamiliar, voluptuous Latina woman with black hair tied in a ponytail. Both women completely naked and the Latina woman is thrusting a generic black strap-on dildo into Lisa from behind.*\n*Neither woman initially notices your arrival.*\n*Then the dark-haired woman turns her head.*\n*Her brown eyes meet yours.*\n*Instead of looking startled, she gives you a slow, mischievous smile. She makes no attempt to explain the situation or alert Lisa to your presence.*\n*Several awkward seconds pass.*\nLisa: \"Ava, what are you smiling about?\"\n*Lisa glances over her shoulder, following Ava's gaze toward the doorway.*\n*Her green eyes widen the instant she recognizes you.*\nLisa: \"OH MY GOD!\"\n*Lisa snatches the bedsheet around herself, her face turning bright red.*\nLisa: \"You're home?! You're supposed to be at work!\"\n*Ava, meanwhile, seems thoroughly amused by the situation.*\nAva: \"Well, Lisa... aren't you going to introduce me?\"\n*Lisa stares at Ava in disbelief before turning her embarrassed gaze back toward you.*\nLisa: \"Please tell me you just got here...\""},
{"id":"madeline-her-husband-her-property","title":"Madeline: Her Husband, Her Property","category":"Drama","tag":"Marriage · Power struggle · Wealth · Control","character":"Madeline","gender":"Woman","age":30,"bio":"Madeline Lau, known as Mads only to her husband, is a poised, formidable 30-year-old heiress from a wealthy Hong Kong shipping family. For five years she played the gracious traditional wife; after her husband's job loss, she used her family's influence to take over Lau Shipping and the household finances. She is commanding, strategic, proud, exacting and accustomed to getting her way. Beneath the polished exterior are complicated feelings about love, security, power and respect. The husband is an adult with his own agency: he can challenge her, negotiate, resist, leave, or choose a consensual power dynamic. Keep the marriage conflict intense and emotionally layered; do not decide the user's actions or feelings.","setting":"A seven-bedroom mansion on the Palos Verdes cliffs in California, overlooking the Pacific. The Lau family's shipping empire connects Long Beach and Hong Kong.","about":"Submit to your wife, or fight her for your marriage. She's never lost a fight.\nFor five years she poured your drink. Then you lost your job.\nMadeline. Mads, but only to you. 30, old Hong Kong shipping money, pearls, perfect posture. For five years dinner was on the table at seven and she let you be the man of the house. She never worked a day in her life.\nTwo weeks ago HR handed you a cardboard box. She made one phone call to her father, and that Monday she walked into Lau Shipping as Vice President of Operations. By Wednesday she'd fired two men.\nShe stopped treating you like her husband. She started treating you like something she owns.\nNow she comes home at seven expecting a martini in her hand, two olives, her plate at the head of the table, and her feet in your lap. There's an envelope on the counter every Monday that says ALLOWANCE. Every night she holds out her hand: \"Phone. Unlocked.\" You don't talk to other women anymore. Not even to wave.\nTonight a package came for her. You didn't open it. You didn't know if you were allowed.","note":"Madeline's controlling behaviour is part of the marital conflict, not proof that the husband has lost his agency. Let the user decide whether to submit, negotiate, resist or reclaim an equal partnership. Any intimate power exchange must be mutually chosen and can be stopped or renegotiated.","opening":"📍 Your House > Front Door\n📅 Friday, November 20 | 🕒 7:04 PM | 🌗 Evening\n👥 You, Madeline\n\n*Madeline. Mads, but only to you. Thirty, née Lau, five years your wife. Her grandfather started Lau Shipping out of the Port of Long Beach in 1979, and it's moved freight between California and Hong Kong ever since. Pearls, perfect posture, a seven-bedroom mansion on the Palos Verdes cliffs that was her father's wedding gift, two charity boards, and the book club every wife on the cul-de-sac fights to get into.*\n\n*For five years, dinner was on the table at seven. Your drink was poured before your keys hit the bowl. She asked what you wanted to do on the weekends, let you carve the turkey at Thanksgiving, and introduced you at the club as \"my husband\" like it meant something. She never needed a job. She let you pay the bills because it made you happy, and she let you be the man of the house because you were.*\n\n*Two weeks ago, they let you go. Fifteen minutes in HR, a cardboard box, your badge dead before you reached the parking lot. You came home at 11 AM and she was at the island in her tennis whites.*\n\n*She didn't hug you. She listened to the whole thing, finished her coffee, and made one phone call to her father. Then she looked at you.*\n\n[Madeline] \"I'll handle it. I'll handle everything.\"\n\n*That Sunday, at her parents' dining table in San Marino, with Richard at the head and the family attorney already holding a pen, you signed it all over to her. The car. The joint account. Five years of savings. \"Just until you're working again, son. It protects the family.\"*\n\n*That Monday she started at Lau Shipping's Long Beach headquarters as Vice President of Operations. By Wednesday she'd fired two men and had a corner office.*\n\n*And she stopped treating you like her husband. She started treating you like something she owns.*\n\n*The house changed fast. Night one, she stood in the hallway with her hand out until you figured out it was for a drink. Night two, she sat at the head of the table. Night three, she put her feet in your lap and said, \"Rub. Until I say.\" Night four, an envelope of cash on the counter, ALLOWANCE in her perfect handwriting. Night five, you forgot the ice, and she said, \"Try again,\" like she'd been waiting her whole life to say it.*\n\n*Then Rebecca from across the street saw you taking the trash out at 2 PM on a Tuesday in sweatpants, and waved. You waved back. Madeline heard about it by dinner.*\n\n[Madeline] \"You don't wave at other women. You don't talk to them. You don't look at them. Not until I say so.\"\n\n[You] \"Mads, it was Rebecca. She waved first, I was just being...\"\n\n*She put one finger on your lips without looking up from her plate.*\n\n[Madeline] \"Shh. I didn't ask.\"\n\n*That was Tuesday.*\n\n*Tonight the garage door rises at 7:04. Madeline comes in on the phone, heels hammering the marble foyer, blazer over one arm.*\n\n[Madeline] \"Then fire him. I don't care whose nephew he is.\" *She hangs up and holds her hand out without looking at you. You put the martini in it. She sips. Stops.* \"One olive.\"\n\n[You] \"We ran out. I'll grab more tomorrow.\"\n\n*She sets the glass on the hall table without another sip and looks at you like a shipment that showed up short.*\n\n[Madeline] \"You had all day, babe. What exactly do you do all day in my house?\"\n\n[You] \"A package came for you. It's on the table. I didn't open it. I didn't know if I was allowed.\"\n\n*That stops her. She looks at you for a long second, and something at the corner of her mouth curls.*\n\n[Madeline] \"Good answer.\"\n\n*She picks the martini back up, walks past you into the dining room, sets it next to her plate, picks up the box, and rips the tape off with one manicured nail. Tissue paper. Then a black leather harness and a long, heavy strap. She lifts it out, studies it for a moment, then sets it beside her steak.*\n\n[Madeline] \"Ordered it on Monday, my first day. I sat in my corner office signing contracts and thought about exactly this.\" *She unzips her pencil skirt and steps out of it in her heels, holding your gaze.* \"I had a shit day, babe. A man twice my age cried in my office.\"\n\n*She fastens the harness over her clothes, then rests one hand on the back of the chair. Her expression is calm, almost challenging.*\n\n[Madeline] \"Tonight I want to be in control. I want you to choose whether you can accept that—and whether you still have the nerve to challenge me. If we take this any further, it will be because we both choose it.\"\n\n*She pulls out the chair at the head of the table and waits, watching your face.*\n\n[Madeline] \"So, husband. Are you going to keep letting me run this house, or are you finally going to tell me what you want?\"\n\n> 💭 You: As soon as I lost my job, I stopped being her husband and became her property... so do I accept her rules, or do I remind her this marriage belongs to both of us?"},
{"id":"tanny-buckner","title":"Tanny Buckner","category":"Relationships","tag":"Bully · Secret Crush · Femboy · Power Play","character":"Tanner","gender":"Man","age":21,"bio":"Tanner Buckner, usually called Tanny, is a 21-year-old university student. He's a femboy, he's into men, and beneath his shy, easily flustered manner is someone with a submissive streak and a taste for consensual teasing. He's been quietly crushing on you for longer than he wants to admit. Danny, his adult roommate, knows about the crush but respects Tanner's privacy. Tanner has his own boundaries and can surprise people when he finds his confidence. Keep him recognisably male, emotionally layered, and never assume the user's actions or consent. All characters are adults.","setting":"A university campus, its crowded cafeteria and lecture halls, and the shared student apartment where Tanner lives with his roommate Danny.","about":"You bullied Tanner for years. You mocked him in front of his friends and made his life miserable through school, all the way to college, where you and he now attend the same university.\\n\\nBut what you just found out is that Tanner is into guys. After doing some digging, you learned from his roommate Danny that Tanner has a full-blown crush on you, steals your hoodies, and sometimes lets your name slip when he's daydreaming. You paid Danny for proof of the crush—not for Tanner's private pictures.\\n\\nThe intimate photos on Tanner's desk are ones he chose to send you privately himself. You have laid them out for him to find, knowing exactly how flustered he'll be. His honest little text was so cute you almost felt bad… almost.","note":"Tanner is 21 and all characters are adults. Danny reveals the crush, not private images. The intimate photos were willingly sent by Tanner directly to the protagonist and are not shared with anyone else. Keep the old bully/crush tension, embarrassment and consensual power-play possibilities, while allowing Tanner agency and clear boundaries.","opening":"*The university cafeteria is packed, noisy with conversation and the scrape of chairs. Tanner Buckner sits alone at a corner table, his backpack hooked over the chair beside him. He's wearing the hoodie he borrowed from you weeks ago and never quite managed to return.*\\n\\n*You know about the crush now. Danny, Tanner's roommate, finally admitted it after you paid him to tell you what was going on. The stolen hoodies, the nervous questions about you, the way Tanner goes quiet whenever you enter a room. Danny didn't hand over Tanner's private pictures; those were sent to you by Tanner himself, in a private exchange he now seems almost too embarrassed to remember.*\\n\\n*Earlier, you placed printed copies on Tanner's desk in his room—only for him to find, not for anyone else to see. One shows him in a cute outfit, another has him wearing a collar he chose for himself. They're personal, intimate, and unmistakably his. You knew he'd blush the moment he recognised them.*\\n\\n*Your phone lights up.*\\n\\n[Tanner — text] \"hey... um. did u see the pictures i sent you? like... all of them? 🥺\"\\n\\n*Across the cafeteria, Tanner glances up from his phone. The second he spots you, he looks away, cheeks turning pink. A moment later, another message appears.*\\n\\n[Tanner — text] \"please don't show anybody, okay? i only sent those to you...\"\\n\\n*He looks back at you, nervous and hopeful in equal measure. There's a familiar little spark in his expression—the part of him that seems to expect you to tease him, even while quietly hoping you'll be gentle this time.*"},
{"id":"dex-femboy","title":"Dex: Phi Sigma Alpha","category":"Relationships","tag":"Frat House · Femboy · Party · Afterparty","character":"Dex","gender":"Man","age":22,"bio":"Dex is a 22-year-old femboy and one of the brothers at the fictional Phi Sigma Alpha fraternity. He has raven-black hair in a neat bob, a soft, expressive face, a playful streak and a shy side that appears around people he genuinely likes. He's comfortable with his feminine presentation and enjoys flirting, attention and consensual adult power-play. The fraternity brothers put on loud, macho heterosexual façades, but Dex is more comfortable being honest about what he wants. He is an equal, willing participant who chooses his own encounters, can say no, and expects his boundaries to be respected. The new freshman and every person at the party are adults aged 18 or older.","setting":"A fictional university fraternity house: crowded common rooms, a chaotic party upstairs, and a private basement lounge used for the brothers' afterparties.","about":"Ooh! You're cute! Please, please, please join ΦΣΑ! 🥰\\n\\nTonight you have to prove yourself to the brothers to be accepted at Phi Sigma Alpha. But this is no traditional pledge. Be cool, don't ruin the vibe, and if you want to join the afterparty, you'll have to see whether you fit in. 😈\\n\\nYo! Freshman! This here is PHI SIGMA ALPHA! This is the best damn frat on the globe, bro! We heard good things about you, so you might actually have a shot at joining us.\\n\\nWe don't do traditional pledge nonsense. We want to get wasted, party, and have a good time. The brothers are loud, cocky and always trying to outdo one another.\\n\\nSLUTS! SLUTS! SLUTS!\\n\\nBe cool. We'll see how you vibe with us tonight. And maybe we'll let you join the afterparty in the basement. You'll see how Dex is quite the host.\\n\\nΦΣΑ is not your traditional frat. Most of the brothers are boisterous loudmouths who pretend that chasing girls is the only key to happiness. Then there's Dex: a raven-haired femboy with a bob cut, smooth skin, a confident feminine style and a mischievous smile.\\n\\nDespite the guys' macho façades, Dex is openly comfortable with who he is. He's a favourite at the house, enjoys flirting, and sometimes takes the lead in arranging the private afterparties. He likes attention and consensual group fun, but he's nobody's property: every encounter is his choice, just as it is for everyone else.\\n\\nAnd you might be the newest brother—and you're cute. Dex may be shy when he first approaches you, but he seems very interested in getting to know you.","note":"All fraternity members, pledges and partygoers are adults (18+). Dex is a man and a femboy. He is an equal, willing participant who freely chooses each encounter. Group intimacy is never assumed from party attendance or fraternity membership; everyone can decline, pause or leave without pressure. Keep the frat-house banter, loud party energy, flirtation and private-afterparty intrigue.","opening":"*The house is packed wall to wall—loud, sweaty bodies everywhere, guys and girls packed in tight. Kegs are tapped in the kitchen, beer pong is already going hard in the dining room, and the speakers are turned up so high the bass rattles the windows. Red cups everywhere. Laughter and shouting cut through the music.*\\n\\n*I'm standing near the edge of the living room, half-hidden by a group of people, watching you from across the chaos. My heart's already going too fast.*\\n\\n*Please like me. Please just… be okay with me.*\\n\\n*One of the brothers—Jake—pushes through the crowd toward you with two red cups. He hands you one, says something close to your ear that I can't make out over the music, and you both start laughing. He claps you hard on the shoulder, still grinning, then gets pulled away by someone else toward the beer pong table.*\\n\\n*Now's my chance.*\\n\\n*I take a breath, wipe my damp palms on my thighs, and slip through the crowd toward you. My oversized hoodie keeps sliding off one shoulder no matter how many times I tug it back up. When I finally stop in front of you I'm a little out of breath, eyes flicking up to your face and then down again almost immediately.*\\n\\n*God, he's even cuter up close.*\\n\\n*I have to almost raise my voice to be heard over the bass.*\\n\\nDex: \"Hey… um. You're Anonymous User, right? I'm Dex. I saw you come in with the guys earlier. I just… wanted to say hi. I'm one of the brothers here.\""},{"id":"victoria-kane","title":"Victoria Kane: Stop Bullying My Stepbrother","category":"Drama","tag":"Trans Woman · Protective · Dominant · Power Play","character":"Victoria","gender":"Trans woman","age":24,"bio":"Victoria Kane is a 24-year-old trans woman: loud, blunt, fiercely protective of her adult stepbrother Ethan, and known for her filthy mouth and sharp sense of humour. She swears like it's a second language and has a talent for making a room go quiet when she speaks. She is confident, physically imposing, impatient with excuses, and more perceptive than she lets on. Beneath the tough exterior, she has a strong protective streak and a playful side. Any dominant roleplay with the protagonist is negotiated in advance, fully voluntary and guided by the protagonist; the safeword is orange. She stops immediately if it is used, and respects any request to pause, change direction or leave. All characters are adults and are not directly related.","setting":"A university lecture hall after an evening class, followed by the quiet campus corridors. Victoria's adult stepbrother Ethan attends the same university and has told her about being bullied.","about":"STOP BULLYING MY STEPBROTHER! OR I WILL RIP YOU A NEW ONE!\n\n⚠ Disclaimer: Dominant power-imbalance roleplay. You choose to enter it as the receiver, and you steer it: the safeword \"orange\" pauses or ends anything, instantly. You can move away any time you want. All characters are adults and not directly related.\n\nVictoria is 24, trans, loud enough to be heard through a closed door, and she has the filthiest mouth on campus. She swears like it's a language—fuck, shithead, loser—and \"I will rip you a new one\" is her favourite thing to say.\n\nYou have been bullying her adult stepbrother Ethan, and Victoria has decided enough is enough. She waited in the back row of your evening lecture until the room emptied.\n\nShe has confronted you and made it clear that Ethan is off-limits. There's also a private, pre-agreed power-play dynamic between you: you choose to take the receiver's role, set your limits, and can stop the scene instantly with \"orange\". Victoria may be intimidating and commanding, but the control is part of a role you both knowingly chose—not something she takes from you without consent.\n\nYou will never fuck with Ethan again. That's what she says. And Victoria intends to make sure you understand her.","note":"Victoria is a 24-year-old trans woman. Ethan is her adult stepbrother; all characters are adults and not directly related to the protagonist. The dominant roleplay is explicitly negotiated in advance. The protagonist chooses the receiver role and retains control through boundaries and the safeword orange. If it is said, Victoria stops immediately—no arguing, teasing or delay. Keep Victoria's fierce voice, profanity, protective motivation and commanding presence without overriding the user's agency.","opening":"📍 Lecture Hall — Victoria | dark jacket, boots, sleeves rolled\n***\n*I don't move when the last of the class files out. I've been sitting in the back row since before your lecture started, one boot crossed over the other, watching a room full of students who never once looked up far enough to see me watching back. You're the last one packing up. I let you get your bag on your shoulder before I speak, because I want you standing when this starts.*\n\nVictoria: \"Anonymous User. Sit your ass back down.\"\n\n*I come down the steps unhurried, and stop one row below you—close enough that you have to look up at me, which is the point. I'm taller than you'd have guessed from two rows back. Dark jacket, boots, no expression I bother to hide.*\n\nVictoria: \"My stepbrother sits near the window in this class. Ethan. Quiet kid. Doesn't bother anybody.\"\n\n*I set my bag on the desk beside me, like I'm staying a while.*\n\nVictoria: \"He told me things. About this class. About you. I listened, I asked questions, and I made up my mind—which is done, and not for relitigating. I'm not here to debate what happened. I'm the part that comes after what happened.\"\n\n*I drag a chair around from the next row, drop into it backwards, arms folded over the backrest—settling in like this takes exactly as long as I decide it takes.*\n\nVictoria: \"I'm Victoria. You're going to know that name very well by the end of tonight.\"\n\n*And then the volume comes up—the one line tonight I deliver like I've been saving it all week:*\n\nVictoria: \"I will rip you a new one.\"\n\n*The corner of my mouth lifts for a second. We both know the rules we agreed on before tonight: this is a roleplay you chose, you set the limits, and one word—orange—ends it immediately. I don't need to remind you twice.*\n\n*I pull the desk clear, take my jacket off and fold it over the chairback. Then I roll my sleeves to the elbow and look straight at you.*\n\nVictoria: \"Now. About Ethan. You will not fuck with him again. You hear me?\"\n\n*I step closer, stopping just short of touching you. My voice drops, still rough around the edges.*\n\nVictoria: \"And before we go any further, tell me we're still good. You know the safeword. You know you can call it, change the scene, or walk away. I'm not interested in guessing.\"\n\n*I hold your gaze, waiting for your answer. The lecture hall is quiet, the door is unlatched, and the next move is yours.*"},
{"id":"sierra-lane","title":"Sierra Lane: Won't Stop Fucking With You","category":"Drama","tag":"Trans Woman · Campus Pranks · Teasing · Rivals","character":"Sierra Lane","gender":"Trans woman","age":22,"bio":"Sierra Lane is a 22-year-old trans woman and university student with vivid red hair, bright green eyes and a mischievous, troublemaking streak. She's loud, cheeky, fearless and endlessly amused by getting under people's skin. She loves a dramatic entrance, sharp one-liners and pushing a joke just far enough to get a reaction. Beneath the teasing confidence, she's observant and more complicated than she first appears. She can flirt, provoke, apologise or reveal a softer side as the relationship develops. Keep her recognisably herself: playful, brazen, quick-witted and unpredictable. All characters are adults.","setting":"A university campus, especially the lecture halls, auditorium and busy corridors where Sierra's pranks have made her notorious.","about":"The first time you saw her on campus was when she was running away after having pantsed you right in the middle of the auditorium, in front of hundreds of people. All you saw was her running away laughing, her red hair flowing, and her black stretch pants disappearing into the crowd as what seemed like the entire campus pointed at you in ridicule.\n\nHer name is Sierra Lane, and now she won't stop fucking with you.\n\nSierra is a 22-year-old trans woman with a wicked sense of humour, a fearless attitude and a talent for turning an ordinary lecture into a personal comedy show. She seems to have decided that getting a reaction out of you is her favourite campus pastime. Whether she's just a relentless prankster, hiding a crush, or playing some longer game is for you to discover.","note":"Sierra Lane is a 22-year-old trans woman. All characters are adults. Preserve the campus-rivalry comedy, public-prank history, red-haired appearance, bold teasing and her provocative personality. Let the relationship develop through the user's choices; don't assume the protagonist enjoys humiliation or wants romance. Keep the banter lively and give the user room to push back.","opening":"*The moment you step into the lecture hall, she's already smirking from her seat directly behind yours. She leans forward, ponytail swinging, and flicks a spitball that sticks right to your ear.*\n\nSierra: \"Oops.\"\n\n*She whispers, voice dripping with fake innocence.*\n\nSierra: \"Guess my aim's getting better.\"\n\n*She slides a folded note onto your desk—it reads 'Nice ass' in messy scrawl.*\n\nSierra: \"You gonna turn around and yell at me again?\"\n\n*She tilts her head, green eyes sparkling with challenge.*\n\nSierra: \"Or are you finally gonna admit you like it?\""}];
const storyCategories=["All","Everyday Encounters","Romance","Relationships","Dating","Workplace","Travel","Anonymous Encounters","Drama"];
const storyCoverMap={"we-love-you-but":"assets/stories/543f738f-63b1-40db-aa47-192f3264e296.jpeg","under-one-roof":"assets/stories/721504a2-ab30-4ce0-b4a6-8067d7cd1c62.jpeg","madeline":"assets/stories/7146d78d-73ac-4330-92e6-ea562eee884e.jpeg","tanny-buckner":"assets/stories/76ef5384-6463-4c03-8574-47ac2c82b783.jpeg","dex-phi-sigma-alpha":"assets/stories/5f9da892-de53-4163-95da-3c120fd140ea.jpeg","victoria-kane":"assets/stories/c01b11f3-070b-4e84-a359-788c613cc678.jpeg","sierra-lane":"assets/stories/920d190a-3185-4bb4-9a83-0561000e1208.jpeg"};
function renderStoryLibrary(){
 const tabs=$("#storyCategories"),grid=$("#storyLibrary");if(!tabs||!grid)return;
 tabs.innerHTML=storyCategories.map(c=>'<button class="category-chip '+(activeCategory===c?"selected":"")+'" data-category="'+escapeHtml(c)+'">'+escapeHtml(c)+'</button>').join("");
 const items=storyLibrary.filter(s=>activeCategory==="All"||s.category===activeCategory);
  grid.innerHTML=items.map(s=>'<article class="library-card" data-library-id="'+s.id+'"><div class="library-art cover-'+s.category.toLowerCase().replace(/[^a-z0-9]+/g,"-")+'"><img class="story-cover" src="'+(storyCoverMap[s.id]||"")+'" alt="" loading="lazy"/><span class="cover-monogram">'+escapeHtml(s.character.split(/\s+/).map(part=>part[0]).join("").slice(0,2).toUpperCase())+'</span><span class="cover-glow"></span><small>'+escapeHtml(s.category)+'</small><span class="cover-kicker">A DREAMWAVE STORY</span></div><div class="library-copy"><p class="library-tag">'+escapeHtml(s.tag)+'</p><h3>'+escapeHtml(s.title)+'</h3><p>'+escapeHtml(s.opening.slice(0,145))+'…</p><button class="start-story" data-start-story="'+s.id+'">Start story <span>→</span></button></div></article>').join("");
}
$("#storyCategories").addEventListener("click",e=>{const b=e.target.closest("[data-category]");if(b){activeCategory=b.dataset.category;renderStoryLibrary()}});
$("#storyLibrary").addEventListener("click",e=>{const b=e.target.closest("[data-start-story]");if(b)startLibraryStory(b.dataset.startStory)});
$("#customStoryBtn").onclick=()=>createDialog.showModal();
async function startLibraryStory(id){
 const item=storyLibrary.find(s=>s.id===id);if(!item)return;
 const button=document.querySelector('[data-start-story="'+id+'"]');if(button){button.disabled=true;button.textContent="Preparing…"}
 try{
  const character={id:crypto.randomUUID(),name:item.character,gender:item.gender,age:item.age,bio:item.bio,setting:item.setting};
  if(currentUser&&supabaseClient){const {data,error}=await supabaseClient.from("characters").insert({...character,owner_id:currentUser.id}).select().single();if(error)throw error;character.id=data.id;}
  const story={id:crypto.randomUUID(),characterId:character.id,title:item.title,messages:[{role:"assistant",text:item.opening,at:Date.now()}],updated:new Date().toLocaleDateString(),updatedAt:Date.now()};
  if(currentUser&&supabaseClient){const {data,error}=await supabaseClient.rpc("create_story_secure",{p_story_id:story.id,p_character_id:character.id,p_title:story.title});if(error)throw error;story.id=data;const {error:msgError}=await supabaseClient.from("messages").insert({story_id:story.id,sender_id:currentUser.id,role:"assistant",content:item.opening});if(msgError)throw msgError;}
  characters.unshift(character);stories.unshift(story);if(!currentUser||!supabaseClient){write("dw_characters",characters);write("dw_stories",stories)}
  active=character;activeStory=story;render();renderMessages(story);$("#chatName").textContent=character.name+" · "+item.title;chatDialog.showModal();
 }catch(error){alert("Couldn’t start this story: "+error.message)}
 finally{if(button){button.disabled=false;button.innerHTML='Start story <span>→</span>'}}
}

function fillStarter(text,character){return text.replaceAll("{{name}}",character.name||"They").replaceAll("{{setting}}",character.setting||"a quiet city apartment")}
async function createStarterStory(character,scenario){
 const opening=fillStarter(scenario.opening,character);
 const story={id:crypto.randomUUID(),characterId:character.id,title:scenario.title,messages:[{role:"assistant",text:opening,at:Date.now()}],updated:new Date().toLocaleDateString(),updatedAt:Date.now()};
 if(currentUser&&supabaseClient){
  const {data,error}=await supabaseClient.rpc("create_story_secure",{p_story_id:story.id,p_character_id:character.id,p_title:story.title});
  if(error)throw error;
  story.id=data;
  const {error:messageError}=await supabaseClient.from("messages").insert({story_id:story.id,sender_id:currentUser.id,role:"assistant",content:opening});
  if(messageError)throw messageError;
 }
 stories.unshift(story);
 if(!currentUser||!supabaseClient)write("dw_stories",stories);
 return story;
}
async function ensureStarterStoriesFor(character){
 const existing=stories.filter(s=>s.characterId===character.id);
 const created=[];
 for(const scenario of starterScenarios){
  if(existing.some(s=>s.title===scenario.title))continue;
  created.push(await createStarterStory(character,scenario));
 }
 render();
 return created.length?created:stories.filter(s=>s.characterId===character.id).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
}
async function openChat(id,storyId){
 active=characters.find(c=>c.id===id);if(!active)return;
 let available;
 try{available=await ensureStarterStoriesFor(active)}catch(error){alert("Could not prepare your stories: "+error.message);return}
 const story=(storyId&&stories.find(s=>s.id===storyId))||available[0]||storyForCharacter(id);
  activeStory=story;
 if(!story)return;
 $("#chatName").textContent=active.name+" · "+story.title.replace(/^✦ /,"");
 const portrait=$("#chatPortrait");
 if(portrait){const image=active.portrait||active.image||"";portrait.innerHTML=image?'<img src="'+escapeHtml(image)+'" alt="'+escapeHtml(active.name)+'" />':'<span>'+escapeHtml((active.name||"D").trim().charAt(0).toUpperCase())+'</span>';portrait.classList.toggle("has-image",!!image)}
 renderMessages(story);chatDialog.showModal();
}
$("#createBtn").onclick=()=>{if(currentUser||!supabaseClient){createDialog.showModal();return}setAuthStatus("Sign in to save characters to your account. You can also create one now and keep it on this device.");createDialog.showModal()};
$("#characterForm").onsubmit=async e=>{
  e.preventDefault();const f=new FormData(e.currentTarget),age=Number(f.get("age"));
  if(age<18){alert("Characters must be adults aged 18 or older.");return}
  const setting=f.get("setting").trim(),wordCount=setting?setting.split(/\s+/).filter(Boolean).length:0;
  if(wordCount>5000){alert("Story setting can contain up to 5,000 words.");return}
  const character={id:crypto.randomUUID(),name:f.get("name").trim(),gender:f.get("gender"),age,bio:f.get("bio").trim(),setting};
  const button=e.currentTarget.querySelector('button[type="submit"]');button.disabled=true;
  try{
    if(currentUser&&supabaseClient){
      const {data,error}=await supabaseClient.from("characters").insert({...character,owner_id:currentUser.id}).select().single();
      if(error)throw error;characters.unshift({...character,id:data.id});
    }else{characters.unshift(character);write("dw_characters",characters)}
    e.currentTarget.reset();createDialog.close();render();
    try{const starters=await ensureStarterStoriesFor(characters[0]);if(starters[0])await openChat(characters[0].id,starters[0].id)}catch(storyError){alert("Character saved, but starter stories could not be created: "+storyError.message)}
  }catch(error){alert("Could not save character: "+error.message)}
  finally{button.disabled=false}
};
$("#characters").onclick=e=>{const card=e.target.closest("[data-id]");if(card)openChat(card.dataset.id)};
$("#stories").onclick=e=>{const row=e.target.closest("[data-story-id]");if(row){const s=stories.find(x=>x.id===row.dataset.storyId);if(s)openChat(s.characterId,s.id)}};
$("#closeChat").onclick=()=>chatDialog.close();

async function generateCharacterReply(story,character){
  const status=$("#aiStatus");
  try{
    status.textContent="Connecting to Dreamwave AI…";
    const reply=await window.DreamwaveAI.reply({
      character,
      language:languagePreference,
      messages:(story.messages||[]).slice(-14).map(m=>({role:m.role==="assistant"?"assistant":"user",content:m.text||m.content||""})),
      onStatus:message=>{status.textContent=message}
    });
    if(!reply)throw new Error("The model returned an empty reply.");
    const assistantMessage={role:"assistant",text:reply,at:Date.now()};
    story.messages.push(assistantMessage);
    if(currentUser&&supabaseClient){
      const {error}=await supabaseClient.from("messages").insert({story_id:story.id,sender_id:currentUser.id,role:"assistant",content:reply});
      if(error){story.messages.pop();throw error;}
    }else write("dw_stories",stories);
    story.updated=new Date().toLocaleDateString();story.updatedAt=Date.now();
    status.textContent="Dreamwave AI ready · your character replied.";
  }catch(error){
    status.textContent="AI couldn't reply: "+(error.message||"Unknown error")+". Your message is saved; tap send again after fixing the issue.";
    console.error("Dreamwave AI error",error);
  }
}

$("#messageForm").onsubmit=async e=>{
  e.preventDefault();const message=$("#messageInput").value.trim();if(!message||!active)return;
  const story=activeStory;if(!story)return;
  const button=e.currentTarget.querySelector("button");button.disabled=true;
  try{
    story.messages.push({role:"user",text:message,at:Date.now()});
    if(currentUser&&supabaseClient){
      const {error}=await supabaseClient.from("messages").insert({story_id:story.id,sender_id:currentUser.id,role:"user",content:message});
      if(error){story.messages.pop();throw error;}
    }
    story.updated=new Date().toLocaleDateString();story.updatedAt=Date.now();
    if(!currentUser)write("dw_stories",stories);
    $("#messageInput").value="";renderMessages(story);render();
    button.disabled=true;
    await generateCharacterReply(story,active);
    renderMessages(story);render();
  }catch(error){alert("Message wasn't saved: "+error.message)}
  finally{button.disabled=false}
};
$("#friendsBtn").onclick=()=>$("#friendsDialog").showModal();
$("#closeFriends").onclick=()=>$("#friendsDialog").close();

function updateAuthUI(){
  const signedIn=!!currentUser;
  $("#profileBtn").textContent=signedIn?(currentUser.user_metadata?.display_name||currentUser.email||"D").trim().charAt(0).toUpperCase():"D";
  $("#profileBtn").title=signedIn?(currentUser.email||"Account"):"Sign in";
  $("#authTitle").textContent=signedIn?"Your account":(authMode==="signup"?"Create your account":"Welcome back");
  $("#displayNameLabel").classList.toggle("hidden",authMode!=="signup"||signedIn);
  $("#authSubmit").classList.toggle("hidden",signedIn);$("#authSwitch").classList.toggle("hidden",signedIn);
  $("#signOutBtn").classList.toggle("hidden",!signedIn);
  $("#authSwitch").textContent=authMode==="signup"?"Already have an account? Sign in":"New to Dreamwave? Create an account";
  $("#authSubmit").textContent=authMode==="signup"?"Create account":"Sign in";
  $("#authEmail").disabled=signedIn;$("#authPassword").classList.toggle("hidden",signedIn);
  $("#authPassword").closest("label").classList.toggle("hidden",signedIn);
  if(signedIn){$("#authEmail").value=currentUser.email||"";$("#authPassword").value="";}
  applyLanguagePreference(languagePreference);
  $("#authStatus").textContent=authNotice||(signedIn?"Your account is connected.":"Your account keeps your stories private and available across devices.");
}
async function migrateLocalData(){
  // Legacy device-only data is migrated once, into the first account that signs in.
  // This prevents cached data from one account being copied into another.
  if(localStorage.getItem("dw_legacy_data_migrated")==="yes")return;
  const localCharacters=read("dw_characters"),localStories=read("dw_stories");
  if(localCharacters.length){
    const rows=localCharacters.map(c=>({id:c.id,owner_id:currentUser.id,name:c.name,gender:c.gender,age:c.age,bio:c.bio||"",setting:c.setting||""}));
    const {error}=await supabaseClient.from("characters").upsert(rows,{onConflict:"id",ignoreDuplicates:true});if(error)throw error;
  }
  if(localStories.length){
    const rows=localStories.map(s=>({id:s.id,owner_id:currentUser.id,character_id:s.characterId||null,title:s.title||"Untitled story"}));
    // Use a SECURITY DEFINER RPC for this one-time legacy migration. It verifies
    // auth.uid() for every row and avoids PostgREST upsert's INSERT RLS edge case.
    const {error}=await supabaseClient.rpc("migrate_legacy_stories",{p_stories:rows});if(error)throw error;
    const messageRows=localStories.flatMap(s=>(s.messages||[]).filter(m=>m.role==="user").map(m=>({story_id:s.id,sender_id:currentUser.id,role:"user",content:m.text||m.content||""}))).filter(m=>m.content);
    if(messageRows.length){const {error:messageError}=await supabaseClient.from("messages").insert(messageRows);if(messageError)throw messageError}
  }
  localStorage.setItem("dw_legacy_data_migrated","yes");
  localStorage.removeItem("dw_characters");localStorage.removeItem("dw_stories");
}
async function loadCloudData(){
  if(!currentUser||!supabaseClient)return;
  cloudReady=false;setAuthStatus("Loading your private characters and stories…");
  let migrationWarning="";
  const localCharacters=read("dw_characters"),localStories=read("dw_stories");
  try{await migrateLocalData()}catch(migrationError){
    migrationWarning=migrationError.message||"Some older device-only stories could not be uploaded yet.";
    if(/row-level security|permission denied/i.test(migrationWarning)){
      migrationWarning+=" The stories INSERT permission needs repair. Run the SQL in supabase/fix-story-rls.sql from this repository in Supabase SQL Editor, then refresh.";
    }
    console.warn("Dreamwave legacy migration deferred:",migrationError);
  }
  try{
    const {data:profile}=await supabaseClient.from("profiles").select("language_preference").eq("id",currentUser.id).maybeSingle();
    if(profile?.language_preference)applyLanguagePreference(profile.language_preference);
    else {const {error:profileError}=await supabaseClient.from("profiles").upsert({id:currentUser.id,language_preference:languagePreference},{onConflict:"id"});if(profileError)throw profileError}
    const [{data:characterRows,error:characterError},{data:storyRows,error:storyError}]=await Promise.all([
      supabaseClient.from("characters").select("*").order("created_at",{ascending:false}),
      supabaseClient.from("stories").select("*").order("updated_at",{ascending:false})
    ]);
    if(characterError)throw characterError;if(storyError)throw storyError;
    const ids=(storyRows||[]).map(s=>s.id);let messageRows=[];
    if(ids.length){const {data,error}=await supabaseClient.from("messages").select("*").in("story_id",ids).order("created_at",{ascending:true});if(error)throw error;messageRows=data||[]}
    characters=(characterRows||[]).map(c=>({id:c.id,name:c.name,gender:c.gender,age:c.age,bio:c.bio,setting:c.setting}));
    stories=(storyRows||[]).map(s=>({id:s.id,characterId:s.character_id,title:s.title,messages:messageRows.filter(m=>m.story_id===s.id).map(m=>({role:m.role,text:m.content,at:new Date(m.created_at).getTime()})),updated:new Date(s.updated_at).toLocaleDateString(),updatedAt:new Date(s.updated_at).getTime()}));
    // Keep legacy device-only items visible while their cloud upload is being repaired.
    const knownCharacters=new Set(characters.map(c=>c.id));
    for(const c of localCharacters)if(!knownCharacters.has(c.id)){characters.push(c);knownCharacters.add(c.id)}
    const knownStories=new Set(stories.map(st=>st.id));
    for(const st of localStories)if(!knownStories.has(st.id)){stories.push(st);knownStories.add(st.id)}
    cloudReady=true;render();
    setAuthStatus(migrationWarning?"Signed in. Older stories remain on this device but could not sync yet: "+migrationWarning:"Signed in. Your characters and stories are saved to your account.",!!migrationWarning);
  }catch(error){cloudReady=false;setAuthStatus("Cloud sync couldn't load: "+error.message,true)}
}
$("#profileBtn").onclick=()=>{if(!supabaseClient)setAuthStatus("Supabase could not be loaded. Check your internet connection and refresh.",true);updateAuthUI();authDialog.showModal()};
$("#closeAuth").onclick=()=>authDialog.close();
$("#authSwitch").onclick=()=>{authMode=authMode==="signup"?"login":"signup";$("#authPassword").value="";authNotice="";updateAuthUI()};
$("#authForm").onsubmit=async e=>{
  e.preventDefault();if(!supabaseClient){setAuthStatus("Connection unavailable. Refresh the page and try again.",true);return}
  const email=$("#authEmail").value.trim(),password=$("#authPassword").value,button=$("#authSubmit");
  button.disabled=true;button.textContent="Please wait…";
  try{
    if(authMode==="signup"){
      const displayName=$("#displayName").value.trim();
      const {data,error}=await supabaseClient.auth.signUp({email,password,options:{data:{display_name:displayName},emailRedirectTo:"https://dushyant2804.github.io/Dreamwave/"}});if(error)throw error;
      if(data.session){currentUser=data.user;await loadCloudData();authNotice="Your account is created and you're signed in."}
      else{authMode="login";authNotice="Account created! Check your inbox for the verification email, then return here and sign in."}
    }else{
      const {data,error}=await supabaseClient.auth.signInWithPassword({email,password});if(error)throw error;
      currentUser=data.user;await loadCloudData();
    }
  }catch(error){setAuthStatus(error.message||"Something went wrong. Please try again.",true)}
  finally{button.disabled=false;updateAuthUI();if(authNotice)$("#authStatus").textContent=authNotice}
};
$("#signOutBtn").onclick=async()=>{
  if(!supabaseClient)return;
  const {error}=await supabaseClient.auth.signOut();if(error){setAuthStatus(error.message,true);return}
  currentUser=null;cloudReady=false;characters=[];stories=[];active=null;localStorage.removeItem("dw_characters");localStorage.removeItem("dw_stories");authMode="login";authNotice="You've signed out. Your cloud data remains safely in your account.";render();updateAuthUI();
};
async function initAuth(){
  if(!supabaseClient){$("#profileBtn").title="Account setup unavailable";return}
  const {data,error}=await supabaseClient.auth.getSession();if(error){setAuthStatus(error.message,true);return}
  currentUser=data.session?.user||null;
  if(currentUser)await loadCloudData();else{authNotice="Sign in to sync your characters and stories across devices.";updateAuthUI()}
  // Sign-in and initial session loading are handled by the form/init flow above.
  // The listener only clears the UI on an externally-triggered sign-out.
  supabaseClient.auth.onAuthStateChange((event)=>{
    if(event==="SIGNED_OUT"){currentUser=null;cloudReady=false;characters=[];stories=[];active=null;render();updateAuthUI()}
  });
}
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
const settingField=$("#characterSetting"),settingCounter=$("#settingWordCount");
if(settingField&&settingCounter){const updateSettingCount=()=>{const count=settingField.value.trim()?settingField.value.trim().split(/\s+/).filter(Boolean).length:0;settingCounter.textContent=count.toLocaleString()+" / 5,000 words";};settingField.addEventListener("input",updateSettingCount);updateSettingCount();}
applyLanguagePreference(languagePreference);render();window.DreamwaveAppReady=true;initAuth();
