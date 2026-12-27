/* 名片管家：每家公司的折數（系統價格 × 倍數）
   co.rates 是一本流水帳：[{id, item:'' 代表基本倍數、有字代表特別倍數（產品、型號…）, v:倍數（0 = 取消特別倍數）, d:日期}]
   「目前」= 同一個項目裡，日期最近、而且已經開始的那一筆。改倍數是多記一筆，舊的不會被蓋掉。 */
'use strict';
const rateKey=s=>half(String(s||'')).trim().toLowerCase().replace(/\s+/g,'');
const rateX=v=>'×'+v;
/* 新的在前面；同一天的話，後記的算新的 */
const rateSorted=co=>(co.rates||[]).map((r,i)=>({r,i})).sort((a,b)=>b.r.d.localeCompare(a.r.d)||b.i-a.i).map(x=>x.r);
/* 目前的倍數：{base:{v,d}或 null, items:[{item,v,d}], next:還沒開始的} */
function rateNow(co){const t=today(),seen=new Set();let base=null;const items=[],all=rateSorted(co);
  for(const r of all){const k=rateKey(r.item);if(r.d>t||seen.has(k))continue;seen.add(k);if(!r.v)continue;if(k)items.push(r);else base=r}
  return{base,items:items.sort((a,b)=>a.item.localeCompare(b.item,'zh-Hant')),next:all.filter(r=>r.d>t).reverse()}}
const rateName=r=>r.item?`「${r.item}」`:'基本倍數';
/* 給 Excel、合併備註用的一行字 */
const rateItemsText=co=>rateNow(co).items.map(r=>`${r.item} ${r.v}`).join('、');
const rateText=co=>{const n=rateNow(co);return [n.base&&'基本 '+n.base.v,rateItemsText(co)].filter(Boolean).join('、')};

/* ---------- 公司頁 ---------- */
let rateOpen='';   // 哪家公司的紀錄是展開的（改完重畫時保持展開）
function ratesBlock(co){const n=rateNow(co),all=rateSorted(co);
  const head=`<div class="gh"><span>折數</span><span class="sp"></span><button type="button" class="btn sm" data-rnew>${ic(all.length?'edit':'plus')}${all.length?'改倍數':'記錄倍數'}</button></div>`;
  if(!all.length)return head;
  return head+`<div class="dgrp glass rate">
    <div class="rbase"><span class="rl">基本倍數</span>${n.base?`<b>${rateX(n.base.v)}</b><span class="rd">${fmtD(n.base.d)} 起</span>`:'<span class="rd">還沒填</span>'}</div>
    ${n.items.map(r=>`<div class="ritem"><span class="rn">${esc(r.item)}</span><b>${rateX(r.v)}</b><span class="rd">${fmtD(r.d)} 起</span><button type="button" class="cpb" data-redit="${esc(r.item)}" aria-label="改「${esc(r.item)}」的倍數" title="改倍數">${ic('edit')}</button></div>`).join('')}
    ${n.next.map(r=>`<div class="rnext">${fmtD(r.d)} 開始：${esc(rateName(r))} ${r.v?rateX(r.v):'取消'}</div>`).join('')}
    <details${rateOpen===co.id?' open':''} data-rlog><summary>改過的紀錄・${all.length} 筆</summary>
      ${all.map(r=>`<div class="rlog"><span class="rd">${fmtD(r.d)}</span><span class="rn">${esc(r.item||'基本倍數')}</span><b>${r.v?rateX(r.v):'取消特別倍數'}</b><button type="button" class="cpb" data-rdelete="${esc(r.id)}" aria-label="刪除這筆" title="刪除這筆（記錯的時候）">${ic('trash')}</button></div>`).join('')}</details></div>`}

/* ---------- 改倍數的視窗 ---------- */
let rateCo='';
const rateCur=(co,item)=>{const n=rateNow(co),k=rateKey(item);return k?n.items.find(r=>rateKey(r.item)===k)||null:n.base};
function paintRateHint(){const co=contacts.find(x=>x.id===rateCo);if(!co)return;const item=$('#rItem').value.trim(),c=rateCur(co,item);
  $('#rHint').textContent=c?`${rateName({item})}目前是 ${rateX(c.v)}（${fmtD(c.d)} 起）`:item?`${rateName({item})}還沒記過，會新增一個特別倍數`:'還沒記過基本倍數';
  $('#rEnd').hidden=!(item&&c)}
function openRate(co,item=''){rateCo=co.id;$('#rCo').textContent=co.company;$('#rItem').value=item;$('#rVal').value='';$('#rDate').value=today();
  $('#dlRate').innerHTML=[...new Set(contacts.filter(isCo).flatMap(x=>(x.rates||[]).map(r=>r.item)).filter(Boolean))].map(x=>`<option value="${esc(x)}">`).join('');
  paintRateHint();openModal('#mRate');setTimeout(()=>$('#rVal').focus({preventScroll:true}),250)}
/* 「1。18」「１．１８」「×1.18」都看得懂；看不懂回傳 0 */
function rateParse(s){const t=half(String(s||'')).replace(/[。．，,]/g,'.').replace(/[×xX*\s]/g,'');return /^\d{1,3}(\.\d{1,4})?$/.test(t)?+t:0}
async function rateSave(end){const co=contacts.find(x=>x.id===rateCo);if(!co)return;
  const item=half($('#rItem').value).trim(),d=$('#rDate').value||today();let v=0;
  if(end){if(!await confirmBox(`取消「${item}」的特別倍數？\n\n之後就照基本倍數算，以前的紀錄會留著。`,{ok:'取消特別倍數',cancel:'返回'}))return}
  else{v=rateParse($('#rVal').value);if(!v){toast('請填倍數，例如 1.18');$('#rVal').focus();return}
    if((v<.5||v>3)&&!await confirmBox(`倍數是 ${v}，跟平常差很多，是不是打錯了？\n\n例：一點一八請打 1.18`,{ok:'沒錯，儲存',cancel:'回去修改'}))return;
    const c=rateCur(co,item);if(c&&c.v===v&&d>=c.d){toast(`${rateName({item})}目前就是 ${rateX(v)}`);return}}
  const old=(co.rates||[]).find(r=>rateKey(r.item)===rateKey(item));   // 同一個項目沿用原本的寫法
  try{await save({...co,rates:[...(co.rates||[]),{id:uid(),item:old?old.item:item,v,d}]});closeModal($('#mRate'));refresh();toast(end?`已取消「${item}」的特別倍數`:d>today()?`已記下，${fmtD(d)} 開始`:`${rateName({item})}改成 ${rateX(v)}`)}catch(_){toast('儲存失敗')}}
$('#rItem').addEventListener('input',paintRateHint);
$('#rSave').onclick=()=>rateSave(false);$('#rEnd').onclick=()=>rateSave(true);
$('#rVal').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();rateSave(false)}});
$('#main').addEventListener('toggle',e=>{if(e.target.matches('[data-rlog]'))rateOpen=e.target.open?S.sel:''},true);
$('#main').addEventListener('click',async e=>{const co=contacts.find(x=>x.id===S.sel);if(!co||!isCo(co))return;
  if(e.target.closest('[data-rnew]')){openRate(co);return}
  const ed=e.target.closest('[data-redit]');if(ed){openRate(co,ed.dataset.redit);return}
  const del=e.target.closest('[data-rdelete]');if(!del)return;const r=(co.rates||[]).find(x=>x.id===del.dataset.rdelete);if(!r)return;
  if(await confirmBox(`刪除這筆紀錄？\n\n${fmtD(r.d)}　${rateName(r)} ${r.v?rateX(r.v):'取消'}\n\n記錯時才需要刪。要改倍數請用「改倍數」，舊的會留著。`,{ok:'刪除',danger:true})){
    const c=contacts.find(x=>x.id===co.id);try{await save({...c,rates:c.rates.filter(x=>x.id!==r.id)});refresh();toast('已刪除')}catch(_){toast('刪除失敗')}}});
