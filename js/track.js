{
const T={
en:{h:"Your order",st:["Order received","Deposit paid","Drawing approved","Being made by hand","On its way","Delivered"],paid:"Paid",due:"Remaining",ship:"Shipping",total:"Total",trk:"Track the parcel",appr:"Your drawing is waiting — approve it",pay:"Pay the remaining amount",bad:"This link isn't valid. Reply to our email and we'll help you.",err:"Couldn't load your order. Check your connection and try again.",placed:"Ordered on {d}",cancel:"This order was cancelled."},
ar:{h:"طلبك",st:["تم استلام الطلب","تم دفع العربون","تمت الموافقة على الرسم","قيد الصنع اليدوي","في الطريق إليك","تم التسليم"],paid:"المدفوع",due:"المتبقي",ship:"الشحن",total:"الإجمالي",trk:"تتبّع الشحنة",appr:"رسمك في انتظارك — وافق عليه",pay:"ادفع المبلغ المتبقي",bad:"هذا الرابط غير صالح. رُدّ على رسالتنا وسنساعدك.",err:"تعذّر تحميل طلبك. تحقق من الاتصال وحاول مرة أخرى.",placed:"تاريخ الطلب {d}",cancel:"تم إلغاء هذا الطلب."},
fr:{h:"Votre commande",st:["Commande reçue","Acompte réglé","Dessin validé","Fabrication à la main","En route","Livrée"],paid:"Payé",due:"Reste à payer",ship:"Livraison",total:"Total",trk:"Suivre le colis",appr:"Votre dessin vous attend — validez-le",pay:"Payer le solde",bad:"Ce lien n'est pas valide. Répondez à notre e-mail et nous vous aiderons.",err:"Impossible de charger votre commande. Vérifiez votre connexion et réessayez.",placed:"Commandé le {d}",cancel:"Cette commande a été annulée."},
es:{h:"Tu pedido",st:["Pedido recibido","Depósito pagado","Dibujo aprobado","Hecho a mano","En camino","Entregado"],paid:"Pagado",due:"Pendiente",ship:"Envío",total:"Total",trk:"Seguir el paquete",appr:"Tu dibujo te espera: apruébalo",pay:"Pagar el resto",bad:"Este enlace no es válido. Responde a nuestro correo y te ayudamos.",err:"No se pudo cargar tu pedido. Revisa tu conexión e inténtalo de nuevo.",placed:"Pedido el {d}",cancel:"Este pedido fue cancelado."},
de:{h:"Deine Bestellung",st:["Bestellung erhalten","Anzahlung bezahlt","Zeichnung freigegeben","Wird von Hand gefertigt","Unterwegs","Zugestellt"],paid:"Bezahlt",due:"Offen",ship:"Versand",total:"Gesamt",trk:"Paket verfolgen",appr:"Deine Zeichnung wartet — gib sie frei",pay:"Restbetrag bezahlen",bad:"Dieser Link ist nicht gültig. Antworte auf unsere E-Mail, wir helfen dir.",err:"Deine Bestellung konnte nicht geladen werden. Prüfe deine Verbindung und versuch es erneut.",placed:"Bestellt am {d}",cancel:"Diese Bestellung wurde storniert."},
tr:{h:"Siparişin",st:["Sipariş alındı","Kapora ödendi","Çizim onaylandı","Elde yapılıyor","Yolda","Teslim edildi"],paid:"Ödenen",due:"Kalan",ship:"Kargo",total:"Toplam",trk:"Kargoyu takip et",appr:"Çizimin seni bekliyor — onayla",pay:"Kalanı öde",bad:"Bu bağlantı geçerli değil. E-postamıza yanıt ver, yardımcı olalım.",err:"Siparişin yüklenemedi. Bağlantını kontrol edip tekrar dene.",placed:"Sipariş tarihi {d}",cancel:"Bu sipariş iptal edildi."},
id:{h:"Pesananmu",st:["Pesanan diterima","Uang muka dibayar","Gambar disetujui","Sedang dibuat tangan","Dalam perjalanan","Terkirim"],paid:"Dibayar",due:"Sisa",ship:"Ongkir",total:"Total",trk:"Lacak paket",appr:"Gambarmu menunggu — setujui",pay:"Bayar sisanya",bad:"Tautan ini tidak berlaku. Balas email kami dan kami akan membantu.",err:"Pesananmu gagal dimuat. Periksa koneksi lalu coba lagi.",placed:"Dipesan {d}",cancel:"Pesanan ini dibatalkan."},
ms:{h:"Pesanan anda",st:["Pesanan diterima","Deposit dibayar","Lukisan diluluskan","Sedang dibuat dengan tangan","Dalam perjalanan","Telah dihantar"],paid:"Dibayar",due:"Baki",ship:"Penghantaran",total:"Jumlah",trk:"Jejak bungkusan",appr:"Lukisan anda sedang menunggu — luluskan",pay:"Bayar baki",bad:"Pautan ini tidak sah. Balas e-mel kami dan kami akan membantu.",err:"Pesanan anda tidak dapat dimuatkan. Semak sambungan dan cuba lagi.",placed:"Dipesan pada {d}",cancel:"Pesanan ini telah dibatalkan."},
ur:{h:"آپ کا آرڈر",st:["آرڈر موصول ہوا","ایڈوانس ادا ہو گیا","ڈیزائن منظور ہو گیا","ہاتھ سے بن رہا ہے","راستے میں ہے","پہنچ گیا"],paid:"ادا شدہ",due:"باقی",ship:"شپنگ",total:"کل",trk:"پارسل ٹریک کریں",appr:"آپ کا ڈیزائن انتظار میں ہے — منظور کریں",pay:"باقی رقم ادا کریں",bad:"یہ لنک درست نہیں۔ ہماری ای میل کا جواب دیں، ہم مدد کریں گے۔",err:"آپ کا آرڈر لوڈ نہیں ہو سکا۔ انٹرنیٹ چیک کر کے دوبارہ کوشش کریں۔",placed:"آرڈر کی تاریخ {d}",cancel:"یہ آرڈر منسوخ کر دیا گیا۔"},
nl:{h:"Je bestelling",st:["Bestelling ontvangen","Aanbetaling betaald","Tekening goedgekeurd","Wordt met de hand gemaakt","Onderweg","Bezorgd"],paid:"Betaald",due:"Nog te betalen",ship:"Verzending",total:"Totaal",trk:"Pakket volgen",appr:"Je tekening wacht — keur hem goed",pay:"Restbedrag betalen",bad:"Deze link is niet geldig. Beantwoord onze e-mail en we helpen je.",err:"Je bestelling kon niet worden geladen. Controleer je verbinding en probeer het opnieuw.",placed:"Besteld op {d}",cancel:"Deze bestelling is geannuleerd."}};
// The lookup form (/track without a link): order number + email, checked by /api/track.
const LK={
en:{h:"Find your order",p:"Enter your order number and the email you ordered with. We'll take you to your order page.",no:"Order number",mail:"Email",btn:"Find my order",busy:"Looking…",nf:"We couldn't find an order with those details. Check the number and email and try again.",rate:"Too many tries. Please wait an hour and try again."},
ar:{h:"ابحث عن طلبك",p:"أدخل رقم الطلب والبريد الإلكتروني الذي طلبت به، وسننقلك إلى صفحة طلبك.",no:"رقم الطلب",mail:"البريد الإلكتروني",btn:"ابحث عن طلبي",busy:"جارٍ البحث…",nf:"لم نجد طلبًا بهذه البيانات. تحقق من الرقم والبريد وحاول مرة أخرى.",rate:"محاولات كثيرة. انتظر ساعة ثم حاول مرة أخرى."},
fr:{h:"Retrouver votre commande",p:"Saisissez votre numéro de commande et l'e-mail utilisé pour commander. Nous vous mènerons à votre commande.",no:"Numéro de commande",mail:"E-mail",btn:"Retrouver ma commande",busy:"Recherche…",nf:"Aucune commande ne correspond à ces informations. Vérifiez le numéro et l'e-mail, puis réessayez.",rate:"Trop d'essais. Patientez une heure puis réessayez."},
es:{h:"Encuentra tu pedido",p:"Escribe tu número de pedido y el correo con el que pediste. Te llevaremos a tu pedido.",no:"Número de pedido",mail:"Correo electrónico",btn:"Buscar mi pedido",busy:"Buscando…",nf:"No encontramos un pedido con esos datos. Revisa el número y el correo e inténtalo de nuevo.",rate:"Demasiados intentos. Espera una hora e inténtalo de nuevo."},
de:{h:"Bestellung finden",p:"Gib deine Bestellnummer und die E-Mail-Adresse ein, mit der du bestellt hast. Wir bringen dich zu deiner Bestellung.",no:"Bestellnummer",mail:"E-Mail",btn:"Bestellung finden",busy:"Suche…",nf:"Wir haben keine Bestellung mit diesen Angaben gefunden. Prüfe Nummer und E-Mail und versuch es erneut.",rate:"Zu viele Versuche. Bitte warte eine Stunde und versuch es dann erneut."},
tr:{h:"Siparişini bul",p:"Sipariş numaranı ve sipariş verirken kullandığın e-postayı yaz. Seni sipariş sayfana götürelim.",no:"Sipariş numarası",mail:"E-posta",btn:"Siparişimi bul",busy:"Aranıyor…",nf:"Bu bilgilerle bir sipariş bulamadık. Numarayı ve e-postayı kontrol edip tekrar dene.",rate:"Çok fazla deneme. Lütfen bir saat bekleyip tekrar dene."},
id:{h:"Cari pesananmu",p:"Masukkan nomor pesanan dan email yang kamu pakai saat memesan. Kami akan membawamu ke halaman pesanan.",no:"Nomor pesanan",mail:"Email",btn:"Cari pesanan saya",busy:"Mencari…",nf:"Kami tidak menemukan pesanan dengan data itu. Periksa nomor dan email lalu coba lagi.",rate:"Terlalu banyak percobaan. Tunggu satu jam lalu coba lagi."},
ms:{h:"Cari pesanan anda",p:"Masukkan nombor pesanan dan e-mel yang anda gunakan semasa memesan. Kami akan membawa anda ke halaman pesanan.",no:"Nombor pesanan",mail:"E-mel",btn:"Cari pesanan saya",busy:"Mencari…",nf:"Kami tidak menemui pesanan dengan butiran itu. Semak nombor dan e-mel, kemudian cuba lagi.",rate:"Terlalu banyak cubaan. Sila tunggu sejam dan cuba lagi."},
ur:{h:"اپنا آرڈر تلاش کریں",p:"اپنا آرڈر نمبر اور وہ ای میل درج کریں جس سے آپ نے آرڈر کیا تھا۔ ہم آپ کو آپ کے آرڈر کے صفحے پر لے جائیں گے۔",no:"آرڈر نمبر",mail:"ای میل",btn:"میرا آرڈر تلاش کریں",busy:"تلاش جاری ہے…",nf:"ان تفصیلات کے ساتھ کوئی آرڈر نہیں ملا۔ نمبر اور ای میل چیک کر کے دوبارہ کوشش کریں۔",rate:"بہت زیادہ کوششیں۔ ایک گھنٹہ انتظار کر کے دوبارہ کوشش کریں۔"},
nl:{h:"Je bestelling zoeken",p:"Vul je bestelnummer in en het e-mailadres waarmee je bestelde. We brengen je naar je bestelling.",no:"Bestelnummer",mail:"E-mail",btn:"Mijn bestelling zoeken",busy:"Zoeken…",nf:"We vonden geen bestelling met deze gegevens. Controleer het nummer en het e-mailadres en probeer het opnieuw.",rate:"Te veel pogingen. Wacht een uur en probeer het opnieuw."}};
const lk=k=>(LK[L]||LK.en)[k];
function lookup(note){
  document.title=lk('h')+' — Khatt';
  $('card').innerHTML=`<h1></h1><p class="mute" id="lkNote" hidden></p><p class="mute" id="lkP"></p>
  <form id="lk" class="lk" novalidate><label for="lkNo"></label><input id="lkNo" name="order_no" dir="ltr" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" placeholder="KH-0001" required>
  <label for="lkMail"></label><input id="lkMail" name="email" type="email" dir="ltr" autocomplete="email" maxlength="254" required>
  <p class="lkErr" id="lkErr" role="alert"></p><button class="btn" id="lkBtn" type="submit"></button></form>`;
  $('card').querySelector('h1').textContent=lk('h');$('lkP').textContent=lk('p');
  if(note){$('lkNote').textContent=note;$('lkNote').hidden=false}
  $('lk').querySelector('[for=lkNo]').textContent=lk('no');$('lk').querySelector('[for=lkMail]').textContent=lk('mail');$('lkBtn').textContent=lk('btn');
  $('lk').addEventListener('submit',async e=>{
    e.preventDefault();
    const no=$('lkNo').value.trim(),mail=$('lkMail').value.trim(),err=$('lkErr'),btn=$('lkBtn');
    err.textContent='';
    if(!no||!mail){err.textContent=lk('nf');(no?$('lkMail'):$('lkNo')).focus();return}
    btn.disabled=true;btn.textContent=lk('busy');
    try{
      const r=await fetch('/api/track',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({order_no:no,email:mail})});
      const d=await r.json().catch(()=>({}));
      if(r.ok&&typeof d.url==='string'&&d.url.startsWith('/track?')){location.replace(d.url);return}
      err.textContent=r.status===404?lk('nf'):r.status===429?lk('rate'):t('err');
    }catch(x){err.textContent=t('err')}
    btn.disabled=false;btn.textContent=lk('btn');
  });
}
const STEP={new:1,deposit_paid:2,drawing_sent:2,changes_requested:2,approved:3,cutting:3,shipped:4,delivered:6};
const K=window.KHATT,$=id=>document.getElementById(id),qs=new URLSearchParams(location.search),o=qs.get('o')||'',tk=qs.get('t')||'';
let L='en',S=Object.assign({},K.settings);
const t=k=>(T[L]||T.en)[k];
const money=v=>S.currency+Math.round((Number(v)||0)*100)/100;
function setLang(l){L=T[l]?l:'en';const rtl=!!(K.langs.find(x=>x.c===L)||{}).rtl;document.documentElement.lang=L;document.documentElement.dir=rtl?'rtl':'ltr';document.title=t('h')+' — Khatt'}
function msg(text){$('card').innerHTML='<p></p>';$('card').firstChild.textContent=text}
function root(){return (S.site||location.origin+location.pathname.replace(/\/[^/]*$/,'')).replace(/\/$/,'')}
function show(d){
  const cur=STEP[d.status]??0,total=(Number(d.price)||0)+(Number(d.shipping)||0),due=Math.max(0,total-(Number(d.paid)||0));
  const metal=(K.t[L]||K.t.en)['m_'+d.metal]||d.metal;
  let when='';try{when=new Date(d.created_at).toLocaleDateString(L,{day:'numeric',month:'long',year:'numeric'})}catch(e){}
  $('card').innerHTML=`<h1></h1><div><div class="nm" id="nm"></div><p class="mute" id="meta"></p><p class="mute" id="when"></p></div>
  <ol class="steps" id="steps"></ol>
  <dl class="money"><dt id="lT"></dt><dd id="vT"></dd><dt id="lP"></dt><dd id="vP"></dd><dt id="lD"></dt><dd id="due"></dd></dl>
  <div id="acts" style="display:grid;gap:10px"></div>`;
  $('card').querySelector('h1').textContent=t('h');
  $('nm').textContent=d.name_ar||d.name_en||'';$('meta').textContent=`${d.order_no?'KH-'+String(d.order_no).padStart(4,'0')+' · ':''}${metal} · ${d.chain} cm`;$('when').textContent=t('placed').replace('{d}',when);
  if(d.status==='cancelled'){$('steps').outerHTML='<p class="mute" id="steps"></p>';$('steps').textContent=t('cancel')}
  else $('steps').innerHTML=t('st').map((s,i)=>`<li class="step ${i<cur||d.status==='delivered'?'done':i===cur?'cur':''}"><span class="dot">${i<cur||d.status==='delivered'?'✓':i+1}</span><b></b></li>`).join('');
  $('steps').querySelectorAll('b').forEach((b,i)=>b.textContent=t('st')[i]);
  $('lT').textContent=`${t('total')} (${t('ship')} ${money(d.shipping)})`;$('vT').textContent=money(total);
  $('lP').textContent=t('paid');$('vP').textContent=money(d.paid);$('lD').textContent=t('due');$('due').textContent=money(due);
  const payNow=Number(d.paid)>0?due:Math.min(due,Math.ceil(total*(Number(S.depositPct)||50)/100));
  const payLink=(u,a)=>/paypal\.me\/[^/?#]+\/?$/i.test(u)?u.replace(/\/?$/,'/'+a+(S.currency==='$'?'USD':'')):u;
  const acts=[];
  if(d.approval_token)acts.push(`<a class="btn" id="approveBtn" href="${root()}/approve?o=${encodeURIComponent(d.ref_code)}&t=${encodeURIComponent(d.approval_token)}"></a>`);
  if(d.tracking)acts.push(`<a class="btn" id="trk" target="_blank" rel="noopener" href="https://t.17track.net/en#nums=${encodeURIComponent(d.tracking)}"></a><p class="mute" id="trkTxt"></p>`);
  if(due>0&&S.depositUrl&&d.status!=='cancelled')acts.push(`<a class="btn sec" id="payBtn" target="_blank" rel="noopener" href="${encodeURI(payLink(S.depositUrl,payNow))}"></a>`);
  $('acts').innerHTML=acts.join('');
  if($('approveBtn'))$('approveBtn').textContent=t('appr');
  if($('trk')){$('trk').textContent=t('trk');$('trkTxt').textContent=`${d.carrier||''} · ${d.tracking}`}
  if($('payBtn'))$('payBtn').textContent=`${t('pay')} (${money(payNow)})`;
}
function firstLang(){
  let saved='';try{saved=localStorage.getItem('khatt_lang')||''}catch(e){}
  for(const c of [qs.get('lang'),saved,...(navigator.languages||[navigator.language||'en'])])if(c&&T[c.slice(0,2).toLowerCase()])return c.slice(0,2).toLowerCase();
  return 'en';
}
async function boot(){
  setLang(firstLang());
  if(!o&&!tk)return lookup();
  if(!o||!tk)return lookup(t('bad'));
  await new Promise((r,j)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js';s.onload=r;s.onerror=j;document.head.appendChild(s)});
  const sb=window.supabase.createClient(K.config.SUPABASE_URL,K.config.SUPABASE_ANON_KEY);
  const [r,s]=await Promise.all([sb.rpc('get_order',{ref:o,tok:tk}),sb.from('site_settings').select('data').eq('id',1).maybeSingle()]);
  if(s.data&&s.data.data)S=Object.assign(S,s.data.data);
  if(r.error)return msg(t('err'));
  if(!r.data)return lookup(t('bad'));
  setLang(r.data.lang||L);show(r.data);
}
boot().catch(()=>msg(t('err')));
}
