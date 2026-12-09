/* Site-wide announcements from the owner (e.g. "new update, please refresh").
   Only the owner can insert rows into lounge_kicks (RLS), so an announcement is a row whose
   target starts with "ANN:". A realtime broadcast only says "check row N"; every page re-reads
   the row from the database before showing anything, so a forged broadcast shows nothing. */
(function(){
  if(window.__vescAnn)return;window.__vescAnn=1;
  var SBU='https://iydzfgbbmbsihzvdzzaf.supabase.co',SBK='sb_publishable_zrnmQw8UmTWtUlnXATVmGw_-otiAzjq';
  var BASE=(document.currentScript&&document.currentScript.src||'').replace(/js\/announce\.js.*$/,'');
  var T0=Date.now()-30000,seen={},ch=null,sb=null;
  function css(){if(document.getElementById('vannCss'))return;var s=document.createElement('style');s.id='vannCss';
    s.textContent='#vann{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:2147483000;width:min(92vw,520px);box-sizing:border-box;background:#14102e;color:#fff;border:2px solid #ffd23f;border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.6);padding:14px 16px;font:600 15px/1.4 system-ui,-apple-system,Segoe UI,sans-serif;animation:vannIn .35s ease}'+
    '#vann b{display:block;color:#ffd23f;font-size:12px;letter-spacing:.08em;text-transform:uppercase;margin-bottom:4px}#vann p{margin:0 0 12px;white-space:pre-wrap;word-wrap:break-word}'+
    '#vann .r{display:flex;gap:8px;justify-content:flex-end}#vann button{font:700 14px system-ui,sans-serif;border:0;border-radius:9px;padding:9px 14px;cursor:pointer}#vann .go{background:#ffd23f;color:#14102e}#vann .no{background:rgba(255,255,255,.12);color:#fff}'+
    '@keyframes vannIn{from{opacity:0;transform:translate(-50%,-20px)}to{opacity:1;transform:translate(-50%,0)}}';document.head.appendChild(s);}
  function show(msg){css();var o=document.getElementById('vann');if(o)o.remove();var d=document.createElement('div');d.id='vann';d.setAttribute('role','alertdialog');
    var b=document.createElement('b');b.textContent='\u{1F4E2} Message from vesc';var p=document.createElement('p');p.textContent=msg;
    var r=document.createElement('div');r.className='r';var no=document.createElement('button');no.type='button';no.className='no';no.textContent='Later';
    var go=document.createElement('button');go.type='button';go.className='go';go.textContent='Refresh now';r.appendChild(no);r.appendChild(go);d.appendChild(b);d.appendChild(p);d.appendChild(r);
    ['pointerdown','keydown','touchstart','mousedown'].forEach(function(e){d.addEventListener(e,function(ev){ev.stopPropagation();});});
    no.onclick=function(){d.remove();};go.onclick=function(){try{if(window.__rwSave)window.__rwSave();}catch(_){}location.reload();};document.body.appendChild(d);}
  function take(a){(a||[]).forEach(function(r){if(!r||seen[r.id])return;var t=String(r.target||'');if(t.slice(0,4)!=='ANN:')return;
      var at=Date.parse(r.created_at||'');if(!(at>T0)||Date.now()-at>20*60000)return;seen[r.id]=1;show(t.slice(4,304));});}
  function q(extra){return fetch(SBU+'/rest/v1/lounge_kicks?select=id,target,created_at&target=like.ANN:*'+extra,{headers:{apikey:SBK}}).then(function(r){return r.ok?r.json():[];}).then(take).catch(function(){});}
  function poll(){q('&created_at=gt.'+encodeURIComponent(new Date(T0).toISOString())+'&order=id.desc&limit=3');}
  setInterval(function(){if(!document.hidden)poll();},60000);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)poll();});
  function rt(){try{sb=window.supabase.createClient(SBU,SBK,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
      ch=sb.channel('vesc-announce',{config:{broadcast:{self:false,ack:false}}});
      ch.on('broadcast',{event:'ann'},function(m){var id=parseInt(m&&m.payload&&m.payload.id,10);if(id>0)q('&id=eq.'+id);}).subscribe();}catch(_){}}
  function load(){if(window.supabase&&window.supabase.createClient)return rt();var s=document.createElement('script');s.src=BASE+'js/supabase.js';s.onload=rt;document.head.appendChild(s);}
  setTimeout(load,2500);
  /* owner: send an announcement (needs window.vescOwnerFetch from the main page) */
  window.vescAnnounce=function(msg){msg=String(msg||'').trim().slice(0,300);if(!msg)return Promise.reject(new Error('empty'));if(!window.vescOwnerFetch)return Promise.reject(new Error('not owner'));
    return window.vescOwnerFetch('/lounge_kicks',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({target:'ANN:'+msg})}).then(function(r){if(!r.ok)throw new Error('insert '+r.status);
        return fetch(SBU+'/rest/v1/lounge_kicks?select=id&target=eq.'+encodeURIComponent('ANN:'+msg)+'&order=id.desc&limit=1',{headers:{apikey:SBK}}).then(function(r){return r.ok?r.json():[];});})
      .then(function(a){var row=a&&a[0];if(!row)throw new Error('no row');seen[row.id]=1;if(ch)try{ch.send({type:'broadcast',event:'ann',payload:{id:row.id}});}catch(_){}return row;});};
})();
