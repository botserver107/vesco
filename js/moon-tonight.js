/* Tonight's Moon on the homepage: the real phase drawn on the real surface, inside a ring of the
   lunar month. Drag around the ring to see other nights; let go and it returns to tonight.
   Shown north-up. Phase maths: Meeus, Astronomical Algorithms ch. 48 (low precision). */
(function(){
  'use strict';
  var RAD=Math.PI/180, MONTH=29.530589, DAY=864e5;
  function mod(a){return ((a%360)+360)%360;}

  /* elongation e (0 new, 90 first quarter, 180 full, 270 last quarter) and lit fraction k */
  function phase(ms){
    var T=(ms/DAY+2440587.5-2451545)/36525,
        D=mod(297.8501921+445267.1114034*T)*RAD,
        M=mod(357.5291092+35999.0502909*T)*RAD,
        P=mod(134.9633964+477198.8675055*T)*RAD,
        i=180-D/RAD-6.289*Math.sin(P)+2.100*Math.sin(M)-1.274*Math.sin(2*D-P)
          -0.658*Math.sin(2*D)-0.214*Math.sin(2*P)-0.110*Math.sin(D),
        e=mod(180-i);
    return {e:e,k:(1-Math.cos(e*RAD))/2};
  }
  function name(e){
    if(e<8||e>352)return 'New moon';
    if(Math.abs(e-90)<7)return 'First quarter';
    if(Math.abs(e-180)<8)return 'Full moon';
    if(Math.abs(e-270)<7)return 'Last quarter';
    return e<90?'Waxing crescent':e<180?'Waxing gibbous':e<270?'Waning gibbous':'Waning crescent';
  }
  /* 9 pm this evening (before 6 am still counts as last night) */
  function tonight(){
    var d=new Date();if(d.getHours()<6)d.setDate(d.getDate()-1);
    d.setHours(21,0,0,0);return d.getTime();
  }
  /* the next time the elongation passes target (180 full, 0 new) */
  function next(ms,target){
    var prev=mod(phase(ms).e-target);
    for(var t=ms+36e5;t<ms+32*DAY;t+=36e5){var v=mod(phase(t).e-target);if(v<prev-180)return t;prev=v;}
    return null;
  }
  window.vescMoonMath={phase:phase,name:name,next:next,tonight:tonight};

  var home=document.querySelector('#home .inner');if(!home)return;
  var css=document.createElement('style');
  css.textContent=
    '.mnt{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;user-select:none;-webkit-user-select:none}'+
    '.mnt .orb{position:relative;width:var(--s);height:var(--s);touch-action:none;cursor:grab}'+
    '.mnt.drag .orb{cursor:grabbing}'+
    '.mnt .orb>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}'+
    '.mnt .face{position:absolute;inset:16%;border-radius:50%;display:block;animation:mntf 7s ease-in-out infinite}'+
    '.mnt .face canvas{display:block;width:100%;height:100%;border-radius:50%;box-shadow:0 0 calc(var(--g)*46px) calc(var(--g)*6px) rgba(214,224,255,calc(var(--g)*.34));transition:box-shadow .2s}'+
    '.mnt .face:focus-visible{outline:2px solid #ffc98a;outline-offset:6px}'+
    '@keyframes mntf{50%{transform:translateY(-4px)}}'+
    '.mnt .tx{margin-top:10px;line-height:1.35;text-shadow:0 2px 14px #000}'+
    '.mnt .tx small{display:block;font-size:.64rem;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:#ffc98a}'+
    '.mnt .tx b{display:block;font:800 1.15rem/1.35 Nunito,sans-serif}'+
    '.mnt .tx span{display:block;font-size:.8rem;color:var(--muted,#aab0d0)}'+
    '#home .mnt{--s:218px;position:absolute;right:max(24px,4vw);top:104px}'+
    '@media (max-width:1239px){#home .mnt{--s:112px;position:relative;right:auto;top:auto;flex-direction:row;justify-content:center;gap:14px;text-align:left;margin:0 auto 18px}#home .mnt .tx{margin:0}}'+
    '@media (max-height:620px) and (max-width:1239px){#home .mnt{--s:84px;margin-bottom:10px}}'+
    '@media (prefers-reduced-motion:reduce){.mnt .face{animation:none}}';
  document.head.appendChild(css);

  /* the month as a ring: new at the top, full at the bottom */
  var ticks='';for(var n=0;n<30;n++){var a=n*12*RAD,r2=n%15===0?99:97.5;
    ticks+='<line x1="'+(100+94*Math.sin(a))+'" y1="'+(100-94*Math.cos(a))+'" x2="'+(100+r2*Math.sin(a))+'" y2="'+(100-r2*Math.cos(a))+'"/>';}
  var el=document.createElement('div');el.className='mnt rise';el.style.setProperty('--d','3');
  el.innerHTML=
    '<div class="orb" title="Drag around the ring to see other nights">'+
      '<svg viewBox="0 0 200 200" aria-hidden="true"><g stroke="rgba(200,212,255,.3)" stroke-width="1">'+ticks+'</g>'+
      '<circle cx="100" cy="100" r="88" fill="none" stroke="rgba(200,212,255,.14)"/>'+
      '<path class="arc" fill="none" stroke="#ffc98a" stroke-width="1.6" stroke-linecap="round"/>'+
      '<g class="bead"><circle r="11" fill="rgba(255,201,138,.18)"/><circle r="4.5" fill="#ffc98a"/></g></svg>'+
      '<a class="face" href="classic.html?go=moon" draggable="false"><canvas width="240" height="240"></canvas></a>'+
    '</div><div class="tx"><small></small><b></b><span></span></div>';
  home.insertBefore(el,home.firstChild);

  var orb=el.querySelector('.orb'),face=el.querySelector('.face'),cv=el.querySelector('canvas'),g=cv.getContext('2d'),
      arc=el.querySelector('.arc'),bead=el.querySelector('.bead'),
      lab=el.querySelector('small'),title=el.querySelector('b'),sub=el.querySelector('span'),
      S=cv.width,img=g.createImageData(S,S),base=null,when=tonight(),back=0;

  /* for every pixel of the disc: its brightness on the surface map, and its direction */
  function prepare(tex){
    var w=tex.naturalWidth,h=tex.naturalHeight,c=document.createElement('canvas');c.width=w;c.height=h;
    var x=c.getContext('2d');x.drawImage(tex,0,0);var d=x.getImageData(0,0,w,h).data;
    base=[];
    for(var py=0;py<S;py++)for(var px=0;px<S;px++){
      var nx=(px+.5)/S*2-1,ny=1-(py+.5)/S*2,r=nx*nx+ny*ny;if(r>1)continue;
      var nz=Math.sqrt(1-r),u=.5+Math.atan2(nx,nz)/(2*Math.PI),v=.5-Math.asin(ny)/Math.PI,
          o=((Math.min(h-1,v*h|0))*w+Math.min(w-1,u*w|0))*4;
      base.push((py*S+px)*4,nx,nz,d[o],d[o+1],d[o+2],Math.min(1,(1-Math.sqrt(r))*S/2));
    }
  }
  function paint(e){
    var i=(180-e)*RAD,lx=Math.sin(i),lz=Math.cos(i),d=img.data; /* sunlight: from the right while waxing */
    for(var n=0;n<base.length;n+=7){
      var o=base[n],dot=base[n+1]*lx+base[n+2]*lz,
          lit=dot<=0?0:Math.min(1,Math.pow(dot,.55)*1.25);
      /* a touch of contrast so the dark "seas" stay visible */
      d[o]  =Math.max(0,base[n+3]*1.22-32)*lit+base[n+3]*.1;
      d[o+1]=Math.max(0,base[n+4]*1.22-32)*lit+base[n+4]*.11;
      d[o+2]=Math.max(0,base[n+5]*1.22-32)*lit+base[n+5]*.17;
      d[o+3]=255*base[n+6];
    }
    g.putImageData(img,0,0);
  }
  function at(a,r){return [(100+r*Math.sin(a*RAD)),(100-r*Math.cos(a*RAD))];}
  function show(){
    var p=phase(when),days=Math.round((when-tonight())/DAY),q=at(p.e,88),a0=at(0,88),pct=Math.round(p.k*100);
    bead.setAttribute('transform','translate('+q[0]+' '+q[1]+')');
    arc.setAttribute('d','M'+a0[0]+' '+a0[1]+'A88 88 0 '+(p.e>180?1:0)+' 1 '+q[0]+' '+q[1]);
    el.style.setProperty('--g',p.k.toFixed(2));
    lab.textContent=days===0?"Tonight's moon":new Date(when).toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'});
    title.textContent=name(p.e);
    var full=next(when,180),dd=full?Math.round((new Date(full).setHours(0,0,0,0)-new Date(when).setHours(0,0,0,0))/DAY):null;
    sub.textContent=pct+'% lit'+(dd===null?'':name(p.e)==='Full moon'?'':dd<1?' · full within a day':' · full in '+dd+(dd===1?' day':' days'));
    face.setAttribute('aria-label',title.textContent+', '+pct+'% lit. Open the moon viewer');
    if(base)paint(p.e);
  }

  /* drag around the ring: one full turn is one lunar month */
  var down=null,moved=false,queued=false;
  function ang(ev){var b=orb.getBoundingClientRect();return mod(Math.atan2(ev.clientX-b.left-b.width/2,-(ev.clientY-b.top-b.height/2))/RAD);}
  function draw(){if(queued)return;queued=true;requestAnimationFrame(function(){queued=false;show();});}
  orb.addEventListener('pointerdown',function(ev){
    ev.stopPropagation();clearTimeout(back);down={a:ang(ev),x:ev.clientX,y:ev.clientY};moved=false;
    try{orb.setPointerCapture(ev.pointerId);}catch(_){}
  });
  orb.addEventListener('pointermove',function(ev){
    if(!down)return;
    if(!moved&&Math.hypot(ev.clientX-down.x,ev.clientY-down.y)<6)return;
    moved=true;el.classList.add('drag');
    var a=ang(ev),da=mod(a-down.a+180)-180;down.a=a;
    when+=da/360*MONTH*DAY;draw();
  });
  function up(ev){
    if(!down)return;down=null;el.classList.remove('drag');
    if(moved)back=setTimeout(function(){when=tonight();show();},2500);
    else if(ev.type==='pointerup'){
      var b=face.getBoundingClientRect();
      if(Math.hypot(ev.clientX-b.left-b.width/2,ev.clientY-b.top-b.height/2)<=b.width/2)face.click();
    }
  }
  orb.addEventListener('pointerup',up);orb.addEventListener('pointercancel',up);
  ['touchstart','touchmove','touchend'].forEach(function(k){orb.addEventListener(k,function(ev){ev.stopPropagation();},{passive:true});});
  face.addEventListener('keydown',function(ev){
    var s=ev.key==='ArrowRight'?1:ev.key==='ArrowLeft'?-1:0;if(!s)return;
    ev.preventDefault();ev.stopPropagation();clearTimeout(back);when+=s*DAY;show();
    back=setTimeout(function(){when=tonight();show();},5000);
  });

  var tex=new Image();tex.onload=function(){prepare(tex);show();};tex.src='img/earth/moon.jpg';
  show();
})();
