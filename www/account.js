// account.js -- shared renderer for the F2 account pages.
// body[data-acct] = settings | billing | certificates. Loaded after
// www/roadmap-data.js (RM) + www/roadmap-curriculum.js (RM2) + dashboard.css + account.css.
// Auth-gated: anon -> redirect to /signin.html?next=<self>.
(function(){
  'use strict';
  var RM=window.RM||{};
  var ACCT=document.body.getAttribute('data-acct')||'';
  function el(id){return document.getElementById(id);}
  function esc(t){return String(t==null?'':t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');}
  function setText(id,t){var e=el(id);if(e)e.textContent=t;}
  function fmtDate(sec){try{return new Date((sec>2e10?sec:sec*1000)).toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'});}catch(e){return '';}}

  // ---- role-page links (cert track id -> level key -> slug) ----
  var SLUG={foundations:'new-to-r',analyst:'data-analyst',ds:'data-scientist',ts:'forecaster',researcher:'researcher','product-ds':'product-data-scientist',developer:'r-developer'};
  var LV=['foundations','analyst','ds','ts','researcher','product-ds','developer'];
  var TRACK2KEY={}; LV.forEach(function(k){var L=RM.byKey&&RM.byKey(k);if(L&&L.track)TRACK2KEY[L.track]=k;});
  function rolePageForTrack(tid){var k=TRACK2KEY[tid];return k?('/roadmap/'+SLUG[k]+'.html'):'/roadmap/';}

  // ---- auth token (for mutations; mirrors auth-hydrate readAccessToken) ----
  function readToken(){try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(!k||k.indexOf('sb-')!==0||k.indexOf('-auth-token')<0)continue;var raw=localStorage.getItem(k);if(!raw)continue;var p=JSON.parse(raw);if(p&&typeof p.access_token==='string')return p.access_token;if(Array.isArray(p)&&typeof p[0]==='string')return p[0];}}catch(e){}return null;}
  function hdr(extra){var t=readToken();var h={Accept:'application/json'};if(t)h.Authorization='Bearer '+t;if(extra)for(var k in extra)h[k]=extra[k];return h;}
  // A token the API accepts: the stored one while it is current; an expired one, or one the server refused (`rejected`),
  // is renewed by window.rsAuth.freshToken (www/auth-hydrate.js, deferred: there by DOMContentLoaded), which writes the
  // new session back to storage (so hdr() reads it). null: no session, or the renewal failed.
  function stale(t){try{var p=JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));return typeof p.exp==='number'&&p.exp*1000-Date.now()<60000;}catch(e){return false;}}
  function freshToken(rejected){
    var t=readToken();
    if(!t)return Promise.resolve(null);
    if(!rejected&&!stale(t))return Promise.resolve(t);
    return new Promise(function(res){
      function go(){var a=window.rsAuth;if(a&&a.freshToken)a.freshToken(rejected).then(res,function(){res(null);});else res(rejected?null:t);}
      if(window.rsAuth||document.readyState==='complete')go();else document.addEventListener('DOMContentLoaded',go);
    });
  }
  function a401(){var e=new Error('401');e.a401=true;return e;}
  function signedIn(me){if(!me||!me.user)throw a401();return me;}
  // run() with a current token; when the server refuses it (a401), the token is renewed once and run() goes again.
  // Rejects with a401 only when there is no session or the renewal failed.
  function authed(run){
    return freshToken().then(function(t){
      if(!t)throw a401();
      return run().catch(function(e){if(!(e&&e.a401))throw e;return freshToken(t).then(function(t2){if(!t2)throw e;return run();});});
    });
  }
  // every call (the session, billing portal, cert mint, email prefs) takes a current token
  function api(path,opts){opts=opts||{};return freshToken().then(function(){opts.credentials='same-origin';opts.headers=hdr(opts.headers);return fetch(path,opts);}).then(function(r){if(r.status===401)throw a401();if(!r.ok)throw new Error(path+' '+r.status);return r.status===204?{}:r.json();});}
  function toSignin(){location.replace('/signin.html?next='+encodeURIComponent(location.pathname));}

  function ic(id){return '<svg><use href="#'+id+'"/></svg>';}
  var ARR='<span class="arr">'+ic('i-arr')+'</span>';
  function toast(msg){var t=document.createElement('div');t.className='toast';t.textContent=msg;document.body.appendChild(t);requestAnimationFrame(function(){t.classList.add('show');});setTimeout(function(){t.classList.remove('show');setTimeout(function(){t.remove();},250);},2600);}
  function absUrl(u){if(!u)return '';return /^https?:/i.test(u)?u:('https://r-statistics.co'+(u.charAt(0)==='/'?'':'/')+u);}

  // ===================== SETTINGS =====================
  function renderSettings(me, sess){
    var u=me.user||{};
    var name=u.display_name||(u.email?u.email.split('@')[0]:'You');
    var initials=(name||'?').trim().split(/[\s@._-]+/).filter(Boolean).slice(0,2).map(function(x){return x[0];}).join('').toUpperCase()||'?';
    el('ac-profile').innerHTML=
      '<span class="ck">Profile</span><h2 class="disp">Your profile</h2><div class="subt">How you appear on certificates and your account.</div>'+
      '<div class="prof"><span class="pav">'+esc(initials)+'</span><span class="pn"><b>'+esc(name)+'</b><span>'+esc(u.email||'')+'</span></span></div>'+
      '<div class="frow"><div class="field"><span class="lbl">Display name</span><span class="val">'+esc(name)+'</span></div>'+
      '<div class="field"><span class="lbl">Email</span><span class="val">'+esc(u.email||'')+'</span></div></div>'+
      '<div class="note">Your name and email come from your sign-in. Certificates are issued in this name.</div>';

    var list=(sess&&sess.sessions)||[];
    var others=list.filter(function(s){return !s.current;});
    el('ac-sessions').innerHTML = list.length ? list.map(function(s){
      return '<div class="sess"><span class="si">'+ic('i-device')+'</span><span class="sd"><b>'+esc(s.device||'Unknown device')+'</b>'+
        '<span>Last active '+fmtDate(s.last_seen_at||s.created_at)+(s.current?' &middot; this device':'')+'</span></span>'+
        (s.current?'<span class="cur">Current</span>':'<button class="rev" data-sid="'+esc(s.session_id)+'">Sign out</button>')+'</div>';
    }).join('') : '<div class="empty">No other active sessions.</div>';

    var acts='<button class="btn btn-out" id="ac-signout">'+ic('i-logout')+' Sign out</button>';
    if(others.length) acts='<button class="btn btn-out" id="ac-revall">Sign out all other devices</button>'+acts;
    el('ac-secactions').innerHTML=acts;

    el('ac-sessions').querySelectorAll('.rev').forEach(function(b){
      b.addEventListener('click',function(){
        var sid=b.getAttribute('data-sid'); b.disabled=true;
        api('/api/me/sessions/'+encodeURIComponent(sid),{method:'DELETE'}).then(function(){toast('Signed out that device');load();}).catch(function(){b.disabled=false;toast('Could not sign out that device');});
      });
    });
    var ra=el('ac-revall'); if(ra) ra.addEventListener('click',function(){ra.disabled=true;api('/api/me/sessions-revoke-all',{method:'POST'}).then(function(){toast('Signed out other devices');load();}).catch(function(){ra.disabled=false;toast('Could not complete that');});});
    var so=el('ac-signout'); if(so) so.addEventListener('click',function(){if(window.__auth&&window.__auth.signOut)window.__auth.signOut();else{toSignin();}});
  }

  // ===================== BILLING =====================
  function renderBilling(me){
    var pro=!!me.pro, until=me.pro_until;
    if(pro){
      el('ac-plan').innerHTML=
        '<div class="plan"><div class="pinfo"><span class="badge pro">'+ic('i-spark')+' Pro</span>'+
        '<b class="dp" style="margin-top:10px">Pro is active</b>'+
        '<div class="psub">'+(until?('Access through <b>'+esc(fmtDate(until))+'</b>.'):'Your Pro access is active.')+'</div></div>'+
        '<button class="btn btn-out" id="ac-portal">Manage billing</button></div>'+
        '<div class="note" style="margin-top:18px" id="ac-portal-note">Update your card, switch plans, download invoices, or cancel from the billing portal. Anything else, <a href="mailto:support@r-statistics.co?subject=Billing">email support</a>.</div>';
      var pb=el('ac-portal');
      if(pb) pb.addEventListener('click',function(){
        pb.disabled=true; pb.textContent='Opening…';
        api('/api/billing/portal').then(function(r){
          if(r&&r.url){ location.href=r.url; return; }
          pb.style.display='none';
          el('ac-portal-note').innerHTML='Self-service billing is not linked to this account yet. <a href="mailto:support@r-statistics.co?subject=Billing">Email support</a> and we will sort it within 24 hours.';
        }).catch(function(){
          pb.disabled=false; pb.textContent='Manage billing';
          toast('Could not open the billing portal');
        });
      });
    } else {
      el('ac-plan').innerHTML=
        '<div class="plan"><div class="pinfo"><span class="badge free">Free</span>'+
        '<b class="dp" style="margin-top:10px">You are on the free plan</b>'+
        '<div class="psub">R Foundations is free in full, and every section of every other track starts with a free lesson.</div></div>'+
        '<a class="btn btn-primary" href="/pricing.html">See the Program '+ic('i-arr')+'</a></div>'+
        '<ul class="unlocks">'+
          '<li>'+ic('i-check')+' Auto-graded exercises with hints and solutions</li>'+
          '<li>'+ic('i-check')+' Every specialization section, start to finish</li>'+
          '<li>'+ic('i-check')+' Portfolio projects that become your CV</li>'+
          '<li>'+ic('i-check')+' Shareable, verifiable certificates</li>'+
        '</ul>';
    }
  }

  // ===================== CERTIFICATES =====================
  function renderCerts(certsR, tracksR){
    var items=(certsR&&certsR.items)||[];
    var tracks=(tracksR&&tracksR.tracks)||[];
    var inProg=tracks.filter(function(t){return t.pct>0&&!t.minted&&!t.claimable;});
    // claimable comes from the server (eligible, open, covered by the plan, not minted)
    var claimable=tracks.filter(function(t){return t.claimable!=null?t.claimable:(t.eligible&&!t.minted);});
    var scores=items.map(function(c){return c.score;}).filter(function(s){return s!=null;});
    var avg=scores.length?Math.round(scores.reduce(function(a,b){return a+b;},0)/scores.length):null;

    el('ac-stats').innerHTML=
      '<div class="stat"><b class="mono">'+items.length+'</b><span>Earned</span></div>'+
      '<div class="stat"><b class="mono">'+inProg.length+'</b><span>In progress</span></div>'+
      '<div class="stat"><b class="mono">'+(avg!=null?avg+'%':'&ndash;')+'</b><span>Average score</span></div>';

    el('ac-claim').innerHTML=claimable.map(function(t){
      return '<div class="claim"><span class="ci">'+ic('i-trophy')+'</span><span class="ct"><b>'+esc(t.name)+' is ready to claim</b><span>You passed the graded checks for this track. Claim your certificate.</span></span>'+
        '<button class="btn btn-primary btn-sm" data-claim="'+esc(t.id)+'">Claim certificate</button></div>';
    }).join('');
    el('ac-claim').querySelectorAll('[data-claim]').forEach(function(b){
      b.addEventListener('click',function(){var id=b.getAttribute('data-claim');b.disabled=true;b.textContent='Minting...';
        api('/api/cert/mint',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({track_id:id})}).then(function(){toast('Certificate issued');load();}).catch(function(){b.disabled=false;b.textContent='Claim certificate';toast('Could not issue it yet. Please try again.');});
      });
    });

    if(items.length){
      el('ac-earned').innerHTML=items.map(function(c){
        var nm=c.track_name||c.track;
        // seal codes match _build/tracks-source.json
        var code={'r-fundamentals':'RF','data-analyst':'DA','data-scientist':'DS','forecaster':'FC','researcher':'RS','product-data-scientist':'PD','r-developer':'RD'}[c.track]||String(nm).split(/\s+/).filter(function(w){return /^[A-Za-z]/.test(w);}).map(function(w){return w.charAt(0);}).join('').slice(0,2).toUpperCase();
        var v=absUrl(c.verify_url||('/cert/'+c.public_id));
        var d=new Date((c.issued_at>2e10?c.issued_at:c.issued_at*1000));
        var li='https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name='+encodeURIComponent(nm)+'&organizationName='+encodeURIComponent('r-statistics.co')+'&certUrl='+encodeURIComponent(v)+'&certId='+encodeURIComponent(c.public_id||'')+(c.issued_at?('&issueYear='+d.getFullYear()+'&issueMonth='+(d.getMonth()+1)):'');
        return '<div class="ccard"><div class="frame"><span class="cfl">'+'<svg viewBox="0 0 160 160" width="64" height="64" aria-hidden="true"><circle cx="80" cy="80" r="76" fill="#0F3F2A" stroke="#C9A85E" stroke-width="3"/>'+'<circle cx="80" cy="80" r="56" fill="#134A33" stroke="#C9A85E" stroke-width="3"/><text x="80" y="92" text-anchor="middle" font-family="Cormorant Garamond,Georgia,serif" font-weight="600" font-size="58" fill="#E9D49A">R</text>'+'<text x="80" y="121" text-anchor="middle" font-family="Plus Jakarta Sans,Inter,sans-serif" font-weight="800" font-size="16" letter-spacing="3" fill="#D9BE7C">'+esc(code)+'</text></svg>'+'</span>'+
          '<span class="cfr"><span class="clbl">Professional certificate</span><span class="cnm">'+esc(nm)+'</span>'+
          '<span class="awd">Verify at <b>'+esc((v||'').replace(/^https?:\/\//,''))+'</b></span></span></div>'+
          '<div class="cmeta">'+(c.score!=null?'<span class="score">'+c.score+'% score</span>':'')+'<span>Earned '+fmtDate(c.issued_at)+'</span></div>'+
          '<div class="cacts"><a class="btn btn-primary btn-sm" href="'+v+'" target="_blank" rel="noopener">'+ic('i-arr')+' Share link</a>'+
          '<a class="btn btn-out btn-sm" href="'+li+'" target="_blank" rel="noopener">Add to LinkedIn</a>'+
          '<a class="btn btn-out btn-sm" href="'+v+'" target="_blank" rel="noopener">'+ic('i-shield')+' Verify</a></div></div>';
      }).join('');
    } else {
      el('ac-earned').innerHTML='<div class="empty">No certificates yet. Finish a track to earn your first, then it will be verifiable and shareable from here.</div>';
    }

    var pe=el('ac-progress'), ph=el('ac-progress-hd');
    if(inProg.length){
      if(ph)ph.style.display='';
      pe.innerHTML=inProg.map(function(t){
        // pct is a 0..1 ratio from /api/me/tracks
        var p=Math.floor((t.pct||0)*100), why=t.block==='closed'?' &middot; opens when the track is published':t.block==='needs_pro'?' &middot; certificate comes with Pro':t.block==='needs_track'?' &middot; not in your plan':'';
        return '<a class="row" href="'+esc(t.roadmap_url||rolePageForTrack(t.id))+'"><span class="ic">'+ic('i-compass')+'</span><span class="rt"><b>'+esc(t.name)+'</b><span>'+(t.solved||0)+' of '+(t.total_exercises||0)+' graded checks &middot; '+p+'%'+why+'</span></span>'+ARR+'</a>';
      }).join('');
    } else { if(ph)ph.style.display='none'; pe.innerHTML=''; }
  }

  // ===================== load =====================
  // ---- email preferences (the consent categories the lifecycle emails obey;
  // backed by /api/me/email-prefs -> users.email_progress/_nurture/_offers) ----
  var PREF_META=[
    ['progress','Progress notes','Milestones you hit, the monthly practice recap, and a note if you ever reach the free practice cap.'],
    ['nurture','Practice reminders','A short daily exercise and a weekly guided tour of the best content for you. Off unless you want them.'],
    ['offers','Offers','Discounts and deadline reminders when something you have is about to change. Off unless you want them.']
  ];
  function renderEmailPrefs(p){
    var host=el('ac-emailprefs'); if(!host)return;
    host.innerHTML=PREF_META.map(function(m){
      return '<label style="display:flex;gap:12px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--line,#e4e7ee);cursor:pointer">'+
        '<input type="checkbox" data-pref="'+m[0]+'"'+(p[m[0]]?' checked':'')+' style="margin-top:3px;width:16px;height:16px;accent-color:#2056d2;cursor:pointer">'+
        '<span><b style="font-size:14px">'+m[1]+'</b><br><span class="note" style="margin-top:2px;display:inline-block">'+m[2]+'</span></span></label>';
    }).join('')+'<div class="note">Account and billing email has no toggle. The unsubscribe link in any email turns all three of these off at once.</div>';
    host.querySelectorAll('[data-pref]').forEach(function(cb){
      cb.addEventListener('change',function(){
        var body={}; body[cb.getAttribute('data-pref')]=cb.checked;
        cb.disabled=true;
        api('/api/me/email-prefs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
          .then(function(np){cb.disabled=false;cb.checked=!!np[cb.getAttribute('data-pref')];toast('Email preferences saved');})
          .catch(function(){cb.disabled=false;cb.checked=!cb.checked;toast('Could not save, try again');});
      });
    });
  }

  function load(){
    // signed out only with no session, or when the server still refuses the token after one renewal (authed)
    if(ACCT==='settings'){
      authed(function(){return Promise.all([api('/api/me').then(signedIn),api('/api/me/sessions').catch(function(){return {sessions:[]};})]);}).then(function(r){
        renderSettings(r[0],r[1]);
      }).catch(fail);
      api('/api/me/email-prefs').then(renderEmailPrefs).catch(function(){
        var e=el('ac-emailprefs'); if(e)e.innerHTML='<div class="note">Could not load email preferences. Refresh to retry.</div>';
      });
    } else if(ACCT==='billing'){
      authed(function(){return api('/api/me').then(signedIn);}).then(function(me){ renderBilling(me); }).catch(fail);
    } else if(ACCT==='certificates'){
      authed(function(){return Promise.all([api('/api/me').then(signedIn),api('/api/me/certificates'),api('/api/me/tracks')]);}).then(function(r){
        renderCerts(r[1],r[2]);
      }).catch(fail);
    }
  }
  function fail(e){ if(e&&e.a401)return toSignin(); console.error('[account]',e); var m=el('ac-error'); if(m){m.style.display='';m.textContent='Could not load this page. Please refresh.';} }

  // review-only fixtures so the F2 layouts can be eyeballed on the preview
  // (auth does not complete on the pages.dev subdomain). ?demo=1 | ?demo=pro
  if(/[?&]demo=(1|pro)/.test(location.search)){
    var dn=Math.floor(Date.now()/1000), dpro=/[?&]demo=pro/.test(location.search);
    var dme={user:{display_name:'Selva Prabhakaran',email:'selva@example.com'},pro:dpro,pro_until:dpro?dn+31000000:null};
    if(ACCT==='settings')renderSettings(dme,{sessions:[{device:'Chrome on Windows',last_seen_at:dn,created_at:dn-2000000,current:true},{device:'Safari on iPhone',session_id:'demo2',last_seen_at:dn-90000,created_at:dn-900000}]});
    else if(ACCT==='billing')renderBilling(dme);
    else if(ACCT==='certificates')renderCerts({items:[{public_id:'RST-2026-DEMO01',track:'r-fundamentals',track_name:'Certified R Fundamentals',issued_at:dn-3000000,score:94,verify_url:'https://r-statistics.co/cert/RST-2026-DEMO01'},{public_id:'RST-2026-DEMO02',track:'data-analyst',track_name:'Certified R Data Analyst',issued_at:dn-1000000,score:88,verify_url:'https://r-statistics.co/cert/RST-2026-DEMO02'}]},{tracks:[{id:'data-scientist',name:'Certified R Data Scientist',roadmap_url:'/roadmap/v2/data-scientist.html',pct:0.46,solved:356,total_exercises:773,block:null,claimable:false},{id:'forecaster',name:'Certified R Forecaster',roadmap_url:'/roadmap/v2/forecaster.html',pct:0.84,solved:241,total_exercises:287,eligible:true,block:null,claimable:true,minted:null},{id:'researcher',name:'Certified R Researcher',roadmap_url:'/roadmap/v2/researcher.html',pct:0.25,solved:2,total_exercises:8,block:'closed',claimable:false}]});
  } else { load(); }

  var prog=el('prog'); if(prog){var os=function(){var h=document.documentElement,m=h.scrollHeight-h.clientHeight;prog.style.width=(m>0?(h.scrollTop/m*100):0)+'%';};window.addEventListener('scroll',os,{passive:true});os();}
})();
