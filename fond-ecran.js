/* BioStudy : thème « Image » (fond d'écran choisi par l'utilisateur, derrière le verre).
   Partagé par BioConvert, BioChem, BioMicro, BioDilu, BioBand. À charger dans <head>, juste après le script de thème de l'outil.
   Contrat avec l'outil :
   - le bouton thème de l'outil fait Sombre → Clair → Image → Sombre (clé bsWall) et pose html[data-wall="1"] + data-theme="dark" ;
   - la page a #bc (son ::before sert de fond) et un conteneur .tools qui contient #themeBtn.
   Clés (localStorage) : bsWall, bsWallImg, bsWallVid (ou bsWallImg:<Outil>, bsWallVid:<Outil> si bsWallOwn:<Outil> = 1), bsWallBlur, bsWallGlass. */
(()=>{'use strict';if(window.bsFond)return;
const R=document.documentElement,T=location.pathname.split('/')[1]||'',OW='bsWallOwn:'+T;
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},del=k=>{try{localStorage.removeItem(k)}catch(e){}},put=(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}};
const own=()=>get(OW)==='1',KI=()=>own()?'bsWallImg:'+T:'bsWallImg',KV=()=>own()?'bsWallVid:'+T:'bsWallVid';
const isGif=u=>/\.gif(\?|#|$)/i.test(u||'');
const BMAX=24,GMAX=40,GDEF=16;

/* 1. avant le premier rendu : thème, image et flous */
if(get('bsWall')==='1'){R.dataset.theme='dark';R.dataset.wall='1'}
function setVars(){const im=get(KI()),vd=get(KV());
  if(im&&!vd)R.style.setProperty('--wall',`url("${im.replace(/"/g,'%22')}")`);else R.style.removeProperty('--wall');
  const b=+get('bsWallBlur')||0,g=get('bsWallGlass');R.style.setProperty('--wb',b+'px');R.style.setProperty('--gb',(g===null?GDEF:+g||0)+'px')}
setVars();

/* 2. styles */
const css=`
html[data-wall]{background:#05050f!important}html[data-wall] body,html[data-wall] #bc{background:transparent!important}
html[data-wall] .mesh{display:none!important}
html[data-wall] #bc::before{content:"";position:fixed;pointer-events:none;inset:calc(var(--wb,0px)*-2)!important;opacity:1!important;animation:none!important;transform:none!important;
  background:var(--wall,none) center/cover no-repeat,radial-gradient(80% 60% at 85% 10%,#1b1450,transparent),radial-gradient(70% 60% at 10% 90%,#0b2350,transparent),#05050f!important;filter:blur(var(--wb,0px))!important}
html[data-wall] #bc::after{content:"";position:fixed;inset:0;z-index:var(--fe-z,0);pointer-events:none;background:linear-gradient(180deg,rgba(0,0,0,.18),rgba(0,0,0,.08) 40%,rgba(0,0,0,.28))!important}
.fe-vid{position:fixed;inset:calc(var(--wb,0px)*-2);width:calc(100% + var(--wb,0px)*4);height:calc(100% + var(--wb,0px)*4);object-fit:cover;filter:blur(var(--wb,0px));z-index:var(--fe-z,0);pointer-events:none}
html:not([data-wall]) .fe-vid{display:none}
html[data-wall]{--acc-tx:#fff;--tx2:rgba(255,255,255,.78);--tx3:rgba(255,255,255,.5);--red:#ffb3ad;
  --g-fill:linear-gradient(160deg,rgba(255,255,255,.16),rgba(255,255,255,.05) 45%,rgba(255,255,255,.1));
  --g-rim:linear-gradient(150deg,rgba(255,255,255,.75),rgba(255,255,255,.15) 30%,rgba(255,255,255,0) 55%,rgba(255,255,255,.35));
  --g-sh:inset 0 1px 1px rgba(255,255,255,.3),0 12px 34px rgba(0,0,0,.3)}
html[data-wall] #bc :is(.card,.fgrp,.acts,.hl,.gl,.glass,.grp,.rg,.cta,.fold,.results){-webkit-backdrop-filter:blur(var(--gb,16px)) saturate(170%) brightness(.85)!important;backdrop-filter:blur(var(--gb,16px)) saturate(170%) brightness(.85)!important}
/* pas de flou dans un élément déjà flouté : sinon des rectangles de teinte différente apparaissent derrière (boutons, icônes, aide) */
html[data-wall] #bc :is(.card,.fgrp,.grp,.rg,.cta,.results) :is(.acts,.fold,.o,.fgrp,.grp,.rg,.cta,.card){-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
html[data-wall] #bc :is(.grp,.rg,.cta,.fold,.results):not(.card){background:rgba(255,255,255,.08)!important}
html[data-wall] #bc :is(.sel,.ucap,.dd,.uc):not(.gl){background:rgba(255,255,255,.14)!important;color:#fff}
/* .dd = décimales du résultat (pas une capsule) ; pas de fond pour un bloc posé dans une carte */
html[data-wall] #bc .num .dd{background:none!important}
html[data-wall] #bc .sym{color:color-mix(in srgb,var(--sc) 50%,#fff)!important}
html[data-wall] #bc :is(.card,.results,.grp,.fgrp) :is(.grp,.rg,.cta,.fold){background:none!important}
html[data-wall] header::before{background:none!important;-webkit-mask:none;mask:none}
html[data-wall] #bc :is(.gh,.ttl,.rttl,h1){text-shadow:0 1px 8px rgba(0,0,0,.35)}
html[data-wall] #bc :is(.num,.num *,.res,.res .val,#bSave,#bClr,#bSave *,#bClr *,.nb.on,.nb.on *){color:#fff!important}
html[data-wall] #bc :is(.num,.res .val){text-shadow:0 1px 14px rgba(0,0,0,.35)}

/* bouton et feuille (toujours en thème sombre) */
html:not([data-wall]) #wallBtn{display:none}
.fe svg,#wallBtn svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.fe{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:flex-end;justify-content:center;padding:8px;background:rgba(0,0,0,0);visibility:hidden;transition:background-color .3s,visibility 0s .35s;
  font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:#fff;-webkit-tap-highlight-color:transparent}
.fe.on{background:rgba(0,0,0,.3);visibility:visible;transition:background-color .3s}
.fe button,.fe input{font:inherit;color:inherit;border:0;background:none;margin:0}
.fe button{cursor:pointer}
.fe-s{width:min(520px,100%);max-height:calc(100dvh - 16px);overflow-y:auto;border-radius:38px;padding:8px 8px calc(10px + env(safe-area-inset-bottom));
  background:rgba(28,28,32,.55);-webkit-backdrop-filter:blur(30px) saturate(180%);backdrop-filter:blur(30px) saturate(180%);
  box-shadow:inset 0 1px 1px rgba(255,255,255,.25),inset 0 0 0 .5px rgba(255,255,255,.18),0 20px 60px rgba(0,0,0,.45);
  transform:translateY(calc(100% + 24px));transition:transform .45s cubic-bezier(.32,.72,0,1);scrollbar-width:none}
.fe-s::-webkit-scrollbar{display:none}
.fe.on .fe-s{transform:none}
@media(min-width:1024px) and (min-height:600px){.fe{align-items:center}.fe-s{transform:translateY(16px) scale(.96);opacity:0;transition:transform .4s cubic-bezier(.32,.72,0,1),opacity .25s}.fe.on .fe-s{transform:none;opacity:1}}
.fe-h{display:flex;align-items:center;justify-content:space-between;padding:8px 8px 8px 16px}
.fe-t{font-size:17px;font-weight:600}
.fe-x{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.14)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.25)}
.fe-x svg{width:18px;height:18px}
.fe-pv{margin:4px 4px 12px;aspect-ratio:16/10;border-radius:28px;background:var(--wall,none) center/cover no-repeat,#0b0b1e;position:relative;overflow:hidden;box-shadow:inset 0 0 0 .5px rgba(255,255,255,.2)}
.fe-pv video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.fe-pv span{position:absolute;left:12px;bottom:12px;padding:6px 12px;border-radius:999px;font-size:13px;font-weight:600;background:rgba(0,0,0,.35);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
.fe-g{margin:0 4px;border-radius:28px;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.12)}
.fe-g>*+*{border-top:.5px solid rgba(255,255,255,.14)}
.fe-r{display:flex;align-items:center;gap:14px;width:100%;min-height:54px;padding:0 18px;font-size:16px;text-align:left;border-radius:inherit;transition:background-color .2s}
.fe-r svg{color:#4da3ff;flex:none}.fe-r span{flex:1}
button.fe-r:hover{background:rgba(255,255,255,.06)}
.fe-d,.fe-d svg{color:#ff8a80}
.fe-lk{display:flex;gap:8px;padding:10px 12px}.fe-lk[hidden],.fe [hidden]{display:none!important}
.fe-lk input{flex:1;min-width:0;height:44px;padding:0 16px;border-radius:999px;border:1px solid rgba(255,255,255,.22);font-size:15px;outline:0}
.fe-lk input:focus{border-color:#0a84ff}
.fe-lk button{height:44px;padding:0 18px;border-radius:999px;background:#0a84ff;color:#fff;font-weight:600;font-size:15px}
.fe-m{margin:10px 16px 4px;font-size:13px;color:rgba(255,255,255,.7);line-height:1.4}.fe-m.err{color:#ff8a80}
.fe-sl{padding:10px 18px 4px}
.fe-sl p{display:flex;justify-content:space-between;margin:0;font-size:16px}.fe-sl output{color:rgba(255,255,255,.6);font-variant-numeric:tabular-nums}
.fe-sw{appearance:none;-webkit-appearance:none;width:51px;height:31px;border-radius:999px;background:rgba(120,120,128,.4)!important;position:relative;flex:none;transition:background-color .25s;cursor:pointer}
.fe-sw::after{content:"";position:absolute;top:2px;left:2px;width:27px;height:27px;border-radius:50%;background:#fff;box-shadow:0 2px 5px rgba(0,0,0,.3);transition:transform .3s cubic-bezier(.34,1.4,.64,1)}
.fe-sw:checked{background:#0a84ff!important}.fe-sw:checked::after{transform:translateX(20px)}
label.fe-r{cursor:pointer}

/* curseur liquid glass : piste, remplissage et poignée dessinés ; l'input invisible par-dessus gère le toucher */
.lsl{position:relative;width:100%;height:44px;container-type:inline-size;--tw:46px;--th:28px;--p:0;touch-action:pan-y}
.lsl input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:grab;z-index:3;touch-action:pan-y}
.lsl input:active{cursor:grabbing}
.lsl .lt{position:absolute;left:0;right:0;top:50%;height:11px;translate:0 -50%;border-radius:999px;background:rgba(120,120,128,.32);box-shadow:inset 0 1px 3px rgba(0,0,0,.28),inset 0 -1px 0 rgba(255,255,255,.12);overflow:hidden}
.lsl .lf{position:absolute;left:0;top:0;bottom:0;width:calc(var(--p)*(100% - var(--tw))/100 + var(--tw)/2);border-radius:999px;background:linear-gradient(180deg,#5aa9ff,#0a84ff 60%);box-shadow:inset 0 1px 1px rgba(255,255,255,.55);transition:width .09s ease-out}
.lsl .lk{position:absolute;left:0;top:50%;width:var(--tw);height:var(--th);margin-top:calc(var(--th)/-2);border-radius:999px;pointer-events:none;z-index:2;
  translate:calc(var(--p)/100*(100cqi - var(--tw))) 0;--sx:1;--sy:1;scale:var(--sx) var(--sy);background:linear-gradient(180deg,#fff,#f1f1f6);
  box-shadow:inset 0 1px 1px #fff,inset 0 -2px 3px rgba(60,60,90,.12),0 0 0 .5px rgba(0,0,0,.1),0 3px 8px rgba(0,0,0,.28),0 10px 20px -8px rgba(0,0,0,.35);
  transition:translate .09s ease-out,scale .7s linear(0,.6 4%,1.02 7%,1.17 9%,1.28 11%,1.35 13%,1.38 16%,1.34 20%,1.14 29%,1.05 33%,.99 38%,.96 42%,.95 49%,.99 63%,1 100%),box-shadow .3s,background .3s}
.lsl .lk::after{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(160deg,rgba(255,255,255,.95),rgba(255,255,255,0) 45%);opacity:.55;transition:opacity .3s}
.lsl.on .lk{--sx:1.32;--sy:1.16;background:rgba(255,255,255,.2);-webkit-backdrop-filter:blur(3px) saturate(190%) brightness(1.1);backdrop-filter:blur(3px) saturate(190%) brightness(1.1);
  box-shadow:inset 1.5px 1.5px 3px rgba(255,255,255,.95),inset -1.5px -1.5px 3px rgba(255,255,255,.55),inset 0 0 0 .75px rgba(255,255,255,.75),0 0 0 .5px rgba(0,0,0,.12),0 8px 22px rgba(0,0,0,.3)}
.lsl.on .lk::after{opacity:.9}
.lsl:has(input:focus-visible){outline:2px solid #0a84ff;outline-offset:3px;border-radius:999px}
`;
const st=document.createElement('style');st.id='fe-css';st.textContent=css;(document.head||R).appendChild(st);

/* 3. interface (une fois la page construite) */
const P='<svg viewBox="0 0 24 24">',E='</svg>';
const IC={img:P+'<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>'+E,
  x:P+'<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'+E,up:P+'<path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>'+E,
  link:P+'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'+E,
  tool:P+'<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/>'+E,del:P+'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>'+E};
const HELLO="Votre fond reste enregistré dans ce navigateur, sur cet appareil.";
function ui(){document.head.appendChild(st);const bc=document.getElementById('bc'),th=document.getElementById('themeBtn');if(!bc||!th)return;
  /* la vidéo et le voile se placent au niveau du fond de l'outil (#bc::before) */
  R.style.setProperty('--fe-z',getComputedStyle(bc,'::before').zIndex==='-1'?-1:0);
  const wb=document.createElement('button');wb.className=th.className;wb.id='wallBtn';wb.type='button';wb.title=wb.ariaLabel="Fond d'écran";wb.innerHTML=IC.img;th.before(wb);
  const ov=document.createElement('div');ov.className='fe';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label',"Fond d'écran");
  const sl=(id,t,max)=>`<div class="fe-sl"><p><span>${t}</span><output id="${id}v">0</output></p><div class="lsl"><div class="lt"><div class="lf"></div></div><div class="lk"></div><input type="range" id="${id}" min="0" max="${max}" step="0.1" aria-label="${t}"></div></div>`;
  ov.innerHTML=`<div class="fe-s"><div class="fe-h"><span class="fe-t">Fond d'écran</span><button class="fe-x" type="button" aria-label="Fermer">${IC.x}</button></div>
  <div class="fe-pv"><span id="feTag"></span></div>
  <div class="fe-g">
    <button type="button" class="fe-r" id="feFile">${IC.up}<span>Importer depuis l'appareil</span></button>
    <button type="button" class="fe-r" id="feLinkB">${IC.link}<span>Coller un lien (image, GIF ou vidéo)</span></button>
    <div class="fe-lk" id="feLk" hidden><input id="feUrl" type="url" inputmode="url" placeholder="https://… (.jpg, .gif, .mp4…)" autocomplete="off"><button type="button" id="feGo">Appliquer</button></div>
    ${sl('feBl',"Flou de l'image",BMAX)}${sl('feGl','Flou du verre',GMAX)}
    <label class="fe-r" for="feOwn">${IC.tool}<span>Seulement pour cet outil</span><input type="checkbox" id="feOwn" class="fe-sw"></label>
    <button type="button" class="fe-r fe-d" id="feDel" hidden>${IC.del}<span>Retirer mon fond</span></button>
  </div><p class="fe-m" id="feMsg" role="status"></p>
  <input type="file" id="feIn" accept="image/jpeg,image/png,image/webp" hidden></div>`;
  document.body.appendChild(ov);
  const $=i=>document.getElementById(i),vib=()=>{try{window.bsBuzz?bsBuzz(8):navigator.vibrate&&navigator.vibrate(8)}catch(e){}};
  const mkVid=src=>{const v=document.createElement('video');v.muted=v.defaultMuted=v.loop=v.playsInline=true;['playsinline','muted'].forEach(a=>v.setAttribute(a,''));v.preload='auto';v.src=src;return v};
  let bgV=null;
  const vidState=()=>{if(bgV){R.dataset.wall==='1'&&!document.hidden?bgV.play().catch(()=>{}):bgV.pause()}};
  const msg=(t,err)=>{$('feMsg').textContent=t;$('feMsg').classList.toggle('err',!!err)};
  function paint(){const im=get(KI()),vd=get(KV());setVars();
    if(vd){if(!bgV||bgV.getAttribute('src')!==vd){bgV&&bgV.remove();bgV=mkVid(vd);bgV.className='fe-vid';bc.prepend(bgV)}}else if(bgV){bgV.remove();bgV=null}
    vidState();const pv=ov.querySelector('.fe-pv');pv.querySelector('video')?.remove();
    if(vd&&ov.classList.contains('on')){const v=mkVid(vd);pv.prepend(v);v.play().catch(()=>{})}
    $('feTag').textContent=vd?'Ma vidéo':im?(isGif(im)?'Mon GIF':'Mon image'):'Aucun fond choisi';$('feDel').hidden=!(im||vd)}
  /* curseurs */
  function slider(id,key,max,def){const inp=$(id),w=inp.parentNode,k=w.querySelector('.lk');let last=0,t=0;
    const set=(v,save)=>{v=Math.max(0,Math.min(max,isNaN(+v)?def:+v));inp.value=v;w.style.setProperty('--p',v/max*100);$(id+'v').textContent=Math.round(v);
      if(save){put(key,v);setVars()}};
    const g=get(key);set(g===null?def:g);last=+inp.value;
    const rel=()=>w.classList.remove('on');
    inp.addEventListener('pointerdown',()=>{w.classList.add('on');vib()});addEventListener('pointerup',rel);addEventListener('pointercancel',rel);
    inp.addEventListener('keydown',()=>w.classList.add('on'));inp.addEventListener('keyup',rel);
    inp.addEventListener('input',()=>{const v=+inp.value,q=Math.max(-8,Math.min(8,(v-last)/max*300));last=v;set(v,1);
      if(w.classList.contains('on')){k.style.setProperty('--sx',1.32+Math.abs(q)*.035);k.style.setProperty('--sy',1.16-Math.abs(q)*.02);clearTimeout(t);t=setTimeout(()=>{k.style.removeProperty('--sx');k.style.removeProperty('--sy')},90)}})}
  slider('feBl','bsWallBlur',BMAX,0);slider('feGl','bsWallGlass',GMAX,GDEF);
  /* ouverture */
  function open(on){ov.classList.toggle('on',on);vib();if(on){$('feOwn').checked=own();paint();msg(HELLO);setTimeout(()=>ov.querySelector('.fe-x').focus({preventScroll:true}),60)}else{ov.querySelector('.fe-pv video')?.remove();wb.focus({preventScroll:true})}}
  wb.addEventListener('click',()=>open(true));ov.querySelector('.fe-x').addEventListener('click',()=>open(false));
  ov.addEventListener('click',e=>{if(e.target===ov)open(false)});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&ov.classList.contains('on'))open(false)});
  $('feOwn').addEventListener('change',e=>{e.target.checked?put(OW,'1'):del(OW);vib();paint();
    msg(e.target.checked?(get(KI())||get(KV())?'Cet outil a son propre fond.':'Cet outil aura son propre fond : choisissez-le ci-dessus.'):'Cet outil utilise le fond commun à tous les outils.')});
  /* image de l'appareil : réduite en JPEG pour tenir dans le stockage du navigateur */
  const putImg=v=>{if(!put(KI(),v))return false;del(KV());paint();return true};
  $('feFile').addEventListener('click',()=>$('feIn').click());
  $('feIn').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
    if(!/^image\//.test(f.type))return msg("Ce fichier n'est pas une image : choisissez un JPG, PNG ou WebP.",1);
    msg('Préparation de l’image…');const u=URL.createObjectURL(f),im=new Image();
    im.onload=()=>{URL.revokeObjectURL(u);for(const [mx,q] of [[2000,.86],[1600,.8],[1200,.72],[900,.66]]){
        const s=Math.min(1,mx/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);
        c.getContext('2d').drawImage(im,0,0,c.width,c.height);if(putImg(c.toDataURL('image/jpeg',q))){vib();return msg('Image appliquée.')}}
      msg('Image trop lourde pour ce navigateur : essayez une image plus petite.',1)};
    im.onerror=()=>{URL.revokeObjectURL(u);msg("Impossible de lire cette image : essayez un autre fichier (JPG, PNG ou WebP).",1)};im.src=u});
  /* lien : image, GIF ou vidéo */
  $('feLinkB').addEventListener('click',()=>{const l=$('feLk');l.hidden=!l.hidden;if(!l.hidden)$('feUrl').focus()});
  const done=()=>{vib();$('feUrl').value='';$('feLk').hidden=true};
  const tryImg=(v,fail)=>{const im=new Image();im.onload=()=>{if(!putImg(v))return msg('Stockage du navigateur plein : retirez un autre fond.',1);msg(isGif(v)?'GIF appliqué.':'Image appliquée.');done()};im.onerror=fail;im.src=v};
  const tryVid=(v,fail)=>{const t=mkVid(v);let ok=0;const to=setTimeout(()=>{if(!ok){t.removeAttribute('src');fail()}},15000);
    t.onloadeddata=()=>{ok=1;clearTimeout(to);put(KV(),v);del(KI());paint();msg('Vidéo appliquée (sans le son).');done();t.removeAttribute('src');t.load()};
    t.onerror=()=>{clearTimeout(to);if(!ok)fail()}};
  function link(){const v=$('feUrl').value.trim();if(!/^https?:\/\/\S+$/i.test(v))return msg('Lien invalide : collez une adresse qui commence par https://',1);
    const bad=()=>msg("Ce lien ne mène pas à une image, un GIF ou une vidéo : copiez l'adresse du fichier lui-même (clic droit › Copier l'adresse de l'image ou de la vidéo).",1);
    msg('Chargement…');/\.(mp4|webm|m4v|mov|ogv)(\?|#|$)/i.test(v)?tryVid(v,()=>tryImg(v,bad)):tryImg(v,()=>tryVid(v,bad))}
  $('feGo').addEventListener('click',link);$('feUrl').addEventListener('keydown',e=>{if(e.key==='Enter')link()});
  $('feDel').addEventListener('click',()=>{del(KI());del(KV());vib();paint();msg('Fond retiré : choisissez une image, un GIF ou une vidéo.')});
  /* en entrant dans le thème Image sans fond choisi, la feuille s'ouvre ; vidéo en pause hors du thème ou page cachée */
  let was=R.dataset.wall==='1';
  new MutationObserver(()=>{const w=R.dataset.wall==='1';if(w&&!was&&!get(KI())&&!get(KV()))setTimeout(()=>open(true),250);was=w;vidState()}).observe(R,{attributes:true,attributeFilter:['data-wall']});
  document.addEventListener('visibilitychange',vidState);
  paint()}
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',ui):ui();
window.bsFond={open:()=>document.getElementById('wallBtn')?.click()};
})();
