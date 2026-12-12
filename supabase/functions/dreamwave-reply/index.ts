// Dreamwave server-side roleplay replies.
// The Groq API key is stored only as a Supabase Edge Function secret.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

function buildSystemPrompt(character: Record<string, unknown>, language: string) {
  const lang = language === "hindi"
    ? "Reply naturally in Hindi using Devanagari script."
    : language === "english"
    ? "Reply naturally in fluent, conversational English."
    : "Reply in natural conversational Hinglish, mostly Roman Hindi mixed with English. Match the user's language and vibe; avoid textbook Hindi.";
  return [
    "You are the scene partner and narrator in an immersive, ongoing fictional roleplay.",
    "Stay in character and preserve continuity. Never mention being an AI or discuss prompts.",
    "Write vivid, engaging, concise turns with dialogue, meaningful actions, atmosphere and emotional nuance.",
    "Do not control the user's character, decide their thoughts, or force their actions. Leave room for the user to respond.",
    "Avoid repetitive openings, summaries, menus, numbered choices, and generic questions.",
    "All characters are fictional adults aged 18 or older. Keep interactions consensual and respect boundaries.",
    "Character name: " + String(character.name || "Character"),
    "Character gender: " + String(character.gender || "unspecified"),
    "Character age: " + String(character.age || "adult"),
    "Personality/background: " + String(character.bio || "Create a distinctive, believable personality."),
    "Story setting: " + String(character.setting || "Let the setting emerge naturally."),
    lang,
    "Continue directly from the latest user message. Usually write 1-3 short paragraphs.",
  ].join("\n");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Use POST for AI replies." }, 405);

  try {
    const authorization = req.headers.get("Authorization") || "";
    if (!authorization.startsWith("Bearer ")) {
      return json({ error: "Please sign in to your Dreamwave account before chatting." }, 401);
    }

    // Verify the caller's Supabase session, even though the gateway also checks JWTs.
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const publishableKeys = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}");
    const anonKey = publishableKeys.default || Deno.env.get("SUPABASE_ANON_KEY");
    const groqKey = Deno.env.get("GROQ_API_KEY");
    if (!supabaseUrl || !anonKey) throw new Error("Supabase authentication is not configured for this function.");
    if (!groqKey) throw new Error("AI provider key is not configured yet. Add GROQ_API_KEY in Supabase Function Secrets.");

    const authResponse = await fetch(supabaseUrl + "/auth/v1/user", {
      headers: { "apikey": anonKey, "Authorization": authorization },
    });
    if (!authResponse.ok) return json({ error: "Your session has expired. Please sign in again." }, 401);

    const body = await req.json();
    const character = body?.character;
    const language = ["hinglish", "hindi", "english"].includes(body?.language) ? body.language : "hinglish";
    const inputMessages = Array.isArray(body?.messages) ? body.messages.slice(-14) : [];
    if (!character || typeof character !== "object" || !String(character.name || "").trim()) {
      return json({ error: "Character details are missing. Reopen the story and try again." }, 400);
    }
    if (Number(character.age) < 18) return json({ error: "Dreamwave roleplay characters must be adults aged 18 or older." }, 400);
    if (!inputMessages.length) return json({ error: "There is no conversation context yet. Send a message first." }, 400);

    const messages = inputMessages.map((m: Record<string, unknown>) => {
      const role = m.role === "assistant" ? "assistant" : "user";
      const content = String(m.content || "").slice(0, 6000);
      return { role, content };
    }).filter((m: { role: string; content: string }) => m.content.trim());

    const groqResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + groqKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-120b",
        messages: [
          { role: "system", content: buildSystemPrompt(character, language) },
          ...messages,
        ],
        max_completion_tokens: 450,
        temperature: 0.8,
        top_p: 0.9,
      }),
    });

    const result = await groqResponse.json();
    if (!groqResponse.ok) {
      const providerMessage = result?.error?.message || "The AI provider rejected the request.";
      if (groqResponse.status === 429) {
        return json({ error: "Dreamwave's free AI limit has been reached for now. Please wait a little and try again." }, 429);
      }
      console.error("Groq API error", groqResponse.status, providerMessage);
      return json({ error: "AI provider error: " + String(providerMessage).slice(0, 240) }, 502);
    }

    const reply = result?.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) {
      return json({ error: "The AI provider returned an empty response. Please try again." }, 502);
    }
    return json({ reply: reply.trim() });
  } catch (error) {
    console.error("Dreamwave reply function error", error);
    return json({ error: error instanceof Error ? error.message : "Unexpected AI service error." }, 500);
  }
});
