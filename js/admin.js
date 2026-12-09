{
const K=window.KHATT,CFG=K.config,$=id=>document.getElementById(id);
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}}};
let RN;try{RN=new Intl.DisplayNames(['ar'],{type:'region'})}catch(e){}
const cn=c=>{try{return (c&&c.length===2&&RN&&RN.of(c))||c||''}catch(e){return c||''}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ono=o=>o.order_no?'KH-'+String(o.order_no).padStart(4,'0'):'#'+o.id; // readable order number
const METAL_AR={silver:'فضة 925',gold:'مطلي ذهب 18'},FONT_AR={ruqaa:'رقعة',kufi:'كوفي',naskh:'نسخ',bold:'عريض'};
let sb=null,live=!!(CFG.SUPABASE_URL&&CFG.SUPABASE_ANON_KEY);
let saved={},draft={},S=JSON.parse(JSON.stringify(K.settings)),orders=[],wait=[];

// ---------- content ----------
const defaults=l=>Object.assign({},K.t.en,K.t[l]||{});
function loadDemo(){try{return JSON.parse(ls.get('khatt_demo')||'null')||{}}catch(e){return{}}}
$('cLang').innerHTML=K.langs.map(l=>`<option value="${l.c}">${esc(l.n)}</option>`).join('');
$('cLang').value='ar';
function curLang(){return $('cLang').value}
function value(l,k){return draft[l]?.[k]??saved[l]?.[k]??defaults(l)[k]??''}
function savedValue(l,k){return saved[l]?.[k]??defaults(l)[k]??''}
function changedCount(){let n=0;for(const l in draft)for(const k in draft[l])if(draft[l][k]!==savedValue(l,k))n++;return n}
function renderContent(){
  const l=curLang(),rtl=!!K.langs.find(x=>x.c===l).rtl,q=$('cSearch').value.trim().toLowerCase();
  $('preview').href=`index.html?lang=${l}`;
  let html='';
  for(const s of K.sections){
    const keys=s.keys.filter(k=>!q||k.includes(q)||value(l,k).toLowerCase().includes(q)||String(K.t.en[k]).toLowerCase().includes(q));
    if(!keys.length)continue;
    html+=`<h3 class="sec-h">${esc(s.ar)}</h3>`+keys.map(k=>{const v=value(l,k),ch=v!==savedValue(l,k),long=v.length>70;
      return `<div class="row${ch?' ch':''}" data-k="${k}"><div class="ref"><code>${k}</code>${l!=='en'?`<span class="en">${esc(K.t.en[k])}</span>`:''}${v!==defaults(l)[k]?`<button class="undo" type="button" data-undo="${k}">رجّع النص الأصلي</button>`:''}</div>
      <textarea class="in" rows="${long?3:1}" dir="${rtl?'rtl':'ltr'}" lang="${l}" data-k="${k}" aria-label="${k}">${esc(v)}</textarea></div>`}).join('');
  }
  $('cList').innerHTML=html||'<p class="empty">مفيش نص بالكلمة دي.</p>';
  updateBar();
}
function updateBar(){const n=changedCount();$('saveBar').classList.toggle('show',n>0);$('saveTxt').textContent=`${n} تعديل مش محفوظ`}
$('cList').addEventListener('input',e=>{const k=e.target.dataset.k;if(!k)return;const l=curLang();(draft[l]||(draft[l]={}))[k]=e.target.value;
  e.target.closest('.row').classList.toggle('ch',e.target.value!==savedValue(l,k));updateBar()});
$('cList').addEventListener('click',e=>{const k=e.target.dataset.undo;if(!k)return;const l=curLang();(draft[l]||(draft[l]={}))[k]=defaults(l)[k];renderContent()});
$('cLang').addEventListener('change',renderContent);$('cSearch').addEventListener('input',renderContent);
$('discard').addEventListener('click',()=>{draft={};renderContent()});
$('saveBtn').addEventListener('click',async()=>{
  const btn=$('saveBtn');btn.disabled=true;btn.textContent='جاري الحفظ…';
  const langs=Object.keys(draft);
  try{
    for(const l of langs){const full=Object.assign({},saved[l]||{});for(const k in draft[l])full[k]=draft[l][k];
      for(const k in full)if(full[k]===defaults(l)[k])delete full[k]; // store only what differs from content.js
      if(live){const {error}=await sb.from('site_content').upsert({lang:l,data:full,updated_at:new Date().toISOString()});if(error)throw error}
      saved[l]=full}
    if(!live){const d=loadDemo();d.t=saved;if(!ls.set('khatt_demo',JSON.stringify(d)))throw new Error('storage')}
    draft={};renderContent();$('saveTxt').textContent='اتحفظ';
  }catch(e){$('saveTxt').textContent='الحفظ فشل — راجع الاتصال أو صلاحيات Supabase وجرّب تاني'}
  btn.disabled=false;btn.textContent='حفظ';
});

// ---------- settings ----------
const ZK=['EG','GULF','EU','AM','ROW'];
const SF=['currency','depositPct','dropSize','dropName','depositUrl','site'];
function renderSettings(){SF.forEach(k=>$('s_'+k).value=S[k]??'');['silver','gold'].forEach(m=>$('s_'+m).value=S.prices[m]);ZK.forEach(z=>$('z_'+z).value=(S.shipping||{})[z]??'');$('s_photos').value=(S.photos||[]).join('\n');['silver','gold'].forEach(m=>$('mt_'+m).checked=(S.metals||['silver']).includes(m))}
$('sForm').addEventListener('submit',async e=>{e.preventDefault();
  const n={};SF.forEach(k=>{const el=$('s_'+k);n[k]=el.type==='number'?Number(el.value):el.value.trim()});
  n.prices={};['silver','gold'].forEach(m=>n.prices[m]=Number($('s_'+m).value));n.shipping={};ZK.forEach(z=>n.shipping[z]=Number($('z_'+z).value)||0);n.photos=$('s_photos').value.split('\n').map(x=>x.trim()).filter(Boolean);n.metals=['silver','gold'].filter(m=>$('mt_'+m).checked);
  if(!n.metals.length){$('sMsg').style.color='var(--bad)';$('sMsg').textContent='اختار خامة واحدة على الأقل.';return}
  if(!n.currency||!(n.depositPct>0&&n.depositPct<=100)||!(n.dropSize>0)||!n.dropName){$('sMsg').style.color='var(--bad)';$('sMsg').textContent='كمّل العملة والعربون وعدد القطع وكود الدفعة.';return}
  try{if(live){const {error}=await sb.from('site_settings').upsert({id:1,data:n,updated_at:new Date().toISOString()});if(error)throw error}
    else{const d=loadDemo();d.settings=n;ls.set('khatt_demo',JSON.stringify(d))}
    S=n;$('sMsg').style.color='var(--ok)';$('sMsg').textContent='اتحفظت — افتح الموقع وهتلاقي الأسعار الجديدة.'}
  catch(err){$('sMsg').style.color='var(--bad)';$('sMsg').textContent='الحفظ فشل — راجع صلاحيات Supabase.'}
});

// ---------- orders ----------
const ST={new:'جديد — مستني العربون',deposit_paid:'دفع العربون',drawing_sent:'الرسم اتبعت للعميل',changes_requested:'العميل طلب تعديل',approved:'العميل وافق على الرسم',cutting:'في التصنيع',shipped:'اتشحن',delivered:'اتسلم',cancelled:'ملغي'};
const STEP={new:1,deposit_paid:2,drawing_sent:2,changes_requested:2,approved:3,cutting:4,shipped:5,delivered:6,cancelled:-1};
const NEXT={new:'سجّل العربون أول ما يوصلك',deposit_paid:'ارفع رسم الاسم وابعته للعميل',drawing_sent:'مستني موافقة العميل',changes_requested:'عدّل الرسم وابعته تاني',approved:'ابدأ التصنيع',cutting:'لما يخلص اشحنه وسجّل رقم التتبع',shipped:'سجّل إنه اتسلم لما يوصل',delivered:'',cancelled:''};
const METHODS=['PayPal','InstaPay','فودافون كاش','تحويل بنكي','كاش'];
const SAMPLE=[
 {id:1,order_no:1,created_at:'2026-12-04T10:12:00Z',name_ar:'مريم',name_en:'Mariam',font:'ruqaa',metal:'gold',price:69,paid:10,payments:[{at:'2026-12-04T12:00:00Z',amount:10,method:'PayPal',ref:'5TX2…'}],chain:'45',full_name:'Mariam Hassan',phone:'+44 7700 900123',country:'GB',city:'London',address:'12 Baker Street, Flat 3',postal_code:'NW1 6XE',email:'mariam@example.com',lang:'en',ref_code:'k7p2qx9',referred_by:null,status:'deposit_paid',history:[]},
 {id:2,order_no:2,created_at:'2026-12-04T18:40:00Z',name_ar:null,name_en:'Selin',font:'naskh',metal:'silver',price:49,paid:0,payments:[],chain:'40',full_name:'Selin Kaya',phone:'+49 151 23456789',country:'DE',city:'Berlin',address:'Torstraße 88',postal_code:'10119',email:'selin@example.com',lang:'tr',ref_code:'m3d8rt2',referred_by:'k7p2qx9',status:'new',history:[]},
 {id:3,order_no:3,created_at:'2026-12-05T09:05:00Z',name_ar:'يوسف',name_en:'Youssef',font:'kufi',metal:'gold',price:69,paid:10,payments:[],gift:true,gift_note:'Happy birthday baba',chain:'50',full_name:'Youssef Ali',phone:'+1 416 555 0199',country:'CA',city:'Toronto',address:'200 King St W, Unit 1204',postal_code:'M5H 3T4',email:'youssef@example.com',lang:'ar',ref_code:'z9w4bn6',referred_by:null,status:'approved',history:[]}];
let fSt='',cur=null;
const money=v=>`${S.currency}${Math.round((Number(v)||0)*100)/100}`;
const fdate=t=>new Date(t).toLocaleDateString('ar-EG',{day:'numeric',month:'short'});
const ftime=t=>new Date(t).toLocaleString('ar-EG',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});
const total=o=>(Number(o.price)||0)+(Number(o.shipping)||0);
const left=o=>Math.max(0,Math.round((total(o)-(Number(o.paid)||0))*100)/100);
const trackLink=o=>o.view_token?`${siteUrl()}/track?o=${o.ref_code}&t=${o.view_token}`:'';
function toast(m){const t=document.createElement('div');t.className='toast';t.setAttribute('role','status');t.textContent=m;document.body.appendChild(t);setTimeout(()=>t.remove(),/فشل|اتمنع|اكتب/.test(m)?7000:3200)}
async function loadOrders(){
  if(!live){orders=SAMPLE;$('oNote').textContent='بيانات تجريبية — الحجوزات الحقيقية هتظهر هنا بعد ربط Supabase.';return renderOrders()}
  const {data,error}=await sb.from('reservations').select('*').order('created_at',{ascending:false}).limit(1000);
  if(error){$('oNote').textContent='مقدرتش أجيب الحجوزات — اتأكد إنك عامل دخول.';return}
  orders=data;$('oNote').textContent='';renderOrders();if(cur){const o=orders.find(x=>x.id===cur.id);if(o){cur=o;renderSheet()}}
}
function renderOrders(){
  const q=$('oSearch').value.trim().toLowerCase(),act=orders.filter(o=>o.status!=='cancelled');
  const curDrop=act.filter(o=>o.drop_name===S.dropName||!o.drop_name).length;
  const paid=act.reduce((a,o)=>a+(Number(o.paid)||0),0),due=act.filter(o=>o.status!=='delivered').reduce((a,o)=>a+left(o),0);
  $('oStats').innerHTML=[[act.length,'طلب شغال'],[money(paid),'اتحصّل'],[money(due),'لسه هيتحصّل'],[`${curDrop}/${S.dropSize}`,'الدفعة الحالية']].map(([b,s])=>`<div class="stat"><b>${esc(b)}</b><span>${s}</span></div>`).join('');
  const cnt=k=>orders.filter(o=>o.status===k).length;
  $('pipe').innerHTML=`<button type="button" data-s="" aria-pressed="${!fSt}">الكل<b>${orders.length}</b></button>`+Object.keys(ST).filter(k=>cnt(k)||k===fSt).map(k=>`<button type="button" data-s="${k}" aria-pressed="${fSt===k}">${ST[k].split(' — ')[0]}<b>${cnt(k)}</b></button>`).join('');
  const rows=orders.filter(o=>(!fSt||o.status===fSt)&&(!q||[o.name_ar,o.name_en,o.email,cn(o.country),o.full_name,o.city,o.phone,'#'+o.id,ono(o)].join(' ').toLowerCase().includes(q)));
  if(!rows.length){$('oTable').innerHTML='<p class="empty">مفيش طلبات هنا.</p>';return}
  $('oTable').innerHTML=rows.map(o=>{const p=Math.min(100,Math.round((Number(o.paid)||0)/(total(o)||1)*100));
    return `<button type="button" class="oc" data-id="${esc(o.id)}"><div class="ot"><span>${esc(ono(o))} · ${esc(fdate(o.created_at))}</span><span class="chip s-${esc(o.status)}">${esc(ST[o.status]||o.status)}</span></div>
    <div class="nm">${esc(o.name_ar||o.name_en||'—')}</div>
    <div class="who">${esc(o.full_name||'')} · ${esc(cn(o.country))}<small>${esc(METAL_AR[o.metal]||o.metal)} · ${esc(FONT_AR[o.font]||o.font)} · ${esc(o.chain)} سم${o.gift?' · هدية':''}</small></div>
    <div class="money"><div class="mr"><span>اتدفع <b>${esc(money(o.paid))}</b> من ${esc(money(total(o)))}</span><span>باقي <b>${esc(money(left(o)))}</b></span></div><div class="pbar"><i style="width:${p}%"></i></div></div>
    ${NEXT[o.status]?`<div class="next">${esc(NEXT[o.status])}</div>`:''}</button>`}).join('');
}
$('pipe').addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(b){fSt=b.dataset.s;renderOrders()}});
$('oTable').addEventListener('click',e=>{const b=e.target.closest('.oc');if(b)openOrder(b.dataset.id)});
$('oSearch').addEventListener('input',renderOrders);$('oReload').addEventListener('click',loadOrders);
$('oCsv').addEventListener('click',async()=>{const cols=['order_no','id','created_at','status','name_ar','name_en','font','metal','price','shipping','paid','chain','gift','gift_note','full_name','phone','country','city','address','postal_code','email','lang','carrier','tracking','ref_code','referred_by'];
  const csv=[cols.join(',')].concat(orders.map(o=>cols.map(c=>`"${String(o[c]??'').replace(/"/g,'""')}"`).join(','))).join('\n');
  try{await navigator.clipboard.writeText(csv);toast('اتنسخ — الصقه في Google Sheets.')}catch(e){toast('النسخ اتمنع في المتصفح ده.')}});

// ----- one order -----
function openOrder(id){cur=orders.find(o=>String(o.id)===String(id));if(!cur)return;renderSheet();try{$('od').showModal()}catch(e){$('od').setAttribute('open','')}}
$('odX').addEventListener('click',()=>{$('od').close();cur=null});
$('od').addEventListener('click',e=>{if(e.target===$('od')){$('od').close();cur=null}});
async function save(patch,event){
  const o=cur;patch.history=[...(o.history||[]),{at:new Date().toISOString(),e:event}];
  if(live){const {error}=await sb.from('reservations').update(patch).eq('id',o.id);if(error){toast('الحفظ فشل: '+error.message);return false}}
  Object.assign(o,patch);renderOrders();renderSheet();toast('اتحفظ');return true;
}
const first=o=>(o.full_name||'').trim().split(/\s+/)[0]||'';
const depOf=t=>Math.ceil(t*(Number(S.depositPct)||50)/100);
const payLink=(u,a)=>/paypal\.me\/[^/?#]+\/?$/i.test(u)?u.replace(/\/?$/,'/'+a+(S.currency==='$'?'USD':'')):u;
const siteUrl=()=>(S.site||location.origin).replace(/\/$/,'');
function mailTpl(kind,o){
  const ar=o.lang==='ar'||o.lang==='ur',nm=o.name_ar||o.name_en||'',v={no:ono(o),first:first(o),name:nm,link:`${siteUrl()}/approve?o=${o.ref_code}&t=${o.approval_token}`,track:trackLink(o),total:money(total(o)),carrier:o.carrier||'',tracking:o.tracking||'',dep:money(depOf(total(o))),pay:payLink(S.depositUrl||'',kind==='balance'?left(o):Math.min(depOf(total(o)),left(o))),left:money(left(o))};
  const T={
   pay:ar?['ادفع العربون لتثبيت طلبك — خط','مرحبًا {first}،\n\nشكرًا لطلبك «{name}». لتثبيت مكانك في الدفعة ادفع العربون {dep} من هنا:\n{pay}\n\nفريق خط']:['Pay the deposit to lock your order — Khatt','Hi {first},\n\nThank you for ordering “{name}”. To lock your place in the drop, please pay the {dep} deposit here:\n{pay}\n\nKhatt'],
   drawing:ar?['رسم اسمك جاهز — خط','مرحبًا {first}،\n\nرسم «{name}» جاهز. راجعه ووافق عليه أو اطلب تعديلًا من هنا:\n{link}\n\nلن نبدأ القطع إلا بعد موافقتك.\n\nفريق خط']:['Your drawing is ready — Khatt','Hi {first},\n\nThe drawing of “{name}” is ready. Please check it, then approve it or ask for a change here:\n{link}\n\nWe only start cutting after you approve.\n\nKhatt'],
   balance:ar?['قطعتك جاهزة — باقي المبلغ','مرحبًا {first}،\n\nقطعتك «{name}» جاهزة للشحن. الباقي {left}، ادفعه من هنا ونشحنها فورًا:\n{pay}\n\nفريق خط']:['Your piece is ready — balance due','Hi {first},\n\nYour piece “{name}” is ready to ship. The balance is {left}; pay it here and we ship right away:\n{pay}\n\nKhatt'],
   ship:ar?['قطعتك في الطريق — خط','مرحبًا {first}،\n\nتم شحن «{name}» مع {carrier}.\nرقم التتبع: {tracking}\nتتبّع الشحنة: https://t.17track.net/ar#nums={tracking}\n\nحسب دولتك قد تطلب شركة الشحن رسوم جمارك عند الاستلام.\n\nنتمنى أن تعجبك.\n\nفريق خط']:['Your piece is on its way — Khatt','Hi {first},\n\n“{name}” has shipped with {carrier}.\nTracking number: {tracking}\nTrack the parcel: https://t.17track.net/en#nums={tracking}\n\nDepending on your country, the courier may ask for import duties on delivery.\n\nWe hope you love it.\n\nKhatt']}[kind];
  const f=s=>s.replace(/\{(\w+)\}/g,(m,k)=>v[k]??m);const tl=v.track?(ar?'\n\nتابع طلبك في أي وقت:\n':'\n\nFollow your order any time:\n')+v.track:'';const nl=(ar?'\n\nرقم الطلب: ':'\n\nOrder number: ')+v.no;return{to:o.email,su:`${f(T[0])} (${v.no})`,body:f(T[1])+nl+tl};
}
window.__mailTpl=mailTpl; // read by the tests; templates hold no secrets
function gmail(kind,o){const m=mailTpl(kind,o);window.open(`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(m.to)}&su=${encodeURIComponent(m.su)}&body=${encodeURIComponent(m.body)}`,'_blank','noopener')}
function renderSheet(){
  const o=cur;if(!o)return;const s=STEP[o.status]??0,canc=o.status==='cancelled';
  $('odT').textContent=o.name_ar||o.name_en||'—';$('odS').textContent=`${ono(o)} · ${ftime(o.created_at)} · ${ST[o.status]||o.status}`;
  const st=(i,title,desc,act)=>`<li class="step ${canc?'':s>i?'done':s===i?'cur':''}"><span class="dot">${s>i&&!canc?'✓':i+1}</span><div><h4>${title}</h4><p>${desc}</p>${!canc&&s===i&&act?`<div class="act">${act}</div>`:''}</div></li>`;
  const wa=(o.phone||'').replace(/\D/g,'');
  const pays=(o.payments||[]).map(p=>`<li><span>${esc(ftime(p.at))} · ${esc(p.method)}${p.ref?' · '+esc(p.ref):''}</span><b>${esc(money(p.amount))}</b></li>`).join('');
  const sugg=Number(o.paid)>0?left(o):Math.min(depOf(total(o)),left(o));
  $('odB').innerHTML=`
  <div class="box"><h3>الفلوس <span class="chip ${left(o)?'s-new':'s-deposit_paid'}">${left(o)?'باقي '+esc(money(left(o))):'اتدفع بالكامل'}</span></h3>
    <dl class="kv"><dt>القطعة</dt><dd>${esc(money(o.price))} — ${esc(METAL_AR[o.metal]||o.metal)}</dd><dt>الشحن</dt><dd>${esc(money(o.shipping))} — ${esc(cn(o.country))}</dd><dt>الإجمالي</dt><dd><b>${esc(money(total(o)))}</b></dd><dt>اتدفع</dt><dd><b>${esc(money(o.paid))}</b></dd><dt>الباقي</dt><dd>${esc(money(left(o)))}</dd></dl>
    ${pays?`<ul class="pays">${pays}</ul>`:'<p class="hint" style="margin:0">لسه مفيش ولا دفعة. لما يوصلك إشعار من PayPal أو InstaPay سجّل المبلغ هنا.</p>'}
    ${!canc&&left(o)>0?`<div class="act"><div class="r2"><input class="in" id="pAmt" type="number" min="0" step="0.01" dir="ltr" value="${sugg}" aria-label="المبلغ"><select class="in" id="pMet" aria-label="طريقة الدفع">${METHODS.map(m=>`<option>${m}</option>`).join('')}</select></div><input class="in" id="pRef" placeholder="رقم العملية (اختياري)" dir="ltr"><div class="r2"><button class="btn" type="button" data-a="pay">سجّل الدفعة</button>${S.depositUrl?`<button class="btn sec" type="button" data-a="mailpay">ابعت لينك الدفع للعميل</button>`:''}</div></div>`:''}
  </div>
  <div class="box"><h3>خطوات الطلب</h3><ol class="steps">
    ${st(0,'الطلب اتسجل','العميل طلب من الموقع.','')}
    ${st(1,'العربون',Number(o.paid)>0?`اتدفع ${esc(money(o.paid))}.`:'سجّل أول دفعة فوق وهتعدّي الخطوة دي لوحدها.','')}
    ${st(2,'رسم الاسم وموافقة العميل',s>2?'العميل وافق على الرسم.':o.status==='changes_requested'?`العميل طلب تعديل: «${esc(o.customer_note||'')}»`:o.status==='drawing_sent'?'الرسم اتبعت — مستنيين العميل يوافق من اللينك.':'ارفع صورة رسم الاسم وابعتهاله يوافق عليها.',
      `${o.drawing_url?`<img class="drw" src="${esc(o.drawing_url)}" alt="رسم الاسم">`:''}<label class="hint">صورة الرسم<input class="in" type="file" id="dFile" accept="image/*"></label><div class="r2">${o.drawing_url?`<button class="btn" type="button" data-a="senddrawing">${o.status==='drawing_sent'?'ابعت الإيميل تاني':'ابعت الرسم للعميل'}</button><button class="btn sec" type="button" data-a="copylink">انسخ لينك الموافقة</button>`:''}</div>`)}
    ${st(3,'التصنيع',o.status==='cutting'?'في التصنيع دلوقتي — لما يخلص اشحنه.':s>3?'اتقطع واتلمّع.':'العميل وافق — ابدأ قطع الاسم.',`<button class="btn" type="button" data-a="cut">بدأ التصنيع</button>`)}
    ${st(4,'الشحن',o.tracking?`${esc(o.carrier)} — <a href="https://t.17track.net/en#nums=${encodeURIComponent(o.tracking)}" target="_blank" rel="noopener" dir="ltr">${esc(o.tracking)}</a>`:'لما القطعة تخلص سجّل شركة الشحن ورقم التتبع.',`${left(o)>0&&S.depositUrl?`<button class="btn sec" type="button" data-a="mailbal">اطلب باقي المبلغ (${esc(money(left(o)))})</button>`:''}<div class="r2"><input class="in" id="shC" placeholder="شركة الشحن (DHL, Aramex…)" value="${esc(o.carrier||'')}"><input class="in" id="shT" placeholder="رقم التتبع" dir="ltr" value="${esc(o.tracking||'')}"></div>${left(o)>0?`<p class="hint" style="margin:0;color:var(--bad)">العميل لسه عليه ${esc(money(left(o)))} — متشحنش قبل ما يدفع.</p><label class="hint" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="shOver">اشحن من غير ما يكمّل الدفع (على مسؤوليتي)</label>`:''}<button class="btn" type="button" data-a="ship">اتشحن — ابعت رقم التتبع للعميل</button>`)}
    ${st(5,'التسليم',o.status==='delivered'?'القطعة وصلت للعميل.':'سجّلها لما العميل يستلم.',`<button class="btn ok" type="button" data-a="deliver">اتسلم للعميل</button>`)}
  </ol></div>
  <div class="box"><h3>العميل</h3><dl class="kv">
    <dt>الاسم</dt><dd>${esc(o.full_name||'—')}</dd>
    <dt>الإيميل</dt><dd dir="ltr" style="text-align:start"><a href="mailto:${esc(o.email)}">${esc(o.email)}</a></dd>
    <dt>التليفون</dt><dd dir="ltr" style="text-align:start">${esc(o.phone||'—')}${wa?` · <a href="https://wa.me/${wa}" target="_blank" rel="noopener">واتساب</a>`:''}</dd>
    <dt>العنوان</dt><dd>${esc(o.address||'')}<br>${esc(o.city||'')}${o.postal_code?' '+esc(o.postal_code):''} — ${esc(cn(o.country))}</dd>
    <dt>القطعة</dt><dd><span style="font-family:Amiri,serif;font-size:20px">${esc(o.name_ar||'—')}</span>${o.name_en?` (${esc(o.name_en)})`:''} · ${esc(FONT_AR[o.font]||o.font)} · ${esc(o.chain)} سم</dd>
    ${o.gift?`<dt>هدية</dt><dd>${esc(o.gift_note||'من غير رسالة')}</dd>`:''}
    <dt>لغة العميل</dt><dd>${esc((K.langs.find(l=>l.c===o.lang)||{}).n||o.lang||'')}</dd>
  </dl><div class="act"><div class="r2"><button class="btn sec" type="button" data-a="copyaddr">انسخ عنوان الشحن</button>${o.view_token?`<button class="btn sec" type="button" data-a="copytrack">انسخ لينك متابعة الطلب</button>`:''}</div></div></div>
  ${(o.history||[]).length?`<div class="box"><h3>اللي حصل</h3><ul class="hist">${[...o.history].reverse().map(h=>`<li><span>${esc(h.e)}</span><time>${esc(ftime(h.at))}</time></li>`).join('')}</ul></div>`:''}
  ${canc?`<button class="btn sec" type="button" data-a="restore">رجّع الطلب</button>`:o.status!=='delivered'?`<button class="btn bad" type="button" data-a="cancel">إلغاء الطلب</button>`:''}`;
}
$('odB').addEventListener('change',async e=>{
  if(e.target.id!=='dFile'||!e.target.files[0])return;const f=e.target.files[0],o=cur;
  if(f.size>8e6)return toast('الصورة أكبر من 8 ميجا.');
  let url;
  if(live){const path=`${o.ref_code}-${Date.now()}.${(f.name.split('.').pop()||'jpg').toLowerCase()}`;
    const up=await sb.storage.from('drawings').upload(path,f,{contentType:f.type,upsert:true});
    if(up.error)return toast('رفع الصورة فشل: '+up.error.message);
    url=sb.storage.from('drawings').getPublicUrl(path).data.publicUrl}
  else url=URL.createObjectURL(f);
  await save({drawing_url:url},'اترفع رسم الاسم');
});
$('odB').addEventListener('click',async e=>{
  const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;const o=cur;
  if(a==='pay'){const amt=Number($('pAmt').value);if(!(amt>0))return toast('اكتب المبلغ.');
    const p={at:new Date().toISOString(),amount:amt,method:$('pMet').value,ref:$('pRef').value.trim()};
    const paid=Math.round(((Number(o.paid)||0)+amt)*100)/100,patch={payments:[...(o.payments||[]),p],paid};
    if(o.status==='new')patch.status='deposit_paid';
    await save(patch,`دفعة ${money(amt)} (${p.method})`)}
  if(a==='mailpay')gmail('pay',o);
  if(a==='mailbal')gmail('balance',o);
  if(a==='senddrawing'||a==='copylink'){
    if(!o.approval_token){const t=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');if(!await save({approval_token:t},'اتعمل لينك موافقة'))return}
    if(a==='copylink'){try{await navigator.clipboard.writeText(mailTpl('drawing',o).body.match(/https?:\/\/\S+/)[0]);toast('اتنسخ لينك الموافقة')}catch(err){toast('النسخ اتمنع')}return}
    gmail('drawing',o);if(o.status!=='drawing_sent')await save({status:'drawing_sent'},'الرسم اتبعت للعميل')}
  if(a==='cut')await save({status:'cutting'},'بدأ التصنيع');
  if(a==='ship'){const c=$('shC').value.trim(),t=$('shT').value.trim();if(!c||!t)return toast('اكتب شركة الشحن ورقم التتبع.');
    if(left(o)>0&&!($('shOver')&&$('shOver').checked))return toast(`مينفعش تشحن — العميل لسه عليه ${money(left(o))}. سجّل الدفعة الأول.`);
    if(await save({status:'shipped',carrier:c,tracking:t},`اتشحن مع ${c} — ${t}`))gmail('ship',cur)}
  if(a==='deliver')await save({status:'delivered'},'اتسلم للعميل');
  if(a==='copytrack'){try{await navigator.clipboard.writeText(trackLink(o));toast('اتنسخ لينك المتابعة')}catch(err){toast('النسخ اتمنع')}}
  if(a==='copyaddr'){try{await navigator.clipboard.writeText([o.full_name,o.address,`${o.city||''} ${o.postal_code||''}`.trim(),cn(o.country),o.phone].filter(Boolean).join('\n'));toast('اتنسخ العنوان')}catch(err){toast('النسخ اتمنع')}}
  if(a==='cancel'){if(e.target.dataset.sure!=='1'){e.target.dataset.sure='1';e.target.textContent='متأكد؟ دوس تاني للإلغاء';return}await save({status:'cancelled'},'الطلب اتلغى')}
  if(a==='restore'){const back=Number(o.paid)>0?'deposit_paid':'new';await save({status:back},'الطلب رجع')}
});

// ---------- notifications ----------
let fresh=[],seen=Number(ls.get('khatt_seen')||0),pollT=null;
const ago=t=>{const d=(Date.now()-new Date(t))/60000;const r=new Intl.RelativeTimeFormat('ar',{numeric:'auto'});return d<60?r.format(-Math.max(1,Math.round(d)),'minute'):d<1440?r.format(-Math.round(d/60),'hour'):r.format(-Math.round(d/1440),'day')};
function renderBell(){
  $('bell').hidden=false;const n=fresh.length;$('bellN').hidden=!n;$('bellN').textContent=n>99?'99+':n;
  document.title=(n?`(${n}) `:'')+'Khatt dashboard';
  $('bellList').innerHTML=n?fresh.map(o=>`<li><button type="button" data-id="${esc(o.id)}"><span class="nm">${esc(o.name_ar||o.name_en||'—')}</span><span>${esc(ono(o))} · ${esc(o.full_name||'')} · ${esc(METAL_AR[o.metal]||o.metal)} · ${esc(S.currency)}${esc(o.price??'')}</span><small>${esc(cn(o.country))} · ${esc(ago(o.created_at))}</small></button></li>`).join(''):'<li class="empty">مفيش طلبات جديدة.</li>';
  $('notifOn').hidden=!('Notification' in window)||Notification.permission!=='default';
}
async function loadFresh(){
  if(!live){fresh=SAMPLE.filter(o=>new Date(o.created_at)>seen);return renderBell()}
  const {data}=await sb.from('reservations').select('id,order_no,created_at,name_ar,name_en,full_name,metal,price,country,email').gt('created_at',new Date(seen).toISOString()).order('created_at',{ascending:false}).limit(50);
  if(data){const had=new Set(fresh.map(o=>o.id));const add=data.filter(o=>!had.has(o.id));fresh=data;if(add.length&&had.size)add.forEach(ping)}
  renderBell();
}
function ping(o){
  $('bell').classList.remove('ring');void $('bell').offsetWidth;$('bell').classList.add('ring');
  try{const a=new (window.AudioContext||window.webkitAudioContext)(),g=a.createGain();g.connect(a.destination);[880,1320].forEach((f,i)=>{const s=a.createOscillator();s.frequency.value=f;s.connect(g);g.gain.setValueAtTime(.12,a.currentTime+i*.16);s.start(a.currentTime+i*.16);s.stop(a.currentTime+i*.16+.14)})}catch(e){}
  try{if('Notification' in window&&Notification.permission==='granted'&&document.hidden)new Notification('طلب جديد — Khatt',{body:`${o.name_ar||o.name_en||''} · ${METAL_AR[o.metal]||''} · ${cn(o.country)}`,icon:'favicon.svg'})}catch(e){}
}
function startBell(){
  loadFresh();
  if(live){
    sb.channel('new-orders').on('postgres_changes',{event:'INSERT',schema:'public',table:'reservations'},p=>{const o=p.new;if(fresh.some(x=>x.id===o.id))return;fresh.unshift(o);renderBell();ping(o);if(orders.length){orders.unshift(Object.assign({payments:[],history:[],paid:0},o));renderOrders()}}).subscribe();
    pollT=setInterval(loadFresh,60000); // backup in case realtime drops
  }
}
function bellOpen(o){$('bellP').hidden=!o;$('bell').setAttribute('aria-expanded',String(o))}
$('bell').addEventListener('click',()=>bellOpen($('bellP').hidden));
document.addEventListener('click',e=>{if(!e.target.closest('.bw'))bellOpen(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')bellOpen(false)});
$('bellAll').addEventListener('click',()=>{seen=Date.now();ls.set('khatt_seen',String(seen));fresh=[];renderBell()});
$('notifOn').addEventListener('click',async()=>{try{await Notification.requestPermission()}catch(e){}renderBell()});
$('bellList').addEventListener('click',async e=>{const b=e.target.closest('[data-id]');if(!b)return;bellOpen(false);
  document.querySelector('.tab[data-v=orders]').click();await loadOrders();openOrder(b.dataset.id)});

// ---------- tabs ----------
document.querySelector('.tabs').addEventListener('click',e=>{const v=e.target.dataset.v;if(!v)return;
  document.querySelectorAll('.tab').forEach(t=>t.setAttribute('aria-selected',t.dataset.v===v));
  document.querySelectorAll('.view').forEach(s=>s.hidden=s.id!=='v-'+v);
  if(v==='orders')loadOrders();if(v==='settings')renderSettings()});

// ---------- boot ----------
let started=false;
async function start(){
  if(started)return;started=true;
  $('app').hidden=false;$('login').hidden=true;
  if(live){$('logout').hidden=false;
    const [c,s]=await Promise.all([sb.from('site_content').select('lang,data'),sb.from('site_settings').select('data').eq('id',1).maybeSingle()]);
    saved={};(c.data||[]).forEach(r=>saved[r.lang]=r.data||{});
    if(s.data&&s.data.data)S=Object.assign(S,s.data.data,{prices:Object.assign({},S.prices,s.data.data.prices||{}),shipping:Object.assign({},S.shipping,s.data.data.shipping||{})});
  }else{const d=loadDemo();saved=d.t||{};if(d.settings)S=Object.assign(S,d.settings)}
  renderContent();startBell();
}
async function boot(){
  if(!live){$('mode').textContent='وضع التجربة';return start()}
  $('demoBar').hidden=true;$('mode').textContent='متصل';
  await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)});
  sb=window.supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_ANON_KEY);
  sb.auth.onAuthStateChange((ev,session)=>{if(session)setTimeout(gate,0)}); // no awaits inside the auth callback
  if(/error_code=otp_expired/.test(location.hash)){$('lgMsg').textContent='اللينك ده اتستخدم قبل كده أو انتهى — اطلب لينك جديد.';history.replaceState(null,'',location.pathname)}
  const {data}=await sb.auth.getSession();
  if(data.session)gate();else $('login').hidden=false;
}
$('login').addEventListener('submit',async e=>{e.preventDefault();$('lgMsg').textContent='';
  const mail=$('lgMail').value.trim();if(!/^\S+@\S+\.\S+$/.test(mail)){$('lgMsg').textContent='اكتب إيميلك.';return}
  $('lgBtn').disabled=true;
  const {error}=await sb.auth.signInWithOtp({email:mail,options:{shouldCreateUser:false,emailRedirectTo:location.origin+location.pathname}});
  $('lgBtn').disabled=false;
  if(error){$('lgMsg').style.color='var(--bad)';$('lgMsg').textContent=error.status===429?'اتبعت لينكات كتير الساعة دي (الحد المجاني إيميلين في الساعة) — استخدم آخر لينك وصلك، أو جرّب بعد شوية.':'الإيميل ده مش مسجّل كأدمن.';return}
  $('lgMsg').style.color='var(--ok)';$('lgMsg').textContent='بعتنا اللينك — افتح الإيميل من نفس الجهاز واضغط عليه.'});
$('logout').addEventListener('click',async()=>{await sb.auth.signOut();location.reload()});

// ---------- second factor (authenticator app, TOTP) ----------
// After the magic link the session is aal1. With a verified factor we ask for the 6-digit code (aal2).
// Without one we show the enrolment QR. The database asks for aal2 only after the owner has enrolled
// (migrations/2026-12-09-hardening-admin-aal2.sql); until then "later" still opens the dashboard.
let gating=false,mfaFactor=null;
async function gate(){
  if(started||gating)return;gating=true;
  try{
    const {data:aal}=await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if(aal&&aal.currentLevel==='aal2')return start();
    const {data:f,error}=await sb.auth.mfa.listFactors();
    if(error)throw error;
    const ok=(f.totp||[]).filter(x=>x.status==='verified');
    $('login').hidden=true;$('mfa').hidden=false;$('mfaMsg').textContent='';$('mfaCode').value='';
    if(ok.length){mfaFactor=ok[0].id;$('mfaAsk').hidden=false;$('mfaEnrol').hidden=true;$('mfaLater').hidden=true;$('mfaH').textContent='اكتب كود التطبيق'}
    else await enrol((f.all||[]).filter(x=>x.factor_type==='totp'&&x.status!=='verified'));
    $('mfaCode').focus();
  }catch(e){$('mfa').hidden=false;$('mfaLater').hidden=false;$('mfaMsg').textContent='مقدرتش أجهّز تطبيق المصادقة: '+(e.message||e)}
  finally{gating=false}
}
async function enrol(stale){
  for(const x of stale)await sb.auth.mfa.unenroll({factorId:x.id}); // a QR that was never confirmed
  const {data,error}=await sb.auth.mfa.enroll({factorType:'totp',friendlyName:'Khatt '+new Date().toISOString().slice(0,16)});
  if(error)throw error;
  mfaFactor=data.id;$('mfaQr').src=data.totp.qr_code;$('mfaSecret').textContent=data.totp.secret;
  $('mfaEnrol').hidden=false;$('mfaAsk').hidden=true;$('mfaLater').hidden=false;$('mfaH').textContent='فعّل تطبيق المصادقة';
}
$('mfa').addEventListener('submit',async e=>{e.preventDefault();
  const code=$('mfaCode').value.replace(/\s/g,'');if(!/^\d{6}$/.test(code)){$('mfaMsg').textContent='اكتب الرقم اللي من 6 أرقام.';return}
  $('mfaBtn').disabled=true;
  const {error}=await sb.auth.mfa.challengeAndVerify({factorId:mfaFactor,code});
  $('mfaBtn').disabled=false;
  if(error){$('mfaMsg').textContent='الكود غلط أو انتهى — استنى الرقم الجديد في التطبيق وجرّب تاني.';$('mfaCode').select();return}
  $('mfa').hidden=true;gate();
});
$('mfaLater').addEventListener('click',()=>{$('mfa').hidden=true;start()});
$('mfaOut').addEventListener('click',async()=>{await sb.auth.signOut();location.reload()});
boot().catch(()=>{$('demoBar').hidden=false;$('demoBar').textContent='مقدرتش أتصل بـ Supabase — راجع الرابط والمفتاح في content.js.'});
}
