const $=s=>document.querySelector(s);
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||"[]")}catch{return[]}};
const write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
let characters=read("dw_characters"),stories=read("dw_stories"),active=null;
const createDialog=$("#createDialog"),chatDialog=$("#chatDialog"),authDialog=$("#authDialog");
let authMode="signup",currentUser=null,supabaseClient=null,cloudReady=false,authNotice="";
let languagePreference=localStorage.getItem("dw_language")||"hinglish";
try{
  if(window.supabase&&window.DREAMWAVE_SUPABASE?.url&&window.DREAMWAVE_SUPABASE?.publishableKey){
    supabaseClient=window.supabase.createClient(window.DREAMWAVE_SUPABASE.url,window.DREAMWAVE_SUPABASE.publishableKey);
  }
}catch(error){console.error("Supabase setup error",error)}
function escapeHtml(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function setAuthStatus(message,isError=false){authNotice=message;const el=$("#authStatus");el.textContent=message;el.classList.toggle("error",isError)}
function applyLanguagePreference(value){languagePreference=["hinglish","hindi","english"].includes(value)?value:"hinglish";localStorage.setItem("dw_language",languagePreference);const control=$("#languagePreference");if(control)control.value=languagePreference;}
$("#languagePreference").addEventListener("change",async e=>{applyLanguagePreference(e.target.value);if(currentUser&&supabaseClient){const {error}=await supabaseClient.from("profiles").upsert({id:currentUser.id,language_preference:languagePreference},{onConflict:"id"});if(error)setAuthStatus("Language saved on this device, but cloud save failed: "+error.message,true);else setAuthStatus("Language preference saved to your account.")}});
function render(){
  $("#characterCount").textContent=characters.length+" saved";
  $("#characters").innerHTML=characters.length?characters.map(c=>'<article class="character-card" data-id="'+c.id+'"><div class="orb">✧</div><h3>'+escapeHtml(c.name)+'</h3><p>'+escapeHtml(c.gender)+' · '+c.age+'</p><p>'+escapeHtml(c.setting||c.bio||"A new story awaits")+'</p></article>').join(""):'<div class="empty"><span>✧</span><p>Your next favourite character starts here.</p><small>Create one to begin your first story.</small></div>';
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
function storyForCharacter(id){return stories.find(s=>s.characterId===id)}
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
 if(!story)return;
 $("#chatName").textContent=active.name+" · "+story.title.replace(/^✦ /,"");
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
    status.textContent="Waking up your local AI… The first launch downloads the model once.";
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
    status.textContent="Local AI ready · replies are generated on this device.";
  }catch(error){
    status.textContent="AI couldn't reply: "+(error.message||"Unknown error")+". Your message is saved; tap send again after fixing the issue.";
    console.error("Dreamwave AI error",error);
  }
}

$("#messageForm").onsubmit=async e=>{
  e.preventDefault();const message=$("#messageInput").value.trim();if(!message||!active)return;
  const story=storyForCharacter(active.id);if(!story)return;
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
    const rows=localStories.map(s=>({id:s.id,owner_id:currentUser.id,character_id:s.characterId,title:s.title||"Untitled story"}));
    const {error}=await supabaseClient.from("stories").upsert(rows,{onConflict:"id",ignoreDuplicates:true});if(error)throw error;
    const messageRows=localStories.flatMap(s=>(s.messages||[]).filter(m=>m.role==="user").map(m=>({story_id:s.id,sender_id:currentUser.id,role:"user",content:m.text||m.content||""}))).filter(m=>m.content);
    if(messageRows.length){const {error:messageError}=await supabaseClient.from("messages").insert(messageRows);if(messageError)throw messageError}
  }
  localStorage.setItem("dw_legacy_data_migrated","yes");
  localStorage.removeItem("dw_characters");localStorage.removeItem("dw_stories");
}
async function loadCloudData(){
  if(!currentUser||!supabaseClient)return;
  cloudReady=false;setAuthStatus("Loading your private characters and stories…");
  try{
    await migrateLocalData();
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
    cloudReady=true;render();setAuthStatus("Signed in. Your characters and stories are saved to your account.");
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
      const {data,error}=await supabaseClient.auth.signUp({email,password,options:{data:{display_name:displayName}}});if(error)throw error;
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
