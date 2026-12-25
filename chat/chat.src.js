import {createClient} from '@supabase/supabase-js';
const CFG=window.HB_CHAT||{},HB=window.HB||{},$=(s,r=document)=>r.querySelector(s),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const mail=u=>'u'+[...new TextEncoder().encode(u)].map(x=>x.toString(16).padStart(2,'0')).join('')+'@users.imsad.lol';
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
const sb=CFG.client||createClient(CFG.url,CFG.key,{auth:{storageKey:'hb_auth',detectSessionInUrl:false}});
const LOCK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3"/><rect x="5" y="11" width="14" height="9" rx="2.4"/></svg>',BUB='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.7 7.1L4 20l1-4.8A8 8 0 1 1 21 12z"/><path d="M9 12h.01M13 12h.01M17 12h.01"/></svg>';
const SAY={chars:'use a-z, 0-9, _ and . only, 15 max',dots:'no .. and no . at the start or end',password:'password needs 8 characters or more',reserved:'that name is reserved',blocked:'you are banned, so you cannot make a new account',many:'too many accounts made here today',taken:'that name is already taken',failed:'something broke, try again',one:'you already made an account here, log in',login:'log in first',banned:'you are banned from this chat',links:'no links in here',slow:'slow down a second',long:'too long, 200 max',empty:''};
const say=e=>{const m=String(e&&e.message||e||'');return m in SAY?SAY[m]:/invalid login|credentials/i.test(m)?'wrong username or password':/rate|too many/i.test(m)?'too many tries, wait a bit':'cannot reach the chat, try again';};
const PUB={Authorization:'Bearer '+CFG.key};
let dev=ls('hb_dev');if(!dev){dev=crypto.randomUUID();ls('hb_dev',dev);}
let me=null;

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
      const {data,error}=await sb.functions.invoke('register',{headers:PUB,body:{username:u,password:p,device:dev,ghost:HB.ghost?HB.ghost():0,key:u==='qm'?ls('hb_me')||'':''}});
      if(error)throw 'offline';if(data&&data.error)throw data.error;ls('hb_made','1');
    }
    const {data:si,error}=await sb.auth.signInWithPassword({email:mail(u),password:p});if(error)throw error;if(si&&si.session)sb.functions.invoke('register',{headers:PUB,body:{mode:'seen',device:dev,token:si.session.access_token}}).catch(()=>{});
    F.password.value='';closeAuth();if(!open)toggle(true);
  }catch(x){err.textContent=say(x);const b=$('.popbox',auth);if(!reduce)b.animate([{transform:'none'},{transform:'translateX(-7px)'},{transform:'translateX(6px)'},{transform:'translateX(-3px)'},{transform:'none'}],{duration:260});}
  go.disabled=false;go.textContent=mode==='login'?'log in':'register';
});

/* ---------- the chat box ---------- */
const btn=el('button','');btn.id='gcb';btn.type='button';btn.innerHTML=BUB+'<span>ghost chat</span><b hidden></b>';
const box=el('section','');box.id='gc';box.setAttribute('aria-label','Ghost chat');box.hidden=true;
box.innerHTML='<div class="gcin"><canvas class="poprain" aria-hidden="true"></canvas><header><div><b class="gct" data-t="ghost chat">ghost chat</b><span class="gcs"><i></i><span>connecting</span></span></div><button class="bans" type="button" hidden>banned</button><button class="popx" type="button" aria-label="Close chat">✕</button></header><div class="gcl" role="log" aria-live="polite" tabindex="0"></div><button class="down" type="button" hidden>new messages ↓</button><p class="gce" role="alert"></p><form class="gcf"><i>&gt;</i><input maxlength="200" autocomplete="off" enterkeyhint="send" placeholder="say something" aria-label="Message"><button type="submit" aria-label="Send">send</button></form><button class="gck" type="button">'+LOCK+'<span>login or register to type</span></button></div>';
document.body.append(btn,box);
if(HB.snow)HB.snow(box,20);if(HB.lights)HB.lights(box,20,6);
const list=$('.gcl',box),gf=$('.gcf',box),gi=$('input',gf),gerr=$('.gce',box),seen=new Map();let open=false,unread=0,crun=0,entered=document.body.classList.contains('in'),errT=0;
const flash=t=>{gerr.textContent=t;clearTimeout(errT);errT=setTimeout(()=>gerr.textContent='',3500);};
const atEnd=()=>list.scrollHeight-list.scrollTop-list.clientHeight<60,toEnd=()=>{list.scrollTop=list.scrollHeight;$('.down',box).hidden=true;};
const GL='#%&$@!?/|<>*+=~^アカサタナ夜鬼夢';
function decrypt(n,t){if(reduce){n.textContent=t;return;}const c=[...t],N=Math.min(16,6+c.length/4);let k=0;const iv=setInterval(()=>{k++;const d=k/N*c.length;n.textContent=c.map((x,i)=>i<d||x===' '?x:GL[Math.random()*GL.length|0]).join('');if(k>=N){clearInterval(iv);n.textContent=t;}},32);}
const hue=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return 250+h%100;};
function add(m,live){
  if(seen.has(m.id))return;const stick=atEnd(),r=el('div','gm'+(m.is_admin?' adm':'')+(me&&m.user_id===me.id?' mine':'')),h=el('div','gh'),n=el('b','','@'+m.username),b=el('p');
  if(!m.is_admin)n.style.setProperty('--h',hue(m.username));h.append(n);if(m.is_admin)h.append(el('em','','admin'));if(m.ghost)h.append(el('span','','ghost #'+m.ghost));
  const d=new Date(m.created_at);h.append(el('time','',d.toLocaleString([],Date.now()-d>72e6?{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}:{hour:'2-digit',minute:'2-digit'})));
  r.append(h,b);r.dataset.u=m.username;seen.set(m.id,r);
  let nx=null;for(const x of list.children)if(+x.dataset.id>m.id){nx=x;break;}r.dataset.id=m.id;list.insertBefore(r,nx);
  if(live){r.classList.add('new');decrypt(b,m.body);}else b.textContent=m.body;tools(r,m);mark(r);
  while(list.children.length>200){const f=list.firstElementChild;seen.delete(+f.dataset.id);f.remove();}
  if(stick||me&&m.user_id===me.id)toEnd();else if(live)$('.down',box).hidden=false;
  if(live&&!open){unread++;const u=$('b',btn);u.textContent=unread>99?'99+':unread;u.hidden=false;btn.classList.remove('hit');void btn.offsetWidth;btn.classList.add('hit');}
  empty();
}
/* red (banned) bubble, only the admin ever gets sent these */
function mark(r){const h=$('.gh',r),o=$('.bnd',h),on=!!r._m.banned;r.classList.toggle('isb',on);if(on&&!o)h.insertBefore(el('i','bnd','(banned)'),h.children[1]||null);else if(!on&&o)o.remove();}
function drop(id){const r=seen.get(+id);if(!r)return;seen.delete(+id);r.classList.add('gone');setTimeout(()=>{r.remove();empty();},reduce?0:320);}
function empty(){let e=$('.none',list);if(seen.size){if(e)e.remove();}else if(!e){list.append(el('div','none','> nobody has said anything yet'));}}
/* only the admin login gets these, and the database checks it again */
function sure(b,t,fn){let a=0;b.onclick=async()=>{if(!a){a=1;b.textContent='sure?';setTimeout(()=>{if(a===1){a=0;b.textContent=t;}},2500);return;}a=2;b.disabled=true;const {error}=await fn();if(error){flash(say(error));b.disabled=false;}a=0;b.textContent=t;};}
function tools(r,m){r._m=m;const o=$('.gx2',r);if(o)o.remove();if(!me||!me.is_admin)return;const t=el('div','gx2'),d=el('button','','delete');d.type='button';d.onclick=async()=>{d.disabled=true;const {error}=await sb.rpc('delete_message',{p_id:m.id});if(error){d.disabled=false;flash(say(error));}else drop(m.id);};t.append(d);
  if(!m.is_admin&&!m.banned){const b=el('button','ban','ban');b.type='button';sure(b,'ban',async()=>{const x=await sb.rpc('set_ban',{p_username:m.username,p_ban:true});if(!x.error){await load();tell();flash('@'+m.username+' is banned');}return x;});t.append(b);}r.append(t);}
$('.bans',box).onclick=async()=>{
  const old=$('.banl',box);if(old){old.remove();return;}const {data,error}=await sb.rpc('list_banned');if(error){flash(say(error));return;}
  const l=el('div','banl');l.append(el('b','',data.length?'banned':'nobody is banned'));data.forEach(x=>{const r=el('div','','@'+x.username),b=el('button','','unban');b.type='button';b.onclick=async()=>{const {error}=await sb.rpc('set_ban',{p_username:x.username,p_ban:false});if(error)flash(say(error));else{r.remove();await load();tell();}};r.append(b);l.append(r);});$('.gcin',box).append(l);
};
function drawMe(){
  drawAcct();gf.hidden=!me;$('.gck',box).hidden=!!me;$('.bans',box).hidden=!(me&&me.is_admin);const l=$('.banl',box);if(l)l.remove();const y=$('.sys',list);if(y&&!(me&&me.is_admin))y.remove();
  if(me){gi.disabled=me.banned;gi.placeholder=me.banned?SAY.banned:'say something';}
  for(const r of list.children){if(r._m)tools(r,r._m);}load();
}
$('.gck',box).onclick=()=>openAuth(ls('hb_made')?'login':'register');
$('.popx',box).onclick=()=>toggle(false);btn.onclick=()=>toggle(!open);$('.down',box).onclick=toEnd;list.addEventListener('scroll',()=>{if(atEnd())$('.down',box).hidden=true;});
function toggle(o,quiet){
  open=o;box.hidden=!o;btn.classList.toggle('on',o);btn.setAttribute('aria-expanded',o);if(!quiet)ls('hb_chat',o?'1':'0');
  if(o){unread=0;$('b',btn).hidden=true;const run=++crun;if(HB.rain)HB.rain($('.poprain',box),{fs:12,ms:75,fade:.08,color:'rgba(255,82,210,.3)',head:'rgba(255,194,242,.6)',stroke:'',warm:20,live:()=>open&&run===crun});toEnd();if(!quiet&&me&&matchMedia('(hover:hover)').matches)gi.focus();}
}
/* commands: only the admin's work, and nothing starting with / is ever posted */
async function command(c){
  if(!me.is_admin){flash('only the admin can use commands');return;}
  if(c!=='users'){flash('no command called /'+c.slice(0,20)+', try /users');return;}
  const {data,error}=await sb.rpc('list_users');if(error){flash(say(error));return;}
  const old=$('.sys',list);if(old)old.remove();const b=el('div','sys'),h=el('div','sysh'),x=el('button','','✕');x.type='button';x.setAttribute('aria-label','Close list');x.onclick=()=>b.remove();
  h.append(el('b','',data.length+(data.length===1?' user':' users')),el('span','','only you see this'),x);const l=el('div','sysl');data.forEach(u=>l.append(el('span','','@'+u.username)));b.append(h,l);list.append(b);toEnd();
}
let cool=0;
gf.addEventListener('submit',async e=>{
  e.preventDefault();const t=gi.value.trim();if(!t||cool||!me)return;const s=$('button',gf);
  if(t[0]==='/'){gi.value='';command(t.slice(1).trim().toLowerCase());return;}
  cool=1;gf.classList.add('wait');gi.value='';const {error}=await sb.rpc('send_message',{p_body:t});
  if(error){flash(say(error));if(!gi.value)gi.value=t;if(/banned/.test(error.message)){me.banned=true;drawMe();}}else{if(HB.bats)HB.bats(s);if(!live)load();}
  setTimeout(()=>{cool=0;gf.classList.remove('wait');},error?600:3000);
});
/* history, then live: new messages, deletes and how many people are here */
let live=false,ch=null,loadT=0;
async function load(){
  const {data,error}=await sb.from('messages').select('id,user_id,username,ghost,is_admin,banned,body,created_at').order('id',{ascending:false}).limit(60);
  if(error){status('offline');clearTimeout(loadT);loadT=setTimeout(load,8000);return;}
  const ids=new Set(data.map(m=>m.id)),lo=data.length?data[data.length-1].id:0;for(const id of [...seen.keys()])if(id>=lo&&!ids.has(id))drop(id);
  data.reverse().forEach(m=>{const r=seen.get(m.id);if(!r)add(m,false);else if(!!r._m.banned!==!!m.banned||r._m.is_admin!==m.is_admin||r._m.ghost!==m.ghost){r.remove();seen.delete(m.id);add(m,false);}});empty();
}
/* after a ban, everybody's box checks again what it is allowed to show */
let syncT=0;const tell=()=>{if(ch)ch.send({type:'broadcast',event:'sync',payload:{}});},resync=()=>{if(!syncT)syncT=setTimeout(()=>{syncT=0;load();},300+Math.random()*1500);};
function status(t){$('.gcs span',box).textContent=t;$('.gcs',box).classList.toggle('ok',live);}
function join(){
  if(ch)sb.removeChannel(ch);const k=Math.random().toString(36).slice(2);
  ch=sb.channel('ghost-chat',{config:{presence:{key:k}}});
  ch.on('postgres_changes',{event:'INSERT',schema:'public',table:'messages'},p=>add(p.new,true))
    .on('postgres_changes',{event:'DELETE',schema:'public',table:'messages'},p=>drop(p.old.id))
    .on('broadcast',{event:'sync'},resync)
    .on('presence',{event:'sync'},()=>{const n=Math.max(1,Object.keys(ch.presenceState()).length);status(n+(n===1?' ghost here':' ghosts here'));})
    .subscribe(s=>{live=s==='SUBSCRIBED';if(live){status('live');ch.track({at:Date.now()});load();}else if(s!=='CLOSED')status('reconnecting');});
}
async function who(session){
  if(!session){me=null;drawMe();return;}
  const {data}=await sb.from('profiles').select('id,username,ghost,is_admin,banned').eq('id',session.user.id).maybeSingle();me=data||null;if(me&&me.is_admin&&HB.own)HB.own();drawMe();
}
sb.auth.onAuthStateChange((e,s)=>{if(e==='INITIAL_SESSION'||e==='SIGNED_IN'||e==='SIGNED_OUT')setTimeout(()=>{if(e==='SIGNED_IN'&&me&&s&&me.id===s.user.id)return;who(s);},0);});
drawAcct();empty();gf.hidden=true;
function start(){document.body.classList.add('gcon');join();const p=ls('hb_chat');if(p==='1'&&innerWidth>=700||p===null&&innerWidth>=1240)setTimeout(()=>toggle(true,true),1500);}
if(entered)start();else addEventListener('hb-enter',start,{once:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&document.body.classList.contains('in'))load();});
/* keep the typing box above a phone keyboard */
const vv=window.visualViewport;if(vv){const f=()=>box.style.setProperty('--kb',Math.max(0,innerHeight-vv.height-vv.offsetTop)+'px');vv.addEventListener('resize',f);vv.addEventListener('scroll',f);}
