import {createClient} from '@supabase/supabase-js';
const CFG=window.HB_CHAT||{},HB=window.HB||{},$=(s,r=document)=>r.querySelector(s),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const mail=u=>'u'+[...new TextEncoder().encode(u)].map(x=>x.toString(16).padStart(2,'0')).join('')+'@users.imsad.lol';
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
const sb=CFG.client||createClient(CFG.url,CFG.key,{auth:{storageKey:'hb_auth',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
const LOCK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3"/><rect x="5" y="11" width="14" height="9" rx="2.4"/></svg>',BUB='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.7 7.1L4 20l1-4.8A8 8 0 1 1 21 12z"/><path d="M9 12h.01M13 12h.01M17 12h.01"/></svg>';
const SAY={chars:'use a-z, 0-9, _ and . only, 15 max',dots:'no .. and no . at the start or end',password:'password needs 8 characters or more',reserved:'that name is reserved',blocked:'you are banned, so you cannot make a new account',many:'too many accounts made here today',taken:'that name is already taken',failed:'something broke, try again','owner only':'only @felon can do that','owner ban':'only @felon can unban them','admin only':'you are not an admin','is admin':'they are an admin, take admin off them first','is owner':'that is the owner','is banned':'they are banned, unban them first',already:'they are already banned',nobody:'nobody has that name',one:'you already made an account here, log in',login:'log in first',banned:'you are banned from this chat',links:'no links in here',slow:'slow down a second',long:'too long, 200 max',empty:'',gone:''};
const say=e=>{const m=String(e&&e.message||e||'');return m in SAY?SAY[m]:/could not find the function/i.test(m)?'that command is not switched on yet':/invalid login|credentials/i.test(m)?'wrong username or password':/rate|too many/i.test(m)?'too many tries, wait a bit':'cannot reach the chat, try again';};
const PUB={Authorization:'Bearer '+CFG.key};
let dev=ls('hb_dev');if(!dev){dev=crypto.randomUUID();ls('hb_dev',dev);}
let me=null;
/* logged in until they log out: the account is remembered in the browser, so closing the site or a bad connection never logs anyone out */
const keep=()=>{try{return JSON.parse(ls('hb_prof')||'null');}catch(e){return null;}};
try{if(navigator.storage&&navigator.storage.persist&&!/firefox/i.test(navigator.userAgent))navigator.storage.persist().catch(()=>{});}catch(e){}

/* ---------- top right: register, login, and the account once you're in ---------- */
const slot=$('#acct');
function drawAcct(){
  slot.textContent='';
  if(!me){
    const l=el('button','pill ab','login'),r=el('button','pill ab reg','register');l.type=r.type='button';l.onclick=()=>openAuth('login');r.onclick=()=>openAuth('register');slot.append(l,r);
  }else{
    const n=el('span','pill ab who2'+(me.is_admin?' adm':''),'@'+me.username);if(me.is_admin)n.append(el('b','','admin'));
    const o=el('button','pill ab','log out');o.type='button';o.onclick=async()=>{await sb.auth.signOut({scope:'local'});};slot.append(n,o);
  }
}
const auth=el('div','pop authp');auth.hidden=true;auth.setAttribute('role','dialog');auth.setAttribute('aria-modal','true');auth.setAttribute('aria-label','Account');
auth.innerHTML='<div class="popbox"><canvas class="poprain" aria-hidden="true"></canvas><div class="pophd"><div><b data-t=""></b><span class="popsub"></span></div><button class="popx" type="button" aria-label="Close">✕</button></div><div class="tabs"><button type="button" data-m="login">login</button><button type="button" data-m="register">register</button></div><form><label>username<span class="fld"><i>@</i><input name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="16" required></span></label><label>password<span class="fld"><i>*</i><input name="password" type="password" minlength="8" maxlength="72" required><button type="button" class="eye">show</button></span></label><p class="rule"></p><p class="err" role="alert"></p><button class="go" type="submit"></button></form></div>';
document.body.append(auth);
const F=$('form',auth),err=$('.err',auth);let mode='login',arun=0,back=null;
function setMode(m){mode=m;const t=m==='login'?'log in':'make an account',b=$('.pophd b',auth);b.textContent=t;b.dataset.t=t;auth.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x.dataset.m===m));$('.go',auth).textContent=m==='login'?'log in':'register';F.password.autocomplete=m==='login'?'current-password':'new-password';err.textContent='';
  $('.rule',auth).textContent=m==='login'?'':'1 to 15 characters: a-z 0-9 _ .  You can never change your username, and there is no password reset, so save it.';$('.popsub',auth).textContent='';HB.type?HB.type($('.popsub',auth),m==='login'?'> who goes there':'> join the ghosts'):0;}
function openAuth(m){back=document.activeElement;setMode(m);auth.hidden=false;auth.classList.remove('out');void auth.offsetWidth;auth.classList.add('in');const run=++arun;if(HB.rain)HB.rain($('.poprain',auth),{fs:12,ms:60,fade:.08,color:'rgba(255,82,210,.5)',head:'#ffc2f2',stroke:'',warm:22,live:()=>!auth.hidden&&run===arun});if(matchMedia('(hover:hover)').matches)F.username.focus();}
function closeAuth(){auth.classList.remove('in');auth.classList.add('out');setTimeout(()=>{auth.hidden=true;auth.classList.remove('out');},230);if(back&&back.focus)back.focus({preventScroll:true});}
auth.addEventListener('click',e=>{if(e.target===auth||e.target.closest('.popx'))closeAuth();const t=e.target.closest('.tabs button');if(t)setMode(t.dataset.m);if(e.target.closest('.eye')){const p=F.password,s=p.type==='password';p.type=s?'text':'password';$('.eye',auth).textContent=s?'hide':'show';}});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!auth.hidden)closeAuth();});
F.username.addEventListener('input',()=>{const i=F.username,v=i.value.toLowerCase().replace(/[^a-z0-9_.]/g,'').slice(0,15);if(v!==i.value)i.value=v;});
F.addEventListener('submit',async e=>{
  e.preventDefault();const u=F.username.value.trim().toLowerCase(),p=F.password.value,go=$('.go',auth);if(go.disabled)return;err.textContent='';
  const bad=!/^[a-z0-9_.]{1,15}$/.test(u)?'chars':/^\.|\.$|\.\./.test(u)?'dots':p.length<8?'password':mode==='register'&&ls('hb_made')&&u!=='qm'?'one':'';
  if(bad&&!(mode==='login'&&bad==='password')){err.textContent=SAY[bad];return;}
  go.disabled=true;go.textContent='decrypting…';
  try{
    if(mode==='register'){
      const {data,error}=await sb.functions.invoke('register',{headers:PUB,body:{username:u,password:p,device:dev,key:u==='qm'?ls('hb_me')||'':''}});
      if(error)throw 'offline';if(data&&data.error)throw data.error;ls('hb_made','1');
    }
    const {data:si,error}=await sb.auth.signInWithPassword({email:mail(u),password:p});if(error)throw error;if(si&&si.session)sb.functions.invoke('register',{headers:PUB,body:{mode:'seen',device:dev,token:si.session.access_token}}).catch(()=>{});
    F.password.value='';closeAuth();if(!open)toggle(true);
  }catch(x){err.textContent=say(x);const b=$('.popbox',auth);if(!reduce)b.animate([{transform:'none'},{transform:'translateX(-7px)'},{transform:'translateX(6px)'},{transform:'translateX(-3px)'},{transform:'none'}],{duration:260});}
  go.disabled=false;go.textContent=mode==='login'?'log in':'register';
});

/* ---------- the chat box ---------- */
const btn=el('button','');btn.id='gcb';btn.type='button';btn.innerHTML=BUB+'<span>felony chat</span><b hidden></b>';
const box=el('section','');box.id='gc';box.setAttribute('aria-label','Felony chat');box.hidden=true;
box.innerHTML='<div class="gcin"><canvas class="poprain" aria-hidden="true"></canvas><header><div><b class="gct" data-t="felony chat">felony chat</b><span class="gcs"><i></i><span>connecting</span></span></div><button class="tbtn" type="button" hidden aria-label="Open the admin terminal">&gt;_</button><button class="bans" type="button" hidden>banned</button><button class="popx" type="button" aria-label="Close chat">✕</button></header><p class="glog"><span>chat started</span><time></time></p><div class="gcl" role="log" aria-live="polite" tabindex="0"></div><div class="gct2" hidden role="log" aria-label="Admin terminal" tabindex="0"><div class="gctl"></div></div><div class="gcc" hidden role="group" aria-label="Commands"></div><button class="down" type="button" hidden>new messages ↓</button><p class="gce" role="alert"></p><div class="grpl" hidden><span></span><button type="button" aria-label="Cancel reply">✕</button></div><form class="gcf"><i>&gt;</i><input maxlength="200" autocomplete="off" enterkeyhint="send" placeholder="say something" aria-label="Message"><button type="submit" aria-label="Send">send</button></form><button class="gck" type="button">'+LOCK+'<span>login or register to type</span></button></div>';
document.body.append(btn,box);
if(HB.snow)HB.snow(box,20);if(HB.lights)HB.lights(box,20,6);
const when=(d,y)=>d.toLocaleString([],{day:'numeric',month:'short',...(y||d.getFullYear()!==new Date().getFullYear()?{year:'numeric'}:{}),hour:'2-digit',minute:'2-digit'});
/* the moment the chat first went live */
{const d=new Date('2026-12-25T03:29:35Z'),t=$('.glog time',box);t.dateTime=d.toISOString();t.textContent=when(d,1);}
const list=$('.gcl',box),gf=$('.gcf',box),gi=$('input',gf),gerr=$('.gce',box),seen=new Map();let open=false,unread=0,crun=0,entered=document.body.classList.contains('in'),errT=0;
const flash=t=>{gerr.textContent=t;clearTimeout(errT);errT=setTimeout(()=>gerr.textContent='',3500);};
/* scrolling over the chat stays in the chat: the page behind never moves */
const scroller=t=>{for(let e=t;e&&e!==box;e=e.parentElement)if(e.scrollHeight>e.clientHeight+1&&/auto|scroll/.test(getComputedStyle(e).overflowY))return e;return null;};
const mainList=()=>[...box.querySelectorAll('.gct2,.gcl')].find(e=>e.offsetParent);
box.addEventListener('wheel',e=>{if(e.ctrlKey)return;const s=scroller(e.target);if(s&&(e.deltaY<0?s.scrollTop>0:s.scrollTop+s.clientHeight<s.scrollHeight-1))return;e.preventDefault();if(!s){const l=mainList();if(l)l.scrollTop+=e.deltaY*(e.deltaMode===1?16:1);}},{passive:false});
let ty=0;box.addEventListener('touchstart',e=>{ty=e.touches[0].clientY;},{passive:true});
box.addEventListener('touchmove',e=>{if(e.touches.length>1||e.target.closest('input,textarea'))return;const y=e.touches[0].clientY,d=ty-y,s=scroller(e.target);ty=y;if(!s||(d<0?s.scrollTop<=0:s.scrollTop+s.clientHeight>=s.scrollHeight-1)){if(e.cancelable)e.preventDefault();}},{passive:false});
const atEnd=()=>list.scrollHeight-list.scrollTop-list.clientHeight<60,toEnd=()=>{list.scrollTop=list.scrollHeight;$('.down',box).hidden=true;};
const GL='#%&$@!?/|<>*+=~^アカサタナ夜鬼夢';
function decrypt(n,t){if(reduce){n.textContent=t;return;}const c=[...t],N=Math.min(16,6+c.length/4);let k=0;const iv=setInterval(()=>{k++;const d=k/N*c.length;n.textContent=c.map((x,i)=>i<d||x===' '?x:GL[Math.random()*GL.length|0]).join('');if(k>=N){clearInterval(iv);n.textContent=t;}},32);}
const hue=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return 172+h%62;};
const HEART='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3 4.6 13a4.9 4.9 0 0 1 0-7 4.9 4.9 0 0 1 7 0l.4.5.4-.5a4.9 4.9 0 0 1 7 0 4.9 4.9 0 0 1 0 7z"/></svg><i></i>';let mine=new Set();
function add(m,live){
  if(seen.has(m.id))return;const stick=atEnd(),r=el('div','gm'+(m.is_admin?' adm':'')+(me&&m.user_id===me.id?' mine':'')),h=el('div','gmh'),n=el('b','','@'+m.username),b=el('p');
  if(!m.is_admin)n.style.setProperty('--h',hue(m.username));h.append(n);if(m.is_admin)h.append(el('em','','admin'));if(m.ghost)h.append(el('span','','ghost #'+m.ghost));
  const d=new Date(m.created_at);const tm=el('time','',when(d));tm.dateTime=m.created_at;tm.title=d.toLocaleString();h.append(tm);
  const w=el('div','gmb'),k=el('button','glk');k.type='button';k.innerHTML=HEART;k.onclick=()=>like(r);const a=el('button','grb');a.type='button';a.innerHTML=ARROW;a.title='reply';a.setAttribute('aria-label','Reply to @'+m.username);a.onclick=()=>me?setRep(r._m):openAuth(ls('hb_made')?'login':'register');w.append(b,a,k);
  r.append(h,w);r.dataset.u=m.username;seen.set(m.id,r);
  let nx=null;for(const x of list.children)if(+x.dataset.id>m.id){nx=x;break;}r.dataset.id=m.id;list.insertBefore(r,nx);
  if(live){r.classList.add('new');decrypt(b,m.body);}else b.textContent=m.body;tools(r,m);mark(r);hearts(r);quote(r);if(live&&m.reply_to&&!seen.has(m.reply_to)&&!par.has(m.reply_to))parents().then(()=>quote(r));
  while(list.children.length>200){const f=list.firstElementChild;seen.delete(+f.dataset.id);f.remove();}
  if(stick||me&&m.user_id===me.id)toEnd();else if(live)$('.down',box).hidden=false;
  if(live&&!open){unread++;const u=$('b',btn);u.textContent=unread>99?'99+':unread;u.hidden=false;btn.classList.remove('hit');void btn.offsetWidth;btn.classList.add('hit');}
  empty();
}
/* likes: press once to like, again to take it back */
function hearts(r){const k=$('.glk',r),n=r._m.likes||0,on=mine.has(r._m.id);k.classList.toggle('on',on);$('i',k).textContent=n||'';k.setAttribute('aria-pressed',on);k.setAttribute('aria-label',(on?'Unlike':'Like')+' this message, '+n+' like'+(n===1?'':'s'));k.hidden=!!r._m.banned;byAdmin(r);$('.grb',r).hidden=!!r._m.banned;}
/* shows for everybody when an admin likes a message */
const names=m=>Array.isArray(m.admin_likes)?m.admin_likes:[];
function byAdmin(r){
  const a=r._m.banned?[]:names(r._m);let o=$('.lba',r);if(!a.length){if(o)o.remove();return;}
  if(!o){o=el('div','lba');$('.gmb',r).after(o);}const key=a.join();if(o.dataset.k===key)return;o.dataset.k=key;
  o.innerHTML=HEART.replace('<i></i>','');o.append(el('span','',a.length>1?'liked by '+a.length+' admins':'liked by admin'));a.slice(0,3).forEach(n=>o.append(el('b','','@'+n)));if(a.length>3)o.append(el('b','','+'+(a.length-3)));o.title=a.map(n=>'@'+n).join(', ');
}
/* replies: the little box on top of a message shows what it answers, press it to jump there */
const ARROW='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 8V4L3 11l7 7v-4.2c5 0 8.4 1.6 11 5.2-1-5.6-4.2-10.2-11-11z"/></svg>';
let par=new Map(),rep=null,hasRep=true;
function quote(r){
  const id=r._m.reply_to,s=id&&seen.get(id),p=s?s._m:id&&par.get(id);let q=$('.gqt',r);if(!p){if(q)q.remove();r.classList.remove('tome');return;}
  if(!q){q=el('button','gqt');q.type='button';q.append(el('b'),el('span'));q.onclick=()=>jump(r._m.reply_to);r.insertBefore(q,$('.gmb',r));}
  $('b',q).textContent='@'+p.username;$('span',q).textContent=p.body;r.classList.toggle('tome',!!(p&&me&&p.user_id===me.id&&r._m.user_id!==me.id));
}
async function parents(){const ids=[...new Set([...seen.values()].map(r=>r._m.reply_to).filter(i=>i&&!seen.has(i)&&!par.has(i)))];if(!ids.length)return;const {data}=await sb.from('messages').select('id,user_id,username,body').in('id',ids);(data||[]).forEach(p=>par.set(p.id,p));}
function jump(id){const x=seen.get(id);if(!x){flash('that message is too far back');return;}list.scrollTo({top:list.scrollTop+x.getBoundingClientRect().top-list.getBoundingClientRect().top-list.clientHeight/2+x.offsetHeight/2,behavior:reduce?'auto':'smooth'});x.classList.remove('gjump');void x.offsetWidth;x.classList.add('gjump');}
function setRep(m){rep=m;const b=$('.grpl',box),s=$('span',b),stick=atEnd();b.hidden=!m;s.textContent='';if(m){s.append('replying to ',el('b','','@'+m.username),' '+m.body);gi.focus();}if(stick)toEnd();}
$('.grpl button',box).onclick=()=>{setRep(null);gi.focus();};gi.addEventListener('keydown',e=>{if(e.key==='Escape'&&rep){e.stopPropagation();setRep(null);}});
async function like(r){
  if(!me){openAuth(ls('hb_made')?'login':'register');return;}if(r._busy)return;r._busy=1;const m=r._m,on=!mine.has(m.id),was=m.likes||0,wasA=m.admin_likes,k=$('.glk',r);r._adm=undefined;if(me.is_admin&&hasRep)m.admin_likes=!on?names(m).filter(n=>n!==me.username):[...names(m).filter(n=>n!==me.username),me.username];
  on?mine.add(m.id):mine.delete(m.id);m.likes=Math.max(0,was+(on?1:-1));hearts(r);if(on){k.classList.remove('beat');void k.offsetWidth;k.classList.add('beat');}
  const {data,error}=await sb.rpc('set_like',{p_id:m.id,p_on:on});if(error){on?mine.delete(m.id):mine.add(m.id);m.likes=was;m.admin_likes=wasA;if(/gone/.test(error.message))drop(m.id);else flash(say(error));}else m.likes=data;if(!error&&r._adm!==undefined)m.admin_likes=r._adm;hearts(r);r._busy=0;
}
/* red (banned) bubble, only the admin ever gets sent these */
function mark(r){const h=$('.gmh',r),o=$('.bnd',h),on=!!r._m.banned;r.classList.toggle('isb',on);if(on&&!o)h.insertBefore(el('i','bnd','(banned)'),h.children[1]||null);else if(!on&&o)o.remove();}
function drop(id){id=+id;par.delete(id);if(rep&&rep.id===id)setRep(null);const r=seen.get(id);if(!r)return;seen.delete(id);for(const x of seen.values())if(x._m.reply_to===id)quote(x);r.classList.add('gone');setTimeout(()=>{r.remove();empty();},reduce?0:320);}
function empty(){let e=$('.none',list);if(seen.size){if(e)e.remove();}else if(!e){list.append(el('div','none','> nobody has said anything yet'));}}
/* only the admin login gets these, and the database checks it again */
function sure(b,t,fn){let a=0;b.onclick=async()=>{if(!a){a=1;b.textContent='sure?';setTimeout(()=>{if(a===1){a=0;b.textContent=t;}},2500);return;}a=2;b.disabled=true;const {error}=await fn();if(error){flash(say(error));b.disabled=false;}a=0;b.textContent=t;};}
function tools(r,m){r._m=m;const o=$('.gx2',r);if(o)o.remove();if(!me||!me.is_admin)return;const t=el('div','gx2'),d=el('button','','delete');d.type='button';d.onclick=async()=>{d.disabled=true;const {error}=await sb.rpc('delete_message',{p_id:m.id});if(error){d.disabled=false;flash(say(error));}else drop(m.id);};if(!m.is_admin||me.is_owner||m.user_id===me.id)t.append(d);
  if(!m.is_admin&&!m.banned){const b=el('button','ban','ban');b.type='button';sure(b,'ban',async()=>{const x=await sb.rpc('set_ban',{p_username:m.username,p_ban:true});if(!x.error){await load();tell();flash('@'+m.username+' is banned, name freed');}return x;});t.append(b);}if(t.childElementCount)r.append(t);}
$('.bans',box).onclick=async()=>{
  const old=$('.banl',box);if(old){old.remove();return;}const {data,error}=await sb.rpc('list_banned');if(error){flash(say(error));return;}
  const l=el('div','banl');l.append(el('b','',data.length?'banned':'nobody is banned'));data.forEach(x=>{const r=el('div','','@'+x.username),b=el('button','','unban');b.type='button';b.onclick=async()=>{const {error}=await sb.rpc('set_ban',{p_username:x.username,p_ban:false});if(error)flash(say(error));else{r.remove();await load();tell();}};r.append(b);l.append(r);});$('.gcin',box).append(l);
};
function drawMe(){
  if(!me)setRep(null);drawAcct();gf.hidden=!me;$('.gck',box).hidden=!!me;$('.bans',box).hidden=!(me&&me.is_admin);const l=$('.banl',box);if(l)l.remove();$('.tbtn',box).hidden=!(me&&me.is_admin);if(!(me&&me.is_admin)){wipe();hist=[];}setTerm(term);
  if(me){gi.disabled=me.banned;gi.placeholder=me.banned?SAY.banned:'say something';}
  for(const r of list.children){if(r._m)tools(r,r._m);}load();
}
$('.gck',box).onclick=()=>openAuth(ls('hb_made')?'login':'register');
$('.popx',box).onclick=()=>toggle(false);btn.onclick=()=>toggle(!open);$('.down',box).onclick=toEnd;list.addEventListener('scroll',()=>{if(atEnd())$('.down',box).hidden=true;});
function toggle(o,quiet){
  open=o;box.hidden=!o;btn.classList.toggle('on',o);btn.setAttribute('aria-expanded',o);if(!quiet)ls('hb_chat',o?'1':'0');
  if(o){unread=0;$('b',btn).hidden=true;const run=++crun;if(HB.rain)HB.rain($('.poprain',box),{fs:12,ms:75,fade:.08,color:'rgba(255,82,210,.3)',head:'rgba(255,194,242,.6)',stroke:'',warm:20,live:()=>open&&run===crun});toEnd();if(!quiet&&me&&matchMedia('(hover:hover)').matches)gi.focus();}
}
/* the admin terminal: anything starting with / opens it, and nothing typed in it is ever posted */
const T=$('.gct2',box),TL=$('.gctl',box),PS='credits@felon-terminal ~ % ';
/* the typing line looks like a real terminal: the box itself is invisible and the words, with a flashing block, are drawn on top */
const tp=el('p','tpr'),tb=el('span'),tc=el('b','','\u00a0'),ta=el('span');tp.setAttribute('aria-hidden','true');tp.append(PS,tb,tc,ta);gf.prepend(tp);
const draw=()=>{if(!term)return;const v=gi.value,s=gi.selectionStart==null?v.length:gi.selectionStart;tb.textContent=v.slice(0,s);tc.textContent=v[s]||'\u00a0';ta.textContent=v.slice(s+1);};
const put=v=>{gi.value=v;try{gi.setSelectionRange(v.length,v.length);}catch(e){}draw();T.scrollTop=T.scrollHeight;};
['input','keyup','click','focus'].forEach(k=>gi.addEventListener(k,draw));document.addEventListener('selectionchange',draw);gi.addEventListener('input',()=>{if(term)T.scrollTop=T.scrollHeight;});
T.addEventListener('click',()=>{if(!String(getSelection()))gi.focus({preventScroll:true});});let term=false,hist=[],hi=0,tq=Promise.resolve();
function setTerm(o){
  term=!!(o&&me&&me.is_admin);box.classList.toggle('term',term);T.hidden=!term;list.hidden=term;if(term&&rep)setRep(null);chips();const b=$('.tbtn',box);b.classList.toggle('on',term);b.setAttribute('aria-pressed',term);b.setAttribute('aria-label',term?'Back to chat':'Open the admin terminal');
  const foc=document.activeElement===gi;if(term&&gf.parentNode!==T)T.append(gf);else if(!term&&gf.parentNode===T)box.querySelector('.gcin').insertBefore(gf,$('.gck',box));if(foc)gi.focus({preventScroll:true});gi.setAttribute('autocapitalize',term?'none':'sentences');gi.setAttribute('autocorrect',term?'off':'on');gi.spellcheck=!term;draw();$('.down',box).hidden=true;if(me)gi.placeholder=me.banned?SAY.banned:term?'type a command':'say something';
  if(term){if(!TL.childElementCount){out('logged in as @'+me.username);out('only admins see this terminal');}T.scrollTop=T.scrollHeight;}else toEnd();
}
let gen=0;
function out(t,c){const g=gen;tq=tq.then(()=>new Promise(r=>{if(g!==gen){r();return;}const p=el('p',c||'');TL.append(p);while(TL.childElementCount>300)TL.firstElementChild.remove();if(reduce){p.textContent=t;T.scrollTop=T.scrollHeight;r();return;}let k=0;const s=Math.max(1,Math.ceil(t.length/5)),iv=setInterval(()=>{if(g!==gen){clearInterval(iv);p.remove();r();return;}k+=s;p.textContent=t.slice(0,k);T.scrollTop=T.scrollHeight;if(k>=t.length){clearInterval(iv);r();}},14);}));}
const wipe=()=>{gen++;tq=Promise.resolve();TL.textContent='';};
const HELP=[['/users','everyone registered',1],['/admin @name','make them an admin',1],['/unadmin @name','take admin off them',1],['/admins','who the admins are'],['/ban @name','ban them from the chat'],['/unban @name','let them back in'],['/banned','who is banned'],['/clear','wipe the screen'],['/chat','back to felony chat'],['/commands','print this list']];
async function command(c){
  if(!me.is_admin){flash('only admins can use commands');return;}
  if(!term)setTerm(true);const [cmd,...a]=c.replace(/^\/+/,'').trim().toLowerCase().split(/\s+/),raw=a[0]||'',who=raw.replace(/^@/,'');
  if(!cmd)return;out(PS+'/'+cmd+(raw?' '+raw:''),'cmd');
  const names=async(f,none)=>{const {data,error}=await sb.rpc(f);if(error){out(say(error),'bad');return;}if(!data.length)out(none);data.forEach(u=>out('@'+u.username,'nm'));};
  const act=async(f,v,done)=>{if(!who){out('add a name, like /'+cmd+' @name','bad');return;}if(raw[0]!=='@'){out('needs the @, like /'+cmd+' @'+who.slice(0,15),'bad');return;}const {data,error}=await sb.rpc(f,v);if(error){out(say(error),'bad');return;}out(typeof done==='function'?done(data):done,'good');await load();tell();};
  if(cmd==='commands'||cmd==='command'||cmd==='help'){HELP.forEach(h=>{if(!h[2]||me.is_owner)out(h[0].padEnd(16)+h[1]);});}
  else if(cmd==='users')await names('list_users','nobody yet');
  else if(cmd==='admins')await names('list_admins','no admins');
  else if(cmd==='banned')await names('list_banned','nobody is banned');
  else if(cmd==='admin')await act('set_admin',{p_username:who,p_on:true},'@'+who+' is now an admin');
  else if(cmd==='unadmin')await act('set_admin',{p_username:who,p_on:false},'@'+who+' is not an admin any more');
  else if(cmd==='ban')await act('set_ban',{p_username:who,p_ban:true},'@'+who+' is banned, the name is free again');
  else if(cmd==='unban')await act('set_ban',{p_username:who,p_ban:false},n=>'@'+(n||who)+' is unbanned'+(n&&n!==who?' (somebody took @'+who+')':''));
  else if(cmd==='clear')wipe();
  else if(cmd==='chat')setTerm(false);
  else out('no command called /'+cmd.slice(0,20)+', type /commands','bad');
}
/* every command as a button under the terminal: ones that need a name go into the typing box, the rest run straight away */
function chips(){const w=$('.gcc',box);w.hidden=!term;if(!term)return;w.textContent='';HELP.forEach(h=>{if(h[2]&&!me.is_owner)return;const [c,n]=h[0].split(' '),b=el('button',''),k=el('b','',c);b.type='button';if(n)k.append(el('i','',' '+n));b.append(k,el('span','',h[1]));b.onclick=()=>{if(n){put(c+' @');gi.focus({preventScroll:true});}else command(c);};w.append(b);});}
$('.tbtn',box).onclick=()=>{setTerm(!term);if(matchMedia('(hover:hover)').matches)gi.focus();};
gi.addEventListener('keydown',e=>{if(!term||e.key!=='ArrowUp'&&e.key!=='ArrowDown'||!hist.length)return;e.preventDefault();hi=Math.max(0,Math.min(hist.length,hi+(e.key==='ArrowUp'?-1:1)));put(hist[hi]||'');});
let cool=0;
gf.addEventListener('submit',async e=>{
  e.preventDefault();const t=gi.value.trim();if(!t||!me)return;const s=$('button',gf);
  if(t[0]==='/'||term){put('');if(me.is_admin){hist.push(t);hi=hist.length;}command(t);return;}
  if(cool)return;
  cool=1;gf.classList.add('wait');gi.value='';const to=rep;setRep(null);let {error}=await sb.rpc('send_message',to?{p_body:t,p_reply:to.id}:{p_body:t});if(error&&to&&/gone/.test(error.message))({error}=await sb.rpc('send_message',{p_body:t}));
  if(error){flash(say(error));if(!gi.value)gi.value=t;if(to&&!rep&&!/gone|banned/.test(error.message))setRep(to);if(/banned/.test(error.message)){me.banned=true;drawMe();}}else{if(HB.bats)HB.bats(s);if(!live)load();}
  setTimeout(()=>{cool=0;gf.classList.remove('wait');},error?600:3000);
});
/* history, then live: new messages, deletes and how many people are here */
let live=false,ch=null,loadT=0;
async function load(){
  const {data,error}=await sb.from('messages').select('id,user_id,username,ghost,is_admin,banned,body,created_at,likes'+(hasRep?',reply_to,admin_likes':'')).order('id',{ascending:false}).limit(60);
  if(error&&hasRep&&/reply_to|admin_likes/.test(error.message||'')){hasRep=false;box.classList.add('norep');return load();}
  if(error){status('offline');clearTimeout(loadT);loadT=setTimeout(load,8000);return;}
  const ids=new Set(data.map(m=>m.id)),lo=data.length?data[data.length-1].id:0;for(const id of [...seen.keys()])if(id>=lo&&!ids.has(id))drop(id);
  data.reverse().forEach(m=>{const r=seen.get(m.id);if(!r)add(m,false);else if(!!r._m.banned!==!!m.banned||r._m.is_admin!==m.is_admin||r._m.ghost!==m.ghost||r._m.username!==m.username){r.remove();seen.delete(m.id);add(m,false);}else{r._m.likes=m.likes;r._m.admin_likes=m.admin_likes;r._m.reply_to=m.reply_to;}});empty();
  par=new Map();await parents();for(const r of seen.values())quote(r);
  if(me&&data.length){const l=await sb.from('likes').select('message_id').gte('message_id',data[0].id);if(!l.error)mine=new Set(l.data.map(x=>x.message_id));}else mine=new Set();
  for(const r of seen.values())if(!r._busy)hearts(r);
}
/* after a ban, everybody's box checks again what it is allowed to show */
let syncT=0;const tell=()=>{if(ch)ch.send({type:'broadcast',event:'sync',payload:{}});},resync=()=>{if(!syncT)syncT=setTimeout(()=>{syncT=0;if(ses)who(ses);else load();},300+Math.random()*1500);};
function status(t){$('.gcs span',box).textContent=t;$('.gcs',box).classList.toggle('up',live);}
function join(){
  if(ch)sb.removeChannel(ch);let k=ls('hb_tab');if(!k){k=Math.random().toString(36).slice(2);ls('hb_tab',k);}
  ch=sb.channel('ghost-chat',{config:{presence:{key:k}}});
  ch.on('postgres_changes',{event:'INSERT',schema:'public',table:'messages'},p=>add(p.new,true))
    .on('postgres_changes',{event:'DELETE',schema:'public',table:'messages'},p=>drop(p.old.id))
    .on('postgres_changes',{event:'UPDATE',schema:'public',table:'messages'},p=>{const r=seen.get(p.new.id);if(!r)return;if(!r._busy&&p.new.likes!=null){r._m.likes=p.new.likes;r._m.admin_likes=p.new.admin_likes;hearts(r);}else if(r._busy)r._adm=p.new.admin_likes;if('reply_to' in p.new&&r._m.reply_to!==p.new.reply_to){r._m.reply_to=p.new.reply_to;quote(r);}})
    .on('broadcast',{event:'sync'},resync)
    .on('presence',{event:'sync'},()=>{const n=Math.max(1,Object.keys(ch.presenceState()).length);status(n+' on the site now');})
    .subscribe(s=>{live=s==='SUBSCRIBED';if(live){status('live');ch.track({at:Date.now()});load();}else if(s!=='CLOSED')status('reconnecting');});
}
let ses=null,whoT=0;
async function who(session){
  if(!session){me=null;try{localStorage.removeItem('hb_prof');}catch(e){}if(HB.members)HB.members(null);drawMe();return;}
  const {data,error}=await sb.from('profiles').select('*').eq('id',session.user.id).maybeSingle();if(ses!==session&&ses&&ses.user.id!==session.user.id)return;
  if(error){const k=keep();me=me||(k&&k.id===session.user.id?k:null);clearTimeout(whoT);whoT=setTimeout(()=>{if(ses)who(ses);},5000);}else{me=data||null;if(me)ls('hb_prof',JSON.stringify(me));}if(me&&me.was)me.username=me.was;if(me&&me.ghost&&HB.own)HB.own(me.ghost);drawMe();
  if(HB.members){const id=me&&me.id,l=me?await sb.from('member_links').select('slot,shown,copy,url'):{data:null};if(!me||me.id===id)HB.members(me&&!me.banned?l.data:null);}
}
sb.auth.onAuthStateChange((e,s)=>{if(e==='INITIAL_SESSION'||e==='SIGNED_IN'||e==='SIGNED_OUT')setTimeout(()=>{ses=s;if(e==='SIGNED_IN'&&me&&s&&me.id===s.user.id)return;who(s);},0);});
if(ls('hb_auth')){me=keep();drawAcct();me=null;}else drawAcct();empty();gf.hidden=true;
function start(){document.body.classList.add('gcon');join();const p=ls('hb_chat');if(p==='1'&&innerWidth>=700||p===null&&innerWidth>=1240)setTimeout(()=>toggle(true,true),1500);}
if(entered)start();else addEventListener('hb-enter',start,{once:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&document.body.classList.contains('in'))load();});
/* keep the typing box above a phone keyboard */
const vv=window.visualViewport;if(vv){const f=()=>box.style.setProperty('--kb',Math.max(0,innerHeight-vv.height-vv.offsetTop)+'px');vv.addEventListener('resize',f);vv.addEventListener('scroll',f);}
