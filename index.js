import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import OpenAI from 'openai';
dotenv.config();
const app=express();
app.use(cors());
app.use(express.json({limit:'1mb'}));
const port=process.env.PORT||8787;
app.post('/api/chat',async(req,res)=>{
  try{
    const {messages=[],mode='chat',language='ar'}=req.body||{};
    if(!Array.isArray(messages)||messages.length>30) return res.status(400).json({error:'Invalid conversation'});
    if(!process.env.OPENAI_API_KEY) return res.status(503).json({error:'API key is not configured'});
    const client=new OpenAI({apiKey:process.env.OPENAI_API_KEY});
    const modeNames={chat:'answer academic questions',research:'help plan and draft academic research',translate:'translate accurately',summarize:'summarize provided material',explain:'explain academic concepts step by step',sources:'suggest search terms and verifiable scholarly references',quiz:'create study quizzes'};
    const system=`You are Mosaed AI, a careful academic study and research assistant. Respond in ${language==='ar'?'Arabic':'English'} unless the user asks otherwise. Current task: ${modeNames[mode]||modeNames.chat}. Be clear, educational, and structured. Never invent citations, authors, journal titles, DOIs, URLs, or publication details. If you cannot verify a reference, say so and provide search terms instead. Distinguish established facts from suggestions. Encourage academic integrity and original student work.`;
    const completion=await client.chat.completions.create({
      model:process.env.OPENAI_MODEL||'gpt-4o-mini',
      messages:[{role:'system',content:system},...messages.map(m=>({role:m.role==='assistant'?'assistant':'user',content:String(m.content||'').slice(0,12000)}))],
      temperature:0.4,
      max_tokens:1200
    });
    res.json({answer:completion.choices[0]?.message?.content||'No response'});
  }catch(err){console.error('chat error',err.message);res.status(500).json({error:'AI request failed'});}
});
app.get('/api/health',(_,res)=>res.json({ok:true,configured:Boolean(process.env.OPENAI_API_KEY)}));
app.listen(port,()=>console.log(`Mosaed AI API listening on ${port}`));
