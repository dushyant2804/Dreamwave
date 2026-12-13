/* Dreamwave cloud AI client. Requests run through a private Supabase Edge Function. */
(function(){
  async function reply({character,language,messages,onStatus}){
    const client=window.dreamwaveSupabase;
    const config=window.DREAMWAVE_SUPABASE;
    if(!client||!config||!config.url||!config.publishableKey){
      throw new Error("Dreamwave cloud connection is unavailable. Refresh the app and try again.");
    }
    onStatus("Checking your Dreamwave account…");
    const {data,error:sessionError}=await client.auth.getSession();
    if(sessionError)throw new Error("Account session error: "+sessionError.message);
    const session=data&&data.session;
    if(!session||!session.access_token){
      throw new Error("Please sign in to your Dreamwave account before using AI replies.");
    }

    onStatus("Connecting to the Dreamwave AI server…");
    const endpoint=config.url.replace(/\\/$/,"")+"/functions/v1/dreamwave-reply";
    let response;
    try{
      response=await fetch(endpoint,{
        method:"POST",
        headers:{
          "Authorization":"Bearer "+session.access_token,
          "apikey":config.publishableKey,
          "Content-Type":"application/json"
        },
        body:JSON.stringify({character,language,messages})
      });
    }catch(networkError){
      throw new Error("Could not reach the Dreamwave AI server. Check your internet connection and confirm that the 'dreamwave-reply' Edge Function is deployed in your Supabase project. Browser detail: "+(networkError&&networkError.message||"Network/CORS request failed"));
    }

    let payload={};
    const responseText=await response.text();
    try{payload=responseText?JSON.parse(responseText):{}}catch(_){
      payload={error:responseText.slice(0,300)||"The server returned an unreadable response."};
    }
    if(!response.ok){
      const detail=payload.error||payload.message||("HTTP "+response.status);
      if(response.status===404)throw new Error("Supabase could not find the 'dreamwave-reply' Edge Function (HTTP 404). Deploy that function in Supabase, then try again.");
      if(response.status===401||response.status===403)throw new Error("The AI server rejected your session (HTTP "+response.status+"). Sign out and sign in again. "+detail);
      throw new Error("Dreamwave AI server error (HTTP "+response.status+"): "+detail);
    }
    if(!payload||typeof payload.reply!=="string"||!payload.reply.trim()){
      throw new Error("The AI server responded, but returned no reply. "+(payload.error||"Please try again."));
    }
    return payload.reply.trim();
  }
  window.DreamwaveAI={reply,model:"GroqCloud · GPT-OSS 120B"};
})();
