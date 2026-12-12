/* Vesc Space song search: type a song name instead of pasting a YouTube link.
   Uses the YouTube search API with the site's browser key (js/ytkey.js). That key is
   locked in Google Cloud to vesco.space (and localhost for testing), so it's safe in
   the page. Each search costs 100 of the free 10,000 daily units, so results are
   remembered for the day and repeat searches cost nothing.

   vescSongBox(form, onPick, opts) turns a "paste a link" form into "search or paste":
   - a pasted YouTube link plays right away (as before)
   - anything else is searched; results appear under the form; tapping one plays it */
(function(){
  var API='https://www.googleapis.com/youtube/v3/search';
  function key(){return window.VESC_YT_KEY||'';}
  function ytId(u){u=String(u||'').trim();var m=u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/)||u.match(/^([\w-]{11})$/);return m?m[1]:null;}
  function unesc(s){var t=document.createElement('textarea');t.innerHTML=s||'';return t.value;}
  var CK='vesc_yts_'+new Date().toDateString();
  function cache(){try{return JSON.parse(localStorage.getItem(CK)||'{}');}catch(_){return {};}}
  function save(q,list){try{var c=cache();c[q]=list;var ks=Object.keys(c);if(ks.length>60)delete c[ks[0]];
    for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf('vesc_yts_')===0&&k!==CK){localStorage.removeItem(k);i--;}}
    localStorage.setItem(CK,JSON.stringify(c));}catch(_){}}

  function search(q){
    q=String(q||'').trim().replace(/\s+/g,' ').slice(0,120);
    var low=q.toLowerCase(),hit=cache()[low];
    if(hit)return Promise.resolve(hit);
    if(!key())return Promise.reject('nokey');
    var u=API+'?part=snippet&type=video&videoEmbeddable=true&maxResults=6&safeSearch=moderate'+
      '&fields=items(id/videoId,snippet(title,channelTitle,thumbnails/default/url))'+
      '&q='+encodeURIComponent(q)+'&key='+encodeURIComponent(key());
    return fetch(u).then(function(r){
      if(r.status===403)return r.json().then(function(j){var why=(((j||{}).error||{}).errors||[{}])[0].reason||'';throw why==='quotaExceeded'||why==='dailyLimitExceeded'?'quota':'blocked';});
      if(!r.ok)throw 'net';return r.json();
    }).then(function(j){
      var list=((j&&j.items)||[]).filter(function(it){return it.id&&it.id.videoId;}).map(function(it){
        return {id:it.id.videoId,t:unesc(it.snippet.title),c:unesc(it.snippet.channelTitle),i:(it.snippet.thumbnails&&it.snippet.thumbnails.default||{}).url||''};});
      save(low,list);return list;
    });
  }
  window.vescSongSearch=search;

  var css=document.createElement('style');
  css.textContent='.vss{display:flex;flex-direction:column;gap:4px;margin-top:8px;max-height:260px;overflow:auto;overscroll-behavior:contain}'+
    '.vss[hidden]{display:none}'+
    '.vss button{display:flex;align-items:center;gap:10px;width:100%;padding:6px;border:0;border-radius:10px;background:rgba(255,255,255,.04);color:inherit;font:inherit;text-align:left;cursor:pointer}'+
    '.vss button:hover,.vss button:focus-visible{background:rgba(255,255,255,.1);outline:none}'+
    '.vss img{flex:none;width:64px;height:36px;border-radius:6px;object-fit:cover;background:#111}'+
    '.vss b{display:block;font-size:.82rem;font-weight:600;line-height:1.3;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}'+
    '.vss small{display:block;font-size:.72rem;opacity:.65;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
    '.vss .vsm{padding:8px 6px;font-size:.8rem;opacity:.75}'+
    '.vss .vsx{align-self:flex-end;width:auto;padding:2px 8px;font-size:.72rem;opacity:.6;background:none}';
  (document.head||document.documentElement).appendChild(css);

  window.vescSongBox=function(form,onPick,opts){
    opts=opts||{};var inp=form.querySelector('input');if(!inp)return;
    inp.placeholder=opts.placeholder||'Search a song or paste a YouTube link';
    inp.setAttribute('aria-label','Search for a song, or paste a YouTube link');
    var btn=form.querySelector('button[type=submit],button');if(btn&&btn.textContent.trim()==='Play')btn.textContent='Go';
    var box=document.createElement('div');box.className='vss';box.hidden=true;box.setAttribute('role','listbox');box.setAttribute('aria-label','Song results');
    form.insertAdjacentElement('afterend',box);
    function msg(t){box.innerHTML='';var d=document.createElement('div');d.className='vsm';d.textContent=t;box.appendChild(d);box.hidden=false;}
    function close(){box.hidden=true;box.innerHTML='';}
    form.addEventListener('submit',function(e){
      e.preventDefault();e.stopImmediatePropagation();
      var v=inp.value.trim();if(!v)return;
      var id=ytId(v);if(id){inp.value='';inp.blur();close();onPick(id,'');return;}
      msg('Searching…');
      search(v).then(function(list){
        if(!list.length){msg('Nothing found. Try the artist and song name.');return;}
        box.innerHTML='';
        list.forEach(function(s){var b=document.createElement('button');b.type='button';b.setAttribute('role','option');
          var im=document.createElement('img');im.alt='';im.loading='lazy';if(/^https:/.test(s.i))im.src=s.i;
          var tx=document.createElement('span');var bt=document.createElement('b');bt.textContent=s.t;var sm=document.createElement('small');sm.textContent=s.c;tx.appendChild(bt);tx.appendChild(sm);
          b.appendChild(im);b.appendChild(tx);
          b.onclick=function(){inp.value='';close();onPick(s.id,s.t);};box.appendChild(b);});
        var x=document.createElement('button');x.type='button';x.className='vsx';x.textContent='Close results';x.onclick=close;box.appendChild(x);
      },function(err){
        msg(err==='nokey'?'Song search isn’t switched on yet. Paste a YouTube link for now.':
            err==='quota'?'Song search is resting for today. Paste a YouTube link instead.':
            err==='blocked'?'Song search isn’t allowed from here. Paste a YouTube link instead.':
            'Couldn’t search right now. Check your connection and try again.');
      });
    },true);
  };
})();
