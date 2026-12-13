(function(){
  // Tour: renders dates from tour-dates.json. Empty list keeps the "No dates announced yet" state.
  var list=document.getElementById('tour-list'), empty=document.getElementById('tour-empty');
  if(list&&empty){
    fetch('tour-dates.json',{cache:'no-cache'}).then(function(r){return r.json()}).then(function(d){
      var dates=(d.dates||[]).filter(function(x){return x&&x.date&&x.venue}).sort(function(a,b){return a.date<b.date?-1:1});
      if(!dates.length)return;
      dates.forEach(function(x){
        var li=document.createElement('li'),dt=new Date(x.date+'T12:00:00');
        var a=document.createElement('span');a.className='d';
        a.textContent=dt.toLocaleDateString('en-US',{month:'short',day:'numeric'})+(x.date.slice(0,4)!==String(new Date().getFullYear())?' '+x.date.slice(0,4):'');
        var v=document.createElement('span');v.className='v';v.textContent=x.venue;
        var c=document.createElement('span');c.className='c';c.textContent=[x.city,x.region].filter(Boolean).join(', ')+(x.note?' · '+x.note:'');
        v.appendChild(c);li.appendChild(a);li.appendChild(v);
        if(x.ticketUrl){var t=document.createElement('a');t.className='btn';t.href=x.ticketUrl;t.rel='noopener';t.textContent='Tickets';li.appendChild(t)}
        list.appendChild(li);
      });
      list.hidden=false;empty.hidden=true;
    }).catch(function(){});
  }
  var f=document.getElementById('signup-form');
  if(f){
    var url='https://joshfreeman-signup.tesseractprogram.workers.dev/subscribe';
    f.addEventListener('submit',function(e){
      e.preventDefault();
      var email=(f.elements.email.value||'').trim(); if(!email)return;
      var name=(f.elements.name&&f.elements.name.value||'').trim();
      var website=f.elements.website?f.elements.website.value:'';
      var btn=f.querySelector('button[type="submit"]');
      var note=document.getElementById('signup-note');
      if(btn)btn.disabled=true;
      fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:email,name:name,website:website,source:location.pathname})})
        .then(function(r){return r.json().catch(function(){return {ok:false,error:'Something went wrong. Please try again.'};});})
        .then(function(d){
          if(d&&d.ok){
            var p=document.createElement('p');
            p.className='lede';
            p.textContent="Thanks, you're on the list.";
            f.replaceWith(p);
          }else{
            if(note)note.textContent=(d&&d.error)||'Something went wrong. Please try again.';
            if(btn)btn.disabled=false;
          }
        })
        .catch(function(){
          if(note)note.textContent='Something went wrong. Please try again.';
          if(btn)btn.disabled=false;
        });
    });
  }
  function widget(url){
    return 'https://w.soundcloud.com/player/?url='+encodeURIComponent(url)+'&color=%23b82222&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false';
  }
  document.querySelectorAll('[data-sc]').forEach(function(root){
    var frame=root.querySelector('iframe');
    var buttons=root.querySelectorAll('[data-track]');
    if(!frame||!buttons.length)return;
    function load(btn){
      frame.src=widget(btn.getAttribute('data-track'));
      buttons.forEach(function(b){b.setAttribute('aria-pressed', b===btn?'true':'false');});
    }
    buttons.forEach(function(b){b.addEventListener('click',function(){load(b);});});
  });
})();
