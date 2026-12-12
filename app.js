const $=s=>document.querySelector(s);
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||"[]")}catch{return[]}};
const write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
let characters=read("dw_characters"),stories=read("dw_stories"),active=null;
const createDialog=$("#createDialog"),chatDialog=$("#chatDialog"),authDialog=$("#authDialog");
let authMode="signup",currentUser=null;
let supabaseClient=null;
try{
  if(window.supabase&&window.DREAMWAVE_SUPABASE?.url&&window.DREAMWAVE_SUPABASE?.publishableKey){
    supabaseClient=window.supabase.createClient(window.DREAMWAVE_SUPABASE.url,window.DREAMWAVE_SUPABASE.publishableKey);
  }
}catch(error){console.error("Supabase setup error",error)}
function escapeHtml(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function render(){
  $("#characterCount").textContent=characters.length+" saved";
  $("#characters").innerHTML=characters.length?characters.map(c=>'<article class="character-card" data-id="'+c.id+'"><div class="orb">✧</div><h3>'+escapeHtml(c.name)+'</h3><p>'+escapeHtml(c.gender)+' · '+c.age+'</p><p>'+escapeHtml(c.setting||c.bio||"A new story awaits")+'</p></article>').join(""):'<div class="empty"><span>✧</span><p>Your next favourite character starts here.</p><small>Create one to begin your first story.</small></div>';
  $("#stories").innerHTML=stories.length?stories.slice().reverse().map(s=>'<div class="story-row" data-id="'+s.id+'"><strong>'+escapeHtml(s.title)+'</strong><p class="muted small">'+s.messages.length+' messages · '+escapeHtml(s.updated)+'</p></div>').join(""):'<p class="muted small">Your stories will appear here.</p>';
}
function renderMessages(story){
  $("#chatMessages").innerHTML=story.messages.length?story.messages.map(m=>'<div class="bubble '+(m.role==="user"?"mine":"")+'">'+escapeHtml(m.text)+'</div>').join(""):'<p class="muted small">Your story begins here. Write the first action or line of dialogue.</p>';
  $("#chatMessages").scrollTop=$("#chatMessages").scrollHeight;
}
function openChat(id){
  active=characters.find(c=>c.id===id);if(!active)return;
  let story=stories.find(s=>s.characterId===id);
  if(!story){story={id:crypto.randomUUID(),characterId:id,title:active.name+" — first chapter",messages:[],updated:new Date().toLocaleDateString()};stories.push(story);write("dw_stories",stories)}
  $("#chatName").textContent=active.name;renderMessages(story);chatDialog.showModal();
}
$("#createBtn").onclick=()=>createDialog.showModal();
$("#characterForm").onsubmit=e=>{
  e.preventDefault();const f=new FormData(e.currentTarget),age=Number(f.get("age"));
  if(age<18){alert("Characters must be adults aged 18 or older.");return}
  characters.push({id:crypto.randomUUID(),name:f.get("name").trim(),gender:f.get("gender"),age,bio:f.get("bio").trim(),setting:f.get("setting").trim()});
  write("dw_characters",characters);e.currentTarget.reset();createDialog.close();render();
};
$("#characters").onclick=e=>{const card=e.target.closest("[data-id]");if(card)openChat(card.dataset.id)};
$("#stories").onclick=e=>{const row=e.target.closest("[data-id]");if(row){const s=stories.find(x=>x.id===row.dataset.id);if(s)openChat(s.characterId)}};
$("#closeChat").onclick=()=>chatDialog.close();
$("#messageForm").onsubmit=e=>{
  e.preventDefault();const message=$("#messageInput").value.trim();if(!message||!active)return;
  const story=stories.find(x=>x.characterId===active.id);
  story.messages.push({role:"user",text:message,at:Date.now()});story.updated=new Date().toLocaleDateString();
  write("dw_stories",stories);$("#messageInput").value="";renderMessages(story);render();
};
$("#friendsBtn").onclick=()=>$("#friendsDialog").showModal();
$("#closeFriends").onclick=()=>$("#friendsDialog").close();

function setAuthStatus(message,isError=false){const el=$("#authStatus");el.textContent=message;el.classList.toggle("error",isError)}
function updateAuthUI(){
  const signedIn=!!currentUser;
  $("#profileBtn").textContent=signedIn?(currentUser.user_metadata?.display_name||currentUser.email||"D").trim().charAt(0).toUpperCase():"D";
  $("#profileBtn").title=signedIn?(currentUser.email||"Account"):"Sign in";
  $("#authTitle").textContent=signedIn?"Your account":(authMode==="signup"?"Create your account":"Welcome back");
  $("#displayNameLabel").classList.toggle("hidden",authMode!=="signup"||signedIn);
  $("#authSubmit").classList.toggle("hidden",signedIn);
  $("#authSwitch").classList.toggle("hidden",signedIn);
  $("#signOutBtn").classList.toggle("hidden",!signedIn);
  $("#authSwitch").textContent=authMode==="signup"?"Already have an account? Sign in":"New to Dreamwave? Create an account";
  $("#authSubmit").textContent=authMode==="signup"?"Create account":"Sign in";
  $("#authEmail").disabled=signedIn;$("#authPassword").classList.toggle("hidden",signedIn);
  if(signedIn){$("#authEmail").value=currentUser.email||"";$("#authPassword").value="";setAuthStatus("Signed in as "+(currentUser.email||"your account")+". Your account is ready.");}
  else{$("#authEmail").disabled=false;setAuthStatus(authMode==="signup"?"Create an account with your email. We'll send a verification link before your first sign-in.":"Sign in with your verified email and password.");}
}
$("#profileBtn").onclick=()=>{if(!supabaseClient){setAuthStatus("Supabase could not be loaded. Check your internet connection and refresh.",true)}updateAuthUI();authDialog.showModal()};
$("#closeAuth").onclick=()=>authDialog.close();
$("#authSwitch").onclick=()=>{authMode=authMode==="signup"?"login":"signup";$("#authPassword").value="";updateAuthUI()};
$("#authForm").onsubmit=async e=>{
  e.preventDefault();if(!supabaseClient){setAuthStatus("Connection unavailable. Refresh the page and try again.",true);return}
  const email=$("#authEmail").value.trim(),password=$("#authPassword").value;
  const button=$("#authSubmit");button.disabled=true;button.textContent="Please wait…";
  try{
    if(authMode==="signup"){
      const displayName=$("#displayName").value.trim();
      const {data,error}=await supabaseClient.auth.signUp({email,password,options:{data:{display_name:displayName}}});
      if(error)throw error;
      if(data.session){currentUser=data.user;updateAuthUI();setAuthStatus("Your account is created and you're signed in.");}
      else{setAuthStatus("Account created! Check your inbox for the verification email, then return here and sign in.");authMode="login";updateAuthUI();}
    }else{
      const {data,error}=await supabaseClient.auth.signInWithPassword({email,password});
      if(error)throw error;currentUser=data.user;updateAuthUI();setAuthStatus("You're signed in. Welcome to Dreamwave!");
    }
  }catch(error){setAuthStatus(error.message||"Something went wrong. Please try again.",true)}
  finally{button.disabled=false;updateAuthUI()}
};
$("#signOutBtn").onclick=async()=>{
  if(!supabaseClient)return;
  const {error}=await supabaseClient.auth.signOut();
  if(error){setAuthStatus(error.message,true);return}
  currentUser=null;authMode="login";updateAuthUI();setAuthStatus("You've signed out.");
};
async function initAuth(){
  if(!supabaseClient){$("#profileBtn").title="Account setup unavailable";return}
  const {data}=await supabaseClient.auth.getSession();currentUser=data.session?.user||null;updateAuthUI();
  supabaseClient.auth.onAuthStateChange((_event,session)=>{currentUser=session?.user||null;updateAuthUI()});
}
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}));
render();initAuth();