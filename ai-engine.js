/* Dreamwave cloud AI client. Inference runs securely in a Supabase Edge Function. */
(function(){
  async function reply({character,language,messages,onStatus}){
    const client=window.dreamwaveSupabase;
    if(!client)throw new Error("Dreamwave cloud connection is unavailable. Refresh the app and try again.");
    onStatus("Checking your Dreamwave account…");
    const {data:{session},error:sessionError}=await client.auth.getSession();
    if(sessionError)throw new Error(sessionError.message);
    if(!session)throw new Error("Please sign in to your Dreamwave account to use AI replies. Your saved local message is still here.");
    onStatus("Sending your scene to Dreamwave AI…");
    const {data,error}=await client.functions.invoke("dreamwave-reply",{
      body:{character,language,messages}
    });
    if(error){
      let detail=error.message||"Cloud AI request failed.";
      try{if(error.context&&typeof error.context.json==="function"){const body=await error.context.json();if(body&&body.error)detail=body.error;}}catch(_){}
      throw new Error(detail);
    }
    if(!data||typeof data.reply!=="string"||!data.reply.trim())throw new Error("The AI service returned an empty reply. Please try again.");
    return data.reply.trim();
  }
  window.DreamwaveAI={reply,model:"GroqCloud · GPT-OSS 120B"};
})();
