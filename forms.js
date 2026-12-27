/* 名片管家：新增／編輯名片表單、拜訪紀錄表單 */
'use strict';
function addAddrRow(a={label:'',address:''},focus){
  const d=document.createElement('div');d.className='addr-row';
  d.innerHTML=`<input type="text" data-al placeholder="名稱，例：二廠" list="dlAddrLabel" value="${esc(a.label)}"><input type="text" data-aa placeholder="地址" value="${esc(a.address)}"><button type="button" class="btn sm danger" data-adel title="刪除這個地址" aria-label="刪除這個地址">${ic('trash')}</button>`;
  $('#eAddrs').appendChild(d);if(focus)d.querySelector('[data-al]').focus();
}

/* ---------- visit photos ---------- */
let vPend=[];let vPhotoTarget=null,vPhotoOwner=null; // null = visit page, else visit id (quick add from the list)
const VS={cid:null,vid:null,photos:[],removed:[],key:''};
function paintWho(sel,other){const c=contacts.find(x=>x.id===VS.cid);const box=$('#vWhoBox');if(!isCo(c)){box.hidden=true;$('#vWho').innerHTML='';$('#vOther').value='';return}box.hidden=false;sel=sel||[];
  const ppl=sortPeople(c);const extra=sel.filter(id=>!ppl.some(p=>p.id===id));
  $('#vWho').innerHTML=ppl.map(p=>`<label data-who="${p.id}" class="${sel.includes(p.id)?'on':''}">${esc(p.name)}</label>`).join('')
    +extra.map(id=>{const p=contacts.find(x=>x.id===id);const v=c.visits.find(x=>x.who.includes(id));const n=(p?p.name:(v?v.whoN[v.who.indexOf(id)]:''))||'?';return `<label data-who="${id}" class="on">${esc(n)}（已離職）</label>`}).join('')
    +(ppl.length||extra.length?'':'<span style="color:var(--sub);font-size:13px">這家公司還沒有聯絡人，可以填在下面「其他人」</span>');
  $('#vOther').value=other||''}const draftPhotos=new Map();let draftT=null;
const draftKey=(cid,vid)=>'mpgj.vdraft.'+cid+'.'+(vid||'new');
function paintPend(){const el=$('#vPend');if(!el)return;
  el.innerHTML=VS.photos.filter(p=>!VS.removed.includes(p.id)).map(p=>`<div class="th"><img data-vp="${p.id}" data-zoom alt="拜訪照片"><button data-pxdel="${p.id}" title="移除" aria-label="移除這張照片">${ic('x')}</button></div>`).join('')
    +vPend.map((d,i)=>`<div class="th"><img src="${d}" data-zoom alt=""><button data-pdel="${i}" title="移除" aria-label="移除">${ic('x')}</button></div>`).join('')+`<button class="add" data-padd>${ic('cam')}加照片</button>`+(canPasteImg()?`<button class="add" data-ppaste>${ic('copy')}貼上照片</button>`:'');
  el.querySelectorAll('img[data-vp]').forEach(async img=>{const src=await VP.get(img.dataset.vp,VS.cid);if(src)img.src=src})}
function growTA(){const t=$('#vContent');t.style.height='auto';t.style.height=Math.max(150,t.scrollHeight+2)+'px'}
function paintTrial(){const tr=$('#vType').value==='試刀';$('#vTrial').hidden=!tr;
  $('#vContentLbl').textContent=tr?'試刀過程與心得':'內容';
  $('#vContent').placeholder=tr?'過程、遇到的問題、客戶反應、後續規劃…':'聊了什麼？（客戶需求、加工問題、競爭品牌、報價…）'}
function runCard(r,i,many){r=r||{};const v=k=>esc(r[k]||'');
  return `<div class="run${r.best?' best':''}" data-ri="${i}">
    <div class="rhead"><b>${many?`第 ${i+1} 組`:'試刀條件'}</b>${r.best?'<span class="badge cat-客戶">建議條件</span>':''}<span class="sp"></span>
      <button type="button" class="rbtn${r.best?' on':''}" data-rbest aria-label="標成建議條件" aria-pressed="${!!r.best}" title="標成建議條件"><svg class="i" aria-hidden="true" viewBox="0 0 24 24" fill="${r.best?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/></svg></button>
      ${many?`<button type="button" class="rbtn" data-rdel aria-label="刪除這一組" title="刪除這一組">${ic('trash')}</button>`:''}</div>
    <label class="f"><span>試用刀具</span><input type="text" data-k="tool" value="${v('tool')}" placeholder="例：AH8015 TNMG160408"></label>
    <div class="cut">
      <label>Vc<small>m/min</small><input type="text" inputmode="decimal" data-k="vc" value="${v('vc')}"></label>
      <label>f<small>mm/rev・mm/t</small><input type="text" inputmode="decimal" data-k="f" value="${v('f')}"></label>
      <label>ap<small>mm</small><input type="text" inputmode="decimal" data-k="ap" value="${v('ap')}"></label>
      <label>S 轉速<small>min⁻¹</small><input type="text" inputmode="decimal" data-k="n" value="${v('n')}"></label>
      <label>F 進給<small>mm/min</small><input type="text" inputmode="decimal" data-k="fm" value="${v('fm')}"></label>
      <label>冷卻<small>${optPlus('cool',' data-opt-for="cool"').replace('class="oplus"','class="oplus mini"').replace('</svg>','</svg>新增')}</small><select data-k="cool"><option value=""></option>${optWith('cool',[r.cool]).map(c=>`<option ${r.cool===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label>
    </div>
    <label class="f"><span>壽命</span><input type="text" data-k="life" value="${v('life')}" placeholder="例：120 件、45 分鐘、崩刃"></label>
    <div class="f"><span class="fl">結果</span><div class="checks rres">${optWith('result',[r.result]).map(x=>`<label class="${r.result===x?'on':''}${optOld('result',x)?' old':''}" data-res="${esc(x)}">${esc(x)}</label>`).join('')}${optPlus('result',' data-opt-for="result"')}</div></div>
    <label class="f"><span>這組的備註</span><input type="text" data-k="note" value="${v('note')}" placeholder="例：第 2 件開始有振刀"></label>
  </div>`}
function readRuns(){return $$('#tRuns .run').map(el=>{const r={};el.querySelectorAll('[data-k]').forEach(i=>r[i.dataset.k]=i.value);
  r.result=((el.querySelector('.rres label.on')||{}).dataset||{}).res||'';r.best=el.classList.contains('best');return r})}
function renderRuns(runs){runs=runs&&runs.length?runs:[{}];$('#tRuns').innerHTML=runs.map((r,i)=>runCard(r,i,runs.length>1)).join('')}
function readVisitForm(){const t={mat:$('#tMat').value,proc:$('#tProc').value,req:$('#tReq').value,ref:$('#tRef').value,refLife:$('#tRefLife').value,surf:$('#tSurf').value,runs:readRuns()};
  return{date:$('#vDate').value,type:$('#vType').value,content:$('#vContent').value,next:$('#vNext').value,follow:$('#vFollow').value,followT:$('#vFollowT').value,trial:t,who:$$('#vWho label.on').map(l=>l.dataset.who),other:$('#vOther').value}}
function fillVisitForm(d){const t0=cleanTrial(d.trial)||{};const ty=d.type||(VTYPES.includes('拜訪')?'拜訪':VTYPES[0]);fillOptSelects({vtype:ty,proc:t0.proc});
  $('#vDate').value=d.date||today();$('#vType').value=ty;$('#vContent').value=d.content||'';$('#vNext').value=d.next||'';$('#vFollow').value=d.follow||'';$('#vFollowT').value=d.follow&&d.followT||'';paintTChips();
  const t=cleanTrial(d.trial)||{};for(const k of TRIAL_SHARED){const el=$('#t'+k[0].toUpperCase()+k.slice(1));if(el)el.value=t[k]||''}
  renderRuns(t.runs);paintTrial();paintWho(d.who,d.other);setTimeout(growTA,0)}
function visitBase(c,vid,who){const v=vid&&c.visits.find(x=>x.id===vid);
  return v?{date:v.date,type:v.type,content:v.content,next:v.next,follow:'',followT:'',trial:v.trial||{},who:v.who,other:v.other}:{date:today(),type:VTYPES.includes('拜訪')?'拜訪':VTYPES[0],content:'',next:'',follow:c.nextFollow&&c.nextFollow>today()?c.nextFollow:'',followT:c.nextFollow&&c.nextFollow>today()?c.followTime||'':'',trial:{},who:who||[],other:''}}
function showDraftBar(at){const b=$('#vDraft');const has=!!at;b.hidden=!has;if(has)$('#vDraftTx').textContent=(VS.vid?'有還沒儲存的修改':'已自動保存草稿')+'・'+fmtTime(at)}
function saveDraft(){clearTimeout(draftT);const key=VS.key,vid=VS.vid;draftT=setTimeout(()=>{if(VS.key!==key)return;
  const d={...readVisitForm(),at:new Date().toISOString()};
  const empty=!vid&&!d.content.trim()&&!d.next.trim()&&!cleanTrial(d.trial)&&!vPend.length;
  if(empty){try{localStorage.removeItem(key)}catch(_){}draftPhotos.delete(key);showDraftBar(null);return}
  try{localStorage.setItem(key,JSON.stringify(d))}catch(_){}draftPhotos.set(key,{pend:[...vPend],removed:[...VS.removed]});showDraftBar(d.at)},400)}
function openVisit(c,vid,opt={}){VS.preWho=opt.who||[];const v0=vid&&c.visits.find(x=>x.id===vid);VS.ins=v0?!!v0.ins:(!!opt.ins||insOnly(c));
  VS.cid=c.id;VS.vid=vid||null;VS.key=draftKey(c.id,vid);const v=vid&&c.visits.find(x=>x.id===vid);VS.photos=v?[...(v.photos||[])]:[];
  $('#vTitle').textContent=(v?'修改':'新增')+(VS.ins&&!insOnly(c)?'保險紀錄':'紀錄');
  let d=null;try{d=JSON.parse(localStorage.getItem(VS.key)||'null')}catch(_){}
  const mem=draftPhotos.get(VS.key);vPend=mem?[...mem.pend]:[];VS.removed=mem?[...mem.removed]:[];
  fillVisitForm(d||visitBase(c,vid,VS.preWho));showDraftBar(d&&d.at);paintPend();openModal('#mVisit');
  if(!v&&!d)setTimeout(()=>$('#vContent').focus({preventScroll:true}),250)}
function clearDraft(){clearTimeout(draftT);try{localStorage.removeItem(VS.key)}catch(_){}draftPhotos.delete(VS.key)}
async function saveVisit(){const c=contacts.find(x=>x.id===VS.cid);if(!c)return;const f=readVisitForm();
  const trial=f.type==='試刀'?cleanTrial(f.trial):null;
  const keep=VS.photos.filter(p=>!VS.removed.includes(p.id));
  if(!f.content.trim()&&!f.next.trim()&&!vPend.length&&!keep.length&&!trial){toast('請填寫內容、下一步，或加一張照片');return}
  const btn=$('#vSave');btn.disabled=true;
  try{const added=await storePend();
    const isC=isCo(c);const who=isC?f.who:[];const whoN=who.map(id=>{const p=contacts.find(x=>x.id===id);if(p)return p.name;const o=c.visits.find(x=>x.who.includes(id));return o?o.whoN[o.who.indexOf(id)]||'':''});
    const v={id:VS.vid||uid(),date:f.date||today(),type:f.type,content:half(f.content.trim()),next:half(f.next.trim()),updated:new Date().toISOString(),trial,who,whoN,other:isC?f.other.trim():'',ins:!!VS.ins,photos:[...keep,...added]};
    for(const pid of VS.removed)await VP.del(pid,c.id);
    const nc={...c,visits:VS.vid?c.visits.map(x=>x.id===VS.vid?v:x):[...c.visits,v],deletedPhotos:[...(c.deletedPhotos||[]),...VS.removed]};
    if(f.follow){nc.nextFollow=f.follow;nc.followTime=f.followT||''}
    await save(nc);clearDraft();VS.removed=[];closeModal($('#mVisit'));refresh();toast(VS.vid?'已更新紀錄':'已新增紀錄')}
  catch(_){toast('儲存失敗，請檢查網路')}finally{btn.disabled=false}}
/* 下拉選單：跟著自訂選項走；目前選的是舊名字時也保留 */
function fillOptSelects(cur){cur=cur||{vtype:$('#vType').value,proc:$('#tProc').value};
  $('#vType').innerHTML=optWith('vtype',[cur.vtype]).map(t=>`<option>${esc(t)}</option>`).join('');if(cur.vtype)$('#vType').value=cur.vtype;
  $('#tProc').innerHTML='<option value="">（選擇）</option>'+optWith('proc',[cur.proc]).map(p=>`<option>${esc(p)}</option>`).join('');$('#tProc').value=cur.proc||'';
  $('#dlMat').innerHTML=MATERIALS.map(m=>`<option value="${esc(m)}">`).join('')}
fillOptSelects();
/* 下拉選單、輸入框旁邊放「＋」 */
for(const [sel,k] of [['#vType','vtype'],['#tProc','proc'],['#tMat','mat'],['#eForm [name=region]','region']]){const el=$(sel);const w=document.createElement('span');w.className='optrow';
  el.replaceWith(w);w.append(el);w.insertAdjacentHTML('beforeend',optPlus(k,` data-opt-for="${sel}"`))}
/* 按「＋」→ 編輯選項；剛新增的選項直接幫你選好 */
document.addEventListener('click',e=>{const b=e.target.closest('[data-opt]');if(!b)return;e.preventDefault();e.stopPropagation();
  const k=b.dataset.opt,fr=b.dataset.optFor||'',run=b.closest('.run'),ri=run?+run.dataset.ri:-1;
  openOpts(k,added=>{const a=added[0];if(!a)return;
    if(fr==='eCat'||fr==='eStatus'){const i=$(`#${fr} input[value="${CSS.escape(a)}"]`);if(i){i.checked=true;paintChecks();i.dispatchEvent(new Event('change',{bubbles:true}))}}
    else if(fr==='eProc'){for(const n of added){const i=$(`#eProc input[value="${CSS.escape(n)}"]`);if(i)i.checked=true}paintChecks()}
    else if(fr==='cool'||fr==='result'){const r=$$('#tRuns .run')[ri];if(r){if(fr==='cool')r.querySelector('[data-k=cool]').value=a;else{const l=r.querySelector(`.rres label[data-res="${CSS.escape(a)}"]`);if(l){r.querySelectorAll('.rres label').forEach(x=>x.classList.remove('on'));l.classList.add('on')}}}}
    else if(fr){const el=$(fr);if(el){el.value=a;if(fr==='#vType')paintTrial()}}
    if($('#mVisit').classList.contains('on'))saveDraft()})},true);
$('#tRuns').addEventListener('click',e=>{const run=e.target.closest('.run');if(!run)return;
  const rl=e.target.closest('.rres label');if(rl){const on=!rl.classList.contains('on');run.querySelectorAll('.rres label').forEach(l=>l.classList.remove('on'));if(on)rl.classList.add('on');saveDraft();return}
  if(e.target.closest('[data-rbest]')){const runs=readRuns();const i=+run.dataset.ri;const was=runs[i].best;runs.forEach(r=>r.best=false);runs[i].best=!was;renderRuns(runs);saveDraft();return}
  if(e.target.closest('[data-rdel]')){const runs=readRuns();const i=+run.dataset.ri;runs.splice(i,1);renderRuns(runs);saveDraft();return}});
$('#tAddRun').onclick=()=>{const runs=readRuns();const last=runs[runs.length-1]||{};runs.push({tool:last.tool,vc:last.vc,f:last.f,ap:last.ap,n:last.n,fm:last.fm,cool:last.cool});renderRuns(runs);saveDraft();
  const cards=$$('#tRuns .run');const nc=cards[cards.length-1];if(nc){nc.scrollIntoView({behavior:'smooth',block:'center'});const i=nc.querySelector('[data-k=vc]');if(i)setTimeout(()=>i.focus({preventScroll:true}),350)}};
$('#vType').addEventListener('change',()=>{paintTrial();saveDraft()});
$('#mVisit').addEventListener('change',e=>{if(e.target.matches('select'))saveDraft()});
$('#mVisit').addEventListener('input',e=>{if(e.target.id==='vContent')growTA();saveDraft()});
$('#vSave').onclick=saveVisit;
$('#vWho').addEventListener('click',e=>{const l=e.target.closest('[data-who]');if(!l)return;l.classList.toggle('on');saveDraft()});
$('#vDraftClr').onclick=async()=>{if(!await confirmBox('清除這份草稿？\n（還沒儲存的內容和照片都會清掉）',{ok:'清除',danger:true}))return;
  clearDraft();vPend=[];VS.removed=[];const c=contacts.find(x=>x.id===VS.cid);fillVisitForm(visitBase(c||{visits:[]},VS.vid,VS.preWho));showDraftBar(null);paintPend();toast('已清除草稿')};
const vpInput=document.createElement('input');vpInput.type='file';vpInput.accept='image/*';vpInput.multiple=true;vpInput.hidden=true;document.body.appendChild(vpInput);
/* 把圖片加進正在編輯的紀錄（選照片、貼上照片都走這裡） */
async function addVisitImages(files){const out=[];for(const f of files){try{out.push(await fileToPhoto(f))}catch(e){toast(e.message)}}
  if(!out.length)return 0;vPend=vPend.concat(out);paintPend();saveDraft();return out.length}
vpInput.onchange=async()=>{const files=[...vpInput.files];if(!files.length)return;
  if(vPhotoTarget===null){await addVisitImages(files);return}
  const out=[];for(const f of files){try{out.push(await fileToPhoto(f))}catch(e){toast(e.message)}}
  const c=contacts.find(x=>x.id===(vPhotoOwner||S.sel));if(!c)return;const v=c.visits.find(x=>x.id===vPhotoTarget);if(!v)return;
  const add=[];for(const d of out){const id=uid();await VP.put(id,d,c.id);add.push({id,h:hashStr(d)})}
  const nc={...c,visits:c.visits.map(x=>x.id===v.id?{...x,photos:[...(x.photos||[]),...add]}:x)};
  try{await save(nc);renderDetail();toast(`已加入 ${add.length} 張照片`)}catch(_){toast('儲存失敗')}};
/* ---------- 用複製貼上加照片 ----------
   1. 紀錄視窗開著時直接貼上（電腦 Ctrl/⌘+V；iPhone 在內容欄長按 →「貼上」）：剪貼簿裡是圖片就加成照片，是文字就照常貼進欄位
   2. 「貼上照片」按鈕：讀剪貼簿裡的圖片（iPhone 會跳出「貼上」小框要你按一下確認） */
const canPasteImg=()=>!!(navigator.clipboard&&navigator.clipboard.read);
document.addEventListener('paste',async e=>{const m=topModal();if(!m||m.id!=='mVisit')return;
  const dt=e.clipboardData;if(!dt)return;
  const files=[...(dt.files||[])].filter(f=>/^image\//.test(f.type));
  if(!files.length)for(const it of dt.items||[])if(it.kind==='file'&&/^image\//.test(it.type)){const f=it.getAsFile();if(f)files.push(f)}
  if(!files.length)return;   // 不是圖片：讓文字照常貼上
  e.preventDefault();const n=await addVisitImages(files);if(n)toast(`已貼上 ${n} 張照片`)});
async function pasteVisitPhotos(){
  let items;try{items=await navigator.clipboard.read()}catch(e){toast(e&&e.name==='NotAllowedError'?'沒有讀取剪貼簿的權限。也可以在「內容」欄長按 →「貼上」':'讀不到剪貼簿，可以在「內容」欄長按 →「貼上」',4000);return}
  const files=[];for(const it of items){const t=it.types.find(x=>/^image\//.test(x));if(t){try{const b=await it.getType(t);files.push(new File([b],'paste.'+(t.split('/')[1]||'png'),{type:t}))}catch(_){}}}
  if(!files.length){toast('剪貼簿裡沒有圖片，請先複製一張照片');return}
  const n=await addVisitImages(files);if(n)toast(`已貼上 ${n} 張照片`)}
function pickVisitPhotos(target,owner){vPhotoTarget=target;vPhotoOwner=owner||null;vpInput.value='';vpInput.click()}
async function storePend(){const arr=[];for(const d of vPend){const id=uid();await VP.put(id,d,VS.cid);arr.push({id,h:hashStr(d)})}vPend=[];return arr}

/* ---------- 生日、車輛與保險 ---------- */
$('#eBdM').innerHTML='<option value="">月</option>'+Array.from({length:12},(_,i)=>`<option value="${i+1}">${i+1} 月</option>`).join('');
function paintBdDays(){const m=+$('#eBdM').value,y=readBdYear()||2000,cur=$('#eBdD').value;const n=m?new Date(y,m,0).getDate():31;
  $('#eBdD').innerHTML='<option value="">日</option>'+Array.from({length:n},(_,i)=>`<option value="${i+1}">${i+1} 日</option>`).join('');if(cur&&+cur<=n)$('#eBdD').value=cur}
/* 年份：西元 4 位數；1～3 位數當成民國年 */
function readBdYear(){const v=half($('#eBdY').value).replace(/\D/g,'');if(!v)return 0;const n=+v;return v.length===4?n:n>0&&n<200?n+1911:0}
$('#eBdM').onchange=paintBdDays;$('#eBdY').addEventListener('change',paintBdDays);
function fillBirthday(s){const b=bdParts(s);$('#eBdM').value=b?b.m:'';$('#eBdY').value=b&&b.y?b.y:'';paintBdDays();$('#eBdD').value=b?b.d:''}
function readBirthday(){const m=+$('#eBdM').value,d=+$('#eBdD').value,y=readBdYear();if(!m||!d)return '';return (y?y+'-':'')+pad(m)+'-'+pad(d)}
function addCarRow(x={plate:'',exp:''},focus){const d=document.createElement('div');d.className='car-row';if(x.lead)d.dataset.lead='1';
  d.innerHTML=`<label><small>車牌</small><input type="text" data-cp value="${esc(x.plate)}" placeholder="例：ABC-1234" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false"></label><label><small>${x.lead?'別家保險到期（待開發）':'保險到期日'}</small><input type="date" data-ce value="${esc(x.exp)}"></label><button type="button" class="btn sm danger" data-cdel title="刪除這台車" aria-label="刪除這台車">${ic('trash')}</button>`;
  $('#eCars').appendChild(d);if(focus)d.querySelector('[data-cp]').focus()}
const readCars=()=>$$('#eCars .car-row').map(r=>({plate:fmtPlate(r.querySelector('[data-cp]').value),exp:r.querySelector('[data-ce]').value,...(r.dataset.lead?{lead:true}:{})})).filter(x=>x.plate||x.exp);
$('#eAddCar').onclick=()=>addCarRow(undefined,true);
$('#eCars').addEventListener('click',e=>{const b=e.target.closest('[data-cdel]');if(b)b.closest('.car-row').remove()});
/* 車牌：打字時就轉成大寫（注音輸入法組字中先不動），離開欄位時整理成「ABC-1234」 */
$('#eCars').addEventListener('input',e=>{const el=e.target;if(!el.matches('[data-cp]')||e.isComposing)return;const v=half(el.value).toUpperCase();if(v!==el.value){const p=el.selectionStart;el.value=v;try{el.setSelectionRange(p,p)}catch(_){}}});
$('#eCars').addEventListener('compositionend',e=>{const el=e.target;if(el.matches('[data-cp]'))el.value=half(el.value).toUpperCase()});
$('#eCars').addEventListener('focusout',e=>{const el=e.target;if(el.matches('[data-cp]'))el.value=fmtPlate(el.value)});

/* ---------- edit modal ---------- */
let editing=null,editPhotosOrig={front:'',back:''},EM='p';
function paintEditMode(){const f=$('#eForm');const co=EM==='co';
  $$('#eForm [data-m=p]').forEach(el=>el.hidden=co);
  $$('#eForm [data-m=o]').forEach(el=>el.hidden=!co);$('#eMergeBox').hidden=!co||!contacts.some(x=>x.id===editing.id);
  $('#eCoLbl').textContent=co?'公司名稱 *':'公司';$('#ePhLbl').textContent=co?'公司電話（總機）':'公司電話（含分機）';
  $('#eFollowSec').textContent=co?'跟進與備註':'認識情境與跟進';
  let hint='',hideC=false;
  const rc=readCat();
  if(!co){const name=f.querySelector('[name=company]').value.trim();
    if(name&&!rc.insOnly){const cur=coOf(editing);const ex=cur&&normCo(cur.company)===normCo(name)?cur:findCo(name,f.querySelector('[name=taxId]').value);
      if(ex){hideC=true;hint=`狀態、加工類型、刀具品牌、跟進日期和拜訪紀錄都記在「${esc(ex.company)}」的公司頁。`}
      else hint=`儲存後會建立「${esc(name)}」公司（或讓你選要加入哪一家），下面的狀態、加工類型、刀具品牌、跟進日期會記在公司。`}
    else if(name&&rc.insOnly)hint='只選了「保險」：紀錄和跟進日期記在這個人身上，不會建立公司。要接到公司，請再選一個業務類別（例如客戶）。'}
  {const show=!co&&rc.ins;$$('#eForm [data-ins]').forEach(el=>el.hidden=!show);
    if(show&&!$$('#eCars .car-row').length)addCarRow()}
  $$('#eForm [data-m=c]').forEach(el=>el.hidden=hideC);
  // 保險類別用不到加工類型、刀具品牌
  if(!co&&rc.insOnly)$$('#eForm [data-noins]').forEach(el=>el.hidden=true);
  const h=$('#eHint');h.hidden=!hint;h.innerHTML=hint}
$('#eForm').addEventListener('click',e=>{const l=e.target.closest('.checks label');if(!l)return;const i=l.querySelector('input[type=radio]');if(!i)return;
  e.preventDefault();i.checked=!i.checked;paintChecks();i.dispatchEvent(new Event('change',{bubbles:true}))});
$('#eForm').addEventListener('input',e=>{if(e.target.name==='company'||e.target.name==='taxId')paintEditMode()});
$('#eForm').addEventListener('change',e=>{if(e.target.name==='category'||e.target.name==='ins')paintEditMode()});
/* 人改成「只有保險」離開公司後，公司如果變成沒有聯絡人，問要不要一起刪掉（避免留下空殼公司）。刪了回傳公司名稱 */
async function askDropEmptyCo(co,p){co=contacts.find(x=>x.id===co.id);if(!co||peopleOf(co).length)return '';
  const n=co.visits.length;
  if(!await confirmBox(`「${co.company}」已經沒有聯絡人了（${p.name||'這個人'}改成只有保險往來，不再接在公司底下）。\n\n要一起刪除這家公司嗎？${n?`\n\n注意：這家公司還有 ${n} 筆拜訪紀錄，刪除後會一起刪掉，無法復原。`:''}`,{ok:'刪除公司',cancel:'保留',danger:true}))return '';
  try{await Store.del(co);contacts=contacts.filter(x=>x.id!==co.id);return co.company}catch(_){toast('刪除公司失敗');return ''}}
/* 存好一個人之後：接到對的公司（同統編或同名直接加入；很像的問一下；換工作就換公司，舊紀錄留在舊公司） */
async function attach(p){
  if(!linkable(p)){if(p.companyId){const old=coOf(p);const np={...p,companyId:''};await save(np);
      const dropped=old?await askDropEmptyCo(old,np):'';return{p:np,dropped}}return{p}}
  const cur=coOf(p);
  if(cur&&(normCo(cur.company)===normCo(p.company)||(validTaxId(p.taxId)&&p.taxId===cur.taxId))){if(p.logo&&!cur.logo&&!cur.logoOff)await save({...cur,logo:p.logo,logoTone:p.logoTone||''});return{p}}
  let target=findCo(p.company,p.taxId);
  if(!target){const fz=fuzzyCo(p.company);if(fz&&await confirmBox(`「${p.company}」跟已經有的「${fz.company}」很像。\n\n是同一家公司嗎？（不同廠區也算同一家）`,{ok:'加入這家公司',cancel:'建立新公司'}))target=fz}
  const isNew=!target;const [np,co]=await linkTo(p,target||newCoFor(p),!!cur&&!!target);
  return{p:np,co,isNew,moved:!!cur&&cur.id!==co.id}}

function openModal(id){const el=$(id);const was=el.classList.contains('on');el.classList.add('on');document.body.style.overflow='hidden';
  if(!was&&isNarrow()){const st={modal:el.id};if(history.state&&history.state.modal)history.replaceState(st,'');else history.pushState(st,'')}}
function closeModal(el,fromPop){el.classList.remove('on');if(!$$('.modal.on').length)document.body.style.overflow='';
  if(!fromPop)setTimeout(()=>{if(!$$('.modal.on').length&&history.state&&history.state.modal){skipPop++;history.back()}},0)}
function paintChecks(){$$('#eForm .checks label').forEach(l=>l.classList.toggle('on',l.querySelector('input').checked))}
/* 類別、狀態、加工類型、地區的選項（舊名字也列出來，虛線框，存檔時不會不見） */
function paintEditOpts(cur){const f=$('#eForm');const chip=(type,name,k,val,on)=>`<label${optOld(k,val)?' class="old" title="這個選項已經改名或刪除，舊資料保留原本的名字"':''}><input type="${type}"${name?` name="${name}"`:''} value="${esc(val)}" ${on?'checked':''}>${esc(val)}</label>`;
  const rg=f.querySelector('[name=region]');rg.innerHTML='<option value="">（未選）</option>'+optWith('region',[cur.region]).map(r=>`<option>${esc(r)}</option>`).join('');rg.value=cur.region||'';
  const co=EM==='co';
  $('#eCat').innerHTML=optWith('cat',[cur.category]).filter(x=>!(co&&x===INS_CAT)).map(x=>x===INS_CAT?chip('checkbox','ins','cat',x,cur.category===INS_CAT||!!cur.ins).replace('<label','<label data-insc'):chip('radio','category','cat',x,cur.category===x)).join('')+optPlus('cat',' data-opt-for="eCat"');
  $('#eCatLbl').textContent=co?'類別':'類別（「保險」可以跟其他類別一起選）';
  $('#eStatus').innerHTML=optWith('status',[cur.status]).map(x=>chip('radio','status','status',x,cur.status===x)).join('')+optPlus('status',' data-opt-for="eStatus"');
  $('#eProc').innerHTML=optWith('proc',cur.processes||[]).map(p=>chip('checkbox','','proc',p,(cur.processes||[]).includes(p))).join('')+optPlus('proc',' data-opt-for="eProc"');
  paintChecks()}
/* 表單上的類別：業務類別（單選）＋「保險」（可以另外加上去）；只勾保險 = 只有保險往來 */
function readCat(){const f=$('#eForm');const biz=(f.querySelector('[name=category]:checked')||{}).value||'';const ins=!!(f.querySelector('[name=ins]:checked'));
  return{category:biz||(ins?INS_CAT:''),ins,insOnly:ins&&!biz}}
function readEditOpts(){const f=$('#eForm');const rc=readCat();return{ins:rc.ins,category:rc.category||(f.querySelector('[name=category]:checked')||{}).value||'',status:(f.querySelector('[name=status]:checked')||{}).value||'',processes:$$('#eProc input:checked').map(i=>i.value),region:f.querySelector('[name=region]').value}}
/* 還沒儲存就關掉的提醒：打開時記下表單的樣子，關掉前比對有沒有改過 */
let editSnap0='',editIsNew=false;
const editSnap=()=>JSON.stringify([...$$('#mEdit input,#mEdit select,#mEdit textarea')].filter(el=>el.type!=='file').map(el=>el.type==='checkbox'||el.type==='radio'?el.checked:el.value).concat([slotState.edit.front||'',slotState.edit.back||'']));
function editDirty(){if(editSnap()!==editSnap0)return true;
  // 新名片（包括 AI 剛讀好的）：只要有填任何東西或有照片，關掉就會不見，也要問
  return editIsNew&&(!!(slotState.edit.front||slotState.edit.back)||[...$$('#eForm input[type=text],#eForm input[type=tel],#eForm input[type=email],#eForm textarea')].some(el=>el.value.trim()))}
async function openEdit(c,opt={}){
  editing=structuredClone(c||normalize({}));EM=isCo(editing)?'co':'p';
  const isNew=!contacts.some(x=>x.id===editing.id);
  $('#eTitle').textContent=EM==='co'?(isNew?'新增公司':'編輯公司'):isNew?(opt.fromScan?'確認辨識結果':'新增名片'):'編輯名片';
  const f=$('#eForm');
  paintEditOpts(editing);
  FIELDS.forEach(k=>{f.querySelector(`[name=${k}]`).value=editing[k]||''});paintTChips();
  $('#eAddrs').innerHTML='';(editing.addresses||[]).forEach(a=>addAddrRow(a));
  fillBirthday(editing.birthday);$('#eCars').innerHTML='';(editing.cars||[]).forEach(x=>addCarRow(x));
  if(EM==='co')f.querySelector('[name=company]').value=editing.company||'';
  f.querySelector('[name=custNo]').value=editing.custNo||'';
  f.querySelector('[name=aka]').value=(editing.aka||[]).join('、');
  paintChecks();paintEditMode();
  const unc=new Set(opt.uncertain||[]);
  $$('#eForm label.f[data-k]').forEach(l=>l.classList.toggle('warn',unc.has(l.dataset.k)));
  const note=$('#aiNote');
  if(opt.fromScan){note.hidden=false;note.innerHTML=`Claude 已經讀好名片，請<b>對照照片看一下</b>再儲存。${unc.size?'黃色欄位是比較不確定的地方。':''}<br>順便選一下類別、加工類型，填個跟進日期。`}else note.hidden=true;
  if(opt.photos){slotState.edit={...opt.photos};slotOrig.edit={...slotOrig.scan};editPhotosOrig={front:'',back:''}}
  else{slotState.edit={front:'',back:''};slotOrig.edit={front:null,back:null};editPhotosOrig={front:'',back:''};
    if(!isNew){for(const s of ['front','back'])if(editing['has'+(s==='front'?'Front':'Back')]){const d=await Store.getPhoto(editing.id,s);slotState.edit[s]=d;editPhotosOrig[s]=d;
      const o=await Store.getOrig(editing.id,s);if(o&&o.d)slotOrig.edit[s]={src:o.d,quad:o.q||null,rot:o.r||0}}}}
  eAiReset();paintSlots('edit');
  openModal('#mEdit');
  $('#mEdit .mbox').scrollIntoView({block:'start'});
  editIsNew=isNew;editSnap0=editSnap();
}
async function saveCoEdit(){const f=$('#eForm');
  for(const k of CO_FIELDS)editing[k]=half(f.querySelector(`[name=${k}]`).value.trim());
  if(!editing.nextFollow)editing.followTime='';
  editing.aka=[...new Set(f.querySelector('[name=aka]').value.split(/[、,，;；\n]/).map(x=>x.trim()).filter(x=>x&&x!==editing.company))];
  if(!editing.company){toast('請填寫公司名稱');f.querySelector('[name=company]').focus();return}
  editing.taxId=editing.taxId.replace(/\D/g,'');
  if(editing.taxId&&!validTaxId(editing.taxId)&&!await confirmBox(`統一編號「${editing.taxId}」的檢查碼對不起來，可能有一個數字看錯了。\n\n還是要儲存嗎？`,{ok:'仍要儲存',cancel:'回去修改'}))return;
  editing.category=(f.querySelector('[name=category]:checked')||{}).value||'';
  editing.status=(f.querySelector('[name=status]:checked')||{}).value||'';
  editing.processes=$$('#eProc input:checked').map(i=>i.value);
  editing.addresses=$$('#eAddrs .addr-row').map(r=>({label:r.querySelector('[data-al]').value.trim(),address:r.querySelector('[data-aa]').value.trim()})).filter(a=>a.address);
  if(!editing.region)editing.region=findRegion(editing.address)||'';
  const dupNo=findCust(editing.custNo,editing.id);
  if(dupNo&&!await confirmBox(`客戶代碼「${editing.custNo}」已經用在「${dupNo.company}」，可能打錯了。\n\n還是要儲存嗎？`,{ok:'仍要儲存',cancel:'回去修改'}))return;
  const dupCo=contacts.find(x=>isCo(x)&&x.id!==editing.id&&(normCo(x.company)===normCo(editing.company)||(validTaxId(editing.taxId)&&x.taxId===editing.taxId)));
  if(dupCo&&!await confirmBox(`已經有「${dupCo.company}」了，可能是同一家公司。\n\n還是要另外存一家嗎？（要合併的話，到其中一家的「編輯公司」最下面選「合併到另一家」）`,{ok:'仍要儲存'}))return;
  const btn=$('#eSave');btn.disabled=true;btn.textContent='儲存中…';
  try{logStatus(editing);await save(editing);
    for(const p of peopleOf(editing))if(p.company!==editing.company||(!p.taxId&&editing.taxId))await save({...p,company:editing.company});
    closeModal($('#mEdit'));S.sel=editing.id;if(isNarrow()){if(history.state&&history.state.modal)history.replaceState({detail:S.sel},'');else if(!(history.state&&history.state.detail))history.pushState({detail:S.sel},'')}refresh();toast('已儲存')}
  catch(e){toast('儲存失敗：'+((e&&e.message)||'請檢查網路'),4000)}
  finally{btn.disabled=false;btn.textContent='儲存'}}
async function saveEdit(){
  if(EM==='co')return saveCoEdit();
  const f=$('#eForm');
  FIELDS.forEach(k=>{editing[k]=half(f.querySelector(`[name=${k}]`).value.trim())});
  if(!editing.nextFollow)editing.followTime='';
  if(!!$('#eBdM').value!==!!$('#eBdD').value){toast('生日請把月和日都選好');$('#eBdM').focus();return}
  editing.birthday=readBirthday();editing.cars=readCars();
  if(!editing.name){
    // 新的一筆、有公司、沒有名片照片：可以只建立公司（之後拿到名片，到公司頁按「拍名片」）
    const isNew=!contacts.some(x=>x.id===editing.id);
    if(isNew&&editing.company&&!slotState.edit.front&&!slotState.edit.back){
      const ex=findCo(editing.company,editing.taxId);
      if(ex){toast(`已經有「${ex.company}」了，幫你打開`);closeModal($('#mEdit'));S.sel=ex.id;refresh();return}
      if(!await confirmBox(`沒有填姓名，要只建立「${editing.company}」公司嗎？\n\n之後拿到名片，到公司頁按「拍名片」就能加進去。`,{ok:'只建立公司',cancel:'回去填姓名'}))return;
      editing=newCoFor(editing);EM='co';return saveCoEdit()}
    toast('請填寫姓名');f.querySelector('[name=name]').focus();return}
  editing.taxId=editing.taxId.replace(/\D/g,'');
  if(editing.taxId&&!validTaxId(editing.taxId)&&!await confirmBox(`統一編號「${editing.taxId}」的檢查碼對不起來，可能有一個數字看錯了。\n\n還是要儲存嗎？`,{ok:'仍要儲存',cancel:'回去修改'}))return;
  {const rc=readCat();editing.category=rc.category;editing.ins=rc.ins}
  editing.status=(f.querySelector('[name=status]:checked')||{}).value||'';
  editing.processes=$$('#eProc input:checked').map(i=>i.value);
  editing.addresses=$$('#eAddrs .addr-row').map(r=>({label:half(r.querySelector('[data-al]').value.trim()),address:half(r.querySelector('[data-aa]').value.trim())})).filter(a=>a.address);
  if(!editing.region)editing.region=findRegion(editing.address)||'';
  const dig=s=>(s||'').replace(/\D/g,'');
  const dup=contacts.find(x=>!isCo(x)&&x.id!==editing.id&&((editing.email&&x.email&&x.email.toLowerCase()===editing.email.toLowerCase())||(dig(editing.mobile).length>=8&&dig(x.mobile)===dig(editing.mobile))));
  if(dup&&!await confirmBox(`「${dup.name}（${dup.company||'無公司'}）」的 Email 或手機跟這張一樣，可能是同一個人。\n\n還是要另外儲存一張嗎？`,{ok:'仍要儲存'}))return;
  const btn=$('#eSave');btn.disabled=true;btn.textContent='儲存中…';
  try{
    for(const s of ['front','back']){
      const v=slotState.edit[s]||'';
      if(v!==editPhotosOrig[s]){await setPhoto(editing,s,v);const o=v&&slotOrig.edit[s];await Store.putOrig(editing.id,s,o&&o.src?{d:o.src,q:o.quad,r:o.rot||0}:null)}
      else if(v&&slotOrig.edit[s]&&slotOrig.edit[s].src){const o=await Store.getOrig(editing.id,s);if(!o)await Store.putOrig(editing.id,s,{d:slotOrig.edit[s].src,q:slotOrig.edit[s].quad,r:slotOrig.edit[s].rot||0})}
      editing['has'+(s==='front'?'Front':'Back')]=!!v;
    }
    if(slotState.edit.front!==editPhotosOrig.front||!editing.thumb!==!slotState.edit.front)editing.thumb=await makeThumb(slotState.edit.front);
    if(['front','back'].every(s=>!slotState.edit[s]||slotOrig.edit[s]))editing.cropV=CROP_V;
    attaching++;let r;try{logStatus(editing);await save(editing);r=await attach(contacts.find(x=>x.id===editing.id)||editing)}finally{attaching--}
    closeModal($('#mEdit'));S.sel=editing.id;if(isNarrow()){if(history.state&&history.state.modal)history.replaceState({detail:S.sel},'');else if(!(history.state&&history.state.detail))history.pushState({detail:S.sel},'')}refresh();toast(r.co?(r.moved?`已改到「${r.co.company}」，舊公司的紀錄會保留並標示已離職`:r.isNew?`已儲存，並建立「${r.co.company}」公司`:`已儲存，加入「${r.co.company}」`):r.dropped?`已儲存，並刪除了沒有聯絡人的「${r.dropped}」`:'已儲存',3000);
  }catch(e){toast('儲存失敗：'+(e&&e.code==='quota_exceeded'?'雲端空間已滿':(e&&e.message)||'請檢查網路'),4000)}
  finally{btn.disabled=false;btn.textContent='儲存'}
}

/* 跟進時間的快速按鈕：點一下就填好常用的整點、半點；再點一次取消。其他時間用旁邊的時間欄自己選 */
const QUICK_TIMES=['09:00','10:00','11:00','13:30','14:00','15:00','16:00'];
const tLabel=t=>{const [h,m]=t.split(':').map(Number);return (h<12?'上午 ':'下午 ')+(h>12?h-12:h)+(m?':'+String(m).padStart(2,'0'):' 點')};
function paintTChips(){$$('.tchips').forEach(w=>{const v=w.closest('label.f').querySelector('input[type=time]').value;
  w.querySelectorAll('[data-qt]').forEach(b=>b.classList.toggle('on',b.dataset.qt===v))})}
$$('label.f .dt').forEach(dt=>{const w=document.createElement('span');w.className='tchips';
  w.innerHTML=QUICK_TIMES.map(t=>`<button type="button" data-qt="${t}">${tLabel(t)}</button>`).join('');dt.after(w);
  dt.querySelector('input[type=time]').addEventListener('input',paintTChips);
  w.addEventListener('click',e=>{const b=e.target.closest('[data-qt]');if(!b)return;e.preventDefault();
    const tm=dt.querySelector('input[type=time]'),dd=dt.querySelector('input[type=date]');
    tm.value=b.classList.contains('on')?'':b.dataset.qt;tm.dispatchEvent(new Event('input',{bubbles:true}));paintTChips();
    if(tm.value&&!dd.value){toast('記得也選一下跟進日期');dd.focus()}})});

/* ---------- 事後補名片：AI 讀「編輯名片」裡的照片，跟目前填的逐欄比對，讓你挑要留哪一個 ---------- */
let eAiCtl=null,eAiRows=[];
function paintEditAi(){$('#eAiGo').hidden=!(EM==='p'&&slotState.edit.front&&canScan()&&!eAiCtl)}
function eAiReset(){if(eAiCtl)eAiCtl.abort();eAiCtl=null;eAiRows=[];$('#eAiStatus').hidden=true;$('#eAiCmp').hidden=true;$('#eAiCmp').innerHTML=''}
const sameVal=(a,b)=>{const n=s=>half(String(s||'')).toLowerCase().replace(/[\s\-–—().（）#＃]/g,'');return n(a)===n(b)};
function eAiShow(pre,unc){const f=$('#eForm');eAiRows=[];
  for(const k of OCR_KEYS){const card=String(pre[k]||'').trim();if(!card)continue;const el=f.querySelector(`[name=${k}]`);if(!el)continue;
    if(el.tagName==='SELECT'&&![...el.options].some(o=>o.value===card))continue;
    const cur=el.value.trim();if(sameVal(cur,card))continue;
    const lb=((el.closest('label.f')||{}).querySelector?.('span')||{}).textContent||k;
    eAiRows.push({k,label:lb.replace(/\s*\*$/,''),cur,card,unc:unc.includes(k),pick:cur?'cur':'card'})}
  const have=$$('#eAddrs [data-aa]').map(i=>i.value.trim()).concat(f.querySelector('[name=address]').value.trim());
  for(const a of pre.addresses||[])if(!have.some(h=>sameVal(h,a.address)))eAiRows.push({k:'addr',label:'其他地址'+(a.label?`（${a.label}）`:''),cur:null,card:a.address,addr:a,unc:false,pick:'card'});
  const box=$('#eAiCmp');box.hidden=false;
  if(!eAiRows.length){box.innerHTML=`<div class="aicmp"><div class="aih">名片上的資料跟你填的都一樣，不用改。</div></div>`;return}
  box.innerHTML=`<div class="aicmp"><div class="aih">名片上讀到的，跟你填的不一樣的地方。<b>點一下選要留哪一個</b>，再按「套用」。</div>`+
    eAiRows.map((r,i)=>`<div class="airow" data-i="${i}"><div class="ail">${esc(r.label)}${r.unc?'<small>AI 不太確定，請對照照片</small>':''}</div><div class="aich">
      <button type="button" data-ch="cur" class="${r.pick==='cur'?'on':''}"><small>${r.cur===null?'':'目前填的'}</small>${r.cur===null?'不加入':r.cur?esc(r.cur):'（空白）'}</button>
      <button type="button" data-ch="card" class="${r.pick==='card'?'on':''}"><small>名片上的</small>${esc(r.card)}</button></div></div>`).join('')+
    `<div class="aif"><button type="button" class="btn sm" id="eAiCancel">不用了</button><button type="button" class="btn sm pri" id="eAiApply">套用選好的</button></div></div>`}
$('#eAiGo').onclick=async()=>{eAiCtl=new AbortController();paintEditAi();$('#eAiCmp').hidden=true;
  const st=$('#eAiStatus');st.hidden=false;st.querySelector('.spin').hidden=false;$('#eAiStop').hidden=false;$('#eAiTx').textContent='Claude 正在讀名片…（大約 10–40 秒）';
  try{const {pre,unc}=await recognize([slotState.edit.front,slotState.edit.back].filter(Boolean).map(dataUrlToBlob),eAiCtl.signal);
    eAiCtl=null;for(const sd of ['front','back'])if(pre.rot[sd]&&slotState.edit[sd])await rotateSlot('edit',sd,pre.rot[sd]);
    st.hidden=true;eAiShow(pre,unc)}
  catch(e){const code=e&&e.code;if(code==='cancelled'||(e&&e.name==='AbortError'))st.hidden=true;else{$('#eAiTx').textContent=scanErrMsg(code);st.querySelector('.spin').hidden=true;$('#eAiStop').hidden=true}}
  finally{eAiCtl=null;paintEditAi()}};
$('#eAiStop').onclick=()=>{if(eAiCtl)eAiCtl.abort()};
$('#eAiCmp').addEventListener('click',e=>{
  const b=e.target.closest('[data-ch]');if(b){const row=b.closest('.airow');const r=eAiRows[+row.dataset.i];r.pick=b.dataset.ch;row.querySelectorAll('[data-ch]').forEach(x=>x.classList.toggle('on',x===b));return}
  if(e.target.closest('#eAiCancel')){eAiReset();return}
  if(e.target.closest('#eAiApply')){const f=$('#eForm');let n=0;
    for(const r of eAiRows){if(r.pick!=='card')continue;n++;
      if(r.k==='addr'){addAddrRow({label:r.addr.label,address:r.addr.address});continue}
      f.querySelector(`[name=${r.k}]`).value=r.card}
    eAiReset();paintEditMode();toast(n?`已套用 ${n} 個欄位，確認沒問題再按「儲存」`:'沒有改任何欄位');$('#eBasic').scrollIntoView({behavior:'smooth',block:'start'})}});
