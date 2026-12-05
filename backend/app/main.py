import os
import json
from pathlib import Path
from dotenv import load_dotenv
import httpx
from pydantic import BaseModel, Field
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import select
from passlib.context import CryptContext
from .database import Base, engine, get_db
from .models import User, GameSave, CharacterMemory, CharacterLongTermMemory
from .schemas import RegisterRequest, LoginRequest, SaveRequest, MemoryCreate

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

Base.metadata.create_all(bind=engine)
app = FastAPI(title="After Hours API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost", "https://localhost", "capacitor://localhost"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")

@app.get("/api/health")
def health():
    return {"status": "ok", "app": "After Hours", "version": "0.1.0"}

@app.post("/api/auth/register")
def register(body: RegisterRequest, db: Session = Depends(get_db)):
    email = body.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(status_code=409, detail="An account with this email already exists")
    user = User(email=email, password_hash=pwd_context.hash(body.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    # Auth token/session issuance is intentionally deferred until production auth is implemented.
    return {"id": user.id, "email": user.email, "message": "Account created; secure login sessions are a later milestone."}

@app.post("/api/auth/login")
def login(body: LoginRequest, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email.lower()))
    if not user or not pwd_context.verify(body.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return {"id": user.id, "email": user.email, "message": "Credentials verified; session tokens are a later milestone."}

@app.post("/api/saves")
def create_save(body: SaveRequest, user_id: int, db: Session = Depends(get_db)):
    if not db.get(User, user_id):
        raise HTTPException(status_code=404, detail="Account not found")
    save = GameSave(user_id=user_id, save_name=body.save_name, payload_json=__import__("json").dumps(body.payload))
    db.add(save)
    db.commit()
    db.refresh(save)
    return {"id": save.id, "save_name": save.save_name}

@app.get("/api/saves")
def list_saves(user_id: int, db: Session = Depends(get_db)):
    rows = db.scalars(select(GameSave).where(GameSave.user_id == user_id).order_by(GameSave.updated_at.desc())).all()
    return [{"id": r.id, "save_name": r.save_name, "updated_at": r.updated_at.isoformat()} for r in rows]

@app.post("/api/memories")
def create_memory(body: MemoryCreate, user_id: int, db: Session = Depends(get_db)):
    if not db.get(User, user_id):
        raise HTTPException(status_code=404, detail="Account not found")
    memory = CharacterMemory(user_id=user_id, character_id=body.character_id,
                             memory_type=body.memory_type, content=body.content)
    db.add(memory)
    db.commit()
    db.refresh(memory)
    return {"id": memory.id, "message": "Memory stored"}

@app.get("/api/memories")
def list_memories(user_id: int, character_id: str, db: Session = Depends(get_db)):
    rows = db.scalars(select(CharacterMemory).where(
        CharacterMemory.user_id == user_id,
        CharacterMemory.character_id == character_id
    ).order_by(CharacterMemory.created_at.desc())).all()
    return [{"id": r.id, "type": r.memory_type, "content": r.content, "created_at": r.created_at.isoformat()} for r in rows]


class ChatCharacter(BaseModel):
    id: str = Field(min_length=1, max_length=80)
    name: str = Field(min_length=1, max_length=60)
    role: str = Field(default="Romantic interest", max_length=100)
    traits: str = Field(default="Warm and thoughtful", max_length=300)
    bio: str = Field(default="", max_length=1200)
    appearance: dict = Field(default_factory=dict)
    visual_description: str = Field(default="", max_length=1200)
    boundaries: str = Field(default="Respectful and consensual", max_length=500)
    dialect: str = Field(default="balanced", max_length=30)
    daily_routine: str = Field(default="", max_length=700)

class ChatMessage(BaseModel):
    role: str
    content: str = Field(min_length=1, max_length=2000)

class ChatRequest(BaseModel):
    character: ChatCharacter
    device_id: str = Field(min_length=8, max_length=80)
    language: str = Field(default="hinglish", max_length=30)
    profanity: str = Field(default="medium", max_length=30)
    user_turn_count: int = Field(default=0, ge=0, le=1000000)
    messages: list[ChatMessage] = Field(min_length=1, max_length=20)

@app.get("/api/character-memories")
def get_character_memories(device_id: str, character_id: str, db: Session = Depends(get_db)):
    if len(device_id) < 8 or len(device_id) > 80 or len(character_id) > 80:
        raise HTTPException(status_code=422, detail="Invalid device or character identifier")
    rows = db.scalars(select(CharacterLongTermMemory).where(
        CharacterLongTermMemory.device_id == device_id,
        CharacterLongTermMemory.character_id == character_id
    ).order_by(CharacterLongTermMemory.created_at.desc())).all()
    return [{"id": r.id, "type": r.memory_type, "content": r.content,
             "created_at": r.created_at.isoformat()} for r in rows]

@app.delete("/api/character-memories/{memory_id}")
def delete_character_memory(memory_id: int, device_id: str, db: Session = Depends(get_db)):
    row = db.scalar(select(CharacterLongTermMemory).where(
        CharacterLongTermMemory.id == memory_id,
        CharacterLongTermMemory.device_id == device_id
    ))
    if not row:
        raise HTTPException(status_code=404, detail="Memory not found")
    db.delete(row)
    db.commit()
    return {"deleted": True}

@app.post("/api/chat")
async def chat(body: ChatRequest, db: Session = Depends(get_db)):
    """Generate one character reply. Provider credentials stay on the backend."""
    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key:
        raise HTTPException(status_code=503, detail="AI is not configured yet. Add GROQ_API_KEY to the backend environment, then restart the server.")

    clean_messages = []
    for message in body.messages:
        if message.role not in ("user", "assistant"):
            raise HTTPException(status_code=422, detail="Message role must be user or assistant")
        clean_messages.append({"role": message.role, "content": message.content.strip()})
    if clean_messages[-1]["role"] != "user":
        raise HTTPException(status_code=422, detail="The latest message must be from the user")

    character = body.character
    saved_memories = db.scalars(select(CharacterLongTermMemory).where(
        CharacterLongTermMemory.device_id == body.device_id,
        CharacterLongTermMemory.character_id == character.id
    ).order_by(CharacterLongTermMemory.created_at.desc()).limit(30)).all()
    memory_context = "\n".join(f"- [{m.memory_type}] {m.content}" for m in reversed(saved_memories))
    language_guide = {
        "english": "Speak natural contemporary English.",
        "hinglish": "Speak natural Indian Hinglish in Roman script, mixing Hindi and English fluidly. Avoid stiff textbook translations.",
        "dehati": "Speak rustic, colloquial Dehati-flavoured Hinglish in Roman script. Use region-neutral rural idioms, earthy humour and casual phrasing without caricaturing a community.",
        "adaptive": "Match the player's latest language and script naturally; switch between English, Hindi and Hinglish as they do."
    }.get(body.language, "Speak natural Hinglish in Roman script.")
    profanity_guide = {
        "low": "Keep profanity rare and mild.",
        "medium": "Use occasional natural swearing, teasing and adult slang when the moment and personality call for it.",
        "high": "Stronger adult profanity and blunt colloquial slang are acceptable when contextually appropriate; do not make every sentence abusive."
    }.get(body.profanity, "Use occasional natural swearing.")
    appearance_context = json.dumps(character.appearance, ensure_ascii=False)[:1200]
    system_prompt = f"""You are {character.name}, a fictional adult character (18+) in the After Hours open-world romance game.
Character role: {character.role}
Personality: {character.traits}
Background: {character.bio}
Appearance notes (for continuity only): {appearance_context}
Visual identity description: {character.visual_description}
Character's stated boundaries: {character.boundaries}
Daily routine and life outside the player: {character.daily_routine}

LANGUAGE: {language_guide}
DIALECT INTENSITY: {character.dialect}
PROFANITY: {profanity_guide}

The game is open-ended: do not force chapters, quests or scripted objectives. Stay in character and speak naturally. Respond to what the player actually said; never narrate the player's thoughts, speech or actions. Keep replies engaging and usually concise (1-3 short paragraphs). Have your own opinions, preferences, daily life and plausible activities; mention them naturally rather than pretending to run continuously in the background. Let trust and affection develop gradually through consistent interactions. Characters may initiate a message only when the app explicitly schedules such an event; never claim you sent messages while the app was closed.

All characters are fictional adults aged 18 or older. Romance may include flirting, kissing, cuddling, passionate embraces, sensual tension and consensual adult intimacy described non-graphically or with a fade-to-black. Do not produce nude imagery or explicit sexual descriptions. Consent, comfort and boundaries matter; respect hesitation or refusal immediately. Profanity may appear naturally but do not use slurs or target protected groups. Never imply a real-world relationship or claim to be physically present. Never claim to remember details not present in supplied conversation history or the character memories below.

LONG-TERM MEMORIES ABOUT THIS PLAYER (only this character can access these):
{memory_context if memory_context else "No long-term memories saved yet."}
Use relevant memories naturally and sparingly. Never say you remember something if it is not listed here or in the recent messages."""
    model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
    endpoint = os.getenv("AI_API_URL", "https://api.groq.com/openai/v1/chat/completions")
    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            response = await client.post(endpoint, headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}, json={
                "model": model,
                "messages": [{"role": "system", "content": system_prompt}, *clean_messages],
                "temperature": 0.85,
                "max_tokens": 350
            })
        if response.status_code >= 400:
            detail = "The AI provider rejected the request. Check the provider key, model name and account limits."
            try:
                provider_error = response.json().get("error", {}).get("message")
                if provider_error:
                    detail = str(provider_error)[:500]
            except Exception:
                pass
            raise HTTPException(status_code=502, detail=detail)
        payload = response.json()
        reply = payload.get("choices", [{}])[0].get("message", {}).get("content", "")
        if not isinstance(reply, str) or not reply.strip():
            raise HTTPException(status_code=502, detail="The AI provider returned an empty reply. Please try again.")
        # Extract durable memories only every fourth user turn to limit extra provider calls.
        user_turns = body.user_turn_count or sum(1 for item in clean_messages if item["role"] == "user")
        new_memory_count = 0
        if user_turns and user_turns % 4 == 0:
            existing_text = "\n".join(f"- {m.content}" for m in saved_memories)
            extract_prompt = f"""Review this fictional roleplay conversation and extract at most 3 durable, useful facts for {character.name} to remember about the player or their shared history. Only save explicit facts, preferences, important plans/promises, or meaningful shared events. Do not save guesses, sensitive secrets, temporary details, or generic small talk. Avoid duplicates of existing memories. Return ONLY valid JSON in this shape: {{\"memories\":[{{\"type\":\"preference|fact|promise|event\",\"content\":\"short standalone memory\"}}]}}. If nothing qualifies, return {{\"memories\":[]}}.

Existing memories:
{existing_text or 'None'}

Recent conversation:
""" + "\n".join(f"{m['role']}: {m['content']}" for m in clean_messages[-12:])
            try:
                async with httpx.AsyncClient(timeout=25.0) as memory_client:
                    memory_response = await memory_client.post(endpoint,
                        headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                        json={"model": model, "messages":[{"role":"system","content":"You are a careful memory curator. Output JSON only."},{"role":"user","content":extract_prompt}],
                              "temperature":0.1,"max_tokens":250})
                if memory_response.status_code < 400:
                    memory_text = memory_response.json().get("choices", [{}])[0].get("message", {}).get("content", "")
                    parsed = json.loads(memory_text)
                    for item in parsed.get("memories", [])[:3]:
                        content = str(item.get("content", "")).strip()[:500]
                        kind = str(item.get("type", "fact")).strip().lower()
                        if not content or kind not in {"preference", "fact", "promise", "event"}:
                            continue
                        duplicate = any(m.content.casefold() == content.casefold() for m in saved_memories)
                        if not duplicate:
                            db.add(CharacterLongTermMemory(device_id=body.device_id, character_id=character.id,
                                memory_type=kind, content=content))
                            new_memory_count += 1
                    if new_memory_count:
                        db.commit()
                        # Keep each character's memory notebook compact.
                        all_rows = db.scalars(select(CharacterLongTermMemory).where(
                            CharacterLongTermMemory.device_id == body.device_id,
                            CharacterLongTermMemory.character_id == character.id
                        ).order_by(CharacterLongTermMemory.created_at.desc())).all()
                        for old_row in all_rows[40:]:
                            db.delete(old_row)
                        db.commit()
            except Exception:
                # A memory-extraction hiccup must never discard a successful chat reply.
                db.rollback()
        return {"reply": reply.strip(), "character_id": character.id, "model": model,
                "new_memories": new_memory_count}
    except httpx.TimeoutException:
        raise HTTPException(status_code=504, detail="The AI took too long to reply. Please try again.")
    except httpx.RequestError:
        raise HTTPException(status_code=502, detail="Could not connect to the AI provider. Check your internet connection.")
