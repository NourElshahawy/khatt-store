/* Site header and footer on the tracking and approval pages. build.py writes them in English;
   localize() switches their texts and links to the page's language. Language links keep the order link (o, t). */
window.KhattChrome={
  localize(L){
    const K=window.KHATT,T=K.t[L]||K.t.en,E=K.t.en,home=L==='en'?'/':'/'+L;
    document.querySelectorAll('.nav [data-t],.foot [data-t]').forEach(el=>{const v=T[el.dataset.t]||E[el.dataset.t];if(v)el.textContent=v});
    document.querySelectorAll('.nav a[data-home],.foot a[data-home]').forEach(a=>a.setAttribute('href',home+a.dataset.home));
    document.querySelectorAll('.foot a[data-g]').forEach(a=>a.setAttribute('href',(L==='en'?'':'/'+L)+'/'+a.dataset.g));
    document.querySelectorAll('a[data-t=navTrack]').forEach(a=>a.setAttribute('href',L==='en'?'/track':'/track?lang='+L));
    const q=new URLSearchParams(location.search);
    document.querySelectorAll('.flang a[data-lang]').forEach(a=>{
      q.set('lang',a.dataset.lang);a.setAttribute('href','?'+q);
      a.dataset.lang===L?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current');
    });
  },
  // the language the visitor chose (?lang, then the store's saved choice), or '' if none
  chosen(ok){
    const q=new URLSearchParams(location.search).get('lang');if(q&&ok(q))return q;
    let s='';try{s=localStorage.getItem('khatt_lang')||''}catch(e){}
    return ok(s)?s:'';
  }
};
