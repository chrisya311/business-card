/* 名片管家：收件匣（跟 Claude 講，由它整理好放進你的私人收件匣，App 打開時收進來）
   沒有設定收件匣的人完全看不到這個功能。設定入口：「設定」視窗的標題連點 5 下。
   流程：讀收件匣 → 清單上面出現「有 N 筆新紀錄」→ 看一眼、改錯字 → 存進名片 → 從收件匣刪掉 */
'use strict';
const Inbox={items:[],busy:false,last:0,
  cfg(){try{const v=JSON.parse(localStorage.getItem('mpgj.inbox')||'null');return v&&v.url&&v.key?v:null}catch(_){return null}},
  setCfg(v){try{if(v)localStorage.setItem('mpgj.inbox',JSON.stringify(v));else localStorage.removeItem('mpgj.inbox')}catch(_){}},
  /* 已經處理過的編號：萬一刪除沒成功，下次也不會再跳出來 */
  done(){try{return JSON.parse(localStorage.getItem('mpgj.inboxDone')||'[]')}catch(_){return[]}},
  markDone(id){try{localStorage.setItem('mpgj.inboxDone',JSON.stringify([...this.done().filter(x=>x!==id),id].slice(-300)))}catch(_){}},
  async api(path,opt={},c=this.cfg()){const r=await fetch(c.url+path,{...opt,cache:'no-store',headers:{authorization:'Bearer '+c.key}});
    if(!r.ok)throw{status:r.status};return r.json()},
  async check(force){if(!this.cfg()||this.busy||!navigator.onLine)return;if(!force&&Date.now()-this.last<60000)return;
    this.busy=true;this.last=Date.now();
    try{const got=(await this.api('/items')).items||[],done=new Set(this.done());
      for(const x of got)if(done.has(x.id))this.api('/items/'+x.id,{method:'DELETE'}).catch(()=>{});
      // 正在看收件匣時不要重畫，免得改到一半的字不見
      if(!$('#mInbox').classList.contains('on'))this.items=got.filter(x=>x&&x.id&&!done.has(x.id)).map(inboxClean).sort((a,b)=>a.at.localeCompare(b.at))}
    catch(_){}finally{this.busy=false;paintInboxBar()}},
  async finish(id){this.markDone(id);this.items=this.items.filter(x=>x.id!==id);paintInboxBar();await this.api('/items/'+id,{method:'DELETE'}).catch(()=>{})}
};
const INBOX_PF=['title','dept','mobile','phone','fax','email','address','website','nameEn','taxId'];
const isDay=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')&&!isNaN(new Date(s+'T00:00:00'));
/* 收到的東西只留認得的欄位，全部轉成文字 */
function inboxClean(x){const t=v=>half(typeof v==='string'||typeof v==='number'?String(v).trim():'');const p=x.person&&typeof x.person==='object'?x.person:{},v=x.visit&&typeof x.visit==='object'?x.visit:{};
  const person={name:t(p.name)};for(const k of INBOX_PF)person[k]=t(p[k]);
  return{id:String(x.id),at:t(x.at),company:t(x.company),custNo:t(x.custNo),person,
    visit:{date:isDay(v.date)?v.date:'',type:t(v.type),content:t(v.content),next:t(v.next)},
    rates:(Array.isArray(x.rates)?x.rates:[]).map(r=>({item:t(r&&r.item),v:rateParse(t(r&&r.v)),d:isDay(r&&r.d)?r.d:''})).filter(r=>r.v),
    follow:isDay(x.follow)?x.follow:'',followTime:/^\d{2}:\d{2}$/.test(x.followTime||'')?x.followTime:''}}
function paintInboxBar(){const b=$('#inboxBar'),n=Inbox.items.length;b.hidden=!n;if(n)b.innerHTML=`${ic('mail')}<span>有 <b>${n}</b> 筆新紀錄，點這裡確認</span>${ic('chev')}`}

/* 這筆要放到哪裡：同名同公司的人 → 公司 → 很像的公司 → 新增 */
function inboxMatch(x){const nm=x.person.name,sameCo=p=>!x.company||normCo(p.company)===normCo(x.company);
  const same=nm?contacts.filter(p=>!isCo(p)&&p.name===nm&&sameCo(p)):[];
  const exact=(x.company?findCo(x.company,x.person.taxId):null)||findCust(x.custNo);
  // 沒講公司、又有好幾個同名的人：不要亂猜
  if(!x.company&&!exact&&same.length>1)return{many:same.length};
  const p=(exact&&same.find(q=>q.companyId===exact.id))||same[0]||null;
  if(p&&insOnly(p))return{p,co:null,ins:true};
  const co=exact||(p?coOf(p):null);
  return{p,co,like:!co&&x.company?fuzzyCo(x.company):null}}
function inboxHint(x){const m=inboxMatch(x);
  if(!x.company&&!x.person.name)return'<span class="bad">要有公司或姓名才能存</span>';
  if(m.many)return`<span class="bad">有 ${m.many} 位同名的「${esc(x.person.name)}」，請填公司名稱</span>`;
  const out=[];
  if(m.ins)out.push(`記在「${esc(m.p.name)}」的保險紀錄`);
  else{if(m.co)out.push(`加入已有的「${esc(m.co.company)}」`);else if(m.like)out.push(`很像已有的「${esc(m.like.company)}」，儲存時會問你`);else if(x.company)out.push('會新增這家公司');
    if(x.person.name)out.push(m.p?`已有「${esc(m.p.name)}」，只補空的欄位`:`會新增聯絡人「${esc(x.person.name)}」`)}
  return out.join('・')}
function paintInbox(){const box=$('#inboxBody');
  box.innerHTML=Inbox.items.map(x=>{const f=(k,l,v,a='type="text"')=>`<label class="f"><span>${l}</span><input data-ik="${k}" value="${esc(v)}" ${a}></label>`;
    const extra=[x.custNo&&'客戶代碼 '+x.custNo,...INBOX_PF.map(k=>x.person[k])].filter(Boolean);
    return `<div class="ibx dgrp glass" data-ib="${esc(x.id)}"><div class="ibg">${f('company','公司',x.company)}${f('name','聯絡人',x.person.name)}
      ${f('date','日期',x.visit.date||today(),'type="date"')}<label class="f"><span>方式</span><select data-ik="type">${optWith('vtype',[x.visit.type||'拜訪']).map(t=>`<option${t===(x.visit.type||'拜訪')?' selected':''}>${esc(t)}</option>`).join('')}</select></label></div>
      <label class="f"><span>內容</span><textarea data-ik="content" rows="4">${esc(x.visit.content)}</textarea></label>
      <label class="f"><span>下一步</span><input type="text" data-ik="next" value="${esc(x.visit.next)}"></label>
      <div class="ibg">${f('follow','下次跟進',x.follow,'type="date"')}${f('followTime','時間',x.followTime,'type="time"')}</div>
      ${extra.length?`<div class="ibn">名片資料：${extra.map(esc).join('、')}</div>`:''}
      ${x.rates.length?`<div class="ibrate">折數：${x.rates.map(r=>`${esc(r.item||'基本倍數')} <b>${rateX(r.v)}</b>${r.d?`（${fmtD(r.d)} 起）`:''}`).join('、')}</div>`:''}
      <div class="ibn" data-ihint>${inboxHint(x)}</div>
      <div class="ibf"><button type="button" class="btn sm danger" data-ino>不要這筆</button><button type="button" class="btn pri" data-iok>${ic('check')}存進去</button></div></div>`}).join('')}
const inboxOf=el=>{const b=el.closest('[data-ib]');return b?Inbox.items.find(x=>x.id===b.dataset.ib):null};
$('#inboxBody').addEventListener('input',e=>{const k=e.target.dataset.ik,x=inboxOf(e.target);if(!k||!x)return;const v=e.target.value;
  if(k==='company')x.company=v.trim();else if(k==='name')x.person.name=v.trim();else if(k==='follow'||k==='followTime')x[k]=v;else x.visit[k]=v;
  if(k==='company'||k==='name')e.target.closest('[data-ib]').querySelector('[data-ihint]').innerHTML=inboxHint(x)});

/* 存一筆：紀錄的編號跟著收件匣編號走，兩台裝置同時收也不會變成兩筆 */
async function inboxSave(x){
  const m=inboxMatch(x);if(m.many||(!x.company&&!x.person.name)){toast('請先填公司或聯絡人');return null}
  if(x.rates.length&&(m.ins||(!m.co&&!x.company))){toast('折數要記在公司上，請填公司名稱',4000);return null}
  let {p,co}=m;
  if(!co&&m.like&&await confirmBox(`「${x.company}」跟已經有的「${m.like.company}」很像。\n\n是同一家公司嗎？`,{ok:'加入這家公司',cancel:'建立新公司'}))co=m.like;
  const isNewP=!p&&!!x.person.name,now=new Date().toISOString();
  if(!m.ins&&!co&&x.company)co=newCoFor({company:x.company,taxId:x.person.taxId,created:now});
  if(isNewP&&co)p=peopleOf(co).find(q=>q.name===x.person.name)||null;   // 選了「很像的那家」：那裡可能已經有這個人
  if(x.person.name){
    const np=p?{...p}:normalize({name:x.person.name,company:co?co.company:x.company});
    let ch=!p;for(const k of INBOX_PF)if(x.person[k]&&!np[k]){np[k]=x.person[k];ch=true}
    if(co&&!m.ins&&np.companyId!==co.id&&!(p&&p.companyId)){np.companyId=co.id;np.company=co.company;ch=true}
    p=np;if(ch&&!co)await save(p);else if(ch)p._new=true}
  const v={id:'in_'+x.id,date:isDay(x.visit.date)?x.visit.date:today(),type:x.visit.type||'拜訪',content:half(x.visit.content.trim()),next:half(x.visit.next.trim()),updated:now,
    trial:null,who:co&&p?[p.id]:[],whoN:co&&p?[p.name]:[],other:'',ins:!!m.ins,photos:[]};
  const owner=co||p,nc={...owner,visits:[...(owner.visits||[])]};
  if((v.content||v.next)&&!nc.visits.some(y=>y.id===v.id))nc.visits.push(v);
  if(isDay(x.follow)){nc.nextFollow=x.follow;nc.followTime=x.followTime||''}
  if(co){for(const k of ['phone','fax','address','website','taxId'])if(x.person[k]&&!nc[k])nc[k]=x.person[k];
    if(x.custNo&&!nc.custNo&&!findCust(x.custNo,nc.id))nc.custNo=x.custNo}
  if(co&&x.rates.length){const have=new Set((nc.rates||[]).map(r=>r.id));
    nc.rates=[...(nc.rates||[]),...x.rates.map((r,i)=>({id:`in_${x.id}_${i}`,item:r.item,v:r.v,d:r.d||today()})).filter(r=>!have.has(r.id))]}
  await save(co?normalize(nc):nc);
  if(co&&p&&p._new){delete p._new;await save(p)}
  return nc.id}
$('#inboxBody').addEventListener('click',async e=>{const x=inboxOf(e.target);if(!x)return;
  if(e.target.closest('[data-iok]')){const b=e.target.closest('[data-iok]');b.disabled=true;
    try{const id=await inboxSave(x);if(id){await inboxDone(x);refresh();toast('已存進名片')}}catch(_){toast('儲存失敗，這筆還留在收件匣',4000)}finally{b.disabled=false}return}
  if(e.target.closest('[data-ino]')&&await confirmBox('不要這筆紀錄？\n（會從收件匣刪掉，無法復原）',{ok:'刪掉',danger:true})){await inboxDone(x);toast('已刪掉')}});
/* 只拿掉這一張卡片，其他張改到一半的字還在 */
async function inboxDone(x){await Inbox.finish(x.id);const el=$(`#inboxBody [data-ib="${CSS.escape(x.id)}"]`);if(el)el.remove();if(!Inbox.items.length)closeModal($('#mInbox'))}
$('#inboxBar').onclick=()=>{paintInbox();openModal('#mInbox')};

/* ---------- 設定（平常看不到） ---------- */
let inboxTaps=[],inboxShow=false;
function paintInboxCfg(){const c=Inbox.cfg();$('#inboxSec').hidden=!(inboxShow||c);$('#ibUrl').value=c?c.url:'';$('#ibKey').value=c?c.key:'';$('#ibOff').hidden=!c;$('#ibRes').textContent='';$('#ibRes').className='ibres'}
$('#mSettings h2').addEventListener('click',()=>{const n=Date.now();inboxTaps=[...inboxTaps.filter(t=>n-t<2500),n];if(inboxTaps.length>=5){inboxTaps=[];inboxShow=true;paintInboxCfg();$('#inboxSec').scrollIntoView({block:'center'})}});
$('#bSettings').addEventListener('click',()=>{inboxShow=false;paintInboxCfg()});
$('#ibGen').onclick=async()=>{const a=crypto.getRandomValues(new Uint8Array(24));$('#ibKey').value=[...a].map(b=>b.toString(16).padStart(2,'0')).join('');await copyText($('#ibKey').value,'鑰匙')};
/* 測試連線，成功才存；結果用整條色塊顯示，回傳有沒有成功 */
function inboxSay(t,ok){const r=$('#ibRes');r.textContent=t;r.className='ibres'+(ok===true?' ok':ok===false?' no':'');r.scrollIntoView({block:'nearest'})}
/* 按最下面的「儲存設定」時：收件匣有填但還沒存過，就一起測試 */
const inboxPending=()=>{if($('#inboxSec').hidden)return false;const c=Inbox.cfg()||{url:'',key:''};return $('#ibUrl').value.trim().replace(/\/+$/,'')!==c.url||$('#ibKey').value.trim()!==c.key};
async function inboxTest(){const url=$('#ibUrl').value.trim().replace(/\/+$/,''),key=$('#ibKey').value.trim();
  if(!/^https:\/\/[^\s/]+$/.test(url)||!key){inboxSay('還沒填完：網址（https:// 開頭）和鑰匙都要填',false);return false}
  inboxSay('連線中…');
  try{const j=await Inbox.api('/items',{},{url,key});if(!Array.isArray(j.items))throw{};Inbox.setCfg({url,key});paintInboxCfg();inboxSay(`✓ 連線成功，目前有 ${j.items.length} 筆`,true);Inbox.check(true);return true}
  catch(e){inboxSay(e&&(e.status===401||e.status===403)?'✗ 鑰匙不對，請確認跟 Cloudflare 的 APP_KEY 一樣':'✗ 連不上收件匣，請檢查網址',false);return false}}
$('#ibSave').onclick=inboxTest;
$('#ibOff').onclick=async()=>{if(!await confirmBox('這台裝置不再收收件匣的紀錄？\n（收件匣裡的東西不會被刪掉）',{ok:'停用'}))return;Inbox.setCfg(null);Inbox.items=[];inboxShow=true;paintInboxCfg();paintInboxBar()};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')Inbox.check()});
addEventListener('online',()=>Inbox.check(true));
