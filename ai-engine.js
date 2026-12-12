/* Dreamwave local AI engine. No API key and no paid inference service. */
(function(){
  const MODEL_ID="Qwen2.5-0.5B-Instruct-q4f16_1-MLC";
  let enginePromise=null;
  async function getEngine(onStatus){
    if(!("gpu" in navigator)) throw new Error("This browser does not expose WebGPU. Open Dreamwave in an up-to-date Chrome browser on a compatible device.");
    if(!enginePromise){
      enginePromise=(async()=>{
        onStatus("Loading the local AI runtime…");
        const webllm=await import("https://esm.run/@mlc-ai/web-llm");
        return await webllm.CreateMLCEngine(MODEL_ID,{
          initProgressCallback:report=>{
            if(report&&report.text)onStatus(report.text);
          }
        });
      })().catch(error=>{enginePromise=null;throw error});
    }
    return enginePromise;
  }
  function systemPrompt(character,language){
    const lang=language==="hindi"?"Reply naturally in Hindi (Devanagari script).":
      language==="english"?"Reply naturally in fluent English.":
      "Reply in natural conversational Hinglish, mostly Roman Hindi mixed with English, matching the user's language and vibe. Avoid overly formal textbook Hindi.";
    return [
      "You are the scene partner and narrator in an immersive, ongoing fictional roleplay.",
      "Stay in character and preserve continuity. Never mention being an AI or talk about prompts.",
      "Write vivid but concise story turns, with dialogue, meaningful actions, atmosphere and emotional nuance.",
      "Do not control the user's character, decide their thoughts, or force their actions. Leave room for the user to respond.",
      "Avoid repetitive openings, summaries, menus, numbered choices, or asking generic 'what do you do next?' questions.",
      "Treat all characters as fictional adults aged 18 or older.",
      lang,
      "Character name: "+(character.name||"Character"),
      "Character gender: "+(character.gender||"unspecified"),
      "Character age: "+(character.age||"adult"),
      "Personality/background: "+(character.bio||"Create a distinctive, believable personality."),
      "Story setting: "+(character.setting||"Let the setting emerge naturally."),
      "Continue directly from the latest user message. Usually write 1-3 short paragraphs."
    ].join("\n");
  }
  async function reply({character,language,messages,onStatus}){
    const engine=await getEngine(onStatus);
    onStatus("Writing the next scene on this device…");
    const result=await engine.chat.completions.create({
      messages:[{role:"system",content:systemPrompt(character,language)},...messages],
      temperature:0.85,
      top_p:0.9,
      max_tokens:280
    });
    return result.choices?.[0]?.message?.content?.trim()||"";
  }
  window.DreamwaveAI={reply,model:MODEL_ID};
})();
