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
function stackLabels(n){for(const t of [...(n.matches?.('table.stack')?[n]:[]),...n.querySelectorAll('table.stack')]){const h=[...t.querySelectorAll('thead th')].map(x=>x.textContent.trim());t.querySelectorAll('tbody tr').forEach(r=>[...r.children].forEach((c,i)=>{if(h[i]&&c.colSpan===1)c.dataset.l=h[i]}))}}
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1){stackLabels(n);if(n.matches?.(CAPSEL))caps(n.parentElement||n);else caps(n)}}).observe(document.body,{childList:true,subtree:true});

/* ================= backend ================= */
const sb=window.supabase.createClient(CFG.url,CFG.anonKey,{auth:{persistSession:true,storageKey:'tp-staff-auth'}});
const ERR={no_questions:'ამ ტესტში კითხვები არ მოიძებნა. დაუკავშირდით ორგანიზატორს.',answer_first:'ჯერ უპასუხეთ კითხვას.',answer_checked:'ეს პასუხი უკვე შემოწმებულია და აღარ იცვლება.',code_not_found:'კოდი ვერ მოიძებნა. შეამოწმეთ და სცადეთ თავიდან.',not_published:'ეს ტესტი ჯერ არ არის გამოქვეყნებული.',attempts_used:'მცდელობების ლიმიტი ამოწურულია.',entry_window_closed:'შესვლის დრო ამოიწურა. დაუკავშირდით ორგანიზატორს.',too_early:'ტესტი ჯერ არ დაწყებულა.',closed:'ტესტი დასრულებულია.',time_over:'დრო ამოიწურა.',bad_token:'სესია ვერ მოიძებნა. შედით კოდით თავიდან.',forbidden:'ამ ქმედების უფლება არ გაქვთ.',bad_setup_code:'კოდი არასწორია.',score_out_of_range:'ქულა დასაშვებ ფარგლებს გარეთაა.',section_locked:'ეს სექცია დახურულია.',too_large:'ფაილი ძალიან დიდია.',user_not_found:'ამ ელფოსტით ჯერ არავინ დარეგისტრირებულა. ჯერ რეგისტრაცია უნდა გაიაროს.',cannot_demote_self:'საკუთარ როლს ვერ შეცვლით.',bad_role:'არასწორი როლი.',not_signed_in:'ჯერ შედით სისტემაში.',name_too_short:'სახელი ძალიან მოკლეა.',appeal_too_short:'აღწერეთ უფრო დეტალურად (მინიმუმ 5 სიმბოლო).',appeal_exists:'ამ კითხვაზე აპელაცია უკვე გაგზავნილია.',no_question:'კითხვა ვერ მოიძებნა.'};
const errText=e=>{const m=String(e?.message||e||'');for(const k in ERR)if(m.includes(k))return ERR[k];if(/fetch|network|Failed/i.test(m))return 'ქსელის შეცდომა. შეამოწმეთ ინტერნეტი.';return m||'შეცდომა'};
const isNet=e=>/fetch|network|Failed|Load failed/i.test(String(e?.message||e));
async function rpc(fn,args){const {data,error}=await sb.rpc(fn,args);if(error)throw error;return data}
async function q(p){const {data,error}=await p;if(error)throw error;return data}
/* the server gives at most 1000 rows at once: read the list page by page (mk builds the query anew, with a fixed order) */
async function qAll(mk,max=50000){const out=[];for(;;){const d=await q(mk().range(out.length,out.length+999));out.push(...d);if(d.length<1000||out.length>=max)return out}}
async function qIn(ids,mk){const out=[];for(let i=0;i<ids.length;i+=100)out.push(...await q(mk(ids.slice(i,i+100))));return out}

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
const VIEWS={home:['მთავარი',['author','proctor','grader']],bank:['კითხვების ბანკი',['author']],tests:['ტესტები',['author']],sessions:['სესიები',[]],monitor:['მონიტორინგი',['proctor']],grading:['შეფასება',['grader']],results:['შედეგები',['grader']],appeals:['აპელაციები',['grader']],admin:['მომხმარებლები და აუდიტი',[]],profile:['ჩემი პროფილი',['author','proctor','grader']]};
const ROLE_CAN={admin:'სრული წვდომა: მომხმარებლები და როლები, სესიები, ტესტები, მონიტორინგი, შეფასება, აუდიტი',author:'კითხვების ბანკი, ფოლდერები, იმპორტი და ტესტების შექმნა',proctor:'ცოცხალი მონიტორინგი: კამერები, გაფრთხილება, პაუზა, სრული ეკრანის მართვა',grader:'ღია პასუხების შეფასება და შედეგების ნახვა'};
const canSee=(v,role)=>role==='admin'||VIEWS[v][1].includes(role);

/* ================= UI primitives ================= */
function modal(html,wide){MSNAP=null;$('#modal').innerHTML=`<div class="mb" data-a="mbg"><div class="box${wide?' wide':''}" role="dialog" aria-modal="true">${html}</div></div>`;const f=$('#modal .box input,#modal .box textarea,#modal .box select');f&&f.focus()}
const close=()=>{$('#modal').innerHTML='';MSNAP=null};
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
  case 'cloze':{const sel=i=>`<select ${D} data-k="cloze" data-i="${i}" aria-label="გამოტოვება ${i+1}"${dis}><option value="">…</option>${((p.blanks||[])[i]||[]).map(x=>`<option${(a||[])[i]===x?' selected':''}>${esc(x)}</option>`).join('')}</select>`,b=String(q.body??'');
   h=`<div class="qbody cloze">${isHTML(b)?tex(b).replace(/\[\[#(\d+)\]\]/g,(m,i)=>sel(+i)):b.split(/(\[\[#\d+\]\])/g).map(part=>{const m=part.match(/^\[\[#(\d+)\]\]$/);return m?sel(+m[1]):tex(part)}).join('')}</div>`;break}
  case 'numeric':h+=`<p style="margin-top:12px"><input inputmode="decimal" ${D} data-k="text" value="${esc(a??'')}" placeholder="პასუხი" aria-label="პასუხი" style="width:12em"${dis}></p>`;break;
  case 'hotspot':{let g='';for(let i=-5;i<=5;i++){g+=`<line x1="${i}" y1="-5.5" x2="${i}" y2="5.5" stroke="currentColor" stroke-width="${i?0.02:0.06}" opacity="${i?0.35:0.9}"/><line x1="-5.5" y1="${i}" x2="5.5" y2="${i}" stroke="currentColor" stroke-width="${i?0.02:0.06}" opacity="${i?0.35:0.9}"/>`;if(i){g+=`<text x="${i}" y="0.45" font-size="0.32" text-anchor="middle" fill="currentColor">${i}</text><text x="-0.2" y="${-i+0.1}" font-size="0.32" text-anchor="end" fill="currentColor">${i}</text>`}}
   const mk=a&&a.x!=null?`<circle cx="${a.x}" cy="${-a.y}" r="0.22" fill="#0469b8"/><circle cx="${a.x}" cy="${-a.y}" r="0.4" fill="none" stroke="#0469b8" stroke-width="0.06"/>`:'';
   const tg=key&&key.x!=null?`<circle cx="${key.x}" cy="${-key.y}" r="${key.r}" fill="none" stroke="var(--ok)" stroke-width="0.08" stroke-dasharray="0.2 0.12"/>`:'';
   h+=`<svg class="hot" viewBox="-6 -6 12 12" ${o.ro?'':`data-a="hot" data-q="${q.id}"`} role="img" aria-label="საკოორდინატო სიბრტყე">${g}${tg}${mk}</svg><p class="hint" style="margin-top:6px">${a&&a.x!=null?`მონიშნულია: (${a.x}, ${a.y})`:'დააწკაპუნეთ სიბრტყეზე'}</p>`;break}
  case 'short':h+=`<p style="margin-top:12px"><input ${D} data-k="text" value="${esc(a??'')}" placeholder="თქვენი პასუხი" aria-label="პასუხი" style="width:100%"${dis}></p>`;break;
  case 'essay':{const wc=String(a||'').split(/\s+/).filter(Boolean).length;h+=`<textarea ${D} data-k="text" rows="8" maxlength="20000" aria-label="ესე" style="margin-top:12px;min-height:220px"${dis}>${esc(a??'')}</textarea><p class="hint" style="margin-top:4px"><span data-wc="${q.id}">${wc}</span> სიტყვა · <span data-cc="${q.id}">${String(a||'').length}</span> / 20 000 სიმბოლო</p>`;break}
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
 else if(h==='history'){VIEW='history'}
 else if(h==='staff'||VIEWS[h]){VIEW=ME&&ME.role?(VIEWS[h]&&canSee(h,ME.role)?h:Object.keys(VIEWS).find(v=>canSee(v,ME.role))):'staff'}
 else VIEW='exam';
 if(RECOVER&&VIEW!=='verify')VIEW='staff';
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
 menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
 profile:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.2 4.2-6.5 8-6.5s7 2.3 8 6.5"/>',
 appeals:'<path d="M12 3v18M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z"/>',
 lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
 eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 download:'<path d="M12 4v11M7 10l5 5 5-5M4 20h16"/>'};
const icon=(k,sz=20)=>`<svg class="ic" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k]||''}</svg>`;
/* soft animated WebGL background (light blue flow); off during the exam itself, static with reduced motion */
const GL={c:null,g:null,raf:0,last:0,on:false};
function glInit(){
 const c=document.createElement('canvas');c.id='glbg';c.setAttribute('aria-hidden','true');document.body.prepend(c);
 const g=c.getContext('webgl',{antialias:false,alpha:false,powerPreference:'low-power'});if(!g){c.remove();return false}
 const sh=(t,src)=>{const x=g.createShader(t);g.shaderSource(x,src);g.compileShader(x);return x};
 const pr=g.createProgram();g.attachShader(pr,sh(g.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
 g.attachShader(pr,sh(g.FRAGMENT_SHADER,`precision mediump float;uniform vec2 r;uniform float t;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
float fb(vec2 p){return .55*n(p)+.3*n(p*2.03+7.1)+.15*n(p*4.01+3.3);}
void main(){vec2 uv=gl_FragCoord.xy/r;vec2 p=uv*vec2(r.x/r.y,1.)*1.6;
float a=fb(p+vec2(t*.035,t*.02));float b=fb(p*1.3+a*1.4-vec2(0.,t*.025));
vec3 base=vec3(.953,.963,.98),blue=vec3(.80,.89,.995),cyan=vec3(.82,.95,.98);
vec3 col=mix(base,blue,smoothstep(.35,.85,b)*.75);col=mix(col,cyan,smoothstep(.55,.8,a)*.35);
col=mix(col,vec3(.70,.83,.99),smoothstep(.9,.0,distance(uv,vec2(.95,1.05)))*.35);
col+=(h(gl_FragCoord.xy+t)-.5)*.012;gl_FragColor=vec4(col,1.);}`));
 g.linkProgram(pr);if(!g.getProgramParameter(pr,g.LINK_STATUS)){c.remove();return false}
 g.useProgram(pr);const bf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,bf);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);
 const loc=g.getAttribLocation(pr,'p');g.enableVertexAttribArray(loc);g.vertexAttribPointer(loc,2,g.FLOAT,false,0,0);
 Object.assign(GL,{c,g,ur:g.getUniformLocation(pr,'r'),ut:g.getUniformLocation(pr,'t'),t0:performance.now()});
 const fit=()=>{const k=.5;c.width=Math.max(1,innerWidth*k|0);c.height=Math.max(1,innerHeight*k|0);g.viewport(0,0,c.width,c.height);g.uniform2f(GL.ur,c.width,c.height);glFrame(performance.now(),true)};
 addEventListener('resize',fit);document.addEventListener('visibilitychange',()=>{if(!document.hidden&&GL.on)glLoop()});fit();return true}
function glFrame(ts,force){if(!GL.g)return;if(!force&&ts-GL.last<33)return;GL.last=ts;GL.g.uniform1f(GL.ut,(ts-GL.t0)/1000);GL.g.drawArrays(GL.g.TRIANGLES,0,3)}
function glLoop(){cancelAnimationFrame(GL.raf);const still=matchMedia('(prefers-reduced-motion: reduce)').matches;if(still){glFrame(performance.now(),true);return}
 const step=ts=>{if(!GL.on||document.hidden)return;glFrame(ts);GL.raf=requestAnimationFrame(step)};GL.raf=requestAnimationFrame(step)}
function glBg(){const want=!(VIEW==='exam'&&P.stage==='run');document.body.classList.toggle('glassy',want);
 if(want&&!GL.c&&GL.c!==false){if(!glInit()){GL.c=false;return}}
 if(!GL.c)return;GL.c.hidden=!want;if(want&&!GL.on){GL.on=true;glLoop()}else if(!want){GL.on=false;cancelAnimationFrame(GL.raf)}}
const ini=n=>{const w=String(n||'?').trim().split(/[\s@.]+/).filter(Boolean);return (([...(w[0]||'?')][0]||'')+(w[1]&&!/@/.test(n)?[...w[1]][0]:'')).replace(/[a-z]/g,c=>c.toUpperCase())};
function nav(){
 const staff=VIEW!=='exam'&&VIEW!=='verify'&&VIEW!=='history',side=!!(staff&&ME&&ME.role);
 document.body.classList.toggle('has-side',side);document.body.classList.remove('side-open');
 $('#nav').innerHTML=side?`<p class="side-h">მენიუ</p>`+Object.keys(VIEWS).filter(v=>canSee(v,ME.role)).map(v=>`<a href="#${v}" class="${v===VIEW?'on':''}">${icon(v)}<span>${VIEWS[v][0]}</span></a>`).join(''):'';
 $('#who').innerHTML=staff&&ME?`${ME.role?`<a class="who-l" href="#profile" title="ჩემი პროფილი">`:'<span class="who-l">'}<span class="avatar" aria-hidden="true">${esc(ini(ME.name||ME.user.email))}</span><span class="who-n">${esc(ME.name||ME.user.email)}${ME.role?`<small>${ROLES[ME.role]}</small>`:''}</span>${ME.role?'</a>':'</span>'}<button class="btn sm glass" data-a="logout">გასვლა</button>`:'';
 document.body.classList.toggle('staffbg',staff);glBg();
}
/* while the "choose a file" window is open: the browser leaves full screen by itself, which is not a violation, and a redraw would lose the file */
function pickOn(){clearTimeout(P.pickT);P.pick=true;P.pickT=setTimeout(pickOff,120000)}
function pickOff(){clearTimeout(P.pickT);if(!P.pick)return;P.pick=false;render()}
document.addEventListener('click',e=>{if(e.target.matches?.('input[type=file][data-k=file]'))pickOn()},true);
document.addEventListener('cancel',e=>{if(e.target.matches?.('input[type=file]'))pickOff()},true);
window.addEventListener('focus',()=>{if(P.pick)setTimeout(pickOff,1500)});
async function render(){
 if(P.pick&&VIEW==='exam'&&P.stage==='run')return;
 document.body.classList.toggle('kiosk',VIEW==='exam'&&P.stage==='run');glBg();
 const fns={home:vHome,history:vHistory,exam:vExam,verify:vVerify,staff:vStaffLogin,bank:vBank,tests:vTests,sessions:vSessions,monitor:vMonitor,grading:vGrading,results:vResults,appeals:vAppeals,admin:vAdmin,profile:vProfile};
 try{const h=await fns[VIEW]();if(typeof h==='string')$('#app').innerHTML=h}catch(e){console.error(e);$('#app').innerHTML=`<div class="empty">ვერ ჩაიტვირთა: ${esc(errText(e))}<br><button class="btn" data-a="reload" style="margin-top:12px">თავიდან ცდა</button></div>`}
 if(VIEW==='exam'){if(P.cam)attachVideo();if(P.stage==='run')tickTimer()}
}
const polls=[];const stopPolls=()=>{while(polls.length)clearInterval(polls.pop())};

/* ================= PARTICIPANT ================= */
const P={stage:'code',code:'',info:null,token:store.get('tp-token'),st:null,qc:{},ans:{},cur:0,queue:store.get('tp-queue',[]),off:false,res:null,consent:false,cam:null,mic:null,camOk:false,ai:null,caps:{},lastEv:{},offset:0,fb:{},busy:false,agree:false,seenF:{}};
if(P.token){P.stage='resume';P.resumed=true}
const mineQ=x=>!x.t||x.t===P.token;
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
 return `<section class="panel login glass-card"><img class="login-logo" src="img/logo.png" alt="ფინანსთა სამინისტროს აკადემია" width="104" height="104"><h1>შესვლა ტესტზე</h1><p class="sub">შეიყვანეთ ერთჯერადი კოდი, რომელიც ორგანიზატორმა გამოგიგზავნათ.</p>
 <form data-f="code" style="margin-top:16px"><label class="f">წვდომის კოდი<input id="lc" class="mono" autocomplete="off" placeholder="XXX-XXX" style="font-size:22px;letter-spacing:.08em;text-transform:uppercase" value="${esc(P.code)}"></label>${P.err?`<p class="err">${esc(P.err)}</p>`:''}<button class="btn pri" type="submit" style="width:100%"${P.busy?' disabled':''}>${P.busy?'<span class="spin"></span>':'შესვლა'}</button></form>
 <p class="hint" style="margin-top:16px">გამოიყენეთ Chrome ან Edge კომპიუტერზე, კამერით და მიკროფონით. <a href="#history">ჩემი შედეგები</a> · <a href="#verify">სერტიფიკატის შემოწმება</a> · <a href="#staff">ადმინისტრატორი - შესვლა</a></p></section>`;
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
  await loadState();P.cur=0;P.qc={};P.pref=false;await loadQ(0);P.stage='run';
 }catch(e){P.err=errText(e)}
 P.busy=false;await render();if(P.stage==='run')scrollTo(0,0);
}
async function loadState(){
 if(P.flagsT!==P.token){const fs=store.get('tp-flags');P.flags=fs&&fs.t===P.token?fs.f:[];P.flagsT=P.token}
 const t0=now();P.st=await rpc('participant_state',{p_token:P.token});P.offset=Date.parse(P.st.server_now)-(t0+now())/2;
 P.answered=new Set(P.st.answered.filter(id=>!(id in P.ans)||!isEmpty(P.ans[id])));for(const x of P.queue)if(mineQ(x)&&!isEmpty(x.v))P.answered.add(x.q);
 {const n=P.st.chat.filter(m=>m.p).length;if(P.chatSeen!=null&&n>P.chatSeen){const m=P.st.chat.filter(x=>x.p).pop();toast('ზედამხედველი: '+String(m?.b||'').slice(0,140))}P.chatSeen=n}
 if(P.st.mode==='section'){const sec=P.st.sections[P.st.section]||[];const i=P.st.question_ids.indexOf(sec[0]);if(P.cur<i||P.cur>=i+sec.length)P.cur=Math.max(0,i)}
 if(P.st.mode==='adaptive')P.cur=P.st.count-1;
}
async function loadQ(i){
 if(P.qc[i])return P.qc[i];
 const qq=await rpc('participant_question',{p_token:P.token,p_index:i});P.qc[i]=qq;
 if(P.ans[qq.id]===undefined)P.ans[qq.id]=qq.answer;if(qq.fb)P.fb[qq.id]=qq.fb;
 for(const it of P.queue)if(it.q===qq.id&&mineQ(it))P.ans[qq.id]=it.v;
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
 return `${P.resumed?`<div class="banner info"><span>გრძელდება დაწყებული ტესტი: <b>${esc(st.name)}</b></span><span class="acts"><button class="btn sm pri" data-a="xmine">გაგრძელება</button><button class="btn sm" data-a="xother">ეს მე არ ვარ</button></span></div>`:''}${st.warning?`<div class="banner warn"><span><b>ზედამხედველი:</b> ${esc(st.warning)}</span><button class="btn sm" data-a="wok">გასაგებია</button></div>`:''}
 <div class="banner bad" id="xflash" style="display:${P.flash&&now()-P.flash.t<6000?'flex':'none'}">${P.flash?'დაფიქსირდა: '+esc(P.flash.txt)+'. ინფორმაცია გადაეცა ზედამხედველს.':''}</div>
 ${locked?`<div class="lock"><div class="panel"><h2>${P.fsAsk?'ზედამხედველი გთხოვთ სრულ ეკრანს':'ტესტი დაბლოკილია'}</h2><p>${P.fsAsk?'ტესტის გასაგრძელებლად დააჭირეთ ღილაკს და ტესტი სრულ ეკრანზე გაიხსნება.':'თქვენ გახვედით სრული ეკრანიდან. ეს დაფიქსირდა და ეცნობა ზედამხედველს. გასაგრძელებლად დაბრუნდით სრულ ეკრანზე.'}</p><button class="btn pri" data-a="fs" style="width:100%">სრულ ეკრანზე დაბრუნება</button>${st.has_exit_code?`<p class="hint" style="margin:14px 0 6px">ან შეიყვანეთ ადმინისტრატორის მიერ მოცემული კოდი, რომ გააგრძელოთ სრული ეკრანის გარეშე:</p><div class="row"><input id="xunl" class="mono" autocomplete="off" placeholder="კოდი"><button class="btn" data-a="xunlock">დადასტურება</button></div>`:''}</div></div>`:''}
 ${strict&&!document.fullscreenElement&&!locked&&!st.unlocked?'<div class="banner info"><span>ტესტი უნდა მიმდინარეობდეს სრულ ეკრანზე.</span><button class="btn sm pri" data-a="fs">სრულ ეკრანზე დაბრუნება</button></div>':''}
 <div class="xbar"><div style="flex:1 1 14em"><b>${esc(st.test)}</b><div class="sub" style="font-size:13px">${esc(st.name)} · ${MODES[st.mode]}${st.mode==='section'?` · სექცია ${st.section+1}/${st.sections.length}`:''}</div></div>
 <span class="pill ${P.off?'off':''}" id="xsave">${P.queue.length?`${P.queue.length} პასუხი იგზავნება…`:'ყველა პასუხი შენახულია'}</span>
 <button class="btn sm" data-a="xchat">ჩატი${chatN?` <span class="badge">${chatN}</span>`:''}</button>
 ${st.deadline?`<span class="timer" id="xtimer">--:--</span>`:''}<button class="btn pri" data-a="xsubmit">დასრულება</button></div>
 <div class="xwrap"><nav class="xnav" aria-label="კითხვები">${idx.map((i,n)=>{const qid=st.question_ids[i];return `<button class="${infoS.has(qid)?'i':P.answered.has(qid)?'a':''}${i===P.cur?' c':''}${(P.flags||[]).includes(qid)?' fl':''}" data-a="xgo" data-i="${i}"${st.mode==='adaptive'&&i!==P.cur?' disabled':''} aria-label="${infoS.has(qid)?'ინსტრუქცია':'კითხვა '+num[i]}">${infoS.has(qid)?'ℹ':num[i]}</button>`}).join('')}${st.mode==='adaptive'?Array(Math.max(0,st.target-st.count)).fill('<button disabled>·</button>').join(''):''}</nav>
 <section class="xq">${strict?`<div class="wm" aria-hidden="true">${esc(wm)}</div>`:''}
 ${st.status==='paused'?'<div class="over"><div><h2>ტესტი შეჩერებულია ზედამხედველის მიერ</h2><p class="sub">დრო გაჩერებულია. დაელოდეთ ან მიწერეთ ჩატში.</p></div></div>':''}
 <div class="qwrap">${fin}${ctx}<div class="qmeta" style="margin-bottom:10px">${isInfo?'<span><b>ინსტრუქცია</b></span>':`<span>კითხვა ${st.mode==='adaptive'?pos+1:num[P.cur]} / ${total}</span><span class="chip">${TYPES[q.type]}</span><span>${q.points} ქულა</span>`}</div>
 ${renderQ(q,P.ans[q.id],{seed:P.token,shuffle:st.shuffle_options,ro:locked||!!fb||st.status!=='run',key:fb?.key})}
 ${fb?`<div class="fb ${fb.ok?'ok':'no'}"><b>${fb.ok?'სწორია':'არასწორია'}</b>${fb.explanation?'<br>'+tex(fb.explanation):''}</div>`:''}
 <div class="xfoot"><div class="acts">${st.mode==='adaptive'||st.mode==='section'?'':`<button class="btn" data-a="xprev"${pos<=0?' disabled':''}>← წინა</button>`}${st.mode==='adaptive'?'':`<button class="btn${(P.flags||[]).includes(q.id)?' flagon':''}" data-a="xflag" title="კითხვა მოინიშნება ნავიგაციაში და დასრულებამდე სიაში გამოჩნდება">${(P.flags||[]).includes(q.id)?'★ მონიშნულია (მოხსნა)':'☆ მოგვიანებით გადასახედად'}</button>`}</div>
 <div class="acts">${st.mode==='practice'&&!fb&&!isInfo&&!MANUAL.has(q.type)?'<button class="btn dark" data-a="xcheck">პასუხის შემოწმება</button>':''}
 ${st.mode==='adaptive'?(adDone?'':'<button class="btn pri" data-a="xadnext">შემდეგი →</button>'):last?(st.mode==='section'&&st.section<st.sections.length-1?'<button class="btn pri" data-a="xsecnext">შემდეგი სექცია →</button>':''):'<button class="btn pri" data-a="xnext">შემდეგი →</button>'}</div></div></div></section></div>`;
}
let runLoops=false;
/* questions are fetched ahead, so a lost connection does not stop the participant from moving between them */
async function prefetchQs(){if(P.pref||!P.st||P.st.mode==='adaptive'||P.stage!=='run')return;P.pref=true;
 for(let i=0;i<P.st.question_ids.length;i++){if(P.stage!=='run')break;if(P.qc[i])continue;try{await loadQ(i)}catch(e){if(isNet(e)){P.pref=false;return}}await new Promise(r=>setTimeout(r,150))}}
function startRunLoops(){
 setTimeout(prefetchQs,2500);
 if(runLoops)return;runLoops=true;
 setInterval(()=>{if(P.stage==='run'){tickTimer();if(P.flash&&now()-P.flash.t>6000){P.flash=null;const b=$('#xflash');if(b)b.style.display='none'}}},500);
 /* seconds spent on each question (only while the page is visible and the test runs), reported every 15 s */
 setInterval(()=>{if(P.stage!=='run'||document.hidden||P.st?.status!=='run')return;const qq=P.qc[P.cur];if(!qq)return;P.qt=P.qt||{};P.qt[qq.id]=(P.qt[qq.id]||0)+1},1000);
 setInterval(()=>{if(P.stage==='run')qtFlush()},15000);
 setInterval(async()=>{if(P.stage!=='run'||!P.token)return;try{const before=JSON.stringify([P.st.status,P.st.warning,P.st.chat.length,P.st.count,P.st.section]);await loadState();P.off=false;flush();
  if(['done','terminated'].includes(P.st.status)){await finish(true);return}
  const after=JSON.stringify([P.st.status,P.st.warning,P.st.chat.length,P.st.count,P.st.section]);if(before!==after&&(JSON.parse(before)[0]!==P.st.status||!document.activeElement?.matches('textarea,input[type=text],input:not([type])')))render()}catch(e){if(isNet(e)){P.off=true;const s=$('#xsave');if(s){s.classList.add('off');s.textContent='კავშირი გაწყდა — პასუხები ინახება ამ კომპიუტერზე'}}}},CFG.pollEverySec*1000);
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
   .on('broadcast',{event:'fs'},({payload})=>fsCmd(payload?.cmd))
   .subscribe(st=>{if(st==='SUBSCRIBED')fsReport()})}
 if(now()-LV.watchAt<15000&&now()-LV.lastThumb>=3000){LV.lastThumb=now();const f=frame(200);if(f)LV.ch.send({type:'broadcast',event:'thumb',payload:{img:f,fs:!!document.fullscreenElement,ul:!!P.st?.unlocked,net:netInfo()}})}
 else if(now()-(LV.lastFs||0)>10000)fsReport();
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
/* fullscreen state for the proctor, and proctor commands: on = must return to fullscreen, off = released */
const netInfo=()=>{const c=navigator.connection;return c?{d:c.downlink,rtt:c.rtt,t:c.effectiveType}:null};
function fsReport(){if(!LV.ch)return;LV.lastFs=now();LV.ch.send({type:'broadcast',event:'fsstate',payload:{fs:!!document.fullscreenElement,ul:!!P.st?.unlocked,net:netInfo()}})}
async function fsCmd(cmd){
 if(!P.st||P.stage!=='run')return;
 if(cmd==='off'){P.st.unlocked=true;try{if(document.fullscreenElement)await document.exitFullscreen()}catch(_){}toast('ზედამხედველმა სრული ეკრანიდან გამოგიყვანათ. შეგიძლიათ გააგრძელოთ.');render()}
 else if(cmd==='on'){P.st.unlocked=false;P.fsAsk=true;render()}
 fsReport();
}
function liveBadge(){const sp=document.querySelector('.selfcam span');if(!sp)return;const on=LV.pc&&['new','connecting','connected'].includes(LV.pc.connectionState);sp.textContent=on?'● ზედამხედველი უყურებს':'● კამერა';sp.classList.toggle('live',!!on)}
function liveStopP(silent){try{LV.pc&&LV.pc.close()}catch(_){}LV.pc=null;if(LV.ch){sb.removeChannel(LV.ch);LV.ch=null}LV.tok=null;if(!silent)liveBadge()}
function tickTimer(){
 const st=P.st;if(!st||!st.deadline)return;
 let end=Date.parse(st.deadline);if(st.mode==='section'&&st.section_ends_at)end=Math.min(end,Date.parse(st.section_ends_at));
 /* during a pause the clock stands still: the server adds the paused time when the test goes on */
 let left=Math.max(0,end-(now()+P.offset));if(st.status==='paused')left=P.frz??=left;else P.frz=null;
 const m=Math.floor(left/6e4),s=Math.floor(left%6e4/1e3),el=$('#xtimer');
 if(el){el.textContent=String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');el.classList.toggle('low',left<6e4)}
 if(st.status==='run'&&left<=0&&!P.ending){P.ending=true;(async()=>{try{if(st.mode==='section'&&st.section<st.sections.length-1&&Date.parse(st.section_ends_at)<Date.parse(st.deadline)){toast('სექციის დრო ამოიწურა');await flush();await rpc('participant_next_section',{p_token:P.token});P.qc={};P.pref=false;await loadState();await loadQ(P.cur);render()}else{toast('დრო ამოიწურა');await finish()}}catch(e){fail(e)}if(P.stage==='run'&&P.off)setTimeout(()=>{P.ending=false},5000);else P.ending=false})()}
}
function setAns(qid,val){
 if(P.st?.status!=='run')return;
 P.ans[qid]=val;P.queue=P.queue.filter(x=>x.q!==qid||!mineQ(x));P.queue.push({q:qid,v:val,t:P.token});store.set('tp-queue',P.queue);
 if(isEmpty(val))P.answered.delete(qid);else P.answered.add(qid);
 const b=document.querySelector(`.xnav button[data-i="${P.cur}"]`);if(b)b.classList.toggle('a',!isEmpty(val));
 clearTimeout(P.ft);P.ft=setTimeout(flush,typeof val==='string'?900:150);
}
let flushing=null;
async function isPaused(){try{const s=await rpc('participant_state',{p_token:P.token});if(s.status==='paused'&&P.st){P.st.status='paused';render()}return s.status==='paused'}catch(e){return isNet(e)}}
async function flush(){
 if(flushing)return flushing;
 flushing=(async()=>{
  const s=$('#xsave');
  while(P.queue.length){const it=P.queue[0];
   /* only this very item leaves the queue: the answer may have been changed while it was on its way */
   const drop=()=>{P.queue=P.queue.filter(x=>x!==it);store.set('tp-queue',P.queue)};
   try{await rpc('participant_save',{p_token:it.t||P.token,p_question:it.q,p_value:it.v});drop();P.off=false}
   catch(e){const m=String(e?.message||e);
    if(/time_over|not_in_attempt|too_large|bad_token|answer_checked/.test(m)||/closed/.test(m)&&!(mineQ(it)&&await isPaused())||!isNet(e)&&(it.n=(it.n||0)+1)>40){drop();if(mineQ(it))toast(errText(e));continue}
    P.off=!/closed/.test(m);break}} /* no connection, a server error or a pause: the answer waits and is sent again */
  if(s){s.classList.toggle('off',P.off);s.textContent=P.off?`კავშირი გაწყდა — ${P.queue.length} პასუხი შენახულია ამ კომპიუტერზე`:P.queue.length?`${P.queue.length} პასუხი იგზავნება…`:'ყველა პასუხი შენახულია'}
 })();
 try{await flushing}finally{flushing=null}
}
async function qtFlush(){const t=P.qt;if(!t||!P.token||!Object.keys(t).length)return;P.qt={};try{await rpc('participant_qtime',{p_token:P.token,p_times:t})}catch(_){for(const k in t)P.qt[k]=(P.qt[k]||0)+t[k]}}
async function goTo(i){P.cur=i;try{await loadQ(i)}catch(e){fail(e)}await render();const y=$('.xq')?.getBoundingClientRect().top;if(y<66)scrollBy(0,y-72)}
async function finish(already){
 try{await flush();
  if(!already&&P.queue.some(mineQ)&&(!P.st?.deadline||Date.parse(P.st.deadline)>now()+P.offset)){toast('ზოგი პასუხი ჯერ არ გაგზავნილა. შეამოწმეთ ინტერნეტი და სცადეთ თავიდან.');render();return}
  await qtFlush();P.res=await rpc('participant_submit',{p_token:P.token})}catch(e){if(!already)return fail(e)}
 P.rv=null;if(P.res&&!P.res.preview&&P.res.mode!=='survey'){try{P.rv=await rpc('participant_review',{p_token:P.token})}catch(_){P.rv=null}}
 P.stage='done';liveStopP(true);store.del('tp-token');P.queue=P.queue.filter(x=>!mineQ(x));store.set('tp-queue',P.queue);
 if(P.cam){P.cam.getTracks().forEach(t=>t.stop());P.cam=null;document.querySelector('.selfcam')?.remove()}
 try{document.fullscreenElement&&document.exitFullscreen()}catch(_){}
 await render();scrollTo(0,0);
}
/* 59.6% with the limit 60% is not rounded up to 60% */
const pctTxt=(p,lim)=>Math.round(p)>=lim&&p<lim?Math.floor(p*10)/10:Math.round(p);
function pDone(){
 const r=P.res||{};const term=r.status==='terminated',pv=r.max?Math.max(0,r.score/r.max*100):0,ok=r.passed??(!r.pending&&pv>=r.pass_pct),pct=pctTxt(pv,r.pass_pct);
 return `<section class="panel" style="max-width:720px;margin:0 auto;text-align:center;padding:32px 22px">
 <h1>${term?'ტესტი შეწყვიტა ზედამხედველმა':r.mode==='survey'?'გმადლობთ მონაწილეობისთვის':'პასუხები მიღებულია'}</h1>
 ${r.mode==='survey'?'<p class="sub">პასუხები ინახება ანონიმურად, ქულის გარეშე.</p>':r.max!=null?`<p style="font-size:clamp(44px,8vw,72px);font-weight:700;line-height:1.1;margin:16px 0 4px;font-variant-numeric:tabular-nums">${pct}%</p><p class="sub">${r2(r.score)} / ${r.max} ქულა${r.pending?` · ${r.pending} ღია პასუხი ელოდება შემფასებელს, საბოლოო შედეგი შეიძლება შეიცვალოს`:''}</p>
 <p style="margin-top:14px">${r.pending?'<span class="chip warn">საბოლოო შედეგი გამოჩნდება ღია პასუხების შეფასების შემდეგ</span>':ok?`<span class="chip ok pf">✓ ჩააბარა</span> <span class="sub">(ზღვარი ${r.pass_pct}%)</span>`:`<span class="chip bad pf">ვერ ჩააბარა</span> <span class="sub">(ზღვარი ${r.pass_pct}%)</span>`}</p>
 ${r.cert?`<p style="margin-top:12px">სერტიფიკატის კოდი: <b class="mono" style="white-space:nowrap">${esc(r.cert)}</b></p>`:''}`:''}
 ${term?'<p class="sub">თუ არ ეთანხმებით გადაწყვეტილებას, შეგიძლიათ გაასაჩივროთ და მოითხოვოთ ჩანაწერის ნახვა.</p>':''}
 ${r.preview?'<p class="hint">ეს იყო გადახედვის რეჟიმი: არაფერი შენახულა.</p>':''}
 <div class="acts" style="justify-content:center;margin-top:18px"><button class="btn pri" data-a="xout">გასვლა</button></div></section>${P.rv?pReview():''}`;
}
/* the right answer of any type (a point of the plane has no "correct"); the text with its blanks shown as lines */
const keyVal=k=>k?.correct??k?.value??(k?.x!=null?k:null),bodyTxt=b=>tex(String(b??'').replace(/\[\[#\d+\]\]/g,'_____'));
const ansTxt=(it,v)=>{if(v==null||v==='')return '<span class="sub">— პასუხი არ არის —</span>';const o=it.payload?.options;
 if(Array.isArray(o)&&typeof v==='number')return tex(o[v]??'?');if(Array.isArray(o)&&Array.isArray(v))return v.map(i=>tex(o[i]??'?')).join('; ');
 if(typeof v==='boolean')return v?'სწორია':'მცდარია';
 if(Array.isArray(v))return Array.isArray(it.payload?.left)?it.payload.left.map((l,i)=>tex(l)+' → '+esc(v[i]||'—')).join('; '):v.map(x=>tex(x||'—')).join(Array.isArray(it.payload?.items)?' → ':'; ');
 if(typeof v==='object')return v.name?esc(v.name):v.x!=null?esc(`(${v.x}, ${v.y})`):esc(JSON.stringify(v).slice(0,300));return esc(String(v))};
function pReview(){const R=P.rv;const st={open:['chip warn','განხილვაშია'],accepted:['chip ok','დაკმაყოფილდა'],rejected:['chip','არ დაკმაყოფილდა']};
 return `<section class="panel" style="max-width:820px;margin:18px auto 0"><h2>შედეგის დეტალები</h2><p class="sub" style="margin-bottom:12px">${R.review?'თქვენი პასუხები და სწორი პასუხები.':'თქვენი პასუხები და მიღებული ქულები.'}${R.appeal?' თუ კითხვის შეფასებას არ ეთანხმებით, დააჭირეთ „გასაჩივრება“.':''}</p>
 ${R.items.map((it,i)=>{const full=it.score!=null&&+it.score>=+it.points,ap=it.appeal;return `<article class="rv ${it.score==null?'':full?'ok':'bad'}"><div class="qmeta"><b>${i+1}.</b><span class="chip ${it.score==null?'warn':full?'ok':'bad'}">${it.score==null?'ელოდება შეფასებას':r2(+it.score)+' / '+(+it.points)}</span></div>
  <div style="margin:6px 0">${bodyTxt(it.body)}</div><p class="rv-a"><span class="sub">თქვენი პასუხი:</span> ${ansTxt(it,it.value)}</p>${R.review&&keyVal(it.key)!=null?`<p class="rv-a"><span class="sub">სწორი პასუხი:</span> ${ansTxt(it,keyVal(it.key))}</p>`:''}${it.explanation?`<p class="hint">${tex(it.explanation)}</p>`:''}${it.comment?`<p class="hint">შემფასებელი: ${esc(it.comment)}</p>`:''}
  ${ap?`<div class="rv-ap"><span class="${st[ap.status][0]}">აპელაცია: ${st[ap.status][1]}</span>${ap.response?`<p style="margin:6px 0 0">${esc(ap.response)}</p>`:''}</div>`:R.appeal?`<button class="btn sm" data-a="xappeal" data-q="${it.id}" data-n="${i+1}">გასაჩივრება</button>`:''}</article>`}).join('')}</section>`}
function chatModal(){
 modal(`<h2>ჩატი ზედამხედველთან</h2><div class="chat" style="max-height:300px">${P.st.chat.map(m=>`<div class="msg ${m.p?'':'me'}">${esc(m.b)}</div>`).join('')||'<p class="sub">შეტყობინებები არ არის</p>'}</div><div class="row"><input id="xc-in" style="flex:1" placeholder="შეტყობინება" aria-label="შეტყობინება"><button class="btn dark" data-a="xcsend">გაგზავნა</button></div><div class="foot"><button class="btn" data-a="close">დახურვა</button></div>`);
}

/* ================= PARTICIPANT: my results (all exams under the same e-mail) ================= */
let HI=null;
function vHistory(){
 const top=`<section class="panel login glass-card" style="max-width:560px"><img class="login-logo" src="img/logo.png" alt="" width="88" height="88"><h1>ჩემი შედეგები</h1><p class="sub">შეიყვანეთ ნებისმიერი თქვენი კოდი. გამოჩნდება ყველა გამოცდა, რომელიც ამ კოდით ან იმავე ელფოსტით გაიარეთ.</p>
 <form data-f="hist" style="margin-top:14px"><label class="f">წვდომის კოდი<input id="hc" class="mono" autocomplete="off" placeholder="XXX-XXX" style="text-transform:uppercase" value="${esc(HI?.code||'')}" required></label>${HI?.err?`<p class="err">${esc(HI.err)}</p>`:''}<button class="btn pri" type="submit" style="width:100%">ნახვა</button></form><p class="hint" style="margin-top:12px;text-align:center"><a href="#">← ტესტზე შესვლა</a></p></section>`;
 if(!HI?.r)return top;const R=HI.r;
 return top+`<section class="panel" style="max-width:760px;margin:18px auto 0"><div class="card-h"><h2 class="nc">${esc(R.name)}</h2><span class="hint">${R.by_email?'ყველა გამოცდა ამ ელფოსტით':'ამ კოდის გამოცდები'}</span></div>
 ${R.items.length?`<div class="scroll"><table class="t stack"><thead><tr><th>ტესტი</th><th>თარიღი</th><th class="n">შედეგი</th><th>სტატუსი</th><th>სერტიფიკატი</th></tr></thead><tbody>${R.items.map(i=>`<tr><td><b>${esc(i.test)}</b><br><span class="sub" style="font-size:13px">${esc(i.session)}</span></td><td>${fmt(i.at)}</td><td class="n">${i.pct!=null?i.pct+'%':'—'}</td><td>${i.status==='terminated'?'<span class="chip bad">შეწყვეტილი</span>':i.pending?'<span class="chip warn">შეფასების მოლოდინში</span>':i.pct==null?'<span class="chip">დასრულებული</span>':(i.passed??i.pct>=i.pass_pct)?'<span class="chip ok">გავიდა</span>':'<span class="chip">ვერ გავიდა</span>'}</td><td>${i.cert?`<a class="mono" href="#verify" data-a="hcert" data-c="${esc(i.cert)}">${esc(i.cert)}</a>`:'—'}</td></tr>`).join('')}</tbody></table></div>`:'<p class="sub">დასრულებული გამოცდა ჯერ არ არის.</p>'}</section>`;
}

/* ================= VERIFY ================= */
let VR=null;
function vVerify(){return `<section class="panel login"><h1>სერტიფიკატის შემოწმება</h1><form data-f="verify"><label class="f">კოდი<input id="vc" class="mono" placeholder="CRT-…" value="${esc(VR?.code||'')}"></label><button class="btn pri" type="submit">შემოწმება</button></form>
 ${VR?VR.r?`<div class="banner info" style="margin-top:14px;display:block"><b>ნამდვილია.</b> ${esc(VR.r.name)} · „${esc(VR.r.test)}“ · ${VR.r.pct}% · ${esc(String(VR.r.date).replace(/^(\d{4})-(\d\d)-(\d\d)$/,'$3.$2.$1'))}</div>`:'<p class="err" style="margin-top:14px">ასეთი სერტიფიკატი ვერ მოიძებნა.</p>':''}<p class="hint" style="margin-top:14px"><a href="#">ტესტზე შესვლა</a></p></section>`}

/* ================= STAFF: auth ================= */
let AUTHMODE='in',RECOVER=/type=recovery/.test(location.hash),PWSHOW=false;
/* back from the ERP sign-in, through the LMS: #erp=<one-time sign-in token>&state=<the secret this tab sent>. A token in a link
   from elsewhere (another tab, another person) is not used. Who comes for the first time gets an account without a role. */
const ERPERR={expired:'კოდს ვადა გაუვიდა. სცადეთ თავიდან.',busy:'ERP-ით შესვლა ახლა ვერ ხერხდება. სცადეთ ცოტა ხანში.',off:'ERP-ით შესვლა ჯერ არ არის ჩართული.'};
async function erpBack(){
 const h=new URLSearchParams(location.hash.slice(1));if(!h.has('erp')&&!h.has('erp_error'))return;
 history.replaceState(null,'',location.pathname+'#staff');
 let st='';try{st=sessionStorage.getItem('erp-state')||'';sessionStorage.removeItem('erp-state')}catch(_){}
 if(!st||h.get('state')!==st){toast('ERP-ით შესვლა შეწყდა. სცადეთ თავიდან.');return}
 if(h.has('erp_error')){toast(ERPERR[h.get('erp_error')]||'ERP-ით შესვლა შეწყდა. სცადეთ თავიდან.');return}
 const {error}=await sb.auth.verifyOtp({token_hash:h.get('erp'),type:'magiclink'});
 if(error){console.error(error);toast('შესვლა ვერ მოხერხდა. სცადეთ თავიდან.')}
}
async function loadMe(){
 const {data:{session}}=await sb.auth.getSession();
 if(!session){ME=null;return}
 const role=await rpc('staff_role').catch(()=>null);
 let name='';if(role){const r=await q(sb.from('staff').select('full_name').eq('user_id',session.user.id).maybeSingle()).catch(()=>null);name=r?.full_name||''}
 ME={user:session.user,role,name};
 const st=await q(sb.from('settings').select('org_name').maybeSingle()).catch(()=>null);if(st?.org_name)$('#orgname').textContent=st.org_name;
}
function vStaffLogin(){
 const logo='<img class="login-logo" src="img/logo.png" alt="ფინანსთა სამინისტროს აკადემია" width="120" height="120">';
 const pw=(id,ac,lbl)=>`<label class="f">${lbl}<span class="pw"><input id="${id}" type="${PWSHOW?'text':'password'}" autocomplete="${ac}" minlength="8" required><button type="button" class="pw-eye" data-a="peye" aria-label="${PWSHOW?'პაროლის დამალვა':'პაროლის ჩვენება'}" aria-pressed="${PWSHOW}">${icon('eye',18)}</button></span></label>`;
 if(RECOVER)return `<section class="panel login glass-card">${logo}<h1>ახალი პაროლი</h1><p class="sub">შეიყვანეთ ახალი პაროლი. შემდეგ ჯერზე შეხვალთ ელფოსტით და ამ პაროლით.</p>
 <form data-f="newpw" style="margin-top:14px">${pw('np1','new-password','ახალი პაროლი')}${pw('np2','new-password','გაიმეორეთ პაროლი')}<button class="btn pri" type="submit" style="width:100%">პაროლის შენახვა</button></form></section>`;
 if(ME&&!ME.role)return `<section class="panel login glass-card">${logo}<h1>როლი ჯერ არ გაქვთ</h1><p>შესული ხართ როგორც <b>${esc(ME.user.email)}</b>, ჩვეულებრივი მომხმარებლის ანგარიშით. მართვის გვერდები (ტესტები, სესიები, შეფასება) გაიხსნება, როცა ადმინისტრატორი ამ ელფოსტას როლს მიანიჭებს.</p><p class="hint" style="margin-top:10px">ტესტის ჩასაბარებლად ანგარიში არ არის საჭირო: <a href="#">შედით ტესტის კოდით</a>.</p>
 <details style="margin-top:14px"><summary class="hint">პირველი გაშვება (დაყენების კოდით)</summary><p class="hint" style="margin-top:8px">თუ სისტემის დამყარებელი ხართ, შეიყვანეთ ერთჯერადი დაყენების კოდი. გახდებით ადმინისტრატორი.</p>
 <form data-f="boot"><label class="f">სახელი და გვარი<input id="bn" required></label><label class="f">დაყენების კოდი<input id="bc" class="mono" required></label><button class="btn pri" type="submit">დადასტურება</button></form></details><p class="hint" style="margin-top:12px"><a href="#" data-a="logout">გასვლა</a></p></section>`;
 if(AUTHMODE==='reset')return `<section class="panel login glass-card">${logo}<h1>პაროლის აღდგენა</h1><p class="sub">მიუთითეთ ელფოსტა. გამოგიგზავნით ბმულს, რომლითაც ახალ პაროლს დააყენებთ.</p>
 <form data-f="reset" style="margin-top:14px"><label class="f">ელფოსტა<input id="ae" type="email" autocomplete="username" required></label><button class="btn pri" type="submit" style="width:100%">ბმულის გაგზავნა</button></form>
 <p class="hint" style="margin-top:12px"><a href="#" data-a="authmode" data-m="in">← შესვლაზე დაბრუნება</a></p></section>`;
 const inM=AUTHMODE==='in',erp=inM&&!!CFG.lmsUrl;
 return `<section class="panel login glass-card">${logo}<h1>${inM?'ადმინისტრატორი - შესვლა':'რეგისტრაცია'}</h1><p class="sub">${erp?'აკადემიის თანამშრომელი ხართ? შედით იმავე ანგარიშით, რომლითაც ERP-ში შედიხართ.':inM?'შედით ელფოსტით და პაროლით':'შექმენით ანგარიში. როლს ადმინისტრატორი მოგანიჭებთ'}</p>
 ${erp?`<button type="button" class="btn pri" data-a="erpin" style="width:100%;margin-top:14px">${icon('users',18)} ERP ანგარიშით შესვლა</button><p id="erphint" class="alert" role="alert" hidden style="margin:12px 0 0"></p><p class="hint" style="text-align:center;margin:14px 0 0">ან ელფოსტით და პაროლით</p>`:''}
 <form data-f="auth" style="margin-top:14px"><label class="f">ელფოსტა<input id="ae" type="email" autocomplete="username" required placeholder="name@example.com"></label>${pw('ap',inM?'current-password':'new-password','პაროლი')}
 ${inM?'<p class="hint" style="margin:-4px 0 12px;text-align:right"><a href="#" data-a="authmode" data-m="reset">დაგავიწყდათ პაროლი?</a></p>':''}
 <button class="btn${erp?'':' pri'}" type="submit" style="width:100%">${icon('lock',18)} ${inM?'შესვლა':'ანგარიშის შექმნა'}</button></form>
 <p class="hint" style="margin-top:14px;text-align:center">${inM?'<a href="#" data-a="authmode" data-m="up">ანგარიში არ გაქვთ? რეგისტრაცია</a>':'<a href="#" data-a="authmode" data-m="in">უკვე გაქვთ ანგარიში? შესვლა</a>'}<br><a href="#">ტესტის მონაწილე ხართ? შესვლა კოდით</a></p></section>`;
}

/* ================= STAFF: my profile ================= */
async function vProfile(){
 const u=ME.user,mine=canSee('admin',ME.role)?await q(sb.from('audit_log').select('*').eq('actor',u.id).order('id',{ascending:false}).limit(10)).catch(()=>[]):[];
 const views=Object.keys(VIEWS).filter(v=>v!=='profile'&&canSee(v,ME.role));
 return `<div class="head"><div><h1>ჩემი პროფილი</h1><p class="sub">პირადი მონაცემები, პაროლი და წვდომები</p></div></div>
 <div class="prof">
  <section class="panel prof-card"><div class="prof-cover"></div><div class="prof-av" aria-hidden="true">${esc(ini(ME.name||u.email))}</div>
   <h2 class="nc">${esc(ME.name||'—')}</h2><p class="sub">${esc(u.email)}</p><p style="margin:10px 0 0"><span class="chip pink">${ROLES[ME.role]}</span></p>
   <dl class="prof-dl"><div><dt>ბოლო შესვლა</dt><dd>${u.last_sign_in_at?fmt(u.last_sign_in_at):'—'}</dd></div><div><dt>ანგარიში შეიქმნა</dt><dd>${u.created_at?fmt(u.created_at):'—'}</dd></div><div><dt>შესვლის მეთოდი</dt><dd>ელფოსტა და პაროლი</dd></div></dl>
   <button class="btn glass" data-a="logout" style="width:100%">გასვლა სისტემიდან</button></section>
  <div class="steps">
   <section class="panel"><h2>პირადი მონაცემები</h2><form data-f="pname" class="row2"><label class="f">სახელი და გვარი<input id="pn" value="${esc(ME.name||'')}" required maxlength="120"></label><label class="f">ელფოსტა (შესვლის სახელი)<input value="${esc(u.email)}" disabled></label><div><button class="btn pri" type="submit">შენახვა</button></div></form></section>
   <section class="panel"><h2>პაროლის შეცვლა</h2><form data-f="ppw" class="row2"><label class="f">ახალი პაროლი<input id="pp1" data-c="pw1" type="password" autocomplete="new-password" minlength="8" required></label><label class="f">გაიმეორეთ<input id="pp2" type="password" autocomplete="new-password" minlength="8" required></label><div class="pwm" aria-hidden="true"><i id="pwm"></i></div><p class="hint" id="pwmt" style="margin:0 0 10px">მინიმუმ 8 სიმბოლო. უმჯობესია ასოები, ციფრები და სიმბოლო.</p><div><button class="btn pri" type="submit">პაროლის შეცვლა</button></div></form></section>
   <section class="panel"><h2>ჩემი წვდომა</h2><p class="sub" style="margin-bottom:10px">${esc(ROLE_CAN[ME.role]||'')}</p><div class="quick">${views.map(v=>`<a href="#${v}" class="qlink">${icon(v,22)}<span>${VIEWS[v][0]}</span></a>`).join('')}</div></section>
   ${mine.length?`<section class="panel"><div class="card-h"><h2>ჩემი ბოლო მოქმედებები</h2><a href="#admin" class="more">ჟურნალი →</a></div>${mine.map(e=>`<div class="ev"><span>${esc(actTxt(e.action))}</span><time>${fmt(e.at)}</time></div>`).join('')}</section>`:''}
  </div></div>`;
}
const pwScore=p=>{let n=0;if(p.length>=8)n++;if(p.length>=12)n++;if(/[a-zა-ჰ]/.test(p)&&/[A-Z0-9]/.test(p))n++;if(/[^A-Za-z0-9ა-ჰ]/.test(p))n++;return n};

/* ================= STAFF: dashboard ================= */
const tileH=(cls,ic,n,label,sub,href)=>`<a class="tile ${cls}" href="#${href}"><span class="tile-l">${label}</span><span class="tile-b"><span class="tile-ic">${icon(ic,40)}</span><span class="tile-n">${n}</span></span><span class="tile-s">${sub}</span><span class="tile-f">დეტალები →</span></a>`;
async function vHome(){
 const [ts,qs,fd,ss,atts,log]=await Promise.all([q(sb.from('tests').select('id,name,status,mode')),q(sb.from('questions').select('id').eq('archived',false)),q(sb.from('folders').select('id')),q(sb.from('sessions').select('id,name,starts_at,ends_at,entry_window_min,duration_min,tests(name,mode)').eq('preview',false).order('starts_at',{ascending:false})),q(sb.from('attempts').select('id,status,score,max_score,submitted_at,started_at,participants(full_name),tests(name)').order('started_at',{ascending:false}).limit(200)),canSee('admin',ME.role)?q(sb.from('audit_log').select('*').order('id',{ascending:false}).limit(8)):Promise.resolve([])]);
 const done=atts.filter(a=>a.status==='done'||a.status==='terminated'),live=atts.filter(a=>a.status==='run'||a.status==='paused'),pub=ts.filter(t=>t.status==='published').length;
 const active=ss.filter(s=>sessNow(s)[2]);
 const tile=(cls,ic,n,label,sub,href)=>`<a class="tile ${cls}" href="#${href}"><span class="tile-l">${label}</span><span class="tile-b"><span class="tile-ic">${icon(ic,40)}</span><span class="tile-n">${n}</span></span><span class="tile-s">${sub}</span><span class="tile-f">დეტალები →</span></a>`;
 const pct=a=>a.max_score?Math.round(Math.max(0,a.score)/a.max_score*100):0;
 return `<div class="head"><div><h1>მთავარი</h1><p class="sub">მოგესალმებით${ME.name?', '+esc(ME.name):''}. აქ არის სისტემის მოკლე მიმოხილვა.</p></div><div class="acts">${canSee('tests',ME.role)?'<a class="btn" href="#tests">ახალი ტესტი</a>':''}${canSee('sessions',ME.role)?'<a class="btn pri" href="#sessions">ახალი სესია</a>':''}</div></div>
 <div class="tiles">
  ${tile('t-blue','tests',ts.length,'ტესტები',`${pub} გამოქვეყნებული`,canSee('tests',ME.role)?'tests':'home')}
  ${tile('t-green','bank',qs.length,'კითხვები',`${fd.length} ფოლდერში`,canSee('bank',ME.role)?'bank':'home')}
  ${tile('t-red','sessions',ss.length,'სესიები',active.length?`${active.length} ღიაა ახლა`:'ახლა ღია არ არის',canSee('sessions',ME.role)?'sessions':'monitor')}
  ${tile('t-orange','users',done.length,'დასრულებული ტესტი',live.length?`${live.length} წერს ახლა`:'ამ წუთას არავინ წერს',live.length?'monitor':'results')}
 </div>
 ${await homeToday(ss).catch(e=>{console.warn(e);return ''})}
 <div class="grid2">
  <section class="panel card"><div class="card-h"><h2>ბოლო შედეგები</h2>${canSee('results',ME.role)?'<a href="#results" class="more">ყველა →</a>':''}</div>
  ${done.length?`<div class="scroll"><table class="t stack"><thead><tr><th>მონაწილე</th><th>ტესტი</th><th>დასრულდა</th><th class="n">შედეგი</th></tr></thead><tbody>${done.sort((a,b)=>Date.parse(b.submitted_at||0)-Date.parse(a.submitted_at||0)).slice(0,8).map(a=>`<tr><td>${esc(a.participants?.full_name||'—')}</td><td>${esc(a.tests?.name||'')}</td><td>${fmt(a.submitted_at)}</td><td class="n"><span class="chip ${pct(a)>=50?'ok':'bad'}">${pct(a)}%</span></td></tr>`).join('')}</tbody></table></div>`:'<p class="sub">ჯერ არცერთი ტესტი არ დასრულებულა.</p>'}</section>
  <div class="steps">
  <section class="panel card"><div class="card-h"><h2>სესიები</h2>${canSee('sessions',ME.role)?'<a href="#sessions" class="more">ყველა →</a>':''}</div>
  ${ss.length?ss.slice(0,5).map(s=>{const st=sessNow(s);return `<div class="ev"><span><b>${esc(s.name)}</b><br><span class="sub">${esc(s.tests?.name||'')} · ${fmt(s.starts_at)}</span></span><span class="${st[0]}">${st[1]}</span></div>`}).join(''):'<p class="sub">სესია ჯერ არ არის.</p>'}</section>
  ${log.length?`<section class="panel card"><div class="card-h"><h2>ბოლო მოქმედებები</h2><a href="#admin" class="more">ჟურნალი →</a></div>${log.map(e=>`<div class="ev"><span>${esc(actTxt(e.action))}<br><span class="sub">${esc(e.actor_label||'')}</span></span><time>${fmt(e.at)}</time></div>`).join('')}</section>`:''}
  </div></div>`;
}

/* a session now: planned, open (people can enter or still write) or over. A strict exam takes people in for its entry window,
   a practice stays open until its end date (for good when it has none) */
const sessNow=s=>{const a=Date.parse(s.starts_at),n=now(),strict=STRICT.has(s.tests?.mode),e=s.ends_at?Date.parse(s.ends_at):strict?a+((s.entry_window_min||0)+s.duration_min)*6e4:Infinity;
 return n<a?['chip','დაგეგმილი',false]:n<=e?['chip ok',strict?'მიმდინარე':'ღია',true]:['chip','დასრულებული',false]};
/* admin dashboard: today's exams, who is writing now, ungraded answers, latest violations */
async function homeToday(ss){
 if(!(canSee('monitor',ME.role)||canSee('grading',ME.role)))return '';
 const d0=new Date();d0.setHours(0,0,0,0);const d1=new Date(d0);d1.setDate(d1.getDate()+1);
 const today=ss.filter(s=>{const a=Date.parse(s.starts_at);return a>=d0&&a<d1||STRICT.has(s.tests?.mode)&&sessNow(s)[2]}).sort((a,b)=>Date.parse(a.starts_at)-Date.parse(b.starts_at));
 const cnt=async p=>{try{const r=await p;return r?.count??0}catch(_){return 0}};
 const [live,pend,vio,evs,parts]=await Promise.all([
  q(sb.from('attempts').select('id,session_id,status').in('status',['run','paused'])).catch(()=>[]),
  cnt(sb.from('answers').select('attempt_id,attempts!inner(status),questions!inner(type)',{count:'exact',head:true}).is('score',null).in('attempts.status',['done','terminated']).in('questions.type',['short','essay','file','code'])),
  cnt(sb.from('events').select('id',{count:'exact',head:true}).gt('weight',0).eq('false_alarm',false).gte('at',d0.toISOString())),
  q(sb.from('events').select('id,kind,detail,at,weight,attempts(participants(full_name),tests(name))').gt('weight',0).eq('false_alarm',false).order('id',{ascending:false}).limit(8)).catch(()=>[]),
  today.length?q(sb.from('participants').select('session_id').in('session_id',today.map(s=>s.id))).catch(()=>[]):[]]);
 const st=s=>now()<Date.parse(s.starts_at)?['chip','იწყება '+fmt(s.starts_at).split(', ')[1]]:sessNow(s);
 return `<section class="panel today"><div class="card-h"><h2>დღეს</h2><span class="hint">${d0.getDate()} ${MON_KA[d0.getMonth()]}</span></div>
 <div class="kpis"><a class="kpi" href="#sessions"><b>${today.length}</b><span>გამოცდა დღეს</span></a><a class="kpi" href="#monitor"><b>${live.length}</b><span>წერს ახლა</span></a><a class="kpi" href="#grading"><b>${pend}</b><span>შეუფასებელი პასუხი</span></a><a class="kpi" href="#monitor"><b>${vio}</b><span>დარღვევა დღეს</span></a></div>
 <div class="grid2" style="margin-top:12px"><div><h3 style="margin:0 0 6px">დღევანდელი გამოცდები</h3>${today.length?today.map(s=>{const k=st(s),np=parts.filter(p=>p.session_id===s.id).length,nl=live.filter(a=>a.session_id===s.id).length;return `<div class="ev"><span><b>${esc(s.name)}</b><br><span class="sub">${esc(s.tests?.name||'')} · ${fmt(s.starts_at)} · ${np} მონაწილე${nl?` · <b>${nl} წერს</b>`:''}</span></span><span class="${k[0]}">${k[1]}</span></div>`}).join(''):'<p class="sub">დღეს გამოცდა დაგეგმილი არ არის.</p>'}</div>
 <div><h3 style="margin:0 0 6px">ბოლო დარღვევები</h3>${evs.length?evs.map(e=>`<div class="ev"><span><b>${esc(e.attempts?.participants?.full_name||'—')}</b> · ${esc(SIG[e.kind]||e.kind)}<br><span class="sub">${esc(e.detail).slice(0,90)} · ${esc(e.attempts?.tests?.name||'')}</span></span><time>${fmt(e.at)}</time></div>`).join(''):'<p class="sub">დარღვევები არ დაფიქსირებულა.</p>'}</div></div></section>`;
}
/* ================= STAFF: question bank ================= */
let QS=[],FD=[],FDA=[],TU=[],SN=null,ARQ=null;const BSEL=new Set();const F={q:'',type:'',diff:'',tag:'',folder:store.get('tp-folder',''),fq:'',fsort:store.get('tp-fsort','new')};
const topics=()=>[...new Set(QS.map(q=>q.topic))].sort();
const fname=id=>[...FD,...FDA].find(f=>f.id===id)?.name||'ფოლდერის გარეშე';
async function loadQs(){
 const [rows,fds,ts]=await Promise.all([qAll(()=>sb.from('questions').select('*').eq('archived',false).order('created_at',{ascending:true}).order('id')),q(sb.from('folders').select('*').order('created_at',{ascending:false})),q(sb.from('tests').select('id,name,rules,status')).catch(()=>[])]);
 FD=fds.filter(f=>!f.archived);FDA=fds.filter(f=>f.archived);TU=ts||[];QS=rows.map(r=>({...fromRow(r),row:r}));
 if(F.folder&&!['none','archive'].includes(F.folder)&&!FD.find(f=>f.id===F.folder))F.folder='';
}
async function staffNames(){if(!SN){SN={};try{(await rpc('staff_names')||[]).forEach(r=>SN[r.user_id]=r.full_name)}catch(_){}if(ME?.user)SN[ME.user.id]=SN[ME.user.id]||ME.name||ME.user.email}return SN}
const testsOf=fid=>TU.filter(t=>(t.rules||[]).some(r=>r.folder===fid));
const inFolder=x=>F.folder==='none'?!x.folder:x.folder===F.folder;
const kindLabel=x=>x.type==='single'?'დახურული · ერთი სწორი':x.type==='multi'?'დახურული · რამდენიმე სწორი':x.type==='essay'?'ღია · ვრცელი':x.type==='short'?'ღია · მოკლე':x.type==='file'?'ფაილის ატვირთვა':x.type==='info'?'საერთო ტექსტი':TYPES[x.type];
const LET='აბგდევზთიკლმნოპ';
function qCard(x,num,child){
 const kids=child?[]:QS.filter(y=>y.parent===x.id).sort((a,b)=>a.gpos-b.gpos);
 const prev=plain(x.text),img=/<img/i.test(x.text)||(x.opts||[]).some(o=>/<img/i.test(o));
 const ok=i=>Array.isArray(x.ans)?x.ans.includes(i):x.ans===i;
 const opts=(x.opts||[]).length?`<ol class="qopts">${x.opts.map((o,i)=>{const t=plain(o);return `<li class="${ok(i)?'ok':''}"><span class="ql">${LET[i]||i+1})</span> ${tex(t.slice(0,140))}${t.length>140?'…':''}${/<img/i.test(o)?' <span class="chip">სურათი</span>':''}${ok(i)?' ✓':''}</li>`}).join('')}</ol>`:'';
 return `<article class="qrow${child?' child':''}"><div class="qnum">${child?'':`<input type="checkbox" class="qsel" data-c="qsel" data-id="${x.id}"${BSEL.has(x.id)?' checked':''} aria-label="მონიშვნა">`}<span>${num}</span></div><div class="qbody2"><div class="qmeta"><span class="chip pink">${kindLabel(x)}</span>${x.type==='info'?'':`<span class="chip ${x.diff===3?'bad':x.diff===2?'warn':'ok'}">${DIFF[x.diff]}</span><span>${x.pts} ქულა</span>`}${kids.length?`<span class="chip ok">ჯგუფი: ${kids.length} მიბმული</span>`:''}${img?'<span class="chip">სურათი</span>':''}${(x.tags||[]).map(t=>`<button class="chip tag${F.tag===t?' on':''}" data-a="tagf" data-t="${esc(t)}" title="ფილტრი ამ თეგით">#${esc(t)}</button>`).join('')}</div>
 <div class="qtext">${tex(prev.slice(0,300))}${prev.length>300?'…':''}</div>${opts}</div>
 <div class="ra"><button class="btn sm" data-a="qedit" data-id="${x.id}">რედაქტირება</button><button class="btn sm ghost" data-a="qhist" data-id="${x.id}">ისტორია</button><button class="btn sm ghost bad" data-a="qdel" data-id="${x.id}">არქივში</button></div></article>
 ${kids.map((k,i)=>qCard(k,num+'.'+(i+1),true)).join('')}`;
}
function bankList(){
 const s=F.q.trim().toLowerCase();
 const hay=x=>(plain(x.text)+' '+(x.opts||[]).map(plain).join(' ')+' '+(x.kw||[]).join(' ')+' '+x.tags.join(' ')).toLowerCase();
 const match=x=>(!F.type||x.type===F.type||(F.type==='closed'&&(x.type==='single'||x.type==='multi'))||(F.type==='open'&&(x.type==='short'||x.type==='essay')))&&(!F.diff||x.diff==F.diff)&&(!F.tag||(x.tags||[]).includes(F.tag))&&(!s||hay(x).includes(s));
 const all=QS.filter(x=>!x.parent&&inFolder(x));
 const shown=all.map((x,i)=>[x,i+1]).filter(([x])=>match(x)||QS.some(k=>k.parent===x.id&&match(k)));
 return shown.length?(s||F.type||F.diff||F.tag?`<p class="hint" style="margin:0 0 8px">ნაპოვნია ${shown.length} / ${all.length}</p>`:'')+shown.map(([x,n])=>qCard(x,n)).join(''):`<div class="empty">${all.length?'ძებნას არცერთი კითხვა არ შეესაბამება.':'ამ ფოლდერში კითხვები ჯერ არ არის. დაამატეთ ხელით („+ ახალი კითხვა“) ან ატვირთეთ Word, PDF ან Excel ფაილი („იმპორტი“).'}</div>`;
}
const FSORT={new:'თარიღი: ახალი ჯერ',old:'თარიღი: ძველი ჯერ',upd:'ბოლოს შეცვლილი',name:'სახელი (ა–ჰ)',count:'კითხვების რაოდენობა'};
function folderList(){
 const s=F.fq.trim().toLowerCase(),cnt=id=>QS.filter(x=>id==='none'?!x.folder:x.folder===id).length;
 const S={new:(a,b)=>String(b.created_at).localeCompare(a.created_at),old:(a,b)=>String(a.created_at).localeCompare(b.created_at),upd:(a,b)=>String(b.updated_at||b.created_at).localeCompare(a.updated_at||a.created_at),name:(a,b)=>a.name.localeCompare(b.name,'ka'),count:(a,b)=>cnt(b.id)-cnt(a.id)};
 const L=FD.filter(f=>!s||(f.name+' '+plain(f.description||'')).toLowerCase().includes(s)).sort(S[F.fsort]||S.new);
 const none=cnt('none');
 if(!L.length&&!none)return `<div class="empty">${FD.length?'ძებნას არცერთი ფოლდერი არ შეესაბამება.':'ჯერ ფოლდერი არ არის. დააჭირეთ „+ ახალი ფოლდერი“.'}</div>`;
 return `<div class="scroll"><table class="t ftab"><thead><tr><th>ფოლდერი</th><th>შექმნის თარიღი</th><th class="n">კითხვები</th><th class="n">ტესტები</th><th></th></tr></thead><tbody>
 ${L.map(f=>{const ts=testsOf(f.id),d=plain(f.description||'');return `<tr><td><button class="flink" data-a="fsel" data-id="${f.id}">${esc(f.name)}</button>${d?`<div class="sub">${esc(d.slice(0,140))}${d.length>140?'…':''}</div>`:''}</td><td class="nowrap">${fmt(f.created_at)}</td><td class="n">${cnt(f.id)}</td><td class="n" title="${esc(ts.map(t=>t.name).join(', '))}">${ts.length}</td>
 <td class="ra nowrap"><button class="btn sm" data-a="fedit" data-id="${f.id}">რედაქტირება</button><button class="btn sm ghost" data-a="fhist" data-id="${f.id}">ისტორია</button><button class="btn sm ghost bad" data-a="farch" data-id="${f.id}">არქივში</button></td></tr>`}).join('')}
 ${none&&!s?`<tr><td><button class="flink" data-a="fsel" data-id="none">ფოლდერის გარეშე</button><div class="sub">კითხვები, რომლებიც ფოლდერს არ ეკუთვნის</div></td><td></td><td class="n">${none}</td><td class="n">—</td><td></td></tr>`:''}
 </tbody></table></div>`;
}
async function vBank(){
 await loadQs();
 if(F.folder==='archive')return bankArchive();
 const cur=F.folder==='none'?{id:'none',name:'ფოლდერის გარეშე'}:FD.find(f=>f.id===F.folder);
 if(!cur){
  let na=FDA.length;try{const r=await sb.from('questions').select('id',{count:'exact',head:true}).eq('archived',true);na+=r?.count||0}catch(_){}
  return `<div class="head"><div><h1>კითხვების ბანკი</h1><p class="sub">${FD.length} ფოლდერი · ${QS.length} კითხვა · აირჩიეთ ფოლდერი კითხვების სანახავად</p></div>
  <div class="acts"><button class="btn" data-a="fsel" data-id="archive">არქივი${na?` (${na})`:''}</button><button class="btn pri" data-a="fedit">+ ახალი ფოლდერი</button></div></div>
  <div class="bar"><input type="search" id="fq" data-c="ff" placeholder="ფოლდერის ძებნა სახელით ან აღწერით" value="${esc(F.fq)}" aria-label="ფოლდერის ძებნა"><select id="fsort" data-c="ff" aria-label="სორტირება">${Object.entries(FSORT).map(([k,v])=>`<option value="${k}"${k===F.fsort?' selected':''}>${v}</option>`).join('')}</select></div>
  <div id="flist">${folderList()}</div>`;
 }
 const isN=cur.id==='none',n=QS.filter(x=>!x.parent&&inFolder(x)).length;
 const typeOpts={closed:'დახურული',open:'ღია',file:'ფაილის ატვირთვა'};
 const sel=(id,label,obj,val)=>`<select id="${id}" data-c="bf" aria-label="${label}"><option value="">${label}: ყველა</option>${Object.entries(obj).map(([k,v])=>`<option value="${esc(k)}"${String(val)===String(k)?' selected':''}>${esc(v)}</option>`).join('')}</select>`;
 return `<div class="bank-top"><div class="bt-row"><button class="btn sm ghost" data-a="fsel" data-id="">← ფოლდერები</button><div class="bt-name"><h1 class="nc">${esc(cur.name)}</h1><span class="sub">${n} კითხვა</span></div>
 <div class="acts">${isN?'':`<button class="btn" data-a="wexp" title="ფოლდერის კითხვები Word ფაილად, იმავე ფორმატით, რომლითაც იტვირთება">Word ექსპორტი</button><button class="btn" data-a="tpl">Excel შაბლონი</button><button class="btn" data-a="import">იმპორტი: Word, PDF, Excel</button><button class="btn pri" data-a="qedit">+ ახალი კითხვა</button>`}</div></div>
 <div class="bar"><input type="search" id="bq" data-c="bf" placeholder="ძებნა კითხვებში და პასუხებში" value="${esc(F.q)}" aria-label="ძებნა">${sel('btype','ტიპი',typeOpts,F.type)}${sel('bdiff','სირთულე',DIFF,F.diff)}${(()=>{const T=[...new Set(QS.filter(inFolder).flatMap(x=>x.tags||[]))].sort((a,b)=>a.localeCompare(b,'ka'));if(F.tag&&!T.includes(F.tag))F.tag='';return T.length?sel('btag','თეგი',Object.fromEntries(T.map(t=>[t,'#'+t])),F.tag):''})()}</div>
 <div id="bulk">${bulkBar()}</div></div>
 ${isN?'':`<section class="panel fhead"><div class="head" style="margin:0"><div>${cur.description?`<div class="sub">${tex(cur.description)}</div>`:'<p class="hint" style="margin:0">აღწერა არ არის.</p>'}<p class="hint" style="margin:6px 0 0">შექმნილია ${fmt(cur.created_at)} · გამოიყენება ${testsOf(cur.id).length} ტესტში</p></div><div class="acts"><button class="btn sm" data-a="fedit" data-id="${cur.id}">რედაქტირება</button><button class="btn sm ghost" data-a="fhist" data-id="${cur.id}">ისტორია</button><button class="btn sm ghost bad" data-a="farch" data-id="${cur.id}">არქივში</button><button class="btn sm bad" data-a="fdel" data-id="${cur.id}">წაშლა</button></div></div>
  ${cur.instruction?`<details class="finstr" style="margin-top:10px"><summary>მონაწილის ინსტრუქცია</summary><div>${tex(cur.instruction)}</div></details>`:''}</section>`}
 <div id="qlist">${bankList()}</div>`;
}
function bulkBar(){
 const ids=[...BSEL].filter(id=>QS.some(x=>x.id===id&&inFolder(x)));if(!ids.length)return isN0()?'':`<p class="hint" style="margin:8px 0 0"><label class="chk" style="display:inline-flex"><input type="checkbox" data-c="qselall"> ყველას მონიშვნა</label> <span>ან მონიშნეთ ცალკეული კითხვები ჯგუფური მოქმედებისთვის: გადატანა, ქულა, სირთულე, თეგი, არქივი</span></p>`;
 return `<div class="bulkbar"><b>${ids.length} მონიშნული</b><label class="chk"><input type="checkbox" data-c="qselall" checked> ყველა</label>
 <span class="bk"><select id="bk-f" aria-label="ფოლდერი">${FD.filter(f=>f.id!==F.folder).map(f=>`<option value="${f.id}">${esc(f.name)}</option>`).join('')}</select><button class="btn sm" data-a="bulk" data-k="move"${FD.length>1?'':' disabled'}>გადატანა</button></span>
 <span class="bk"><input id="bk-p" type="number" min="0.5" step="0.5" placeholder="ქულა" aria-label="ქულა"><button class="btn sm" data-a="bulk" data-k="pts">ქულა</button></span>
 <span class="bk"><select id="bk-d" aria-label="სირთულე">${[1,2,3].map(d=>`<option value="${d}">${DIFF[d]}</option>`).join('')}</select><button class="btn sm" data-a="bulk" data-k="diff">სირთულე</button></span>
 <span class="bk"><input id="bk-t" placeholder="თეგი" aria-label="თეგი" style="width:8em"><button class="btn sm" data-a="bulk" data-k="tag">+ თეგი</button><button class="btn sm ghost" data-a="bulk" data-k="untag" title="ამ თეგის მოხსნა">− თეგი</button></span>
 <button class="btn sm bad" data-a="bulk" data-k="arch">არქივში</button><button class="btn sm ghost" data-a="bclr">მონიშვნის მოხსნა</button></div>`;
}
const isN0=()=>!QS.some(x=>!x.parent&&inFolder(x));
async function bulkDo(k){
 const ids=[...BSEL].filter(id=>QS.some(x=>x.id===id&&inFolder(x)));if(!ids.length)return;
 const withKids=ids.flatMap(id=>[id,...QS.filter(y=>y.parent===id).map(y=>y.id)]);
 let patch,label,list=withKids;
 if(k==='move'){const f=$('#bk-f').value;if(!f)return;patch=r=>({folder_id:f,topic:fname(f)});label=`გადავიდა ფოლდერში „${fname(f)}“`}
 else if(k==='pts'){const p=+$('#bk-p').value;if(!(p>0)){toast('შეიყვანეთ ქულა');return}list=withKids.filter(id=>QS.find(x=>x.id===id)?.type!=='info');patch=()=>({points:p});label=`ქულა: ${p}`}
 else if(k==='diff'){const d=+$('#bk-d').value;patch=()=>({difficulty:d});label=`სირთულე: ${DIFF[d]}`}
 else if(k==='tag'||k==='untag'){const t=$('#bk-t').value.trim().replace(/^#/,'');if(!t){toast('შეიყვანეთ თეგი');return}patch=r=>({tags:k==='tag'?[...new Set([...(r.tags||[]),t])]:(r.tags||[]).filter(x=>x!==t)});label=(k==='tag'?'თეგი დაემატა: #':'თეგი მოიხსნა: #')+t}
 else if(k==='arch'){patch=()=>({archived:true});label='არქივში'}
 const go=async()=>{
  toast(`მუშავდება ${list.length} კითხვა…`);let n=0;
  try{for(let i=0;i<list.length;i+=10){await Promise.all(list.slice(i,i+10).map(async id=>{const old=QS.find(x=>x.id===id)?.row;if(!old)return;
    await q(sb.from('question_history').insert({question_id:id,version:old.version,snapshot:old,changed_by:ME.user.id}));
    await q(sb.from('questions').update({...patch(old),version:old.version+1,updated_by:ME.user.id,updated_at:new Date().toISOString()}).eq('id',id));n++}))}
   await audit(`ჯგუფური ცვლილება (${n} კითხვა): ${label}`);BSEL.clear();toast(`${n} კითხვა: ${label}`)}catch(e){fail(e)}
  close();render()};
 if(k==='arch'||k==='move')ask(k==='arch'?'არქივში გადატანა':'გადატანა',`${ids.length} კითხვა${list.length>ids.length?` (მიბმულებთან ერთად ${list.length})`:''}: ${label}.`,k==='arch'?'არქივში':'გადატანა',go,k==='arch');else go();
}
async function bankArchive(){
 ARQ=await q(sb.from('questions').select('id,type,body,folder_id,updated_at').eq('archived',true).order('updated_at',{ascending:false}).limit(500)).catch(()=>[]);
 return `<div class="head"><div><button class="btn sm ghost" data-a="fsel" data-id="" style="margin-bottom:8px">← ფოლდერები</button><h1>არქივი</h1><p class="sub">დაარქივებული ფოლდერები და კითხვები. აღდგენის შემდეგ ისინი ისევ ბანკში გამოჩნდება.</p></div></div>
 <section class="panel"><h2>ფოლდერები (${FDA.length})</h2>${FDA.length?`<div class="scroll"><table class="t"><thead><tr><th>ფოლდერი</th><th>დაარქივდა</th><th></th></tr></thead><tbody>${FDA.map(f=>`<tr><td><b>${esc(f.name)}</b>${f.description?`<div class="sub">${esc(plain(f.description).slice(0,120))}</div>`:''}</td><td class="nowrap">${fmt(f.updated_at||f.created_at)}</td><td class="ra"><button class="btn sm" data-a="funarch" data-id="${f.id}">აღდგენა</button><button class="btn sm ghost" data-a="fhist" data-id="${f.id}">ისტორია</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="sub">დაარქივებული ფოლდერი არ არის.</p>'}</section>
 <section class="panel"><h2>კითხვები (${ARQ.length})</h2>${ARQ.length?`<div class="scroll"><table class="t"><thead><tr><th>კითხვა</th><th>ფოლდერი</th><th>დაარქივდა</th><th></th></tr></thead><tbody>${ARQ.map(x=>`<tr><td>${tex(plain(x.body).slice(0,160))}</td><td>${esc(fname(x.folder_id))}</td><td class="nowrap">${fmt(x.updated_at)}</td><td class="ra"><button class="btn sm" data-a="qunarch" data-id="${x.id}">აღდგენა</button><button class="btn sm ghost" data-a="qhist" data-id="${x.id}">ისტორია</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="sub">დაარქივებული კითხვა არ არის.</p>'}</section>`;
}
/* history: who changed what */
const cut=(s,n=220)=>{s=String(s??'');return s.length>n?s.slice(0,n)+'…':s};
const Q_FIELDS=[['body','ტექსტი',r=>plain(r.body)],['type','ტიპი',r=>kindLabel({type:r.type})],['options','ვარიანტები',r=>(r.payload?.options||[]).map((o,i)=>(LET[i]||i+1)+') '+plain(o)).join('  ')],['key','სწორი პასუხი',r=>{const c=r.answer_key?.correct;return c==null?'—':[].concat(c).map(i=>LET[i]||i+1).join(', ')}],['points','ქულა',r=>String(+r.points)],['difficulty','სირთულე',r=>DIFF[r.difficulty]||''],['explanation','ახსნა',r=>plain(r.explanation||'')],['folder','ფოლდერი',r=>fname(r.folder_id)],['archived','სტატუსი',r=>r.archived?'არქივში':'აქტიური']];
const F_FIELDS=[['name','სახელი',r=>r.name],['description','აღწერა',r=>plain(r.description||'')],['instruction','მონაწილის ინსტრუქცია',r=>plain(r.instruction||'')],['archived','სტატუსი',r=>r.archived?'არქივში':'აქტიური']];
function histView(title,cur,hist,fields,created,N){
 const states=[...hist.map(h=>h.snapshot),cur],ev=[];
 hist.forEach((h,i)=>{const a=states[i],b=states[i+1];const d=fields.map(([k,l,f])=>{const x=f(a),y=f(b);return x===y?null:[l,x,y]}).filter(Boolean);ev.push({t:h.changed_at,who:h.changed_by,d})});
 ev.reverse();ev.push({t:created.t,who:created.who,d:null});
 const who=id=>esc(N[id]||(id?'უცნობი მომხმარებელი':'—'));
 return `<h2>${esc(title)}: ცვლილებების ისტორია</h2><div class="hist">${ev.map(e=>`<div class="hv"><div class="hv-h"><b>${e.d?'შეიცვალა':'შეიქმნა'}</b><span>${who(e.who)}</span><time>${fmt(e.t)}</time></div>${e.d?e.d.length?`<table class="t hd"><tbody>${e.d.map(([l,x,y])=>`<tr><th>${esc(l)}</th><td><span class="was">${esc(cut(x))||'—'}</span><span class="now">${esc(cut(y))||'—'}</span></td></tr>`).join('')}</tbody></table>`:'<p class="hint" style="margin:4px 0 0">შენახულია ცვლილების გარეშე (ან შეიცვალა მხოლოდ ფორმატირება).</p>':''}</div>`).join('')}</div><div class="foot"><button class="btn" data-a="close">დახურვა</button></div>`;
}
async function qHist(id){
 modal('<p class="sub"><span class="spin"></span> იტვირთება…</p>',true);
 try{const [cur,h,N]=await Promise.all([q(sb.from('questions').select('*').eq('id',id).single()),q(sb.from('question_history').select('*').eq('question_id',id).order('version',{ascending:true})),staffNames()]);
  const first=h[0]?.snapshot||cur;modal(histView('კითხვა',cur,h,Q_FIELDS,{t:first.created_at||first.updated_at,who:first.updated_by},N),true)}
 catch(e){modal(`<p class="err">${esc(errText(e))}</p><div class="foot"><button class="btn" data-a="close">დახურვა</button></div>`)}
}
async function fHist(id){
 modal('<p class="sub"><span class="spin"></span> იტვირთება…</p>',true);
 try{const [cur,h,N]=await Promise.all([q(sb.from('folders').select('*').eq('id',id).single()),q(sb.from('folder_history').select('*').eq('folder_id',id).order('id',{ascending:true})),staffNames()]);
  modal(histView('ფოლდერი „'+cur.name+'“',cur,h,F_FIELDS,{t:cur.created_at,who:cur.created_by},N),true)}
 catch(e){modal(`<p class="err">${esc(errText(e))}</p><div class="foot"><button class="btn" data-a="close">დახურვა</button></div>`)}
}
async function qArch(id,on){
 const old=await q(sb.from('questions').select('*').eq('id',id).single());
 await q(sb.from('question_history').insert({question_id:id,version:old.version,snapshot:old,changed_by:ME.user.id}));
 await q(sb.from('questions').update({archived:on,version:old.version+1,updated_by:ME.user.id,updated_at:new Date().toISOString()}).eq('id',id));
 await audit(`კითხვა ${on?'გადავიდა არქივში':'აღდგა არქივიდან'}: ${plain(old.body).slice(0,60)}`);
}
async function fArch(id,on){
 const old=await q(sb.from('folders').select('*').eq('id',id).single());
 await q(sb.from('folder_history').insert({folder_id:id,snapshot:old,changed_by:ME.user.id}));
 await q(sb.from('folders').update({archived:on,updated_by:ME.user.id,updated_at:new Date().toISOString()}).eq('id',id));
 await audit(`ფოლდერი „${old.name}“ ${on?'გადავიდა არქივში':'აღდგა არქივიდან'}`);
}
/* modals that hold edits: no close on outside click, warn before losing changes */
let MSNAP=null;
const mState=()=>{const b=$('#modal .box');return b?[...b.querySelectorAll('input:not([type=file]):not([type=hidden]),textarea,select,.rte-ed')].map(e=>e.classList.contains('rte-ed')?e.innerHTML:e.type==='checkbox'||e.type==='radio'?e.checked:e.value).join('\u0001'):''};
const mGuard=()=>{MSNAP=mState()};
function tryClose(){if(MSNAP!=null&&$('#modal .box')&&mState()!==MSNAP){if(!$('#mdisc'))$('#modal').insertAdjacentHTML('beforeend',`<div class="mb" id="mdisc"><div class="box" role="alertdialog" aria-modal="true" style="max-width:30em"><h2>ცვლილებები არ არის შენახული</h2><p>თუ ახლა დახურავთ, შეუნახავი ცვლილებები დაიკარგება.</p><div class="foot"><button class="btn" data-a="dstay">დაბრუნება</button><button class="btn dark" data-a="dgo">დახურვა შენახვის გარეშე</button></div></div></div>`);$('#mdisc [data-a=dstay]').focus();return}close()}
const mSaved=()=>{mGuard();const s=$('#m-st');if(s){s.textContent='✓ შენახულია '+new Date().toLocaleTimeString('ka-GE',{hour:'2-digit',minute:'2-digit'});s.className='m-st ok'}};
/* one button clears formatting in every field of the open editor (images stay) */
function stripFmt(h){const d=document.createElement('div');d.innerHTML=h;d.querySelectorAll('b,strong,i,em,u,font,span,mark,s,strike,small,big').forEach(e=>e.replaceWith(...e.childNodes));d.querySelectorAll('*').forEach(e=>{['style','color','size','face','align'].forEach(a=>e.removeAttribute(a))});return d.innerHTML}
/* folders */
function fEdit(id){
 const f=id?FD.find(x=>x.id===id)||FDA.find(x=>x.id===id):{name:'',description:'',instruction:''};
 modal(`<h2 id="fe-h">${id?'ფოლდერის რედაქტირება':'ახალი ფოლდერი'}</h2><input type="hidden" id="fe-id" value="${esc(id||'')}">
 <label class="f">სახელი<input id="fe-name" value="${esc(f.name)}" placeholder="მაგ. მათემატიკა, ლოგიკა, კანონმდებლობა"></label>
 <div class="f"><span>აღწერა (ჩანს მხოლოდ პერსონალისთვის)</span>${rte('fe-desc',f.description)}</div>
 <div class="f"><span>ინსტრუქცია მონაწილისთვის</span><p class="hint" style="margin:0 0 6px">ტესტის დროს ჩანს ამ ფოლდერის კითხვებთან. შეიძლება ცარიელი დარჩეს.</p>${rte('fe-instr',f.instruction)}</div>
 <p class="err" id="fe-err"></p><div class="foot"><button class="btn ghost" data-a="fmtclr" style="margin-right:auto">✕ ფორმატის მოხსნა</button><span id="m-st" class="m-st"></span><button class="btn" data-a="close">დახურვა</button><button class="btn pri" data-a="fsave">შენახვა</button></div>`,true);
 mGuard();
}
async function fSave(){
 const id=$('#fe-id').value,name=$('#fe-name').value.trim();if(!name){$('#fe-err').textContent='შეიყვანეთ სახელი';return}
 const row={name,description:rteVal('fe-desc'),instruction:rteVal('fe-instr'),updated_at:new Date().toISOString(),updated_by:ME.user.id};
 try{
  if(id){const old=await q(sb.from('folders').select('*').eq('id',id).single());await q(sb.from('folder_history').insert({folder_id:id,snapshot:old,changed_by:ME.user.id}));await q(sb.from('folders').update(row).eq('id',id));await q(sb.from('questions').update({topic:name}).eq('folder_id',id))}
  else{const r=await q(sb.from('folders').insert({...row,created_by:ME.user.id}).select().single());$('#fe-id').value=r.id;$('#fe-h').textContent='ფოლდერის რედაქტირება'}
  $('#fe-err').textContent='';await audit(`ფოლდერი „${name}“ ${id?'განახლდა':'შეიქმნა'}`);mSaved();toast('ფოლდერი შენახულია');if(VIEW==='bank')render();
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
 <label class="rte-img" title="სურათის ჩასმა">სურათი<input type="file" accept="image/*" data-rteimg="1" hidden></label></div>
 <div class="rte-ed" id="${id}" contenteditable="true">${v}</div></div>`;
}
const rteVal=id=>{const el=$('#'+id);if(!el)return '';if(!el.textContent.trim()&&!el.querySelector('img'))return '';return clean(el.innerHTML).trim()};
let rteRange=null,rteEl=null;
document.addEventListener('selectionchange',()=>{const s=getSelection();if(!s.rangeCount)return;const n=s.anchorNode,ed=(n&&(n.nodeType===1?n:n.parentElement))?.closest?.('.rte-ed');if(ed){rteRange=s.getRangeAt(0).cloneRange();rteEl=ed}});
const rteRestore=ed=>{ed.focus();if(rteRange&&rteEl===ed){const s=getSelection();s.removeAllRanges();s.addRange(rteRange)}};
document.addEventListener('mousedown',e=>{const b=e.target.closest?.('.rte-tb button[data-cmd]');if(!b)return;e.preventDefault();const ed=b.closest('.rte').querySelector('.rte-ed');rteRestore(ed);document.execCommand('styleWithCSS',false,false);document.execCommand(b.dataset.cmd,false,null)});
document.addEventListener('change',e=>{const el=e.target;
 if(el.dataset?.cmdsel){if(!el.value)return;const ed=el.closest('.rte').querySelector('.rte-ed');rteRestore(ed);document.execCommand('styleWithCSS',false,el.dataset.cmdsel==='foreColor');document.execCommand(el.dataset.cmdsel,false,el.value);if(el.dataset.cmdsel==='fontSize')fontFix(ed);if(el.tagName==='SELECT')el.value=''}
 if(el.dataset?.rteimg){const f=el.files[0];el.value='';if(f)rteImage(el.closest('.rte').querySelector('.rte-ed'),f)}});
const FSZ={1:'0.75em',2:'0.85em',3:'1em',4:'1.15em',5:'1.35em',6:'1.7em',7:'2.2em'};
function fontFix(ed){ed.querySelectorAll('font[size]').forEach(f=>{const sp=document.createElement('span');sp.style.fontSize=FSZ[f.getAttribute('size')]||'1em';if(f.color)sp.style.color=f.color;sp.append(...f.childNodes);f.replaceWith(sp)});ed.querySelectorAll('span[style*="font-size"] span[style*="font-size"]').forEach(x=>{if(x.parentElement.childNodes.length===1){x.parentElement.style.fontSize=x.style.fontSize;x.replaceWith(...x.childNodes)}})}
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
const KINDS={closed:'დახურული (ერთი ან რამდენიმე სწორი)',essay:'ღია: ვრცელი პასუხი',file:'ფაილის ატვირთვა'};
const KINDS_OLD={info:'საერთო ტექსტი (პასუხის გარეშე)',short:'ღია: მოკლე პასუხი',tf:TYPES.tf,match:TYPES.match,order:TYPES.order,cloze:TYPES.cloze,numeric:TYPES.numeric,hotspot:TYPES.hotspot,code:TYPES.code};
function qEdit(id,parent){
 const pq=parent&&QS.find(y=>y.id===parent);
 const fid=id?QS.find(y=>y.id===id)?.folder:pq?pq.folder:(F.folder&&F.folder!=='none'&&F.folder!=='archive'?F.folder:null);
 if(!id&&!fid){toast('ჯერ გახსენით ფოლდერი');return}
 const base={type:'single',folder:fid,diff:2,pts:1,tags:[],text:'',expl:'',opts:['',''],ans:null,parent:null,gpos:0};
 const x=id?QS.find(y=>y.id===id):pq?{...base,parent,gpos:QS.filter(y=>y.parent===parent).length+1}:base;
 QE={id:id||null,kind:QKIND(x),opts:(x.opts&&x.opts.length?x.opts:['','']).slice(),ans:Array.isArray(x.ans)?x.ans.slice():x.ans==null?[]:[x.ans],x,hasKids:!!id&&QS.some(y=>y.parent===id)};
 let spec='';try{if(SPEC[x.type])spec=SPEC[x.type][1](x)}catch(_){}QE.spec=spec;
 const kinds={...KINDS,...(KINDS[QE.kind]?{}:{[QE.kind]:KINDS_OLD[QE.kind]||TYPES[QE.kind]})};
 modal(`<div class="qe-h"><h2 id="qe-h">${id?'კითხვის რედაქტირება':parent?'მიბმული კითხვა':'ახალი კითხვა'}</h2><span class="chip">📁 ${esc(fname(x.folder))}</span></div><input type="hidden" id="qe-folder" value="${esc(x.folder||'')}">
 <div class="row"><label class="f">ტიპი<select id="qe-type" data-c="qek">${Object.entries(kinds).map(([k,v])=>`<option value="${k}"${k===QE.kind?' selected':''}>${v}</option>`).join('')}</select></label>
 <label class="f" style="max-width:11em">სირთულე<select id="qe-diff">${[1,2,3].map(d=>`<option value="${d}"${d===x.diff?' selected':''}>${DIFF[d]}</option>`).join('')}</select></label><label class="f" id="qe-pts-w" style="max-width:8em">ქულა<input id="qe-pts" type="number" min="0.5" step="0.5" value="${x.pts||1}"></label><label class="f">თეგები<input id="qe-tags" value="${esc((x.tags||[]).join(', '))}" placeholder="მძიმით"></label></div>
 <div class="f"><span>კითხვის ტექსტი</span>${rte('qe-text',x.text)}</div>
 <div id="qe-body"></div>
 <label class="f" id="qe-expl-w">ახსნა მონაწილისთვის <span class="hint" style="font-weight:400">(არასავალდებულო; ჩანს პასუხის შემდეგ სავარჯიშო რეჟიმში და შედეგის განხილვისას)</span><input id="qe-expl" value="${esc(x.expl||'')}"></label>
 <details id="qe-grp" style="margin-top:8px"${x.parent?' open':''}${x.parent||QE.hasKids?'':' hidden'}><summary>ჯგუფი: მიბმა ძირითად კითხვაზე</summary>
 <div class="row" style="margin-top:8px"><label class="f">მიბმულია ძირითად კითხვაზე<select id="qe-parent"${QE.hasKids?' disabled':''}>${qeParents(x.folder,x.parent)}</select></label><label class="f" style="max-width:9em">რიგი ჯგუფში<input id="qe-gpos" type="number" min="0" value="${x.gpos||0}"></label></div>
 <p class="hint" style="margin-top:-6px">${QE.hasKids?'ამ კითხვას აქვს მიბმული კითხვები, ამიტომ თავად დამოუკიდებელია.':'მიბმული კითხვები ტესტში ყოველთვის ძირითადი კითხვის შემდეგ, მასთან ერთად ჩნდება, არევის დროსაც.'}</p></details>
 <div class="qe-pv" id="qe-pv" hidden><p class="sub" style="margin:0 0 6px">წინასწარი ნახვა: ასე დაინახავს მონაწილე</p><div class="prev" id="qe-prev"></div></div><p class="err" id="qe-err"></p>
 <div class="foot"><button class="btn ghost" data-a="fmtclr" style="margin-right:auto" title="კითხვის და ყველა პასუხის ფორმატირების მოხსნა (სურათები რჩება)">✕ ფორმატის მოხსნა</button><span id="m-st" class="m-st"></span><button class="btn" data-a="close">დახურვა</button><button class="btn" data-a="qprev" id="qe-pvb">წინასწარი ნახვა</button>${parent||x.parent?'':'<button class="btn" data-a="qsavenew">შენახვა და ახალი</button>'}<button class="btn pri" data-a="qsave">შენახვა</button></div>`,true);
 qeBody();mGuard();
}
function qeParents(fid,cur){
 const cores=QS.filter(y=>!y.parent&&y.id!==QE?.id&&y.folder===fid);
 return `<option value="">არა: დამოუკიდებელი კითხვა</option>${cores.map(y=>`<option value="${y.id}"${y.id===cur?' selected':''}>${y.type==='info'?'[საერთო ტექსტი] ':''}${esc(plain(y.text).slice(0,70))}</option>`).join('')}`;
}
function qeBody(){
 const k=QE.kind,w=$('#qe-body');
 $('#qe-pts-w').style.display=k==='info'?'none':'';$('#qe-expl-w').style.display=k==='info'?'none':'';
 if(k==='closed')w.innerHTML=`<div class="f"><span>პასუხის ვარიანტები</span><p class="hint" style="margin:0 0 6px">მონიშნეთ სწორი პასუხი. თუ რამდენიმეს მონიშნავთ, მონაწილე დაინახავს წარწერას „ამ კითხვას აქვს ერთზე მეტი სწორი პასუხი“. გამოკითხვისთვის არცერთი არ მონიშნოთ.</p>
  <div id="qe-opts">${QE.opts.map((o,i)=>`<div class="optrow"><label class="chk" title="სწორი პასუხი"><input type="checkbox" class="qe-ok"${QE.ans.includes(i)?' checked':''}> ${LET[i]||i+1}) სწორი</label>${rte('qe-o'+i,o,true)}<button class="btn sm bad" data-a="qodel" data-i="${i}" aria-label="ვარიანტის წაშლა">✕</button></div>`).join('')}</div>
  <button class="btn sm" data-a="qoadd">+ ვარიანტი</button></div>`;
 else if(k==='info')w.innerHTML='<p class="hint">ეს ბლოკი მონაწილეს ტექსტად ეჩვენება, პასუხის გარეშე. მასზე მიბმული კითხვები მის შემდეგ ერთად გამოჩნდება.</p>';
 else if(k==='short'||k==='essay')w.innerHTML=`<p class="hint">მონაწილე პასუხს წერს ტექსტურ ველში: 20 000 სიმბოლომდე, ნებისმიერი სიმბოლო (ასოები, ციფრები, ნიშნები). პასუხს აფასებს ტრენერი: ქულა (0-დან ამ კითხვის ქულამდე) და კომენტარი.</p><label class="f">საკვანძო სიტყვები ტრენერისთვის (მძიმით, არასავალდებულო)<input id="qe-kw" value="${esc((QE.x.kw||[]).join(', '))}"></label>`;
 else if(k==='file')w.innerHTML='<p class="hint">მონაწილე ტვირთავს ერთ ფაილს (მაქსიმუმ 2 მბ: Word, PDF, სურათი და სხვა). პასუხს აფასებს ტრენერი: ქულა და კომენტარი.</p>';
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
 else if(k!=='info'&&k!=='file')SPEC[k][2]($('#qe-spec').value,x);
 return x;
}
function qePrev(toggle){const pv=$('#qe-pv');if(toggle&&!pv.hidden){pv.hidden=true;$('#qe-pvb').textContent='წინასწარი ნახვა';return}
 try{const x=qeRead(),r=toRow(x);$('#qe-prev').innerHTML=renderQ({...r,id:'preview'},undefined,{pfx:'pv',shuffle:false});$('#qe-err').textContent='';pv.hidden=false;$('#qe-pvb').textContent='ნახვის დამალვა'}catch(e){$('#qe-err').textContent=typeof e==='string'?e:'შეცდომა'}}
async function qSave(andNew){
 let x;try{x=qeRead()}catch(e){$('#qe-err').textContent=typeof e==='string'?e:'შეცდომა';return}
 const r=toRow(x);r.updated_by=ME.user.id;r.updated_at=new Date().toISOString();
 try{
  if(QE.id){const old=await q(sb.from('questions').select('*').eq('id',QE.id).single());await q(sb.from('question_history').insert({question_id:old.id,version:old.version,snapshot:old,changed_by:ME.user.id}));r.version=old.version+1;await q(sb.from('questions').update(r).eq('id',QE.id))}
  else{const n=await q(sb.from('questions').insert(r).select('id').single());QE.id=n.id}
  await audit(`კითხვა ${QE.x.id?'განახლდა':'დაემატა'}: ${plain(x.text).slice(0,60)}`);
  $('#qe-err').textContent='';toast('კითხვა შენახულია');
  if(VIEW==='bank')await render();else await loadQs();
  const fresh=QS.find(y=>y.id===QE.id);if(fresh)QE.x=fresh;
  if(andNew){MSNAP=null;qEdit(null)}else{$('#qe-h').textContent='კითხვის რედაქტირება';mSaved();if(!$('#qe-pv').hidden)qePrev()}
 }catch(e){$('#qe-err').textContent=errText(e)}
}

/* ---------- import: Word (.docx), PDF, Excel, plain text ---------- */
let IMP=[];
const LIBS={jszip:'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js',mammoth:'https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js',xlsx:'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',pdf:'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.6.82/build/pdf.min.mjs',pdfw:'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.6.82/build/pdf.worker.min.mjs'};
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
 if(!FD.find(f=>f.id===F.folder)){toast('ჯერ გახსენით ფოლდერი');return}
 IMP=[];modal(`<div class="qe-h"><h2>კითხვების იმპორტი</h2><span class="chip">📁 ${esc(fname(F.folder))}</span></div><input type="hidden" id="imp-folder" value="${esc(F.folder)}">
 <div class="row"><label class="f">ფაილი (.docx, .pdf, .xlsx)<input type="file" accept=".docx,.pdf,.xlsx,.xls,.csv,.txt" data-c="impf"></label></div>
 <details><summary>როგორ უნდა იყოს ფაილი გამართული</summary><div class="hint imp-help">${IMP_HELP}</div></details>
 <label class="f" style="margin-top:8px">ან ჩასვით ტექსტი<textarea id="imp-txt" data-c="imp" style="min-height:140px" placeholder="1. კითხვის ტექსტი&#10;ა) ვარიანტი&#10;*ბ) სწორი ვარიანტი"></textarea></label>
 <div id="imp-res"></div>
 <div class="foot"><button class="btn" data-a="close">დახურვა</button><button class="btn pri" id="imp-go" data-a="impgo" disabled>დამატება</button></div>`,true);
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
const ansIdx=(s,n)=>[...new Set(String(s).split(/[,\s;]+/).filter(c=>c&&!/^(და|and)$/i.test(c)).map(c=>/^\d+$/.test(c)?+c-1:letterIdx(c[0])).filter(i=>i>=0&&i<n))];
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
 rows.slice(1).forEach((r,n)=>{const qt=String(r[cQ]??'').trim();if(!qt)return;const cells=cO.map(i=>String(r[i]??'').trim()),keep=cells.map((v,i)=>v?i:-1).filter(i=>i>=0),opts=keep.map(i=>cells[i]);
  const x={text:esc(qt).replace(/\n/g,'<br>'),diff:cD>=0&&r[cD]!==''?diffOf(r[cD]):2,pts:cP>=0?+String(r[cP]).replace(',','.')||1:1,tags:['იმპორტი'],expl:''};
  if(!opts.length){x.type='essay';x.kw=[]}
  else if(opts.length<2){errs.push(`რიგი ${n+2}: საჭიროა მინიმუმ 2 ვარიანტი`);return}
  else{x.opts=opts.map(o=>esc(o));const a=cA>=0?ansIdx(r[cA],cells.length).map(i=>keep.indexOf(i)).filter(i=>i>=0):[]; /* the letter is the column's, also after an empty option */if(a.length>1){x.type='multi';x.ans=a}else{x.type='single';x.ans=a.length?a[0]:null}}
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
/* import preview: every item editable before saving; duplicates of existing questions are flagged and skipped by default */
const normQ=h=>plain(h).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const wordsOf=t=>new Set(t.split(' ').filter(w=>w.length>1));
function simQ(a,b){if(!a||!b)return 0;if(a===b)return 1;const A=wordsOf(a),B=wordsOf(b);if(A.size<4||B.size<4)return 0;let n=0;A.forEach(w=>{if(B.has(w))n++});return n/(A.size+B.size-n)}
function impDups(){
 const ex=QS.map(x=>({n:normQ(x.text),o:(x.opts||[]).map(normQ).sort().join('|'),x}));const seen=[];
 for(const it of IMP){it.dup=null;const n=normQ(it.text),o=(it.opts||[]).map(normQ).sort().join('|');
  let best=null,bs=0;for(const e of ex){const s=simQ(n,e.n);if(s>bs){bs=s;best=e}}
  if(best&&bs>=0.85)it.dup={kind:bs===1&&best.o===o?'same':'similar',where:fname(best.x.folder),text:plain(best.x.text).slice(0,120)};
  else{const k=seen.find(z=>simQ(n,z.n)>=0.95);if(k)it.dup={kind:'file',where:'',text:'იგივე კითხვა ამ ფაილში უკვე არის (№'+k.i+')'}}
  seen.push({n,i:IMP.indexOf(it)+1});if(it.skip==null)it.skip=!!it.dup}
}
const impIssue=x=>x.type==='info'?'':x.opts&&x.opts.length<2?'მინიმუმ 2 ვარიანტია საჭირო':x.opts&&x.opts.some(o=>!plain(o).trim()&&!/<img/i.test(o))?'ცარიელი ვარიანტი':x.opts&&(x.ans==null||(Array.isArray(x.ans)&&!x.ans.length))?'სწორი პასუხი არ არის მონიშნული':!plain(x.text).trim()&&!/<img/i.test(x.text)?'კითხვის ტექსტი ცარიელია':'';
function impCard(x,i){
 if(x.type==='info')return `<div class="impc info${x.skip?' skip':''}${x.dup?' dup':''}" data-ii="${i}"><div class="impc-h"><b>№${i+1}</b><span class="chip">საერთო ტექსტი + ${x.children?.length||0} კითხვა</span><label class="chk" style="margin-left:auto"><input type="checkbox" class="imp-skip"${x.skip?' checked':''}> გამოტოვება</label></div>${x.dup?`<p class="imp-w">⚠ მსგავსი საერთო ტექსტი უკვე არის ფოლდერში „${esc(x.dup.where)}“</p>`:''}<div class="sub">${esc(plain(x.text).slice(0,200))}</div>${(x.children||[]).map(c=>`<div class="sub" style="margin-left:14px">• ${esc(plain(c.text).slice(0,100))}${impIssue(c)?` <b style="color:var(--bad)">⚠ ${impIssue(c)}, დამატების შემდეგ ბანკში გაასწორეთ</b>`:''}</div>`).join('')}</div>`;
 const closed=!!x.opts,ok=j=>Array.isArray(x.ans)?x.ans.includes(j):x.ans===j,iss=impIssue(x);
 return `<div class="impc${x.skip?' skip':''}${iss?' bad':''}${x.dup?' dup':''}" data-ii="${i}">
 <div class="impc-h"><b>№${i+1}</b><select class="imp-type" aria-label="ტიპი"><option value="closed"${closed?' selected':''}>დახურული</option><option value="essay"${closed?'':' selected'}>ღია: ვრცელი</option></select>
 <label class="imp-n">ქულა <input type="number" class="imp-pts" min="0.5" step="0.5" value="${x.pts||1}"></label><select class="imp-diff" aria-label="სირთულე">${[1,2,3].map(d=>`<option value="${d}"${d===(x.diff||2)?' selected':''}>${DIFF[d]}</option>`).join('')}</select>
 <label class="chk" style="margin-left:auto"><input type="checkbox" class="imp-skip"${x.skip?' checked':''}> გამოტოვება</label><button class="btn sm ghost bad" data-a="impdel" data-i="${i}" aria-label="წაშლა">✕</button></div>
 ${x.dup?`<p class="imp-w">⚠ ${x.dup.kind==='file'?esc(x.dup.text):`${x.dup.kind==='same'?'ზუსტად ასეთი':'ძალიან მსგავსი'} კითხვა უკვე არის ფოლდერში „${esc(x.dup.where)}“: ${esc(x.dup.text)}`}</p>`:''}${iss?`<p class="imp-e">${iss}</p>`:''}
 <div class="imp-t" contenteditable="true" aria-label="კითხვის ტექსტი">${isHTML(x.text)?clean(x.text):esc(x.text)}</div>
 ${closed?`<div class="imp-os">${x.opts.map((o,j)=>`<div class="imp-o"><label class="chk" title="სწორი პასუხი"><input type="checkbox" class="imp-ok"${ok(j)?' checked':''}> ${LET[j]||j+1})</label><div class="imp-ot" contenteditable="true">${isHTML(o)?clean(o):esc(o)}</div><button class="btn sm ghost" data-a="impodel" data-i="${i}" data-j="${j}" aria-label="ვარიანტის წაშლა">✕</button></div>`).join('')}<button class="btn sm" data-a="impoadd" data-i="${i}">+ ვარიანტი</button></div>`:''}</div>`;
}
function impSync(){
 document.querySelectorAll('#imp-res .impc').forEach(c=>{const x=IMP[+c.dataset.ii];if(!x)return;x.skip=c.querySelector('.imp-skip').checked;if(x.type==='info')return;
  x.text=clean(c.querySelector('.imp-t').innerHTML).trim();x.pts=+c.querySelector('.imp-pts').value||1;x.diff=+c.querySelector('.imp-diff').value||2;
  if(c.querySelector('.imp-type').value==='closed'){const os=[...c.querySelectorAll('.imp-ot')].map(e=>clean(e.innerHTML).trim()),ans=[...c.querySelectorAll('.imp-ok')].map((e,j)=>e.checked?j:-1).filter(j=>j>=0);
   x.opts=os.length?os:['',''];if(ans.length>1){x.type='multi';x.ans=ans}else{x.type='single';x.ans=ans.length?ans[0]:null}}
  else{x.type='essay';delete x.opts;delete x.ans;x.kw=x.kw||[]}});
}
function impDraw(){
 const L=IMP,n=L.filter(x=>!x.skip).reduce((s,x)=>s+1+(x.children?.length||0),0),dups=L.filter(x=>x.dup).length,bad=L.filter(x=>!x.skip&&impIssue(x)).length,only=$('#imp-only')?.checked;
 $('#imp-res').innerHTML=`<div class="imp-sum"><span><b>${n}</b> დაემატება</span>${dups?`<span class="chip warn">${dups} მსგავსი უკვე არსებობს${L.some(x=>x.dup&&x.skip)?' (გამოტოვებულია)':''}</span>`:''}${bad?`<span class="chip bad">${bad} საჭიროებს გასწორებას</span>`:''}${L.length-L.filter(x=>!x.skip).length?`<span class="chip">${L.length-L.filter(x=>!x.skip).length} გამოტოვებული</span>`:''}<label class="chk" style="margin-left:auto"><input type="checkbox" id="imp-only" data-c="imponly"${only?' checked':''}> მხოლოდ პრობლემურები</label></div>
 ${(IMP.errs||[]).slice(0,8).map(e=>`<div class="err">${esc(e)}</div>`).join('')}
 <p class="hint">შეამოწმეთ, როგორ წაიკითხა სისტემამ ფაილი. ტექსტი, ვარიანტები და სწორი პასუხები აქვე სწორდება, შემდეგ დააჭირეთ „დამატება“.</p>
 <div class="imp-list2">${L.map((x,i)=>only&&!x.dup&&!impIssue(x)?'':impCard(x,i)).join('')}</div>`;
 $('#imp-go').disabled=!n;$('#imp-go').textContent=n?`დამატება (${n})`:'დამატება';caps($('#imp-go').parentElement);
}
function impShow(r){IMP=r.out;IMP.errs=r.errs;impDups();impDraw()}
function impPrev(){const t=$('#imp-txt').value;if(t.trim())impShow(parseLines(textLines(t)));else{$('#imp-res').innerHTML='';$('#imp-go').disabled=true}}
async function impGo(){
 impSync();const todo=IMP.filter(x=>!x.skip),bad=todo.findIndex(x=>impIssue(x));
 if(bad>=0){const k=IMP.indexOf(todo[bad]);impDraw();toast(`გაასწორეთ №${k+1}: ${impIssue(todo[bad])} (ან მონიშნეთ „გამოტოვება“)`);document.querySelector(`#imp-res .impc[data-ii="${k}"]`)?.scrollIntoView({block:'center'});return}
 const fid=$('#imp-folder').value,topic=fname(fid);let n=0,batch=[];$('#imp-go').disabled=true;
 const t0=Date.now();let seq=0;
 const row=(x,extra={})=>({...toRow({...x,folder:fid,topic,...extra}),updated_by:ME.user.id,created_at:new Date(t0+(seq++)*10).toISOString()});
 const flush=async()=>{if(batch.length){await q(sb.from('questions').insert(batch));n+=batch.length;batch=[]}};
 try{
  for(const x of todo){
   if(x.children?.length){await flush();const core=await q(sb.from('questions').insert(row(x)).select('id').single());n++;
    await q(sb.from('questions').insert(x.children.map((c,i)=>row(c,{parent:core.id,gpos:i+1}))));n+=x.children.length}
   else{batch.push(row(x));if(batch.length>=50)await flush()}
  }
  await flush();await audit(`იმპორტირდა ${n} კითხვა ფოლდერში „${topic}“`);F.folder=fid;store.set('tp-folder',fid);close();render();toast(n+' კითხვა დაემატა');
 }catch(e){fail(e);$('#imp-go').disabled=false;if(n){toast(`${n} უკვე დაემატა, დანარჩენი ვერა`);render()}}
}
/* folder -> Word (.docx) in the same layout the importer reads: "1. question" in bold, "ა) option", correct options underlined */
async function wordExport(){
 const cur=FD.find(f=>f.id===F.folder);if(!cur)return;
 try{await loadJS(LIBS.jszip)}catch(e){return toast('Word ბიბლიოთეკა ვერ ჩაიტვირთა')}
 const X=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const run=(t,o={})=>`<w:r><w:rPr>${o.b?'<w:b/>':''}${o.u?'<w:u w:val="single"/>':''}</w:rPr><w:t xml:space="preserve">${X(t)}</w:t></w:r>`;
 const para=(...runs)=>`<w:p>${runs.join('')}</w:p>`;
 const txt=h=>plain(h).replace(/\s+/g,' ').trim();
 const P=[];let n=0,imgs=0;
 const one=x=>{n++;if(/<img/i.test(x.text)||(x.opts||[]).some(o=>/<img/i.test(o)))imgs++;
  P.push(para(run(n+'. ',{b:true}),run(txt(x.text),{b:true})));
  const ok=i=>Array.isArray(x.ans)?x.ans.includes(i):x.ans===i;
  (x.opts||[]).forEach((o,i)=>P.push(ok(i)?para(run((LET[i]||'ა')+') '),run(txt(o),{u:true})):para(run((LET[i]||'ა')+') '+txt(o)))));
  P.push(para(run('ქულა: '+x.pts)),para(run('სირთულე: '+DIFF[x.diff])),para())};
 for(const x of QS.filter(y=>!y.parent&&y.folder===cur.id)){
  const kids=QS.filter(y=>y.parent===x.id).sort((a,b)=>a.gpos-b.gpos);
  if(x.type==='info'){P.push(para(run(`ინსტრუქცია (${kids.length}): `,{b:true}),run(txt(x.text))));kids.forEach(one);P.push(para(run('---')))}
  else{one(x);kids.forEach(one)}
 }
 const doc=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${P.join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
 const z=new JSZip();
 z.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
 z.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
 z.file('word/document.xml',doc);
 const blob=await z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=cur.name.replace(/[\\/:*?"<>|]+/g,'_')+'.docx';document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},800);
 await audit(`ფოლდერი „${cur.name}“ ექსპორტირდა Word-ში (${n} კითხვა)`);toast(`${n} კითხვა ექსპორტირდა${imgs?`. ${imgs} კითხვაში სურათია: Word-ში ჩანაწერია „[სურათი]“`:''}`);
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
  <p class="sub">≈${tot} კითხვა · ${t.mode==='section'?t.rules.length+' სექცია, სულ '+t.rules.reduce((m,r)=>m+(+r.minutes||t.section_min),0)+' წთ':t.time_limit_min?t.time_limit_min+' წთ':'დროის გარეშე'} · ზღვარი ${t.pass_pct}%${+t.negative_ratio?' · უარყოფითი ქულა':''}</p>
  <ul class="chk-list" style="margin:8px 0 12px">${P_.map(p=>`<li><b>${p.ok?'✓':'!'}</b><span>${p.label} <span class="sub">(ბანკში ${p.avail})</span></span></li>`).join('')}</ul>
  ${short?'<p class="err">ფოლდერში კითხვები არ ჰყოფნის წესს</p>':''}
  <div class="acts"><button class="btn sm" data-a="tedit" data-id="${t.id}">რედაქტირება</button>${flow}<button class="btn sm ghost" data-a="tprev" data-id="${t.id}" title="ტესტის გავლა მონაწილის თვალით, შედეგი არ ინახება">▶ გადახედვა</button><button class="btn sm ghost" data-a="tcopy" data-id="${t.id}">⧉ კოპირება</button></div></article>`}).join('')}</div>`:'<div class="empty">ტესტი ჯერ არ არის. შექმენით პირველი.</div>'}`;
}
function ruleRow(r){
 return `<div class="row rule" data-rule${r.folder?'':` data-topic="${esc(r.topic||'')}"`}><label class="f">ფოლდერი<select class="ru-f">${r.folder?'':`<option value="" selected>ძველი წესი: თემა „${esc(r.topic||'')}“</option>`}${FD.map(f=>`<option value="${f.id}"${f.id===r.folder?' selected':''}>${esc(f.name)} (${ruleUnits({folder:f.id,diff:0}).length})</option>`).join('')}</select></label>
 <label class="f">სირთულე<select class="ru-d"><option value="0">ყველა</option>${[1,2,3].map(d=>`<option value="${d}"${+r.diff===d||(!r.folder&&r.hardPct===100&&d===3)?' selected':''}>მხოლოდ ${DIFF[d].toLowerCase()}</option>`).join('')}</select></label>
 <label class="f" style="max-width:9em">რაოდენობა<input class="ru-c" type="number" min="0" value="${r.count??0}" title="0 = ყველა"></label><label class="f ru-mw" style="max-width:10em" title="მხოლოდ სექციურ რეჟიმში: ამ სექციის დრო. ცარიელი = ნაგულისხმევი">სექციის დრო (წთ)<input class="ru-m" type="number" min="0" value="${r.minutes||''}" placeholder="ნაგულისხმ."></label>
 <label class="chk" style="align-self:end;margin-bottom:12px"><input type="checkbox" class="ru-r"${r.random!==false?' checked':''}> შემთხვევით</label>${r.folder||!r.topic?`<label class="chk" style="align-self:end;margin-bottom:12px" title="ამ ფოლდერის კითხვები ტესტში ზედიზედ, ერთ ბლოკად ჩანს და ირევა მხოლოდ ერთმანეთში"><input type="checkbox" class="ru-t"${r.together?' checked':''}> ერთად (ირევა მხოლოდ ერთმანეთში)</label>`:''}
 <button class="btn sm bad" data-a="rdel" aria-label="წესის წაშლა" style="align-self:end;margin-bottom:10px">✕</button></div>`;
}
function tEdit(id){
 if(!FD.length){toast('ჯერ შექმენით ფოლდერი კითხვების ბანკში');return}
 const t=id?TS.find(x=>x.id===id):{name:'',mode:'exam',time_limit_min:30,section_min:5,rules:[{folder:F.folder&&F.folder!=='none'?F.folder:FD[0].id,count:10,diff:0,random:true}],shuffle_questions:true,shuffle_options:true,negative_ratio:0,pass_pct:60,max_attempts:1,weights:{...W0},threshold_yellow:30,threshold_red:70,instruction:'',exit_code:''};
 modal(`<h2>${id?'ტესტის პარამეტრები':'ახალი ტესტი'}</h2><input type="hidden" id="te-id" value="${esc(id||'')}">
 <label class="f">სახელი<input id="te-name" value="${esc(t.name)}" placeholder="მაგ. საბოლოო გამოცდა"></label>
 <div class="row"><label class="f">რეჟიმი<select id="te-mode">${Object.entries(MODES).map(([k,v])=>`<option value="${k}"${k===t.mode?' selected':''}>${v}</option>`).join('')}</select></label><label class="f">საერთო დრო (წთ, 0 = გარეშე)<input id="te-time" type="number" min="0" value="${t.time_limit_min}"></label><label class="f" title="სექციური რეჟიმი: ყოველი ფოლდერის რიგი ცალკე სექციაა. აქ მითითებული დრო გამოიყენება, თუ სექციას თავისი დრო არ აქვს.">სექციის დრო ნაგულისხმევად (წთ)<input id="te-sec" type="number" min="1" value="${t.section_min}"></label></div>
 <div class="f"><span>მთავარი ინსტრუქცია</span><p class="hint" style="margin:0 0 6px">მონაწილე ტესტის დაწყებამდე კითხულობს და ეთანხმება („ვეთანხმები“).</p>${rte('te-instr',t.instruction||'')}</div>
 <h3 style="margin-top:14px">კითხვები ფოლდერებიდან</h3><p class="hint">რაოდენობა 0 = ფოლდერის ყველა კითხვა. „შემთხვევით“ მონიშნული: კითხვები შემთხვევით შეირჩევა; მოუნიშნავი: ბანკის რიგით. მიბმული კითხვები ყოველთვის ძირითადთან ერთად მოდის და რაოდენობაში ერთ ერთეულად ითვლება. სექციურ რეჟიმში თითო ხაზი ერთი სექციაა.</p>
 <div id="te-rules">${t.rules.map(ruleRow).join('')}</div><div class="acts"><button class="btn sm" data-a="radd">+ ფოლდერი</button><button class="btn sm" data-a="bpopen">▦ ბლუპრინტი (ფოლდერი × სირთულე)</button></div><p class="hint" id="te-sum" style="margin-top:8px"></p><div id="te-bp" hidden></div>
 <h3 style="margin-top:16px">წესები ტესტზე</h3>
 <div class="row"><label class="chk"><input type="checkbox" id="te-sq"${t.shuffle_questions?' checked':''}> კითხვების არევა (ჯგუფები ერთად რჩება)</label><label class="chk"><input type="checkbox" id="te-so"${t.shuffle_options?' checked':''}> პასუხების არევა</label><label class="chk"><input type="checkbox" id="te-neg"${+t.negative_ratio?' checked':''}> უარყოფითი ქულა (−25%)</label></div>
 <div class="row"><label class="chk"><input type="checkbox" id="te-rv"${t.allow_review?' checked':''}> დასრულების შემდეგ მონაწილე ხედავს სწორ პასუხებს</label><label class="chk"><input type="checkbox" id="te-ap"${t.allow_appeal?' checked':''}> მონაწილეს შეუძლია შეფასების გასაჩივრება</label></div>
 <div class="row"><label class="f">გამსვლელი ზღვარი %<input id="te-pass" type="number" min="0" max="100" value="${t.pass_pct}"></label><label class="f">მცდელობები (0 = შეუზღუდავი)<input id="te-att" type="number" min="0" value="${t.max_attempts}"></label><label class="f">სრული ეკრანიდან გასვლის კოდი<input id="te-exit" value="${esc(t.exit_code||'')}" placeholder="მაგ. 4821" autocomplete="off"></label></div>
 <p class="hint">საგამოცდო რეჟიმში სრული ეკრანიდან გასვლისას ტესტი იბლოკება. გაგრძელება შესაძლებელია სრულ ეკრანზე დაბრუნებით ან ამ კოდით, რომელსაც ადმინი ეუბნება მონაწილეს. ყოველი გასვლა ფიქსირდება.</p>
 <h3 style="margin-top:8px">რისკის წონები და ზღვრები</h3><p class="hint">თითო სიგნალი ამ წონით ემატება რისკის ქულას (0–100)</p>
 <div class="row">${Object.keys(W0).map(k=>`<label class="f">${SIG[k]}<input type="number" min="0" max="100" id="te-w-${k}" value="${t.weights[k]??W0[k]}"></label>`).join('')}</div>
 <div class="row"><label class="f">ყვითელი ზღვარი<input id="te-ty" type="number" value="${t.threshold_yellow}"></label><label class="f">წითელი ზღვარი<input id="te-tr" type="number" value="${t.threshold_red}"></label></div>
 <p class="err" id="te-err"></p><div class="foot"><button class="btn" data-a="close">გაუქმება</button><button class="btn pri" data-a="tsave">შენახვა</button></div>`,true);
 $('#te-rules').dataset.tpl=ruleRow({folder:FD[0].id,count:5,diff:0,random:true});bpSum();const sm=()=>$('#te-rules').classList.toggle('secmode',$('#te-mode').value==='section');sm();$('#te-mode').addEventListener('change',sm);
}
async function tSave(){
 const id=$('#te-id').value,name=$('#te-name').value.trim();if(!name){$('#te-err').textContent='შეიყვანეთ სახელი';return}
 const rules=[...document.querySelectorAll('#te-rules [data-rule]')].map(r=>{const f=r.querySelector('.ru-f').value,c=Math.max(0,+r.querySelector('.ru-c').value||0),d=+r.querySelector('.ru-d').value||0;
  return f?{folder:f,count:c,diff:d,random:r.querySelector('.ru-r').checked,minutes:+r.querySelector('.ru-m')?.value||0,together:!!r.querySelector('.ru-t')?.checked}:{topic:r.dataset.topic,count:Math.max(1,c),hardPct:d===3?100:0}});
 if(!rules.length){$('#te-err').textContent='დაამატეთ მინიმუმ ერთი ფოლდერი';return}
 const t={name,mode:$('#te-mode').value,time_limit_min:+$('#te-time').value||0,section_min:+$('#te-sec').value||5,rules,instruction:rteVal('te-instr'),exit_code:$('#te-exit').value.trim()||null,shuffle_questions:$('#te-sq').checked,shuffle_options:$('#te-so').checked,negative_ratio:$('#te-neg').checked?0.25:0,pass_pct:+$('#te-pass').value||0,max_attempts:+$('#te-att').value||0,allow_review:$('#te-rv').checked,allow_appeal:$('#te-ap').checked,weights:Object.fromEntries(Object.keys(W0).map(k=>[k,+$('#te-w-'+k).value||0])),threshold_yellow:+$('#te-ty').value||30,threshold_red:+$('#te-tr').value||70,updated_at:new Date().toISOString()};
 try{if(id)await q(sb.from('tests').update(t).eq('id',id));else await q(sb.from('tests').insert({...t,created_by:ME.user.id}));await audit(`ტესტი „${name}“ ${id?'განახლდა':'შეიქმნა'}`);close();render()}catch(e){$('#te-err').textContent=errText(e)}
}

/* ================= STAFF: sessions ================= */
let SS=[];
function sessState(s){const a=Date.parse(s.starts_at),n=now(),strict=STRICT.has(s.tests?.mode),e=s.ends_at?Date.parse(s.ends_at):null;
 if(e&&n>e)return ['chip','დახურული'];if(n<a-6e5){const m=Math.round((a-n)/6e4);return ['chip warn',m<120?`იწყება ${m} წთ-ში`:'დაგეგმილი']}
 if(strict&&n>a+s.entry_window_min*6e4)return ['chip','შესვლა დახურულია'];return ['chip ok','ღია']}
async function vSessions(){
 const [ss,ts]=await Promise.all([q(sb.from('sessions').select('*,tests(name,mode,status),participants(id,full_name,email,code,extra_min,consent_at)').order('starts_at',{ascending:false})),q(sb.from('tests').select('id,name,mode,status'))]);
 SS=ss.filter(x=>!x.preview);TS=ts;
 const used=new Set((await qAll(()=>sb.from('attempts').select('participant_id,status').order('id'))).map(a=>a.participant_id+':'+a.status));
 const fin=pid=>used.has(pid+':done')||used.has(pid+':terminated');
 const st=pid=>used.has(pid+':run')||used.has(pid+':paused')?'<span class="chip warn">მიმდინარე</span>':used.has(pid+':done')?'<span class="chip ok">დასრულებული</span>':used.has(pid+':terminated')?'<span class="chip bad">შეწყვეტილი</span>':'<span class="chip">მოლოდინში</span>';
 const nOn=typeof Notification!=='undefined'&&Notification.permission==='granted';
 return `<div class="head"><div><h1>სესიები და მონაწილეები</h1><p class="sub">დაგეგმვა, ავტომატური გახსნა და დახურვა, მასობრივი რეგისტრაცია, ერთჯერადი კოდები</p></div><div class="acts">${typeof Notification!=='undefined'?`<button class="btn" data-a="notif" aria-pressed="${nOn}">${nOn?'🔔 შეხსენებები ჩართულია':'🔔 შეხსენებების ჩართვა'}</button>`:''}<button class="btn pri" data-a="snew"${TS.some(t=>t.status==='published')?'':' disabled title="ჯერ გამოაქვეყნეთ ტესტი"'}>ახალი სესია</button></div></div>
 ${SS.length?SS.map(s=>{const ss_=sessState(s);return `<section class="panel" style="margin-bottom:14px"><div class="head" style="margin-bottom:8px"><div><h2 style="margin:0" class="nc">${esc(s.name)} <span class="${ss_[0]}" style="font-size:13px;vertical-align:middle">${ss_[1]}</span></h2><p class="sub">${esc(s.tests?.name)} · ${MODES[s.tests?.mode]||''} · ${fmt(s.starts_at)}${s.ends_at?' → '+fmt(s.ends_at):''} · ${s.duration_min} წთ · შესვლის ფანჯარა ${s.entry_window_min} წთ${s.group_name?' · '+esc(s.group_name):''} · ${s.participants.length} მონაწილე</p></div>
 <div class="acts"><button class="btn sm" data-a="pimp" data-id="${s.id}">+ მონაწილეები</button><button class="btn sm" data-a="pprint" data-id="${s.id}">კოდების ბარათები</button><button class="btn sm" data-a="pcsv" data-id="${s.id}">CSV</button><button class="btn sm" data-a="sedit" data-id="${s.id}">დრო</button><button class="btn sm" data-a="sinc" data-id="${s.id}">ინციდენტები</button><button class="btn sm bad" data-a="sdel" data-id="${s.id}">წაშლა</button></div></div>
 ${s.participants.length?`<details${s.participants.length<=12?' open':''}><summary class="hint">მონაწილეების სია (${s.participants.length})</summary><div class="scroll"><table class="t stack"><thead><tr><th>მონაწილე</th><th>ელფოსტა</th><th>კოდი</th><th>დამატებითი დრო (წთ)</th><th>სტატუსი</th><th></th></tr></thead><tbody>${s.participants.sort((a,b)=>a.full_name.localeCompare(b.full_name,'ka')).map(p=>`<tr><td>${esc(p.full_name)}</td><td>${esc(p.email||'')}</td><td class="mono">${esc(p.code)}</td><td><input type="number" min="0" value="${p.extra_min}" data-c="extra" data-p="${p.id}" aria-label="დამატებითი დრო" style="max-width:6em"></td><td>${st(p.id)}</td><td>${fin(p.id)?`<button class="btn sm" data-a="pretake" data-id="${p.id}" data-n="${esc(p.full_name)}">ხელახალი ცდა</button>`:''}</td></tr>`).join('')}</tbody></table></div></details>`:'<p class="sub">მონაწილეები ჯერ არ არის.</p>'}</section>`}).join(''):'<div class="empty">სესია ჯერ არ არის.</div>'}`;
}
/* incident report: everything flagged in one session, per participant, with times and stored frames */
async function incident(sid){
 const s=SS.find(x=>x.id===sid)||{name:''};modal('<p class="sub"><span class="spin"></span> ანგარიში მზადდება…</p>',true);
 try{
  const atts=await q(sb.from('attempts').select('id,status,risk,started_at,submitted_at,participants(full_name)').eq('session_id',sid));
  if(!atts.length){modal(`<h2>ინციდენტების ანგარიში</h2><p class="sub">${esc(s.name)}: ამ სესიაზე ჯერ არავინ დაწყებულა.</p><div class="foot"><button class="btn" data-a="close">დახურვა</button></div>`);return}
  const ids=atts.map(a=>a.id);
  const [evs,snaps]=await Promise.all([q(sb.from('events').select('attempt_id,kind,detail,weight,at,false_alarm').in('attempt_id',ids).gt('weight',0).order('at')),q(sb.from('snapshots').select('attempt_id,img,at').in('attempt_id',ids).order('id',{ascending:false}).limit(400))]);
  const R=atts.map(a=>({a,name:a.participants?.full_name||'?',E:evs.filter(e=>e.attempt_id===a.id&&!e.false_alarm),S:snaps.filter(x=>x.attempt_id===a.id).slice(0,6)})).sort((x,y)=>y.a.risk-x.a.risk);
  const bad=R.filter(r=>r.E.length),clean=R.filter(r=>!r.E.length);INC={s,R};
  const by=E=>{const m={};E.forEach(e=>m[e.kind]=(m[e.kind]||0)+1);return Object.entries(m).map(([k,n])=>`<span class="chip">${SIG[k]||k} ×${n}</span>`).join(' ')};
  modal(`<div class="inc"><div class="card-h" style="margin:-4px 0 12px;padding:0 0 10px"><div><h2 style="margin:0">ინციდენტების ანგარიში</h2><p class="sub">${esc(s.name)} · ${fmt(s.starts_at)} · შედგენილია ${fmt(new Date())}</p></div><div class="acts no-print"><button class="btn sm" data-a="inccsv">CSV</button><button class="btn sm pri" data-a="mprint">ბეჭდვა / PDF</button></div></div>
  <div class="kpis"><div class="kpi"><b>${R.length}</b><span>მონაწილე</span></div><div class="kpi"><b>${bad.length}</b><span>დარღვევით</span></div><div class="kpi"><b>${evs.filter(e=>!e.false_alarm).length}</b><span>მოვლენა სულ</span></div><div class="kpi"><b>${R.filter(r=>r.a.status==='terminated').length}</b><span>შეწყვეტილი</span></div></div>
  ${bad.map(r=>`<section class="inc-p"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">${esc(r.name)}</h3><span><span class="chip ${riskCls(+r.a.risk)}">რისკი ${Math.round(r.a.risk)}</span> <span class="chip">${r.a.status==='terminated'?'შეწყვეტილი':r.a.status==='done'?'დასრულებული':'მიმდინარე'}</span></span></div>
   <p style="margin:6px 0">${by(r.E)}</p><table class="t"><tbody>${r.E.map(e=>`<tr><td class="n" style="width:6em">${fmtS(e.at)}</td><td>${esc(e.detail||SIG[e.kind]||e.kind)}</td><td class="n">+${+e.weight}</td></tr>`).join('')}</tbody></table>
   ${r.S.length?`<div class="thumbs" style="margin-top:8px">${r.S.map(x=>`<figure><img src="${esc(x.img)}" alt=""><figcaption>${fmtS(x.at)}</figcaption></figure>`).join('')}</div>`:''}</section>`).join('')||'<p class="sub" style="margin:14px 0">დარღვევა არ დაფიქსირებულა.</p>'}
  ${clean.length?`<p class="hint" style="margin-top:14px">დარღვევის გარეშე (${clean.length}): ${clean.map(r=>esc(r.name)).join(', ')}</p>`:''}</div>
  <div class="foot no-print"><button class="btn" data-a="close">დახურვა</button></div>`,true);
 }catch(e){modal(`<p class="err">${esc(errText(e))}</p><div class="foot"><button class="btn" data-a="close">დახურვა</button></div>`)}
}
let INC=null;
/* reminders: a session that starts within 15 minutes */
const REM=new Set((()=>{try{return JSON.parse(sessionStorage.getItem('tp-rem')||'[]')}catch(_){return []}})());
async function remindTick(){if(!ME?.role||VIEW==='exam'||!(canSee('monitor',ME.role)||canSee('sessions',ME.role)))return;
 try{const L=await q(sb.from('sessions').select('*').gte('starts_at',new Date().toISOString()).lte('starts_at',new Date(now()+15*6e4).toISOString()));
  for(const x of L){if(x.preview||REM.has(x.id)||Date.parse(x.starts_at)<now()||Date.parse(x.starts_at)>now()+15*6e4)continue;REM.add(x.id);sessionStorage.setItem('tp-rem',JSON.stringify([...REM]));
   const m=Math.max(1,Math.round((Date.parse(x.starts_at)-now())/6e4)),txt=`სესია „${x.name}“ იწყება ${m} წუთში`;toast('🔔 '+txt);beep(true);
   try{if(typeof Notification!=='undefined'&&Notification.permission==='granted')new Notification('ონლაინ ტესტირება',{body:txt,icon:'img/favicon.png'})}catch(_){}}}catch(_){}}
setInterval(remindTick,60000);setTimeout(remindTick,6000);

/* ================= STAFF: monitor ================= */
const MON={sid:null,sel:null,atts:[],alerted:new Set(),alerts:[],lastEv:0,q:'',filter:'all',sound:store.get('tp-sound',false),test:null,wall:store.get('tp-wall',true),ch:{},thumbs:{},live:null,fs:{},net:{},floats:{},fsAlerts:[],size:store.get('tp-tile',150)};
/* traffic meter: every response this page reads (REST and realtime) is counted */
const NET={inB:0,outB:0,hist:[],lat:[],srv:null,srvHist:[],t0:Date.now()};
if(!window.__netPatched){window.__netPatched=true;const of=window.fetch.bind(window);window.fetch=async(u,o)=>{try{if(o&&typeof o.body==='string')NET.outB+=o.body.length}catch(_){}const r=await of(u,o);try{const n=+r.headers.get('content-length');if(n)NET.inB+=n;else r.clone().blob().then(b=>NET.inB+=b.size).catch(()=>{})}catch(_){}return r}}
setInterval(()=>{NET.hist.push({t:Date.now(),i:NET.inB,o:NET.outB});NET.inB=0;NET.outB=0;if(NET.hist.length>60)NET.hist.shift();if(VIEW==='monitor')healthDraw()},2000);
async function srvPoll(){if(VIEW!=='monitor')return;const t0=performance.now();try{const r=await rpc('staff_server_stats');NET.lat.push(Math.round(performance.now()-t0));if(NET.lat.length>30)NET.lat.shift();NET.srv=r;NET.srvHist.push(r);if(NET.srvHist.length>30)NET.srvHist.shift();healthDraw()}catch(e){NET.srvErr=true}}
const kb=b=>b>=1048576?(b/1048576).toFixed(1)+' მბ':b>=1024?Math.round(b/1024)+' კბ':b+' ბ';
function spark(vals,color){if(vals.length<2)return '<svg class="spark" viewBox="0 0 100 28"></svg>';const mx=Math.max(1,...vals),pts=vals.map((v,i)=>`${(i/(vals.length-1)*100).toFixed(1)},${(26-v/mx*24).toFixed(1)}`).join(' ');return `<svg class="spark" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true"><polyline points="0,28 ${pts} 100,28" fill="${color}22" stroke="none"/><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>`}
function healthDraw(){
 const el=$('#mhealth');if(!el)return;const H=NET.hist.slice(-30),rate=x=>x/2,last=H[H.length-1]||{i:0,o:0},S=NET.srv,lat=NET.lat[NET.lat.length-1];
 const reqs=S?S.answers_1m+S.events_1m+S.snaps_1m:0,load=S?Math.min(100,Math.round(S.db_active/Math.max(1,S.db_conn)*100)):0;
 const live=MON.atts.filter(a=>['run','paused'].includes(a.status)),netQ=live.map(a=>MON.net[a.id]).filter(Boolean),slow=netQ.filter(n=>n.rtt>=600||n.d&&n.d<1).length;
 const card=(ic,title,val,sub,sp,cls='')=>`<div class="hcard ${cls}"><div class="hc-t">${ic}<span>${title}</span></div><div class="hc-v">${val}</div><div class="hc-s">${sub}</div>${sp||''}</div>`;
 el.innerHTML=
  card('⇅','ინტერნეტ ტრაფიკი',`${kb(rate(last.i))}/წმ`,`შემომავალი · გამავალი ${kb(rate(last.o))}/წმ`,spark(H.map(h=>h.i),'#2f80ed'))+
  card('⏱','სერვერის პასუხი',lat!=null?lat+' მწ':'—',lat==null?'იზომება…':lat<300?'სწრაფი':lat<900?'ნორმალური':'ნელი',spark(NET.lat,'#27ae60'),lat>=900?'warn':'')+
  card('▤','სერვერის დატვირთვა',S?load+'%':'—',S?`${S.db_active} აქტიური / ${S.db_conn} კავშირი ბაზასთან`:'იზომება…',`<div class="meter"><i style="width:${load}%"></i></div>`,load>=70?'bad':load>=40?'warn':'')+
  card('↻','მოთხოვნები / წთ',S?reqs:'—',S?`პასუხი ${S.answers_1m} · მოვლენა ${S.events_1m} · კადრი ${S.snaps_1m}`:'',spark(NET.srvHist.map(x=>x.answers_1m+x.events_1m+x.snaps_1m),'#f2994a'))+
  card('◉','კამერები',S?`${S.cam_live}/${S.att_live}`:'—','აქტიური კამერა / მიმდინარე ტესტი (ყველა სესია)','')+
  card('📶','მონაწილეების ქსელი',netQ.length?`${netQ.length-slow}/${netQ.length}`:'—',netQ.length?(slow?`${slow} მონაწილეს სუსტი კავშირი აქვს`:'ყველას კარგი კავშირი აქვს'):'მონაცემი მოვა კამერის ჩართვისას','',slow?'warn':'');
}
async function vMonitor(){
 SS=await q(sb.from('sessions').select('id,name,starts_at,test_id,tests(name,mode,threshold_yellow,threshold_red)').eq('preview',false).order('starts_at',{ascending:false}));
 if(!SS.length)return '<div class="empty">სესია ჯერ არ არის.</div>';
 if(!MON.sid||!SS.find(s=>s.id===MON.sid)){const today=SS.find(s=>new Date(s.starts_at).toDateString()===new Date().toDateString());MON.sid=(today||SS[0]).id}
 const s=SS.find(x=>x.id===MON.sid);MON.test=s.tests;
 setTimeout(()=>{monPoll();srvPoll();polls.push(setInterval(monPoll,4000),setInterval(srvPoll,10000));healthDraw();floatsRestore()});
 return `<div class="head"><div><h1>ცოცხალი მონიტორინგი</h1><p class="sub">${esc(s.tests?.name||'')} · ${MODES[s.tests?.mode]||''} · AI მხოლოდ ნიშნავს საეჭვო მომენტებს, გადაწყვეტილებას იღებს ზედამხედველი</p></div>
 <div class="acts"><button class="btn" data-a="sinc" data-id="${s.id}">ინციდენტების ანგარიში</button><select id="msid" data-c="msid" aria-label="სესია">${SS.map(x=>`<option value="${x.id}"${x.id===MON.sid?' selected':''}>${esc(x.name)} · ${fmt(x.starts_at)}</option>`).join('')}</select></div></div>
 <div id="mfsalert"></div>
 <div class="kpis" id="mkpi"></div>
 <details class="health-wrap" ${store.get('tp-health',true)?'open':''} data-c="hopen"><summary>სისტემის მდგომარეობა: ტრაფიკი და სერვერის დატვირთვა</summary><div class="health" id="mhealth"></div></details>
 <div class="mtool panel">
  <div class="seg" role="group" aria-label="ხედი"><button class="${MON.wall?'on':''}" data-a="mview" data-v="wall">${icon('monitor',16)} კამერები</button><button class="${MON.wall?'':'on'}" data-a="mview" data-v="seats">▦ ადგილები</button></div>
  <div class="fchips" id="mchips"></div>
  <input type="search" data-c="mq" placeholder="მონაწილის ძებნა" value="${esc(MON.q)}" aria-label="ძებნა">
  ${MON.wall?`<label class="range" title="კამერების ზომა">ზომა <input type="range" min="110" max="320" step="10" value="${MON.size}" data-c="msize" aria-label="კამერების ზომა"></label>`:''}
  <button class="btn sm" data-a="msnd" aria-pressed="${MON.sound}">${MON.sound?'🔔 ხმა ჩართულია':'🔕 ხმა გამორთულია'}</button>
  <div class="menu"><button class="btn sm" data-a="mbulk">ყველასთვის ▾</button><div class="menu-l" id="mbulkl" hidden><button data-a="mall" data-k="fs_on">⛶ ყველა სრულ ეკრანზე</button><button data-a="mall" data-k="fs_off">⤓ ყველა სრული ეკრანიდან გამოყვანა</button><button data-a="mall" data-k="announce">📢 განცხადება ყველას</button><button data-a="mall" data-k="warn">⚠ ყველას გაფრთხილება</button><button data-a="mall" data-k="add_time">+5 წთ ყველას</button></div></div>
 </div>
 <div class="grid2"><section class="panel"><p class="hint" style="margin:0 0 10px">დააჭირეთ კამერას: გაიხსნება ცალკე ფანჯარა, რომელსაც მაუსით გადაიტანთ და კუთხიდან გაადიდებთ. ორჯერ დაჭერა ფანჯარას სრულ ზომაზე ხსნის.</p>
 <div class="seats${MON.wall?' wall':''}" id="seats" style="--tile:${MON.size}px"></div>
 <div class="legend"><span><i style="background:var(--ok)"></i>ნორმა</span><span><i style="background:var(--warn)"></i>ყურადღება</span><span><i style="background:var(--bad)"></i>მაღალი რისკი</span><span><i style="box-shadow:inset 0 0 0 2px var(--warn)"></i>პაუზა</span><span><i class="cell off" style="display:inline-block"></i>კადრი არ მოდის 60+ წმ</span><span><b class="fsb">⛶</b> სრული ეკრანის გარეთ</span></div></section>
 <div class="steps"><section class="panel" id="mdet"><h2>მონაწილე</h2><p class="sub">აირჩიეთ მონაწილე კამერების ბადეზე.</p></section><section class="panel"><div class="card-h"><h2>შეტყობინებები</h2><button class="btn sm ghost" data-a="mclr">გასუფთავება</button></div><div class="feed" id="mfeed"><p class="sub">შეტყობინებები ჯერ არ არის.</p></div></section></div></div>
 <div id="floats"></div>`;
}
const monTh=()=>({y:MON.test?.threshold_yellow??30,r:MON.test?.threshold_red??70});
const stale=a=>STRICT.has(MON.test?.mode)&&a.status==='run'&&(!a.last_frame_at||now()-Date.parse(a.last_frame_at)>60000)&&now()-Date.parse(a.started_at)>60000;
const outFs=a=>STRICT.has(MON.test?.mode)&&a.status==='run'&&MON.fs[a.id]===false&&!a.unlocked;
const MF={all:['ყველა',()=>true],r:['წითელი',(a,th)=>a.risk>=th.r&&a.status==='run'],y:['ყვითელი',(a,th)=>a.risk>=th.y&&a.risk<th.r],fs:['სრული ეკრანის გარეთ',a=>outFs(a)],off:['კამერა არ მოდის',a=>stale(a)],pause:['პაუზაზე',a=>a.status==='paused'],done:['დასრულებული',a=>['done','terminated'].includes(a.status)]};
function cellCls(a){const th=monTh();let c='cell';if(a.status==='done')c+=' done';else if(a.status==='terminated')c+=' term';else if(a.status==='paused')c+=' pause';else if(stale(a))c+=' off';else c+=a.risk>=th.r?' r':a.risk>=th.y?' y':'';if(MON.sel===a.id)c+=' sel';if(outFs(a))c+=' nofs';
 const s=MON.q.toLowerCase(),hit=(MF[MON.filter]||MF.all)[1](a,th)&&(!s||a.name.toLowerCase().includes(s));return c+(hit?'':' dim')}
async function monPoll(){
 if(VIEW!=='monitor')return;
 try{
  const atts=await q(sb.from('attempts').select('id,token,status,risk,deadline,started_at,submitted_at,last_frame_at,warning,question_ids,unlocked,participants(full_name)').eq('session_id',MON.sid).order('started_at'));
  MON.atts=atts.map(a=>({...a,name:a.participants?.full_name||'?',risk:+a.risk}));
  monChannels();
  if(MON.wall&&(!MON.fbAt||now()-MON.fbAt>15000)){MON.fbAt=now();const need=MON.atts.filter(x=>['run','paused'].includes(x.status)&&!(MON.thumbAt?.[x.id]>now()-15000)).map(x=>x.id);
   if(need.length){const fr=await q(sb.from('attempts').select('id,last_frame').in('id',need.slice(0,60)));for(const r of fr)if(r.last_frame&&!(MON.thumbAt?.[r.id]>now()-15000))MON.thumbs[r.id]=r.last_frame}}
  const th=monTh();
  for(const a of MON.atts)if(a.risk>=th.r&&a.status==='run'&&!MON.alerted.has(a.id)){MON.alerted.add(a.id);MON.alerts.unshift({t:now(),id:a.id,name:a.name,txt:'რისკის ქულა '+Math.round(a.risk)});beep()}
  if(MON.atts.length){const ev=await q(sb.from('events').select('id,attempt_id,kind,detail,weight,at').in('attempt_id',MON.atts.map(a=>a.id)).gt('id',MON.lastEv).order('id').limit(200));
   const first=!MON.lastEv;
   for(const e of ev){MON.lastEv=Math.max(MON.lastEv,e.id);const a=MON.atts.find(x=>x.id===e.attempt_id);
    if(/სრული ეკრანიდან გასვლა$/.test(e.detail||'')&&!first&&Date.parse(e.at)>now()-120000)fsAlert(e.attempt_id);
    if(e.weight>=20)MON.alerts.unshift({t:Date.parse(e.at),id:e.attempt_id,name:a?.name||'?',txt:e.detail||SIG[e.kind],ev:e.id})}
   if(MON.alerts.length>60)MON.alerts.length=60}
  monDraw();
 }catch(e){console.warn(e)}
}
/* participant left fullscreen: banner with one-click answers, and a sound */
function fsAlert(id){const a=MON.atts.find(x=>x.id===id);if(!a||a.unlocked||MON.fsAlerts.some(x=>x.id===id))return;MON.fsAlerts.unshift({id,t:now()});beep(true);fsAlertDraw();toast(`⚠ ${a.name} გავიდა სრული ეკრანიდან`)}
function fsAlertDraw(){const el=$('#mfsalert');if(!el)return;MON.fsAlerts=MON.fsAlerts.filter(x=>{const a=MON.atts.find(y=>y.id===x.id);return a&&a.status==='run'&&!a.unlocked&&MON.fs[x.id]!==true});
 el.innerHTML=MON.fsAlerts.map(x=>{const a=MON.atts.find(y=>y.id===x.id);return `<div class="fs-alert" role="alert"><span>⚠ <b>${esc(a.name)}</b> გავიდა სრული ეკრანიდან · ${fmtS(x.t)}</span><span class="acts"><button class="btn sm" data-a="mfs" data-id="${a.id}" data-k="fs_on">სრულ ეკრანზე დაბრუნება</button><button class="btn sm" data-a="mfs" data-id="${a.id}" data-k="fs_off">გათავისუფლება</button><button class="btn sm ghost" data-a="msel" data-id="${a.id}">კამერის ნახვა</button><button class="btn sm ghost" data-a="mfsx" data-id="${a.id}" aria-label="დახურვა">✕</button></span></div>`}).join('')}
function monDraw(){
 const seats=$('#seats');if(!seats)return;const L=MON.atts,th=monTh();
 seats.classList.toggle('wall',!!MON.wall);
 const netIc=a=>{const n=MON.net[a.id];if(!n||!['run','paused'].includes(a.status))return '';const q=n.rtt>=600||n.d&&n.d<1?'weak':n.rtt>=250?'mid':'good';return `<i class="sig ${q}" title="ქსელი: ${n.t||''} ${n.d?n.d+' მბ/წმ':''} ${n.rtt?'· '+n.rtt+' მწ':''}"><b></b><b></b><b></b></i>`};
 if(seats.children.length!==L.length||seats.dataset.wall!==String(!!MON.wall)){seats.dataset.wall=String(!!MON.wall);seats.innerHTML=L.map(a=>`<button class="${cellCls(a)}" data-a="msel" data-id="${a.id}" title="${esc(a.name)} · რისკი ${Math.round(a.risk)}" aria-label="${esc(a.name)}">${MON.wall?`<b class="ini" aria-hidden="true">${esc(a.name.split(/\s+/).map(w=>[...w][0]||'').slice(0,2).join(''))}</b><img alt=""><span class="nm">${esc(a.name)}</span><em class="rk">${Math.round(a.risk)}</em><b class="fsb" aria-label="სრული ეკრანის გარეთ">⛶</b><span class="net">${netIc(a)}</span>`:''}</button>`).join('')||'<p class="sub" style="grid-column:1/-1">ამ სესიაზე ჯერ არავინ დაწყებულა.</p>'}
 else L.forEach((a,i)=>{const c=seats.children[i],k=cellCls(a);if(c.className!==k)c.className=k;c.title=a.name+' · რისკი '+Math.round(a.risk);const rk=c.querySelector('.rk');if(rk)rk.textContent=Math.round(a.risk);const nt=c.querySelector('.net');if(nt)nt.innerHTML=netIc(a)});
 if(MON.wall)L.forEach((a,i)=>{const im=seats.children[i]?.querySelector('img');if(im&&MON.thumbs[a.id]&&im.src!==MON.thumbs[a.id])im.src=MON.thumbs[a.id]});
 const run=L.filter(a=>a.status==='run');
 $('#mkpi').innerHTML=[[L.length,'დაიწყო'],[run.length,'მიმდინარე'],[L.filter(a=>a.status==='done').length,'დასრულებული'],[run.filter(a=>a.risk>=th.y&&a.risk<th.r).length,'ყვითელი'],[run.filter(a=>a.risk>=th.r).length,'წითელი'],[L.filter(outFs).length,'სრული ეკრანის გარეთ']].map(([n,l])=>`<div class="kpi"><b>${n}</b><span>${l}</span></div>`).join('');
 const ch=$('#mchips');if(ch)ch.innerHTML=Object.entries(MF).map(([k,[l,f]])=>{const n=L.filter(a=>f(a,th)).length;return k!=='all'&&!n&&MON.filter!==k?'':`<button class="fchip ${k}${MON.filter===k?' on':''}" data-a="mfilt" data-k="${k}">${l} <b>${n}</b></button>`}).join('');
 $('#mfeed').innerHTML=MON.alerts.length?MON.alerts.slice(0,30).map(al=>`<div class="alert"><div class="row" style="justify-content:space-between"><b>${esc(al.name)}</b><time class="sub">${fmtS(al.t)}</time></div><div>${esc(al.txt)}</div><div class="acts" style="margin-top:6px"><button class="btn sm" data-a="msel" data-id="${al.id}">გახსნა</button>${al.ev?`<button class="btn sm ghost" data-a="fa" data-ev="${al.ev}">ცრუ განგაში</button>`:''}</div></div>`).join(''):'<p class="sub">შეტყობინებები ჯერ არ არის.</p>';
 fsAlertDraw();floatsTick();
 if(MON.sel)monDet();
}
async function monDet(){
 const el=$('#mdet'),a=MON.atts.find(x=>x.id===MON.sel);if(!el||!a)return;
 const [fr,evs,snaps,idsn,chat]=await Promise.all([q(sb.from('attempts').select('last_frame,last_frame_at').eq('id',a.id).single()),q(sb.from('events').select('*').eq('attempt_id',a.id).order('id',{ascending:false}).limit(30)),q(sb.from('snapshots').select('id,img,at').eq('attempt_id',a.id).order('id',{ascending:false}).limit(8)),q(sb.from('snapshots').select('id,img,at').eq('attempt_id',a.id).order('id').limit(2)),q(sb.from('chat').select('*').eq('attempt_id',a.id).order('id'))]);
 if(MON.sel!==a.id||!$('#mdet'))return;
 const keep=el.querySelector('#mc-in')?.value||'',focus=document.activeElement?.id==='mc-in',th=monTh(),strict=STRICT.has(MON.test?.mode),act=['run','paused'].includes(a.status);
 const left=a.deadline?Math.max(0,Math.round((Date.parse(a.deadline)-now())/6e4)):null,n=MON.net[a.id];
 const idc=idsn,idv=evs.find(e=>e.kind==='id'&&/ზედამხედველ/.test(e.detail||''));
 const fsTxt=!strict?'':a.unlocked?'<span class="chip">სრული ეკრანიდან გათავისუფლებული</span>':MON.fs[a.id]===false?'<span class="chip bad">⛶ სრული ეკრანის გარეთ</span>':MON.fs[a.id]===true?'<span class="chip ok">⛶ სრულ ეკრანზე</span>':'';
 el.innerHTML=`<div class="card-h"><div><h2 style="margin:0">${esc(a.name)}</h2><p class="sub" style="font-size:13px">${a.status==='paused'?'პაუზაზე':a.status==='terminated'?'შეწყვეტილი':a.status==='done'?'დასრულებული':'მიმდინარე'}${left!=null&&a.status==='run'?` · დარჩა ${left} წთ`:''} · ბოლო კადრი ${fr.last_frame_at?fmtS(fr.last_frame_at):'—'}</p></div><span class="chip ${riskCls(a.risk,th.y,th.r)}">რისკი ${Math.round(a.risk)}</span></div>
 <div class="row" style="gap:6px;margin-bottom:10px">${fsTxt}${n?`<span class="chip">ქსელი: ${esc(n.t||'?')}${n.d?' · '+n.d+' მბ/წმ':''}${n.rtt?' · '+n.rtt+' მწ':''}</span>`:''}</div>
 ${MON.live&&MON.live.id===a.id?`<div class="livebox"><video id="mlive" class="video" autoplay playsinline controls></video><span class="livetag">${MON.live.state==='connected'?'● პირდაპირ':'დაკავშირება…'}</span></div>`:fr.last_frame||MON.thumbs[a.id]?`<img class="video" src="${esc(MON.thumbs[a.id]||fr.last_frame)}" alt="ბოლო კადრი" data-a="mfloat" data-id="${a.id}" style="cursor:zoom-in" title="ცალკე ფანჯარაში გახსნა">`:'<div class="video" style="display:grid;place-items:center;color:#9ab">კადრი არ არის</div>'}
 ${strict&&act?`<div class="acts" style="margin-top:8px">${MON.live&&MON.live.id===a.id?'<button class="btn sm" data-a="mlive">■ ვიდეოს გამორთვა</button>':'<button class="btn sm pri" data-a="mlive">▶ პირდაპირი ვიდეო და ხმა</button>'}<button class="btn sm" data-a="mfloat" data-id="${a.id}">⤢ ცალკე ფანჯარაში</button>${MON.live&&MON.live.id===a.id&&MON.live.err?`<span class="hint">${esc(MON.live.err)}</span>`:''}</div>`:''}
 ${act?`<div class="actgrid">
  ${strict?`<button class="btn sm" data-a="mfs" data-id="${a.id}" data-k="fs_on">⛶ სრულ ეკრანზე გადაყვანა</button><button class="btn sm" data-a="mfs" data-id="${a.id}" data-k="fs_off">⤓ სრული ეკრანიდან გამოყვანა</button>`:''}
  <button class="btn sm" data-a="mact" data-k="warn">⚠ გაფრთხილება</button><button class="btn sm" data-a="mact" data-k="${a.status==='paused'?'resume':'pause'}">${a.status==='paused'?'▶ გაგრძელება':'⏸ პაუზა'}</button><button class="btn sm" data-a="mact" data-k="add_time">+5 წთ</button><button class="btn sm" data-a="mtime" data-id="${a.id}">⏱ დრო…</button><button class="btn sm bad" data-a="mact" data-k="terminate">■ შეწყვეტა</button></div>`:''}
 ${idc.length?`<h3 style="margin-top:12px">პირადობის შემოწმება</h3><div class="idpair">${idc.map((s,i)=>`<figure><a href="#" data-a="snap" data-src="${esc(s.img)}"><img src="${esc(s.img)}" alt=""></a><figcaption>${i?'დოკუმენტი':'სელფი'}</figcaption></figure>`).join('')}</div>${idv?`<p class="hint" style="margin:6px 0 0">${esc(idv.detail)}</p>`:strict&&act?`<div class="acts" style="margin-top:6px"><button class="btn sm" data-a="mact" data-k="id_ok">✓ პირადობა დადასტურდა</button><button class="btn sm bad" data-a="mact" data-k="id_bad">✕ არ ემთხვევა</button></div>`:''}`:''}
 ${snaps.length?`<h3 style="margin-top:12px">შენახული კადრები</h3><div class="thumbs">${snaps.map(s=>`<a href="#" data-a="snap" data-src="${esc(s.img)}" title="${fmtS(s.at)}"><img src="${esc(s.img)}" alt="${fmtS(s.at)}"></a>`).join('')}</div>`:''}
 <h3 style="margin-top:12px">მოვლენები</h3><div style="max-height:160px;overflow:auto">${evs.length?evs.map(e=>`<div class="ev"><span>${esc(e.detail||SIG[e.kind])}${e.false_alarm?' <span class="chip">ცრუ განგაში</span>':''}</span><time>${fmtS(e.at)} · +${+e.weight}</time></div>`).join(''):'<p class="sub">მოვლენები არ არის</p>'}</div>
 <h3 style="margin-top:12px">ჩატი</h3><div class="chat">${chat.map(m=>`<div class="msg ${m.from_proctor?'me':''}">${esc(m.body)}</div>`).join('')||'<p class="sub" style="margin:0">შეტყობინებები არ არის</p>'}</div>
 <div class="row"><input id="mc-in" placeholder="შეტყობინება ან გაფრთხილების ტექსტი" value="${esc(keep)}" style="flex:1" aria-label="შეტყობინება"><button class="btn sm pri" data-a="msend">გაგზავნა</button></div>`;
 if(focus){const i=$('#mc-in');i.focus();i.setSelectionRange(i.value.length,i.value.length)}
 const lv=$('#mlive');if(lv&&MON.live?.stream&&lv.srcObject!==MON.live.stream){lv.srcObject=MON.live.stream;lv.play?.().catch(()=>{})}
}
/* floating camera windows: drag by the title bar, resize from the corner, several at once */
function floatOpen(id,big){
 const a=MON.atts.find(x=>x.id===id);if(!a)return;const box=$('#floats');if(!box)return;
 if(MON.floats[id]){const w=document.getElementById('fl-'+id);if(w){w.style.zIndex=++MON.fz;if(big)floatMax(w)}return}
 const n=Object.keys(MON.floats).length,st={x:Math.min(innerWidth-380,120+n*36),y:Math.min(innerHeight-300,120+n*36),w:360,h:300};
 MON.floats[id]=st;MON.fz=(MON.fz||60)+1;
 box.insertAdjacentHTML('beforeend',`<div class="float" id="fl-${id}" style="left:${st.x}px;top:${st.y}px;width:${st.w}px;height:${st.h}px;z-index:${MON.fz}" role="dialog" aria-label="${esc(a.name)}">
  <div class="fl-h"><b>${esc(a.name)}</b><span class="fl-r"></span><span class="fl-b"><button data-a="flive" data-id="${id}" title="პირდაპირი ვიდეო">▶</button><button data-a="fmax" data-id="${id}" title="გადიდება">⤢</button><button data-a="fclose" data-id="${id}" title="დახურვა">✕</button></span></div>
  <div class="fl-c"><img alt=""><video autoplay playsinline hidden></video></div>
  <div class="fl-f"><button class="btn sm" data-a="mfs" data-id="${id}" data-k="fs_on">⛶ სრულ ეკრანზე</button><button class="btn sm" data-a="mfs" data-id="${id}" data-k="fs_off">⤓ გამოყვანა</button><button class="btn sm" data-a="mquick" data-id="${id}" data-k="warn">⚠</button><button class="btn sm" data-a="mquick" data-id="${id}" data-k="pause">⏸</button></div></div>`);
 const w=document.getElementById('fl-'+id);if(big)floatMax(w);floatsTick();floatsSave();
}
function floatMax(w){const id=w.id.slice(3),st=MON.floats[id];if(w.classList.toggle('max')){st.prev={x:w.offsetLeft,y:w.offsetTop,w:w.offsetWidth,h:w.offsetHeight};Object.assign(w.style,{left:'4vw',top:'8vh',width:'92vw',height:'84vh'})}else if(st.prev){Object.assign(w.style,{left:st.prev.x+'px',top:st.prev.y+'px',width:st.prev.w+'px',height:st.prev.h+'px'})}}
function floatsTick(){for(const id of Object.keys(MON.floats)){const w=document.getElementById('fl-'+id);if(!w)continue;const a=MON.atts.find(x=>x.id===id);if(!a)continue;
 const im=w.querySelector('img'),v=w.querySelector('video'),liveOn=MON.live?.id===id&&MON.live.stream;
 if(liveOn){v.hidden=false;im.hidden=true;if(v.srcObject!==MON.live.stream){v.srcObject=MON.live.stream;v.play?.().catch(()=>{})}}else{v.hidden=true;im.hidden=false;if(MON.thumbs[id]&&im.src!==MON.thumbs[id])im.src=MON.thumbs[id]}
 const th=monTh();w.querySelector('.fl-r').innerHTML=`<span class="chip ${riskCls(a.risk,th.y,th.r)}">${Math.round(a.risk)}</span>${outFs(a)?'<span class="chip bad">⛶</span>':''}`;w.classList.toggle('alarm',a.risk>=th.r||outFs(a))}}
const floatsSave=()=>store.set('tp-floats',{sid:MON.sid,ids:Object.keys(MON.floats)});
function floatsRestore(){const f=store.get('tp-floats');if(f&&f.sid===MON.sid){MON.floats={};const go=()=>{if(!MON.atts.length)return setTimeout(go,800);for(const id of f.ids)floatOpen(id)};go()}else MON.floats={}}
let FDRAG=null;
document.addEventListener('pointerdown',e=>{const h=e.target.closest('.fl-h');if(!h||e.target.closest('button'))return;const w=h.parentElement;w.style.zIndex=++MON.fz;FDRAG={w,dx:e.clientX-w.offsetLeft,dy:e.clientY-w.offsetTop};h.setPointerCapture(e.pointerId);e.preventDefault()});
document.addEventListener('pointermove',e=>{if(!FDRAG)return;const {w,dx,dy}=FDRAG;w.style.left=Math.max(0,Math.min(innerWidth-80,e.clientX-dx))+'px';w.style.top=Math.max(50,Math.min(innerHeight-40,e.clientY-dy))+'px'});
document.addEventListener('pointerup',()=>{FDRAG=null});
document.addEventListener('dblclick',e=>{const h=e.target.closest('.fl-h');if(h)floatMax(h.parentElement);const c=e.target.closest('#seats .cell');if(c&&MON.wall)floatOpen(c.dataset.id,true)});
async function monFs(id,k){const a=MON.atts.find(x=>x.id===id);if(!a)return;try{await rpc('proctor_action',{p_attempt:id,p_action:k,p_text:null});MON.ch[id]?.send({type:'broadcast',event:'fs',payload:{cmd:k==='fs_on'?'on':'off'}});a.unlocked=k==='fs_off';MON.fsAlerts=MON.fsAlerts.filter(x=>x.id!==id);toast(k==='fs_on'?`${a.name}: მოთხოვნილია სრული ეკრანი`:`${a.name}: გათავისუფლდა სრული ეკრანიდან`);monDraw()}catch(e){fail(e)}}
/* ---------- live view (proctor side) ---------- */
const meId=crypto.randomUUID();
function monChannels(){
 const want=new Map(MON.atts.filter(a=>['run','paused'].includes(a.status)&&STRICT.has(MON.test?.mode)).map(a=>[a.id,a]));
 for(const id of Object.keys(MON.ch))if(!want.has(id)){sb.removeChannel(MON.ch[id]);delete MON.ch[id];if(MON.live?.id===id)liveStop()}
 for(const [id,a] of want)if(!MON.ch[id]){
  MON.ch[id]=sb.channel('live-'+a.token,{config:{broadcast:{self:false}}})
   .on('broadcast',{event:'thumb'},({payload})=>{if(typeof payload?.img==='string'&&payload.img.startsWith('data:image/jpeg')){NET.inB+=payload.img.length;MON.thumbs[id]=payload.img;(MON.thumbAt=MON.thumbAt||{})[id]=now();if(MON.wall){const i=MON.atts.findIndex(x=>x.id===id),im=$('#seats')?.children[i]?.querySelector('img');if(im)im.src=payload.img}fsState(id,payload);floatsTick()}})
   .on('broadcast',{event:'fsstate'},({payload})=>fsState(id,payload))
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
function fsState(id,p){if(!p)return;if(p.net)MON.net[id]={t:String(p.net.t||'').replace(/[^\w.-]/g,'').slice(0,8),d:+p.net.d||0,rtt:+p.net.rtt||0};const was=MON.fs[id];MON.fs[id]=!!p.fs;const a=MON.atts.find(x=>x.id===id);if(a&&typeof p.ul==='boolean')a.unlocked=p.ul;if(was===true&&p.fs===false&&a&&!a.unlocked)fsAlert(id);if(was!==MON.fs[id])monDraw()}
function liveStop(){const L=MON.live;if(!L)return;MON.live=null;clearTimeout(L.timer);try{MON.ch[L.id]?.send({type:'broadcast',event:'rtc',payload:{type:'stop',to:'p',from:meId}})}catch(_){}try{L.pc.close()}catch(_){}L.stream.getTracks().forEach(t=>t.stop())}
function monCleanup(){liveStop();$('#floats')&&($('#floats').innerHTML='');for(const ch of Object.values(MON.ch))sb.removeChannel(ch);MON.ch={};MON.hb=0}

function beep(force){if(!MON.sound&&!force)return;try{const c=MON.ac||(MON.ac=new (window.AudioContext||window.webkitAudioContext)()),o=c.createOscillator(),g=c.createGain();o.frequency.value=880;g.gain.value=0.08;o.connect(g).connect(c.destination);o.start();o.stop(c.currentTime+0.25)}catch(_){}}

/* ================= STAFF: grading ================= */
let GQ=[];
const G={mode:store.get('tp-gmode','queue'),i:0,t:'',tab:'todo'};let GD=[];
const blind=a=>'მონაწილე #'+String(hash(a)%9000+1000);
function gItem(r,i,done){const qq=r.questions,v=r.value,k=qq.answer_key||{};let hint='';
 if(qq.type==='short'||qq.type==='essay'){const txt=String(v||'').toLowerCase(),words=txt.split(/\s+/).filter(Boolean).length,kw=k.kw||[],hits=kw.filter(w=>txt.includes(w.toLowerCase())).length;hint=`<p class="hint" style="margin:8px 0">${words} სიტყვა · ${String(v||'').length} სიმბოლო${kw.length?` · საკვანძო სიტყვები ${hits}/${kw.length} (${esc(kw.join(', '))})`:''}</p>`}
 if(qq.type==='code')hint=`<p class="hint" style="margin:8px 0"><button class="btn sm" data-a="grun" data-i="${i}">ტესტების გაშვება (${(k.tests||[]).length})</button> <span id="grun-${i}"></span></p>`;
 const p=done?'gd':'g';
 return `<article class="panel gitem" style="margin-bottom:12px" data-t="${esc(r.attempts.tests?.name||'?')}"><div class="qmeta"><span class="chip pink">${TYPES[qq.type]}</span><span class="chip">${esc(r.attempts.tests?.name||'')}</span><span>${blind(r.attempt_id)}</span>${done?`<span class="chip ok">შეფასებულია: ${+r.score} / ${+qq.points}</span>`:''}</div>
 <p style="margin-top:8px"><b>${tex(qq.body)}</b></p>
 <div class="prev" style="white-space:pre-wrap${qq.type==='code'?';font-family:JetBrains Mono,monospace;font-size:14px':''}">${qq.type==='file'?(v&&v.data?`<a href="${esc(v.data)}" download="${esc(v.name)}">${esc(v.name)}</a> (${Math.round((v.size||0)/1024)} კბ)`:'ფაილი არ ატვირთულა'):esc(v??'— პასუხი არ არის —')}</div>${hint}
 <div class="row"><label class="f" style="max-width:10em">ქულა (0–${+qq.points})<input type="number" min="0" max="${+qq.points}" step="0.5" id="${p}-${i}" data-gi="${i}" value="${done?+r.score:''}"></label><label class="f">ტრენერის კომენტარი: რატომ ეს ქულა<textarea id="${p}c-${i}" rows="2" maxlength="2000" placeholder="მაგ. სწორად ახსნა მიზეზი, მაგრამ არ მოიყვანა მაგალითი (−2)">${esc(done?r.grader_comment||'':'')}</textarea></label>
 ${done?`<button class="btn pri" data-a="gresave" data-i="${i}">შეფასების შეცვლა</button>`:G.mode==='queue'?`<div class="acts" style="align-self:flex-end"><button class="btn" data-a="gnav" data-d="-1">← წინა</button><button class="btn" data-a="gnav" data-d="1">გამოტოვება →</button><button class="btn pri" data-a="gsave" data-i="${i}">შენახვა და შემდეგი</button></div>`:`<button class="btn pri" data-a="gsave" data-i="${i}">შენახვა</button>`}</div></article>`}
async function vGrading(){
 const sel='attempt_id,question_id,value,score,grader_comment,grader_id,saved_at,attempts!inner(status,test_id,submitted_at,tests(name)),questions!inner(type,body,points,answer_key,payload)';
 const rows=await q(sb.from('answers').select(sel).is('score',null).in('attempts.status',['done','terminated']).in('questions.type',['short','essay','file','code']).order('attempt_id').limit(300));
 GQ=rows;
 const byT={};rows.forEach(r=>{const n=r.attempts.tests?.name||'?';byT[n]=(byT[n]||0)+1});
 if(G.t&&!byT[G.t])G.t='';
 const list=G.t?rows.filter(r=>(r.attempts.tests?.name||'?')===G.t):rows;
 if(G.i>=list.length)G.i=Math.max(0,list.length-1);
 const head=`<div class="head"><div><h1>ხელით შეფასება</h1><p class="sub">ანონიმური შეფასება · ქულა და კომენტარი მაშინვე აისახება შედეგში, რეპორტში და მონაწილის შედეგის გვერდზე</p></div>
 <div class="acts"><div class="seg" role="tablist"><button class="btn sm${G.tab==='todo'?' on':''}" data-a="gtab" data-t="todo">შესაფასებელი (${rows.length}${rows.length===300?'+':''})</button><button class="btn sm${G.tab==='done'?' on':''}" data-a="gtab" data-t="done">შეფასებულები</button></div>${G.tab==='todo'?`<div class="seg"><button class="btn sm${G.mode==='queue'?' on':''}" data-a="gmode" data-m="queue">რიგით, სათითაოდ</button><button class="btn sm${G.mode==='list'?' on':''}" data-a="gmode" data-m="list">სია</button></div>`:''}</div></div>`;
 if(G.tab==='done'){
  GD=await q(sb.from('answers').select(sel).not('grader_id','is',null).in('questions.type',['short','essay','file','code']).order('saved_at',{ascending:false}).limit(50)).catch(()=>[]);
  return head+(GD.length?`<p class="hint">ბოლო 50 შეფასება. შეგიძლიათ შეცვალოთ ქულა ან კომენტარი.</p>`+GD.map((r,i)=>gItem(r,i,true)).join(''):'<div class="empty">ჯერ არაფერია შეფასებული.</div>');
 }
 const chips=Object.keys(byT).length>1?`<div class="fchips" style="margin-bottom:12px"><button class="fchip${!G.t?' on':''}" data-a="gfilt" data-t="">ყველა <b>${rows.length}</b></button>${Object.entries(byT).map(([n,c])=>`<button class="fchip${G.t===n?' on':''}" data-a="gfilt" data-t="${esc(n)}">${esc(n)} <b>${c}</b></button>`).join('')}</div>`:'';
 if(!list.length)return head+chips+'<div class="empty">რიგი ცარიელია. ყველა ღია პასუხი შეფასებულია.</div>';
 if(G.mode==='queue'){const r=list[G.i],i=GQ.indexOf(r);
  setTimeout(()=>$('#g-'+i)?.focus(),50);
  return head+chips+`<div class="gprog"><b>${G.i+1} / ${list.length}</b><div class="bar-p"><i style="width:${Math.round((G.i)/list.length*100)}%"></i></div><span class="hint">Enter ქულის ველში = შენახვა და შემდეგი</span></div>`+gItem(r,i);
 }
 return head+chips+list.map(r=>gItem(r,GQ.indexOf(r))).join('');
}

/* ================= STAFF: results ================= */
let RT=null,RS=null;
const mean=a=>a.reduce((s,x)=>s+x,0)/(a.length||1);
const fmtDur=s=>{s=Math.round(+s||0);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?`${h}:${p2(m)}:${p2(x)}`:`${m}:${p2(x)}`};
const corr=(x,y)=>{const mx=mean(x),my=mean(y);let n=0,dx=0,dy=0;for(let i=0;i<x.length;i++){n+=(x[i]-mx)*(y[i]-my);dx+=(x[i]-mx)**2;dy+=(y[i]-my)**2}return dx&&dy?n/Math.sqrt(dx*dy):0};
async function vResults(){
 TS=await q(sb.from('tests').select('*').order('updated_at',{ascending:false}));
 if(!TS.length)return '<div class="empty">ტესტი ჯერ არ არის.</div>';
 if(!RT||!TS.find(t=>t.id===RT))RT=TS[0].id;const t=TS.find(x=>x.id===RT);
 const atts=await qAll(()=>sb.from('attempts').select('id,status,score,max_score,risk,started_at,submitted_at,qtimes,participants(full_name,email),sessions(name),answers(question_id,score,value)').eq('test_id',RT).in('status',['done','terminated']).order('submitted_at',{ascending:false}).order('id'));
 const qids=[...new Set(atts.flatMap(a=>a.answers.map(x=>x.question_id)))];
 const qrows=await qIn(qids,ids=>sb.from('questions').select('id,body,type,points,difficulty,payload,answer_key').in('id',ids)),open_=new Set(qrows.filter(x=>MANUAL.has(x.type)).map(x=>x.id));
 const rows=atts.map(a=>{const pend=a.answers.filter(x=>x.score==null&&open_.has(x.question_id)).length;const pct=a.max_score?Math.max(0,a.score/a.max_score*100):0;return {a,pct,pend:t.mode==='survey'?0:pend}});
 const pcts=rows.map(r=>r.pct).sort((x,y)=>x-y),avg=mean(pcts),sd=Math.sqrt(mean(pcts.map(x=>(x-avg)**2))),pass=rows.filter(r=>r.pct>=t.pass_pct&&!r.pend&&r.a.status==='done').length;
 const items=qrows.filter(qq=>qq.type!=='info').map(qq=>{const rs=rows.filter(r=>r.a.answers.some(x=>x.question_id===qq.id&&x.score!=null));const A=rs.map(r=>r.a.answers.find(x=>x.question_id===qq.id)),xs=A.map(x=>Math.max(0,+x.score)/(+qq.points||1)),ys=rs.map(r=>r.pct);
  const full=A.filter(x=>+x.score>=+qq.points).length,wrongA=A.filter(x=>+x.score<+qq.points&&x.value!=null),cnt={},o=qq.payload?.options,ck=qq.answer_key?.correct;
  for(const x of wrongA){const v=x.value;if(Array.isArray(o)&&typeof v==='number')cnt[v]=(cnt[v]||0)+1;else if(Array.isArray(o)&&Array.isArray(v)){for(const k of v)if(!(Array.isArray(ck)&&ck.includes(k)))cnt[k]=(cnt[k]||0)+1}else if(typeof v==='boolean')cnt[v?'T':'F']=(cnt[v?'T':'F']||0)+1}
  const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0];const wtxt=top?(top[0]==='T'?'სწორია':top[0]==='F'?'მცდარია':plain(o?.[+top[0]]??'?')):'';
  return {qq,n:rs.length,p:mean(xs),pc:rs.length?full/rs.length:0,d:corr(xs,ys),wtxt,wn:top?top[1]:0,blank:rs.length-A.filter(x=>x.value!=null).length}}).filter(i=>i.n>0).sort((a,b)=>a.p-b.p);
 /* time per question: median per question; an answer is "very fast" below 30% of the median (4–15 s) */
 const med={};qids.forEach(id=>{const v=atts.map(a=>+(a.qtimes||{})[id]||0).filter(x=>x>0).sort((a,b)=>a-b);if(v.length)med[id]=v[Math.floor(v.length/2)]});
 const fastLim=id=>Math.max(4,Math.min(15,(med[id]||0)*0.3)),qp=Object.fromEntries(qrows.map(z=>[z.id,+z.points]));
 rows.forEach(r=>{const qt=r.a.qtimes||{};r.tt=Object.values(qt).reduce((s,x)=>s+(+x||0),0);const ans=r.a.answers.filter(x=>x.value!=null);r.nans=ans.length;r.fast=ans.filter(x=>qt[x.question_id]>0&&qt[x.question_id]<fastLim(x.question_id)).length;r.fastOk=ans.filter(x=>qt[x.question_id]>0&&qt[x.question_id]<fastLim(x.question_id)&&+x.score>=(qp[x.question_id]??1)).length;r.sus=r.fastOk>=3&&r.fastOk>=ans.length*0.2});
 items.forEach(i=>{i.med=med[i.qq.id]||0});const hasT=rows.some(r=>r.tt>0);
 RS={t,rows,items};
 const ov=await resOverview().catch(e=>{console.warn(e);return ''});
 const bins=Array(10).fill(0);pcts.forEach(p=>bins[Math.min(9,Math.floor(p/10))]++);const bm=Math.max(1,...bins);
 return `<div class="head"><div><h1>შედეგები და შეფასებები</h1><p class="sub">ყველა ტესტის მიმოხილვა · ქვემოთ არჩეული ტესტის დეტალები</p></div></div>
 ${ov}
 <div class="head sec" id="rdet"><div><h2 class="nc" style="margin:0">${esc(t.name)}</h2><p class="sub">${rows.length&&t.mode!=='survey'?`საშუალო ${Math.round(avg)}% · გავიდა ${pass} / ${rows.length} · `:''}ზღვარი ${t.pass_pct}%</p></div>
 <div class="acts"><select data-c="rt" aria-label="ტესტი">${TS.map(x=>`<option value="${x.id}"${x.id===RT?' selected':''}>${esc(x.name)}</option>`).join('')}</select><button class="btn" data-a="rcsv"${rows.length?'':' disabled'}>შედეგები (CSV)</button><button class="btn" data-a="icsv"${items.length?'':' disabled'}>კითხვების ანალიზი (CSV)</button></div></div>
 ${rows.length?`<div class="kpis"><div class="kpi"><b>${rows.length}</b><span>მცდელობა</span></div><div class="kpi"><b>${Math.round(avg)}%</b><span>საშუალო</span></div><div class="kpi"><b>${Math.round(pcts[Math.floor(pcts.length/2)])}%</b><span>მედიანა</span></div><div class="kpi"><b>${Math.round(sd)}</b><span>სტანდ. გადახრა</span></div><div class="kpi grn"><b>${Math.round(pass/rows.length*100)}%</b><span>გასვლის მაჩვენებელი</span></div><div class="kpi yel"><b>${rows.filter(r=>r.pend).length}</b><span>ელოდება შეფასებას</span></div></div>
 <div><section class="panel"><h2>ქულების განაწილება</h2><div class="hist">${bins.map((b,i)=>`<div class="hrow"><span>${i*10}–${i*10+10}%</span><div class="hbar"><i class="${i*10>=t.pass_pct?'p':''}" style="width:${b/bm*100}%"></i></div><span class="n">${b}</span></div>`).join('')}</div><p class="hint" style="margin:10px 0 0">ლურჯი: ზღვარს ზემოთ</p></section>
 </div>
 ${t.mode!=='survey'?`<section class="panel" style="margin-top:18px"><div class="card-h"><h2>დროის ანალიზი</h2><span class="hint">რამდენ ხანს ფიქრობდა მონაწილე</span></div>${hasT?`<p class="hint">„ძალიან სწრაფი“ = პასუხი, რომელსაც მონაწილემ კითხვის საშუალო (მედიანა) დროის 30%-ზე ნაკლები დაუთმო. ⚡ ჩნდება, თუ ასეთი სწორი პასუხი 3 ან მეტია და პასუხების 20%-ს აღემატება: შესაძლოა გადაწერა ან წინასწარ ცნობილი პასუხები. ეს მხოლოდ სიგნალია, გადაწყვეტილებას ადამიანი იღებს.</p><div class="scroll"><table class="t stack"><thead><tr><th>მონაწილე</th><th class="n">სულ დრო</th><th class="n">საშუალოდ კითხვაზე</th><th class="n">ძალიან სწრაფი პასუხები</th><th class="n">მათ შორის სწორი</th><th></th></tr></thead><tbody>${rows.filter(r=>r.tt>0).sort((a,b)=>b.fastOk-a.fastOk).map(r=>`<tr><td>${esc(r.a.participants?.full_name)}</td><td class="n">${fmtDur(r.tt)}</td><td class="n">${r.nans?fmtDur(Math.round(r.tt/Math.max(1,Object.keys(r.a.qtimes||{}).length))):'—'}</td><td class="n">${r.fast}</td><td class="n">${r.fastOk}</td><td>${r.sus?'<span class="chip bad">⚡ საეჭვოდ სწრაფი</span>':''}</td></tr>`).join('')}</tbody></table></div>`:'<p class="sub">დროის მონაცემები ჯერ არ არის. ისინი ჩაიწერება იმ ტესტებზე, რომლებიც ამ განახლების შემდეგ დაიწყება.</p>'}</section>`:''}
 <section class="panel" style="margin-top:18px"><div class="card-h"><h2>კითხვების ანალიტიკა</h2><span class="hint">ყველაზე რთული ზემოთ</span></div><p class="hint">% სწორი = სრული ქულა მიიღო. ფაქტობრივი სირთულე: 80%+ მარტივი, 40–80% საშუალო, 40%-ზე ნაკლები რთული. r = კავშირი საერთო ქულასთან; r &lt; 0.2 ნიშნავს, რომ კითხვა ცუდად არჩევს ძლიერს სუსტისგან (საჭიროა 3+ პასუხი).</p><div class="scroll"><table class="t stack ia"><thead><tr><th>კითხვა</th><th class="n">n</th><th>% სწორი</th><th>სირთულე: ფაქტობრივი / ბანკში</th><th>ყველაზე ხშირი არასწორი პასუხი</th><th class="n">დრო (მედიანა)</th><th class="n">r</th></tr></thead><tbody>${items.map(i=>{const fd=i.pc>=.8?1:i.pc>=.4?2:3;return `<tr><td>${tex(plain(i.qq.body).slice(0,300))}${i.n>2&&i.d<0.2?' <span class="chip bad">გადასახედი</span>':''}</td><td class="n">${i.n}</td><td><div class="pbar"><i class="${i.pc>=.4?'ok':'bad'}" style="width:${Math.round(i.pc*100)}%"></i></div><span class="sub" style="font-size:13px">${Math.round(i.pc*100)}%</span></td><td><span class="chip ${fd===1?'ok':fd===2?'warn':'bad'}">${DIFF[fd]}</span> <span class="sub">/ ${DIFF[i.qq.difficulty]||'—'}</span>${i.qq.difficulty&&fd!==i.qq.difficulty?' <span class="hint" title="ბანკში მითითებული სირთულე არ ემთხვევა შედეგს">≠</span>':''}</td><td>${i.wtxt?`${esc(i.wtxt).slice(0,120)} <span class="sub">(${i.wn})</span>`:'<span class="sub">—</span>'}${i.blank?` <span class="sub">· უპასუხო ${i.blank}</span>`:''}</td><td class="n">${i.med?fmtDur(i.med):'—'}</td><td class="n">${i.n>2?i.d.toFixed(2):'—'}</td></tr>`}).join('')||'<tr><td colspan="7" class="sub">მონაცემები ჯერ არ არის</td></tr>'}</tbody></table></div></section>
 <section class="panel" style="margin-top:18px"><h2>მონაწილეები</h2><div class="scroll"><table class="t stack"><thead><tr><th>მონაწილე</th><th>სესია</th><th>დასრულდა</th><th class="n">ქულა</th><th class="n">%</th><th>სტატუსი</th><th class="n">რისკი</th><th></th></tr></thead><tbody>${rows.sort((a,b)=>b.pct-a.pct).map((r,i)=>`<tr><td>${esc(t.mode==='survey'?'ანონიმური':r.a.participants?.full_name)}</td><td>${esc(r.a.sessions?.name||'')}</td><td>${fmt(r.a.submitted_at)}</td><td class="n">${r2(+r.a.score)} / ${+r.a.max_score}</td><td class="n">${pctTxt(r.pct,t.pass_pct)}</td><td>${r.a.status==='terminated'?'<span class="chip bad">შეწყვეტილი</span>':r.pend?'<span class="chip warn">შეფასების მოლოდინში</span>':r.pct>=t.pass_pct?'<span class="chip ok">ჩააბარა</span>':'<span class="chip bad">ვერ ჩააბარა</span>'}</td><td class="n"><span class="chip ${riskCls(+r.a.risk,t.threshold_yellow,t.threshold_red)}">${Math.round(r.a.risk)}</span>${r.sus?' <span class="chip bad" title="ბევრი სწორი პასუხი საეჭვოდ სწრაფად">⚡</span>':''}</td><td><div class="acts">${t.mode==='survey'?'':`<button class="btn sm" data-a="rep" data-id="${r.a.id}">ანგარიში</button>`}${!r.pend&&r.pct>=t.pass_pct&&r.a.status==='done'&&t.mode!=='survey'?`<button class="btn sm" data-a="cert" data-id="${r.a.id}">სერტიფიკატი</button>`:''}</div></td></tr>`).join('')}</tbody></table></div></section>`:'<div class="empty">ამ ტესტზე დასრულებული მცდელობა ჯერ არ არის.</div>'}`;
}
async function resOverview(){
 const [all,pend]=await Promise.all([qAll(()=>sb.from('attempts').select('id,test_id,status,score,max_score,submitted_at').in('status',['done','terminated']).order('submitted_at',{ascending:false}).order('id')),
  qAll(()=>sb.from('answers').select('attempt_id,question_id,attempts!inner(status),questions!inner(type)').is('score',null).in('attempts.status',['done','terminated']).in('questions.type',['short','essay','file','code']).order('attempt_id').order('question_id')).catch(()=>[])]),wait_=new Set(pend.map(x=>x.attempt_id));
 if(!all.length)return '';
 const pc=a=>a.max_score?Math.max(0,a.score/a.max_score*100):0,tm=Object.fromEntries(TS.map(t=>[t.id,t]));
 const passed=a=>{const t=tm[a.test_id];return a.status==='done'&&t&&t.mode!=='survey'&&!wait_.has(a.id)&&pc(a)>=t.pass_pct};
 const sc=all.filter(a=>tm[a.test_id]?.mode!=='survey'),ps=sc.map(pc).sort((x,y)=>x-y),avg=mean(ps),med=ps[Math.floor(ps.length/2)]||0,np=sc.filter(passed).length;
 const wk=all.filter(a=>Date.parse(a.submitted_at)>now()-7*864e5).length;
 const by={};for(const a of all)(by[a.test_id]=by[a.test_id]||[]).push(a);
 const trows=Object.entries(by).map(([id,L])=>{const t=tm[id],xs=L.map(pc);return {t,id,n:L.length,avg:mean(xs),pass:L.filter(passed).length,last:L[0].submitted_at}}).filter(r=>r.t).sort((a,b)=>Date.parse(b.last)-Date.parse(a.last));
 const days=[...Array(14)].map((_,i)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-13+i);return d});
 const dc=days.map(d=>{const L=all.filter(a=>{const x=Date.parse(a.submitted_at);return x>=+d&&x<+d+864e5});return {d,n:L.length,avg:L.length?mean(L.map(pc)):null}}),dm=Math.max(1,...dc.map(x=>x.n));
 return `<div class="tiles">
  ${tileH('t-blue','results',all.length,'დასრულებული ტესტი',`ბოლო 7 დღეში ${wk}`,'results')}
  ${tileH('t-green','tests',Math.round(avg)+'%','საშუალო შედეგი',`მედიანა ${Math.round(med)}%`,'results')}
  ${tileH('t-orange','users',(sc.length?Math.round(np/sc.length*100):0)+'%','გასვლის მაჩვენებელი',`${np} გავიდა ${sc.length}-დან`,'results')}
  ${tileH('t-red','grading',pend.length,'ელოდება შეფასებას','ხელით შესაფასებელი პასუხი','grading')}
 </div>
 <div class="grid2" style="margin-bottom:22px"><section class="panel card"><div class="card-h"><h2>ტესტების მიხედვით</h2><span class="hint">დააჭირეთ დეტალებისთვის</span></div><div class="scroll"><table class="t stack tsum"><thead><tr><th>ტესტი</th><th class="n">მცდელობა</th><th>საშუალო</th><th class="n">გავიდა</th><th>ბოლო</th></tr></thead><tbody>
  ${trows.map(r=>`<tr class="click${r.id===RT?' on':''}" data-a="rsel" data-id="${r.id}"><td><b>${esc(r.t.name)}</b><br><span class="sub" style="font-size:13px">${MODES[r.t.mode]||''}</span></td><td class="n">${r.n}</td><td><div class="pbar" title="${Math.round(r.avg)}%"><i class="${r.avg>=r.t.pass_pct?'ok':'bad'}" style="width:${r.avg}%"></i><em style="left:${r.t.pass_pct}%"></em></div><span class="sub" style="font-size:13px">${Math.round(r.avg)}%</span></td><td class="n">${r.t.mode==='survey'?'—':`${r.pass} / ${r.n}`}</td><td>${fmt(r.last)}</td></tr>`).join('')}
 </tbody></table></div></section>
 <section class="panel card"><div class="card-h"><h2>აქტივობა · 14 დღე</h2></div><div class="cols" role="img" aria-label="დასრულებული ტესტები დღეების მიხედვით">${dc.map(x=>`<div class="col" title="${x.d.getDate()} ${MON_KA[x.d.getMonth()]}: ${x.n} ტესტი${x.avg!=null?', საშუალო '+Math.round(x.avg)+'%':''}"><span class="cv">${x.n||''}</span><i style="height:${x.n/dm*100}%"></i><span class="cl">${x.d.getDate()}</span></div>`).join('')}</div><p class="hint" style="margin:10px 0 0">სვეტი = იმ დღეს დასრულებული ტესტების რაოდენობა</p></section></div>`;
}
async function vAppeals(){
 const L=await q(sb.from('appeals').select('*,attempts(id,score,max_score,participants(full_name),tests(name)),questions(body,type,points,payload,answer_key)').order('id',{ascending:false}).limit(300)).catch(e=>{if(/appeals/.test(e.message||''))return [];throw e});
 const ans=L.length?await q(sb.from('answers').select('attempt_id,question_id,value,score').in('attempt_id',[...new Set(L.map(a=>a.attempt_id))])):[];
 const op=L.filter(a=>a.status==='open'),dn=L.filter(a=>a.status!=='open');
 const card=a=>{const qq=a.questions||{},x=ans.find(y=>y.attempt_id===a.attempt_id&&y.question_id===a.question_id)||{},it={payload:qq.payload};
  return `<article class="panel" style="margin-bottom:12px"><div class="qmeta"><b>${esc(a.attempts?.participants?.full_name||'?')}</b><span class="chip">${esc(a.attempts?.tests?.name||'')}</span><span class="sub">${fmt(a.created_at)}</span>${a.status!=='open'?`<span class="chip ${a.status==='accepted'?'ok':''}">${a.status==='accepted'?'დაკმაყოფილდა':'არ დაკმაყოფილდა'}</span>`:''}</div>
  <div style="margin:8px 0">${bodyTxt(qq.body)}</div><p class="rv-a"><span class="sub">მონაწილის პასუხი:</span> ${ansTxt(it,x.value)}</p>${keyVal(qq.answer_key)!=null?`<p class="rv-a"><span class="sub">სწორი პასუხი:</span> ${ansTxt(it,keyVal(qq.answer_key))}</p>`:''}
  <p class="rv-a"><span class="sub">ქულა:</span> <b>${x.score!=null?r2(+x.score):'—'} / ${+qq.points||0}</b>${a.new_score!=null?` <span class="sub">(იყო ${a.old_score!=null?r2(+a.old_score):'—'})</span>`:''}</p>
  <blockquote class="apq">${esc(a.body)}</blockquote>
  ${a.status==='open'?`<form data-f="apres" data-id="${a.id}" class="row" style="align-items:flex-end"><label class="f" style="max-width:9em">ახალი ქულა<input id="as-${a.id}" type="number" min="0" max="${+qq.points||0}" step="0.5" value="${x.score!=null?+x.score:''}"></label><label class="f" style="flex:1 1 16em">პასუხი მონაწილეს<input id="ar-${a.id}" maxlength="1000" placeholder="მაგ. შეფასება გადაიხედა"></label><button class="btn pri" type="submit" value="1">დაკმაყოფილება</button><button class="btn" type="submit" value="0">უარყოფა</button></form>`:a.response?`<p class="hint">პასუხი: ${esc(a.response)}</p>`:''}</article>`};
 return `<div class="head"><div><h1>აპელაციები</h1><p class="sub">მონაწილის საჩივარი კონკრეტულ კითხვაზე. დაკმაყოფილებისას ახალი ქულა მაშინვე აისახება შედეგში.</p></div></div>
 <div class="kpis"><div class="kpi"><b>${op.length}</b><span>ელოდება განხილვას</span></div><div class="kpi"><b>${dn.filter(a=>a.status==='accepted').length}</b><span>დაკმაყოფილდა</span></div><div class="kpi"><b>${dn.filter(a=>a.status==='rejected').length}</b><span>არ დაკმაყოფილდა</span></div></div>
 ${op.length?op.map(card).join(''):'<div class="empty">ახალი აპელაცია არ არის. აპელაცია ჩაირთვება ტესტის პარამეტრებში: „მონაწილეს შეუძლია შეფასების გასაჩივრება“.</div>'}
 ${dn.length?`<details style="margin-top:16px"><summary class="hint">განხილული (${dn.length})</summary><div style="margin-top:10px">${dn.map(card).join('')}</div></details>`:''}`;
}
async function report(id){
 const r=RS.rows.find(x=>x.a.id===id),t=RS.t;
 modal('<p class="sub"><span class="spin"></span> იტვირთება…</p>',true);
 try{
  const [evs,snaps,ans]=await Promise.all([q(sb.from('events').select('*').eq('attempt_id',id).order('id')),q(sb.from('snapshots').select('img,at').eq('attempt_id',id).order('id')),q(sb.from('answers').select('question_id,value,score,grader_comment,questions(type,body,points,answer_key,payload)').eq('attempt_id',id))]);
  await audit(`ნახა ანგარიში და კადრები: ${r.a.participants?.full_name}`);
  modal(`<h2>${esc(r.a.participants?.full_name)}: ქრონოლოგიური ანგარიში</h2><p class="sub">${esc(t.name)} · დაწყება ${fmt(r.a.started_at)} · დასრულება ${fmt(r.a.submitted_at)} · რისკი ${Math.round(r.a.risk)}</p>
  <h3>მოვლენები</h3>${evs.map(e=>`<div class="ev"><span>${esc(e.detail||SIG[e.kind])}${e.false_alarm?' <span class="chip">ცრუ განგაში</span>':''}</span><time>${fmtS(e.at)} · +${+e.weight}</time></div>`).join('')||'<p class="sub">მოვლენები არ დაფიქსირებულა</p>'}
  ${snaps.length?`<h3 style="margin-top:14px">კადრები</h3><div class="thumbs">${snaps.map(s=>`<a href="#" data-a="snap" data-src="${esc(s.img)}"><img src="${esc(s.img)}" alt="${fmtS(s.at)}" title="${fmtS(s.at)}"></a>`).join('')}</div>`:''}
  <h3 style="margin-top:14px">პასუხები</h3><div class="scroll"><table class="t stack"><thead><tr><th>კითხვა</th><th>პასუხი</th><th>სწორი</th><th class="n">ქულა</th><th class="n">დრო</th></tr></thead><tbody>${ans.map(x=>`<tr><td>${tex(plain(x.questions.body))}</td><td>${x.value==null?'—':ansTxt(x.questions,typeof x.value==='string'?x.value.slice(0,300):x.value)}</td><td>${tex(correctText(x.questions))}</td><td class="n">${x.score==null?'—':+x.score} / ${+x.questions.points}${x.grader_comment?`<br><span class="sub">${esc(x.grader_comment)}</span>`:''}</td><td class="n">${(r.a.qtimes||{})[x.question_id]?fmtDur(r.a.qtimes[x.question_id]):'—'}</td></tr>`).join('')}</tbody></table></div>
  <div class="foot"><button class="btn" data-a="close">დახურვა</button></div>`,true);
 }catch(e){close();fail(e)}
}
function cert(id){
 const r=RS.rows.find(x=>x.a.id===id),t=RS.t,code='CRT-'+id.replace(/-/g,'').slice(0,10).toUpperCase();
 audit(`გაიცა სერტიფიკატი ${code}: ${r.a.participants?.full_name}`);
 modal(`<div class="cert"><img src="img/logo.png" alt="" width="96" height="96" style="display:block;margin:0 auto 6px"><p class="sub">${esc($('#orgname').textContent)}</p><h2>სერტიფიკატი</h2><p>ადასტურებს, რომ</p><p style="font-size:24px;font-weight:700;margin:6px 0">${esc(r.a.participants?.full_name)}</p><p>წარმატებით ჩააბარა ტესტი „${esc(t.name)}“<br>შედეგი: <b>${Math.round(r.pct)}%</b> · ${new Date(r.a.submitted_at).toLocaleDateString('ru-RU')}</p><p class="mono" style="margin-top:18px">შემოწმების კოდი: ${code}<br><span style="font-size:12px">${esc(location.origin+location.pathname)}#verify</span></p></div>
 <div class="foot no-print"><button class="btn" data-a="close">დახურვა</button><button class="btn pri" data-a="print">ბეჭდვა / PDF</button></div>`);
}

/* ================= STAFF: admin ================= */
let ADM={log:[],q:'',who:''};
async function vAdmin(){
 const [log,staff,set,bk]=await Promise.all([q(sb.from('audit_log').select('*').order('id',{ascending:false}).limit(1000)),rpc('admin_list_staff').catch(()=>q(sb.from('staff').select('*').order('created_at'))),q(sb.from('settings').select('*').single()),q(sb.from('backups').select('id,at,kind,size_kb').order('id',{ascending:false})).catch(()=>null)]);
 ADM.log=log;const actors=[...new Set(log.map(e=>e.actor_label).filter(Boolean))].sort();
 const cnt=r=>staff.filter(s=>s.role===r).length,today=log.filter(e=>new Date(e.at).toDateString()===new Date().toDateString()).length;
 setTimeout(auditDraw);
 return `<div class="head"><div><h1>მომხმარებლები და აუდიტი</h1><p class="sub">ვინ შედის სისტემაში, რა როლით, და ვინ რა შეცვალა</p></div><div class="acts"><a class="btn pri" href="#" data-a="unew">+ როლის მინიჭება</a></div></div>
 <div class="kpis"><div class="kpi"><b>${staff.length}</b><span>მომხმარებელი</span></div>${Object.keys(ROLES).map(r=>`<div class="kpi"><b>${cnt(r)}</b><span>${ROLES[r]}</span></div>`).join('')}<div class="kpi"><b>${today}</b><span>ქმედება დღეს</span></div></div>
 <details class="panel" style="margin-bottom:18px"><summary><b>როლები: ვინ რას ხედავს</b></summary><div class="scroll" style="margin-top:10px"><table class="t rmx"><thead><tr><th>გვერდი</th>${Object.keys(ROLES).map(r=>`<th class="n">${ROLES[r]}</th>`).join('')}</tr></thead><tbody>${Object.keys(VIEWS).filter(v=>v!=='profile').map(v=>`<tr><td>${icon(v,16)} ${VIEWS[v][0]}</td>${Object.keys(ROLES).map(r=>`<td class="n">${canSee(v,r)?'<b style="color:var(--ok)">✓</b>':'<span class="sub">—</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>
 <section class="panel" style="margin-bottom:18px"><div class="card-h"><h2>მომხმარებლები</h2><span class="hint">ახალი თანამშრომელი ჯერ თავად რეგისტრირდება „ადმინისტრატორი - შესვლა“ გვერდზე, შემდეგ აქ ანიჭებთ როლს</span></div>
 <div class="ucards">${staff.map(u=>`<article class="ucard"><span class="avatar lg r-${u.role}" aria-hidden="true">${esc(ini(u.full_name||u.email))}</span><div class="uc-b"><b>${esc(u.full_name)}${u.user_id===ME.user.id?' <span class="chip">თქვენ</span>':''}</b>${u.email?`<span class="sub">${esc(u.email)}</span>`:''}<span><span class="chip role-${u.role}">${ROLES[u.role]}</span></span>${'last_sign_in_at' in u?`<span class="hint" style="margin:0">ბოლო შესვლა: ${u.last_sign_in_at?fmt(u.last_sign_in_at):'არასდროს'}</span>`:''}</div>${u.email&&u.user_id!==ME.user.id?`<button class="btn sm ghost" data-a="urole" data-e="${esc(u.email)}" data-n="${esc(u.full_name)}" data-r="${u.role}">შეცვლა</button>`:''}</article>`).join('')}</div></section>
 <div class="grid2"><section class="panel"><div class="card-h"><h2>აუდიტის ჟურნალი</h2><button class="btn sm" data-a="acsv">${icon('download',16)} CSV</button></div>
  <div class="bar"><input type="search" data-c="aq" placeholder="ძებნა ქმედებაში" value="${esc(ADM.q)}" aria-label="ძებნა"><select data-c="aw" aria-label="ვინ"><option value="">ყველა მომხმარებელი</option>${actors.map(a=>`<option${a===ADM.who?' selected':''}>${esc(a)}</option>`).join('')}</select></div>
  <div id="alog" class="alog"></div></section>
 <div class="steps"><section class="panel" id="uform"><h2>როლის მინიჭება</h2><form data-f="role"><label class="f">ელფოსტა<input id="re" type="email" required></label><label class="f">სახელი და გვარი<input id="rn" required></label><label class="f">როლი<select id="rr" data-c="rr">${Object.entries(ROLES).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}<option value="none">როლის მოხსნა</option></select></label><p class="hint" id="rrd">${esc(ROLE_CAN.admin)}</p><button class="btn pri" type="submit">შენახვა</button></form></section>
 <section class="panel"><h2>მონაცემები და სარეზერვო ასლები</h2><p class="hint">ექსპორტი: შედეგები, კითხვები და აუდიტი ერთ Excel ფაილში. სარეზერვო ასლი ავტომატურად იქმნება ყოველ ღამე 05:00-ზე, ინახება ბოლო 7.</p><div class="acts" style="margin-bottom:10px"><button class="btn pri" data-a="xexport">${icon('download',16)} ექსპორტი Excel-ში</button><button class="btn" data-a="bknow">ასლის შექმნა ახლა</button></div>${bk===null?'<p class="hint">ავტომატური ასლები ჩაირთვება ბაზის განახლების (008) შემდეგ.</p>':bk.length?bk.map(b=>`<div class="ev"><span>${fmt(b.at)} <span class="sub">· ${b.kind==='auto'?'ავტომატური':'ხელით'} · ${b.size_kb} კბ</span></span><button class="btn sm" data-a="bkget" data-id="${b.id}">JSON</button></div>`).join(''):'<p class="sub">ასლი ჯერ არ არის.</p>'}</section>
 <section class="panel"><h2>ორგანიზაცია</h2><form data-f="org"><label class="f">სახელი<input id="on" value="${esc(set.org_name)}"></label><label class="f">ჩანაწერების შენახვის ვადა (დღე)<input id="or" type="number" min="7" value="${set.retention_days}"></label><button class="btn pri" type="submit">შენახვა</button></form></section></div></div>`;
}
const aKind=t=>/როლ|ადმინ|პროფილ|პაროლ/.test(t)?'k-role':/შეწყვ|გაფრთხ|ცრუ/.test(t)?'k-bad':/სესი|კოდ/.test(t)?'k-ses':/კითხვ|ფოლდერ|იმპორტ/.test(t)?'k-q':/ტესტ|შეფას|ქულ/.test(t)?'k-test':'';
/* the journal keeps a proctor's action by its short name; people read it in words */
const AUD={warn:'გაფრთხილება',pause:'პაუზა',resume:'გაგრძელება',add_time:'დრო დაემატა',terminate:'ტესტი შეწყდა',fs_on:'სრულ ეკრანზე გადაყვანა',fs_off:'სრული ეკრანიდან გამოყვანა',id_ok:'პირადობა დადასტურდა',id_bad:'პირადობა არ ემთხვევა',message:'შეტყობინება'};
const actTxt=t=>String(t??'').replace(/^([a-z_]+)(?=:)/,m=>AUD[m]||m);
const aFilt=()=>{const s=ADM.q.toLowerCase();return ADM.log.filter(e=>(!ADM.who||e.actor_label===ADM.who)&&(!s||actTxt(e.action).toLowerCase().includes(s)))};
function auditDraw(){const el=$('#alog');if(!el)return;const L=aFilt().slice(0,300);let day='',h='';
 const td=new Date().toDateString(),yd=new Date(now()-864e5).toDateString();
 for(const e of L){const d=new Date(e.at),ds=d.toDateString();if(ds!==day){day=ds;h+=`<h4 class="aday">${ds===td?'დღეს':ds===yd?'გუშინ':d.getDate()+' '+MON_KA[d.getMonth()]+' '+d.getFullYear()}</h4>`}
  h+=`<div class="aev ${aKind(actTxt(e.action))}"><time>${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}</time><i class="dot"></i><span><b>${esc(e.actor_label||'სისტემა')}</b> ${esc(actTxt(e.action))}</span></div>`}
 el.innerHTML=h||'<p class="sub">ჩანაწერი ვერ მოიძებნა</p>'}

function pimpCount(){const c=$('#pi-cnt');if(c){const n=parsePeople($('#pi-t').value).length;c.textContent=n?`დაემატება ${n} მონაწილე`:''}}
async function pimpFile(file){try{let rows;if(/\.(csv|txt)$/i.test(file.name)){rows=lines(await file.text()).map(l=>l.split(/[;\t,]/))}else{await loadJS(LIBS.xlsx);const wb=XLSX.read(await file.arrayBuffer());rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:''})}
 rows=rows.map(r=>r.map(x=>String(x??'').trim())).filter(r=>r[0]);if(rows.length&&/სახელ|name|გვარ/i.test(rows[0][0]))rows.shift();
 const t=$('#pi-t');t.value=(t.value.trim()?t.value.trim()+'\n':'')+rows.map(r=>{const em=r.slice(1).find(x=>x.includes('@'));const nm=r[1]&&!r[1].includes('@')&&!em?r[0]+' '+r[1]:r[0];return nm+(em?'; '+em:'')}).join('\n');pimpCount();toast(rows.length+' ხაზი ჩაიტვირთა ფაილიდან')}catch(e){fail(e)}}
/* blueprint: folders x difficulty matrix -> rules; every participant gets the same mix */
function bpDraw(){const w=$('#te-bp');const cur={};document.querySelectorAll('#te-rules [data-rule]').forEach(r=>{const f=r.querySelector('.ru-f').value,d=+r.querySelector('.ru-d').value||0,c=+r.querySelector('.ru-c').value||0;if(f&&d)cur[f+':'+d]=(cur[f+':'+d]||0)+c});
 const fds=FD.filter(f=>QS.some(x=>x.folder===f.id));
 w.innerHTML=`<div class="bp"><p class="hint" style="margin:0 0 8px">მიუთითეთ, რამდენი კითხვა აიღოს თითოეული ფოლდერიდან და სირთულიდან. ყველა მონაწილე მიიღებს იმავე რაოდენობას, ამიტომ ვარიანტები თანაბრად რთული იქნება. ფრჩხილებში: ბანკში არსებული.</p><div class="scroll"><table class="t"><thead><tr><th>ფოლდერი</th>${[1,2,3].map(d=>`<th class="n">${DIFF[d]}</th>`).join('')}<th class="n">სულ</th></tr></thead><tbody>${fds.map(f=>`<tr><td>${esc(f.name)}</td>${[1,2,3].map(d=>{const av=ruleUnits({folder:f.id,diff:d}).length;return `<td class="n"><input class="bp-c" type="number" min="0" max="${av}" data-f="${f.id}" data-d="${d}" value="${cur[f.id+':'+d]||0}" aria-label="${esc(f.name)}: ${DIFF[d]}"${av?'':' disabled'}> <span class="sub">(${av})</span></td>`}).join('')}<td class="n bp-row"></td></tr>`).join('')}</tbody><tfoot><tr><th>სულ</th>${[1,2,3].map(d=>`<th class="n bp-col" data-d="${d}"></th>`).join('')}<th class="n bp-all"></th></tr></tfoot></table></div><div class="acts" style="margin-top:8px"><button class="btn sm pri" type="button" data-a="bpapply">წესებში გადატანა</button><button class="btn sm" type="button" data-a="bpopen">დახურვა</button></div></div>`;bpTot()}
function bpTot(){const w=$('#te-bp');if(!w||w.hidden)return;const col={1:0,2:0,3:0};let all=0;w.querySelectorAll('tbody tr').forEach(tr=>{let r=0;tr.querySelectorAll('.bp-c').forEach(i=>{const v=Math.max(0,+i.value||0),mx=+i.max;i.classList.toggle('over',v>mx);r+=v;col[i.dataset.d]+=v});tr.querySelector('.bp-row').textContent=r||'';all+=r});w.querySelectorAll('.bp-col').forEach(c=>c.textContent=col[c.dataset.d]);w.querySelector('.bp-all').textContent=all}
function bpSum(){const el=$('#te-sum');if(!el)return;const R=[...document.querySelectorAll('#te-rules [data-rule]')].map(r=>({f:r.querySelector('.ru-f').value,d:+r.querySelector('.ru-d').value||0,c:+r.querySelector('.ru-c').value||0}));
 const by={1:0,2:0,3:0};let mixed=false,all=false;R.forEach(r=>{if(!r.d)mixed=true;else by[r.d]+=r.c;if(!r.c)all=true});
 el.innerHTML=mixed?`<span class="chip warn">!</span> ზოგ წესში სირთულე „ყველაა“: მონაწილეებს შეიძლება სხვადასხვა სირთულის ვარიანტი შეხვდეთ. თანაბარი ვარიანტებისთვის გამოიყენეთ ბლუპრინტი.`:`<span class="chip ok">✓</span> ყველა მონაწილე მიიღებს: ${[1,2,3].filter(d=>by[d]).map(d=>`${by[d]} ${DIFF[d].toLowerCase()}`).join(', ')||'—'}${all?' (+ „ყველა“ რაოდენობით)':''}`}
document.addEventListener('input',e=>{if(e.target.closest('#te-bp'))bpTot();if(e.target.closest('#te-rules'))bpSum()});
document.addEventListener('change',e=>{if(e.target.closest('#te-rules'))bpSum();if(e.target.matches?.('#imp-res .imp-skip,#imp-res .imp-type,#imp-res .imp-ok,#imp-res .imp-pts,#imp-res .imp-diff')){impSync();impDraw()}});
/* data export: results, questions, audit in one Excel workbook */
async function xExport(){toast('ექსპორტი მზადდება…');try{await loadJS(LIBS.xlsx);
 const [at,qs,fd,lg]=await Promise.all([qAll(()=>sb.from('attempts').select('status,score,max_score,risk,started_at,submitted_at,participants(full_name,email,code),tests(name,pass_pct,mode),sessions(name)').in('status',['done','terminated']).order('submitted_at',{ascending:false}).order('id')),qAll(()=>sb.from('questions').select('type,topic,difficulty,points,body,payload,answer_key,folder_id,archived,updated_at').order('id')),q(sb.from('folders').select('id,name')),canSee('admin',ME.role)?qAll(()=>sb.from('audit_log').select('*').order('id',{ascending:false}),10000):Promise.resolve([])]);
 const fn=Object.fromEntries(fd.map(f=>[f.id,f.name])),d=t=>t?new Date(t).toLocaleString('sv-SE'):'';
 const wb=XLSX.utils.book_new(),add=(rows,name)=>{const ws=XLSX.utils.json_to_sheet(rows.length?rows:[{'':'მონაცემი არ არის'}]);XLSX.utils.book_append_sheet(wb,ws,name)};
 const anon=x=>x.tests?.mode==='survey';add(at.map(a=>({'მონაწილე':anon(a)?'ანონიმური':a.participants?.full_name,'ელფოსტა':anon(a)?'':a.participants?.email||'','კოდი':anon(a)?'':a.participants?.code,'ტესტი':a.tests?.name,'სესია':a.sessions?.name,'დაიწყო':d(a.started_at),'დასრულდა':d(a.submitted_at),'ქულა':+a.score,'მაქსიმუმი':+a.max_score,'%':a.max_score?pctTxt(Math.max(0,a.score)/a.max_score*100,a.tests?.pass_pct):0,'გავიდა':a.status==='done'&&a.max_score&&a.score/a.max_score*100>=a.tests?.pass_pct?'კი':'არა','სტატუსი':a.status==='terminated'?'შეწყვეტილი':'დასრულებული','რისკი':Math.round(a.risk)})),'შედეგები');
 add(qs.map(x=>({'ფოლდერი':fn[x.folder_id]||'','ტიპი':TYPES[x.type]||x.type,'სირთულე':DIFF[x.difficulty]||'','ქულა':+x.points,'კითხვა':plain(x.body),'ვარიანტები':(x.payload?.options||[]).map(o=>plain(o)).join(' | '),'სწორი':JSON.stringify(x.answer_key?.correct??''),'არქივში':x.archived?'კი':'','განახლდა':d(x.updated_at)})),'კითხვები');
 try{const N=await staffNames(),ga=await qAll(()=>sb.from('answers').select('value,score,grader_comment,grader_id,attempts!inner(status,submitted_at,participants(full_name,code),tests(name,mode)),questions!inner(type,body,points)').in('questions.type',['short','essay','file','code']).in('attempts.status',['done','terminated']).order('attempt_id').order('question_id'));
  add(ga.map(x=>({'მონაწილე':anon(x.attempts||{})?'ანონიმური':x.attempts?.participants?.full_name,'კოდი':anon(x.attempts||{})?'':x.attempts?.participants?.code,'ტესტი':x.attempts?.tests?.name,'დასრულდა':d(x.attempts?.submitted_at),'კითხვა':plain(x.questions.body).slice(0,500),'პასუხი':typeof x.value==='object'&&x.value?(x.value.name||''):String(x.value??'').slice(0,32000),'ქულა':x.score==null?'შესაფასებელი':+x.score,'მაქსიმუმი':+x.questions.points,'ტრენერის კომენტარი':x.grader_comment||'','შემფასებელი':x.grader_id?(N[x.grader_id]||''):''})),'ღია პასუხები')}catch(_){}
 if(lg.length)add(lg.map(e=>({'დრო':d(e.at),'ვინ':e.actor_label,'ქმედება':actTxt(e.action)})),'აუდიტი');
 XLSX.writeFile(wb,`export-${localISO(new Date()).slice(0,10)}.xlsx`);await audit('მონაცემები ექსპორტირდა Excel-ში')}catch(e){fail(e)}}

/* ================= events ================= */
const ACT={
 mbg:(d,b,e)=>{if(e.target!==b)return;if(MSNAP!=null){const x=$('#modal .box');x?.classList.remove('nudge');void x?.offsetWidth;x?.classList.add('nudge');return}close()},side:()=>document.body.classList.toggle('side-open'),close:()=>tryClose(),reload:()=>location.reload(),print:()=>ACT.mprint(),
 askyes:()=>{const cb=askCb;close();cb&&cb()},
 logout:async()=>{await sb.auth.signOut();ME=null;location.hash='staff';route()},
 authmode:d=>{AUTHMODE=d.m||(AUTHMODE==='in'?'up':'in');PWSHOW=false;render()},
 erpin:()=>{const s=[...crypto.getRandomValues(new Uint8Array(18))].map(b=>b.toString(16).padStart(2,'0')).join('');try{sessionStorage.setItem('erp-state',s)}catch(_){}location.href=`${CFG.lmsUrl}/auth/erp/start?site=testing&state=${s}`},
 peye:()=>{PWSHOW=!PWSHOW;document.querySelectorAll('.pw input').forEach(i=>i.type=PWSHOW?'text':'password');document.querySelectorAll('.pw-eye').forEach(b=>b.setAttribute('aria-pressed',PWSHOW))},
 rsel:d=>{RT=d.id;render().then(()=>$('#rdet')?.scrollIntoView({behavior:'smooth',block:'start'}))},
 gfilt:d=>{G.t=d.t||'';G.i=0;render()},
 unew:()=>{$('#uform')?.scrollIntoView({behavior:'smooth',block:'center'});$('#re')?.focus()},
 urole:d=>{$('#re').value=d.e;$('#rn').value=d.n;$('#rr').value=d.r;$('#rrd').textContent=ROLE_CAN[d.r]||'';$('#uform').scrollIntoView({behavior:'smooth',block:'center'});$('#rr').focus()},
 acsv:()=>{const L=aFilt(),c=v=>'"'+String(v??'').replace(/"/g,'""')+'"';const csv='﻿'+['დრო,ვინ,ქმედება',...L.map(e=>[new Date(e.at).toISOString(),e.actor_label,actTxt(e.action)].map(c).join(','))].join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='audit-'+localISO(new Date()).slice(0,10)+'.csv';a.click()},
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
 xflag:()=>{const id=P.qc[P.cur].id;P.flags=(P.flags||[]).includes(id)?P.flags.filter(x=>x!==id):[...(P.flags||[]),id];store.set('tp-flags',{t:P.token,f:P.flags});render()},
 xcheck:async()=>{const qq=P.qc[P.cur];try{await flush();P.fb[qq.id]=await rpc('participant_check',{p_token:P.token,p_question:qq.id});render()}catch(e){fail(e)}},
 xadnext:async()=>{try{await flush();await rpc('participant_adaptive_next',{p_token:P.token});await loadState();await loadQ(P.cur);render()}catch(e){fail(e)}},
 xsecnext:()=>ask('შემდეგ სექციაზე გადასვლა','ამ სექციაში დაბრუნება ვეღარ მოხერხდება.','გადასვლა',async()=>{try{await flush();await rpc('participant_next_section',{p_token:P.token});P.qc={};P.pref=false;await loadState();await loadQ(P.cur);render()}catch(e){fail(e)}}),
 xsubmit:()=>{const st=P.st,inf=new Set(st.info_ids||[]),idx=visibleIdx();let nn=0;const num={};for(const i of visibleIdx())if(!inf.has(st.question_ids[i]))num[i]=++nn;
  const un=st.mode==='adaptive'?[]:idx.filter(i=>!inf.has(st.question_ids[i])&&!P.answered.has(st.question_ids[i])),fl=idx.filter(i=>(P.flags||[]).includes(st.question_ids[i]));
  const btns=L=>L.map(i=>`<button class="btn sm" data-a="xgoc" data-i="${i}">${num[i]||'ℹ'}</button>`).join('');
  modal(`<h2>ტესტის დასრულება</h2>${un.length?`<p><b>პასუხგაუცემელია ${un.length} კითხვა:</b></p><div class="acts" style="flex-wrap:wrap">${btns(un)}</div>`:'<p>ყველა კითხვას გაეცა პასუხი.</p>'}${fl.length?`<p style="margin-top:12px"><b>★ მოგვიანებით გადასახედად მონიშნული (${fl.length}):</b></p><div class="acts" style="flex-wrap:wrap">${btns(fl)}</div>`:''}<p class="hint" style="margin-top:12px">${un.length||fl.length?'ნომერზე დაჭერით გადახვალთ კითხვაზე. ':''}დასრულების შემდეგ პასუხებს ვეღარ შეცვლით.</p><div class="foot"><button class="btn" data-a="close">დაბრუნება</button><button class="btn dark" data-a="askyes">დასრულება</button></div>`);askCb=()=>finish()},
 xgoc:d=>{close();goTo(+d.i)},
 xchat:chatModal,
 xcsend:async()=>{const v=$('#xc-in').value.trim();if(!v)return;try{await rpc('participant_chat',{p_token:P.token,p_body:v});await loadState();chatModal()}catch(e){fail(e)}},
 wok:async()=>{try{await rpc('participant_ack_warning',{p_token:P.token});P.st.warning=null;render()}catch(e){fail(e)}},
 hcert:d=>{VR={code:d.c};location.hash='verify';setTimeout(()=>{const f=document.querySelector('form[data-f=verify]');f&&f.requestSubmit()},200)},
 /* a fresh page: nothing of this person (answers, photos, consent) is left for the next one */
 xout:()=>location.replace(location.pathname),
 xmine:()=>{P.resumed=false;render()},
 xother:()=>{store.del('tp-token');location.replace(location.pathname)},
 xappeal:d=>modal(`<h2>აპელაცია: კითხვა ${esc(d.n)}</h2><p class="sub">აღწერეთ, რატომ არ ეთანხმებით შეფასებას. პასუხს ნახავთ ამავე გვერდზე, როცა კოდით ხელახლა შეხვალთ.</p><form data-f="appeal" data-q="${esc(d.q)}"><label class="f">მიზეზი<textarea id="ap-t" required minlength="5" maxlength="2000"></textarea></label><div class="foot"><button class="btn" type="button" data-a="close">გაუქმება</button><button class="btn pri" type="submit">გაგზავნა</button></div></form>`),
 ord:d=>{const qq=P.qc[P.cur];if(!qq||qq.id!==d.q)return;const items=qq.payload.items;let cur=Array.isArray(P.ans[qq.id])&&P.ans[qq.id].length===items.length?P.ans[qq.id].slice():items.slice();const i=+d.i,j=i+(+d.d);[cur[i],cur[j]]=[cur[j],cur[i]];setAns(qq.id,cur);render()},
 hot:(d,b,e)=>{if(VIEW!=='exam')return;const svg=b.closest('svg'),r=svg.getBoundingClientRect(),x=Math.round(((e.clientX-r.left)/r.width*12-6)*10)/10,y=-Math.round(((e.clientY-r.top)/r.height*12-6)*10)/10;setAns(d.q,{x,y});render()},
 /* bank */
 qedit:d=>qEdit(d.id),qsave:()=>qSave(false),qsavenew:()=>qSave(true),fmtclr:()=>{document.querySelectorAll('#modal .rte-ed').forEach(ed=>{ed.innerHTML=stripFmt(ed.innerHTML)});toast('ფორმატირება მოიხსნა (სურათები დარჩა)')},
 dstay:()=>$('#mdisc')?.remove(),dgo:()=>close(),
 qhist:d=>qHist(d.id),fhist:d=>fHist(d.id),
 qdel:async d=>{try{await qArch(d.id,true);render();toast('კითხვა არქივშია',async()=>{try{await qArch(d.id,false);render()}catch(e){fail(e)}})}catch(e){fail(e)}},
 qunarch:async d=>{try{await qArch(d.id,false);render();toast('კითხვა აღდგა')}catch(e){fail(e)}},
 farch:d=>{const f=FD.find(x=>x.id===d.id);if(!f)return;const ts=testsOf(f.id);ask('ფოლდერის დაარქივება',`ფოლდერი „${f.name}“ და მისი კითხვები დაიმალება ბანკიდან. აღდგენა შეიძლება „არქივიდან“.${ts.length?` ყურადღება: ფოლდერს იყენებს ${ts.length} ტესტი.`:''}`,'არქივში',async()=>{try{await fArch(f.id,true);F.folder='';store.set('tp-folder','');close();render();toast('ფოლდერი არქივშია',async()=>{try{await fArch(f.id,false);render()}catch(e){fail(e)}})}catch(e){fail(e)}})},
 funarch:async d=>{try{await fArch(d.id,false);render();toast('ფოლდერი აღდგა')}catch(e){fail(e)}},
 tpl:xlsTemplate,wexp:()=>wordExport(),import:impOpen,impgo:impGo,
 impdel:d=>{impSync();IMP.splice(+d.i,1);impDraw()},
 impodel:d=>{impSync();const x=IMP[+d.i],j=+d.j;if(!x?.opts)return;x.opts.splice(j,1);const a=[].concat(x.ans??[]).filter(k=>k!==j).map(k=>k>j?k-1:k);x.ans=x.type==='multi'?a:a.length?a[0]:null;impDraw()},
 impoadd:d=>{impSync();const x=IMP[+d.i];if(x?.opts){x.opts.push('');impDraw()}},
 qchild:d=>qEdit(null,d.id),qprev:()=>qePrev(true),
 qoadd:()=>{qeSync();QE.opts.push('');qeBody()},
 qodel:d=>{qeSync();const i=+d.i;if(QE.opts.length<=2){toast('მინიმუმ 2 ვარიანტი');return}QE.opts.splice(i,1);QE.ans=QE.ans.filter(j=>j!==i).map(j=>j>i?j-1:j);qeBody()},
 bulk:d=>bulkDo(d.k),bclr:()=>{BSEL.clear();document.querySelectorAll('#qlist .qsel').forEach(x=>x.checked=false);$('#bulk').innerHTML=bulkBar()},
 tagf:d=>{F.tag=F.tag===d.t?'':d.t;render()},
 fsel:d=>{F.folder=d.id||'';F.q='';F.type='';F.diff='';F.tag='';BSEL.clear();store.set('tp-folder',F.folder);render();scrollTo(0,0)},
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
 <div class="row"><label class="f">დაწყება<input type="datetime-local" id="sn-d" value="${localISO(d)}" required></label><label class="f" title="მხოლოდ სიაში სტატუსის საჩვენებლად. მონაწილის დრო ტესტის პარამეტრებიდან მოდის.">გეგმიური ხანგრძლივობა (წთ)<input type="number" id="sn-du" value="40" min="1"></label><label class="f">შესვლის ფანჯარა (წთ)<input type="number" id="sn-w" value="15" min="1"></label></div>
 <label class="f">ავტომატური დახურვა (არასავალდებულო)<input type="datetime-local" id="sn-e"></label>
 <label class="f">ჯგუფი<input id="sn-g"></label><label class="f">მონაწილეები (თითო ხაზზე: სახელი გვარი; ელფოსტა)<textarea id="sn-p" placeholder="ნინო ბერიძე; nino@example.ge"></textarea></label>
 <p class="hint">ტესტი იხსნება დაწყებამდე 10 წუთით ადრე. საგამოცდო რეჟიმში შესვლა შესაძლებელია მხოლოდ შესვლის ფანჯარაში. დახურვის დროს ყველა მიმდინარე ტესტი სრულდება და ახალი შესვლა იკეტება.</p><p class="err" id="sn-err"></p>
 <div class="foot"><button class="btn" type="button" data-a="close">გაუქმება</button><button class="btn pri" type="submit">შექმნა და კოდების გენერაცია</button></div></form>`)},
 sedit:d=>{const x=SS.find(y=>y.id===d.id);if(!x)return;modal(`<h2>სესიის დრო</h2><p class="sub">${esc(x.name)}</p><form data-f="sedit" data-id="${x.id}"><div class="row"><label class="f">დაწყება<input type="datetime-local" id="se-d" value="${localISO(new Date(x.starts_at))}" required></label><label class="f">ავტომატური დახურვა<input type="datetime-local" id="se-e" value="${x.ends_at?localISO(new Date(x.ends_at)):''}"></label></div><div class="row"><label class="f" title="მხოლოდ სიაში სტატუსის საჩვენებლად. მონაწილის დრო ტესტის პარამეტრებიდან მოდის.">გეგმიური ხანგრძლივობა (წთ)<input type="number" id="se-du" min="1" value="${x.duration_min}"></label><label class="f">შესვლის ფანჯარა (წთ)<input type="number" id="se-w" min="1" value="${x.entry_window_min}"></label></div><p class="hint">დახურვის დროს მიმდინარე ტესტები სრულდება და ახალი შესვლა იკეტება. ცარიელი = არ იხურება ავტომატურად.</p><div class="foot"><button class="btn" type="button" data-a="close">გაუქმება</button><button class="btn pri" type="submit">შენახვა</button></div></form>`)},
 sinc:d=>incident(d.id),
 inccsv:()=>{if(!INC)return;download(`incidents-${INC.s.name}.csv`,'მონაწილე;რისკი;სტატუსი;დრო;მოვლენა;წონა\n'+INC.R.flatMap(r=>r.E.map(e=>[r.name,Math.round(r.a.risk),r.a.status,new Date(e.at).toLocaleString('sv-SE'),e.detail||SIG[e.kind]||e.kind,e.weight].map(csvCell).join(';'))).join('\n'))},
 mprint:()=>window.print(),
 notif:async()=>{try{const r=await Notification.requestPermission();toast(r==='granted'?'შეხსენებები ჩართულია: სესიის დაწყებამდე 15 წუთით ადრე':'ბრაუზერმა შეხსენებები დაბლოკა');render()}catch(_){}},
 pretake:d=>ask('ხელახალი ცდა',`${d.n}: მიეცემა კიდევ ერთი მცდელობა 24 საათის განმავლობაში, შესვლის ფანჯრის მიუხედავად. ძველი შედეგი შენახული რჩება.`,'მიცემა',async()=>{try{await rpc('staff_grant_retake',{p_participant:d.id,p_hours:24});toast('ხელახალი ცდა მიცემულია');render()}catch(e){fail(e)}}),
 ptpl:async()=>{try{await loadJS(LIBS.xlsx);const ws=XLSX.utils.aoa_to_sheet([['სახელი და გვარი','ელფოსტა'],['ნინო ბერიძე','nino@example.ge'],['გიორგი კაპანაძე','']]);ws['!cols']=[{wch:28},{wch:28}];const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'მონაწილეები');XLSX.writeFile(wb,'participants-template.xlsx')}catch(e){fail(e)}},
 pigen:()=>{const n=Math.max(1,Math.min(500,+$('#pi-n').value||0)),t=$('#pi-t'),have=lines(t.value).length;t.value=(t.value.trim()?t.value.trim()+'\n':'')+Array.from({length:n},(_,i)=>'მონაწილე '+String(have+i+1).padStart(3,'0')).join('\n');pimpCount()},
 tcopy:async d=>{const t=TS.find(x=>x.id===d.id);if(!t)return;const c={...t};delete c.id;c.name=t.name+' (ასლი)';c.status='draft';c.created_by=ME.user.id;c.updated_at=new Date().toISOString();try{await q(sb.from('tests').insert(c));await audit(`ტესტი დაკოპირდა: ${t.name}`);render();toast('ასლი შეიქმნა პროექტის სტატუსით')}catch(e){fail(e)}},
 tprev:async d=>{try{const code=await rpc('staff_preview',{p_test:d.id});window.open(location.pathname+'?code='+encodeURIComponent(code),'_blank');toast('გადახედვა გაიხსნა ახალ ჩანართში')}catch(e){toast(/staff_preview|function|schema cache/i.test(e.message||'')?'გადახედვისთვის ჯერ ბაზის განახლებაა საჭირო (008).':errText(e))}},
 bpopen:()=>{const w=$('#te-bp');if(!w)return;w.hidden=!w.hidden;if(!w.hidden)bpDraw()},
 bpapply:()=>{const R=[];document.querySelectorAll('#te-bp .bp-c').forEach(i=>{const n=Math.max(0,+i.value||0);if(n)R.push({folder:i.dataset.f,diff:+i.dataset.d,count:n,random:true})});if(!R.length){toast('ცხრილში რაოდენობა არ არის მითითებული');return}$('#te-rules').innerHTML=R.map(ruleRow).join('');$('#te-bp').hidden=true;bpSum();toast('ბლუპრინტი გადავიდა წესებში')},
 xexport:()=>xExport(),
 bknow:async()=>{try{await rpc('staff_backup_now');toast('სარეზერვო ასლი შეიქმნა');render()}catch(e){toast(/staff_backup_now|function|schema cache/i.test(e.message||'')?'ჯერ ბაზის განახლებაა საჭირო (008).':errText(e))}},
 bkget:async d=>{try{const r=await q(sb.from('backups').select('at,data').eq('id',+d.id).single());download(`backup-${new Date(r.at).toISOString().slice(0,10)}.json`,JSON.stringify(r.data),'application/json')}catch(e){fail(e)}},
 sdel:d=>ask('სესიის წაშლა','წაიშლება სესია და მისი მონაწილეები. თუ ვინმემ უკვე დაიწყო ტესტი, წაშლა არ მოხერხდება.','წაშლა',async()=>{try{await q(sb.from('sessions').delete().eq('id',d.id));await audit('სესია წაიშალა');render()}catch(e){toast(/foreign|violates/i.test(e.message)?'სესიას უკვე აქვს მცდელობები — წაშლა შეუძლებელია.':errText(e))}},true),
 pimp:d=>{modal(`<h2>მონაწილეების დამატება</h2><p class="sub">თითოეულს ავტომატურად მიენიჭება ერთჯერადი კოდი. შემდეგ დაბეჭდეთ „კოდების ბარათები“.</p>
 <div class="imp3"><label class="imp-o"><b>Excel ან CSV ფაილი</b><span class="hint">სვეტები: სახელი და გვარი, ელფოსტა</span><input type="file" id="pi-f" accept=".xlsx,.xls,.csv,.txt" data-c="pifile"></label><div class="imp-o"><b>ანონიმური კოდები</b><span class="hint">სახელების გარეშე</span><div class="row" style="gap:6px"><input type="number" id="pi-n" min="1" max="500" value="20" style="max-width:6em" aria-label="რაოდენობა"><button class="btn sm" type="button" data-a="pigen">გენერაცია</button></div></div><div class="imp-o"><b>შაბლონი</b><span class="hint">ცარიელი Excel ფაილი</span><button class="btn sm" type="button" data-a="ptpl">ჩამოტვირთვა</button></div></div>
 <label class="f">სია (თითო ხაზზე: სახელი გვარი; ელფოსტა)<textarea id="pi-t" data-c="pitxt" style="min-height:180px" placeholder="ნინო ბერიძე; nino@example.ge"></textarea></label><p class="hint" id="pi-cnt"></p><div class="foot"><button class="btn" data-a="close">გაუქმება</button><button class="btn pri" data-a="pigo" data-id="${d.id}">დამატება</button></div>`)},
 pigo:async d=>{const L=parsePeople($('#pi-t').value);if(!L.length)return;try{await insertPeople(d.id,L);await audit(`სესიას დაემატა ${L.length} მონაწილე`);close();render();toast(L.length+' მონაწილე დაემატა')}catch(e){fail(e)}},
 pcsv:d=>{const s=SS.find(x=>x.id===d.id);download(`codes-${s.name}.csv`,'სახელი;ელფოსტა;კოდი;დამატებითი დრო\n'+s.participants.map(p=>[p.full_name,p.email||'',p.code,p.extra_min].map(csvCell).join(';')).join('\n'))},
 pprint:d=>{const s=SS.find(x=>x.id===d.id),url=location.origin+location.pathname;modal(`<div class="codes" style="grid-template-columns:repeat(auto-fill,minmax(16em,1fr))">${s.participants.map(p=>`<div class="panel" style="break-inside:avoid"><b>${esc(p.full_name)}</b><p class="sub" style="margin:4px 0">${esc(s.tests?.name)} · ${fmt(s.starts_at)}</p><p class="mono" style="font-size:22px;margin:6px 0">${esc(p.code)}</p><p class="hint" style="margin:0">${esc(url)}</p></div>`).join('')}</div><div class="foot no-print"><button class="btn" data-a="close">დახურვა</button><button class="btn pri" data-a="print">ბეჭდვა</button></div>`,true)},
 /* monitor */
 mlive:()=>{if(MON.live&&MON.live.id===MON.sel){liveStop();monDet();floatsTick()}else liveStart(MON.sel)},
 mview:d=>{MON.wall=d.v==='wall';store.set('tp-wall',MON.wall);MON.hb=0;render()},
 mfilt:d=>{MON.filter=d.k;monDraw()},
 msnd:()=>{MON.sound=!MON.sound;store.set('tp-sound',MON.sound);if(MON.sound)beep();render()},
 mbulk:()=>{const l=$('#mbulkl');if(l)l.hidden=!l.hidden},
 mall:d=>{$('#mbulkl').hidden=true;const L=MON.atts.filter(a=>['run','paused'].includes(a.status));if(!L.length)return toast('მიმდინარე მონაწილე არ არის');
  if(d.k==='announce')return modal(`<h2>განცხადება ყველას</h2><p class="sub">ტექსტი გამოჩნდება ${L.length} მონაწილის ეკრანზე და დარჩება ჩატში.</p><form data-f="announce"><label class="f">ტექსტი<textarea id="an-t" required maxlength="500" placeholder="მაგ. დარჩა 10 წუთი. შეამოწმეთ პასუხები."></textarea></label><div class="foot"><button class="btn" type="button" data-a="close">გაუქმება</button><button class="btn pri" type="submit">გაგზავნა ყველას</button></div></form>`);const lab={fs_on:'ყველა სრულ ეკრანზე',fs_off:'ყველას გამოყვანა სრული ეკრანიდან',warn:'ყველას გაფრთხილება',add_time:'+5 წთ ყველას'}[d.k];
  ask(lab,`მოქმედება შეეხება ${L.length} მონაწილეს.`,'შესრულება',async()=>{for(const a of L){if(d.k.startsWith('fs_'))await monFs(a.id,d.k);else await rpc('proctor_action',{p_attempt:a.id,p_action:d.k,p_text:d.k==='warn'?'გთხოვთ, უყურეთ ეკრანს და ნუ ესაუბრებით სხვებს.':d.k==='add_time'?'5':null}).catch(()=>{})}toast('შესრულდა');monPoll()})},
 mfs:d=>monFs(d.id,d.k),
 mfsx:d=>{MON.fsAlerts=MON.fsAlerts.filter(x=>x.id!==d.id);fsAlertDraw()},
 mclr:()=>{MON.alerts=[];monDraw()},
 mfloat:d=>floatOpen(d.id),
 fclose:d=>{delete MON.floats[d.id];document.getElementById('fl-'+d.id)?.remove();if(MON.live?.id===d.id&&MON.sel!==d.id)liveStop();floatsSave()},
 fmax:d=>{const w=document.getElementById('fl-'+d.id);if(w)floatMax(w)},
 flive:d=>{if(MON.live?.id===d.id){liveStop();floatsTick();monDet()}else{MON.sel=d.id;liveStart(d.id);monDraw()}},
 mquick:d=>{const a=MON.atts.find(x=>x.id===d.id);if(!a)return;const k=d.k==='pause'&&a.status==='paused'?'resume':d.k;rpc('proctor_action',{p_attempt:a.id,p_action:k,p_text:k==='warn'?'გთხოვთ, უყურეთ ეკრანს და ნუ ესაუბრებით სხვებს.':null}).then(()=>{toast('შესრულდა');monPoll()},fail)},
 msel:d=>{if(MON.live&&MON.live.id!==d.id&&!MON.floats[MON.live.id])liveStop();MON.sel=d.id;MON.hb=0;if(MON.wall&&innerWidth>900)floatOpen(d.id);else $("#mdet")?.scrollIntoView({behavior:"smooth",block:"start"});monDraw()},
 mtime:d=>{const a=MON.atts.find(x=>x.id===d.id);if(!a)return;modal(`<h2>დამატებითი დრო</h2><p class="sub">${esc(a.name)}</p><form data-f="mtime" data-id="${a.id}"><label class="f">წუთი<input id="mt-m" type="number" min="1" max="240" value="10" required></label><div class="foot"><button class="btn" type="button" data-a="close">გაუქმება</button><button class="btn pri" type="submit">დამატება</button></div></form>`)},
 mact:d=>{const a=MON.atts.find(x=>x.id===MON.sel);if(!a)return;const txt=$('#mc-in')?.value.trim();
  const go=async()=>{try{await rpc('proctor_action',{p_attempt:a.id,p_action:d.k,p_text:d.k==='warn'?(txt||'გთხოვთ, უყურეთ ეკრანს და ნუ ესაუბრებით სხვებს.'):d.k==='add_time'?'5':null});if($('#mc-in'))$('#mc-in').value='';toast('შესრულდა');monPoll()}catch(e){fail(e)}};
  if(d.k==='terminate')ask('ტესტის შეწყვეტა',`${a.name}: ტესტი შეწყდება და შეფასდება გაცემული პასუხებით. გადაწყვეტილება აისახება აუდიტის ჟურნალში.`,'შეწყვეტა',go,true);else go()},
 msend:async()=>{const v=$('#mc-in').value.trim();if(!v||!MON.sel)return;try{await q(sb.from('chat').insert({attempt_id:MON.sel,from_proctor:true,body:v}));$('#mc-in').value='';monDet()}catch(e){fail(e)}},
 fa:async d=>{try{await rpc('proctor_false_alarm',{p_event:+d.ev});MON.alerts=MON.alerts.filter(a=>a.ev!==+d.ev);await audit('ცრუ განგაში მოინიშნა');monPoll()}catch(e){fail(e)}},
 snap:(d,b,e)=>{e.preventDefault();modal(`<img src="${esc(d.src)}" alt="" style="width:100%;border-radius:6px"><div class="foot"><button class="btn" data-a="close">დახურვა</button></div>`,true)},
 /* grading */
 grun:async d=>{const r=GQ[+d.i],k=r.questions.answer_key,el=$('#grun-'+d.i);el.innerHTML='<span class="spin"></span>';const res=await runCode(k,r.value);const n=(k.tests||[]).length;el.textContent=`${res.pass}/${n} ტესტი გავიდა${res.err?' · '+res.err:''}`;const inp=$('#g-'+d.i);if(inp&&!inp.value)inp.value=r2(res.pass/Math.max(1,n)*r.questions.points)},
 gsave:async d=>{const r=GQ[+d.i],v=parseFloat($('#g-'+d.i).value);if(isNaN(v)){toast('შეიყვანეთ ქულა');$('#g-'+d.i)?.focus();return}if(v<0||v>+r.questions.points){toast(`ქულა უნდა იყოს 0-დან ${+r.questions.points}-მდე`);return}try{await rpc('grader_score',{p_attempt:r.attempt_id,p_question:r.question_id,p_score:v,p_comment:$('#gc-'+d.i).value.trim()});toast('ქულა შენახულია');render()}catch(e){fail(e)}},
 gresave:async d=>{const r=GD[+d.i],v=parseFloat($('#gd-'+d.i).value);if(isNaN(v)||v<0||v>+r.questions.points){toast(`ქულა უნდა იყოს 0-დან ${+r.questions.points}-მდე`);return}try{await rpc('grader_score',{p_attempt:r.attempt_id,p_question:r.question_id,p_score:v,p_comment:$('#gdc-'+d.i).value.trim()});toast('შეფასება შეიცვალა');render()}catch(e){fail(e)}},
 gnav:d=>{const n=(G.t?GQ.filter(r=>(r.attempts.tests?.name||'?')===G.t):GQ).length;G.i=(G.i+(+d.d)+n)%Math.max(1,n);render()},
 gmode:d=>{G.mode=d.m;store.set('tp-gmode',G.mode);render()},
 gtab:d=>{G.tab=d.t;render()},
 /* results */
 rcsv:()=>{const {t,rows}=RS;download(`results-${t.name}.csv`,'მონაწილე;ელფოსტა;სესია;დასრულდა;ქულა;მაქსიმუმი;პროცენტი;სტატუსი;რისკი\n'+rows.map(r=>[t.mode==='survey'?'ანონიმური':r.a.participants?.full_name,t.mode==='survey'?'':r.a.participants?.email||'',r.a.sessions?.name,fmt(r.a.submitted_at),r2(+r.a.score),+r.a.max_score,pctTxt(r.pct,t.pass_pct),r.a.status==='terminated'?'შეწყვეტილი':r.pend?'მოლოდინში':r.pct>=t.pass_pct?'გავიდა':'ვერ გავიდა',Math.round(r.a.risk)].map(csvCell).join(';')).join('\n'));audit(`შედეგების ექსპორტი: ${t.name}`)},
 icsv:()=>{const {t,items}=RS;download(`items-${t.name}.csv`,'კითხვა;ტიპი;n;% სწორი;საშუალო ქულის წილი;სირთულე ბანკში;ყველაზე ხშირი არასწორი;რამდენჯერ;დისკრიმინაცია r\n'+items.map(i=>[plain(i.qq.body),TYPES[i.qq.type],i.n,Math.round(i.pc*100),i.p.toFixed(2),DIFF[i.qq.difficulty]||'',i.wtxt,i.wn,i.n>2?i.d.toFixed(2):''].map(csvCell).join(';')).join('\n'))},
 rep:d=>report(d.id),cert:d=>cert(d.id)
};
function parsePeople(txt){return lines(txt).map(l=>{const c=l.split(/[;\t,]/).map(x=>x.trim());return {full_name:c[0],email:c.find((x,i)=>i>0&&x.includes('@'))||null}}).filter(p=>p.full_name)}
async function insertPeople(sid,L){for(let tries=0;tries<3;tries++){try{await q(sb.from('participants').insert(L.map(p=>({...p,session_id:sid,code:genCode()}))));return}catch(e){if(!/duplicate|unique/i.test(e.message)||tries===2)throw e}}}
document.addEventListener('click',e=>{const ml=$('#mbulkl');if(ml&&!ml.hidden&&!e.target.closest('.menu'))ml.hidden=true;const b=e.target.closest('[data-a]');if(!b)return;if(b.tagName==='A'||b.tagName==='BUTTON')e.preventDefault();const f=ACT[b.dataset.a];if(f)f(b.dataset,b,e)});
document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target.dataset.f;
 if(f==='code')codeLogin($('#lc').value);
 if(f==='verify'){const c=$('#vc').value.trim().toUpperCase();try{VR={code:c,r:await rpc('verify_certificate',{p_code:c})}}catch(_){VR={code:c,r:null}}render()}
 if(f==='auth'){const email=$('#ae').value.trim(),password=$('#ap').value;try{if(AUTHMODE==='in'){const {error}=await sb.auth.signInWithPassword({email,password});if(error)throw error}else{const {data,error}=await sb.auth.signUp({email,password,options:{emailRedirectTo:location.origin+location.pathname+'#staff'}});if(error)throw error;if(!data.session){modal('<h2>შეამოწმეთ ელფოსტა</h2><p>გამოგიგზავნეთ დადასტურების ბმული. დაადასტურეთ და შემდეგ შედით.</p><div class="foot"><button class="btn" data-a="close">კარგი</button></div>');AUTHMODE='in';render();return}}await loadMe();route()}catch(err){const eh=$('#erphint');if(eh&&/Invalid login/i.test(err.message)&&/@mofacademy\.ge$/i.test(email)){eh.textContent='პაროლი არასწორია. ERP-ის პაროლი აქ არ მუშაობს: დააჭირეთ ღილაკს „ERP ანგარიშით შესვლა“.';eh.hidden=false}
  toast(/Invalid login/i.test(err.message)?'ელფოსტა ან პაროლი არასწორია':/confirm/i.test(err.message)?'ჯერ დაადასტურეთ ელფოსტა':errText(err))}}
 if(f==='announce'){const txt=$('#an-t').value.trim();if(!txt)return;const L=MON.atts.filter(a=>['run','paused'].includes(a.status));close();let ok=0;for(const a of L){try{await rpc('proctor_action',{p_attempt:a.id,p_action:'warn',p_text:'📢 '+txt});ok++}catch(_){}}toast(`განცხადება გაეგზავნა ${ok} მონაწილეს`);monPoll()}
 if(f==='mtime'){const m=Math.max(1,Math.min(240,+$('#mt-m').value||0));try{await rpc('proctor_action',{p_attempt:e.target.dataset.id,p_action:'add_time',p_text:String(m)});close();toast(`დაემატა ${m} წუთი`);monPoll()}catch(err){fail(err)}}
 if(f==='appeal'){try{await rpc('participant_appeal',{p_token:P.token,p_question:e.target.dataset.q,p_body:$('#ap-t').value});close();P.rv=await rpc('participant_review',{p_token:P.token});render();toast('აპელაცია გაიგზავნა')}catch(err){toast(errText(err))}}
 if(f==='apres'){const id=+e.target.dataset.id,acc=e.submitter?.value==='1',sc=$('#as-'+id).value;try{await rpc('staff_resolve_appeal',{p_id:id,p_accept:acc,p_score:acc&&sc!==''?+sc:null,p_response:$('#ar-'+id).value});toast(acc?'აპელაცია დაკმაყოფილდა':'აპელაცია არ დაკმაყოფილდა');render()}catch(err){fail(err)}}
 if(f==='sedit'){const id=e.target.dataset.id,en=$('#se-e').value;try{await q(sb.from('sessions').update({starts_at:new Date($('#se-d').value).toISOString(),ends_at:en?new Date(en).toISOString():null,entry_window_min:+$('#se-w').value||15,duration_min:+$('#se-du').value||40}).eq('id',id));await audit('სესიის დრო შეიცვალა');close();render();toast('შენახულია')}catch(err){fail(err)}}
 if(f==='__none'){}
 if(f==='hist'){const c=$('#hc').value.trim().toUpperCase();HI={code:c};try{const r=await rpc('participant_history',{p_code:c});if(r.error)HI.err=ERR[r.error]||r.error;else HI.r=r}catch(err){HI.err=errText(err)}render()}
 if(f==='reset'){const email=$('#ae').value.trim();try{const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});if(error)throw error;modal('<h2>შეამოწმეთ ელფოსტა</h2><p>თუ ეს ელფოსტა რეგისტრირებულია, გამოგიგზავნეთ ბმული. გახსენით და დააყენეთ ახალი პაროლი.</p><div class="foot"><button class="btn" data-a="close">კარგი</button></div>');AUTHMODE='in';render()}catch(err){toast(errText(err))}}
 if(f==='newpw'||f==='ppw'){const a=$(f==='newpw'?'#np1':'#pp1').value,b=$(f==='newpw'?'#np2':'#pp2').value;if(a!==b){toast('პაროლები არ ემთხვევა');return}if(a.length<8){toast('მინიმუმ 8 სიმბოლო');return}
  try{const {error}=await sb.auth.updateUser({password:a});if(error)throw error;toast('პაროლი შეიცვალა');if(ME?.role)await audit('პაროლი შეიცვალა');if(f==='newpw'){RECOVER=false;await loadMe();location.hash=ME?.role?'profile':'staff';route()}else e.target.reset()}catch(err){toast(/different|same/i.test(err.message)?'ახალი პაროლი ძველისგან უნდა განსხვავდებოდეს':/weak|short/i.test(err.message)?'პაროლი ძალიან მარტივია':errText(err))}}
 if(f==='pname'){const n=$('#pn').value.trim();if(!n)return;try{await rpc('staff_update_profile',{p_name:n});ME.name=n;nav();render();toast('შენახულია')}catch(err){fail(err)}}
 if(f==='boot'){try{await rpc('staff_bootstrap',{p_name:$('#bn').value.trim(),p_code:$('#bc').value.trim()});await loadMe();route()}catch(err){toast(errText(err))}}
 if(f==='role'){try{const r=await rpc('admin_set_role',{p_email:$('#re').value,p_name:$('#rn').value.trim(),p_role:$('#rr').value});toast('შესრულდა');render()}catch(err){fail(err)}}
 if(f==='org'){try{await q(sb.from('settings').update({org_name:$('#on').value.trim(),retention_days:+$('#or').value||60}).eq('id',1));$('#orgname').textContent=$('#on').value.trim();await audit('პარამეტრები განახლდა');toast('შენახულია')}catch(err){fail(err)}}
 if(f==='snew'){const L=parsePeople($('#sn-p').value);try{const s=await q(sb.from('sessions').insert({test_id:$('#sn-t').value,name:$('#sn-n').value.trim(),starts_at:new Date($('#sn-d').value).toISOString(),duration_min:+$('#sn-du').value||40,entry_window_min:+$('#sn-w').value||15,group_name:$('#sn-g').value.trim(),...($('#sn-e').value?{ends_at:new Date($('#sn-e').value).toISOString()}:{})}).select().single());if(L.length)await insertPeople(s.id,L);await audit(`სესია დაიგეგმა: ${s.name} (${L.length} მონაწილე)`);close();render()}catch(err){$('#sn-err').textContent=errText(err)}}
});
function onField(e){
 const el=e.target,c=el.dataset?.c;if(!c)return;
 if(c==='ff'){F.fq=$('#fq').value;F.fsort=$('#fsort').value;store.set('tp-fsort',F.fsort);$('#flist').innerHTML=folderList()}
 else if(c==='qsel'){el.checked?BSEL.add(el.dataset.id):BSEL.delete(el.dataset.id);$('#bulk').innerHTML=bulkBar()}
 else if(c==='qselall'){document.querySelectorAll('#qlist .qsel').forEach(x=>{x.checked=el.checked;el.checked?BSEL.add(x.dataset.id):BSEL.delete(x.dataset.id)});$('#bulk').innerHTML=bulkBar()}
 else if(c==='bf'){F.q=$('#bq').value;F.type=$('#btype').value;F.diff=$('#bdiff').value;F.tag=$('#btag')?.value||'';$('#qlist').innerHTML=bankList()}
 else if(c==='qek'&&e.type==='change'){qeSync();QE.kind=el.value;qeBody()}
 else if(c==='qef'&&e.type==='change'){if(!QE.hasKids)$('#qe-parent').innerHTML=qeParents(el.value,null)}
 else if(c==='imp'&&e.type==='input')impPrev();
 else if(c==='imponly'&&e.type==='change'){impSync();impDraw()}
 else if(c==='impf'&&e.type==='change'){if(el.files[0])impFile(el.files[0])}
 else if(c==='agree'&&e.type==='change'){P.agree=el.checked;render();setTimeout(attachVideo,50)}
 else if(c==='extra'&&e.type==='change'){q(sb.from('participants').update({extra_min:Math.max(0,+el.value||0)}).eq('id',el.dataset.p)).then(()=>toast('დამატებითი დრო შენახულია'),fail)}
 else if(c==='msid'){MON.sid=el.value;MON.sel=null;MON.alerts=[];MON.alerted=new Set();MON.lastEv=0;render()}
 else if(c==='pifile'&&e.type==='change'){if(el.files?.[0])pimpFile(el.files[0]);el.value=''}
 else if(c==='pitxt'){pimpCount()}
 else if(c==='aq'){ADM.q=el.value;auditDraw()}
 else if(c==='aw'){ADM.who=el.value;auditDraw()}
 else if(c==='rr'){const d=$('#rrd');if(d)d.textContent=ROLE_CAN[el.value]||'როლი მოეხსნება და სისტემაში შესვლა აღარ ექნება'}
 else if(c==='pw1'){const n=pwScore(el.value),m=$('#pwm');if(m){m.style.width=n*25+'%';m.className='s'+n}$('#pwmt').textContent=['მინიმუმ 8 სიმბოლო','სუსტი','საშუალო','კარგი','ძლიერი'][n]}
 else if(c==='mq'){MON.q=el.value;monDraw()}
 else if(c==='mf'){MON.filter=el.value;monDraw()}
 else if(c==='msize'){MON.size=+el.value;$('#seats')?.style.setProperty('--tile',MON.size+'px');if(e.type==='change')store.set('tp-tile',MON.size)}
 else if(c==='hopen'){}
 else if(c==='snd'&&e.type==='change'){MON.sound=el.checked;store.set('tp-sound',el.checked);if(el.checked)beep()}
 else if(c==='rt'){RT=el.value;render()}
 else if(c==='consent'){P.consent=el.checked;render();setTimeout(attachVideo,50)}
 else if(c==='ans'){
  if(VIEW!=='exam'||P.stage!=='run')return;
  const qq=P.qc[P.cur];if(!qq||qq.id!==el.dataset.q)return;const k=el.dataset.k;let v;
  if(k==='single')v=+el.value;else if(k==='tf')v=el.value==='true';
  else if(k==='multi')v=[...document.querySelectorAll(`input[name="${el.name}"]:checked`)].map(x=>+x.value);
  else if(k==='match'||k==='cloze'){v=Array.isArray(P.ans[qq.id])?P.ans[qq.id].slice():[];v[+el.dataset.i]=el.value}
  else if(k==='file'){if(e.type!=='change')return;const f=el.files[0];if(!f)return;if(f.size>2*1024*1024){toast('ფაილი 2 მბ-ზე დიდია');el.value='';pickOff();return}const rd=new FileReader();rd.onload=()=>{setAns(qq.id,{name:f.name,size:f.size,type:f.type,data:rd.result});P.pick=false;render()};rd.readAsDataURL(f);return}
  else{if(e.type==='change')return;v=el.value}
  setAns(qq.id,v);
  const wc=document.querySelector(`[data-wc="${qq.id}"]`);if(wc)wc.textContent=String(v).split(/\s+/).filter(Boolean).length;const cc=document.querySelector(`[data-cc="${qq.id}"]`);if(cc)cc.textContent=String(v).length;
 }
}
document.addEventListener('input',onField);document.addEventListener('change',onField);
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches?.('form[data-f=apres] input'))e.preventDefault();if(e.key==='Enter'&&e.target.dataset?.gi!=null&&e.target.id.startsWith('g-')){e.preventDefault();ACT.gsave({i:e.target.dataset.gi})}if(e.key==='Escape'&&$('#modal').innerHTML){if($('#mdisc'))$('#mdisc').remove();else tryClose()}if(P.stage==='run'&&VIEW==='exam'&&STRICT.has(P.st?.mode)&&(e.ctrlKey||e.metaKey)&&['c','v','x','p','s','u'].includes(e.key.toLowerCase())){e.preventDefault();signal('client',`კლავიშები Ctrl+${e.key.toUpperCase()} (დაბლოკილია)`)}});
/* browser-level signals during a strict exam */
const strictOn=()=>!P.pick&&VIEW==='exam'&&P.stage==='run'&&P.st&&STRICT.has(P.st.mode)&&P.st.status==='run';
document.addEventListener('visibilitychange',()=>{if(document.hidden&&strictOn())signal('client','ფანჯრის დატოვება (სხვა ჩანართი ან აპლიკაცია)')});
window.addEventListener('blur',()=>setTimeout(()=>{if(!document.hidden&&strictOn())signal('client','ფოკუსის დაკარგვა (სხვა ფანჯარა)')},60));
['copy','cut','paste'].forEach(tp=>document.addEventListener(tp,e=>{if(strictOn()){e.preventDefault();signal('client',tp==='paste'?'ჩასმის მცდელობა (დაბლოკილია)':'კოპირების მცდელობა (დაბლოკილია)')}}));
document.addEventListener('contextmenu',e=>{if(strictOn()){e.preventDefault();signal('client','მარჯვენა ღილაკი (დაბლოკილია)')}});
document.addEventListener('keyup',e=>{if(e.key==='PrintScreen'&&strictOn()){signal('client','Print Screen');try{navigator.clipboard.writeText('')}catch(_){}}});
document.addEventListener('fullscreenchange',()=>{fsReport();if(document.fullscreenElement)P.fsAsk=false;if(!document.fullscreenElement&&strictOn()&&!P.st?.unlocked){signal('client','სრული ეკრანიდან გასვლა');render()}else if(document.fullscreenElement&&VIEW==='exam'&&P.stage==='run')render()});
window.addEventListener('online',()=>{if(P.stage==='run'){P.off=false;flush();prefetchQs()}});
window.addEventListener('offline',()=>{if(P.stage==='run'){P.off=true;const s=$('#xsave');if(s){s.classList.add('off');s.textContent='კავშირი გაწყდა — პასუხები ინახება ამ კომპიუტერზე'}}});
window.addEventListener('beforeunload',e=>{if(P.stage==='run'&&P.queue.length){e.preventDefault();e.returnValue=''}});
/* an open window (code cards, certificate, report) is printed alone and whole, also with Ctrl+P */
window.addEventListener('beforeprint',()=>{if($('#modal').innerHTML)document.body.classList.add('print-modal')});
window.addEventListener('afterprint',()=>document.body.classList.remove('print-modal'));
window.addEventListener('hashchange',route);
sb.auth.onAuthStateChange((ev)=>{if(ev==='SIGNED_OUT'){ME=null}if(ev==='PASSWORD_RECOVERY'){RECOVER=true;location.hash='staff';setTimeout(route)}});
(async()=>{const qc=/(^|&)erp(_error)?=/.test(location.hash.slice(1))?null:new URLSearchParams(location.search).get('code');if(qc){history.replaceState(null,'',location.pathname+location.hash);if(!location.hash.slice(1)){for(const it of P.queue)it.t=it.t||P.token;P.stage='code';P.token=null;P.resumed=false}}
 try{await erpBack()}catch(e){console.error(e)}
 try{await loadMe()}catch(_){}route();if(qc&&VIEW==='exam')codeLogin(qc)})();
}
