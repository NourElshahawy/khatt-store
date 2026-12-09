/* The live pendant: a name cut from metal, hanging on a cable chain over suede.
   Shared by the store (live preview), the tracking page and the approval page (the ordered name).
   Needs the preview SVG (#svg with #chains, #pm, #plate, #rL, #rR, #tx) and the defs (#g-silver, #g-gold, #metal),
   which build.py copies from index.html into track.html and approve.html. */
window.KhattPendant=(()=>{
const FONTS=[{id:'ruqaa',en:'Ruqaa',ar:'رقعة',f:'"Aref Ruqaa"',w:700},{id:'kufi',en:'Kufi',ar:'كوفي',f:'"Reem Kufi"',w:600},{id:'naskh',en:'Naskh',ar:'نسخ',f:'Amiri',w:700},{id:'bold',en:'Bold',ar:'عريض',f:'Lalezar',w:400}];
const METALS=[{id:'silver',g:'g-silver'},{id:'gold',g:'g-gold'}];
const $=id=>document.getElementById(id);
const stops=g=>[...$(g).children].map(s=>s.getAttribute('stop-color'));
const SVGNS='http://www.w3.org/2000/svg';

// realistic cable chain: individual oval links laid along the curve, alternating flat / edge-on
function chainPath(d,id){
  const g=stops(id),hi=g[0],mid=g[Math.floor(g.length/2)],lo=g[g.length-2]||mid;
  const p=document.createElementNS(SVGNS,'path');p.setAttribute('d',d);$('svg').appendChild(p);
  const L=p.getTotalLength(),step=5.2;let out='';
  for(let l=0,i=0;l<L;l+=step,i++){
    const a=p.getPointAtLength(l),b=p.getPointAtLength(Math.min(L,l+.5)),ang=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
    const flat=i%2===0,rx=3.6,ry=flat?2.1:.85;
    out+=`<g transform="translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${ang.toFixed(1)})"><ellipse rx="${rx}" ry="${ry}" fill="none" stroke="#1a0508" stroke-opacity=".35" stroke-width="1.5" transform="translate(.6 1.2)"/><ellipse rx="${rx}" ry="${ry}" fill="none" stroke="${flat?mid:lo}" stroke-width="1.25"/>${flat?`<path d="M${-rx*.55},${-ry*.85} A${rx},${ry} 0 0 1 ${rx*.55},${-ry*.85}" fill="none" stroke="${hi}" stroke-width=".8" stroke-linecap="round"/>`:''}</g>`;
  }
  p.remove();return out}

// Scale and move the pendant (letters, bar, rings) so its ink fits the part of the card that is visible.
// The SVG box of a text is the font's whole line box (Amiri reaches far below the letters), so measure the ink on a canvas.
const inkCtx=document.createElement('canvas').getContext('2d');
function fitPend(f,name,fs,bar,rings,ry){
  const pm=$('pm');pm.removeAttribute('transform');
  inkCtx.font=`${f.w} ${fs}px ${f.f}`;inkCtx.textAlign='center';inkCtx.direction=/[؀-ۿ]/.test(name)?'rtl':'ltr';
  const k0=inkCtx.measureText(name),pad=fs*.0225+6;
  let x0=300-k0.actualBoundingBoxLeft-pad,x1=300+k0.actualBoundingBoxRight+pad,y0=330-k0.actualBoundingBoxAscent-pad,y1=330+k0.actualBoundingBoxDescent+pad;
  x0=Math.min(x0,rings[0]-12);x1=Math.max(x1,rings[1]+12);y0=Math.min(y0,ry-12);y1=Math.max(y1,ry+12);
  if(bar){y0=Math.min(y0,bar.y-2);y1=Math.max(y1,bar.y+bar.h+2)}
  // visible part of the 600x262 viewBox (preserveAspectRatio slice, centred on 300,261)
  const r=$('svg').getBoundingClientRect(),W=r.width||600,H=r.height||262,sc=Math.max(W/600,H/262),vw=W/sc,vh=H/sc,vy=261-vh/2;
  const k=Math.min(1,vw*.84/(x1-x0),vh*.66/(y1-y0)),cx=(x0+x1)/2,cy=(y0+y1)/2,tx=300,ty=vy+vh*.54;
  pm.setAttribute('transform',`translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${k.toFixed(4)}) translate(${(-cx).toFixed(1)} ${(-cy).toFixed(1)})`);
  return p=>[tx+k*(p[0]-cx),ty+k*(p[1]-cy)];
}

// f: an entry of FONTS, m: an entry of METALS
function draw(name,f,m){
  const t=$('tx');
  t.textContent=name;t.style.fontFamily=f.f;t.style.fontWeight=f.w;t.setAttribute('fill',`url(#${m.g})`);t.setAttribute('stroke',`url(#${m.g})`);
  let fs=124;t.setAttribute('font-size',fs);let b=t.getBBox();
  if(b.width>440){fs=Math.max(48,fs*440/b.width);t.setAttribute('font-size',fs);b=t.getBBox()}
  t.setAttribute('stroke-width',(fs*.045).toFixed(1)); // a cut pendant is a solid plate: thicken thin hairlines like a jeweller does
  // letters that do not join to the next one leave loose pieces; a real pendant is one piece, so add a thin base bar like jewellers do
  const loose=/[اأإآدذرزوؤة ]/.test(name.slice(0,-1))||!/[؀-ۿ]/.test(name),bar=$('plate');
  const bh=Math.max(4,fs*.06),by=330-fs*.02-bh/2;
  loose?bar.removeAttribute('hidden'):bar.setAttribute('hidden','');if(loose){bar.setAttribute('x',b.x+fs*.04);bar.setAttribute('width',Math.max(0,b.width-fs*.08));bar.setAttribute('y',by);bar.setAttribute('height',bh);bar.setAttribute('fill',`url(#${m.g})`)}
  const y=loose?by+bh/2:b.y+b.height*.4,xl=(loose?b.x+fs*.04:b.x)-7,xr=(loose?b.x+b.width-fs*.04:b.x+b.width)+7,s=`url(#${m.g})`;
  ['rL','rR'].forEach((id,i)=>{$(id).setAttribute('cx',i?xr:xl);$(id).setAttribute('cy',y);$(id).setAttribute('stroke',s)});
  const at=fitPend(f,name,fs,loose&&{y:by,h:bh},[xl,xr],y),[L,Y]=at([xl,y]),[R]=at([xr,y]);
  $('chains').innerHTML=chainPath(`M48,-10 C70,${Math.min(140,Y-60)} ${L-90},${Y-50} ${L-7},${Y-2}`,m.g)+chainPath(`M552,-10 C530,${Math.min(140,Y-60)} ${R+90},${Y-50} ${R+7},${Y-2}`,m.g);
}

// redraw when the card changes size (breakpoints change its shape, and with it the visible part)
function watch(el,redraw){let q=0,w0='';new ResizeObserver(([e])=>{const w=Math.round(e.contentRect.width)+'x'+Math.round(e.contentRect.height);if(w===w0)return;w0=w;cancelAnimationFrame(q);q=requestAnimationFrame(redraw)}).observe(el)}

return {FONTS,METALS,draw,watch,stops};
})();
