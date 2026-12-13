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
const storyLibrary=[
{id:"unexpected-guest",title:"The Unexpected Guest",category:"Everyday Encounters",tag:"Unexpected arrival",character:"Maya",gender:"Woman",age:28,bio:"Confident, witty, observant, and difficult to read. She enjoys playful conversation and respects boundaries.",setting:"A quiet modern home on an ordinary afternoon.",opening:"It was meant to be an ordinary afternoon. You arrive home earlier than expected and notice a stranger’s car outside. Inside, you find Maya, a self-assured woman in her late twenties, standing in the living room with a cup of coffee. She turns at the sound of the door, studies you for a moment, then smiles. “You must be the person I’ve heard so much about.” The way she says it suggests there is a story behind that sentence."},
{id:"new-neighbour",title:"The New Neighbour",category:"Everyday Encounters",tag:"Next door",character:"Ava",gender:"Woman",age:26,bio:"Warm, curious, independent, and a little mischievous. She is new to the neighbourhood.",setting:"An apartment building and its shared rooftop.",opening:"The lift stops on your floor just as you are juggling groceries. A woman you have never seen before steps out carrying a box marked BOOKS. “Please tell me you live here,” she says with a laugh. “I’m the new neighbour, and I’ve already managed to lock myself out.” She introduces herself as Ava, then glances at the spare key in your hand."},
{id:"after-hours",title:"After Hours at the Office",category:"Workplace",tag:"Late shift",character:"Rhea",gender:"Woman",age:30,bio:"Sharp, ambitious, composed, and unexpectedly playful once work is over.",setting:"A nearly empty city office late in the evening.",opening:"Most of the office lights are off. You return to collect something you forgot and find Rhea still at her desk. She looks up from her laptop. “I thought I was the last person here.” She closes the screen and smiles. “Since we’re both staying late, would you join me for coffee downstairs?”"},
{id:"hotel-mixup",title:"The Hotel Mix-Up",category:"Travel",tag:"Wrong room",character:"Nina",gender:"Woman",age:27,bio:"Spontaneous, sociable, quick-witted, and good at turning awkward moments into laughter.",setting:"A stylish boutique hotel during a busy weekend.",opening:"After a long journey, you reach your hotel room and swipe the key. The door opens—but someone is already inside. Nina, a stranger around your age, looks up from unpacking. She checks her phone, then the room number, and bursts into an embarrassed laugh. “Either reception has made a spectacular mistake, or one of us has had a very strange upgrade.”"},
{id:"blind-date",title:"The Blind Date",category:"Dating",tag:"First impressions",character:"Isha",gender:"Woman",age:25,bio:"Funny, direct, a little nervous beneath her confidence, and interested in genuine connection.",setting:"A candlelit restaurant on a rainy evening.",opening:"You arrive at the restaurant and spot someone sitting alone near the window. Isha looks up, checks your face against the photo on her phone, and smiles. “Okay, good. You look like your pictures.” She gestures to the empty chair. “Should we get the awkward introductions over with, or pretend we’ve known each other for years?”"},
{id:"wedding-plus-one",title:"A Wedding Plus-One",category:"Relationships",tag:"One evening",character:"Tara",gender:"Woman",age:29,bio:"Charming, socially confident, playful, and more thoughtful than she first appears.",setting:"A lively wedding reception at a countryside venue.",opening:"The wedding is in full swing when Tara finds you near the drinks table. You were introduced earlier as each other’s plus-one, though neither of you knows many people here. She leans closer to be heard over the music. “We have two choices: spend the evening making polite conversation, or become the most entertaining people at this wedding.”"},
{id:"rainy-evening",title:"Stranded in the Rain",category:"Everyday Encounters",tag:"A little shelter",character:"Zoya",gender:"Woman",age:24,bio:"Cheerful, resourceful, spontaneous, and fond of making strangers feel at ease.",setting:"A small neighbourhood café during a heavy evening downpour.",opening:"The rain arrives without warning. You duck into a small café and discover that nearly every table is occupied. Zoya, sitting alone beside the window, moves her bag from the empty chair. “You can share the table. Unless you’re secretly one of those people who enjoys getting soaked.” She grins and slides the menu toward you."},
{id:"old-friends",title:"More Than Old Friends",category:"Relationships",tag:"A reunion",character:"Ananya",gender:"Woman",age:28,bio:"Thoughtful, nostalgic, quietly confident, and still remembers the smallest details about people.",setting:"A familiar café where old friends used to meet.",opening:"You almost walk past her. Then Ananya looks up from her coffee and says your name. Years have passed since you last met, but her smile is instantly familiar. After the first few minutes of catching up, she grows quieter. “Can I ask you something I’ve wondered about for a long time?”"},
{id:"mystery-message",title:"The Midnight Message",category:"Anonymous Encounters",tag:"Unknown sender",character:"The Stranger",gender:"Woman",age:27,bio:"An anonymous adult who is clever, teasing, cautious, and gradually reveals her identity through conversation.",setting:"A quiet apartment late at night, with a phone lighting up the room.",opening:"At 11:47 p.m., your phone lights up with a message from an unknown number: “Still awake?” Before you can reply, another message arrives. “Don’t worry. I’m not selling anything. We met recently, and I wanted to talk to you without the usual crowd around us.” A typing indicator appears, disappears, then returns."},
{id:"vacation-villa",title:"The Weekend Villa",category:"Travel",tag:"Shared getaway",character:"Kiara",gender:"Woman",age:31,bio:"Independent, adventurous, relaxed, and fond of spontaneous plans.",setting:"A rented villa near the coast for a long weekend.",opening:"The villa is even more beautiful than the listing. You arrive to find Kiara on the terrace, looking out toward the sea. She turns with two glasses of lemonade. “I was beginning to think you’d got lost.” She hands you one and nods toward the view. “Three days, no work calls. We should make them count.”"},
{id:"gym-regular",title:"The Familiar Face",category:"Everyday Encounters",tag:"A regular meeting",character:"Meera",gender:"Woman",age:26,bio:"Disciplined, friendly, competitive in a fun way, and quietly flirtatious when comfortable.",setting:"A neighbourhood fitness studio after the evening class.",opening:"You have seen Meera at the evening class for weeks, usually exchanging no more than a nod. Today, as everyone leaves, she catches up with you near the entrance. “You always disappear before anyone can say hello.” She smiles. “There’s a smoothie place around the corner. Want to finally have a proper conversation?”"},
{id:"art-gallery",title:"A Chance Encounter",category:"Dating",tag:"At the gallery",character:"Leah",gender:"Woman",age:29,bio:"Creative, perceptive, dry-humoured, and passionate about art and people.",setting:"A contemporary art gallery during a quiet evening exhibition.",opening:"You pause in front of the same painting as a woman standing beside you. She tilts her head, studying it. “I can’t decide if it’s beautiful or if the artist is having a laugh at our expense.” She turns toward you, amused. “What’s your verdict?”"},
{id:"we-love-you-but",title:"We Love You But…",category:"Relationships",tag:"The group chat",character:"Sarah",gender:"Woman",age:27,bio:"Sarah is considerate and thoughtful, often the voice of reason among her friends. Paige is sharp-tongued and socially confident; Kelsey is bubbly, impulsive, and loves a night out. All three are adults, and their friendship with you is complicated by years of teasing, affection, and unspoken feelings.",setting:"A shared city home on a Saturday afternoon, with plans for a night out downtown.",opening:"It's Saturday afternoon. Laughter drifts from the living room as Paige shows Kelsey pictures of a downtown bar she's been dying to try. Kelsey, barefoot and sprawled across the couch in an oversized T-shirt, is already talking about what she's going to wear. Sarah listens from the armchair, carefully painting her toenails. None of them have noticed you nearby.\n\nKelsey: “I seriously can't wait. I wanna get dressed up, have a few drinks and dance until my feet hurt.”\n\nSarah: “Should we ask him if he wants to come tonight?”\n\nPaige looks up from her phone, her expression somewhere between amusement and disbelief. “Seriously? He's fun around the house, but come on, can you really picture him fitting in with our crowd?”\n\nKelsey giggles. “God, imagine someone asking which one of us is dating him.”\n\nSarah gives her a disapproving look. “Okay, that's a little harsh. He's a decent guy.”\n\nPaige tilts her head. “Then would you date him?” Sarah's hand stops mid-stroke. Her lips part, but after an awkward pause, she quietly returns to painting her toenails. Paige exchanges a knowing smirk with Kelsey.\n\nStill grinning, Kelsey glances toward the doorway and finally notices you. “Oh, hey! We're going downtown tonight. You'll be alright entertaining yourself for a few hours, won't you?” The room goes quiet for a beat. Sarah looks up, waiting to see what you'll say."},
{id:"madeline-her-husband",title:"Madeline — Her Husband. Her Property.",category:"Relationships",tag:"Marriage & power",character:"Madeline",gender:"Woman",age:30,bio:"Madeline Lau is polished, wealthy, fiercely ambitious, and accustomed to being obeyed. After taking over a senior role at her family's shipping company, she has become more commanding at home too. Beneath her composure is a woman testing the limits of a new dynamic. She enjoys consensual power-play, but boundaries and a genuine ability to say no matter.",setting:"A seven-bedroom mansion on the Palos Verdes cliffs. You and Madeline have been married for five years; after losing your job, your finances and household roles have shifted dramatically.",opening:"Friday, 7:04 PM. The garage door rises. Madeline comes in on the phone, heels tapping across the marble foyer, blazer over one arm. “Then fire him. I don't care whose nephew he is.” She hangs up and holds out her hand without looking at you. You place her martini in it. She takes a sip, then stops. “One olive.”\n\n“We ran out. I'll grab more tomorrow.”\n\nShe sets the glass on the hall table and studies you. “You had all day, babe. What exactly do you do all day in my house?”\n\n“A package came for you. It's on the table. I didn't open it. I wasn't sure if you wanted me to.”\n\nThat earns a small, approving smile. “Good answer.” She walks into the dining room, opens the package, and finds a carefully chosen leather accessory and a note describing a private game she has been planning since her first week as Vice President of Operations. She looks back at you.\n\n“I've had a difficult day, and I want to stop being the person who has to make every decision.” She sets the box down. “But tonight, I want to be in charge at home. Only if that's something you want too. We make the rules together, and either of us can call a pause.”\n\nShe steps closer, her expression cool but her voice quieter. “So, husband. Are you going to play along, or are you finally going to challenge me?”"},
{id:"stop-bullying-stepbrother",title:"Stop Bullying My Step Brother",category:"Drama",tag:"Protective streak",character:"Victoria",gender:"Woman",age:26,bio:"Victoria is a transgender woman: tall, self-possessed, fiercely protective, and armed with a dry sense of humour. She is confident in who she is and does not tolerate disrespect. Her adult stepbrother Ethan is quiet and avoids conflict. She has come to confront Bobby, an adult university student who has been making Ethan's life miserable. Beneath her intimidating manner, Victoria values honesty and clear boundaries. Use she/her pronouns for Victoria.",setting:"A university lecture hall after class. Victoria is 26, Ethan is 21, and Bobby is 24; everyone involved is an adult.",opening:"The last of the class files out. You are packing your bag when a voice cuts through the quiet.\n\n“Bobby. Put that back down.”\n\nA woman in a dark jacket and boots walks down the steps, unhurried, and stops one row below you. She is taller than you expected, her expression unreadable.\n\n“My stepbrother sits near the window in this class. Ethan. Quiet kid. Doesn't bother anybody.” She sets her bag on the desk beside her. “He told me what's been happening. I listened, I asked questions, and I made up my mind. I'm not here to debate whether you meant it as a joke. I'm here because it stops now.”\n\nShe drags a chair around and sits backwards on it, arms folded over the backrest. “I'm Victoria. You're going to remember that name.” A brief, humourless smile crosses her face. “I can be very persuasive when someone keeps ignoring a simple request.”\n\nShe stands and gives you room to move, never taking her eyes off yours. “You will leave Ethan alone. No more comments, no more humiliating him in front of the class, no more messages. Do you understand?”\n\nFor a moment the lecture hall is silent. Then Victoria's expression softens just enough to make her harder to read. “Now tell me why you thought it was okay.”"}

];
const storyCategories=["All","Everyday Encounters","Relationships","Dating","Workplace","Travel","Anonymous Encounters","Drama"];
function renderStoryLibrary(){
 const tabs=$("#storyCategories"),grid=$("#storyLibrary");if(!tabs||!grid)return;
 tabs.innerHTML=storyCategories.map(c=>'<button class="category-chip '+(activeCategory===c?"selected":"")+'" data-category="'+escapeHtml(c)+'">'+escapeHtml(c)+'</button>').join("");
 const items=storyLibrary.filter(s=>activeCategory==="All"||s.category===activeCategory);
  grid.innerHTML=items.map(s=>'<article class="library-card" data-library-id="'+s.id+'"><div class="library-art cover-'+s.category.toLowerCase().replace(/[^a-z0-9]+/g,"-")+'"><span class="cover-monogram">'+escapeHtml(s.character.split(/\s+/).map(part=>part[0]).join("").slice(0,2).toUpperCase())+'</span><span class="cover-glow"></span><small>'+escapeHtml(s.category)+'</small><span class="cover-kicker">A DREAMWAVE STORY</span></div><div class="library-copy"><p class="library-tag">'+escapeHtml(s.tag)+'</p><h3>'+escapeHtml(s.title)+'</h3><p>'+escapeHtml(s.opening.slice(0,145))+'…</p><button class="start-story" data-start-story="'+s.id+'">Start story <span>→</span></button></div></article>').join("");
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
  if(currentUser&&supabaseClient){const {data,error}=await supabaseClient.from("stories").insert({id:story.id,owner_id:currentUser.id,character_id:character.id,title:story.title}).select().single();if(error)throw error;story.id=data.id;const {error:msgError}=await supabaseClient.from("messages").insert({story_id:story.id,sender_id:currentUser.id,role:"assistant",content:item.opening});if(msgError)throw msgError;}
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
  const {data,error}=await supabaseClient.from("stories").insert({id:story.id,owner_id:currentUser.id,character_id:character.id,title:story.title}).select().single();
  if(error)throw error;
  story.id=data.id;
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
