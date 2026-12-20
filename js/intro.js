/* Homepage intro: an orbit draws itself, the name settles in, then it opens onto the page.
   Once per visit (tab session); ?intro replays it. Load right after <body>. */
(function(){
  'use strict';
  var D=document,H=D.documentElement,force=/[?&]intro\b/.test(location.search);
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  /* not when arriving from another page of the site (the warp covers that) or aiming at one station */
  if(!force){
    if(H.classList.contains('vw-in')||location.hash.length>1)return;
    try{if(sessionStorage.getItem('vesc_hello'))return;sessionStorage.setItem('vesc_hello','1');}catch(_){}
  }
  var css=D.createElement('style');
  css.textContent=
    '#hello{position:fixed;inset:0;z-index:2147482000;display:grid;place-items:center;overflow:hidden;cursor:pointer;transition:opacity .9s ease,visibility .9s;'+
      'background:radial-gradient(120% 80% at 50% 110%,#101a3d,#04050d 55%,#010104)}'+
    '#hello.out{opacity:0;visibility:hidden;pointer-events:none}'+
    '#hello .mid{display:grid;place-items:center;text-align:center;transition:transform .9s cubic-bezier(.5,0,.2,1),opacity .6s}'+
    '#hello.out .mid{transform:scale(1.08);opacity:0}'+
    '#hello .mid>*{grid-area:1/1}'+
    '#hello svg{width:min(560px,92vw);height:auto;overflow:visible}'+
    '#hello .ring{fill:none;stroke:url(#hg);stroke-width:1.2;stroke-dasharray:1;stroke-dashoffset:1;animation:hdraw 1.7s .15s cubic-bezier(.6,0,.2,1) forwards}'+
    '#hello .far{fill:none;stroke:rgba(190,205,255,.12);stroke-width:1;opacity:0;animation:hin 1.2s .5s forwards}'+
    '#hello .spark{opacity:0;offset-path:path("M20 160a260 92 0 1 0 520 0a260 92 0 1 0 -520 0");animation:hgo 2.6s .15s cubic-bezier(.45,0,.25,1) forwards}'+
    '#hello h1{margin:0;padding:0 0 0 .42em;font:700 clamp(1.7rem,7vw,3.4rem)/1.2 Nunito,system-ui,sans-serif;letter-spacing:.42em;color:#f4f5ff;white-space:nowrap;background:none;filter:none;'+
      'opacity:0;animation:htrack 1.5s .6s cubic-bezier(.2,.8,.2,1) forwards}'+
    '#hello p{margin:clamp(70px,13vw,104px) 0 0;font:500 .74rem/1 Manrope,system-ui,sans-serif;letter-spacing:.34em;text-transform:uppercase;color:#aab3dc;opacity:0;animation:hup .9s 1.35s cubic-bezier(.2,.8,.2,1) forwards}'+
    '@keyframes hdraw{to{stroke-dashoffset:0}}'+
    '@keyframes hin{to{opacity:1}}'+
    '@keyframes hgo{0%{offset-distance:0%;opacity:0}12%,85%{opacity:1}100%{offset-distance:100%;opacity:0}}'+
    '@keyframes htrack{from{opacity:0;transform:scale(1.1);filter:blur(8px)}to{opacity:1;transform:none;filter:blur(0)}}'+
    '@keyframes hup{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}'+
    /* the page waits underneath, then its pieces rise in as the intro lifts */
    'html.hello-hold .rise,html.hello-hold .panel{opacity:0!important;transform:translateY(22px)!important;transition:none!important}'+
    'html.hello-hold header,html.hello-hold .dock,html.hello-hold #tars{opacity:0}'+
    'header,.dock{transition:opacity .8s ease .25s}';
  (D.head||H).appendChild(css);

  var el=D.createElement('div');el.id='hello';el.setAttribute('aria-hidden','true');
  el.innerHTML='<div class="mid">'+
    '<svg viewBox="0 0 560 320"><defs><linearGradient id="hg" x1="0" y1="0" x2="1" y2="1">'+
      '<stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".5" stop-color="#8fd8ff" stop-opacity=".25"/><stop offset="1" stop-color="#ffc98a" stop-opacity=".8"/></linearGradient></defs>'+
      '<g transform="rotate(-9 280 160)"><ellipse class="far" cx="280" cy="160" rx="276" ry="128"/>'+
      '<path class="ring" pathLength="1" d="M20 160a260 92 0 1 0 520 0a260 92 0 1 0 -520 0"/>'+
      '<g class="spark"><circle r="11" fill="rgba(255,201,138,.2)"/><circle r="3.6" fill="#ffe3bd"/></g></g></svg>'+
    '<h1>VESC SPACE</h1><p>Games · 3D · Space</p></div>';
  H.classList.add('hello-hold');D.body.appendChild(el);

  var done=false;
  function lift(){
    if(done)return;done=true;removeEventListener('keydown',lift);
    H.classList.remove('hello-hold');el.classList.add('out');
    setTimeout(function(){el.remove();},950);
  }
  el.addEventListener('click',lift);addEventListener('keydown',lift);
  setTimeout(lift,2900);
})();
