/* 名片管家：共用工具（常數、圖示、對話框、日期、資料庫、照片縮圖、統編檢查、版本紀錄） */
'use strict';
/* ---------- constants ---------- */
const CATS=['客戶','潛在客戶','經銷商','供應商','同業','保險'];
const INS_CAT='保險';   // 「保險」可以單獨選（只有保險往來：不接到公司），也可以加在業務類別上（業務＋保險：照樣接到公司）。舊版叫「私人」
/* 有沒有保險往來：只有保險（category 是保險）或業務＋保險（ins 打勾） */
const hasIns=c=>!!c&&c.kind!=='co'&&(c.category===INS_CAT||!!c.ins);
const insOnly=c=>!!c&&c.kind!=='co'&&c.category===INS_CAT;
const STATUSES=['開發中','報價中','已成交','暫停'];
const PROCS=['車削','銑削','鑽孔','切槽／切斷','螺紋','搪孔','其他'];
const REGIONS=['基隆市','台北市','新北市','桃園市','新竹市','新竹縣','苗栗縣','台中市','彰化縣','南投縣','雲林縣','嘉義市','嘉義縣','台南市','高雄市','屏東縣','宜蘭縣','花蓮縣','台東縣','澎湖縣','金門縣','連江縣','海外'];
const VTYPES=['拜訪','試刀','電話','Email','LINE','展覽','視訊會議','其他'];
const MATERIALS=['S45C','S50C','SCM440','SCM415','SUJ2','SUS304','SUS316','SUS420','FC250','FC300','FCD450','FCD600','SKD11','SKD61','NAK80','AL6061','A7075','黃銅','銅','鈦合金 Ti-6Al-4V','Inconel 718'];
const COOLANTS=['水溶性','油性','乾切','MQL','高壓冷卻'];
const RESULTS=['成功','持平','失敗','待確認'];
const TRIAL_SHARED=['mat','proc','req','ref','refLife','surf'];
const RUN_KEYS=['tool','vc','f','ap','n','fm','cool','life','result','note'];
/* 試刀：共用資料＋好幾組條件（runs）；舊格式（只有一組）自動轉成第 1 組 */
function cleanTrial(t){if(!t||typeof t!=='object')return null;const o={};let any=false;
  for(const k of TRIAL_SHARED){o[k]=String(t[k]??'').trim();if(o[k])any=true}
  let runs=Array.isArray(t.runs)?t.runs:(['tool','vc','f','ap','cool','life','result'].some(k=>t[k])?[t]:[]);
  o.runs=runs.map(r=>{const x={};let has=false;for(const k of RUN_KEYS){x[k]=String((r&&r[k])??'').trim();if(x[k])has=true}x.best=!!(r&&r.best);return has?x:null}).filter(Boolean);
  if(o.runs.length)any=true;if(o.runs.filter(r=>r.best).length>1){let seen=false;o.runs.forEach(r=>{if(r.best){if(seen)r.best=false;seen=true}})}
  return any?o:null}
function trialResult(t){if(!t||!t.runs||!t.runs.length)return '';const b=t.runs.find(r=>r.best&&r.result);if(b)return b.result;if(t.runs.length===1)return t.runs[0].result||'';
  const rs=t.runs.map(r=>r.result).filter(Boolean);return rs.includes('成功')?'成功':rs[0]||''}
function runLine(r,i,many){const cond=[r.vc&&'Vc '+r.vc,r.f&&'f '+r.f,r.ap&&'ap '+r.ap,r.n&&'S '+r.n,r.fm&&'F '+r.fm,r.cool].filter(Boolean).join('　');
  return (r.best?'★ ':'')+(many?`第 ${i+1} 組　`:'')+[r.tool,cond,r.life&&'壽命 '+r.life,r.result,r.note].filter(Boolean).join(' · ')}
function trialLines(t){if(!t)return [];const L=[];
  const a=[t.mat,t.proc].filter(Boolean).join(' · ')+(t.ref?`（對照 ${t.ref}${t.refLife?`，壽命 ${t.refLife}`:''}）`:(t.refLife?`（對照壽命 ${t.refLife}）`:''));if(a)L.push(a);
  if(t.req)L.push('客戶訴求：'+t.req);
  (t.runs||[]).forEach((r,i)=>L.push(runLine(r,i,t.runs.length>1)));
  if(t.surf)L.push(t.surf);return L}
const resultCls=r=>r?optCls('result',r):'';
const COMPOUND=['張簡','范姜','張廖','歐陽','司馬','諸葛','上官','東方','皇甫','慕容','令狐','周黃','江謝','陳黃','簡李','司徒','夏侯','尉遲','公孫'];
const ROLES=['決策者','採購','技術／工程','現場','其他'];
const CO_FIELDS=['company','custNo','taxId','phone','fax','address','region','website','brands','nextFollow','followTime','notes'];
const FIELDS=['name','nameEn','company','taxId','title','dept','mobile','phone','fax','email','address','region','website','brands','metAt','nextFollow','followTime','notes'];

/* ---------- utils ---------- */
/* ---------- line icons (森霧 Forest Mist：線條圖示，不用 emoji) ---------- */
const IC={
up:'<path d="M6 15l6-6 6 6"/>',
down:'<path d="M6 9l6 6 6-6"/>',
grip:'<path d="M5 8h14M5 12h14M5 16h14"/>',
lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
cam:'<path d="M14.5 4h-5L7.5 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3.5z"/><circle cx="12" cy="13" r="3.5"/>',
gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
imp:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/>',
exp:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/>',
layers:'<path d="M12 2l10 5-10 5L2 7z"/><path d="M2 12l10 5 10-5"/><path d="M2 17l10 5 10-5"/>',
sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
back:'<path d="M15 18l-6-6 6-6"/>',
chev:'<path d="M9 18l6-6-6-6"/>',
edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
spark:'<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
trash:'<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>',
x:'<path d="M18 6L6 18M6 6l12 12"/>',
plus:'<path d="M12 5v14M5 12h14"/>',
phone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
mobile:'<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>',
fax:'<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="9" rx="2"/><path d="M6 14h12v7H6z"/>',
mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
pin:'<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
factory:'<path d="M2 20V9l6 4V9l6 4V5h4l1 15z"/><path d="M2 20h20"/>',
link:'<path d="M10 13a5 5 0 0 0 7.1 0l3-3a5 5 0 0 0-7.1-7.1l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.1 0l-3 3a5 5 0 0 0 7.1 7.1l1.7-1.7"/>',
receipt:'<path d="M5 2v20l3-2 2 2 2-2 2 2 2-2 3 2V2l-3 2-2-2-2 2-2-2-2 2z"/><path d="M9 9h6M9 13h6"/>',
building:'<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/>',
map:'<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
cog:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
tool:'<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z"/>',
users:'<circle cx="9" cy="8" r="4"/><path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1"/><path d="M16 4a4 4 0 0 1 0 8M22 21v-1a6 6 0 0 0-4-5.6"/>',
note:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
check:'<path d="M20 6L9 17l-5-5"/>',
copy:'<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
card:'<rect x="2" y="5" width="20" height="14" rx="2.5"/><circle cx="8" cy="11" r="2"/><path d="M5 16a3 3 0 0 1 6 0M14 10h5M14 14h4"/>',
table:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
save:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
plug:'<path d="M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0z"/><path d="M12 18v4"/>',
book:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
sliders:'<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
stop:'<rect x="6" y="6" width="12" height="12" rx="2"/>',
refresh:'<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5M3 21v-5h5"/>',
cal:'<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
gift:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13"/><path d="M12 8c-1.5-3-5-4-5.5-2S9 8 12 8zM12 8c1.5-3 5-4 5.5-2S15 8 12 8z"/>',
car:'<path d="M5 17h14M3 17v-4l2-5.5A2 2 0 0 1 6.9 6h10.2a2 2 0 0 1 1.9 1.5L21 13v4"/><path d="M3 13h18"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
rot:'<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v6h-6"/>',
crop:'<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>',
google:'<path d="M21 12.2c0-.7-.1-1.4-.2-2H12v3.8h5a4.3 4.3 0 0 1-1.9 2.8v2.3h3A9 9 0 0 0 21 12.2z"/><path d="M12 21a8.8 8.8 0 0 0 6.1-2.2l-3-2.3a5.5 5.5 0 0 1-8.2-2.9H3.8v2.4A9 9 0 0 0 12 21z"/><path d="M6.9 13.6a5.4 5.4 0 0 1 0-3.4V7.8H3.8a9 9 0 0 0 0 8.2z"/><path d="M12 6.6a4.9 4.9 0 0 1 3.5 1.4l2.6-2.6A8.8 8.8 0 0 0 3.8 7.8l3.1 2.4A5.4 5.4 0 0 1 12 6.6z"/>',
};
const ic=(n,s)=>`<svg class="i" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"${s?` style="width:${s}px;height:${s}px"`:''}>${IC[n]||''}</svg>`;
const EMOJI_RE=/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2300}-\u{23FF}\u{2139}\u{FE0F}\u{200D}]\s?/gu;
const noEmoji=s=>String(s??'').replace(EMOJI_RE,'');
function hydrateIcons(root=document){root.querySelectorAll('i[data-ic]').forEach(el=>{el.outerHTML=ic(el.dataset.ic)})}
/* 亮色／暗色 */
const Theme={get(){return document.documentElement.dataset.theme==='light'?'light':'dark'},
  set(t){document.documentElement.dataset.theme=t;try{localStorage.setItem('mpgj.theme',t)}catch(_){}
    const m=document.querySelector('meta[name=theme-color]');if(m)m.content=t==='light'?'#EDF1EC':'#0D1210';
    const b=document.getElementById('bTheme');if(b){b.innerHTML=ic(t==='light'?'moon':'sun');b.setAttribute('aria-label',t==='light'?'切換成暗色':'切換成亮色');b.title=b.getAttribute('aria-label')}}};

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* 全形英文字母、數字（輸入法在全形模式打出來的「Ａｐｐｌｉｔｅｃ」）轉成一般的半形；中文標點不動 */
const half=v=>typeof v!=='string'?v:v.replace(/[\uFF10-\uFF19\uFF21-\uFF3A\uFF41-\uFF5A]/g,ch=>String.fromCharCode(ch.charCodeAt(0)-0xFEE0)).replace(/([A-Za-z0-9])\u3000(?=[A-Za-z0-9])/g,'$1 ');
/* 車牌：轉半形、大寫，「ABC1234」自動補成「ABC-1234」 */
const fmtPlate=v=>{let p=half(String(v||'')).toUpperCase().trim().replace(/[\s_－—–]+/g,'-').replace(/-+/g,'-');
  const m=p.match(/^([A-Z]{2,3})(\d{2,4})$/)||p.match(/^(\d{2,4})([A-Z]{2,3})$/);return m?m[1]+'-'+m[2]:p};
/* 生日：存成「1985-03-15」，不知道年份就存「03-15」 */
const bdParts=s=>{const m=String(s||'').trim().match(/^(?:(\d{4})[-\/.])?(\d{1,2})[-\/.](\d{1,2})$/);if(!m)return null;const r={y:m[1]?+m[1]:0,m:+m[2],d:+m[3]};return r.m>=1&&r.m<=12&&r.d>=1&&r.d<=31?r:null};
const bdText0=b=>b?(b.y?b.y+'/':'')+pad(b.m)+'/'+pad(b.d):'';
/* 車牌與保險到期寫成一行文字（Excel 用）：ABC-1234（2027/03/05）、XYZ-5678 */
const carsText=cars=>(cars||[]).map(x=>(x.plate||'（無車牌）')+(x.exp?`（${fmtD(x.exp)}）`:'')).join('、');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today=()=>ymd(new Date());
const addDays=(s,n)=>{const d=new Date(s+'T00:00:00');d.setDate(d.getDate()+n);return ymd(d)};
const daysBetween=(a,b)=>Math.round((new Date(b+'T00:00:00')-new Date(a+'T00:00:00'))/864e5);
const fmtD=s=>s?s.replace(/-/g,'/'):'';
const stamp=()=>today().replace(/-/g,'');
const findRegion=a=>a?REGIONS.find(r=>a.includes(r)||a.includes(r.replace('台','臺'))):'';
function toast(msg,ms=2600){const t=$('#toast');t.textContent=noEmoji(msg);t.classList.add('on');clearTimeout(toast._t);toast._t=setTimeout(()=>t.classList.remove('on'),ms)}

/* in-page dialogs (alert/confirm/prompt are blocked here) */
let dlgQ=Promise.resolve();
function dialog(msg,o){const p=dlgQ.then(()=>dialog1(msg,o));dlgQ=p.catch(()=>{});return p}
function dialog1(msg,{ok='確定',cancel='取消',danger=false,text=null}={}){
  return new Promise(res=>{
    const d=$('#dlg');$('#dlgMsg').textContent=noEmoji(msg);
    const ta=$('#dlgText');ta.hidden=text==null;if(text!=null){ta.value=text;setTimeout(()=>{ta.focus();ta.select()},50)}
    const y=$('#dlgYes'),n=$('#dlgNo');y.textContent=ok;y.classList.toggle('danger',danger);n.hidden=cancel==null;if(cancel)n.textContent=cancel;
    const done=v=>{d.classList.remove('on');y.onclick=n.onclick=d.onclick=null;res(v)};
    if(cancel==null)d.onclick=e=>{if(e.target===d)done(true)};
    y.onclick=()=>done(true);n.onclick=()=>done(false);d.classList.add('on');
  });
}
const confirmBox=(m,o)=>dialog(m,o);
const infoBox=(m,o={})=>dialog(m,{cancel:null,...o});

/* 現在畫面上「疊在最上面」的彈窗：先比 z-index（例如「編輯類別」「裁切」會疊在「編輯名片」上面），一樣高再看誰排在後面 */
function topModal(){let best=null,bz=-Infinity;for(const m of $$('.modal.on')){const z=parseInt(getComputedStyle(m).zIndex,10)||0;if(z>=bz){bz=z;best=m}}return best}
/* 彈窗打開時，把後面的畫面設成 inert（不能點、按 Tab 也不會跑過去）；關掉後焦點回到原本的按鈕 */
const Inert=(()=>{let prev=null,was=null;
  const top=()=>$('#dlg.on')||$('#zoom.on')||topModal();   // 疊在最上面的那一層
  const sync=()=>{const t=top();
    if(t&&!was){const a=document.activeElement;prev=a&&a!==document.body&&!a.matches('input,textarea,select,[contenteditable]')?a:null}
    for(const el of document.body.children){if(el.id==='toast'||el.tagName==='SCRIPT')continue;const off=!!t&&el!==t;if(el.inert!==off)el.inert=off}
    if(!t&&was&&prev&&prev.isConnected){try{prev.focus({preventScroll:true})}catch(_){}prev=null}
    was=t};
  const mo=new MutationObserver(sync);for(const el of $$('.modal,.dlg,.zoom'))mo.observe(el,{attributes:true,attributeFilter:['class']});
  return{sync}})();
/* 一鍵複製：按鈕帶著要複製的文字（data-copy），按下去放進剪貼簿，圖示短暫變成打勾 */
const cpBtn=(text,label)=>text?`<button type="button" class="cpb" data-copy="${esc(text)}" data-cplabel="${esc(label)}" aria-label="複製${esc(label)}" title="複製${esc(label)}">${ic('copy')}</button>`:'';
async function copyText(text,label,btn){
  try{await navigator.clipboard.writeText(text)}catch(_){toast('這個瀏覽器不能自動複製，請長按文字選取');return}
  toast(`已複製${label||''}`);
  if(btn&&!btn._t){const old=btn.innerHTML;btn.innerHTML=ic('check');btn.classList.add('ok');btn._t=setTimeout(()=>{btn.innerHTML=old;btn.classList.remove('ok');btn._t=0},1200)}}
function setNotice(html,err){const n=$('#notice');if(!html){n.hidden=true;return}n.hidden=false;n.className='notice'+(err?' err':'');n.innerHTML=html}
function setSync(t,st){const b=$('#syncBadge');b.querySelector('.stx').textContent=noEmoji(t);b.querySelector('.dot').className='dot '+(st||'')}

const APP_VERSION='2026.12.27-2';
const CHANGELOG=[
  {v:'2026.12.27-2',items:['公司頁可以記「折數」：一眼看到目前的基本倍數，特定產品也能另外記特別倍數；每次改都會留下日期和舊的倍數。「複製全部」不會包含折數']},
  {v:'2026.12.27-1',items:['公司可以填「客戶代碼」（公司系統產生的編號）：在「編輯公司」裡輸入，會顯示在公司名稱下面，可以一鍵複製；首頁搜尋代碼也找得到公司，匯出 Excel 也有這一欄']},
  {v:'2026.12.26-2',items:['收件匣設定：連線結果改成明顯的色塊，按「儲存設定」也會一起測試']},
  {v:'2026.12.26-1',items:['新增選用的私人收件匣，預設關閉；沒有設定的人，畫面和用法都不變']},
  {v:'2026.12.17-2',items:['保險的車可以標成「待開發」（保險在別家）：不會再顯示過期或快到期的提醒；到期日過了會自動算明年，每年到期前 30 天提醒你去開發','首頁「保險」篩選多一個「待開發」名單，照到期日排序；拿到保單後按「改成已承保」就會恢復到期提醒']},
  {v:'2026.12.17-1',items:['拜訪／聯絡紀錄可以用複製貼上加照片：電腦按 Ctrl+V（Mac 按 ⌘+V）；iPhone 在「內容」欄長按 →「貼上」，或按照片區的「貼上照片」']},
  {v:'2026.12.11-1',items:['拜訪／聯絡紀錄：點紀錄內容不會再直接進入編輯，可以放心選取、複製文字；要修改請按右上角的鉛筆按鈕']},
  {v:'2026.12.09-1',items:['修正：在編輯名片時按「＋」新增類別（或狀態、加工類型等選項），視窗會卡住不能打字；按叉叉還會把整張編輯中的名片關掉。現在恢復正常','修正：從編輯名片打開「裁切」時按鈕按不動的問題；電腦上按 Esc 只會關掉最上面的視窗','編輯名片時還沒按「儲存」就關掉（按叉叉、取消、往右滑或返回），會先問你「確定要關掉嗎？」，不會再一不小心把填好的內容弄丟']},
  {v:'2026.11.30-1',items:['把聯絡人改成只有「保險」時，如果原本的公司因此沒有任何聯絡人，會問你要不要一起刪除這家公司，不會再留下空的公司']},
  {v:'2026.11.24-4',items:['自動找名片：比較不會被木紋、反光圍出來的小框騙到（名片通常佔畫面一大塊，太小的框會扣分）；深色名片放在深色木桌上仍可能找錯，找錯時請按「裁切」自己拉四個角']},
  {v:'2026.11.24-3',items:['拍名片改回 iPhone 內建相機（可以拍照或從相簿選），App 自己的框框相機先拿掉','自動找名片更準：深色名片放在深色桌上、旁邊有桌子裂縫或桌緣、鍵盤時，不會再把桌子框進來；名片上有大字或色塊時也不會只切到一半']},
  {v:'2026.11.24-2',items:['手機拍名片改用 App 自己的相機：畫面上有名片形狀的框，對準就好，裁切會準很多（也可以按「相簿」改用系統相機或選照片）','自動找名片四個角更準：找到大概位置後會再仔細對齊一次，比較不用自己微調；名片邊緣印有色條的也找得到']},
  {v:'2026.11.24-1',items:['新增「工作報告」（在「匯出」裡）：選今年、這一季、上一季、近 30 天或自訂期間，看聯絡次數、接觸客戶、試刀成功、每月次數和各客戶進展；可以複製、匯出 Excel，也可以請 AI 寫成給老闆看的報告（不含保險）','從今天開始，改公司或名片的「狀態」時會記下日期，報告就能算出這段期間有幾家「轉為已成交」']},
  {v:'2026.11.20-1',items:['一鍵複製：公司名稱、姓名、電話、地址等每個欄位旁邊都有複製按鈕，按一下就能貼給別人','「公司資料」「詳細資料」右邊多了「複製全部」，一次複製名稱、電話、地址等聯絡資料（不含備註這類自己的筆記）']},
  {v:'2026.11.16-2',items:['電腦上用鍵盤操作：打開視窗後按 Tab 只會在視窗裡面移動，不會跑到後面的畫面；關掉視窗會回到剛剛按的按鈕','Gemini 的 API 金鑰改用比較安全的方式傳送']},
  {v:'2026.11.16-1',items:['Google 雲端同步：登入過期時，只要你新增或修改資料，App 會自動重新連結再同步，不用再按「點我同步」（平常打開不會打擾）','跟進可以加時間（例：明天 09:00），有常用時間的快速按鈕；清單和日曆同一天照時間排','點「逾期跟進」「7 天內」會自動照下次跟進排序','日曆會顯示過去的紀錄（紅色橫槓），看得到哪天跟哪間聯絡過','事後補拍名片：編輯名片放上照片可以讓 AI 讀，跟你填的逐欄挑；公司頁可以直接拍名片；只填公司不填人名也能建立','試刀資料加「客戶訴求」；搜尋框加清除按鈕；首頁改用小色塊']},
  {v:'2026.11.10-8',items:['首頁清單預設改成「最近更新」排前面（公司底下的聯絡人改過，公司也會排到前面）；想看跟進順序，到篩選選「排序：下次跟進」']},
  {v:'2026.11.10-7',items:['修正：電腦上類別太多時，最右邊的類別會被擋住；現在點了會自動捲到中間，也可以用滑鼠滾輪或按住拖曳左右捲動']},
  {v:'2026.11.10-6',items:['「保險」可以跟業務類別一起選：例如本來是「客戶」，後來也談保險，就再點「保險」，這個人照樣在公司底下，下面多出車牌和保險到期日可以填','只選「保險」的人（只有保險往來），編輯時不再顯示狀態、加工類型、刀具品牌','在公司上班、也有保險往來的人：公司頁和清單上名字旁邊有小車子圖示；首頁點「保險」也會列出他','這種人可以按「保險紀錄」記保險的聯絡，記在這個人身上，不會出現在公司頁；保險的跟進日期也記在個人','拍名片 AI 辨識時會順便判斷名片的方向，上下顛倒、側躺的照片會自動轉正','照片框多了「旋轉」按鈕，按一下順時針轉 90 度；「裁切」畫面的黃色邊是名片上緣，可以按「轉向」換方向']},
  {v:'2026.11.10-5',items:['名片自動裁切更準：桌面上有反光、或木紋很明顯時，不會再把桌面框進去','日曆按鈕移到首頁「逾期跟進、7 天內、全部」那一排的最右邊','沒有名片照片的公司，色塊也改成名片的形狀，清單更整齊']},
  {v:'2026.11.10-4',items:['首頁公司那一列改成顯示這家公司聯絡人的名片縮圖（沒有名片照片的公司才顯示色塊）']},
  {v:'2026.11.10-3',items:['名片自動裁切變準了：改成找名片的四條直邊，深色名片放在深色桌面、有反光也找得到；找不到可信的邊就不亂切','以前存的名片照片也會自動裁切、拉正（原始照片留在這台手機，按「編輯 → 裁切」可以重新調整）','首頁的名片縮圖改成完整的橫式名片，直式名片會轉成橫的，每一列都一樣整齊','「保險」類別不再顯示加工類型、刀具品牌']},
  {v:'2026.11.10-2',items:['拿掉「分享」功能（分享連結的內容藏在網址裡，傳出去就收不回來）。要給別人資料，可以用搜尋找到那一筆，再用「匯出 → 只匯出目前清單」']},
  {v:'2026.11.10-1',items:['首頁右上角新增「日曆」：一個月一格，上下滑動看其他月份，標出聯絡人的生日、保險到期日和跟進日期；上面的按鈕可以隱藏或顯示某一種，點日期就能看是誰、直接點進去','聯絡人新增「生日」欄位，年份可以不填（民國年也可以）','「私人」類別改名成「保險」（原本私人的人會自動變成保險），保險類別可以填好幾台車的車牌和保險到期日，車牌打小寫會自動變大寫','選「保險」類別時，可以篩選已過期、30／60／90 天內到期的人，清單上也會標出快到期的；按「已續保 +1 年」就能更新到期日','拍名片改成自動找出照片裡的名片，裁掉桌面並把名片拉正；不滿意可以按「裁切」自己拖四個角。不再從名片剪 logo','類別、狀態、試刀結果的顏色可以按「其他顏色」從調色盤挑任何顏色','用全形打的英文和數字（例如 Ａｐｐｌｉｔｅｃ）會自動變成一般寬度，不會字距很開']},
  {v:'2026.11.09-11',items:['滑動放開後停得更乾脆：左右滑換類別、右滑返回、右滑關閉頁面都更快到位，類別的玻璃也一起加快']},
  {v:'2026.11.09-10',items:['右滑返回上一頁、右滑關閉全螢幕頁面，放開手指後也改成接著手指的速度慢慢停下，整個 App 的滑動手感一致']},
  {v:'2026.11.09-9',items:['左右滑切換類別：放開手指後，頁面會接著手指的速度慢慢停下，不再突然加速']},
  {v:'2026.11.09-8',items:['左右滑切換類別更順：下一個類別的清單會跟著一起滑進來，不再中間空白、卡一下']},
  {v:'2026.11.09-7',items:['首頁的類別按鈕改成「液態玻璃」效果：選中的類別下面墊一塊半透明玻璃，換類別時會滑過去','在清單上左右滑時，玻璃會跟著手指移動']},
  {v:'2026.11.09-6',items:['首頁可以左右滑切換類別：往左滑換到下一個，往右滑回上一個，上方的類別按鈕會跟著移動']},
  {v:'2026.11.09-5',items:['確認刪除的按鈕改成紅底白字，比較清楚']},
  {v:'2026.11.09-4',items:['修正：在編輯選項的畫面點選項時，會跳出 iPhone 的「檔案」App','選項可以長按拖曳調整順序（或按住右邊的 ≡ 直接拖）；點一下名字就能改名']},
  {v:'2026.11.09-3',items:['選項可以自訂：類別、狀態、加工類型、地區、拜訪類型、工件材質、冷卻方式、試刀結果，旁邊按「＋」就能新增、改名、刪除、調整順序','類別、狀態、試刀結果可以選顏色（灰、綠、藍、橘、紅、紫）','正在使用的選項改名或刪除時會先提醒；舊資料保留原本的名字（表單裡用虛線框顯示），不會被改掉','自訂的選項會跟著 Google 雲端硬碟同步，也會存進完整備份','「私人」類別和「試刀」類型有特別用途，不能改名或刪除']},
  {v:'2026.11.09-2',items:['右滑返回時，上方的按鈕列固定不動','修正：從公司點進聯絡人，再右滑返回時，會先閃到首頁才回到公司頁；現在會直接回到公司頁，也會回到原本捲動的位置']},
  {v:'2026.11.09-1',items:['程式整理：拆成幾個小檔案，之後比較好維護。功能和外觀都沒有改變']},
  {v:'2026.11.07-18',items:['Logo 去背，不再有白色底；深色 logo 在暗色模式會加一圈淡淡的白邊，才看得清楚','修正：用 Gemini 時找不到 logo（Gemini 回報位置的方式不一樣），之前沒找到的公司會再找一次']},
  {v:'2026.11.07-17',items:['公司 logo 改成直接從名片上剪下來：拍名片時一起找，已經存好的名片也會自動補（每家公司找一次）','不用再上網找網站圖示','剪得不好看可以到「編輯公司」按「不要這個 logo」','沒有 logo 的公司，漸層圖示再縮小一點']},
  {v:'2026.11.07-15',items:['修正：清單上找得到 logo 的公司，圖示是一片白的']},
  {v:'2026.11.07-14',items:['拿掉「在公司的角色」','可以把兩家公司合併：到「編輯公司」最下面按「合併到另一家公司」，舊名字會留在「其他名稱」，公司頁會顯示「也叫：…」','用其他名稱也搜尋得到；之後拍到舊名字的名片，也會自動加入同一家','公司 logo 縮小一點、圖示放大填滿；沒有 logo 的漸層不再放字']},
  {v:'2026.11.07-13',items:['修正：點進公司或名片有時候畫面是空白的','類別、狀態、角色選了之後，再點同一個就能取消','沒有 logo 的公司改用彩色漸層加公司第一個字']},
  {v:'2026.11.07-12',items:['改成以公司為主：清單一家公司一列，下面小字是這家公司的人（最多 2 位，其他顯示 +N）','拜訪紀錄和跟進日期記在公司，每筆紀錄可以選這次的窗口；私人分類照舊記在人身上','公司頁會依接觸次數排聯絡人（還沒有紀錄時依職稱）；換工作的人在舊公司顯示「已離職」，舊紀錄保留','自動找公司網站的 logo，找不到就留白','分享可以選要給哪些人、附幾筆紀錄、要不要附備註','Excel 匯出改成「公司」、「聯絡人」、「拜訪紀錄」三個工作表']},
  {v:'2026.11.07-11',items:['試刀可以記好幾組條件：按「新增一組條件」會帶入上一組的設定，只要改不同的地方','每組都有刀具、Vc、f、ap、S 轉速、F 進給、冷卻、壽命、結果、備註；按星號標出建議條件','Excel 匯出時每一組條件各佔一列，方便篩選比較；舊的試刀紀錄會自動變成第 1 組']},
  {v:'2026.11.07-10',items:['修正：打開別人分享的名片時，有時會看到舊版頁面，試刀內容沒有顯示']},
  {v:'2026.11.07-9',items:['拍名片、編輯、拜訪紀錄等全螢幕頁面，右滑返回也改成跟 iPhone 一樣的效果；從螢幕最左邊滑也能正常關閉']},
  {v:'2026.11.07-8',items:['新增／修改拜訪紀錄改成獨立的全螢幕頁面，內容框會跟著字數變大，適合寫長的試刀過程','點一下舊紀錄（或鉛筆圖示）就能修改','新增「試刀」類型，有材質、加工方式、刀具、切削條件、壽命、結果等欄位，Excel 也會一起匯出','寫到一半關掉會自動保留草稿，上方的「清除草稿」可以一次清掉']},
  {v:'2026.11.07-7',items:['「已更新」通知太長時可以上下滑動，「知道了」按鈕一定看得到；點旁邊空白處也能關閉','更新通知只顯示最近的內容，完整紀錄在「設定 → 更新紀錄」']},
  {v:'2026.11.07-6',items:['手機主畫面的 App 圖示換成森霧風格（要把舊圖示刪掉、重新加入主畫面才會換）']},
  {v:'2026.11.07-5',items:['右滑回上一頁改成跟 iPhone 一樣的效果：詳細頁跟著手指移動，名片清單從左邊滑出來；快速一撥也能返回']},
  {v:'2026.11.07-4',items:['手機上方區域變精簡（大約只佔畫面三分之一），名片清單看得更多','地區、加工、排序收進搜尋框旁邊的篩選按鈕，有用篩選時按鈕上會有小綠點','不再跳出提醒備份的訊息']},
  {v:'2026.11.07-3',items:['修正手機上名片很多、公司名稱很長時，畫面變太寬、右邊被切掉的問題']},
  {v:'2026.11.07-2',items:['拍名片、設定、編輯等全螢幕畫面，也可以往右滑回上一頁','拍名片畫面的「正面／背面」拍照按鈕移到下面，單手大拇指就按得到']},
  {v:'2026.11.07-1',items:['全新「森霧」風格：暗色毛玻璃卡片、背景極光、鼠尾草綠主色','右上角太陽／月亮按鈕可以切換亮色和暗色','所有圖示改成線條圖示，不再用 emoji','手機上「拍名片」移到右下角的大按鈕，單手好按','名片詳細頁改成四個大按鈕（編輯、分享、查公司、拜訪前查詢），拜訪紀錄日期更好讀','給同事看的唯讀分享頁和使用說明也換成新風格']},
  {v:'2026.11.06-4',items:['名片詳細頁新增「分享」：產生一個唯讀網址，用 LINE 傳給同事，對方不用安裝 App 也能看到名片資料、備註和拜訪紀錄（不含照片）','分享連結 1 天後自動失效，對方打開只會看到「連結已過期」']},
  {v:'2026.11.06-3',items:['開啟 Google 雲端同步：到「設定」最下面按「用 Google 帳號開啟同步」，手機和電腦的資料就會自動同步','每個人的資料存在自己的 Google 雲端硬碟，不會跟別人混在一起']},
  {v:'2026.11.06-2',items:['拜訪／聯絡紀錄可以加照片（例如試刀後的工件），一筆紀錄可以放好幾張','已經存好的紀錄也能按「加照片」補上，點照片可以放大','照片會跟著完整備份和雲端同步一起保存']},
  {v:'2026.11.06-1',items:['新增「手機和電腦同步」：用 Google 帳號連結後，名片、照片、拜訪紀錄會存到你自己的 Google 雲端硬碟，在每台裝置自動同步','兩台裝置都修改過同一張名片時，以最後修改的為準；拜訪紀錄會合併，不會互相蓋掉','上方的狀態標籤會顯示上次同步時間，點一下就能立即同步']},
  {v:'2026.11.04-5',items:['新增「更新紀錄」：在設定最下面點版本號就能查看','更新到新版本後，會自動告訴你這次改了什麼']},
  {v:'2026.11.04-4',items:['批次辨識碰到 AI「每分鐘次數上限」時，會自動等 30 秒再繼續，不用重按','當天免費額度用完時，會提醒你額度重置的時間']},
  {v:'2026.11.04-3',items:['設定最下面顯示版本號','有新版本時會自動更新，並跳出「已更新到新版本」']},
  {v:'2026.11.04-2',items:['預設改用輕量模型（Gemini 3.5 Flash-Lite、Claude Haiku），比較快也比較省','在名片頁面往右滑就能回到清單','AI 暫時出錯時會自動再試一次','測試連線失敗時，會顯示錯誤代碼和原因']},
  {v:'2026.11.04-1',items:['第一版：拍照辨識名片、批次拖拉辨識、拜訪紀錄、跟進提醒','多個地址、統一編號、匯出 Excel／Outlook、完整備份與匯入','可以離線使用，資料存在自己的裝置','支援 Claude、ChatGPT、Gemini，使用自己的 API 金鑰']}
];
function changelogHTML(list){return list.map(c=>`<div style="margin-bottom:14px"><div style="font-weight:700;color:var(--pri)">版本 ${c.v}${c.v===APP_VERSION?' <span class="badge" style="background:var(--grn-soft);color:var(--grn)">目前版本</span>':''}</div><ul style="margin:6px 0 0;padding-left:20px;line-height:1.7">${c.items.map(i=>`<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}

/* ---------- local store (IndexedDB) ---------- */
let contacts=[];
const photoCache=new Map();
const LDB={db:null,
  open(){return new Promise(res=>{try{const r=indexedDB.open('mpgj',1);
    r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('contacts',{keyPath:'id'});d.createObjectStore('photos');d.createObjectStore('meta')};
    r.onsuccess=()=>{this.db=r.result;res(true)};r.onerror=()=>res(false)}catch(_){res(false)}})},
  req(store,mode,fn){return new Promise((res,rej)=>{if(!this.db){rej(new Error('無法存取本機資料庫'));return}const tx=this.db.transaction(store,mode);const r=fn(tx.objectStore(store));tx.oncomplete=()=>res(r&&r.result);tx.onerror=()=>rej(tx.error||new Error('儲存失敗'));tx.onabort=()=>rej(tx.error||new Error('儲存空間不足或被拒絕'))})},
  all(){return this.req('contacts','readonly',s=>s.getAll())},
  get(store,k){return this.req(store,'readonly',s=>s.get(k))},
  put(store,v,k){return this.req(store,'readwrite',s=>k===undefined?s.put(v):s.put(v,k))},
  del(store,k){return this.req(store,'readwrite',s=>s.delete(k))}
};
const Store={
  async put(c){await LDB.put('contacts',structuredClone(c))},
  async del(c){const t=(await Meta.get('deleted'))||{};t[c.id]=new Date().toISOString();await Meta.set('deleted',t);Sync.dirty();await LDB.del('contacts',c.id);for(const v of c.visits||[])for(const ph of v.photos||[])await VP.del(ph.id);for(const s of ['front','back']){await LDB.del('photos',c.id+':'+s).catch(()=>{});await LDB.del('photos',c.id+':'+s+':orig').catch(()=>{});photoCache.delete(c.id+':'+s)}},
  async putPhoto(id,side,data){const k=id+':'+side;if(data)await LDB.put('photos',data,k);else await LDB.del('photos',k);photoCache.set(k,data||'')},
  /* 裁切前的原始照片（只存在這台手機，不上傳雲端），給「裁切」重新調整用 */
  async putOrig(id,side,o){const k=id+':'+side+':orig';try{if(o&&o.d)await LDB.put('photos',o,k);else await LDB.del('photos',k)}catch(_){}},
  async getOrig(id,side){try{return (await LDB.get('photos',id+':'+side+':orig'))||null}catch(_){return null}},
  async getPhoto(id,side){const k=id+':'+side;if(photoCache.has(k))return photoCache.get(k);try{const v=(await LDB.get('photos',k))||'';photoCache.set(k,v);return v}catch(_){return ''}}
};
const VP={key:id=>'vp:'+id,
  async put(id,d){await LDB.put('photos',d,this.key(id));photoCache.set(this.key(id),d)},
  async get(id){const k=this.key(id);if(photoCache.has(k))return photoCache.get(k);try{const v=(await LDB.get('photos',k))||'';photoCache.set(k,v);return v}catch(_){return ''}},
  async del(id){await LDB.del('photos',this.key(id)).catch(()=>{});photoCache.delete(this.key(id))}};
const Meta={get:k=>LDB.get('meta',k).catch(()=>null),set:(k,v)=>LDB.put('meta',v,k).catch(()=>{})};
function hashStr(str){let h=0x811c9dc5;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,0x01000193)}return(h>>>0).toString(16).padStart(8,'0')+'-'+str.length.toString(36)}
async function setPhoto(c,side,data){await Store.putPhoto(c.id,side,data||'');c['has'+(side==='front'?'Front':'Back')]=!!data;c.photoHash={...(c.photoHash||{}),[side]:data?hashStr(data):''}}

function parseAddrText(t){return String(t||'').split(/\n|；/).map(l=>l.trim()).filter(Boolean).map(l=>{const m=l.match(/^([^：:]{1,12})[：:]\s*(.+)$/);return m?{label:m[1].trim(),address:m[2].trim()}:{label:'',address:l}})}
const addrText=c=>c.addresses.map(a=>(a.label?a.label+'：':'')+a.address).join('\n');
const mapLink=a=>`<a class="btn sm" style="margin-left:6px;vertical-align:middle" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a)}">${ic('map')}地圖</a>`;
function normalize(c){
  const o={id:c.id||uid(),name:'',nameEn:'',company:'',custNo:'',taxId:'',title:'',dept:'',mobile:'',phone:'',fax:'',email:'',address:'',region:'',website:'',
    kind:'',companyId:'',role:'',aka:[],logo:'',logoTone:'',logoOff:false,logoTry:'',category:'',status:'',statusLog:[],rates:[],addresses:[],processes:[],photoHash:{},deletedVisits:[],deletedPhotos:[],brands:'',metAt:'',notes:'',nextFollow:'',followTime:'',birthday:'',cars:[],cropV:0,ins:false,thumb:'',hasFront:false,hasBack:false,visits:[],created:'',updated:''};
  for(const k in o){if(c[k]!=null)o[k]=c[k]}
  if(typeof o.processes==='string')o.processes=o.processes.split(/[;；、,，]/).map(s=>s.trim()).filter(Boolean);
  if(!Array.isArray(o.processes))o.processes=[];
  if(typeof o.addresses==='string')o.addresses=parseAddrText(o.addresses);
  o.addresses=(Array.isArray(o.addresses)?o.addresses:[]).map(a=>({label:String(a&&a.label||'').trim(),address:String(a&&a.address||'').trim()})).filter(a=>a.address);
  if(!o.photoHash||typeof o.photoHash!=='object')o.photoHash={};
  if(!Array.isArray(o.deletedVisits))o.deletedVisits=[];
  o.visits=(Array.isArray(o.visits)?o.visits:[]).map(v=>({id:v.id||uid(),date:v.date||'',type:v.type||'拜訪',content:v.content||'',next:v.next||'',updated:v.updated||'',trial:cleanTrial(v.trial),who:Array.isArray(v.who)?v.who.filter(Boolean):[],whoN:Array.isArray(v.whoN)?v.whoN:[],other:v.other||'',ins:!!v.ins,photos:(Array.isArray(v.photos)?v.photos:[]).filter(x=>x&&x.id).map(x=>{const p={id:x.id,h:x.h||''};if(x.o)p.o=x.o;if(x.d)p.d=x.d;return p})}));
  if(!Array.isArray(o.deletedPhotos))o.deletedPhotos=[];
  if(!Array.isArray(o.statusLog))o.statusLog=[];
  // 折數：倍數 0 代表取消特別倍數；壞掉的資料不要留
  o.rates=(Array.isArray(o.rates)?o.rates:[]).filter(r=>r&&/^\d{4}-\d{2}-\d{2}$/.test(r.d||'')&&Number.isFinite(+r.v)&&+r.v>=0).map(r=>({id:r.id||uid(),item:String(r.item||'').trim(),v:+r.v,d:r.d}));
  if(!o.created)o.created=new Date().toISOString();
  if(!o.updated)o.updated=o.created;
  if(!o.region)o.region=findRegion(o.address)||'';
  if(o.category==='私人')o.category=INS_CAT;
  o.ins=o.kind!=='co'&&(o.category===INS_CAT||!!o.ins);
  for(const k in o)if(typeof o[k]==='string'&&k!=='thumb'&&k!=='logo')o[k]=half(o[k]);
  o.addresses.forEach(a=>{a.label=half(a.label);a.address=half(a.address)});
  {const b=bdParts(o.birthday);o.birthday=b?(b.y?b.y+'-':'')+pad(b.m)+'-'+pad(b.d):''}
  if(typeof o.cars==='string')o.cars=o.cars.split(/[、;；\n]/).map(t=>{const m=t.match(/^\s*(.*?)\s*(?:[（(]\s*(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})\s*[)）])?\s*$/);return m?{plate:m[1]==='（無車牌）'?'':m[1],exp:m[2]?`${m[2]}-${pad(m[3])}-${pad(m[4])}`:''}:null}).filter(Boolean);
  o.cars=(Array.isArray(o.cars)?o.cars:[]).map(x=>({plate:fmtPlate(x&&x.plate),exp:/^\d{4}-\d{2}-\d{2}$/.test(x&&x.exp)?x.exp:'',...(x&&x.lead?{lead:true}:{})})).filter(x=>x.plate||x.exp);
  return o;
}
/* 狀態改變時記下日期（例：哪天變成「已成交」），工作報告用；只在「編輯」儲存時呼叫 */
function logStatus(c){const old=contacts.find(x=>x.id===c.id);if(old===c||!c.status||(old&&old.status===c.status))return;
  const L=Array.isArray(c.statusLog)?c.statusLog:[];if((L[L.length-1]||{}).s===c.status)return;c.statusLog=[...L,{s:c.status,d:today()}]}
async function save(c){c.updated=new Date().toISOString();await Store.put(c);const i=contacts.findIndex(x=>x.id===c.id);if(i>=0)contacts[i]=c;else contacts.push(c);Sync.dirty()}

/* ---------- images ---------- */
function loadImg(src){return new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error('無法讀取這張圖片'));i.src=src})}
async function shrinkTo(src,max,q){const img=await loadImg(src);const s=Math.min(1,max/Math.max(img.width,img.height));const cv=document.createElement('canvas');cv.width=Math.round(img.width*s);cv.height=Math.round(img.height*s);cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);return cv.toDataURL('image/jpeg',q)}
async function fileToPhoto(file){
  const url=URL.createObjectURL(file);
  try{let q=.8,max=1400,d=await shrinkTo(url,max,q);
    while(d.length>230000&&(q>.45||max>700)){if(q>.5)q-=.1;else max-=200;d=await shrinkTo(url,max,q)} // stays under the 256 KiB per-document limit
    return d}finally{URL.revokeObjectURL(url)}
}
/* 清單上的名片縮圖：橫的長方形；直式名片轉 90 度放進去，每一列才會一樣整齊 */
async function makeThumb(d){if(!d)return '';const img=await loadImg(d);const W=img.width,H=img.height,rot=H>W*1.05;
  const s=Math.min(1,220/Math.max(W,H)),cw=Math.round((rot?H:W)*s),ch=Math.round((rot?W:H)*s);
  const cv=document.createElement('canvas');cv.width=cw;cv.height=ch;const g=cv.getContext('2d');
  if(rot){g.translate(cw,0);g.rotate(Math.PI/2)}g.drawImage(img,0,0,W*s,H*s);return cv.toDataURL('image/jpeg',.72)}
function dataUrlToBlob(d){const [h,b]=d.split(',');const bin=atob(b);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new Blob([u],{type:h.match(/:(.*?);/)[1]})}

/* ---------- photo slot widgets ---------- */
let pickCtx=null; // {target:'scan'|'edit', side}
const slotState={scan:{front:'',back:''},edit:{front:'',back:''}};
function paintSlots(target){
  const root=target==='scan'?$('#scanSlots'):$('#editSlots');
  root.querySelectorAll('.pslot').forEach(s=>{const src=slotState[target][s.dataset.side];const pv=s.querySelector('.pv');
    pv.style.backgroundImage=src?`url('${src}')`:'';[...pv.children].forEach(ch=>ch.style.visibility=src?'hidden':'visible');pv.style.color=src?'transparent':'';
    s.querySelector('[data-clear]').style.visibility=src?'visible':'hidden';for(const b of s.querySelectorAll('[data-crop],[data-rot]'))b.style.visibility=src?'visible':'hidden'});
  if(target==='scan')$('#scanGo').disabled=!slotState.scan.front||!canScan();
  if(target==='edit'&&typeof paintEditAi==='function')paintEditAi();
}

/* ---------- 統一編號 checksum (財政部規則：加權和可被 5 整除；第 7 碼為 7 時另一算法) ---------- */
function validTaxId(id){
  if(!/^\d{8}$/.test(id))return false;
  const w=[1,2,1,2,1,2,4,1];let sum=0;
  for(let i=0;i<8;i++){const p=+id[i]*w[i];sum+=Math.floor(p/10)+(p%10)}
  return sum%5===0||(id[6]==='7'&&(sum+1)%5===0);
}

/* ---------- name split ---------- */
function splitName(n){
  n=(n||'').trim();if(!n)return['',''];
  if(!/[一-鿿]/.test(n)){const p=n.split(/\s+/);return p.length===1?[p[0],'']:[p.slice(0,-1).join(' '),p[p.length-1]]}
  const s=n.replace(/\s+/g,'');const cs=COMPOUND.find(x=>s.startsWith(x)&&s.length>x.length);
  if(cs)return[s.slice(cs.length),cs];return s.length<=1?[s,'']:[s.slice(1),s[0]];
}
