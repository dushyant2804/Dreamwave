import React, { useEffect, useMemo, useState } from 'react';
import {
  Home, BookOpen, Users, Sun, Moon, Heart, Flame, ShieldCheck,
  Smile, Star, ArrowRight, Play, Plus, ChevronLeft, Settings,
  Sparkles, Cloud, Smartphone, MessageCircle, Check, X
} from 'lucide-react';
import { starterCharacters, openingChapter } from './data.js';

const STORE = 'after-hours-v1';
const DEVICE_KEY = 'after-hours-device-id-v1';
function getDeviceId() {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) { id = (globalThis.crypto?.randomUUID?.() || `device-${Date.now()}-${Math.random().toString(36).slice(2)}`); localStorage.setItem(DEVICE_KEY, id); }
  return id;
}
const initialState = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) || '{}');
    return {
      theme: saved.theme || 'dark',
      characters: saved.characters || starterCharacters,
      selectedId: saved.selectedId || 'riya',
      page: 'home',
      scene: saved.scene || 0,
      relationships: saved.relationships || {}, language: saved.language || 'hinglish', profanity: saved.profanity || 'medium',
      customName: '', customRole: 'New acquaintance',
      customTraits: 'Warm and witty', customBio: ''
    };
  } catch { return { theme:'dark', characters:starterCharacters, selectedId:'riya', page:'home', scene:0, relationships:{}, language:'hinglish', profanity:'medium' }; }
};

function App() {
  const [state, setState] = useState(initialState);
  const [lastChoice, setLastChoice] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [accountMode, setAccountMode] = useState('local');
  const [toast, setToast] = useState('');
  const [deviceId] = useState(() => getDeviceId());
  const [chatByCharacter, setChatByCharacter] = useState(() => { try { return JSON.parse(localStorage.getItem('after-hours-chat-v1') || '{}'); } catch { return {}; } });

  const update = (patch) => setState(s => ({ ...s, ...patch }));
  useEffect(() => {
    const { theme, characters, selectedId, scene, relationships, language, profanity } = state;
    localStorage.setItem(STORE, JSON.stringify({ theme, characters, selectedId, scene, relationships, language, profanity }));
    document.documentElement.dataset.theme = theme;
  }, [state.theme, state.characters, state.selectedId, state.scene, state.relationships, state.language, state.profanity]);
  useEffect(() => { localStorage.setItem('after-hours-chat-v1', JSON.stringify(chatByCharacter)); }, [chatByCharacter]);

  const selected = useMemo(
    () => state.characters.find(c => c.id === state.selectedId) || state.characters[0],
    [state.characters, state.selectedId]
  );
  const rel = state.relationships[selected?.id] || {
    chemistry: selected?.chemistry || 20, trust: selected?.trust || 20, affection: selected?.affection || 20
  };

  const notify = (msg) => { setToast(msg); window.setTimeout(() => setToast(''), 2200); };
  const chooseCharacter = (id) => { update({ selectedId:id, page:'profile', scene:0 }); setLastChoice(''); };
  const makeChoice = (choice) => {
    const next = { ...rel };
    Object.entries(choice.changes).forEach(([key, amount]) => next[key] = Math.min(100, (next[key] || 0) + amount));
    update({ relationships: { ...state.relationships, [selected.id]: next }, scene: Math.min(state.scene + 1, openingChapter.length) });
    setLastChoice(choice.text);
  };
  const resetStory = () => { update({ scene:0 }); setLastChoice(''); };

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => update({page:'home'})}>
          <span className="brand-name">After Hours <span>♡</span></span>
          <span className="brand-tag">PLAY · CONNECT · FALL IN LOVE</span>
        </button>
        <button className="icon-button" aria-label="Settings" onClick={() => setShowSettings(true)}><Settings size={20}/></button>
      </header>

      <nav className="tabs">
        {[['home','Home',Home],['stories','Stories',BookOpen],['characters','Characters',Users]].map(([id,label,Icon]) =>
          <button key={id} className={state.page===id?'tab active':'tab'} onClick={() => update({page:id})}>
            <Icon size={17}/><span>{label}</span>
          </button>
        )}
      </nav>

      <main>
        {state.page === 'home' && <HomePage selected={selected} rel={rel} characters={state.characters}
          onContinue={() => update({page:'stories'})} onChoose={chooseCharacter} onAll={() => update({page:'characters'})}/>}
        {state.page === 'characters' && <CharactersPage characters={state.characters} onChoose={chooseCharacter} onCreate={() => update({page:'create'})}/>}
        {state.page === 'profile' && <ProfilePage character={selected} rel={rel} onBack={() => update({page:'characters'})} onStory={() => update({page:'stories',scene:0})} onChat={() => update({page:'chat'})}/>}
        {state.page === 'create' && <CreatePage onBack={() => update({page:'characters'})} onCreate={c => {
          update({characters:[...state.characters,c], selectedId:c.id, page:'profile'});
          notify('Character created on this device');
        }}/>}
        {state.page === 'stories' && <StoryPage character={selected} scene={state.scene} rel={rel}
          lastChoice={lastChoice} onChoice={makeChoice} onReset={resetStory} onBack={() => update({page:'home'})}/>}
        {state.page === 'chat' && <ChatPage deviceId={deviceId} character={selected} language={state.language} profanity={state.profanity} messages={chatByCharacter[selected?.id] || []}
          onMessages={items => setChatByCharacter(old => ({...old, [selected.id]:items}))}
          onBack={() => update({page:'profile'})} onRelationship={delta => {
            const current = state.relationships[selected.id] || {chemistry:selected.chemistry||20,trust:selected.trust||20,affection:selected.affection||20};
            const next = {...current}; Object.entries(delta).forEach(([k,v]) => next[k] = Math.max(0,Math.min(100,(next[k]||0)+v)));
            update({relationships:{...state.relationships,[selected.id]:next}});
          }}/>}
      </main>

      <footer className="footer-note"><span>AFTER HOURS · MILESTONE 3 PREVIEW</span><span>Fictional adult characters · 18+</span></footer>

      {showSettings && <div className="modal-backdrop" onClick={() => setShowSettings(false)}>
        <section className="modal" onClick={e => e.stopPropagation()}>
          <div className="modal-head"><h2>Settings</h2><button className="icon-button" onClick={() => setShowSettings(false)}><X size={19}/></button></div>
          <p className="muted">Appearance</p>
          <div className="choice-row">
            <button className={state.theme==='dark'?'choice selected':'choice'} onClick={() => update({theme:'dark'})}><Moon size={16}/> Dark</button>
            <button className={state.theme==='light'?'choice selected':'choice'} onClick={() => update({theme:'light'})}><Sun size={16}/> Light</button>
          </div>
          <p className="muted">Conversation language</p>
          <select className="settings-select" value={state.language} onChange={e=>update({language:e.target.value})}><option value="english">English</option><option value="hinglish">Hinglish (Roman Hindi + English)</option><option value="dehati">Dehati Hinglish</option><option value="adaptive">Adapt to my language</option></select>
          <p className="muted">Profanity and slang</p>
          <select className="settings-select" value={state.profanity} onChange={e=>update({profanity:e.target.value})}><option value="low">Mild</option><option value="medium">Natural / occasional</option><option value="high">Strong adult language</option></select>
          <p className="muted">Account mode</p>
          <div className="choice-row">
            <button className={accountMode==='local'?'choice selected':'choice'} onClick={() => setAccountMode('local')}><Smartphone size={16}/> Local</button>
            <button className={accountMode==='cloud'?'choice selected':'choice'} onClick={() => {setAccountMode('cloud');notify('Cloud accounts will be enabled in a later milestone')}}><Cloud size={16}/> Cloud</button>
          </div>
          <p className="small muted">Your stories and chat history are saved on this device. AI replies need the optional backend and a provider key configured on the server. Never enter an API key in this screen.</p>
          <button className="primary full" onClick={() => setShowSettings(false)}>Done</button>
        </section>
      </div>}
      {toast && <div className="toast"><Check size={16}/>{toast}</div>}
    </div>
  );
}

function HomePage({selected,rel,characters,onContinue,onChoose,onAll}) {
  return <div className="page-stack">
    <section className="hero">
      <div className="hero-copy"><span className="eyebrow">YOUR NEXT CHAPTER AWAITS</span><h1>Some stories<br/>start after dark.</h1><p>Every choice leaves a mark. Every conversation opens a door.</p>
        <button className="primary" onClick={onContinue}><Play size={16} fill="currentColor"/> Continue story</button>
      </div>
      <div className="hero-art"><div className="hero-orb"/><div className="hero-caption"><span>FEATURED STORY</span><strong>A Midnight Text</strong><small>{selected?.name} is waiting for your reply...</small></div></div>
    </section>
    <section>
      <SectionTitle title="Your connection" subtitle={`Your story with ${selected?.name}`} />
      <div className="stats-grid">
        <Stat icon={Flame} label="Chemistry" value={rel.chemistry}/>
        <Stat icon={ShieldCheck} label="Trust" value={rel.trust}/>
        <Stat icon={Heart} label="Affection" value={rel.affection}/>
      </div>
    </section>
    <section>
      <SectionTitle title="Your characters" action="View all" onAction={onAll}/>
      <div className="character-strip">{characters.slice(0,4).map(c => <button className="mini-character" key={c.id} onClick={() => onChoose(c.id)}>
        <img src={c.image} alt="" /><strong>{c.name}</strong><small>{c.role}</small>
      </button>)}</div>
    </section>
    <section className="offline-banner"><Smartphone size={19}/><div><strong>Ready when you are</strong><small>Scripted stories and saved progress work offline.</small></div><span className="online-dot"/></section>
  </div>;
}

function SectionTitle({title,subtitle,action,onAction}) {
  return <div className="section-title"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action && <button className="text-action" onClick={onAction}>{action} <ArrowRight size={15}/></button>}</div>;
}
function Stat({icon:Icon,label,value}) {
  return <div className="stat-card"><div className="stat-label"><Icon size={15}/>{label}</div><strong>{value}%</strong><div className="meter"><i style={{width:`${value}%`}}/></div></div>;
}
function CharactersPage({characters,onChoose,onCreate}) {
  return <div className="page-stack"><SectionTitle title="Meet the characters" subtitle="Choose a story to step into."/>
    <div className="character-grid">{characters.map(c => <button className="character-card" key={c.id} onClick={() => onChoose(c.id)}>
      <img src={c.image} alt={`Portrait of fictional adult character ${c.name}`} /><div className="character-card-copy"><strong>{c.name}</strong><small>{c.role}</small><span>{c.traits}</span></div>
    </button>)}
      <button className="create-card" onClick={onCreate}><span><Plus size={27}/></span><strong>Create a character</strong><small>Build someone new</small></button>
    </div>
  </div>;
}
function ProfilePage({character,rel,onBack,onStory,onChat}) {
  if (!character) return null;
  return <div className="page-stack"><button className="back-link" onClick={onBack}><ChevronLeft size={17}/> All characters</button>
    <div className="profile-layout"><img className="profile-image" src={character.image} alt={`Fictional adult character ${character.name}`}/>
      <div className="profile-copy"><span className="eyebrow">CHARACTER PROFILE</span><h1>{character.name}</h1><p className="role">{character.role}</p><p>{character.bio}</p><div className="trait-pill">{character.traits}</div>
        <h3>Relationship</h3><Stat icon={Flame} label="Chemistry" value={rel.chemistry}/><Stat icon={ShieldCheck} label="Trust" value={rel.trust}/><Stat icon={Heart} label="Affection" value={rel.affection}/>
        <button className="primary full" onClick={onChat}><MessageCircle size={17}/> Start open chat</button><button className="choice full" onClick={onStory}><BookOpen size={16}/> Play scripted story</button>
      </div>
    </div>
  </div>;
}
function CreatePage({onBack,onCreate}) {
  const [name,setName] = useState(''); const [age,setAge] = useState('25');
  const [gender,setGender] = useState('woman'); const [role,setRole] = useState('New acquaintance');
  const [traits,setTraits] = useState('Warm and witty'); const [bio,setBio] = useState(''); const [routine,setRoutine] = useState('Has a busy day, personal hobbies and a social life outside the player.');
  const [face,setFace] = useState('oval'); const [skin,setSkin] = useState('medium');
  const [eyes,setEyes] = useState('brown'); const [hairStyle,setHairStyle] = useState('long wavy');
  const [hairColor,setHairColor] = useState('dark brown'); const [body,setBody] = useState('average');
  const [clothes,setClothes] = useState('casual'); const [language,setLanguage] = useState('hinglish');
  const [dialect,setDialect] = useState('balanced'); const [swearing,setSwearing] = useState('occasional');
  const [boundaries,setBoundaries] = useState('Respectful, consensual romance; gradual trust and intimacy.');
  const portrait = gender==='man' ? 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=900&q=85' : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=85';
  const submit = e => { e.preventDefault(); if(!name.trim() || !bio.trim() || Number(age)<18) return;
    const appearance={gender,age:Number(age),face,skin,eyes,hairStyle,hairColor,body,clothes};
    const visualDescription=`Photorealistic fictional adult ${gender}, age ${age}; ${face} face, ${skin} skin tone, ${eyes} eyes, ${hairStyle} ${hairColor} hair, ${body} body build, ${clothes} clothing. Keep the same identity consistently.`;
    onCreate({id:`custom-${Date.now()}`,name:name.trim(),age:Number(age),gender,role,traits,bio,appearance,visualDescription,language,dialect,swearing,boundaries,routine,storyTitle:'A New Beginning',chemistry:10,trust:10,affection:10,image:portrait});
  };
  return <div className="page-stack"><button className="back-link" onClick={onBack}><ChevronLeft size={17}/> Characters</button><SectionTitle title="Character Studio" subtitle="Build a realistic adult character, detail by detail."/>
    <form className="creator-layout" onSubmit={submit}>
      <aside className="creator-preview"><img src={portrait} alt="Realistic portrait preview"/><span className="eyebrow">PORTRAIT PREVIEW</span><h2>{name || 'Your character'}</h2><p>{gender==='man'?'Male':'Female'} · {age} years · {role}</p><small className="appearance-summary">{face} face · {skin} skin · {eyes} eyes · {hairStyle} {hairColor} hair · {body} build · {clothes} clothing</small><small>This is a starter portrait preview. Detailed settings below are saved as the character's visual specification; photorealistic AI image generation is a separate integration.</small></aside>
      <div className="creator-fields">
        <section className="form-card"><h3>Basic identity</h3>
          <label>Name<input value={name} onChange={e=>setName(e.target.value)} placeholder="Character name" maxLength={32}/></label>
          <div className="two-fields"><label>Age (18+)<input type="number" min="18" max="99" value={age} onChange={e=>setAge(e.target.value)}/></label><label>Gender<select value={gender} onChange={e=>setGender(e.target.value)}><option value="woman">Woman</option><option value="man">Man</option></select></label></div>
          <label>Role<select value={role} onChange={e=>setRole(e.target.value)}>{['New acquaintance','Old friend','College friend','Roommate','Neighbour','Colleague','Romantic interest'].map(x=><option key={x}>{x}</option>)}</select></label>
          <label>Personality<input value={traits} onChange={e=>setTraits(e.target.value)} maxLength={160}/></label>
          <label>Background<textarea value={bio} onChange={e=>setBio(e.target.value)} placeholder="Hometown, occupation, family, interests, history..." rows={4} maxLength={1000}/></label>
          <label>Daily routine and life outside the player<textarea value={routine} onChange={e=>setRoutine(e.target.value)} rows={3} maxLength={700}/></label>
        </section>
        <section className="form-card"><h3>Face and skin</h3>
          <div className="two-fields"><label>Face shape<select value={face} onChange={e=>setFace(e.target.value)}>{['oval','round','square','heart','diamond','oblong'].map(x=><option>{x}</option>)}</select></label><label>Skin tone<select value={skin} onChange={e=>setSkin(e.target.value)}>{['very fair','fair','light','medium','olive','tan','deep'].map(x=><option>{x}</option>)}</select></label></div>
          <label>Eye colour<select value={eyes} onChange={e=>setEyes(e.target.value)}>{['brown','dark brown','hazel','green','blue','grey','black'].map(x=><option>{x}</option>)}</select></label>
        </section>
        <section className="form-card"><h3>Hair and body</h3>
          <div className="two-fields"><label>Hair style<select value={hairStyle} onChange={e=>setHairStyle(e.target.value)}>{['short','medium','long straight','long wavy','curly','coily','buzz cut','ponytail','bun','braided'].map(x=><option>{x}</option>)}</select></label><label>Hair colour<select value={hairColor} onChange={e=>setHairColor(e.target.value)}>{['black','dark brown','brown','light brown','blonde','auburn','red','grey','silver'].map(x=><option>{x}</option>)}</select></label></div>
          <div className="two-fields"><label>Body build<select value={body} onChange={e=>setBody(e.target.value)}>{['slim','athletic','average','curvy','broad','muscular','plus-size'].map(x=><option>{x}</option>)}</select></label><label>Clothing style<select value={clothes} onChange={e=>setClothes(e.target.value)}>{['casual','traditional Indian','western','formal','party','sporty','streetwear','nightwear'].map(x=><option>{x}</option>)}</select></label></div>
        </section>
        <section className="form-card"><h3>Voice and behaviour</h3>
          <div className="two-fields"><label>Language<select value={language} onChange={e=>setLanguage(e.target.value)}><option value="english">English</option><option value="hinglish">Hinglish</option><option value="dehati">Dehati Hinglish</option><option value="adaptive">Adaptive</option></select></label><label>Dehati flavour<select value={dialect} onChange={e=>setDialect(e.target.value)}><option value="light">Light</option><option value="balanced">Balanced</option><option value="strong">Strong</option></select></label></div>
          <label>Swearing style<select value={swearing} onChange={e=>setSwearing(e.target.value)}><option value="low">Rare</option><option value="medium">Occasional</option><option value="high">Frequent adult slang</option></select></label>
          <label>Romance boundaries<textarea value={boundaries} onChange={e=>setBoundaries(e.target.value)} rows={2} maxLength={500}/></label>
        </section>
        <p className="small muted">All characters are fictional adults aged 18+. Romance is gradual and consensual; intimacy stays non-graphic, with no nude imagery.</p>
        <button className="primary full" disabled={!name.trim()||!bio.trim()||Number(age)<18}><Plus size={17}/> Save character</button>
      </div>
    </form>
  </div>;
}

function ChatPage({deviceId,character,language,profanity,messages,onMessages,onBack,onRelationship}) {
  const [draft,setDraft] = useState('');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [memories,setMemories] = useState([]);
  const [showMemories,setShowMemories] = useState(false);
  const endRef = React.useRef(null);
  useEffect(() => { endRef.current?.scrollIntoView({behavior:'smooth',block:'end'}); }, [messages,busy]);
  const loadMemories = async () => {
    try { const base = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'; const r = await fetch(`${base}/api/character-memories?device_id=${encodeURIComponent(deviceId)}&character_id=${encodeURIComponent(character.id)}`); if (r.ok) setMemories(await r.json()); } catch {}
  };
  useEffect(() => { setMemories([]); loadMemories(); }, [deviceId,character.id]);
  const send = async (event) => {
    event?.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    const next = [...messages, {role:'user',content:text,at:new Date().toISOString()}];
    onMessages(next); setDraft(''); setError(''); setBusy(true);
    try {
      const base = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';
      const response = await fetch(`${base}/api/chat`, {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({device_id:deviceId,user_turn_count:next.filter(m=>m.role==='user').length,language:character.language || language, profanity:character.swearing || profanity, character:{id:character.id,name:character.name,role:character.role,traits:character.traits,bio:character.bio,appearance:character.appearance,visual_description:character.visualDescription,boundaries:character.boundaries,dialect:character.dialect,daily_routine:character.routine},messages:next.slice(-20).map(m=>({role:m.role,content:m.content}))})
      });
      const data = await response.json().catch(()=>({}));
      if (!response.ok) throw new Error(data.detail || `AI service returned ${response.status}`);
      onMessages([...next,{role:'assistant',content:data.reply,at:new Date().toISOString()}]);
      onRelationship({chemistry:1,affection:1});
      await loadMemories();
    } catch (err) {
      setError(err.message.includes('Failed to fetch') ? 'Could not reach the AI server. Start the backend in Termux and check that it is running on port 8000.' : err.message);
    } finally { setBusy(false); }
  };
  return <div className="chat-page">
    <div className="chat-top"><button className="back-link" onClick={onBack}><ChevronLeft size={17}/> Profile</button><div className="chat-person"><img src={character.image} alt=""/><div><strong>{character.name}</strong><small>{character.traits} · Adult character · {character.language || language}</small></div><span className="online-dot"/></div></div>
    <div className="chat-intro"><Sparkles size={15}/> Open conversation <span>· Independent memory for {character.name}</span><button type="button" className="memory-toggle" onClick={()=>setShowMemories(v=>!v)}>Memory · {memories.length}</button></div>
    {showMemories && <section className="memory-panel"><div className="memory-panel-head"><strong>{character.name}'s memories</strong><span>Only this character sees these</span></div>{memories.length===0?<p className="muted">No long-term memories yet. As you chat, important preferences and shared moments may be saved here.</p>:memories.map(m=><div className="memory-item" key={m.id}><span>{m.type}</span><p>{m.content}</p><button type="button" onClick={async()=>{const base=import.meta.env.VITE_API_BASE_URL||'http://127.0.0.1:8000';await fetch(`${base}/api/character-memories/${m.id}?device_id=${encodeURIComponent(deviceId)}`,{method:'DELETE'});loadMemories();}}>Forget</button></div>)}</section>}
    <div className="chat-messages">
      {messages.length===0 && <div className="chat-empty"><div className="avatar-letter">{character.name?.[0]}</div><h2>It's just you and {character.name}.</h2><p>Say hello, ask anything, or pick up a conversation. Their replies will reflect their personality.</p><button className="suggestion" onClick={()=>setDraft(`Hey ${character.name}, how has your day been?`)}>“How has your day been?”</button></div>}
      {messages.map((m,i)=><div key={`${m.at||i}-${i}`} className={`bubble-row ${m.role==='user'?'mine':'theirs'}`}><div className="bubble">{m.content}</div></div>)}
      {busy && <div className="bubble-row theirs"><div className="bubble typing">{character.name} is thinking…</div></div>}
      <div ref={endRef}/>
    </div>
    {error && <div className="chat-error">{error}</div>}
    <form className="chat-composer" onSubmit={send}><textarea value={draft} onChange={e=>setDraft(e.target.value)} placeholder={`Message ${character.name}…`} rows={1} maxLength={2000} disabled={busy}/><button className="primary send-button" disabled={!draft.trim()||busy} aria-label="Send message"><ArrowRight size={18}/></button></form>
    <p className="chat-footnote">AI replies require an internet connection and a configured server-side provider key.</p>
  </div>;
}

function StoryPage({character,scene,rel,lastChoice,onChoice,onReset,onBack}) {
  const complete = scene >= openingChapter.length;
  const current = openingChapter[Math.min(scene,openingChapter.length-1)];
  return <div className="page-stack narrow"><button className="back-link" onClick={onBack}><ChevronLeft size={17}/> Home</button>
    <div className="story-cover"><div className="story-cover-glow"/><div><span className="eyebrow">CHAPTER ONE</span><h1>A Midnight<br/>Text</h1><p>A quiet night. An unexpected message.</p></div></div>
    <div className="story-status"><span>{character?.name || 'Riya'} · {current.location}</span><span>{complete?'Complete':`${scene+1} / ${openingChapter.length}`}</span></div>
    <div className="dialogue-card"><div className="speaker"><span className="avatar-letter">{character?.name?.[0] || 'R'}</span><div><strong>{character?.name || 'Riya'}</strong><small>Typing a message...</small></div></div>
      <p className="dialogue-text">{complete ? "That was a lovely conversation. Maybe tomorrow night will bring another chapter." : current.text}</p>
      {lastChoice && <div className="player-reply"><span>YOU</span>{lastChoice}</div>}
      {!complete ? <><p className="muted small">How will you respond?</p><div className="choice-list">{current.choices.map((c,i)=><button key={i} className="story-choice" onClick={()=>onChoice(c)}><span>{c.text}</span><ArrowRight size={16}/></button>)}</div></> :
        <div className="complete-panel"><Sparkles size={21}/><strong>Chapter complete</strong><p>Your choices shaped this conversation.</p><button className="primary full" onClick={onReset}>Replay chapter</button></div>}
    </div>
    <div className="stats-grid compact"><Stat icon={Flame} label="Chemistry" value={rel.chemistry}/><Stat icon={ShieldCheck} label="Trust" value={rel.trust}/><Stat icon={Heart} label="Affection" value={rel.affection}/></div>
  </div>;
}

export default App;
