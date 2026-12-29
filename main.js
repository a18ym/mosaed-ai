import './style.css';

const state = { lang: 'ar', mode: 'chat', busy: false, messages: [] };
const t = {
 ar: { brand:'مساعد AI', sub:'رفيقك الذكي في الدراسة والبحث', greeting:'مرحباً بك 👋', headline:'ما الذي تريد إنجازه اليوم؟', intro:'اسأل، ابحث، تعلّم، وأنجز أعمالك الأكاديمية.', placeholder:'اكتب سؤالك أو موضوع بحثك هنا...', send:'إرسال', chat:'محادثة ذكية', research:'كتابة بحث', translate:'ترجمة', summarize:'تلخيص', explain:'شرح درس', sources:'مراجع علمية', quiz:'اختبار', new:'محادثة جديدة', history:'محادثاتك', note:'تحقق من المعلومات والمراجع قبل استخدامها أكاديمياً.', thinking:'يفكر الآن…', welcome:'أهلاً بك! أنا مساعدك الأكاديمي. كيف يمكنني مساعدتك؟', demo:'وضع تجريبي: اربط مفتاح API في الخادم لتفعيل الإجابات الذكية.', error:'تعذر الاتصال. تأكد من تشغيل الخادم وإعداد مفتاح API.', menu:'الخدمات الأكاديمية' },
 en: { brand:'Mosaed AI', sub:'Your study & research companion', greeting:'Welcome 👋', headline:'What would you like to work on?', intro:'Ask, research, learn, and get your academic work done.', placeholder:'Type your question or research topic...', send:'Send', chat:'AI Chat', research:'Research', translate:'Translate', summarize:'Summarize', explain:'Explain', sources:'References', quiz:'Quiz', new:'New chat', history:'Recent chats', note:'Verify information and references before academic use.', thinking:'Thinking…', welcome:'Hello! I’m your academic assistant. How can I help?', demo:'Demo mode: add an API key on the server to enable AI answers.', error:'Could not connect. Check the server and API key.', menu:'Academic tools' }
};
const modes = [
 ['chat','message-circle','محادثة ذكية','AI Chat','اسأل أي سؤال دراسي'],
 ['research','file-text','كتابة بحث','Research','أنشئ خطة أو مسودة بحث'],
 ['translate','languages','ترجمة','Translate','ترجم نصاً بين اللغتين'],
 ['summarize','file-search','تلخيص','Summarize','لخّص نصاً أو محاضرة'],
 ['explain','graduation-cap','شرح درس','Explain','اشرح مفهوماً خطوة بخطوة'],
 ['sources','book-open','مراجع علمية','References','اطلب كلمات مفتاحية ومصادر'],
 ['quiz','clipboard-list','اختبار','Quiz','أنشئ أسئلة للمراجعة']
];
const icon = n => ({'message-circle':'◉','file-text':'▤','languages':'文','file-search':'⌕','graduation-cap':'⌂','book-open':'▣','clipboard-list':'☷','paperclip':'＋','send':'➤','menu':'☰','sparkles':'✦','clock':'◷'}[n]||'•');
function render(){
 const x=t[state.lang], rtl=state.lang==='ar';
 document.documentElement.lang=state.lang; document.documentElement.dir=rtl?'rtl':'ltr';
 document.getElementById('app').innerHTML=`
 <div class="shell">
  <aside class="sidebar">
   <div class="brand"><div class="logo">✦</div><div><b>${x.brand}</b><small>${x.sub}</small></div></div>
   <button class="newchat" id="newChat">＋ ${x.new}</button>
   <div class="side-label">${x.menu}</div>
   <nav>${modes.map(m=>`<button class="navitem ${state.mode===m[0]?'active':''}" data-mode="${m[0]}"><span>${icon(m[1])}</span>${rtl?m[2]:m[3]}</button>`).join('')}</nav>
   <div class="side-bottom"><div class="plan"><span class="spark">✦</span><b>${rtl?'الخطة المجانية':'Free plan'}</b><small>${rtl?'نسخة تجريبية':'Starter preview'}</small></div><button class="lang" id="lang">${rtl?'English':'العربية'} ⇄</button></div>
  </aside>
  <main class="main">
   <header><button class="mobile-menu" id="mobileMenu">☰</button><div class="mobile-brand">${x.brand}</div><span class="online"><i></i>${rtl?'مساعدك الأكاديمي':'Academic assistant'}</span></header>
   <section class="content">
    <div class="welcome"><div class="eyebrow"><span>✦</span> ${rtl?'مساحة التعلّم الذكي':'SMART LEARNING SPACE'}</div><h1>${x.greeting}<br><em>${x.headline}</em></h1><p>${x.intro}</p></div>
    <div class="quick-grid">${modes.slice(1).map(m=>`<button class="quick" data-mode="${m[0]}"><span class="quick-icon">${icon(m[1])}</span><b>${rtl?m[2]:m[3]}</b><small>${m[4]}</small><span class="arrow">↗</span></button>`).join('')}</div>
    <div class="chat-area" id="chatArea">${state.messages.length?state.messages.map(m=>`<article class="bubble ${m.role}"><div class="avatar">${m.role==='assistant'?'✦':'أ'}</div><div class="bubble-text">${escapeHtml(m.content).replace(/\\n/g,'<br>')}</div></article>`).join(''):`<div class="empty"><div class="empty-mark">✦</div><b>${x.welcome}</b><small>${x.note}</small></div>`}</div>
    <form id="composer" class="composer"><textarea id="prompt" rows="1" placeholder="${x.placeholder}" required></textarea><button type="submit" aria-label="${x.send}" ${state.busy?'disabled':''}>➤</button></form>
    <div class="footnote">${x.note}</div>
   </section>
  </main>
 </div>`;
 document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{state.mode=b.dataset.mode;render();});
 document.getElementById('lang').onclick=()=>{state.lang=rtl?'en':'ar';render();};
 document.getElementById('newChat').onclick=()=>{state.messages=[];render();};
 document.getElementById('mobileMenu').onclick=()=>document.querySelector('.sidebar').classList.toggle('show');
 document.getElementById('composer').onsubmit=send;
}
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
async function send(e){
 e.preventDefault(); if(state.busy)return;
 const input=document.getElementById('prompt'), text=input.value.trim(); if(!text)return;
 state.messages.push({role:'user',content:text}); state.busy=true; render();
 const area=document.getElementById('chatArea'); area.scrollTop=area.scrollHeight;
 try{
  const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:state.messages,mode:state.mode,language:state.lang})});
  if(!response.ok)throw new Error('api');
  const data=await response.json(); state.messages.push({role:'assistant',content:data.answer||t[state.lang].error});
 }catch(err){state.messages.push({role:'assistant',content:t[state.lang].error+' '+t[state.lang].demo});}
 state.busy=false; render();
}
render();
if('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
