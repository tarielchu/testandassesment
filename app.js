/* Online testing platform: pilot build (Supabase backend). */
{
/* ================= helpers ================= */
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const now=()=>Date.now();
const r2=x=>Math.round(x*100)/100;
const MON_KA=['იან','თებ','მარ','აპრ','მაი','ივნ','ივლ','აგვ','სექ','ოქტ','ნოე','დეკ'],p2=n=>String(n).padStart(2,'0');
const fmt=t=>{if(!t)return '—';const d=new Date(t),y=d.getFullYear()!==new Date().getFullYear()?' '+d.getFullYear():'';return `${d.getDate()} ${MON_KA[d.getMonth()]}${y}, ${p2(d.getHours())}:${p2(d.getMinutes())}`};
const fmtS=t=>{const d=new Date(t);return `${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`};
const lines=s=>String(s||'').split('\n').map(x=>x.trim()).filter(Boolean);
const rng=seed=>{let s=(seed%2147483646)+1;return()=>(s=s*16807%2147483647)/2147483647};
const shuffle=(a,r=Math.random)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const hash=str=>{let h=7;for(const c of String(str))h=(h*31+c.charCodeAt(0))%2147483000;return h+1};
const CODECH='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const genCode=()=>{const b=new Uint32Array(6);crypto.getRandomValues(b);let c='';for(let i=0;i<6;i++){c+=CODECH[b[i]%CODECH.length];if(i===2)c+='-'}return c};
/* rich text: question bodies and options may be HTML (formatting, colours, images); always sanitised before display */
const isHTML=s=>/<\/?(p|br|b|i|u|s|strong|em|span|div|img|ul|ol|li|font|sub|sup|h[1-6]|table|tbody|thead|tr|td|th|blockquote|mark)\b/i.test(String(s??''));
const decEnt=s=>{const t=document.createElement('textarea');t.innerHTML=s;return t.value};
const clean=h=>window.DOMPurify?DOMPurify.sanitize(String(h??''),{FORBID_TAGS:['style','script','form','input','button','textarea','select','iframe','object','embed','link','meta'],FORBID_ATTR:['id','class','name'],ALLOWED_URI_REGEXP:/^(?:https?:|data:image\/(?:png|jpe?g|gif|webp);)/i}):esc(toText(h));
const toText=h=>{if(!isHTML(h))return /&[a-z#0-9]+;/i.test(String(h??''))?decEnt(String(h)):String(h??'');const d=new DOMParser().parseFromString(String(h),'text/html');d.querySelectorAll('img').forEach(i=>i.replaceWith(' [სურათი] '));d.querySelectorAll('p,br,li,div').forEach(e=>e.append(' '));return d.body.textContent.replace(/\s+/g,' ').trim()};
const mathHTML=h=>h.split(/(<[^>]*>)/g).map(seg=>seg.startsWith('<')?seg:seg.replace(/\$([^$<]+)\$/g,(m,x)=>window.katex?katex.renderToString(decEnt(x),{throwOnError:false}):m)).join('');
const tex=s=>{s=String(s??'');if(isHTML(s))return `<span class="rich">${mathHTML(clean(s))}</span>`;return s.split(/(\$[^$]+\$)/g).map(p=>/^\$[^$]+\$$/.test(p)&&window.katex?katex.renderToString(p.slice(1,-1),{throwOnError:false}):esc(p)).join('')};
const blanks=t=>[...String(t).matchAll(/\[\[([^\]]+)\]\]/g)].map(m=>m[1].split('|').map(x=>x.trim()));
const plain=t=>toText(t).replace(/\[\[[^\]]*\]\]/g,'_____');
const isEmpty=a=>a==null||a===''||(Array.isArray(a)&&!a.length);
const localISO=d=>{const p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`};
const store={get:(k,d=null)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(_){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}},del:k=>{try{localStorage.removeItem(k)}catch(_){}}};
const download=(name,text,type='text/csv;charset=utf-8')=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+text],{type}));a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)};
const csvCell=v=>{v=String(v??'');return /[;"\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};

/* Georgian capitals (Mtavruli) for headings, nav and primary buttons, like mofacademy.ge */
const CAPSEL='h1,h2:not(.nc),.btn.pri,.cap';
const MT=s=>s.replace(/[ა-ჺჽ-ჿ]/g,c=>String.fromCharCode(c.charCodeAt(0)+0xBC0));
function caps(root){for(const el of root.querySelectorAll(CAPSEL)){const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode())if(!n.parentElement.closest('.katex'))n.nodeValue=MT(n.nodeValue)}}
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1){if(n.matches?.(CAPSEL))caps(n.parentElement||n);else caps(n)}}).observe(document.body,{childList:true,subtree:true});

/* ================= backend ================= */
const sb=window.supabase.createClient(CFG.url,CFG.anonKey,{auth:{persistSession:true,storageKey:'tp-staff-auth'}});
const ERR={code_not_found:'კოდი ვერ მოიძებნა. შეამოწმეთ და სცადეთ თავიდან.',not_published:'ეს ტესტი ჯერ არ არის გამოქვეყნებული.',attempts_used:'მცდელობების ლიმიტი ამოწურულია.',entry_window_closed:'შესვლის დრო ამოიწურა. დაუკავშირდით ორგანიზატორს.',too_early:'ტესტი ჯერ არ დაწყებულა.',closed:'ტესტი დასრულებულია.',time_over:'დრო ამოიწურა.',bad_token:'სესია ვერ მოიძებნა. შედით კოდით თავიდან.',forbidden:'ამ ქმედების უფლება არ გაქვთ.',bad_setup_code:'კოდი არასწორია.',score_out_of_range:'ქულა დასაშვებ ფარგლებს გარეთაა.',section_locked:'ეს სექცია დახურულია.',too_large:'ფაილი ძალიან დიდია.',user_not_found:'ამ ელფოსტით ჯერ არავინ დარეგისტრირებულა. ჯერ რეგისტრაცია უნდა გაიაროს.',cannot_demote_self:'საკუთარ როლს ვერ შეცვლით.',bad_role:'არასწორი როლი.',not_signed_in:'ჯერ შედით სისტემაში.'};
const errText=e=>{const m=String(e?.message||e||'');for(const k in ERR)if(m.includes(k))return ERR[k];if(/fetch|network|Failed/i.test(m))return 'ქსელის შეცდომა. შეამოწმეთ ინტერნეტი.';return m||'შეცდომა'};
const isNet=e=>/fetch|network|Failed|Load failed/i.test(String(e?.message||e));
async function rpc(fn,args){const {data,error}=await sb.rpc(fn,args);if(error)throw error;return data}
async function q(p){const {data,error}=await p;if(error)throw error;return data}

/* ================= dictionaries ================= */
const TYPES={info:'ინსტრუქცია / საერთო ტექსტი',single:'ერთი სწორი პასუხი',multi:'რამდენიმე სწორი პასუხი',tf:'სწორია / მცდარია',match:'შესაბამისობა',order:'თანმიმდევრობა',cloze:'გამოტოვებული სიტყვა',numeric:'რიცხვითი პასუხი',hotspot:'წერტილის მონიშვნა',short:'მოკლე პასუხი',essay:'ესე',file:'ფაილის ატვირთვა',code:'კოდის დაწერა'};
const MANUAL=new Set(['short','essay','file','code','info']);
const MODES={exam:'საგამოცდო',practice:'სავარჯიშო',adaptive:'ადაპტიური',section:'სექციური',survey:'გამოკითხვა'};
const STRICT=new Set(['exam','adaptive','section']);
const STAT={draft:'პროექტი',review:'რეცენზიაზე',published:'გამოქვეყნებული'};
const DIFF={1:'მარტივი',2:'საშუალო',3:'რთული'};
const ROLES={admin:'სუპერადმინი',author:'ტესტის ავტორი',proctor:'პროქტორი',grader:'შემფასებელი'};
const SIG={gaze:'მზერა ეკრანს გარეთ',head:'თავის მობრუნება',face:'სახე / ადამიანები კადრში',id:'იდენტობა',obj:'ობიექტი კადრში',voice:'საუბარი / ხმა',client:'კლიენტის მოვლენა'};
const W0={gaze:8,head:10,face:25,id:40,obj:20,voice:12,client:30};
const VIEWS={home:['მთავარი',['author','proctor','grader']],bank:['კითხვების ბანკი',['author']],tests:['ტესტები',['author']],sessions:['სესიები',[]],monitor:['მონიტორინგი',['proctor']],grading:['შეფასება',['grader']],results:['შედეგები',['grader']],admin:['აუდიტი და მომხმარებლები',[]]};
const canSee=(v,role)=>role==='admin'||VIEWS[v][1].includes(role);

/* ================= UI primitives ================= */
function modal(html,wide){$('#modal').innerHTML=`<div class="mb" data-a="mbg"><div class="box${wide?' wide':''}" role="dialog" aria-modal="true">${html}</div></div>`;const f=$('#modal .box input,#modal .box textarea,#modal .box select');f&&f.focus()}
const close=()=>{$('#modal').innerHTML=''};
let askCb=null;
function ask(title,text,yes,cb,danger){askCb=cb;modal(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="foot"><button class="btn" data-a="close">გაუქმება</button><button class="btn ${danger?'dark':'pri'}" data-a="askyes">${esc(yes)}</button></div>`)}
function toast(msg,undo){const el=document.createElement('div');el.className='tst';el.innerHTML=`<span>${esc(msg)}</span>${undo?'<button type="button">გაუქმება</button>':''}`;if(undo)el.querySelector('button').onclick=()=>{undo();el.remove()};$('#toast').append(el);setTimeout(()=>el.remove(),undo?7000:3800)}
const fail=e=>{console.error(e);toast(errText(e))};
const riskCls=(r,y=30,rd=70)=>r>=rd?'bad':r>=y?'warn':'ok';

/* ================= question model ================= */
/* "Edit form" shape (q.opts, q.ans, q.pairs...) <-> database row (body, payload, answer_key) */
function toRow(q){
 const r={type:q.type,topic:q.topic||'ზოგადი',difficulty:q.diff||2,points:q.type==='info'?0:q.pts,tags:q.tags||[],body:q.text,explanation:q.expl||'',payload:{},answer_key:{}};
 if('folder' in q)r.folder_id=q.folder||null;if('parent' in q)r.parent_id=q.parent||null;if('gpos' in q)r.group_pos=q.gpos||0;
 switch(q.type){
  case 'single':r.payload={options:q.opts};r.answer_key=q.ans==null?{}:{correct:q.ans};break;
  case 'multi':r.payload={options:q.opts};r.answer_key={correct:q.ans};break;
  case 'tf':r.answer_key={correct:!!q.ans};break;
  case 'match':r.payload={left:q.pairs.map(p=>p[0]),right:shuffle(q.pairs.map(p=>p[1]))};r.answer_key={correct:q.pairs.map(p=>p[1])};break;
  case 'order':{let s=shuffle(q.items);for(let i=0;i<5&&s.join('\u0001')===q.items.join('\u0001');i++)s=shuffle(q.items);r.payload={items:s};r.answer_key={correct:q.items};break}
  case 'cloze':{const bl=[],co=[];let i=0;r.body=q.text.replace(/\[\[([^\]]+)\]\]/g,(m,x)=>{const o=x.split('|').map(s=>s.trim());co.push(o[0]);bl.push(shuffle(o));return `[[#${i++}]]`});r.payload={blanks:bl};r.answer_key={correct:co};break}
  case 'numeric':r.answer_key={value:q.ans,tol:q.tol||0};break;
  case 'hotspot':r.answer_key={x:q.x,y:q.y,r:q.r};break;
  case 'short':case 'essay':r.answer_key={kw:q.kw||[]};break;
  case 'code':r.payload={fn:q.fn};r.answer_key={fn:q.fn,tests:q.tests};break;
 }
 return r;
}
function fromRow(r){
 const k=r.answer_key||{},p=r.payload||{};
 const q={id:r.id,type:r.type,topic:r.topic,diff:r.difficulty,pts:+r.points,tags:r.tags||[],text:r.body,expl:r.explanation||'',version:r.version,folder:r.folder_id||null,parent:r.parent_id||null,gpos:r.group_pos||0};
 switch(r.type){
  case 'single':q.opts=p.options||[];q.ans=k.correct??null;break;
  case 'multi':q.opts=p.options||[];q.ans=k.correct||[];break;
  case 'tf':q.ans=!!k.correct;break;
  case 'match':q.pairs=(p.left||[]).map((l,i)=>[l,(k.correct||[])[i]]);break;
  case 'order':q.items=k.correct||[];break;
  case 'cloze':q.text=String(r.body).replace(/\[\[#(\d+)\]\]/g,(m,i)=>{const c=(k.correct||[])[i],o=((p.blanks||[])[i]||[]).filter(x=>x!==c);return '[['+[c,...o].join('|')+']]'});break;
  case 'numeric':q.ans=k.value;q.tol=k.tol||0;break;
  case 'hotspot':q.x=k.x;q.y=k.y;q.r=k.r;break;
  case 'short':case 'essay':q.kw=k.kw||[];break;
  case 'code':q.fn=k.fn||p.fn;q.tests=k.tests||[];break;
 }
 return q;
}
const correctText=r=>{const k=r.answer_key||{},p=r.payload||{};switch(r.type){
 case 'single':return k.correct==null?'—':plain((p.options||[])[k.correct]);
 case 'multi':return (k.correct||[]).map(i=>plain(p.options[i])).join(', ');
 case 'tf':return k.correct?'სწორია':'მცდარია';
 case 'match':return (p.left||[]).map((l,i)=>l+' → '+k.correct[i]).join('; ');
 case 'order':return (k.correct||[]).join(' → ');
 case 'cloze':return (k.correct||[]).join(', ');
 case 'numeric':return k.value+(k.tol?' ± '+k.tol:'');
 case 'hotspot':return `(${k.x}, ${k.y})`;
 default:return 'ფასდება ხელით'}};

/* Renders a question as the participant sees it: q = {id,type,body,payload} */
function renderQ(q,a,o={}){
 const p=q.payload||{},nm='q-'+q.id+(o.pfx||''),dis=o.ro?' disabled':'',seedN=hash(q.id+(o.seed||'')),key=o.key;
 const D=`data-c="ans" data-q="${q.id}"`;
 const ord=n=>o.shuffle===false?[...Array(n).keys()]:shuffle([...Array(n).keys()],rng(seedN));
 let h=q.type==='cloze'?'':`<div class="qbody">${tex(q.body)}</div>`;
 switch(q.type){
  case 'single':case 'multi':{const multi=q.type==='multi',opts=p.options||[];
   h+=`<div class="opts">${ord(opts.length).map(i=>{const on=multi?(a||[]).includes(i):a===i;let cls='';if(key&&key.correct!=null){const ok=multi?key.correct.includes(i):key.correct===i;cls=ok?' good':on?' wrong':''}return `<label class="opt${cls}"><input type="${multi?'checkbox':'radio'}" name="${nm}" value="${i}" ${D} data-k="${q.type}"${on?' checked':''}${dis}><span>${tex(opts[i])}</span></label>`}).join('')}</div>`;
   if(multi)h='<p class="multi-note">ამ კითხვას აქვს ერთზე მეტი სწორი პასუხი. მონიშნეთ ყველა სწორი.</p>'+h;break}
  case 'info':break;
  case 'tf':h+=`<div class="opts">${[true,false].map(v=>`<label class="opt${key?(key.correct===v?' good':a===v?' wrong':''):''}"><input type="radio" name="${nm}" value="${v}" ${D} data-k="tf"${a===v?' checked':''}${dis}><span>${v?'სწორია':'მცდარია'}</span></label>`).join('')}</div>`;break;
  case 'match':h+=(p.left||[]).map((l,i)=>`<div class="mrow"><span>${tex(l)}</span><select ${D} data-k="match" data-i="${i}" aria-label="${esc(l)}"${dis}><option value="">— აირჩიეთ —</option>${(p.right||[]).map(x=>`<option${(a||[])[i]===x?' selected':''}>${esc(x)}</option>`).join('')}</select></div>`).join('');break;
  case 'order':{const cur=Array.isArray(a)&&a.length===(p.items||[]).length?a:(p.items||[]);h+=`<ol class="ord">${cur.map((x,i)=>`<li><span>${tex(x)}</span><button class="btn sm" data-a="ord" data-q="${q.id}" data-i="${i}" data-d="-1" aria-label="ზემოთ"${i===0||o.ro?' disabled':''}>↑</button><button class="btn sm" data-a="ord" data-q="${q.id}" data-i="${i}" data-d="1" aria-label="ქვემოთ"${i===cur.length-1||o.ro?' disabled':''}>↓</button></li>`).join('')}</ol><p class="hint" style="margin-top:6px">ისრებით დაალაგეთ სწორი თანმიმდევრობით</p>`;break}
  case 'cloze':h=`<div class="qbody cloze">${String(q.body).split(/(\[\[#\d+\]\])/g).map(part=>{const m=part.match(/^\[\[#(\d+)\]\]$/);if(!m)return tex(part);const i=+m[1];return `<select ${D} data-k="cloze" data-i="${i}" aria-label="გამოტოვება ${i+1}"${dis}><option value="">…</option>${((p.blanks||[])[i]||[]).map(x=>`<option${(a||[])[i]===x?' selected':''}>${esc(x)}</option>`).join('')}</select>`}).join('')}</div>`;break;
  case 'numeric':h+=`<p style="margin-top:12px"><input inputmode="decimal" ${D} data-k="text" value="${esc(a??'')}" placeholder="პასუხი" aria-label="პასუხი" style="width:12em"${dis}></p>`;break;
  case 'hotspot':{let g='';for(let i=-5;i<=5;i++){g+=`<line x1="${i}" y1="-5.5" x2="${i}" y2="5.5" stroke="currentColor" stroke-width="${i?0.02:0.06}" opacity="${i?0.35:0.9}"/><line x1="-5.5" y1="${i}" x2="5.5" y2="${i}" stroke="currentColor" stroke-width="${i?0.02:0.06}" opacity="${i?0.35:0.9}"/>`;if(i){g+=`<text x="${i}" y="0.45" font-size="0.32" text-anchor="middle" fill="currentColor">${i}</text><text x="-0.2" y="${-i+0.1}" font-size="0.32" text-anchor="end" fill="currentColor">${i}</text>`}}
   const mk=a&&a.x!=null?`<circle cx="${a.x}" cy="${-a.y}" r="0.22" fill="#0469b8"/><circle cx="${a.x}" cy="${-a.y}" r="0.4" fill="none" stroke="#0469b8" stroke-width="0.06"/>`:'';
   const tg=key&&key.x!=null?`<circle cx="${key.x}" cy="${-key.y}" r="${key.r}" fill="none" stroke="var(--ok)" stroke-width="0.08" stroke-dasharray="0.2 0.12"/>`:'';
   h+=`<svg class="hot" viewBox="-6 -6 12 12" ${o.ro?'':`data-a="hot" data-q="${q.id}"`} role="img" aria-label="საკოორდინატო სიბრტყე">${g}${tg}${mk}</svg><p class="hint" style="margin-top:6px">${a&&a.x!=null?`მონიშნულია: (${a.x}, ${a.y})`:'დააწკაპუნეთ სიბრტყეზე'}</p>`;break}
  case 'short':h+=`<p style="margin-top:12px"><input ${D} data-k="text" value="${esc(a??'')}" placeholder="თქვენი პასუხი" aria-label="პასუხი" style="width:100%"${dis}></p>`;break;
  case 'essay':{const wc=String(a||'').split(/\s+/).filter(Boolean).length;h+=`<textarea ${D} data-k="text" rows="8" aria-label="ესე" style="margin-top:12px;min-height:220px"${dis}>${esc(a??'')}</textarea><p class="hint" style="margin-top:4px"><span data-wc="${q.id}">${wc}</span> სიტყვა</p>`;break}
  case 'file':h+=`<p style="margin-top:12px"><input type="file" ${D} data-k="file" aria-label="ფაილი"${dis}></p><p class="hint">მაქსიმუმ 2 მბ</p>${a&&a.name?`<p class="hint">ატვირთულია: <b>${esc(a.name)}</b> (${Math.round(a.size/1024)} კბ)</p>`:''}`;break;
  case 'code':h+=`<textarea class="code" spellcheck="false" ${D} data-k="text" aria-label="კოდი" style="margin-top:12px"${dis}>${esc(a??`function ${p.fn||'solution'}(a, b) {\n  \n}`)}</textarea>`;break;
 }
 return h;
}

/* runs a code answer against the author's tests inside a worker (grader side) */
function runCode(key,src){return new Promise(res=>{
 let w;const body='onmessage=e=>{const d=e.data;try{const f=new Function(d.src+"\\nreturn typeof "+d.fn+"===\\"function\\"?"+d.fn+":null")();if(!f){postMessage({pass:0,err:"ფუნქცია "+d.fn+" ვერ მოიძებნა"});return}let p=0;for(const t of d.tests){try{if(JSON.stringify(f(...t[0]))===JSON.stringify(t[1]))p++}catch(_){}}postMessage({pass:p})}catch(err){postMessage({pass:0,err:String(err&&err.message||err)})}}';
 try{w=new Worker(URL.createObjectURL(new Blob([body],{type:'text/javascript'})))}catch(_){res({pass:0,err:'ვერ გაეშვა'});return}
 const to=setTimeout(()=>{w.terminate();res({pass:0,err:'დროის ლიმიტი (2 წმ)'})},2000);
 w.onmessage=e=>{clearTimeout(to);w.terminate();res(e.data)};w.onerror=()=>{clearTimeout(to);w.terminate();res({pass:0,err:'შეცდომა'})};
 w.postMessage({src:String(src||''),fn:key.fn,tests:key.tests||[]});
})}

/* ================= router ================= */
let VIEW='exam', ME=null; // ME = {user, role, name}
function route(){
 const h=location.hash.slice(1);
 if(h==='verify'){VIEW='verify'}
 else if(h==='staff'||VIEWS[h]){VIEW=ME&&ME.role?(VIEWS[h]&&canSee(h,ME.role)?h:Object.keys(VIEWS).find(v=>canSee(v,ME.role))):'staff'}
 else VIEW='exam';
 stopPolls();if(VIEW!=='monitor')monCleanup();
 nav();render();
}
/* line icons for the side menu and dashboard tiles (drawn for this app) */
const ICO={
 home:'<path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
 bank:'<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M10.5 11.5a1.5 1.5 0 1 1 2 1.4c-.4.2-.5.5-.5.9v.4"/><path d="M12 17h.01"/>',
 tests:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="M8.5 11l2 2 4-4"/><path d="M9 17h6"/>',
 sessions:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M7 14h3v3H7z"/>',
 monitor:'<rect x="2" y="6" width="14" height="12" rx="2"/><path d="M16 10l6-3v10l-6-3"/>',
 grading:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
 results:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
 admin:'<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.6c2.4.3 4.2 2 4.9 4.9"/>',
 menu:'<path d="M3 6h18M3 12h18M3 18h18"/>'};
const icon=(k,sz=20)=>`<svg class="ic" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k]||''}</svg>`;
function nav(){
 const staff=VIEW!=='exam'&&VIEW!=='verify',side=!!(staff&&ME&&ME.role);
 document.body.classList.toggle('has-side',side);document.body.classList.remove('side-open');
 $('#nav').innerHTML=side?`<p class="side-h">მენიუ</p>`+Object.keys(VIEWS).filter(v=>canSee(v,ME.role)).map(v=>`<a href="#${v}" class="${v===VIEW?'on':''}">${icon(v)}<span>${VIEWS[v][0]}</span></a>`).join(''):'';
 $('#who').innerHTML=staff&&ME?`<span class="avatar" aria-hidden="true">${esc([...(ME.name||ME.user.email||'?').trim()][0])}</span><span class="who-n">${esc(ME.name||ME.user.email)}${ME.role?`<small>${ROLES[ME.role]}</small>`:''}</span><button class="btn sm" data-a="logout">გასვლა</button>`:'';
}
async function render(){
 document.body.classList.toggle('kiosk',VIEW==='exam'&&P.stage==='run');
 const fns={home:vHome,exam:vExam,verify:vVerify,staff:vStaffLogin,bank:vBank,tests:vTests,sessions:vSessions,monitor:vMonitor,grading:vGrading,results:vResults,admin:vAdmin};
 try{const h=await fns[VIEW]();if(typeof h==='string')$('#app').innerHTML=h}catch(e){console.error(e);$('#app').innerHTML=`<div class="empty">ვერ ჩაიტვირთა: ${esc(errText(e))}<br><button class="btn" data-a="reload" style="margin-top:12px">თავიდან ცდა</button></div>`}
}
const polls=[];const stopPolls=()=>{while(polls.length)clearInterval(polls.pop())};

/* ================= PARTICIPANT ================= */
const P={stage:'code',code:'',info:null,token:store.get('tp-token'),st:null,qc:{},ans:{},cur:0,queue:store.get('tp-queue',[]),off:false,res:null,consent:false,cam:null,mic:null,camOk:false,ai:null,caps:{},lastEv:{},offset:0,fb:{},busy:false,agree:false,seenF:{}};
if(P.token)P.stage='resume';
const devId=store.get('tp-dev')||(()=>{const d=crypto.randomUUID();store.set('tp-dev',d);return d})();

async function vExam(){
 if(P.stage==='resume'){try{await loadState();P.stage=['done','terminated'].includes(P.st.status)?'done':'run';if(P.stage==='done')await finish(true);else{await loadQ(P.cur);if(STRICT.has(P.st.mode))await camStart(false)}}catch(e){if(isNet(e)){return `<div class="empty">ქსელთან კავშირი ვერ დამყარდა. <button class="btn" data-a="reload">თავიდან ცდა</button></div>`}store.del('tp-token');P.token=null;P.stage='code'}}
 if(P.stage==='code')return pCode();
 if(P.stage==='check')return pCheck();
 if(P.stage==='intro')return pIntro();
 if(P.stage==='run'){startRunLoops();return pRun()}
 if(P.stage==='start')return P.err?`<div class="empty">${esc(P.err)}<br><button class="btn" data-a="xout" style="margin-top:12px">უკან</button></div>`:'<p class="sub"><span class="spin"></span> ტესტი იხსნება…</p>';
 return pDone();
}
function pCode(){
 return `<section class="panel login"><h1>შესვლა ტესტზე</h1><p class="sub">შეიყვანეთ ერთჯერადი კოდი, რომელიც ორგანიზატორმა გამოგიგზავნათ.</p>
 <form data-f="code" style="margin-top:16px"><label class="f">წვდომის კოდი<input id="lc" class="mono" autocomplete="off" placeholder="XXX-XXX" style="font-size:22px;letter-spacing:.08em;text-transform:uppercase" value="${esc(P.code)}"></label>${P.err?`<p class="err">${esc(P.err)}</p>`:''}<button class="btn pri" type="submit" style="width:100%"${P.busy?' disabled':''}>${P.busy?'<span class="spin"></span>':'შესვლა'}</button></form>
 <p class="hint" style="margin-top:16px">გამოიყენეთ Chrome ან Edge კომპიუტერზე, კამერით და მიკროფონით. <a href="#verify">სერტიფიკატის შემოწმება</a> · <a href="#staff">პერსონალი</a></p></section>`;
}
async function codeLogin(code){
 P.code=String(code||'').trim().toUpperCase();P.err='';P.busy=true;render();
 try{
  const r=await rpc('participant_login',{p_code:P.code});
  if(r.error){P.err=ERR[r.error]||r.error;if(r.starts_at)P.err+=' დაწყება: '+fmt(r.starts_at)}
  else if(r.resume){P.token=r.resume;store.set('tp-token',P.token);P.stage='resume'}
  else{P.info=r;P.agree=false;P.seenF={};P.stage=r.strict?'check':r.instruction?'intro':'start';if(P.stage==='start'){P.busy=false;return startAttempt()}}
 }catch(e){P.err=errText(e)}
 P.busy=false;render();
}
const hasInstr=i=>!!(i&&i.instruction&&plain(i.instruction).trim()||/<img/i.test(i?.instruction||''));
function instrBox(i){return `<section class="panel instr"><h2>ინსტრუქცია</h2><div class="instr-body">${tex(i.instruction)}</div><label class="chk" style="margin-top:12px"><input type="checkbox" data-c="agree"${P.agree?' checked':''}> წავიკითხე ინსტრუქცია და ვეთანხმები</label></section>`}
function pIntro(){
 const i=P.info;
 return `<div style="max-width:820px;margin:0 auto"><h1>${esc(i.test)}</h1><p class="sub" style="margin-bottom:16px">${esc(i.participant)} · ${MODES[i.mode]}${i.minutes?` · ${i.minutes} წთ`:''}</p>
 ${instrBox(i)}<button class="btn pri" data-a="xstart" style="width:100%;margin-top:14px"${P.agree&&!P.busy?'':' disabled'}>${P.busy?'<span class="spin"></span>':'ტესტის დაწყება'}</button>${P.agree?'':'<p class="hint" style="margin-top:8px">დასაწყებად მონიშნეთ „ვეთანხმები“.</p>'}${P.err?`<p class="err">${esc(P.err)}</p>`:''}</div>`;
}
function pCheck(){
 const i=P.info, ext=window.screen&&'isExtended' in screen?screen.isExtended:null;
 const ready=P.consent&&P.camOk&&P.caps.face&&P.caps.doc&&(!hasInstr(i)||P.agree);
 const chk=[[!!document.documentElement.requestFullscreen,'სრული ეკრანის რეჟიმი ხელმისაწვდომია'],[ext===false||ext===null,ext===null?'მეორე მონიტორი: ბრაუზერი ვერ ამოწმებს — გამორთეთ ხელით':'მეორე მონიტორი არ არის მიერთებული'],[!navigator.webdriver,'ავტომატიზაცია არ ჩანს'],[navigator.onLine,'ინტერნეტ-კავშირი აქტიურია'],[P.camOk,P.camOk?'კამერა და მიკროფონი ჩართულია':'კამერა ჯერ არ არის ჩართული'],[P.ai===true?true:P.ai===false?false:null,P.ai===true?'სახის ამოცნობა მუშაობს':P.ai===false?'სახის ამოცნობა ვერ ჩაიტვირთა (ჩანაწერი მაინც გაიგზავნება)':P.camOk?'სახის ამოცნობის ჩატვირთვა…':'სახის ამოცნობა ჩაირთვება კამერასთან ერთად']];
 return `<h1>${esc(i.test)}: მზადება</h1><p class="sub" style="margin-bottom:16px">${esc(i.participant)} · ${MODES[i.mode]} · ${i.minutes} წთ${i.extra?` + ${i.extra} წთ დამატებითი`:''}</p>
 ${hasInstr(i)?instrBox(i):''}
 <div class="grid2"><div class="steps">
 <section class="panel"><h2>1. თანხმობა</h2><p>ტესტის განმავლობაში კამერა ყოველ ${CFG.frameEverySec} წამში ერთ კადრს უგზავნის ზედამხედველს (პროქტორს), ხოლო საეჭვო მომენტში (სახე არ ჩანს, კადრში ორი ადამიანია, ისმის საუბარი, დატოვეთ ფანჯარა) კადრი ინახება. ზედამხედველს შეუძლია ტესტის დროს ნახოს თქვენი კამერის პირდაპირი გამოსახულება და ხმა (ეკრანზე გამოჩნდება შესაბამისი ნიშანი). ხმა და ვიდეო არ იწერება — ინახება მხოლოდ ცალკეული კადრები. კომპიუტერი მხოლოდ ნიშნავს საეჭვო მომენტებს; გადაწყვეტილებას ყოველთვის ადამიანი იღებს. ჩანაწერები ინახება შეზღუდული ვადით და შემდეგ ავტომატურად იშლება. გაქვთ უფლება ნახოთ საკუთარი ჩანაწერი და გაასაჩივროთ გადაწყვეტილება.</p>
 <label class="chk"><input type="checkbox" data-c="consent"${P.consent?' checked':''}> წავიკითხე და ვეთანხმები</label>
 <p class="hint" style="margin:6px 0 0">არ ეთანხმებით? დაუკავშირდით ორგანიზატორს ადგილზე ჩაბარების შესათანხმებლად.</p></section>
 <section class="panel"><h2>2. კამერა და იდენტიფიკაცია</h2>
 ${P.camOk?`<video id="pv" class="video" autoplay muted playsinline></video><div class="row" style="margin-top:10px"><button class="btn" data-a="capface">${P.caps.face?'✓ სახე გადაღებულია':'სახის გადაღება'}</button><button class="btn" data-a="capdoc">${P.caps.doc?'✓ დოკუმენტი გადაღებულია':'პირადობის მოწმობის გადაღება'}</button></div><p class="hint" style="margin-top:8px">დოკუმენტის გადაღებისას დაიჭირეთ იგი კამერასთან ახლოს. კადრები ინახება ზედამხედველის მიერ შესამოწმებლად.</p>`:`<p class="sub">ბრაუზერი მოგთხოვთ კამერისა და მიკროფონის ნებართვას.</p><button class="btn pri" data-a="camon">კამერის ჩართვა</button>${P.camErr?`<p class="err">${esc(P.camErr)}</p>`:''}`}
 </section></div>
 <div class="steps"><section class="panel"><h2>3. სისტემის შემოწმება</h2><ul class="chk-list">${chk.map(([v,l])=>`<li><b style="color:${v===null?'var(--mute)':v?'var(--ok)':'var(--bad)'}">${v===null?'○':v?'✓':'✕'}</b><span>${l}</span></li>`).join('')}</ul></section>
 <section class="panel"><h2>წესები</h2><ul class="chk-list"><li><b>•</b><span>ტესტი გაიხსნება სრულ ეკრანზე. სხვა ფანჯარაზე გადასვლა, კოპირება, ჩასმა და სრული ეკრანიდან გასვლა ფიქსირდება.</span></li><li><b>•</b><span>პასუხები ავტომატურად ინახება. კავშირის გაწყვეტისას გააგრძელეთ — პასუხები გაიგზავნება აღდგენისას. გვერდის დახურვის შემთხვევაში შედით იმავე კოდით.</span></li><li><b>•</b><span>${i.mode==='section'?'სექციას აქვს საკუთარი დრო; წინა სექციაში დაბრუნება შეუძლებელია.':i.mode==='adaptive'?'შემდეგი კითხვის სირთულე წინა პასუხზეა დამოკიდებული; უკან დაბრუნება შეუძლებელია.':'შეგიძლიათ კითხვებს შორის გადაადგილება და მონიშვნა.'}</span></li></ul>
 <button class="btn pri" data-a="xstart" style="width:100%;margin-top:14px"${ready&&!P.busy?'':' disabled'}>${P.busy?'<span class="spin"></span>':'ტესტის დაწყება'}</button>${ready?'':'<p class="hint" style="margin-top:8px">საჭიროა თანხმობა'+(hasInstr(i)?', ინსტრუქციაზე „ვეთანხმები“':'')+', ჩართული კამერა, სახისა და დოკუმენტის გადაღება</p>'}${P.err?`<p class="err">${esc(P.err)}</p>`:''}</section></div></div>`;
}
/* ---------- camera, microphone, face detection ---------- */
async function camStart(fromClick){
 if(P.cam){attachVideo();return true}
 try{
  P.cam=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480,facingMode:'user'},audio:true});
  P.camOk=true;P.camErr='';
  if(!document.querySelector('.selfcam')){const d=document.createElement('div');d.className='selfcam no-print';d.innerHTML='<video autoplay muted playsinline></video><span>● კამერა</span>';document.body.append(d)}
  attachVideo();
  micStart();
  if(P.ai===null||P.ai===undefined){P.ai=null;aiLoad().then(ok=>{P.ai=ok;if(P.stage==='check')render()})}
  return true;
 }catch(e){P.camOk=false;P.camErr='კამერაზე წვდომა ვერ მოხერხდა: '+(e.name==='NotAllowedError'?'ნებართვა არ მოგვეცა. დაუშვით კამერა ბრაუზერის მისამართის ზოლში.':e.name==='NotFoundError'?'კამერა ან მიკროფონი ვერ მოიძებნა. შეაერთეთ და სცადეთ თავიდან.':e.name==='NotReadableError'?'კამერა სხვა პროგრამას უკავია (Zoom, Teams…). დახურეთ და სცადეთ თავიდან.':e.message);if(fromClick)render();return false}
}
function attachVideo(){for(const v of document.querySelectorAll('#pv,.selfcam video'))if(v.srcObject!==P.cam)v.srcObject=P.cam;const sc=document.querySelector('.selfcam');if(sc)sc.style.display=P.stage==='check'?'none':'block'}
function frame(w=320){const v=document.querySelector('.selfcam video');if(!v||!v.videoWidth)return null;const c=document.createElement('canvas');c.width=w;c.height=Math.round(w*v.videoHeight/v.videoWidth);c.getContext('2d').drawImage(v,0,0,c.width,c.height);return c.toDataURL('image/jpeg',0.6)}
async function aiLoad(){
 try{
  const v=await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
  const fs=await v.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
  P.det=await v.FaceDetector.createFromOptions(fs,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite',delegate:'CPU'},runningMode:'VIDEO',minDetectionConfidence:0.5});
  return true;
 }catch(e){console.warn('face detection unavailable',e);return false}
}
const AI={none:0,multi:0,turn:0,loud:0};
function aiTick(){
 if(!P.det||P.stage!=='run'||P.st?.status!=='run')return;
 const v=document.querySelector('.selfcam video');if(!v||!v.videoWidth)return;
 let r;try{r=P.det.detectForVideo(v,performance.now())}catch(_){return}
 const d=r.detections||[];
 AI.none=d.length===0?AI.none+1:0;AI.multi=d.length>1?AI.multi+1:0;
 let turned=false;if(d.length===1&&d[0].keypoints?.length>=3){const [re,le,no]=d[0].keypoints;const mx=(re.x+le.x)/2,ed=Math.abs(re.x-le.x)||0.01;turned=Math.abs(no.x-mx)/ed>0.45}
 AI.turn=turned?AI.turn+1:0;
 if(AI.none===4)signal('face','სახე არ ჩანს კადრში');
 if(AI.multi===2)signal('face','კადრში 2 ან მეტი ადამიანია');
 if(AI.turn===4)signal('head','თავი დიდხანს მობრუნებულია გვერდზე');
}
function micStart(){
 try{const ac=new (window.AudioContext||window.webkitAudioContext)(),src=ac.createMediaStreamSource(P.cam),an=ac.createAnalyser();an.fftSize=1024;src.connect(an);P.mic={ac,an,buf:new Float32Array(1024)}}catch(_){P.mic=null}
}
function micTick(){
 if(!P.mic||P.stage!=='run'||P.st?.status!=='run')return;
 try{P.mic.ac.state==='suspended'&&P.mic.ac.resume()}catch(_){}
 P.mic.an.getFloatTimeDomainData(P.mic.buf);let s=0;for(const x of P.mic.buf)s+=x*x;const rms=Math.sqrt(s/P.mic.buf.length);
 AI.loud=rms>0.05?AI.loud+1:0;if(AI.loud===6)signal('voice','ისმის საუბარი ან ხმა');
}
/* every signal: event on the server + a kept frame; repeated signals are spaced out */
async function signal(kind,txt){
 if(!P.token||P.stage!=='run'||P.st?.status!=='run'||!STRICT.has(P.st.mode))return;
 const k=kind+txt;if(now()-(P.lastEv[k]||0)<(kind==='client'?3000:30000))return;P.lastEv[k]=now();
 P.flash={txt,t:now()};const b=$('#xflash');if(b){b.textContent='დაფიქსირდა: '+txt+'. ინფორმაცია გადაეცა ზედამხედველს.';b.style.display='flex'}
 try{await rpc('participant_event',{p_token:P.token,p_kind:kind,p_detail:txt});const f=frame(480);if(f)await rpc('participant_frame',{p_token:P.token,p_img:f,p_keep:true})}catch(_){}
}
/* ---------- attempt ---------- */
async function startAttempt(){
 P.busy=true;P.err='';render();
 try{
  const strict=P.info.strict;
  if(strict){try{await document.documentElement.requestFullscreen?.()}catch(_){}}
  P.token=await rpc('participant_start',{p_code:P.code,p_device:devId});store.set('tp-token',P.token);
  if(strict){for(const k of ['face','doc'])if(P.caps[k])await rpc('participant_frame',{p_token:P.token,p_img:P.caps[k],p_keep:true}).catch(()=>{});await rpc('participant_event',{p_token:P.token,p_kind:'id',p_detail:'საწყისი კადრები: სახე და დოკუმენტი (შესადარებლად)'}).catch(()=>{})}
  await loadState();P.cur=0;P.qc={};await loadQ(0);P.stage='run';
 }catch(e){P.err=errText(e)}
 P.busy=false;render();
}
async function loadState(){
 const t0=now();P.st=await rpc('participant_state',{p_token:P.token});P.offset=Date.parse(P.st.server_now)-(t0+now())/2;
 P.answered=new Set(P.st.answered);
 if(P.st.mode==='section'){const sec=P.st.sections[P.st.section]||[];const i=P.st.question_ids.indexOf(sec[0]);if(P.cur<i||P.cur>=i+sec.length)P.cur=Math.max(0,i)}
 if(P.st.mode==='adaptive')P.cur=P.st.count-1;
}
async function loadQ(i){
 if(P.qc[i])return P.qc[i];
 const qq=await rpc('participant_question',{p_token:P.token,p_index:i});P.qc[i]=qq;
 if(P.ans[qq.id]===undefined)P.ans[qq.id]=qq.answer;
 for(const it of P.queue)if(it.q===qq.id)P.ans[qq.id]=it.v;
 return qq;
}
const visibleIdx=()=>{const st=P.st;if(st.mode==='section'){const sec=st.sections[st.section]||[];return sec.map(id=>st.question_ids.indexOf(id))}return [...Array(st.count).keys()]};
function pRun(){
 const st=P.st, q=P.qc[P.cur]; if(!q)return '<p class="sub"><span class="spin"></span> იტვირთება…</p>';
 const idx=visibleIdx(), pos=idx.indexOf(P.cur), last=pos===idx.length-1, strict=STRICT.has(st.mode);
 const wm=Array(40).fill((st.pid+' · '+st.name+'      ').repeat(6)).join('\n');
 const chatN=st.chat.filter(m=>m.p).length, fb=P.fb[q.id];
 const adDone=st.mode==='adaptive'&&st.count>=st.target;
 const infoS=new Set(st.info_ids||[]),isInfo=q.type==='info'||infoS.has(q.id);
 const num={};let nn=0;for(const i of idx){const qid=st.question_ids[i];if(!infoS.has(qid))num[i]=++nn}
 const total=st.mode==='adaptive'?st.target:nn;
 const locked=strict&&st.status==='run'&&document.fullscreenEnabled&&!document.fullscreenElement&&!st.unlocked;
 let fin='';if(q.folder&&q.folder.instruction){const open=!P.seenF[q.folder.id];P.seenF[q.folder.id]=1;fin=`<details class="finstr"${open?' open':''}><summary>ინსტრუქცია: ${esc(q.folder.name)}</summary><div>${tex(q.folder.instruction)}</div></details>`}
 const ctx=q.parent?`<details class="pctx" open><summary>${q.parent.type==='info'?'საერთო ინსტრუქცია / ტექსტი':'ძირითადი კითხვა'}</summary><div>${tex(q.parent.body)}</div></details>`:'';
 return `${st.warning?`<div class="banner warn"><span><b>ზედამხედველი:</b> ${esc(st.warning)}</span><button class="btn sm" data-a="wok">გასაგებია</button></div>`:''}
 <div class="banner bad" id="xflash" style="display:${P.flash&&now()-P.flash.t<6000?'flex':'none'}">${P.flash?'დაფიქსირდა: '+esc(P.flash.txt)+'. ინფორმაცია გადაეცა ზედამხედველს.':''}</div>
 ${locked?`<div class="lock"><div class="panel"><h2>ტესტი დაბლოკილია</h2><p>თქვენ გახვედით სრული ეკრანიდან. ეს დაფიქსირდა და ეცნობა ზედამხედველს. გასაგრძელებლად დაბრუნდით სრულ ეკრანზე.</p><button class="btn pri" data-a="fs" style="width:100%">სრულ ეკრანზე დაბრუნება</button>${st.has_exit_code?`<p class="hint" style="margin:14px 0 6px">ან შეიყვანეთ ადმინისტრატორის მიერ მოცემული კოდი, რომ გააგრძელოთ სრული ეკრანის გარეშე:</p><div class="row"><input id="xunl" class="mono" autocomplete="off" placeholder="კოდი"><button class="btn" data-a="xunlock">დადასტურება</button></div>`:''}</div></div>`:''}
 ${strict&&!document.fullscreenElement&&!locked&&!st.unlocked?'<div class="banner info"><span>ტესტი უნდა მიმდინარეობდეს სრულ ეკრანზე.</span><button class="btn sm pri" data-a="fs">სრულ ეკრანზე დაბრუნება</button></div>':''}
 <div class="xbar"><div style="flex:1 1 14em"><b>${esc(st.test)}</b><div class="sub" style="font-size:13px">${esc(st.name)} · ${MODES[st.mode]}${st.mode==='section'?` · სექცია ${st.section+1}/${st.sections.length}`:''}</div></div>
 <span class="pill ${P.off?'off':''}" id="xsave">${P.queue.length?`${P.queue.length} პასუხი იგზავნება…`:'ყველა პასუხი შენახულია'}</span>
 <button class="btn sm" data-a="xchat">ჩატი${chatN?` <span class="badge">${chatN}</span>`:''}</button>
 ${st.deadline?`<span class="timer" id="xtimer">--:--</span>`:''}<button class="btn pri" data-a="xsubmit">დასრულება</button></div>
 <div class="xwrap"><nav class="xnav" aria-label="კითხვები">${idx.map((i,n)=>{const qid=st.question_ids[i];return `<button class="${infoS.has(qid)?'i':P.answered.has(qid)?'a':''}${i===P.cur?' c':''}${(P.flags||[]).includes(qid)?' fl':''}" data-a="xgo" data-i="${i}"${st.mode==='adaptive'&&i!==P.cur?' disabled':''} aria-label="${infoS.has(qid)?'ინსტრუქცია':'კითხვა '+num[i]}">${infoS.has(qid)?'ℹ':num[i]}</button>`}).join('')}${st.mode==='adaptive'?Array(Math.max(0,st.target-st.count)).fill('<button disabled>·</button>').join(''):''}</nav>
 <section class="xq">${strict?`<div class="wm" aria-hidden="true">${esc(wm)}</div>`:''}
 ${st.status==='paused'?'<div class="over"><div><h2>ტესტი შეჩერებულია ზედამხედველის მიერ</h2><p class="sub">დრო გაჩერებულია. დაელოდეთ ან მიწერეთ ჩატში.</p></div></div>':''}
 <div class="qwrap">${fin}${ctx}<div class="qmeta" style="margin-bottom:10px">${isInfo?'<span><b>ინსტრუქცია</b></span>':`<span>კითხვა ${st.mode==='adaptive'?pos+1:num[P.cur]} / ${total}</span><span class="chip">${TYPES[q.type]}</span><span>${q.points} ქულა</span>`}</div>
 ${renderQ(q,P.ans[q.id],{seed:P.token,ro:locked||!!fb||st.status!=='run',key:fb?.key})}
 ${fb?`<div class="fb ${fb.ok?'ok':'no'}"><b>${fb.ok?'სწორია':'არასწორია'}</b>${fb.explanation?'<br>'+tex(fb.explanation):''}</div>`:''}
 <div class="xfoot"><div class="acts">${st.mode==='adaptive'||st.mode==='section'?'':`<button class="btn" data-a="xprev"${pos<=0?' disabled':''}>← წინა</button>`}${st.mode==='adaptive'?'':`<button class="btn" data-a="xflag">${(P.flags||[]).includes(q.id)?'მონიშვნის მოხსნა':'მონიშვნა გადასახედად'}</button>`}</div>
 <div class="acts">${st.mode==='practice'&&!fb&&!isInfo&&!MANUAL.has(q.type)?'<button class="btn dark" data-a="xcheck">პასუხის შემოწმება</button>':''}
 ${st.mode==='adaptive'?(adDone?'':'<button class="btn pri" data-a="xadnext">შემდეგი →</button>'):last?(st.mode==='section'&&st.section<st.sections.length-1?'<button class="btn pri" data-a="xsecnext">შემდეგი სექცია →</button>':''):'<button class="btn pri" data-a="xnext">შემდეგი →</button>'}</div></div></div></section></div>`;
}
let runLoops=false;
function startRunLoops(){
 if(runLoops)return;runLoops=true;
 setInterval(()=>{if(P.stage==='run')tickTimer()},500);
 setInterval(async()=>{if(P.stage!=='run'||!P.token)return;try{const before=JSON.stringify([P.st.status,P.st.warning,P.st.chat.length,P.st.count,P.st.section]);await loadState();P.off=false;flush();
  if(['done','terminated'].includes(P.st.status)){await finish(true);return}
  const after=JSON.stringify([P.st.status,P.st.warning,P.st.chat.length,P.st.count,P.st.section]);if(before!==after&&!document.activeElement?.matches('textarea,input[type=text],input:not([type])'))render()}catch(e){if(isNet(e)){P.off=true;const s=$('#xsave');if(s){s.classList.add('off');s.textContent='კავშირი გაწყდა — პასუხები ინახება ამ კომპიუტერზე'}}}},CFG.pollEverySec*1000);
 setInterval(async()=>{if(P.stage!=='run'||!P.token||!P.cam||P.st?.status!=='run')return;const f=frame(320);if(f)try{await rpc('participant_frame',{p_token:P.token,p_img:f,p_keep:false})}catch(_){}},CFG.frameEverySec*1000);
 setInterval(aiTick,1500);setInterval(micTick,500);
 setInterval(liveTick,1000);
}

/* ---------- live view: thumbnails + on-demand WebRTC video (participant side) ---------- */
const ICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']}]};
const LV={ch:null,tok:null,watchAt:0,lastThumb:0,pc:null,peer:null};
function liveTick(){
 const on=P.stage==='run'&&P.token&&P.cam&&P.st&&STRICT.has(P.st.mode)&&['run','paused'].includes(P.st.status);
 if(!on){if(LV.ch)liveStopP(true);return}
 if(!LV.ch||LV.tok!==P.token){liveStopP(true);LV.tok=P.token;
  LV.ch=sb.channel('live-'+P.token,{config:{broadcast:{self:false}}})
   .on('broadcast',{event:'watch'},()=>{LV.watchAt=now()})
   .on('broadcast',{event:'rtc'},({payload})=>liveRtcP(payload).catch(e=>console.warn('rtc',e)))
   .subscribe()}
 if(now()-LV.watchAt<15000&&now()-LV.lastThumb>=3000){LV.lastThumb=now();const f=frame(200);if(f)LV.ch.send({type:'broadcast',event:'thumb',payload:{img:f}})}
}
async function liveRtcP(m){
 if(m.type==='want'){
  if(LV.pc){LV.pc.close();LV.pc=null}
  const pc=new RTCPeerConnection(ICE);LV.pc=pc;LV.peer=m.from;LV.pend=[];
  P.cam.getTracks().forEach(t=>pc.addTrack(t,P.cam));
  pc.onicecandidate=e=>{if(e.candidate)LV.ch.send({type:'broadcast',event:'rtc',payload:{type:'ice',to:m.from,c:e.candidate.toJSON()}})};
  pc.onconnectionstatechange=()=>{liveBadge();if(['failed','closed'].includes(pc.connectionState)&&LV.pc===pc){LV.pc=null;liveBadge()}};
  await pc.setLocalDescription(await pc.createOffer());
  LV.ch.send({type:'broadcast',event:'rtc',payload:{type:'offer',to:m.from,sdp:pc.localDescription.toJSON()}});
  liveBadge();
 }else if(!LV.pc||m.to!==undefined&&m.to!=='p'){return}
 else if(m.type==='answer'){await LV.pc.setRemoteDescription(m.sdp);for(const c of LV.pend||[])try{await LV.pc.addIceCandidate(c)}catch(_){}LV.pend=[]}
 else if(m.type==='ice'){if(!LV.pc.remoteDescription){(LV.pend=LV.pend||[]).push(m.c);return}try{await LV.pc.addIceCandidate(m.c)}catch(_){}}
 else if(m.type==='stop'){LV.pc.close();LV.pc=null;liveBadge()}
}
function liveBadge(){const sp=document.querySelector('.selfcam span');if(!sp)return;const on=LV.pc&&['new','connecting','connected'].includes(LV.pc.connectionState);sp.textContent=on?'● ზედამხედველი უყურებს':'● კამერა';sp.classList.toggle('live',!!on)}
function liveStopP(silent){try{LV.pc&&LV.pc.close()}catch(_){}LV.pc=null;if(LV.ch){sb.removeChannel(LV.ch);LV.ch=null}LV.tok=null;if(!silent)liveBadge()}
function tickTimer(){
 const st=P.st;if(!st||!st.deadline)return;
 let end=Date.parse(st.deadline);if(st.mode==='section'&&st.section_ends_at)end=Math.min(end,Date.parse(st.section_ends_at));
 if(st.status!=='run')return;
 const left=Math.max(0,end-(now()+P.offset)),m=Math.floor(left/6e4),s=Math.floor(left%6e4/1e3),el=$('#xtimer');
 if(el){el.textContent=String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');el.classList.toggle('low',left<6e4)}
 if(left<=0&&!P.ending){P.ending=true;(async()=>{try{if(st.mode==='section'&&st.section<st.sections.length-1&&Date.parse(st.section_ends_at)<Date.parse(st.deadline)){toast('სექციის დრო ამოიწურა');await flush();await rpc('participant_next_section',{p_token:P.token});P.qc={};await loadState();await loadQ(P.cur);render()}else{toast('დრო ამოიწურა');await finish()}}catch(e){fail(e)}P.ending=false})()}
}
function setAns(qid,val){
 if(P.st?.status!=='run')return;
 P.ans[qid]=val;P.queue=P.queue.filter(x=>x.q!==qid);P.queue.push({q:qid,v:val});store.set('tp-queue',P.queue);
 if(!isEmpty(val))P.answered.add(qid);
 const b=document.querySelector(`.xnav button[data-i="${P.cur}"]`);if(b)b.classList.toggle('a',!isEmpty(val));
 clearTimeout(P.ft);P.ft=setTimeout(flush,typeof val==='string'?900:150);
}
let flushing=null;
async function flush(){
 if(flushing)return flushing;
 flushing=(async()=>{
  const s=$('#xsave');
  while(P.queue.length){const it=P.queue[0];
   try{await rpc('participant_save',{p_token:P.token,p_question:it.q,p_value:it.v});P.queue.shift();store.set('tp-queue',P.queue);P.off=false}
   catch(e){if(isNet(e)){P.off=true;break}P.queue.shift();store.set('tp-queue',P.queue);toast(errText(e))}}
  if(s){s.classList.toggle('off',P.off);s.textContent=P.off?`კავშირი გაწყდა — ${P.queue.length} პასუხი შენახულია ამ კომპიუტერზე`:P.queue.length?`${P.queue.length} პასუხი იგზავნება…`:'ყველა პასუხი შენახულია'}
 })();
 try{await flushing}finally{flushing=null}
}
async function goTo(i){P.cur=i;try{await loadQ(i)}catch(e){fail(e)}render()}
async function finish(already){
 try{await flush();P.res=await rpc('participant_submit',{p_token:P.token})}catch(e){if(!already)return fail(e)}
 P.stage='done';liveStopP(true);store.del('tp-token');store.del('tp-queue');P.queue=[];
 if(P.cam){P.cam.getTracks().forEach(t=>t.stop());P.cam=null;document.querySelector('.selfcam')?.remove()}
 try{document.fullscreenElement&&document.exitFullscreen()}catch(_){}
 render();
}
function pDone(){
 const r=P.res||{};const term=r.status==='terminated',pct=r.max?Math.max(0,Math.round(r.score/r.max*100)):0;
 return `<section class="panel" style="max-width:720px;margin:0 auto;text-align:center;padding:32px 22px">
 <h1>${term?'ტესტი შეწყვიტა ზედამხედველმა':r.mode==='survey'?'გმადლობთ მონაწილეობისთვის':'პასუხები მიღებულია'}</h1>
 ${r.mode==='survey'?'<p class="sub">პასუხები ინახება ანონიმურად, ქულის გარეშე.</p>':r.max!=null?`<p style="font-size:clamp(44px,8vw,72px);font-weight:700;line-height:1.1;margin:16px 0 4px;font-variant-numeric:tabular-nums">${pct}%</p><p class="sub">${r2(r.score)} / ${r.max} ქულა${r.pending?` · ${r.pending} ღია პასუხი ელოდება შემფასებელს, საბოლოო შედეგი შეიძლება შეიცვალოს`:''}</p>
 <p style="margin-top:14px">${r.pending?'':pct>=r.pass_pct?'<span class="chip ok">ზღვარი გადალახულია</span>':`<span class="chip">ზღვარი (${r.pass_pct}%) ვერ გადაილახა</span>`}</p>
 ${r.cert?`<p class="mono" style="margin-top:12px">სერტიფიკატის კოდი: ${esc(r.cert)}</p>`:''}`:''}
 ${term?'<p class="sub">თუ არ ეთანხმებით გადაწყვეტილებას, შეგიძლიათ გაასაჩივროთ და მოითხოვოთ ჩანაწერის ნახვა.</p>':''}
 <div class="acts" style="justify-content:center;margin-top:18px"><button class="btn pri" data-a="xout">გასვლა</button></div></section>`;
}
function chatModal(){
 modal(`<h2>ჩატი ზედამხედველთან</h2><div class="chat" style="max-height:300px">${P.st.chat.map(m=>`<div class="msg ${m.p?'':'me'}">${esc(m.b)}</div>`).join('')||'<p class="sub">შეტყობინებები არ არის</p>'}</div><div class="row"><input id="xc-in" style="flex:1" placeholder="შეტყობინება" aria-label="შეტყობინება"><button class="btn dark" data-a="xcsend">გაგზავნა</button></div><div class="foot"><button class="btn" data-a="close">დახურვა</button></div>`);
}

/* ================= VERIFY ================= */
let VR=null;
function vVerify(){return `<section class="panel login"><h1>სერტიფიკატის შემოწმება</h1><form data-f="verify"><label class="f">კოდი<input id="vc" class="mono" placeholder="CRT-…" value="${esc(VR?.code||'')}"></label><button class="btn pri" type="submit">შემოწმება</button></form>
 ${VR?VR.r?`<div class="banner info" style="margin-top:14px;display:block"><b>ნამდვილია.</b> ${esc(VR.r.name)} · „${esc(VR.r.test)}“ · ${VR.r.pct}% · ${esc(VR.r.date)}</div>`:'<p class="err" style="margin-top:14px">ასეთი სერტიფიკატი ვერ მოიძებნა.</p>':''}<p class="hint" style="margin-top:14px"><a href="#">ტესტზე შესვლა</a></p></section>`}

/* ================= STAFF: auth ================= */
let AUTHMODE='in';
async function loadMe(){
 const {data:{session}}=await sb.auth.getSession();
 if(!session){ME=null;return}
 const role=await rpc('staff_role').catch(()=>null);
 let name='';if(role){const r=await q(sb.from('staff').select('full_name').eq('user_id',session.user.id).maybeSingle()).catch(()=>null);name=r?.full_name||''}
 ME={user:session.user,role,name};
 const st=await q(sb.from('settings').select('org_name').maybeSingle()).catch(()=>null);if(st?.org_name)$('#orgname').textContent=st.org_name;
}
function vStaffLogin(){
 if(ME&&!ME.role)return `<section class="panel login"><h1>როლი არ გაქვთ მინიჭებული</h1><p>შესული ხართ როგორც <b>${esc(ME.user.email)}</b>. სთხოვეთ სუპერადმინს, მოგანიჭოთ როლი ამ ელფოსტაზე.</p>
 <h3 style="margin-top:18px">პირველი გაშვება</h3><p class="hint">თუ სისტემის დამყარებელი ხართ, შეიყვანეთ ერთჯერადი დაყენების კოდი — გახდებით სუპერადმინი.</p>
 <form data-f="boot"><label class="f">სახელი და გვარი<input id="bn" required></label><label class="f">დაყენების კოდი<input id="bc" class="mono" required></label><button class="btn pri" type="submit">დადასტურება</button></form><p class="hint" style="margin-top:12px"><a href="#" data-a="logout">გასვლა</a></p></section>`;
 return `<section class="panel login"><h1>${AUTHMODE==='in'?'პერსონალის შესვლა':'რეგისტრაცია'}</h1><p class="sub">ადმინისტრატორი, ავტორი, ზედამხედველი, შემფასებელი</p>
 <form data-f="auth" style="margin-top:14px"><label class="f">ელფოსტა<input id="ae" type="email" autocomplete="username" required></label><label class="f">პაროლი<input id="ap" type="password" autocomplete="${AUTHMODE==='in'?'current-password':'new-password'}" minlength="8" required></label>
 <button class="btn pri" type="submit" style="width:100%">${AUTHMODE==='in'?'შესვლა':'ანგარიშის შექმნა'}</button></form>
 <p class="hint" style="margin-top:12px">${AUTHMODE==='in'?'<a href="#" data-a="authmode">ანგარიში არ გაქვთ? რეგისტრაცია</a>':'<a href="#" data-a="authmode">უკვე გაქვთ ანგარიში? შესვლა</a>'} · <a href="#">მონაწილის შესვლა</a></p></section>`;
}

/* ================= STAFF: dashboard ================= */
async function vHome(){
 const [ts,qs,fd,ss,atts,log]=await Promise.all([q(sb.from('tests').select('id,name,status,mode')),q(sb.from('questions').select('id').eq('archived',false)),q(sb.from('folders').select('id')),q(sb.from('sessions').select('id,name,starts_at,duration_min,tests(name)').order('starts_at',{ascending:false})),q(sb.from('attempts').select('id,status,score,max_score,submitted_at,started_at,participants(full_name),tests(name)').order('started_at',{ascending:false}).limit(200)),canSee('admin',ME.role)?q(sb.from('audit_log').select('*').order('id',{ascending:false}).limit(8)):Promise.resolve([])]);
 const done=atts.filter(a=>a.status==='done'||a.status==='terminated'),live=atts.filter(a=>a.status==='run'||a.status==='paused'),pub=ts.filter(t=>t.status==='published').length;
 const nowS=Date.now(),active=ss.filter(s=>{const a=Date.parse(s.starts_at);return a<=nowS&&nowS<=a+(s.duration_min+60)*60000});
 const tile=(cls,ic,n,label,sub,href)=>`<a class="tile ${cls}" href="#${href}"><span class="tile-l">${label}</span><span class="tile-b"><span class="tile-ic">${icon(ic,40)}</span><span class="tile-n">${n}</span></span><span class="tile-s">${sub}</span><span class="tile-f">დეტალები →</span></a>`;
 const pct=a=>a.max_score?Math.round(Math.max(0,a.score)/a.max_score*100):0;
 return `<div class="head"><div><h1>მთავარი</h1><p class="sub">მოგესალმებით${ME.name?', '+esc(ME.name):''}. აქ არის სისტემის მოკლე მიმოხილვა.</p></div><div class="acts">${canSee('tests',ME.role)?'<a class="btn" href="#tests">ახალი ტესტი</a>':''}${canSee('sessions',ME.role)?'<a class="btn pri" href="#sessions">ახალი სესია</a>':''}</div></div>
 <div class="tiles">
  ${tile('t-blue','tests',ts.length,'ტესტები',`${pub} გამოქვეყნებული`,canSee('tests',ME.role)?'tests':'home')}
  ${tile('t-green','bank',qs.length,'კითხვები',`${fd.length} ფოლდერში`,canSee('bank',ME.role)?'bank':'home')}
  ${tile('t-red','sessions',ss.length,'სესიები',active.length?`${active.length} მიმდინარე ახლა`:'ახლა აქტიური არ არის',canSee('sessions',ME.role)?'sessions':'monitor')}
  ${tile('t-orange','users',done.length,'დასრულებული ტესტი',live.length?`${live.length} წერს ახლა`:'ამ წუთას არავინ წერს',live.length?'monitor':'results')}
 </div>
 <div class="grid2">
  <section class="panel card"><div class="card-h"><h2>ბოლო შედეგები</h2>${canSee('results',ME.role)?'<a href="#results" class="more">ყველა →</a>':''}</div>
  ${done.length?`<div class="scroll"><table class="t stack"><thead><tr><th>მონაწილე</th><th>ტესტი</th><th>დასრულდა</th><th class="n">შედეგი</th></tr></thead><tbody>${done.sort((a,b)=>Date.parse(b.submitted_at||0)-Date.parse(a.submitted_at||0)).slice(0,8).map(a=>`<tr><td>${esc(a.participants?.full_name||'—')}</td><td>${esc(a.tests?.name||'')}</td><td>${fmt(a.submitted_at)}</td><td class="n"><span class="chip ${pct(a)>=50?'ok':'bad'}">${pct(a)}%</span></td></tr>`).join('')}</tbody></table></div>`:'<p class="sub">ჯერ არცერთი ტესტი არ დასრულებულა.</p>'}</section>
  <div class="steps">
  <section class="panel card"><div class="card-h"><h2>სესიები</h2>${canSee('sessions',ME.role)?'<a href="#sessions" class="more">ყველა →</a>':''}</div>
  ${ss.length?ss.slice(0,5).map(s=>{const a=Date.parse(s.starts_at),st=nowS<a?['chip','დაგეგმილი']:nowS<=a+(s.duration_min+60)*60000?['chip ok','მიმდინარე']:['chip','დასრულებული'];return `<div class="ev"><span><b>${esc(s.name)}</b><br><span class="sub">${esc(s.tests?.name||'')} · ${fmt(s.starts_at)}</span></span><span class="${st[0]}">${st[1]}</span></div>`}).join(''):'<p class="sub">სესია ჯერ არ არის.</p>'}</section>
  ${log.length?`<section class="panel card"><div class="card-h"><h2>ბოლო მოქმედებები</h2><a href="#admin" class="more">ჟურნალი →</a></div>${log.map(e=>`<div class="ev"><span>${esc(e.action)}<br><span class="sub">${esc(e.actor_label||'')}</span></span><time>${fmt(e.at)}</time></div>`).join('')}</section>`:''}
  </div></div>`;
}

/* ================= STAFF: question bank ================= */
let QS=[],FD=[];const F={q:'',type:'',diff:'',folder:store.get('tp-folder','')};
const topics=()=>[...new Set(QS.map(q=>q.topic))].sort();
const fname=id=>FD.find(f=>f.id===id)?.name||'ფოლდერის გარეშე';
async function loadQs(){
 const [rows,fds]=await Promise.all([q(sb.from('questions').select('*').eq('archived',false).order('created_at',{ascending:true})),q(sb.from('folders').select('*').order('sort').order('name'))]);
 FD=fds;QS=rows.map(r=>({...fromRow(r),row:r}));
 if(F.folder&&F.folder!=='none'&&!FD.find(f=>f.id===F.folder))F.folder='';
}
const inFolder=x=>!F.folder?true:F.folder==='none'?!x.folder:x.folder===F.folder;
const kindLabel=x=>x.type==='single'?'დახურული · ერთი სწორი':x.type==='multi'?'დახურული · რამდენიმე სწორი':x.type==='essay'||x.type==='short'?'ღია':TYPES[x.type];
function qCard(x,child){
 const kids=child?[]:QS.filter(y=>y.parent===x.id).sort((a,b)=>a.gpos-b.gpos);
 const prev=plain(x.text),img=/<img/i.test(x.text)||(x.opts||[]).some(o=>/<img/i.test(o));
 return `<article class="qrow${child?' child':''}"><div class="qmeta"><span class="chip pink">${kindLabel(x)}</span>${!F.folder?`<span class="chip">${esc(fname(x.folder))}</span>`:''}${x.type==='info'?'':`<span class="chip ${x.diff===3?'bad':x.diff===2?'warn':'ok'}">${DIFF[x.diff]}</span><span>${x.pts} ქულა</span>`}${kids.length?`<span class="chip ok">ჯგუფი: ${kids.length} მიბმული</span>`:''}${img?'<span class="chip">სურათი</span>':''}</div>
 <div class="qtext">${tex(prev.slice(0,240))}${prev.length>240?'…':''}</div>
 <div class="ra"><button class="btn sm" data-a="qedit" data-id="${x.id}">რედაქტირება</button>${child?'':`<button class="btn sm" data-a="qchild" data-id="${x.id}" title="ამ კითხვას მიბმული კითხვის დამატება">+ მიბმული</button>`}<button class="btn sm ghost" data-a="qhist" data-id="${x.id}">ისტორია</button><button class="btn sm ghost bad" data-a="qdel" data-id="${x.id}">არქივში</button></div></article>
 ${kids.map(k=>qCard(k,true)).join('')}`;
}
function bankList(){
 const s=F.q.toLowerCase();
 const match=x=>(!F.type||x.type===F.type||(F.type==='closed'&&(x.type==='single'||x.type==='multi'))||(F.type==='open'&&(x.type==='short'||x.type==='essay')))&&(!F.diff||x.diff==F.diff)&&(!s||(plain(x.text)+' '+x.tags.join(' ')).toLowerCase().includes(s));
 const tops=QS.filter(x=>!x.parent&&inFolder(x)&&(match(x)||QS.some(k=>k.parent===x.id&&match(k))));
 return tops.length?tops.map(x=>qCard(x)).join(''):`<div class="empty">${QS.filter(inFolder).length?'ფილტრს არცერთი კითხვა არ შეესაბამება.':FD.length?'ამ ფოლდერში კითხვები ჯერ არ არის. დაამატეთ ხელით ან ატვირთეთ Word, PDF ან Excel ფაილი.':'ჯერ შექმენით თემატური ფოლდერი (მარცხნივ), შემდეგ დაამატეთ კითხვები.'}</div>`;
}
async function vBank(){
 await loadQs();
 const cnt=id=>QS.filter(x=>id==='none'?!x.folder:x.folder===id).length,cur=FD.find(f=>f.id===F.folder);
 const typeOpts={closed:'დახურული',open:'ღია',info:'ინსტრუქცია / საერთო ტექსტი',...Object.fromEntries(Object.entries(TYPES).filter(([k])=>!['single','multi','short','essay','info'].includes(k)))};
 const sel=(id,label,obj,val)=>`<select id="${id}" data-c="bf" aria-label="${label}"><option value="">${label}: ყველა</option>${Object.entries(obj).map(([k,v])=>`<option value="${esc(k)}"${String(val)===String(k)?' selected':''}>${esc(v)}</option>`).join('')}</select>`;
 return `<div class="head"><div><h1>კითხვების ბანკი</h1><p class="sub">${QS.length} კითხვა · ${FD.length} ფოლდერი · სწორი პასუხები მონაწილის ბრაუზერში არასოდეს იგზავნება</p></div>
 <div class="acts"><button class="btn" data-a="tpl">Excel შაბლონი</button><button class="btn" data-a="import">იმპორტი: Word, PDF, Excel</button><button class="btn pri" data-a="qedit">ახალი კითხვა</button></div></div>
 <div class="bank"><aside class="folders panel"><h2 class="nc">ფოლდერები</h2>
  <button class="fitem${!F.folder?' on':''}" data-a="fsel" data-id=""><span>ყველა კითხვა</span><b>${QS.length}</b></button>
  ${FD.map(f=>`<button class="fitem${F.folder===f.id?' on':''}" data-a="fsel" data-id="${f.id}"><span>${esc(f.name)}</span><b>${cnt(f.id)}</b></button>`).join('')}
  ${cnt('none')?`<button class="fitem${F.folder==='none'?' on':''}" data-a="fsel" data-id="none"><span>ფოლდერის გარეშე</span><b>${cnt('none')}</b></button>`:''}
  <button class="btn sm" data-a="fedit" style="margin-top:10px;width:100%">+ ახალი ფოლდერი</button></aside>
 <div class="bank-main">${cur?`<section class="panel fhead"><div class="head" style="margin:0"><div><h2 style="margin:0">${esc(cur.name)}</h2>${cur.description?`<div class="sub" style="margin-top:6px">${tex(cur.description)}</div>`:''}</div><div class="acts"><button class="btn sm" data-a="fedit" data-id="${cur.id}">ფოლდერის რედაქტირება</button><button class="btn sm bad" data-a="fdel" data-id="${cur.id}">წაშლა</button></div></div>
  ${cur.instruction?`<details class="finstr" style="margin-top:10px"><summary>მონაწილის ინსტრუქცია</summary><div>${tex(cur.instruction)}</div></details>`:'<p class="hint" style="margin:8px 0 0">მონაწილის ინსტრუქცია მითითებული არ არის.</p>'}</section>`:''}
 <div class="bar"><input type="search" id="bq" data-c="bf" placeholder="ძებნა ტექსტით ან თეგით" value="${esc(F.q)}" aria-label="ძებნა">${sel('btype','ტიპი',typeOpts,F.type)}${sel('bdiff','სირთულე',DIFF,F.diff)}</div>
 <div id="qlist">${bankList()}</div></div></div>`;
}
/* folders */
function fEdit(id){
 const f=id?FD.find(x=>x.id===id):{name:'',description:'',instruction:''};
 modal(`<h2>${id?'ფოლდერის რედაქტირება':'ახალი ფოლდერი'}</h2><input type="hidden" id="fe-id" value="${esc(id||'')}">
 <label class="f">სახელი<input id="fe-name" value="${esc(f.name)}" placeholder="მაგ. მათემატიკა, ლოგიკა, კანონმდებლობა"></label>
 <div class="f"><span>აღწერა (ჩანს მხოლოდ პერსონალისთვის)</span>${rte('fe-desc',f.description)}</div>
 <div class="f"><span>ინსტრუქცია მონაწილისთვის</span><p class="hint" style="margin:0 0 6px">ტესტის დროს ჩანს ამ ფოლდერის კითხვებთან. შეიძლება ცარიელი დარჩეს.</p>${rte('fe-instr',f.instruction)}</div>
 <p class="err" id="fe-err"></p><div class="foot"><button class="btn" data-a="close">გაუქმება</button><button class="btn pri" data-a="fsave">შენახვა</button></div>`,true);
}
async function fSave(){
 const id=$('#fe-id').value,name=$('#fe-name').value.trim();if(!name){$('#fe-err').textContent='შეიყვანეთ სახელი';return}
 const row={name,description:rteVal('fe-desc'),instruction:rteVal('fe-instr'),updated_at:new Date().toISOString()};
 try{
  if(id){await q(sb.from('folders').update(row).eq('id',id));await q(sb.from('questions').update({topic:name}).eq('folder_id',id))}
  else{const r=await q(sb.from('folders').insert({...row,created_by:ME.user.id}).select().single());F.folder=r.id;store.set('tp-folder',r.id)}
  await audit(`ფოლდერი „${name}“ ${id?'განახლდა':'შეიქმნა'}`);close();render();
 }catch(e){$('#fe-err').textContent=errText(e)}
}

/* ---------- rich text editor ---------- */
function rte(id,html,small){
 const v=isHTML(html)?clean(html):esc(html||'').replace(/\n/g,'<br>');
 return `<div class="rte${small?' sm':''}"><div class="rte-tb" role="toolbar" aria-label="ფორმატირება">
 <button type="button" data-cmd="bold" title="მუქი"><b>B</b></button><button type="button" data-cmd="italic" title="დახრილი"><i>I</i></button><button type="button" data-cmd="underline" title="ხაზგასმული"><u>U</u></button>
 <select data-cmdsel="fontSize" title="ზომა" aria-label="ტექსტის ზომა"><option value="">ზომა</option><option value="2">პატარა</option><option value="3">ჩვეულებრივი</option><option value="5">დიდი</option><option value="6">ძალიან დიდი</option></select>
 <label class="rte-color" title="ტექსტის ფერი"><span>A</span><input type="color" data-cmdsel="foreColor" value="#c0392b" aria-label="ტექსტის ფერი"></label>
 ${small?'':'<button type="button" data-cmd="insertUnorderedList" title="სია">•≡</button><button type="button" data-cmd="insertOrderedList" title="დანომრილი სია">1.</button><button type="button" data-cmd="justifyLeft" title="მარცხნივ">⇤</button><button type="button" data-cmd="justifyCenter" title="ცენტრში">↔</button>'}
 <button type="button" data-cmd="removeFormat" title="ფორმატის მოხსნა">✕ ფორმატი</button>
 <label class="rte-img" title="სურათის ჩასმა">სურათი<input type="file" accept="image/*" data-rteimg="1" hidden></label></div>
 <div class="rte-ed" id="${id}" contenteditable="true">${v}</div></div>`;
}
const rteVal=id=>{const el=$('#'+id);if(!el)return '';if(!el.textContent.trim()&&!el.querySelector('img'))return '';return clean(el.innerHTML).trim()};
let rteRange=null,rteEl=null;
document.addEventListener('selectionchange',()=>{const s=getSelection();if(!s.rangeCount)return;const n=s.anchorNode,ed=(n&&(n.nodeType===1?n:n.parentElement))?.closest?.('.rte-ed');if(ed){rteRange=s.getRangeAt(0).cloneRange();rteEl=ed}});
const rteRestore=ed=>{ed.focus();if(rteRange&&rteEl===ed){const s=getSelection();s.removeAllRanges();s.addRange(rteRange)}};
document.addEventListener('mousedown',e=>{const b=e.target.closest?.('.rte-tb button[data-cmd]');if(!b)return;e.preventDefault();const ed=b.closest('.rte').querySelector('.rte-ed');rteRestore(ed);document.execCommand('styleWithCSS',false,false);document.execCommand(b.dataset.cmd,false,null)});
document.addEventListener('change',e=>{const el=e.target;
 if(el.dataset?.cmdsel){if(!el.value)return;const ed=el.closest('.rte').querySelector('.rte-ed');rteRestore(ed);document.execCommand('styleWithCSS',false,el.dataset.cmdsel==='foreColor');document.execCommand(el.dataset.cmdsel,false,el.value);if(el.tagName==='SELECT')el.value=''}
 if(el.dataset?.rteimg){const f=el.files[0];el.value='';if(f)rteImage(el.closest('.rte').querySelector('.rte-ed'),f)}});
async function imgData(f,max=1100){
 if(!/^image\//.test(f.type))throw 'აირჩიეთ სურათის ფაილი';
 const url=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f)});
 if(f.size<200*1024&&/png|gif|jpeg|webp/.test(f.type))return url;
 const im=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url});
 const k=Math.min(1,max/im.width),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
 const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',0.85);
}
async function rteImage(ed,f){try{const u=await imgData(f);rteRestore(ed);document.execCommand('insertHTML',false,`<img src="${u}" alt="">`)}catch(e){toast(typeof e==='string'?e:'სურათი ვერ ჩაისვა')}}
document.addEventListener('paste',e=>{const ed=e.target.closest?.('.rte-ed');if(!ed)return;const f=[...(e.clipboardData?.files||[])].find(x=>/^image\//.test(x.type));if(f){e.preventDefault();rteImage(ed,f)}},true);

/* ---------- question editor ---------- */
const SPEC={
 single:['თითო ვარიანტი ახალ ხაზზე; სწორს წინ დაუწერეთ *.',x=>x.opts.map((o,i)=>(i===x.ans?'*':'')+o).join('\n'),(s,x)=>{const L=lines(s);x.opts=L.map(l=>l.replace(/^\*\s*/,''));const i=L.findIndex(l=>l.startsWith('*'));x.ans=i<0?null:i;if(x.opts.length<2)throw 'საჭიროა მინიმუმ 2 ვარიანტი'}],
 tf:['დაწერეთ: სწორია ან მცდარია',x=>x.ans?'სწორია':'მცდარია',(s,x)=>{x.ans=/^(სწორ|true|1|კი)/i.test(String(s).trim())}],
 match:['თითო წყვილი ხაზზე: მარცხენა = მარჯვენა',x=>x.pairs.map(p=>p.join(' = ')).join('\n'),(s,x)=>{x.pairs=lines(s).map(l=>l.split('=').map(y=>y.trim()));if(x.pairs.length<2||x.pairs.some(p=>p.length!==2||!p[0]||!p[1]))throw 'ფორმატი: A = B, მინიმუმ 2 წყვილი'}],
 order:['ელემენტები სწორი თანმიმდევრობით, თითო ხაზზე. მონაწილე მათ არეულად დაინახავს.',x=>x.items.join('\n'),(s,x)=>{x.items=lines(s);if(x.items.length<2)throw 'საჭიროა მინიმუმ 2 ელემენტი'}],
 cloze:['გამოტოვება იწერება თავად ტექსტში: [[სწორი|მცდარი|მცდარი]]. ეს ველი ცარიელი რჩება.',()=>'',(s,x)=>{if(!blanks(x.text).length)throw 'ტექსტში ჩასვით მინიმუმ ერთი [[სწორი|მცდარი]]'}],
 numeric:['პასუხი და დასაშვები ცდომილება, მაგ.: 7.07 ± 0.01',x=>x.ans+' ± '+x.tol,(s,x)=>{const m=String(s).replace(/,/g,'.').match(/-?\d+(\.\d+)?/g);if(!m)throw 'მიუთითეთ რიცხვი';x.ans=+m[0];x.tol=m[1]?Math.abs(+m[1]):0}],
 hotspot:['სწორი წერტილი და რადიუსი (−5…5): x, y, r',x=>[x.x,x.y,x.r].join(', '),(s,x)=>{const m=String(s).match(/-?\d+(\.\d+)?/g);if(!m||m.length<2)throw 'ფორმატი: x, y, r';x.x=+m[0];x.y=+m[1];x.r=m[2]?+m[2]:0.5}],
 file:['პარამეტრები არ სჭირდება; ფასდება ხელით.',()=>'',()=>{}],
 code:['1-ლი ხაზი: ფუნქციის სახელი. შემდეგ ტესტები: [არგუმენტები] => მოსალოდნელი (JSON).',x=>[x.fn,...(x.tests||[]).map(t=>JSON.stringify(t[0])+' => '+JSON.stringify(t[1]))].join('\n'),(s,x)=>{const L=lines(s);if(!L.length)throw 'მიუთითეთ ფუნქციის სახელი';x.fn=L[0];try{x.tests=L.slice(1).map(l=>{const [a,b]=l.split('=>');return [JSON.parse(a),JSON.parse(b)]})}catch(_){throw 'ტესტის ფორმატი: [1,2] => 3'}if(!x.tests.length)throw 'დაამატეთ მინიმუმ 1 ტესტი'}]
};
let QE=null;
const QKIND=x=>x.type==='single'||x.type==='multi'?'closed':x.type;
const KINDS={closed:'დახურული (ერთი ან რამდენიმე სწორი)',essay:'ღია: ვრცელი პასუხი',short:'ღია: მოკლე პასუხი',info:'ინსტრუქცია / საერთო ტექსტი (პასუხის გარეშე)',tf:TYPES.tf,match:TYPES.match,order:TYPES.order,cloze:TYPES.cloze,numeric:TYPES.numeric,hotspot:TYPES.hotspot,file:TYPES.file,code:TYPES.code};
function qEdit(id,parent){
 if(!FD.length){toast('ჯერ შექმენით ფოლდერი');return fEdit()}
 const base={type:'single',folder:F.folder&&F.folder!=='none'?F.folder:FD[0].id,diff:2,pts:1,tags:[],text:'',expl:'',opts:['',''],ans:null,parent:null,gpos:0};
 const pq=parent&&QS.find(y=>y.id===parent);
 const x=id?QS.find(y=>y.id===id):pq?{...base,folder:pq.folder||base.folder,parent,gpos:QS.filter(y=>y.parent===parent).length+1}:base;
 QE={id:id||null,kind:QKIND(x),opts:(x.opts&&x.opts.length?x.opts:['','']).slice(),ans:Array.isArray(x.ans)?x.ans.slice():x.ans==null?[]:[x.ans],x,hasKids:!!id&&QS.some(y=>y.parent===id)};
 let spec='';try{if(SPEC[x.type])spec=SPEC[x.type][1](x)}catch(_){}QE.spec=spec;
 modal(`<h2>${id?'კითხვის რედაქტირება':parent?'მიბმული კითხვა':'ახალი კითხვა'}</h2>
 <div class="row"><label class="f">ფოლდერი<select id="qe-folder" data-c="qef">${FD.map(f=>`<option value="${f.id}"${f.id===x.folder?' selected':''}>${esc(f.name)}</option>`).join('')}${x.folder?'':'<option value="" selected>ფოლდერის გარეშე</option>'}</select></label>
 <label class="f">ტიპი<select id="qe-type" data-c="qek">${Object.entries(KINDS).map(([k,v])=>`<option value="${k}"${k===QE.kind?' selected':''}>${v}</option>`).join('')}</select></label></div>
 <div class="row" id="qe-meta"><label class="f">სირთულე<select id="qe-diff">${[1,2,3].map(d=>`<option value="${d}"${d===x.diff?' selected':''}>${DIFF[d]}</option>`).join('')}</select></label><label class="f" id="qe-pts-w">ქულა<input id="qe-pts" type="number" min="0.5" step="0.5" value="${x.pts||1}"></label><label class="f">თეგები<input id="qe-tags" value="${esc((x.tags||[]).join(', '))}" placeholder="მძიმით"></label></div>
 <div class="row"><label class="f">მიბმულია ძირითად კითხვაზე<select id="qe-parent"${QE.hasKids?' disabled':''}>${qeParents(x.folder,x.parent)}</select></label><label class="f" style="max-width:9em">რიგი ჯგუფში<input id="qe-gpos" type="number" min="0" value="${x.gpos||0}"></label></div>
 <p class="hint" style="margin-top:-6px">${QE.hasKids?'ამ კითხვას აქვს მიბმული კითხვები, ამიტომ თავად დამოუკიდებელია.':'მიბმული კითხვები ტესტში ყოველთვის ძირითადი კითხვის შემდეგ, მასთან ერთად ჩნდება, არევის დროსაც.'}</p>
 <div class="f"><span>კითხვის ტექსტი</span>${rte('qe-text',x.text)}</div>
 <div id="qe-body"></div>
 <label class="f" id="qe-expl-w">ახსნა (სავარჯიშო რეჟიმში ჩანს)<input id="qe-expl" value="${esc(x.expl||'')}"></label>
 <details style="margin-top:8px" id="qe-pv"><summary>წინასწარი ნახვა</summary><div class="prev" id="qe-prev"></div></details><p class="err" id="qe-err"></p>
 <div class="foot"><button class="btn" data-a="close">გაუქმება</button><button class="btn" data-a="qprev">ნახვა</button><button class="btn pri" data-a="qsave">შენახვა</button></div>`,true);
 qeBody();
}
function qeParents(fid,cur){
 const cores=QS.filter(y=>!y.parent&&y.id!==QE?.id&&y.folder===fid);
 return `<option value="">არა: დამოუკიდებელი კითხვა</option>${cores.map(y=>`<option value="${y.id}"${y.id===cur?' selected':''}>${y.type==='info'?'[ინსტრუქცია] ':''}${esc(plain(y.text).slice(0,70))}</option>`).join('')}`;
}
function qeBody(){
 const k=QE.kind,w=$('#qe-body');
 $('#qe-pts-w').style.display=k==='info'?'none':'';$('#qe-expl-w').style.display=k==='info'?'none':'';
 if(k==='closed')w.innerHTML=`<div class="f"><span>პასუხის ვარიანტები</span><p class="hint" style="margin:0 0 6px">მონიშნეთ სწორი პასუხი. თუ რამდენიმეს მონიშნავთ, მონაწილე დაინახავს წარწერას „ამ კითხვას აქვს ერთზე მეტი სწორი პასუხი“. გამოკითხვისთვის არცერთი არ მონიშნოთ.</p>
  <div id="qe-opts">${QE.opts.map((o,i)=>`<div class="optrow"><label class="chk" title="სწორი პასუხი"><input type="checkbox" class="qe-ok"${QE.ans.includes(i)?' checked':''}> სწორი</label>${rte('qe-o'+i,o,true)}<button class="btn sm bad" data-a="qodel" data-i="${i}" aria-label="ვარიანტის წაშლა">✕</button></div>`).join('')}</div>
  <button class="btn sm" data-a="qoadd">+ ვარიანტი</button></div>`;
 else if(k==='info')w.innerHTML='<p class="hint">ეს ბლოკი მონაწილეს ტექსტად ეჩვენება, პასუხის გარეშე. მასზე მიბმული კითხვები მის შემდეგ ერთად გამოჩნდება.</p>';
 else if(k==='short'||k==='essay')w.innerHTML=`<label class="f">საკვანძო სიტყვები შემფასებლისთვის (მძიმით, არასავალდებულო)<input id="qe-kw" value="${esc((QE.x.kw||[]).join(', '))}"></label>`;
 else w.innerHTML=`<label class="f">პარამეტრები და სწორი პასუხი<textarea id="qe-spec" class="mono">${esc(QE.x.type===k?QE.spec:'')}</textarea></label><p class="hint">${SPEC[k][0]}</p>`;
}
function qeSync(){
 if(QE.kind!=='closed'||!$('#qe-opts'))return;
 QE.opts=[...document.querySelectorAll('#qe-opts .optrow')].map((r,i)=>rteVal('qe-o'+i));
 QE.ans=[...document.querySelectorAll('#qe-opts .qe-ok')].map((c,i)=>c.checked?i:-1).filter(i=>i>=0);
}
function qeRead(){
 qeSync();const k=QE.kind;
 const x={type:k,folder:$('#qe-folder').value||null,diff:+$('#qe-diff').value,pts:+$('#qe-pts').value||1,tags:$('#qe-tags').value.split(',').map(y=>y.trim()).filter(Boolean),text:rteVal('qe-text'),expl:$('#qe-expl').value.trim(),parent:QE.hasKids?null:($('#qe-parent').value||null),gpos:+$('#qe-gpos').value||0};
 x.topic=x.folder?fname(x.folder):'ზოგადი';
 if(!x.text)throw 'შეიყვანეთ კითხვის ტექსტი';
 if(k==='closed'){const opts=QE.opts,ok=QE.ans;if(opts.length<2||opts.some(o=>!o))throw 'შეავსეთ ყველა ვარიანტი (მინიმუმ 2)';x.opts=opts;if(ok.length>1){x.type='multi';x.ans=ok}else{x.type='single';x.ans=ok.length?ok[0]:null}}
 else if(k==='short'||k==='essay')x.kw=($('#qe-kw')?.value||'').split(',').map(y=>y.trim()).filter(Boolean);
 else if(k!=='info')SPEC[k][2]($('#qe-spec').value,x);
 return x;
}
function qePrev(){try{const x=qeRead(),r=toRow(x);$('#qe-prev').innerHTML=renderQ({...r,id:'preview'},undefined,{pfx:'pv',shuffle:false});$('#qe-err').textContent='';$('#qe-pv').open=true}catch(e){$('#qe-err').textContent=typeof e==='string'?e:'შეცდომა'}}
async function qSave(){
 let x;try{x=qeRead()}catch(e){$('#qe-err').textContent=typeof e==='string'?e:'შეცდომა';return}
 const r=toRow(x);r.updated_by=ME.user.id;r.updated_at=new Date().toISOString();
 try{
  if(QE.id){const old=QS.find(y=>y.id===QE.id).row;await q(sb.from('question_history').insert({question_id:old.id,version:old.version,snapshot:old,changed_by:ME.user.id}));r.version=old.version+1;await q(sb.from('questions').update(r).eq('id',QE.id))}
  else await q(sb.from('questions').insert(r));
  await audit(`კითხვა ${QE.id?'განახლდა':'დაემატა'}: ${plain(x.text).slice(0,60)}`);
  close();render();toast('კითხვა შენახულია');
 }catch(e){$('#qe-err').textContent=errText(e)}
}

/* ---------- import: Word (.docx), PDF, Excel, plain text ---------- */
let IMP=[];
const LIBS={mammoth:'https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js',xlsx:'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',pdf:'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.6.82/build/pdf.min.mjs',pdfw:'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.6.82/build/pdf.worker.min.mjs'};
const loadJS=src=>new Promise((res,rej)=>{if(document.querySelector(`script[src="${src}"]`))return res();const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej('ბიბლიოთეკა ვერ ჩაიტვირთა. შეამოწმეთ ინტერნეტი.');document.head.append(s)});
const IMP_HELP=`<p><b>Word, PDF ან ტექსტი.</b> თითო კითხვა იწყება ნომრით, ვარიანტები ასოთი. სწორ ვარიანტს წინ დაუწერეთ <b>*</b>, ან კითხვის ბოლოს დაწერეთ „პასუხი: ბ“. Word-ში სწორი ვარიანტის <u>ხაზგასმაც</u> (underline) საკმარისია. ასევე ამოიცნობა ფორმატი, სადაც კითხვის ნომერი ცალკე ხაზზეა, ვარიანტები კი დანომრილია 1., 2., 3. რამდენიმე სწორის შემთხვევაში: „პასუხი: ა, გ“. ვარიანტების გარეშე კითხვა ღია კითხვა იქნება.</p>
<pre>1. რას უდრის 2+2?
ა) 3
*ბ) 4
გ) 5
ქულა: 2
სირთულე: მარტივი

ინსტრუქცია [2]: წაიკითხეთ ტექსტი და უპასუხეთ შემდეგ 2 კითხვას.
2. ...
3. ...</pre>
<p>„ინსტრუქცია [N]:“ ქმნის საერთო ტექსტს, რომელსაც მომდევნო N კითხვა მიებმება. Word-ში ფორმატირება და სურათები ინახება. PDF-იდან მხოლოდ ტექსტი იკითხება. Word-ის დანომრილი სიებიც ამოიცნობა.</p>
<p><b>Excel:</b> პირველ რიგში სვეტები: კითხვა, ა, ბ, გ, დ, ე, სწორი, ქულა, სირთულე. ჩამოტვირთეთ შაბლონი.</p>`;
function impOpen(){
 if(!FD.length){toast('ჯერ შექმენით ფოლდერი');return fEdit()}
 IMP=[];modal(`<h2>კითხვების იმპორტი</h2>
 <div class="row"><label class="f">ფოლდერი<select id="imp-folder">${FD.map(f=>`<option value="${f.id}"${f.id===F.folder?' selected':''}>${esc(f.name)}</option>`).join('')}</select></label><label class="f">ფაილი (.docx, .pdf, .xlsx)<input type="file" accept=".docx,.pdf,.xlsx,.xls,.csv,.txt" data-c="impf"></label></div>
 <details><summary>როგორ უნდა იყოს ფაილი გამართული</summary><div class="hint imp-help">${IMP_HELP}</div></details>
 <label class="f" style="margin-top:8px">ან ჩასვით ტექსტი<textarea id="imp-txt" data-c="imp" style="min-height:140px" placeholder="1. კითხვის ტექსტი&#10;ა) ვარიანტი&#10;*ბ) სწორი ვარიანტი"></textarea></label>
 <div id="imp-res"></div>
 <div class="foot"><button class="btn" data-a="close">გაუქმება</button><button class="btn pri" id="imp-go" data-a="impgo" disabled>დამატება</button></div>`,true);
}
const GE='აბგდევზთიკლმნოპ';
const letterIdx=c=>{c=String(c||'').toLowerCase();if(/[a-z]/.test(c))return c.charCodeAt(0)-97;return GE.indexOf(c)};
const QRE=/^\s*(\d{1,3})\s*[.)]\s*/,ORE=/^\s*(\*?)\s*([a-zA-Zა-ჰ])\s*[.)]\s+/,IRE=/^\s*(ინსტრუქცია|instruction)\s*(?:[\[(]\s*(\d+)\s*[\])])?\s*[:.]?\s*/i,
 ARE=/^\s*(პასუხი|სწორი(?:\s+პასუხი)?|answer)\s*[:：]\s*(.+)$/i,PRE=/^\s*(ქულა|points?)\s*[:：]\s*([\d.,]+)/i,DRE=/^\s*(სირთულე|difficulty)\s*[:：]\s*(\S+)/i;
function stripLead(html,re){
 const d=document.createElement('div');d.innerHTML=html;const m=d.textContent.match(re);if(!m||m.index!==0)return html;
 let left=m[0].length,n;const w=document.createTreeWalker(d,NodeFilter.SHOW_TEXT);
 while(left>0&&(n=w.nextNode())){const L=n.nodeValue.length;if(L<=left){left-=L;n.nodeValue=''}else{n.nodeValue=n.nodeValue.slice(left);left=0}}
 return d.innerHTML.trim();
}
const diffOf=v=>{v=String(v).toLowerCase();return /^(1|მარტ|easy)/.test(v)?1:/^(3|რთ|hard)/.test(v)?3:2};
const ansIdx=(s,n)=>[...new Set(String(s).split(/[,\s;]+/).filter(Boolean).map(c=>/^\d+$/.test(c)?+c-1:letterIdx(c[0])).filter(i=>i>=0&&i<n))];
/* an option whose whole text is underlined, bold or highlighted in Word counts as the correct answer */
function fmtMarked(h){if(!/<(u|strong|b|mark)\b/i.test(h))return false;const d=new DOMParser().parseFromString('<div>'+h+'</div>','text/html').body.firstChild,all=d.textContent.replace(/\s+/g,'').length;let m=0;d.querySelectorAll('u,strong,b,mark').forEach(e=>{if(!e.parentElement.closest('u,strong,b,mark'))m+=e.textContent.replace(/\s+/g,'').length});return all>0&&m/all>=0.8}
const unmark=h=>h.replace(/<\/?(u|mark)\b[^>]*>/gi,'');
function parseLines(L){
 const hasNum=L.some(l=>!l.depth&&QRE.test(l.text)),out=[],errs=[];let cur=null,grp=null,last=null,pend=false;
 const pushQ=x=>{if(grp&&(grp.left==null||grp.left>0)){grp.item.children.push(x);if(grp.left!=null&&--grp.left===0)grp=null}else out.push(x)};
 for(const l of L){
  const t=(l.text||'').trim();if(!t&&!/<img|<table/i.test(l.html))continue;
  if(/^[-–—_]{3,}$/.test(t)){grp=null;cur=null;continue}
  if(/^\d{1,3}[.)]?$/.test(t)){pend=true;continue}
  let m;
  if(m=t.match(IRE)){cur={kind:'info',text:stripLead(l.html,IRE),children:[]};out.push(cur);grp={item:cur,left:m[2]?+m[2]:null};last='i';continue}
  if(cur&&cur.kind==='q'){
   if(m=t.match(ARE)){cur.answerLine=m[2];continue}
   if(m=t.match(PRE)){cur.pts=+m[2].replace(',','.');continue}
   if(m=t.match(DRE)){cur.diff=diffOf(m[2]);continue}
  }
  const mk=cur&&cur.kind==='q'&&cur.marker;
  const isQ=pend||(!mk&&(hasNum?(!l.depth&&QRE.test(t)):(l.depth===1||(!l.depth&&QRE.test(t)))));
  const isO=!isQ&&cur&&cur.kind==='q'&&(ORE.test(t)||(mk&&QRE.test(t))||(hasNum?l.depth>=1:l.depth>=2));
  if(isQ){cur={kind:'q',text:QRE.test(t)?stripLead(l.html,QRE):l.html,opts:[],ans:[],marker:pend};pend=false;pushQ(cur);last='q';continue}
  if(isO){let h=ORE.test(t)?stripLead(l.html,ORE):mk&&QRE.test(t)?stripLead(l.html,QRE):l.html,ok=/^\s*\*/.test(t);if(toText(h).trim().startsWith('*')){ok=true;h=stripLead(h,/^\s*\*\s*/)}
   if(ok)cur.ans.push(cur.opts.length);cur.opts.push(h);last='o';continue}
  if(!cur){errs.push('გამოტოვებულია ტექსტი პირველ კითხვამდე: '+t.slice(0,50));continue}
  if(last==='o')cur.opts[cur.opts.length-1]+='<br>'+l.html;else cur.text+=(l.block?'':'<br>')+l.html;
 }
 const fin=x=>{
  if(x.kind==='info')return {type:'info',text:x.text,diff:2,pts:0,tags:['იმპორტი'],expl:'',children:x.children.map(fin).filter(Boolean)};
  if(x.answerLine&&x.opts.length){const ids=ansIdx(x.answerLine,x.opts.length);if(ids.length)x.ans=ids}
  if(!x.ans.length&&x.opts.length>1){const mark=x.opts.map(fmtMarked),n=mark.filter(Boolean).length;if(n&&n<x.opts.length){x.ans=mark.map((v,i)=>v?i:-1).filter(i=>i>=0);x.opts=x.opts.map((h,i)=>mark[i]?unmark(h):h)}}
  const r={text:x.text,diff:x.diff||2,pts:x.pts||1,tags:['იმპორტი'],expl:''};
  if(!x.opts.length){r.type='essay';r.kw=[]}
  else if(x.opts.length<2){errs.push('მხოლოდ ერთი ვარიანტი: '+plain(x.text).slice(0,50));return null}
  else{r.opts=x.opts;const a=[...new Set(x.ans)];if(a.length>1){r.type='multi';r.ans=a}else{r.type='single';r.ans=a.length?a[0]:null}}
  return r};
 return {out:out.map(fin).filter(Boolean),errs};
}
const textLines=t=>String(t).split(/\r?\n/).map(s=>({html:esc(s),text:s,depth:0}));
async function docxLines(buf){
 await loadJS(LIBS.mammoth);const r=await mammoth.convertToHtml({arrayBuffer:buf},{styleMap:['u => u']});
 const d=new DOMParser().parseFromString(r.value,'text/html'),L=[];
 const walk=(kids,depth)=>{for(const c of kids){const tag=c.tagName;
  if(tag==='OL'||tag==='UL'){for(const li of c.children){if(li.tagName!=='LI')continue;const sub=[...li.children].filter(x=>x.tagName==='OL'||x.tagName==='UL');sub.forEach(x=>x.remove());L.push({html:li.innerHTML,text:li.textContent,depth:depth+1});walk(sub,depth+1)}}
  else if(tag==='TABLE')L.push({html:c.outerHTML,text:c.textContent||' ',depth:0,block:true});
  else L.push({html:c.innerHTML,text:c.textContent,depth:0})}};
 walk([...d.body.children],0);return L;
}
async function pdfLines(buf){
 const pdf=await import(LIBS.pdf);pdf.GlobalWorkerOptions.workerSrc=LIBS.pdfw;
 const doc=await pdf.getDocument({data:buf}).promise,L=[];
 for(let p=1;p<=doc.numPages;p++){const tc=await (await doc.getPage(p)).getTextContent(),rows=[];
  for(const it of tc.items){if(!('str' in it)||!it.str)continue;const y=Math.round(it.transform[5]);let r=rows.find(r=>Math.abs(r.y-y)<=3);if(!r)rows.push(r={y,parts:[]});r.parts.push({x:it.transform[4],w:it.width||0,s:it.str})}
  rows.sort((a,b)=>b.y-a.y).forEach(r=>{let t='',end=null;for(const x of r.parts.sort((a,b)=>a.x-b.x)){if(end!=null&&x.x-end>1.5&&!t.endsWith(' '))t+=' ';t+=x.s;end=x.x+x.w}t=t.replace(/\s+/g,' ').trim();if(t)L.push({html:esc(t),text:t,depth:0})})}
 return L;
}
async function xlsxItems(buf){
 await loadJS(LIBS.xlsx);const wb=XLSX.read(buf),rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:''});
 if(!rows.length)return {out:[],errs:['ფაილი ცარიელია']};
 const H=rows[0].map(h=>String(h).trim().toLowerCase()),col=re=>H.findIndex(h=>re.test(h));
 const cQ=col(/კითხვ|question|ტექსტ/),cA=col(/^(სწორი|correct|პასუხი|answer)/),cP=col(/ქულ|point/),cD=col(/სირთ|diff/);
 const cO=H.map((h,i)=>i!==cA&&/^([ა-ჰ]|[a-h]|ვარიანტი\s*\d+|option\s*\d+)$/.test(h)?i:-1).filter(i=>i>=0);
 if(cQ<0)return {out:[],errs:['პირველ რიგში ვერ მოიძებნა სვეტი „კითხვა“. გამოიყენეთ შაბლონი.']};
 const out=[],errs=[];
 rows.slice(1).forEach((r,n)=>{const qt=String(r[cQ]??'').trim();if(!qt)return;const opts=cO.map(i=>String(r[i]??'').trim()).filter(Boolean);
  const x={text:esc(qt).replace(/\n/g,'<br>'),diff:cD>=0&&r[cD]!==''?diffOf(r[cD]):2,pts:cP>=0?+String(r[cP]).replace(',','.')||1:1,tags:['იმპორტი'],expl:''};
  if(!opts.length){x.type='essay';x.kw=[]}
  else if(opts.length<2){errs.push(`რიგი ${n+2}: საჭიროა მინიმუმ 2 ვარიანტი`);return}
  else{x.opts=opts.map(o=>esc(o));const a=cA>=0?ansIdx(r[cA],opts.length):[];if(a.length>1){x.type='multi';x.ans=a}else{x.type='single';x.ans=a.length?a[0]:null}}
  out.push(x)});
 return {out,errs};
}
async function impFile(f){
 const res=$('#imp-res');res.innerHTML='<p class="sub"><span class="spin"></span> ფაილი მუშავდება…</p>';
 try{const buf=await f.arrayBuffer();let r;
  if(/\.docx$/i.test(f.name))r=parseLines(await docxLines(buf));
  else if(/\.pdf$/i.test(f.name))r=parseLines(await pdfLines(buf));
  else if(/\.(xlsx|xls|csv)$/i.test(f.name))r=await xlsxItems(buf);
  else if(/\.txt$/i.test(f.name))r=parseLines(textLines(new TextDecoder().decode(buf)));
  else throw 'ეს ფორმატი არ არის მხარდაჭერილი. ძველი .doc ფაილი Word-ში შეინახეთ .docx ფორმატით.';
  impShow(r);
 }catch(e){res.innerHTML=`<p class="err">${esc(typeof e==='string'?e:'ფაილი ვერ წაიკითხა: '+(e?.message||e))}</p>`;$('#imp-go').disabled=true}
}
const impRow=(x,child)=>`<div class="ev${child?' child':''}"><span>${esc(plain(x.text).slice(0,120))||'[სურათი]'}${x.opts?` <span class="sub">(${x.opts.length} ვარიანტი${x.type==='multi'?', რამდენიმე სწორი':x.ans==null?', სწორი არ არის მონიშნული':''})</span>`:''}</span><span class="chip">${x.type==='info'?'ინსტრუქცია':x.opts?'დახურული':'ღია'}${x.type!=='info'?' · '+x.pts+' ქ.':''}</span></div>`;
function impShow(r){
 IMP=r.out;const n=r.out.reduce((s,x)=>s+1+(x.children?.length||0),0);
 $('#imp-res').innerHTML=`<p style="margin-top:10px"><b>${n}</b> ჩანაწერი მზადაა დასამატებლად${r.errs.length?`, <span class="err">${r.errs.length} შენიშვნა</span>`:''}</p>${r.errs.slice(0,8).map(e=>`<div class="err">${esc(e)}</div>`).join('')}
 <div class="imp-list">${r.out.slice(0,40).map(x=>impRow(x)+(x.children||[]).map(c=>impRow(c,true)).join('')).join('')}</div>${r.out.length>40?`<p class="hint">… და კიდევ ${r.out.length-40}</p>`:''}`;
 $('#imp-go').disabled=!n;
}
function impPrev(){const t=$('#imp-txt').value;if(t.trim())impShow(parseLines(textLines(t)));else{$('#imp-res').innerHTML='';$('#imp-go').disabled=true}}
async function impGo(){
 const fid=$('#imp-folder').value,topic=fname(fid);let n=0,batch=[];$('#imp-go').disabled=true;
 const row=(x,extra={})=>({...toRow({...x,folder:fid,topic,...extra}),updated_by:ME.user.id});
 const flush=async()=>{if(batch.length){await q(sb.from('questions').insert(batch));n+=batch.length;batch=[]}};
 try{
  for(const x of IMP){
   if(x.children?.length){await flush();const core=await q(sb.from('questions').insert(row(x)).select('id').single());n++;
    await q(sb.from('questions').insert(x.children.map((c,i)=>row(c,{parent:core.id,gpos:i+1}))));n+=x.children.length}
   else{batch.push(row(x));if(batch.length>=50)await flush()}
  }
  await flush();await audit(`იმპორტირდა ${n} კითხვა ფოლდერში „${topic}“`);F.folder=fid;store.set('tp-folder',fid);close();render();toast(n+' კითხვა დაემატა');
 }catch(e){fail(e);$('#imp-go').disabled=false;if(n){toast(`${n} უკვე დაემატა, დანარჩენი ვერა`);render()}}
}
async function xlsTemplate(){
 try{await loadJS(LIBS.xlsx)}catch(e){return toast(e)}
 const ws=XLSX.utils.aoa_to_sheet([['კითხვა','ა','ბ','გ','დ','ე','სწორი','ქულა','სირთულე'],['რას უდრის 2+2?','3','4','5','','','ბ',1,'საშუალო'],['რომელი რიცხვებია ლუწი?','1','2','3','4','','ბ, დ',2,'მარტივი'],['აღწერეთ თქვენი გამოცდილება (ღია კითხვა)','','','','','','',5,'რთული']]);
 ws['!cols']=[{wch:50},{wch:14},{wch:14},{wch:14},{wch:14},{wch:14},{wch:10},{wch:8},{wch:12}];
 const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'კითხვები');XLSX.writeFile(wb,'questions-template.xlsx');
}
async function audit(action){try{await sb.from('audit_log').insert({actor:ME.user.id,actor_label:ME.name||ME.user.email,action})}catch(_){}}

/* ================= STAFF: tests ================= */
let TS=[];
const ruleUnits=r=>QS.filter(x=>!x.parent&&x.folder===r.folder&&(!+r.diff||x.diff===+r.diff||(x.type==='info'&&QS.some(k=>k.parent===x.id&&k.diff===+r.diff))));
const unitSize=x=>(x.type==='info'?0:1)+QS.filter(k=>k.parent===x.id).length;
function rulePool(r){
 if(!r.folder){const a=QS.filter(x=>x.topic===r.topic&&!x.parent);return {ok:a.length>=r.count,n:r.count,label:`${r.count} — თემა „${esc(r.topic)}“`,avail:a.length}}
 const u=ruleUnits(r),take=+r.count?Math.min(+r.count,u.length):u.length,n=u.slice(0,take).reduce((s,x)=>s+unitSize(x),0);
 return {ok:u.length>=Math.max(1,+r.count||0),n,label:`${+r.count?r.count:'ყველა'} — ${esc(fname(r.folder))}${+r.diff?', მხოლოდ '+DIFF[r.diff].toLowerCase():''}${r.random===false?', ბანკის რიგით':', შემთხვევით'}`,avail:u.length};
}
async function vTests(){
 [TS]=await Promise.all([q(sb.from('tests').select('*').order('updated_at',{ascending:false})),loadQs()]);
 return `<div class="head"><div><h1>ტესტები</h1><p class="sub">კითხვები ფოლდერებიდან · ავტორი → რეცენზენტი (სუპერადმინი) → გამოქვეყნება</p></div><div class="acts"><button class="btn pri" data-a="tedit">ახალი ტესტი</button></div></div>
 ${TS.length?`<div class="grid3">${TS.map(t=>{const P_=t.rules.map(rulePool),tot=P_.reduce((m,p)=>m+p.n,0),short=P_.some(p=>!p.ok);
  const flow=t.status==='draft'?`<button class="btn sm" data-a="tstat" data-id="${t.id}" data-s="review">რეცენზიაზე გაგზავნა</button>`:t.status==='review'?(ME.role==='admin'?`<button class="btn sm pri" data-a="tstat" data-id="${t.id}" data-s="published">დამტკიცება</button><button class="btn sm" data-a="tstat" data-id="${t.id}" data-s="draft">დაბრუნება</button>`:'<span class="sub">ელოდება რეცენზენტს</span>'):`<button class="btn sm" data-a="tstat" data-id="${t.id}" data-s="draft">პროექტად დაბრუნება</button>`;
  return `<article class="panel"><div class="qmeta"><span class="chip ${t.status==='published'?'ok':t.status==='review'?'warn':''}">${STAT[t.status]}</span><span class="chip">${MODES[t.mode]}</span>${t.instruction?'<span class="chip">ინსტრუქცია</span>':''}${t.exit_code?'<span class="chip">გასვლის კოდი</span>':''}</div><h2 style="margin-top:8px">${esc(t.name)}</h2>
  <p class="sub">≈${tot} კითხვა · ${t.mode==='section'?t.rules.length+' სექცია × '+t.section_min+' წთ':t.time_limit_min?t.time_limit_min+' წთ':'დროის გარეშე'} · ზღვარი ${t.pass_pct}%${+t.negative_ratio?' · უარყოფითი ქულა':''}</p>
  <ul class="chk-list" style="margin:8px 0 12px">${P_.map(p=>`<li><b>${p.ok?'✓':'!'}</b><span>${p.label} <span class="sub">(ბანკში ${p.avail})</span></span></li>`).join('')}</ul>
  ${short?'<p class="err">ფოლდერში კითხვები არ ჰყოფნის წესს</p>':''}
  <div class="acts"><button class="btn sm" data-a="tedit" data-id="${t.id}">რედაქტირება</button>${flow}</div></article>`}).join('')}</div>`:'<div class="empty">ტესტი ჯერ არ არის. შექმენით პირველი.</div>'}`;
}
function ruleRow(r){
 return `<div class="row rule" data-rule${r.folder?'':` data-topic="${esc(r.topic||'')}"`}><label class="f">ფოლდერი<select class="ru-f">${r.folder?'':`<option value="" selected>ძველი წესი: თემა „${esc(r.topic||'')}“</option>`}${FD.map(f=>`<option value="${f.id}"${f.id===r.folder?' selected':''}>${esc(f.name)} (${ruleUnits({folder:f.id,diff:0}).length})</option>`).join('')}</select></label>
 <label class="f">სირთულე<select class="ru-d"><option value="0">ყველა</option>${[1,2,3].map(d=>`<option value="${d}"${+r.diff===d||(!r.folder&&r.hardPct===100&&d===3)?' selected':''}>მხოლოდ ${DIFF[d].toLowerCase()}</option>`).join('')}</select></label>
 <label class="f" style="max-width:9em">რაოდენობა<input class="ru-c" type="number" min="0" value="${r.count??0}" title="0 = ყველა"></label>
 <label class="chk" style="align-self:end;margin-bottom:12px"><input type="checkbox" class="ru-r"${r.random!==false?' checked':''}> შემთხვევით</label>
 <button class="btn sm bad" data-a="rdel" aria-label="წესის წაშლა" style="align-self:end;margin-bottom:10px">✕</button></div>`;
}
function tEdit(id){
 if(!FD.length){toast('ჯერ შექმენით ფოლდერი კითხვების ბანკში');return}
 const t=id?TS.find(x=>x.id===id):{name:'',mode:'exam',time_limit_min:30,section_min:5,rules:[{folder:F.folder&&F.folder!=='none'?F.folder:FD[0].id,count:10,diff:0,random:true}],shuffle_questions:true,shuffle_options:true,negative_ratio:0,pass_pct:60,max_attempts:1,weights:{...W0},threshold_yellow:30,threshold_red:70,instruction:'',exit_code:''};
 modal(`<h2>${id?'ტესტის პარამეტრები':'ახალი ტესტი'}</h2><input type="hidden" id="te-id" value="${esc(id||'')}">
 <label class="f">სახელი<input id="te-name" value="${esc(t.name)}" placeholder="მაგ. საბოლოო გამოცდა"></label>
 <div class="row"><label class="f">რეჟიმი<select id="te-mode">${Object.entries(MODES).map(([k,v])=>`<option value="${k}"${k===t.mode?' selected':''}>${v}</option>`).join('')}</select></label><label class="f">საერთო დრო (წთ, 0 = გარეშე)<input id="te-time" type="number" min="0" value="${t.time_limit_min}"></label><label class="f">სექციის დრო (წთ)<input id="te-sec" type="number" min="1" value="${t.section_min}"></label></div>
 <div class="f"><span>მთავარი ინსტრუქცია</span><p class="hint" style="margin:0 0 6px">მონაწილე ტესტის დაწყებამდე კითხულობს და ეთანხმება („ვეთანხმები“).</p>${rte('te-instr',t.instruction||'')}</div>
 <h3 style="margin-top:14px">კითხვები ფოლდერებიდან</h3><p class="hint">რაოდენობა 0 = ფოლდერის ყველა კითხვა. „შემთხვევით“ მონიშნული: კითხვები შემთხვევით შეირჩევა; მოუნიშნავი: ბანკის რიგით. მიბმული კითხვები ყოველთვის ძირითადთან ერთად მოდის და რაოდენობაში ერთ ერთეულად ითვლება. სექციურ რეჟიმში თითო ხაზი ერთი სექციაა.</p>
 <div id="te-rules">${t.rules.map(ruleRow).join('')}</div><button class="btn sm" data-a="radd">+ ფოლდერი</button>
 <h3 style="margin-top:16px">წესები ტესტზე</h3>
 <div class="row"><label class="chk"><input type="checkbox" id="te-sq"${t.shuffle_questions?' checked':''}> კითხვების არევა (ჯგუფები ერთად რჩება)</label><label class="chk"><input type="checkbox" id="te-so"${t.shuffle_options?' checked':''}> პასუხების არევა</label><label class="chk"><input type="checkbox" id="te-neg"${+t.negative_ratio?' checked':''}> უარყოფითი ქულა (−25%)</label></div>
 <div class="row"><label class="f">გამსვლელი ზღვარი %<input id="te-pass" type="number" min="0" max="100" value="${t.pass_pct}"></label><label class="f">მცდელობები (0 = შეუზღუდავი)<input id="te-att" type="number" min="0" value="${t.max_attempts}"></label><label class="f">სრული ეკრანიდან გასვლის კოდი<input id="te-exit" value="${esc(t.exit_code||'')}" placeholder="მაგ. 4821" autocomplete="off"></label></div>
 <p class="hint">საგამოცდო რეჟიმში სრული ეკრანიდან გასვლისას ტესტი იბლოკება. გაგრძელება შესაძლებელია სრულ ეკრანზე დაბრუნებით ან ამ კოდით, რომელსაც ადმინი ეუბნება მონაწილეს. ყოველი გასვლა ფიქსირდება.</p>
 <h3 style="margin-top:8px">რისკის წონები და ზღვრები</h3><p class="hint">თითო სიგნალი ამ წონით ემატება რისკის ქულას (0–100)</p>
 <div class="row">${Object.keys(W0).map(k=>`<label class="f">${SIG[k]}<input type="number" min="0" max="100" id="te-w-${k}" value="${t.weights[k]??W0[k]}"></label>`).join('')}</div>
 <div class="row"><label class="f">ყვითელი ზღვარი<input id="te-ty" type="number" value="${t.threshold_yellow}"></label><label class="f">წითელი ზღვარი<input id="te-tr" type="number" value="${t.threshold_red}"></label></div>
 <p class="err" id="te-err"></p><div class="foot"><button class="btn" data-a="close">გაუქმება</button><button class="btn pri" data-a="tsave">შენახვა</button></div>`,true);
 $('#te-rules').dataset.tpl=ruleRow({folder:FD[0].id,count:5,diff:0,random:true});
}
async function tSave(){
 const id=$('#te-id').value,name=$('#te-name').value.trim();if(!name){$('#te-err').textContent='შეიყვანეთ სახელი';return}
 const rules=[...document.querySelectorAll('#te-rules [data-rule]')].map(r=>{const f=r.querySelector('.ru-f').value,c=Math.max(0,+r.querySelector('.ru-c').value||0),d=+r.querySelector('.ru-d').value||0;
  return f?{folder:f,count:c,diff:d,random:r.querySelector('.ru-r').checked}:{topic:r.dataset.topic,count:Math.max(1,c),hardPct:d===3?100:0}});
 if(!rules.length){$('#te-err').textContent='დაამატეთ მინიმუმ ერთი ფოლდერი';return}
 const t={name,mode:$('#te-mode').value,time_limit_min:+$('#te-time').value||0,section_min:+$('#te-sec').value||5,rules,instruction:rteVal('te-instr'),exit_code:$('#te-exit').value.trim()||null,shuffle_questions:$('#te-sq').checked,shuffle_options:$('#te-so').checked,negative_ratio:$('#te-neg').checked?0.25:0,pass_pct:+$('#te-pass').value||0,max_attempts:+$('#te-att').value||0,weights:Object.fromEntries(Object.keys(W0).map(k=>[k,+$('#te-w-'+k).value||0])),threshold_yellow:+$('#te-ty').value||30,threshold_red:+$('#te-tr').value||70,updated_at:new Date().toISOString()};
 try{if(id)await q(sb.from('tests').update(t).eq('id',id));else await q(sb.from('tests').insert({...t,created_by:ME.user.id}));await audit(`ტესტი „${name}“ ${id?'განახლდა':'შეიქმნა'}`);close();render()}catch(e){$('#te-err').textContent=errText(e)}
}

/* ================= STAFF: sessions ================= */
let SS=[];
async function vSessions(){
 const [ss,ts]=await Promise.all([q(sb.from('sessions').select('*,tests(name,mode,status),participants(id,full_name,email,code,extra_min,consent_at)').order('starts_at',{ascending:false})),q(sb.from('tests').select('id,name,mode,status'))]);
 SS=ss;TS=ts;
 const used=new Set((await q(sb.from('attempts').select('participant_id,status'))).map(a=>a.participant_id+':'+a.status));
 const st=pid=>used.has(pid+':done')?'<span class="chip ok">დასრულებული</span>':used.has(pid+':terminated')?'<span class="chip bad">შეწყვეტილი</span>':used.has(pid+':run')||used.has(pid+':paused')?'<span class="chip warn">მიმდინარე</span>':'<span class="chip">მოლოდინში</span>';
 return `<div class="head"><div><h1>სესიები და მონაწილეები</h1><p class="sub">დაგეგმვა, მასობრივი იმპორტი, ერთჯერადი კოდები, ინდივიდუალური დამატებითი დრო</p></div><div class="acts"><button class="btn pri" data-a="snew"${TS.some(t=>t.status==='published')?'':' disabled title="ჯერ გამოაქვეყნეთ ტესტი"'}>ახალი სესია</button></div></div>
 ${SS.length?SS.map(s=>`<section class="panel" style="margin-bottom:14px"><div class="head" style="margin-bottom:8px"><div><h2 style="margin:0">${esc(s.name)}</h2><p class="sub">${esc(s.tests?.name)} · ${MODES[s.tests?.mode]||''} · ${fmt(s.starts_at)} · ${s.duration_min} წთ · შესვლის ფანჯარა ${s.entry_window_min} წთ${s.group_name?' · '+esc(s.group_name):''}</p></div>
 <div class="acts"><button class="btn sm" data-a="pimp" data-id="${s.id}">მონაწილეების დამატება</button><button class="btn sm" data-a="pcsv" data-id="${s.id}">კოდები (CSV)</button><button class="btn sm" data-a="pprint" data-id="${s.id}">კოდების ბარათები</button><button class="btn sm bad" data-a="sdel" data-id="${s.id}">წაშლა</button></div></div>
 ${s.participants.length?`<div class="scroll"><table class="t stack"><thead><tr><th>მონაწილე</th><th>ელფოსტა</th><th>კოდი</th><th>დამატებითი დრო (წთ)</th><th>სტატუსი</th></tr></thead><tbody>${s.participants.sort((a,b)=>a.full_name.localeCompare(b.full_name,'ka')).map(p=>`<tr><td>${esc(p.full_name)}</td><td>${esc(p.email||'')}</td><td class="mono">${esc(p.code)}</td><td><input type="number" min="0" value="${p.extra_min}" data-c="extra" data-p="${p.id}" aria-label="დამატებითი დრო"></td><td>${st(p.id)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="sub">მონაწილეები ჯერ არ არის.</p>'}</section>`).join(''):'<div class="empty">სესია ჯერ არ არის.</div>'}`;
}

/* ================= STAFF: monitor ================= */
const MON={sid:null,sel:null,atts:[],alerted:new Set(),alerts:[],lastEv:0,q:'',filter:'all',sound:store.get('tp-sound',false),test:null,wall:store.get('tp-wall',true),ch:{},thumbs:{},live:null};
async function vMonitor(){
 SS=await q(sb.from('sessions').select('id,name,starts_at,test_id,tests(name,mode,threshold_yellow,threshold_red)').order('starts_at',{ascending:false}));
 if(!SS.length)return '<div class="empty">სესია ჯერ არ არის.</div>';
 if(!MON.sid||!SS.find(s=>s.id===MON.sid)){const today=SS.find(s=>new Date(s.starts_at).toDateString()===new Date().toDateString());MON.sid=(today||SS[0]).id}
 const s=SS.find(x=>x.id===MON.sid);MON.test=s.tests;
 setTimeout(()=>{monPoll();polls.push(setInterval(monPoll,4000))});
 return `<div class="head"><div><h1>ცოცხალი მონიტორინგი</h1><p class="sub">AI მხოლოდ ნიშნავს საეჭვო მომენტებს — გადაწყვეტილებას იღებს ზედამხედველი</p></div>
 <div class="acts"><select id="msid" data-c="msid" aria-label="სესია">${SS.map(x=>`<option value="${x.id}"${x.id===MON.sid?' selected':''}>${esc(x.name)} · ${fmt(x.starts_at)}</option>`).join('')}</select><label class="chk"><input type="checkbox" data-c="wall"${MON.wall?' checked':''}> კამერების ბადე</label><label class="chk"><input type="checkbox" data-c="snd"${MON.sound?' checked':''}> ხმოვანი სიგნალი</label></div></div>
 <div class="kpis" id="mkpi"></div>
 <div class="grid2"><section class="panel"><div class="bar"><input type="search" data-c="mq" placeholder="მონაწილის ძებნა" value="${esc(MON.q)}" aria-label="ძებნა"><select data-c="mf" aria-label="ფილტრი">${[['all','ყველა'],['r','წითელი'],['y','ყვითელი'],['pause','პაუზაზე'],['off','კამერა/კავშირი შეწყვეტილი']].map(([k,v])=>`<option value="${k}"${MON.filter===k?' selected':''}>${v}</option>`).join('')}</select></div>
 <div class="seats${MON.wall?' wall':''}" id="seats"></div>
 <div class="legend"><span><i style="background:var(--ok)"></i>ნორმა</span><span><i style="background:var(--warn)"></i>ყურადღება</span><span><i style="background:var(--bad)"></i>მაღალი რისკი</span><span><i style="box-shadow:inset 0 0 0 2px var(--warn)"></i>პაუზა</span><span><i class="cell off" style="display:inline-block"></i>კადრი არ მოდის 60+ წმ</span><span><i style="background:color-mix(in srgb,var(--mute) 35%,transparent)"></i>დასრულებული</span></div></section>
 <div class="steps"><section class="panel" id="mdet"><h2>მონაწილე</h2><p class="sub">აირჩიეთ ადგილი ბადეზე.</p></section><section class="panel"><h2>შეტყობინებები</h2><div class="feed" id="mfeed"><p class="sub">წითელი შეტყობინებები ჯერ არ არის.</p></div></section></div></div>`;
}
const monTh=()=>({y:MON.test?.threshold_yellow??30,r:MON.test?.threshold_red??70});
const stale=a=>STRICT.has(MON.test?.mode)&&a.status==='run'&&(!a.last_frame_at||now()-Date.parse(a.last_frame_at)>60000)&&now()-Date.parse(a.started_at)>60000;
function cellCls(a){const th=monTh();let c='cell';if(a.status==='done')c+=' done';else if(a.status==='terminated')c+=' term';else if(a.status==='paused')c+=' pause';else if(stale(a))c+=' off';else c+=a.risk>=th.r?' r':a.risk>=th.y?' y':'';if(MON.sel===a.id)c+=' sel';
 const f=MON.filter,s=MON.q.toLowerCase(),hit=(f==='all'||(f==='r'&&a.risk>=th.r&&a.status==='run')||(f==='y'&&a.risk>=th.y&&a.risk<th.r)||(f==='pause'&&a.status==='paused')||(f==='off'&&stale(a)))&&(!s||a.name.toLowerCase().includes(s));return c+(hit?'':' dim')}
async function monPoll(){
 if(VIEW!=='monitor')return;
 try{
  const atts=await q(sb.from('attempts').select('id,token,status,risk,deadline,started_at,submitted_at,last_frame_at,warning,question_ids,participants(full_name)').eq('session_id',MON.sid).order('started_at'));
  MON.atts=atts.map(a=>({...a,name:a.participants?.full_name||'?',risk:+a.risk}));
  monChannels();
  if(MON.wall&&(!MON.fbAt||now()-MON.fbAt>15000)){MON.fbAt=now();const need=MON.atts.filter(x=>['run','paused'].includes(x.status)&&!(MON.thumbAt?.[x.id]>now()-15000)).map(x=>x.id);
   if(need.length){const fr=await q(sb.from('attempts').select('id,last_frame').in('id',need.slice(0,60)));for(const r of fr)if(r.last_frame&&!(MON.thumbAt?.[r.id]>now()-15000))MON.thumbs[r.id]=r.last_frame}}
  const th=monTh();
  for(const a of MON.atts)if(a.risk>=th.r&&a.status==='run'&&!MON.alerted.has(a.id)){MON.alerted.add(a.id);MON.alerts.unshift({t:now(),id:a.id,name:a.name,txt:'რისკის ქულა '+Math.round(a.risk)});beep()}
  if(MON.atts.length){const ev=await q(sb.from('events').select('id,attempt_id,kind,detail,weight,at').in('attempt_id',MON.atts.map(a=>a.id)).gt('id',MON.lastEv).order('id').limit(200));
   for(const e of ev){MON.lastEv=Math.max(MON.lastEv,e.id);if(e.weight>=20){const a=MON.atts.find(x=>x.id===e.attempt_id);MON.alerts.unshift({t:Date.parse(e.at),id:e.attempt_id,name:a?.name||'?',txt:e.detail||SIG[e.kind],ev:e.id})}}
   if(MON.alerts.length>60)MON.alerts.length=60}
  monDraw();
 }catch(e){console.warn(e)}
}
function monDraw(){
 const seats=$('#seats');if(!seats)return;const L=MON.atts,th=monTh();
 seats.classList.toggle('wall',!!MON.wall);
 if(seats.children.length!==L.length||seats.dataset.wall!==String(!!MON.wall)){seats.dataset.wall=String(!!MON.wall);seats.innerHTML=L.map(a=>`<button class="${cellCls(a)}" data-a="msel" data-id="${a.id}" title="${esc(a.name)} · რისკი ${Math.round(a.risk)}" aria-label="${esc(a.name)}">${MON.wall?`<b class="ini" aria-hidden="true">${esc(a.name.split(/\s+/).map(w=>w[0]||'').slice(0,2).join(''))}</b><img alt=""><span>${esc(a.name)}</span>`:''}</button>`).join('')||'<p class="sub" style="grid-column:1/-1">ამ სესიაზე ჯერ არავინ დაწყებულა.</p>'}
 else L.forEach((a,i)=>{const c=seats.children[i],k=cellCls(a);if(c.className!==k)c.className=k;c.title=a.name+' · რისკი '+Math.round(a.risk)});
 if(MON.wall)L.forEach((a,i)=>{const im=seats.children[i]?.querySelector('img');if(im&&MON.thumbs[a.id]&&im.src!==MON.thumbs[a.id])im.src=MON.thumbs[a.id]});
 const run=L.filter(a=>a.status==='run');
 $('#mkpi').innerHTML=[[L.length,'დაიწყო',''],[run.length,'მიმდინარე',''],[L.filter(a=>a.status==='done').length,'დასრულებული',''],[run.filter(a=>a.risk>=th.y&&a.risk<th.r).length,'ყვითელი','yel'],[run.filter(a=>a.risk>=th.r).length,'წითელი','red'],[L.filter(stale).length,'კამერა არ მოდის','']].map(([n,l,c])=>`<div class="kpi ${c}"><b>${n}</b><span>${l}</span></div>`).join('');
 $('#mfeed').innerHTML=MON.alerts.length?MON.alerts.slice(0,30).map(al=>`<div class="alert"><div class="row" style="justify-content:space-between"><b>${esc(al.name)}</b><time class="sub">${fmtS(al.t)}</time></div><div>${esc(al.txt)}</div><div class="acts" style="margin-top:6px"><button class="btn sm" data-a="msel" data-id="${al.id}">გახსნა</button>${al.ev?`<button class="btn sm" data-a="fa" data-ev="${al.ev}">ცრუ განგაში</button>`:''}</div></div>`).join(''):'<p class="sub">წითელი შეტყობინებები ჯერ არ არის.</p>';
 if(MON.sel)monDet();
}
async function monDet(){
 const el=$('#mdet'),a=MON.atts.find(x=>x.id===MON.sel);if(!el||!a)return;
 const [fr,evs,snaps,chat]=await Promise.all([q(sb.from('attempts').select('last_frame,last_frame_at').eq('id',a.id).single()),q(sb.from('events').select('*').eq('attempt_id',a.id).order('id',{ascending:false}).limit(30)),q(sb.from('snapshots').select('id,img,at').eq('attempt_id',a.id).order('id',{ascending:false}).limit(8)),q(sb.from('chat').select('*').eq('attempt_id',a.id).order('id'))]);
 if(MON.sel!==a.id||!$('#mdet'))return;
 const keep=el.querySelector('#mc-in')?.value||'',focus=document.activeElement?.id==='mc-in',th=monTh(),oldV=el.querySelector('#mlive');
 const left=a.deadline?Math.max(0,Math.round((Date.parse(a.deadline)-now())/6e4)):null;
 el.innerHTML=`<div class="head" style="margin-bottom:8px"><div><h2 style="margin:0">${esc(a.name)}</h2><p class="sub">${a.status==='paused'?'პაუზაზე':a.status==='terminated'?'შეწყვეტილი':a.status==='done'?'დასრულებული':'მიმდინარე'}${left!=null&&a.status==='run'?` · დარჩა ${left} წთ`:''} · ბოლო კადრი ${fr.last_frame_at?fmtS(fr.last_frame_at):'—'}</p></div><span class="chip ${riskCls(a.risk,th.y,th.r)}">რისკი ${Math.round(a.risk)}</span></div>
 ${MON.live&&MON.live.id===a.id?`<div class="livebox"><video id="mlive" class="video" autoplay playsinline controls></video><span class="livetag">${MON.live.state==='connected'?'● პირდაპირ':'დაკავშირება…'}</span></div>`:fr.last_frame||MON.thumbs[a.id]?`<img class="video" src="${esc(MON.thumbs[a.id]||fr.last_frame)}" alt="ბოლო კადრი">`:'<div class="video" style="display:grid;place-items:center;color:#9ab">კადრი არ არის</div>'}
 ${STRICT.has(MON.test?.mode)&&['run','paused'].includes(a.status)?`<div class="acts" style="margin-top:8px">${MON.live&&MON.live.id===a.id?'<button class="btn sm" data-a="mlive">■ ვიდეოს გამორთვა</button>':'<button class="btn sm dark" data-a="mlive">▶ პირდაპირი ვიდეო და ხმა</button>'}${MON.live&&MON.live.id===a.id&&MON.live.err?`<span class="hint">${esc(MON.live.err)}</span>`:''}</div>`:''}
 <div class="acts" style="margin-top:10px"><button class="btn sm" data-a="mact" data-k="warn">გაფრთხილება</button><button class="btn sm" data-a="mact" data-k="${a.status==='paused'?'resume':'pause'}">${a.status==='paused'?'გაგრძელება':'პაუზა'}</button><button class="btn sm" data-a="mact" data-k="add_time">+5 წთ</button><button class="btn sm bad" data-a="mact" data-k="terminate"${['done','terminated'].includes(a.status)?' disabled':''}>შეწყვეტა</button></div>
 ${snaps.length?`<h3 style="margin-top:12px">შენახული კადრები</h3><div class="thumbs">${snaps.map(s=>`<a href="#" data-a="snap" data-src="${esc(s.img)}" title="${fmtS(s.at)}"><img src="${esc(s.img)}" alt="${fmtS(s.at)}"></a>`).join('')}</div>`:''}
 <h3 style="margin-top:12px">მოვლენები</h3><div style="max-height:160px;overflow:auto">${evs.length?evs.map(e=>`<div class="ev"><span>${esc(e.detail||SIG[e.kind])}${e.false_alarm?' <span class="chip">ცრუ განგაში</span>':''}</span><time>${fmtS(e.at)} · +${+e.weight}</time></div>`).join(''):'<p class="sub">მოვლენები არ არის</p>'}</div>
 <h3 style="margin-top:12px">ჩატი</h3><div class="chat">${chat.map(m=>`<div class="msg ${m.from_proctor?'me':''}">${esc(m.body)}</div>`).join('')||'<p class="sub" style="margin:0">შეტყობინებები არ არის</p>'}</div>
 <div class="row"><input id="mc-in" placeholder="შეტყობინება ან გაფრთხილების ტექსტი" value="${esc(keep)}" style="flex:1" aria-label="შეტყობინება"><button class="btn sm dark" data-a="msend">გაგზავნა</button></div>`;
 if(focus){const i=$('#mc-in');i.focus();i.setSelectionRange(i.value.length,i.value.length)}
 if(oldV&&MON.live?.id===a.id){const nv=$('#mlive');if(nv)nv.replaceWith(oldV)}
 const lv=$('#mlive');if(lv&&MON.live?.stream&&lv.srcObject!==MON.live.stream){lv.srcObject=MON.live.stream;lv.play?.().catch(()=>{})}
}
/* ---------- live view (proctor side) ---------- */
const meId=crypto.randomUUID();
function monChannels(){
 const want=new Map(MON.atts.filter(a=>['run','paused'].includes(a.status)&&STRICT.has(MON.test?.mode)).map(a=>[a.id,a]));
 for(const id of Object.keys(MON.ch))if(!want.has(id)){sb.removeChannel(MON.ch[id]);delete MON.ch[id];if(MON.live?.id===id)liveStop()}
 for(const [id,a] of want)if(!MON.ch[id]){
  MON.ch[id]=sb.channel('live-'+a.token,{config:{broadcast:{self:false}}})
   .on('broadcast',{event:'thumb'},({payload})=>{if(typeof payload?.img==='string'&&payload.img.startsWith('data:image/jpeg')){MON.thumbs[id]=payload.img;(MON.thumbAt=MON.thumbAt||{})[id]=now();if(MON.wall){const i=MON.atts.findIndex(x=>x.id===id),im=$('#seats')?.children[i]?.querySelector('img');if(im)im.src=payload.img}}})
   .on('broadcast',{event:'rtc'},({payload})=>liveRtcM(id,payload).catch(e=>console.warn('rtc',e)))
   .subscribe()}
 const t=now();if(!MON.hb||t-MON.hb>5000){MON.hb=t;for(const [id,ch] of Object.entries(MON.ch))if(MON.wall||MON.sel===id)ch.send({type:'broadcast',event:'watch',payload:{}})}
}
async function liveStart(id){
 liveStop();const ch=MON.ch[id];if(!ch)return toast('მონაწილე ამ წამს არ არის დაკავშირებული');
 const pc=new RTCPeerConnection(ICE),stream=new MediaStream();MON.live={id,pc,stream,state:'new',err:'',pend:[]};
 pc.ontrack=e=>{stream.addTrack(e.track);const v=$('#mlive');if(v&&v.srcObject!==stream){v.srcObject=stream;v.play?.().catch(()=>{})}};
 pc.onicecandidate=e=>{if(e.candidate)ch.send({type:'broadcast',event:'rtc',payload:{type:'ice',to:'p',from:meId,c:e.candidate.toJSON()}})};
 pc.onconnectionstatechange=()=>{if(MON.live?.pc!==pc)return;MON.live.state=pc.connectionState;if(pc.connectionState==='failed')MON.live.err='პირდაპირი კავშირი ვერ დამყარდა (მონაწილის ქსელი ბლოკავს). კადრები კვლავ მოდის.';const tg=document.querySelector('.livetag');if(tg)tg.textContent=pc.connectionState==='connected'?'● პირდაპირ':pc.connectionState==='failed'?'ვერ დაკავშირდა':'დაკავშირება…';if(pc.connectionState==='failed')monDet()};
 MON.live.timer=setTimeout(()=>{if(MON.live?.pc===pc&&pc.connectionState!=='connected'){MON.live.err='მონაწილე არ პასუხობს ან ქსელი ბლოკავს ვიდეოს.';monDet()}},15000);
 ch.send({type:'broadcast',event:'rtc',payload:{type:'want',from:meId}});
 monDet();
}
async function liveRtcM(id,m){
 const L=MON.live;if(!L||L.id!==id||m.to!==meId)return;
 if(m.type==='offer'){await L.pc.setRemoteDescription(m.sdp);for(const c of L.pend)try{await L.pc.addIceCandidate(c)}catch(_){}L.pend=[];await L.pc.setLocalDescription(await L.pc.createAnswer());MON.ch[id]?.send({type:'broadcast',event:'rtc',payload:{type:'answer',to:'p',from:meId,sdp:L.pc.localDescription.toJSON()}})}
 else if(m.type==='ice'){if(!L.pc.remoteDescription){L.pend.push(m.c);return}try{await L.pc.addIceCandidate(m.c)}catch(_){}}
}
function liveStop(){const L=MON.live;if(!L)return;MON.live=null;clearTimeout(L.timer);try{MON.ch[L.id]?.send({type:'broadcast',event:'rtc',payload:{type:'stop',to:'p',from:meId}})}catch(_){}try{L.pc.close()}catch(_){}L.stream.getTracks().forEach(t=>t.stop())}
function monCleanup(){liveStop();for(const ch of Object.values(MON.ch))sb.removeChannel(ch);MON.ch={};MON.hb=0}

function beep(){if(!MON.sound)return;try{const c=MON.ac||(MON.ac=new (window.AudioContext||window.webkitAudioContext)()),o=c.createOscillator(),g=c.createGain();o.frequency.value=880;g.gain.value=0.08;o.connect(g).connect(c.destination);o.start();o.stop(c.currentTime+0.25)}catch(_){}}

/* ================= STAFF: grading ================= */
let GQ=[];
async function vGrading(){
 const rows=await q(sb.from('answers').select('attempt_id,question_id,value,score,attempts!inner(status,test_id,tests(name)),questions!inner(type,body,points,answer_key,payload)').is('score',null).in('attempts.status',['done','terminated']).in('questions.type',['short','essay','file','code']).limit(60));
 GQ=rows;
 const blind=a=>'მონაწილე #'+String(hash(a)%9000+1000);
 return `<div class="head"><div><h1>ხელით შეფასება</h1><p class="sub">${rows.length}${rows.length===60?'+':''} პასუხი ელოდება · ანონიმური შეფასება · ქულა მაშინვე აისახება შედეგში</p></div></div>
 ${rows.length?rows.map((r,i)=>{const qq=r.questions,v=r.value,k=qq.answer_key||{};let hint='';
  if(qq.type==='short'||qq.type==='essay'){const txt=String(v||'').toLowerCase(),words=txt.split(/\s+/).filter(Boolean).length,kw=k.kw||[],hits=kw.filter(w=>txt.includes(w.toLowerCase())).length;hint=`<p class="hint" style="margin:8px 0">${words} სიტყვა${kw.length?` · საკვანძო სიტყვები ${hits}/${kw.length} (${esc(kw.join(', '))})`:''}</p>`}
  if(qq.type==='code')hint=`<p class="hint" style="margin:8px 0"><button class="btn sm" data-a="grun" data-i="${i}">ტესტების გაშვება (${(k.tests||[]).length})</button> <span id="grun-${i}"></span></p>`;
  return `<article class="panel" style="margin-bottom:12px"><div class="qmeta"><span class="chip pink">${TYPES[qq.type]}</span><span class="chip">${esc(r.attempts.tests?.name||'')}</span><span>${blind(r.attempt_id)}</span></div>
 <p style="margin-top:8px"><b>${tex(qq.body)}</b></p>
 <div class="prev" style="white-space:pre-wrap${qq.type==='code'?';font-family:JetBrains Mono,monospace;font-size:14px':''}">${qq.type==='file'?(v&&v.data?`<a href="${esc(v.data)}" download="${esc(v.name)}">${esc(v.name)}</a> (${Math.round((v.size||0)/1024)} კბ)`:'ფაილი არ ატვირთულა'):esc(v??'— პასუხი არ არის —')}</div>${hint}
 <div class="row"><label class="f" style="max-width:10em">ქულა (0–${+qq.points})<input type="number" min="0" max="${+qq.points}" step="0.5" id="g-${i}"></label><label class="f">კომენტარი<input id="gc-${i}" placeholder="არასავალდებულო"></label><button class="btn pri" data-a="gsave" data-i="${i}">შენახვა</button></div></article>`}).join(''):'<div class="empty">რიგი ცარიელია. ყველა ღია პასუხი შეფასებულია.</div>'}`;
}

/* ================= STAFF: results ================= */
let RT=null,RS=null;
const mean=a=>a.reduce((s,x)=>s+x,0)/(a.length||1);
const corr=(x,y)=>{const mx=mean(x),my=mean(y);let n=0,dx=0,dy=0;for(let i=0;i<x.length;i++){n+=(x[i]-mx)*(y[i]-my);dx+=(x[i]-mx)**2;dy+=(y[i]-my)**2}return dx&&dy?n/Math.sqrt(dx*dy):0};
async function vResults(){
 TS=await q(sb.from('tests').select('*').order('updated_at',{ascending:false}));
 if(!TS.length)return '<div class="empty">ტესტი ჯერ არ არის.</div>';
 if(!RT||!TS.find(t=>t.id===RT))RT=TS[0].id;const t=TS.find(x=>x.id===RT);
 const atts=await q(sb.from('attempts').select('id,status,score,max_score,risk,started_at,submitted_at,participants(full_name,email),sessions(name),answers(question_id,score)').eq('test_id',RT).in('status',['done','terminated']).order('submitted_at',{ascending:false}));
 const rows=atts.map(a=>{const pend=a.answers.filter(x=>x.score==null).length;const pct=a.max_score?Math.max(0,a.score/a.max_score*100):0;return {a,pct,pend:t.mode==='survey'?0:pend}});
 const pcts=rows.map(r=>r.pct).sort((x,y)=>x-y),avg=mean(pcts),sd=Math.sqrt(mean(pcts.map(x=>(x-avg)**2))),pass=rows.filter(r=>r.pct>=t.pass_pct&&!r.pend&&r.a.status==='done').length;
 const qids=[...new Set(atts.flatMap(a=>a.answers.map(x=>x.question_id)))];
 const qrows=qids.length?await q(sb.from('questions').select('id,body,type,points').in('id',qids)):[];
 const items=qrows.map(qq=>{const rs=rows.filter(r=>r.a.answers.some(x=>x.question_id===qq.id&&x.score!=null));const xs=rs.map(r=>Math.max(0,r.a.answers.find(x=>x.question_id===qq.id).score)/qq.points),ys=rs.map(r=>r.pct);return {qq,n:rs.length,p:mean(xs),d:corr(xs,ys)}}).filter(i=>i.n>2).sort((a,b)=>a.d-b.d);
 RS={t,rows,items};
 const bins=Array(10).fill(0);pcts.forEach(p=>bins[Math.min(9,Math.floor(p/10))]++);const bm=Math.max(1,...bins);
 return `<div class="head"><div><h1>${rows.length&&t.mode!=='survey'?`საშუალო ${Math.round(avg)}%, გავიდა ${pass} / ${rows.length}`:'შედეგები'}</h1><p class="sub">${esc(t.name)} · ზღვარი ${t.pass_pct}%</p></div>
 <div class="acts"><select data-c="rt" aria-label="ტესტი">${TS.map(x=>`<option value="${x.id}"${x.id===RT?' selected':''}>${esc(x.name)}</option>`).join('')}</select><button class="btn" data-a="rcsv"${rows.length?'':' disabled'}>შედეგები (CSV)</button><button class="btn" data-a="icsv"${items.length?'':' disabled'}>კითხვების ანალიზი (CSV)</button></div></div>
 ${rows.length?`<div class="kpis"><div class="kpi"><b>${rows.length}</b><span>მცდელობა</span></div><div class="kpi"><b>${Math.round(avg)}%</b><span>საშუალო</span></div><div class="kpi"><b>${Math.round(pcts[Math.floor(pcts.length/2)])}%</b><span>მედიანა</span></div><div class="kpi"><b>${Math.round(sd)}</b><span>სტანდ. გადახრა</span></div><div class="kpi grn"><b>${Math.round(pass/rows.length*100)}%</b><span>გასვლის მაჩვენებელი</span></div><div class="kpi yel"><b>${rows.filter(r=>r.pend).length}</b><span>ელოდება შეფასებას</span></div></div>
 <div class="grid2"><section class="panel"><h2>ქულების განაწილება</h2><div class="hist">${bins.map((b,i)=>`<div class="hrow"><span>${i*10}–${i*10+10}%</span><div class="hbar"><i class="${i*10>=t.pass_pct?'p':''}" style="width:${b/bm*100}%"></i></div><span class="n">${b}</span></div>`).join('')}</div><p class="hint" style="margin:10px 0 0">ლურჯი: ზღვარს ზემოთ</p></section>
 <section class="panel"><h2>კითხვების ანალიზი</h2><p class="hint">p = სწორად გაცემის წილი; r = კავშირი საერთო ქულასთან. r &lt; 0.2 მოითხოვს გადახედვას. საჭიროა მინიმუმ 3 პასუხი.</p><div class="scroll" style="max-height:330px;overflow:auto"><table class="t"><thead><tr><th>კითხვა</th><th class="n">n</th><th class="n">p</th><th class="n">r</th></tr></thead><tbody>${items.map(i=>`<tr><td>${tex(plain(i.qq.body)).slice(0,400)} ${i.d<0.2?'<span class="chip bad">გადასახედი</span>':''}</td><td class="n">${i.n}</td><td class="n">${i.p.toFixed(2)}</td><td class="n">${i.d.toFixed(2)}</td></tr>`).join('')||'<tr><td colspan="4" class="sub">მონაცემები ჯერ არ ჰყოფნის</td></tr>'}</tbody></table></div></section></div>
 <section class="panel" style="margin-top:18px"><h2>მონაწილეები</h2><div class="scroll"><table class="t stack"><thead><tr><th>მონაწილე</th><th>სესია</th><th>დასრულდა</th><th class="n">ქულა</th><th class="n">%</th><th>სტატუსი</th><th class="n">რისკი</th><th></th></tr></thead><tbody>${rows.sort((a,b)=>b.pct-a.pct).map((r,i)=>`<tr><td>${esc(t.mode==='survey'?'ანონიმური':r.a.participants?.full_name)}</td><td>${esc(r.a.sessions?.name||'')}</td><td>${fmt(r.a.submitted_at)}</td><td class="n">${r2(+r.a.score)} / ${+r.a.max_score}</td><td class="n">${Math.round(r.pct)}</td><td>${r.a.status==='terminated'?'<span class="chip bad">შეწყვეტილი</span>':r.pend?'<span class="chip warn">შეფასების მოლოდინში</span>':r.pct>=t.pass_pct?'<span class="chip ok">გავიდა</span>':'<span class="chip">ვერ გავიდა</span>'}</td><td class="n"><span class="chip ${riskCls(+r.a.risk,t.threshold_yellow,t.threshold_red)}">${Math.round(r.a.risk)}</span></td><td><div class="acts"><button class="btn sm" data-a="rep" data-id="${r.a.id}">ანგარიში</button>${!r.pend&&r.pct>=t.pass_pct&&r.a.status==='done'&&t.mode!=='survey'?`<button class="btn sm" data-a="cert" data-id="${r.a.id}">სერტიფიკატი</button>`:''}</div></td></tr>`).join('')}</tbody></table></div></section>`:'<div class="empty">ამ ტესტზე დასრულებული მცდელობა ჯერ არ არის.</div>'}`;
}
async function report(id){
 const r=RS.rows.find(x=>x.a.id===id),t=RS.t;
 modal('<p class="sub"><span class="spin"></span> იტვირთება…</p>',true);
 try{
  const [evs,snaps,ans]=await Promise.all([q(sb.from('events').select('*').eq('attempt_id',id).order('id')),q(sb.from('snapshots').select('img,at').eq('attempt_id',id).order('id')),q(sb.from('answers').select('value,score,grader_comment,questions(type,body,points,answer_key,payload)').eq('attempt_id',id))]);
  await audit(`ნახა ანგარიში და კადრები: ${r.a.participants?.full_name}`);
  modal(`<h2>${esc(r.a.participants?.full_name)}: ქრონოლოგიური ანგარიში</h2><p class="sub">${esc(t.name)} · დაწყება ${fmt(r.a.started_at)} · დასრულება ${fmt(r.a.submitted_at)} · რისკი ${Math.round(r.a.risk)}</p>
  <h3>მოვლენები</h3>${evs.map(e=>`<div class="ev"><span>${esc(e.detail||SIG[e.kind])}${e.false_alarm?' <span class="chip">ცრუ განგაში</span>':''}</span><time>${fmtS(e.at)} · +${+e.weight}</time></div>`).join('')||'<p class="sub">მოვლენები არ დაფიქსირებულა</p>'}
  ${snaps.length?`<h3 style="margin-top:14px">კადრები</h3><div class="thumbs">${snaps.map(s=>`<a href="#" data-a="snap" data-src="${esc(s.img)}"><img src="${esc(s.img)}" alt="${fmtS(s.at)}" title="${fmtS(s.at)}"></a>`).join('')}</div>`:''}
  <h3 style="margin-top:14px">პასუხები</h3><div class="scroll"><table class="t stack"><thead><tr><th>კითხვა</th><th>პასუხი</th><th>სწორი</th><th class="n">ქულა</th></tr></thead><tbody>${ans.map(x=>`<tr><td>${tex(plain(x.questions.body))}</td><td>${esc(typeof x.value==='object'&&x.value?(x.value.name||JSON.stringify(x.value)):x.value??'—').slice(0,300)}</td><td>${tex(correctText(x.questions))}</td><td class="n">${x.score==null?'—':+x.score} / ${+x.questions.points}${x.grader_comment?`<br><span class="sub">${esc(x.grader_comment)}</span>`:''}</td></tr>`).join('')}</tbody></table></div>
  <div class="foot"><button class="btn" data-a="close">დახურვა</button></div>`,true);
 }catch(e){close();fail(e)}
}
function cert(id){
 const r=RS.rows.find(x=>x.a.id===id),t=RS.t,code='CRT-'+id.replace(/-/g,'').slice(0,10).toUpperCase();
 audit(`გაიცა სერტიფიკატი ${code}: ${r.a.participants?.full_name}`);
 modal(`<div class="cert"><svg width="44" height="44" viewBox="0 0 28 28" aria-hidden="true"><rect x="2" y="2" width="24" height="24" rx="3" fill="#0469b8"/><path d="M8 14.5l4 4 8-9" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg><p class="sub">${esc($('#orgname').textContent)}</p><h2>სერტიფიკატი</h2><p>ადასტურებს, რომ</p><p style="font-size:24px;font-weight:700;margin:6px 0">${esc(r.a.participants?.full_name)}</p><p>წარმატებით ჩააბარა ტესტი „${esc(t.name)}“<br>შედეგი: <b>${Math.round(r.pct)}%</b> · ${new Date(r.a.submitted_at).toLocaleDateString('ka-GE')}</p><p class="mono" style="margin-top:18px">შემოწმების კოდი: ${code}<br><span style="font-size:12px">${esc(location.origin+location.pathname)}#verify</span></p></div>
 <div class="foot no-print"><button class="btn" data-a="close">დახურვა</button><button class="btn pri" data-a="print">ბეჭდვა / PDF</button></div>`);
}

/* ================= STAFF: admin ================= */
async function vAdmin(){
 const [log,staff,set]=await Promise.all([q(sb.from('audit_log').select('*').order('id',{ascending:false}).limit(300)),q(sb.from('staff').select('*').order('created_at')),q(sb.from('settings').select('*').single())]);
 return `<div class="head"><div><h1>აუდიტი და მომხმარებლები</h1><p class="sub">ვინ რა შეცვალა და ვინ ნახა ჩანაწერი · როლები · პარამეტრები</p></div></div>
 <div class="grid2"><section class="panel"><h2>აუდიტის ჟურნალი</h2><div class="scroll" style="max-height:600px;overflow:auto">${log.length?`<table class="t stack"><thead><tr><th>დრო</th><th>ვინ</th><th>ქმედება</th></tr></thead><tbody>${log.map(e=>`<tr><td class="n">${fmt(e.at)}</td><td>${esc(e.actor_label)}</td><td>${esc(e.action)}</td></tr>`).join('')}</tbody></table>`:'<p class="sub">ჩანაწერი ჯერ არ არის</p>'}</div></section>
 <div class="steps"><section class="panel"><h2>პერსონალი</h2><table class="t"><tbody>${staff.map(s=>`<tr><td>${esc(s.full_name)}</td><td>${ROLES[s.role]}</td></tr>`).join('')}</tbody></table>
 <h3 style="margin-top:14px">როლის მინიჭება</h3><p class="hint">თანამშრომელი ჯერ თავად დარეგისტრირდება „პერსონალის შესვლა“ გვერდზე, შემდეგ აქ მიანიჭებთ როლს მის ელფოსტაზე.</p>
 <form data-f="role"><label class="f">ელფოსტა<input id="re" type="email" required></label><label class="f">სახელი და გვარი<input id="rn" required></label><label class="f">როლი<select id="rr">${Object.entries(ROLES).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}<option value="none">როლის მოხსნა</option></select></label><button class="btn pri" type="submit">მინიჭება</button></form></section>
 <section class="panel"><h2>ორგანიზაცია</h2><form data-f="org"><label class="f">სახელი<input id="on" value="${esc(set.org_name)}"></label><label class="f">ჩანაწერების შენახვის ვადა (დღე)<input id="or" type="number" min="7" value="${set.retention_days}"></label><button class="btn pri" type="submit">შენახვა</button></form></section></div></div>`;
}

/* ================= events ================= */
const ACT={
 mbg:(d,b,e)=>{if(e.target===b)close()},side:()=>document.body.classList.toggle('side-open'),close,reload:()=>location.reload(),print:()=>window.print(),
 askyes:()=>{const cb=askCb;close();cb&&cb()},
 logout:async()=>{await sb.auth.signOut();ME=null;location.hash='staff';route()},
 authmode:()=>{AUTHMODE=AUTHMODE==='in'?'up':'in';render()},
 /* participant */
 camon:async()=>{if(await camStart(true)){render();setTimeout(attachVideo,50)}},
 capface:()=>{const f=frame(480);if(f){P.caps.face=f;render();setTimeout(attachVideo,50)}},
 capdoc:()=>{const f=frame(640);if(f){P.caps.doc=f;render();setTimeout(attachVideo,50)}},
 xstart:()=>{try{P.mic?.ac.resume()}catch(_){}startAttempt()},
 fs:async()=>{try{await document.documentElement.requestFullscreen()}catch(_){}render()},
 xunlock:async()=>{const v=($('#xunl')?.value||'').trim();if(!v)return;try{const ok=await rpc('participant_unlock',{p_token:P.token,p_code:v});if(ok){P.st.unlocked=true;toast('ტესტი განიბლოკა');render()}else toast('კოდი არასწორია')}catch(e){fail(e)}},
 xgo:d=>goTo(+d.i),
 xnext:()=>{const idx=visibleIdx(),p=idx.indexOf(P.cur);if(p<idx.length-1)goTo(idx[p+1])},
 xprev:()=>{const idx=visibleIdx(),p=idx.indexOf(P.cur);if(p>0)goTo(idx[p-1])},
 xflag:()=>{const id=P.qc[P.cur].id;P.flags=(P.flags||[]).includes(id)?P.flags.filter(x=>x!==id):[...(P.flags||[]),id];render()},
 xcheck:async()=>{const qq=P.qc[P.cur];try{await flush();P.fb[qq.id]=await rpc('participant_check',{p_token:P.token,p_question:qq.id});render()}catch(e){fail(e)}},
 xadnext:async()=>{try{await flush();await rpc('participant_adaptive_next',{p_token:P.token});await loadState();await loadQ(P.cur);render()}catch(e){fail(e)}},
 xsecnext:()=>ask('შემდეგ სექციაზე გადასვლა','ამ სექციაში დაბრუნება ვეღარ მოხერხდება.','გადასვლა',async()=>{try{await flush();await rpc('participant_next_section',{p_token:P.token});P.qc={};await loadState();await loadQ(P.cur);render()}catch(e){fail(e)}}),
 xsubmit:()=>{const inf=new Set(P.st.info_ids||[]);const un=P.st.question_ids.filter(id=>!inf.has(id)&&!P.answered.has(id)).length;ask('ტესტის დასრულება',`${un&&P.st.mode!=='adaptive'?`პასუხგაუცემელია ${un} კითხვა. `:''}დასრულების შემდეგ პასუხებს ვეღარ შეცვლით.`,'დასრულება',()=>finish())},
 xchat:chatModal,
 xcsend:async()=>{const v=$('#xc-in').value.trim();if(!v)return;try{await rpc('participant_chat',{p_token:P.token,p_body:v});await loadState();chatModal()}catch(e){fail(e)}},
 wok:async()=>{try{await rpc('participant_ack_warning',{p_token:P.token});P.st.warning=null;render()}catch(e){fail(e)}},
 xout:()=>{P.stage='code';P.code='';P.res=null;P.token=null;render()},
 ord:d=>{const qq=P.qc[P.cur];if(!qq||qq.id!==d.q)return;const items=qq.payload.items;let cur=Array.isArray(P.ans[qq.id])&&P.ans[qq.id].length===items.length?P.ans[qq.id].slice():items.slice();const i=+d.i,j=i+(+d.d);[cur[i],cur[j]]=[cur[j],cur[i]];setAns(qq.id,cur);render()},
 hot:(d,b,e)=>{if(VIEW!=='exam')return;const svg=b.closest('svg'),r=svg.getBoundingClientRect(),x=Math.round(((e.clientX-r.left)/r.width*12-6)*10)/10,y=-Math.round(((e.clientY-r.top)/r.height*12-6)*10)/10;setAns(d.q,{x,y});render()},
 /* bank */
 qedit:d=>qEdit(d.id),qsave:qSave,
 qhist:async d=>{const x=QS.find(y=>y.id===d.id);const h=await q(sb.from('question_history').select('*').eq('question_id',d.id).order('version',{ascending:false})).catch(()=>[]);modal(`<h2>ცვლილებების ისტორია</h2><p class="sub">მიმდინარე: ვერსია ${x.version} · ${fmt(x.row.updated_at)}</p>${h.map(v=>`<div class="ev"><span><b>ვერსია ${v.version}</b><br><span class="sub">${tex(plain(v.snapshot.body))}</span></span><time>${fmt(v.changed_at)}</time></div>`).join('')||'<p class="sub">წინა ვერსიები არ არის</p>'}<div class="foot"><button class="btn" data-a="close">დახურვა</button></div>`)},
 qdel:async d=>{try{await q(sb.from('questions').update({archived:true}).eq('id',d.id));await audit('კითხვა გადავიდა არქივში');render();toast('კითხვა არქივშია',async()=>{await sb.from('questions').update({archived:false}).eq('id',d.id);render()})}catch(e){fail(e)}},
 tpl:xlsTemplate,import:impOpen,impgo:impGo,
 qchild:d=>qEdit(null,d.id),qprev:qePrev,
 qoadd:()=>{qeSync();QE.opts.push('');qeBody()},
 qodel:d=>{qeSync();const i=+d.i;if(QE.opts.length<=2){toast('მინიმუმ 2 ვარიანტი');return}QE.opts.splice(i,1);QE.ans=QE.ans.filter(j=>j!==i).map(j=>j>i?j-1:j);qeBody()},
 fsel:d=>{F.folder=d.id||'';store.set('tp-folder',F.folder);render()},
 fedit:d=>fEdit(d.id),fsave:fSave,
 fdel:d=>{const f=FD.find(x=>x.id===d.id);if(!f)return;if(QS.some(x=>x.folder===f.id)){toast('ფოლდერში კითხვებია. ჯერ გადაიტანეთ ან დაარქივეთ ისინი.');return}ask('ფოლდერის წაშლა',`წაიშლება ფოლდერი „${f.name}“.`,'წაშლა',async()=>{try{await q(sb.from('folders').delete().eq('id',f.id));await audit('ფოლდერი წაიშალა: '+f.name);F.folder='';store.set('tp-folder','');render()}catch(e){fail(e)}},true)},
 /* tests */
 tedit:d=>tEdit(d.id),tsave:tSave,
 radd:()=>{const w=$('#te-rules');w.insertAdjacentHTML('beforeend',w.dataset.tpl)},
 rdel:(d,b)=>b.closest('[data-rule]').remove(),
 tstat:async d=>{const t=TS.find(x=>x.id===d.id);try{await q(sb.from('tests').update({status:d.s,updated_at:new Date().toISOString()}).eq('id',d.id));await audit(`ტესტი „${t.name}“: ${STAT[d.s]}`);render();toast('სტატუსი: '+STAT[d.s])}catch(e){fail(e)}},
 /* sessions */
 snew:()=>{const d=new Date();d.setHours(d.getHours()+1,0,0,0);modal(`<h2>ახალი სესია</h2><form data-f="snew"><label class="f">ტესტი<select id="sn-t">${TS.filter(t=>t.status==='published').map(t=>`<option value="${t.id}">${esc(t.name)} (${MODES[t.mode]})</option>`).join('')}</select></label>
 <label class="f">სესიის სახელი<input id="sn-n" required placeholder="მაგ. ჯგუფი A — დეკემბერი"></label>
 <div class="row"><label class="f">დაწყება<input type="datetime-local" id="sn-d" value="${localISO(d)}" required></label><label class="f">ხანგრძლივობა (წთ)<input type="number" id="sn-du" value="40" min="1"></label><label class="f">შესვლის ფანჯარა (წთ)<input type="number" id="sn-w" value="15" min="1"></label></div>
 <label class="f">ჯგუფი<input id="sn-g"></label><label class="f">მონაწილეები (თითო ხაზზე: სახელი გვარი; ელფოსტა)<textarea id="sn-p" placeholder="ნინო ბერიძე; nino@example.ge"></textarea></label>
 <p class="hint">სავარჯიშო და გამოკითხვის რეჟიმში შესვლის დრო არ იზღუდება.</p><p class="err" id="sn-err"></p>
 <div class="foot"><button class="btn" type="button" data-a="close">გაუქმება</button><button class="btn pri" type="submit">შექმნა და კოდების გენერაცია</button></div></form>`)},
 sdel:d=>ask('სესიის წაშლა','წაიშლება სესია და მისი მონაწილეები. თუ ვინმემ უკვე დაიწყო ტესტი, წაშლა არ მოხერხდება.','წაშლა',async()=>{try{await q(sb.from('sessions').delete().eq('id',d.id));await audit('სესია წაიშალა');render()}catch(e){toast(/foreign|violates/i.test(e.message)?'სესიას უკვე აქვს მცდელობები — წაშლა შეუძლებელია.':errText(e))}},true),
 pimp:d=>{modal(`<h2>მონაწილეების დამატება</h2><p class="sub">თითო ხაზზე ერთი მონაწილე: სახელი გვარი; ელფოსტა (ელფოსტა არასავალდებულოა). შეგიძლიათ ჩასვათ ორი სვეტი Excel-იდან.</p><textarea id="pi-t" style="min-height:200px" placeholder="ნინო ბერიძე; nino@example.ge"></textarea><div class="foot"><button class="btn" data-a="close">გაუქმება</button><button class="btn pri" data-a="pigo" data-id="${d.id}">დამატება</button></div>`)},
 pigo:async d=>{const L=parsePeople($('#pi-t').value);if(!L.length)return;try{await insertPeople(d.id,L);await audit(`სესიას დაემატა ${L.length} მონაწილე`);close();render();toast(L.length+' მონაწილე დაემატა')}catch(e){fail(e)}},
 pcsv:d=>{const s=SS.find(x=>x.id===d.id);download(`codes-${s.name}.csv`,'სახელი;ელფოსტა;კოდი;დამატებითი დრო\n'+s.participants.map(p=>[p.full_name,p.email||'',p.code,p.extra_min].map(csvCell).join(';')).join('\n'))},
 pprint:d=>{const s=SS.find(x=>x.id===d.id),url=location.origin+location.pathname;modal(`<div class="codes" style="grid-template-columns:repeat(auto-fill,minmax(16em,1fr))">${s.participants.map(p=>`<div class="panel" style="break-inside:avoid"><b>${esc(p.full_name)}</b><p class="sub" style="margin:4px 0">${esc(s.tests?.name)} · ${fmt(s.starts_at)}</p><p class="mono" style="font-size:22px;margin:6px 0">${esc(p.code)}</p><p class="hint" style="margin:0">${esc(url)}</p></div>`).join('')}</div><div class="foot no-print"><button class="btn" data-a="close">დახურვა</button><button class="btn pri" data-a="print">ბეჭდვა</button></div>`,true)},
 /* monitor */
 mlive:()=>{if(MON.live&&MON.live.id===MON.sel){liveStop();monDet()}else liveStart(MON.sel)},
 msel:d=>{if(MON.live&&MON.live.id!==d.id)liveStop();MON.sel=d.id;MON.hb=0;monDraw();$('#mdet')?.scrollIntoView({behavior:'smooth',block:'nearest'})},
 mact:d=>{const a=MON.atts.find(x=>x.id===MON.sel);if(!a)return;const txt=$('#mc-in')?.value.trim();
  const go=async()=>{try{await rpc('proctor_action',{p_attempt:a.id,p_action:d.k,p_text:d.k==='warn'?(txt||'გთხოვთ, უყურეთ ეკრანს და ნუ ესაუბრებით სხვებს.'):d.k==='add_time'?'5':null});if($('#mc-in'))$('#mc-in').value='';toast('შესრულდა');monPoll()}catch(e){fail(e)}};
  if(d.k==='terminate')ask('ტესტის შეწყვეტა',`${a.name}: ტესტი შეწყდება და შეფასდება გაცემული პასუხებით. გადაწყვეტილება აისახება აუდიტის ჟურნალში.`,'შეწყვეტა',go,true);else go()},
 msend:async()=>{const v=$('#mc-in').value.trim();if(!v||!MON.sel)return;try{await q(sb.from('chat').insert({attempt_id:MON.sel,from_proctor:true,body:v}));$('#mc-in').value='';monDet()}catch(e){fail(e)}},
 fa:async d=>{try{await rpc('proctor_false_alarm',{p_event:+d.ev});MON.alerts=MON.alerts.filter(a=>a.ev!==+d.ev);await audit('ცრუ განგაში მოინიშნა');monPoll()}catch(e){fail(e)}},
 snap:(d,b,e)=>{e.preventDefault();modal(`<img src="${esc(d.src)}" alt="" style="width:100%;border-radius:6px"><div class="foot"><button class="btn" data-a="close">დახურვა</button></div>`,true)},
 /* grading */
 grun:async d=>{const r=GQ[+d.i],k=r.questions.answer_key,el=$('#grun-'+d.i);el.innerHTML='<span class="spin"></span>';const res=await runCode(k,r.value);const n=(k.tests||[]).length;el.textContent=`${res.pass}/${n} ტესტი გავიდა${res.err?' · '+res.err:''}`;const inp=$('#g-'+d.i);if(inp&&!inp.value)inp.value=r2(res.pass/Math.max(1,n)*r.questions.points)},
 gsave:async d=>{const r=GQ[+d.i],v=parseFloat($('#g-'+d.i).value);if(isNaN(v)){toast('შეიყვანეთ ქულა');return}try{await rpc('grader_score',{p_attempt:r.attempt_id,p_question:r.question_id,p_score:v,p_comment:$('#gc-'+d.i).value.trim()});toast('ქულა შენახულია');render()}catch(e){fail(e)}},
 /* results */
 rcsv:()=>{const {t,rows}=RS;download(`results-${t.name}.csv`,'მონაწილე;ელფოსტა;სესია;დასრულდა;ქულა;მაქსიმუმი;პროცენტი;სტატუსი;რისკი\n'+rows.map(r=>[t.mode==='survey'?'ანონიმური':r.a.participants?.full_name,t.mode==='survey'?'':r.a.participants?.email||'',r.a.sessions?.name,fmt(r.a.submitted_at),r2(+r.a.score),+r.a.max_score,Math.round(r.pct),r.a.status==='terminated'?'შეწყვეტილი':r.pend?'მოლოდინში':r.pct>=t.pass_pct?'გავიდა':'ვერ გავიდა',Math.round(r.a.risk)].map(csvCell).join(';')).join('\n'));audit(`შედეგების ექსპორტი: ${t.name}`)},
 icsv:()=>{const {t,items}=RS;download(`items-${t.name}.csv`,'კითხვა;ტიპი;n;სირთულე p;დისკრიმინაცია r\n'+items.map(i=>[plain(i.qq.body),TYPES[i.qq.type],i.n,i.p.toFixed(2),i.d.toFixed(2)].map(csvCell).join(';')).join('\n'))},
 rep:d=>report(d.id),cert:d=>cert(d.id)
};
function parsePeople(txt){return lines(txt).map(l=>{const c=l.split(/[;\t,]/).map(x=>x.trim());return {full_name:c[0],email:c.find((x,i)=>i>0&&x.includes('@'))||null}}).filter(p=>p.full_name)}
async function insertPeople(sid,L){for(let tries=0;tries<3;tries++){try{await q(sb.from('participants').insert(L.map(p=>({...p,session_id:sid,code:genCode()}))));return}catch(e){if(!/duplicate|unique/i.test(e.message)||tries===2)throw e}}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;if(b.tagName==='A'||b.tagName==='BUTTON')e.preventDefault();const f=ACT[b.dataset.a];if(f)f(b.dataset,b,e)});
document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target.dataset.f;
 if(f==='code')codeLogin($('#lc').value);
 if(f==='verify'){const c=$('#vc').value.trim();try{VR={code:c,r:await rpc('verify_certificate',{p_code:c})}}catch(_){VR={code:c,r:null}}render()}
 if(f==='auth'){const email=$('#ae').value.trim(),password=$('#ap').value;try{if(AUTHMODE==='in'){const {error}=await sb.auth.signInWithPassword({email,password});if(error)throw error}else{const {data,error}=await sb.auth.signUp({email,password,options:{emailRedirectTo:location.origin+location.pathname+'#staff'}});if(error)throw error;if(!data.session){modal('<h2>შეამოწმეთ ელფოსტა</h2><p>გამოგიგზავნეთ დადასტურების ბმული. დაადასტურეთ და შემდეგ შედით.</p><div class="foot"><button class="btn" data-a="close">კარგი</button></div>');AUTHMODE='in';render();return}}await loadMe();route()}catch(err){toast(/Invalid login/i.test(err.message)?'ელფოსტა ან პაროლი არასწორია':/confirm/i.test(err.message)?'ჯერ დაადასტურეთ ელფოსტა':errText(err))}}
 if(f==='boot'){try{await rpc('staff_bootstrap',{p_name:$('#bn').value.trim(),p_code:$('#bc').value.trim()});await loadMe();route()}catch(err){toast(errText(err))}}
 if(f==='role'){try{const r=await rpc('admin_set_role',{p_email:$('#re').value,p_name:$('#rn').value.trim(),p_role:$('#rr').value});toast('შესრულდა');render()}catch(err){fail(err)}}
 if(f==='org'){try{await q(sb.from('settings').update({org_name:$('#on').value.trim(),retention_days:+$('#or').value||60}).eq('id',1));$('#orgname').textContent=$('#on').value.trim();await audit('პარამეტრები განახლდა');toast('შენახულია')}catch(err){fail(err)}}
 if(f==='snew'){const L=parsePeople($('#sn-p').value);try{const s=await q(sb.from('sessions').insert({test_id:$('#sn-t').value,name:$('#sn-n').value.trim(),starts_at:new Date($('#sn-d').value).toISOString(),duration_min:+$('#sn-du').value||40,entry_window_min:+$('#sn-w').value||15,group_name:$('#sn-g').value.trim()}).select().single());if(L.length)await insertPeople(s.id,L);await audit(`სესია დაიგეგმა: ${s.name} (${L.length} მონაწილე)`);close();render()}catch(err){$('#sn-err').textContent=errText(err)}}
});
function onField(e){
 const el=e.target,c=el.dataset?.c;if(!c)return;
 if(c==='bf'){F.q=$('#bq').value;F.type=$('#btype').value;F.diff=$('#bdiff').value;$('#qlist').innerHTML=bankList()}
 else if(c==='qek'&&e.type==='change'){qeSync();QE.kind=el.value;qeBody()}
 else if(c==='qef'&&e.type==='change'){if(!QE.hasKids)$('#qe-parent').innerHTML=qeParents(el.value,null)}
 else if(c==='imp'&&e.type==='input')impPrev();
 else if(c==='impf'&&e.type==='change'){if(el.files[0])impFile(el.files[0])}
 else if(c==='agree'&&e.type==='change'){P.agree=el.checked;render();setTimeout(attachVideo,50)}
 else if(c==='extra'&&e.type==='change'){q(sb.from('participants').update({extra_min:Math.max(0,+el.value||0)}).eq('id',el.dataset.p)).then(()=>toast('დამატებითი დრო შენახულია'),fail)}
 else if(c==='msid'){MON.sid=el.value;MON.sel=null;MON.alerts=[];MON.alerted=new Set();MON.lastEv=0;render()}
 else if(c==='mq'){MON.q=el.value;monDraw()}
 else if(c==='mf'){MON.filter=el.value;monDraw()}
 else if(c==='wall'&&e.type==='change'){MON.wall=el.checked;store.set('tp-wall',el.checked);MON.hb=0;monDraw()}
 else if(c==='snd'&&e.type==='change'){MON.sound=el.checked;store.set('tp-sound',el.checked);if(el.checked)beep()}
 else if(c==='rt'){RT=el.value;render()}
 else if(c==='consent'){P.consent=el.checked;render();setTimeout(attachVideo,50)}
 else if(c==='ans'){
  if(VIEW!=='exam'||P.stage!=='run')return;
  const qq=P.qc[P.cur];if(!qq||qq.id!==el.dataset.q)return;const k=el.dataset.k;let v;
  if(k==='single')v=+el.value;else if(k==='tf')v=el.value==='true';
  else if(k==='multi')v=[...document.querySelectorAll(`input[name="${el.name}"]:checked`)].map(x=>+x.value);
  else if(k==='match'||k==='cloze'){v=Array.isArray(P.ans[qq.id])?P.ans[qq.id].slice():[];v[+el.dataset.i]=el.value}
  else if(k==='file'){if(e.type!=='change')return;const f=el.files[0];if(!f)return;if(f.size>2*1024*1024){toast('ფაილი 2 მბ-ზე დიდია');el.value='';return}const rd=new FileReader();rd.onload=()=>{setAns(qq.id,{name:f.name,size:f.size,type:f.type,data:rd.result});render()};rd.readAsDataURL(f);return}
  else{if(e.type==='change')return;v=el.value}
  setAns(qq.id,v);
  const wc=document.querySelector(`[data-wc="${qq.id}"]`);if(wc)wc.textContent=String(v).split(/\s+/).filter(Boolean).length;
 }
}
document.addEventListener('input',onField);document.addEventListener('change',onField);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#modal').innerHTML)close();if(P.stage==='run'&&VIEW==='exam'&&STRICT.has(P.st?.mode)&&(e.ctrlKey||e.metaKey)&&['c','v','x','p','s','u'].includes(e.key.toLowerCase())){e.preventDefault();signal('client',`კლავიშები Ctrl+${e.key.toUpperCase()} (დაბლოკილია)`)}});
/* browser-level signals during a strict exam */
const strictOn=()=>VIEW==='exam'&&P.stage==='run'&&P.st&&STRICT.has(P.st.mode)&&P.st.status==='run';
document.addEventListener('visibilitychange',()=>{if(document.hidden&&strictOn())signal('client','ფანჯრის დატოვება (სხვა ჩანართი ან აპლიკაცია)')});
window.addEventListener('blur',()=>setTimeout(()=>{if(!document.hidden&&strictOn())signal('client','ფოკუსის დაკარგვა (სხვა ფანჯარა)')},60));
['copy','cut','paste'].forEach(tp=>document.addEventListener(tp,e=>{if(strictOn()){e.preventDefault();signal('client',tp==='paste'?'ჩასმის მცდელობა (დაბლოკილია)':'კოპირების მცდელობა (დაბლოკილია)')}}));
document.addEventListener('contextmenu',e=>{if(strictOn()){e.preventDefault();signal('client','მარჯვენა ღილაკი (დაბლოკილია)')}});
document.addEventListener('keyup',e=>{if(e.key==='PrintScreen'&&strictOn()){signal('client','Print Screen');try{navigator.clipboard.writeText('')}catch(_){}}});
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&strictOn()){signal('client','სრული ეკრანიდან გასვლა');render()}else if(document.fullscreenElement&&VIEW==='exam'&&P.stage==='run')render()});
window.addEventListener('online',()=>{if(P.stage==='run'){P.off=false;flush()}});
window.addEventListener('offline',()=>{if(P.stage==='run'){P.off=true;const s=$('#xsave');if(s){s.classList.add('off');s.textContent='კავშირი გაწყდა — პასუხები ინახება ამ კომპიუტერზე'}}});
window.addEventListener('beforeunload',e=>{if(P.stage==='run'&&P.queue.length){e.preventDefault();e.returnValue=''}});
window.addEventListener('hashchange',route);
sb.auth.onAuthStateChange((ev)=>{if(ev==='SIGNED_OUT'){ME=null}});
(async()=>{try{await loadMe()}catch(_){}route()})();
}
