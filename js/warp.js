/* Vesc Space page warp: when you leave for another page of the site you jump to hyperspace,
   and the next page drops you out of it. Load this in <head> (not deferred) so the arrival
   cover is up before the page paints. Exposes window.vescWarp(url, label). */
(function(){
  var KEY='vesc_warp',D=document,H=D.documentElement;
  var calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  var NAMES={'':'Vesc Space','index.html':'Vesc Space','earth.html':'Earth orbit','runewild.html':'Runewild','jellyfire.html':'Jellyfire','fight.html':'Star Brawl','work.html':'How it’s built'};
  var GO={lounge:'The Lounge',play:'Asteroid Run',moon:'Moon tracker',sky:'Constellations'};
  function nameOf(u){var go=(u.search.match(/[?&]go=(\w+)/)||[])[1];if(go&&GO[go])return GO[go];var f=u.pathname.split('/').pop();return NAMES[f]||'';}

  /* ---------- the canvas: star streaks ---------- */
  var S=D.createElement('style');
  S.textContent='#vwarp{position:fixed;inset:0;z-index:2147483000;pointer-events:none;opacity:0}'+
    '#vwarp canvas{position:absolute;inset:0;width:100%;height:100%;display:block}'+
    '#vwarp b{position:absolute;left:50%;bottom:18%;transform:translateX(-50%);font:700 12px/1 system-ui,sans-serif;letter-spacing:.32em;text-transform:uppercase;color:rgba(220,230,255,.85);white-space:nowrap;opacity:0;transition:opacity .4s}'+
    '#vwarp b.on{opacity:1}'+
    'html.vw-in #vwarp{opacity:1;pointer-events:auto}'+
    'html.vw-in body{background:#010104}'+
    'html.vw-cover::after{content:"";position:fixed;inset:0;background:#010104;z-index:2147482999}';
  (D.head||H).appendChild(S);
  var box,cv,g,lab,W,Hh,dpr,stars=[],raf=0;
  function build(){
    if(box)return;box=D.createElement('div');box.id='vwarp';box.setAttribute('aria-hidden','true');
    cv=D.createElement('canvas');lab=D.createElement('b');box.appendChild(cv);box.appendChild(lab);
    (D.body||H).appendChild(box);g=cv.getContext('2d');size();addEventListener('resize',size);
    for(var i=0;i<(innerWidth<700?160:260);i++)stars.push(star(true));
  }
  function size(){dpr=Math.min(devicePixelRatio||1,1.5);W=cv.width=innerWidth*dpr;Hh=cv.height=innerHeight*dpr;}
  function star(any){var a=Math.random()*Math.PI*2,r=any?Math.pow(Math.random(),.6):.02+Math.random()*.08;
    var hue=Math.random();return {a:a,r:r,c:hue<.15?'255,214,170':hue<.45?'170,200,255':'235,240,255',w:.6+Math.random()*1.4};}
  /* draw one frame. v = speed 0..1, dark = how black the backdrop is 0..1, flash = blue-white bloom 0..1 */
  function frame(v,dark,flash,dt){
    var cx=W/2,cy=Hh/2,R=Math.hypot(cx,cy);
    g.globalCompositeOperation='source-over';
    g.fillStyle='rgba(1,1,6,'+dark+')';g.clearRect(0,0,W,Hh);g.fillRect(0,0,W,Hh);
    if(dark>.05){var gr=g.createRadialGradient(cx,cy,0,cx,cy,R*.9);gr.addColorStop(0,'rgba(60,90,200,'+(.22*v*dark)+')');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,W,Hh);}
    g.globalCompositeOperation='lighter';g.lineCap='round';
    var sp=(.15+v*3.2)*dt;
    for(var i=0;i<stars.length;i++){var s=stars[i];
      var r0=s.r;s.r+=s.r*sp+.002*dt*(1+v*6);
      if(s.r>1.15){stars[i]=star(false);continue;}
      var tail=Math.max(r0,s.r-(s.r*(.02+v*.55)));
      var x1=cx+Math.cos(s.a)*s.r*R,y1=cy+Math.sin(s.a)*s.r*R,x0=cx+Math.cos(s.a)*tail*R,y0=cy+Math.sin(s.a)*tail*R;
      var al=Math.min(1,s.r*2.2)*(.35+.65*v);
      g.strokeStyle='rgba('+s.c+','+al+')';g.lineWidth=s.w*dpr*(.7+v*.9);
      g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();}
    if(flash>0){g.globalCompositeOperation='source-over';var fg=g.createRadialGradient(cx,cy,0,cx,cy,R);fg.addColorStop(0,'rgba(235,242,255,'+flash+')');fg.addColorStop(.5,'rgba(140,170,255,'+flash*.55+')');fg.addColorStop(1,'rgba(10,12,30,'+flash*.35+')');g.fillStyle=fg;g.fillRect(0,0,W,Hh);}
  }
  function ease(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;}

  /* ---------- leaving: jump to hyperspace ---------- */
  var going=false;
  function warp(url,label){
    if(going)return;var u;try{u=new URL(url,location.href);}catch(_){location.href=url;return;}
    label=label||nameOf(u);
    try{sessionStorage.setItem(KEY,JSON.stringify({t:Date.now(),l:label}));}catch(_){}
    if(calm){location.href=u.href;return;}
    going=true;build();box.style.opacity=1;box.style.pointerEvents='auto';lab.textContent=label?'Warping to '+label:'';
    var T=760,t0=performance.now(),last=t0,left=false;
    setTimeout(function(){lab.classList.add('on');},120);
    (function step(n){var p=Math.min(1,(n-t0)/T),dt=Math.min(3,(n-last)/16.7);last=n;
      var v=ease(p);frame(v,Math.min(1,p*1.6),p>.78?(p-.78)/.22*.9:0,dt);
      if(p<1)raf=requestAnimationFrame(step);else if(!left){left=true;location.href=u.href;}
    })(t0);
    /* if the next page takes a while, keep flying */
    setTimeout(function cruise(){if(!going)return;var l2=performance.now();(function c(n){if(!going)return;var dt=Math.min(3,(n-l2)/16.7);l2=n;frame(1,1,.25,dt);raf=requestAnimationFrame(c);})(l2);},T+60);
  }
  window.vescWarp=warp;

  /* catch clicks on links to other pages of the site */
  D.addEventListener('click',function(e){
    if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    var a=e.target.closest&&e.target.closest('a[href]');if(!a||a.target&&a.target!=='_self'||a.hasAttribute('download'))return;
    var u;try{u=new URL(a.getAttribute('href'),location.href);}catch(_){return;}
    if(u.origin!==location.origin)return;
    if(u.pathname===location.pathname&&u.search===location.search)return;   /* same page: let hashes work */
    if(/\.(zip|apk|exe|png|jpe?g|pdf)$/i.test(u.pathname)||/drop-/.test(u.pathname))return;
    e.preventDefault();warp(u.href);
  });
  /* coming back with the Back button: never stay stuck in hyperspace */
  addEventListener('pageshow',function(e){if(e.persisted&&box){going=false;cancelAnimationFrame(raf);box.style.opacity=0;box.style.pointerEvents='none';lab.classList.remove('on');H.classList.remove('vw-in');}});

  /* ---------- arriving: drop out of hyperspace ---------- */
  var arr=null;try{arr=JSON.parse(sessionStorage.getItem(KEY)||'null');sessionStorage.removeItem(KEY);}catch(_){}
  if(!arr||Date.now()-arr.t>15000)return;
  if(calm)return;
  H.classList.add('vw-in','vw-cover');
  var go=(location.search.match(/[?&]go=(\w+)/)||[])[1];
  /* the classic page opens the lounge, game or sky a moment after it loads: keep flying until it's open */
  function ready(){if(!go)return true;if(go==='lounge')return !!window.loungeOn;if(go==='play')return !!window.gameOn;if(go==='moon'||go==='sky')return !!window.skyOn;return true;}
  function start(){
    build();H.classList.remove('vw-cover');lab.textContent=arr.l?'Warping to '+arr.l:'';lab.classList.add('on');
    var hold0=performance.now(),last=hold0,openAt=0,waitAfter=go==='moon'||go==='sky'?1250:go?700:0;
    (function fly(n){var dt=Math.min(3,(n-last)/16.7);last=n;
      var loaded=D.readyState==='complete',isReady=loaded&&ready();
      if(isReady&&!openAt)openAt=n+waitAfter;
      if((openAt&&n>=openAt)||n-hold0>9000){drop(n);return;}
      frame(1,1,0,dt);raf=requestAnimationFrame(fly);
    })(hold0);
  }
  function drop(t0){
    lab.classList.remove('on');var T=900,last=t0;
    (function step(n){var p=Math.min(1,(n-t0)/T),dt=Math.min(3,(n-last)/16.7);last=n;
      var v=1-ease(p);frame(v,1-p,p<.25?(.25-p)/.25*.6:0,dt);box.style.opacity=String(1-Math.max(0,(p-.55)/.45));
      if(p<1)raf=requestAnimationFrame(step);else{H.classList.remove('vw-in');box.style.opacity=0;box.style.pointerEvents='none';}
    })(t0);
  }
  if(D.body)start();else D.addEventListener('DOMContentLoaded',start);
})();
