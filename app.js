const $=s=>document.querySelector(s);
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||"[]")}catch{return[]}};
const write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
let characters=read("dw_characters"),stories=read("dw_stories"),active=null;
const createDialog=$("#createDialog"),chatDialog=$("#chatDialog");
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
  e.preventDefault();const text=$("#messageInput").value.trim();if(!text||!active)return;
  const story=stories.find(x=>x.characterId===active.id);
  story.messages.push({role:"user",text,at:Date.now()});story.updated=new Date().toLocaleDateString();
  write("dw_stories",stories);$("#messageInput").value="";renderMessages(story);render();
};
$("#friendsBtn").onclick=()=>$("#friendsDialog").showModal();
$("#closeFriends").onclick=()=>$("#friendsDialog").close();
$("#profileBtn").onclick=()=>alert("Account sign-in will be added with the secure backend.");
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}));
render();