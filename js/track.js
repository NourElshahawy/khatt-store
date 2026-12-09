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
async function boot(){
  setLang((navigator.language||'en').slice(0,2));
  if(!o||!tk)return msg(t('bad'));
  await new Promise((r,j)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js';s.onload=r;s.onerror=j;document.head.appendChild(s)});
  const sb=window.supabase.createClient(K.config.SUPABASE_URL,K.config.SUPABASE_ANON_KEY);
  const [r,s]=await Promise.all([sb.rpc('get_order',{ref:o,tok:tk}),sb.from('site_settings').select('data').eq('id',1).maybeSingle()]);
  if(s.data&&s.data.data)S=Object.assign(S,s.data.data);
  if(r.error)return msg(t('err'));
  if(!r.data)return msg(t('bad'));
  setLang(r.data.lang||L);show(r.data);
}
boot().catch(()=>msg(t('err')));
}
