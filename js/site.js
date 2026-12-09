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
  // Sign up: no list service yet. With data-endpoint set, POST there; otherwise open a pre-filled email.
  var f=document.getElementById('signup-form');
  if(f){
    f.addEventListener('submit',function(e){
      e.preventDefault();
      var email=f.elements.email.value.trim(); if(!email)return;
      var ep=f.getAttribute('data-endpoint');
      if(ep){
        fetch(ep,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:email})})
          .then(function(){document.getElementById('signup-note').textContent='Thanks. You are on the list.';f.reset()})
          .catch(function(){document.getElementById('signup-note').textContent='Something went wrong. Please try again.'});
        return;
      }
      var to=f.getAttribute('data-mailto');
      location.href='mailto:'+to+'?subject='+encodeURIComponent('Sign me up')+'&body='+encodeURIComponent('Please add me to the Josh Freeman list:\n'+email);
    });
  }
})();
