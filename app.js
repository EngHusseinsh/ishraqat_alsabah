const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const C=IshraqCore;
const PUSH_URL='https://jgpkiojvamtutvoxbhpr.supabase.co/functions/v1/push';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const digits=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const icon=n=>`<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
function load(key,def){try{const v=JSON.parse(localStorage.getItem('ishraq-'+key));return v??def}catch(_){return def}}
function save(key,v){try{localStorage.setItem('ishraq-'+key,JSON.stringify(v))}catch(_){toast('تعذر الحفظ على الجهاز')}}
let toastTimer;function toast(t){const x=$('#toast');x.textContent=t;x.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>x.classList.remove('show'),2200)}
const dayKey=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const daysAgo=n=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-n);return d};
const dayNumber=()=>{const d=new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)};
const deviceTz=Intl.DateTimeFormat().resolvedOptions().timeZone||'Asia/Baghdad';

// ===== الاتصال والمظهر =====
function updateConnection(){const on=navigator.onLine,x=$('#connectionStatus');x.textContent=on?'● متصل بالإنترنت':'● يعمل دون اتصال بالإنترنت';x.classList.toggle('offline',!on)}
addEventListener('online',updateConnection);addEventListener('offline',updateConnection);updateConnection();
if(localStorage.getItem('ishraq-dark')==='1')document.body.classList.add('dark');
$('#themeBtn').onclick=()=>localStorage.setItem('ishraq-dark',document.body.classList.toggle('dark')?'1':'0');

// ===== الإعدادات =====
const defaults={lat:null,lng:null,city:'',tz:deviceTz,method:'mwl',hanafi:false,adj:{},hijriAdj:0,morningTime:'07:00',eveningTime:'17:00',sleepTime:'22:00',prayerAlerts:true,dhikrAlerts:true,dailyDuaAlert:true,font:1,vibrate:true,goal:33,alertsOn:false};
const old=load('reminders',null);
let S={...defaults,...load('settings',{})};
if(old&&!localStorage.getItem('ishraq-settings')){ // ترحيل مواعيد النسخة السابقة
  for(const k of ['morningTime','eveningTime','sleepTime','prayerAlerts','dhikrAlerts','dailyDuaAlert'])if(k in old)S[k]=old[k];
  S.manual={};for(const k of C.ALERTED)if(old[k+'Time'])S.manual[k]=old[k+'Time'];
  S.alertsOn='Notification'in window&&Notification.permission==='granted';
  save('settings',S);
}
if(!C.METHODS[S.method])S.method='mwl';if(!S.adj||typeof S.adj!=='object')S.adj={};
try{new Intl.DateTimeFormat('en',{timeZone:S.tz})}catch(_){S.tz=deviceTz}
if(!(S.goal>=0))S.goal=33;
function changed(sync=true){save('settings',S);renderPrayer();if(sync&&S.alertsOn){clearTimeout(changed.t);changed.t=setTimeout(()=>startAlerts(false),1200)}}

// ===== الأذكار والعداد =====
const LISTS={morning:data.morning,evening:data.evening,after:data.after,sleep:data.sleep,wake:data.wake};
let favs=load('favs',[]),myDuas=load('my-duas',[]);
if(!Array.isArray(favs))favs=[];if(!Array.isArray(myDuas))myDuas=[];
const isFav=a=>favs.some(f=>f[0]===a[0]);
let W=load('wird',{});if(W.date!==dayKey())W={date:dayKey()};
const left=(k,a)=>W[k]?.[a[0]]??a[4];
const store={}; // عناصر معروضة يمكن مشاركتها
function actions(a,key){store[key]=a;return `<button class="act" data-share="${key}" aria-label="مشاركة النص" title="مشاركة">${icon('share')}</button><button class="act" data-card="${key}" aria-label="مشاركة كبطاقة مصورة" title="بطاقة">${icon('image')}</button><button class="act ${isFav(a)?'saved':''}" data-fav="${key}" aria-pressed="${isFav(a)}" aria-label="حفظ في المفضلة" title="المفضلة">${icon('heart')}</button>`}
function card(a,key,extra=''){return `<article class="dhikr" id="c-${key}"><p class="dhikr-text">${esc(a[1])}</p><div class="dhikr-meta"><span>${esc(a[2])}</span><span>${esc(a[3])}</span></div><div class="dhikr-actions">${extra}${actions(a,key)}</div></article>`}
function countBtn(k,i){const a=LISTS[k][i],n=left(k,a);return `<button class="count" data-count="${k}-${i}" ${n?'':'disabled'} aria-label="${n?'باقي '+n:'اكتمل'}">${n?`<strong>${digits(n)}</strong><small>اضغط بعد القراءة</small>`:'<strong>✓</strong><small>اكتمل</small>'}</button>`}
function renderWird(k){$('#'+k+'List').innerHTML=LISTS[k].map((a,i)=>card(a,k+'-'+i,countBtn(k,i))).join('');LISTS[k].forEach((a,i)=>$('#c-'+k+'-'+i).classList.toggle('done',!left(k,a)));wirdBar(k)}
function wirdBar(k){const L=LISTS[k],done=L.filter(a=>!left(k,a)).length,p=$(`[data-wird-progress="${k}"]`);p.max=L.length;p.value=done;$(`[data-wird-text="${k}"]`).textContent=done===L.length?'أتممتها، تقبل الله منك':`باقي ${digits(L.length-done)} من ${digits(L.length)}`}
function freshDay(){if(W.date!==dayKey()){W={date:dayKey()};Object.keys(LISTS).forEach(renderWird);renderDaily();renderStreak();renderStats()}}
const buzz=p=>{if(S.vibrate)navigator.vibrate?.(p)};
function tapCount(id){
  freshDay();const [k,i]=id.split('-'),a=LISTS[k][+i];let n=left(k,a);if(!n)return;
  (W[k]??={})[a[0]]=--n;save('wird',W);
  const c=$('#c-'+id);c.querySelector('.count').outerHTML=countBtn(k,+i);
  if(n){buzz(12);c.querySelector('.count').focus({preventScroll:true});return}
  buzz(45);c.classList.add('done');wirdBar(k);
  const L=LISTS[k];let nx=L.findIndex((b,j)=>j>+i&&left(k,b));if(nx<0)nx=L.findIndex(b=>left(k,b));
  if(nx>=0){setTimeout(()=>$('#c-'+k+'-'+nx).scrollIntoView({behavior:'smooth',block:'start'}),260)}
  else{buzz([70,60,70]);if(k==='morning'||k==='evening')markDay(k);if(k==='after'||k==='wake'||k==='sleep')toast('أتممتها، تقبل الله منك')}
}
function renderFavs(){$('#favoriteList').innerHTML=favs.length?favs.map((a,i)=>card(a,'fav-'+i)).join(''):'<article class="dhikr">لم تحفظ أي ذكر بعد. اضغط القلب عند أي ذكر لحفظه هنا.</article>'}
function renderMyDuas(){$('#myDuaList').innerHTML=myDuas.length?myDuas.map((d,i)=>{const key='my-'+i;store[key]=[d.title||'دعاء محفوظ',d.text,'دعاء',d.note||'دعاء شخصي',1];return `<article class="dhikr"><strong>${esc(d.title||'دعاء محفوظ')}</strong><p class="dhikr-text">${esc(d.text)}</p><div class="dhikr-meta"><span>${esc(d.note||'دعاء شخصي')}</span><span>${esc(new Date(d.created).toLocaleDateString('ar-IQ'))}</span></div><div class="dhikr-actions"><button class="act" data-share="${key}" aria-label="مشاركة النص">${icon('share')}</button><button class="act" data-card="${key}" aria-label="مشاركة كبطاقة مصورة">${icon('image')}</button><button class="delete-btn" data-delete-dua="${i}">حذف</button></div></article>`}).join(''):'<article class="dhikr">لم تضف أدعية بعد. اكتب أول دعاء من النموذج أعلاه.</article>'}
$('#duaForm').addEventListener('submit',e=>{e.preventDefault();const v=id=>$(id).value.trim(),text=v('#newDuaText');if(!text)return;myDuas.unshift({title:v('#newDuaTitle'),text,note:v('#newDuaNote'),created:Date.now()});save('my-duas',myDuas);e.target.reset();renderMyDuas();toast('تم حفظ الدعاء')});

// ===== المداومة =====
let streak=load('streak',{});
function markDay(k){const d=dayKey();(streak[d]??=[]).includes(k)||streak[d].push(k);save('streak',streak);renderStreak();toast(k==='morning'?'أتممت أذكار الصباح، تقبل الله منك':'أتممت أذكار المساء، تقبل الله منك')}
function renderStreak(){
  let n=0,i=streak[dayKey()]?0:1;while(streak[dayKey(daysAgo(i))]){n++;i++}
  $('#streakNum').textContent=digits(n);
  $('#streakText').textContent=!n?'أكمل أذكار الصباح أو المساء لتبدأ سجل المداومة':(n===1?'يوم من المداومة':n===2?'يومان متواصلان من المداومة':n<=10?'أيام متواصلة من المداومة':'يومًا متواصلًا من المداومة')+(streak[dayKey()]?'':'، أكمل أذكار اليوم لتستمر');
  $('#streakDays').innerHTML=[6,5,4,3,2,1,0].map(x=>{const d=daysAgo(x);return `<span class="${streak[dayKey(d)]?'on':''}${x?'':' today'}">${['ح','ن','ث','ر','خ','ج','س'][d.getDay()]}</span>`}).join('');
}

// ===== آية ودعاء اليوم =====
let today={};
function renderDaily(){const n=dayNumber(),v=dailyVerses[(n*31)%dailyVerses.length],d=dailyDuas[(n*7)%dailyDuas.length];today={verse:['آية اليوم',v[0],'',v[1],1],dua:['دعاء اليوم',d[0],'',d[1],1]};$('#dayVerse').textContent=v[0];$('#dayVerseRef').textContent=v[1];$('#dayDua').textContent=d[0];$('#dayDuaRef').textContent=d[1]}

// ===== المسبحة =====
let T={count:0,log:{},total:0,...load('tasbih',{})};
const pickOption=v=>{const s=$('#dhikrSelect');if([...s.options].some(o=>o.value===v))s.value=v};
function renderCount(){
  const g=S.goal;$('#counter').textContent=digits(T.count);
  $('#ring').style.setProperty('--p',g?(T.count&&T.count%g===0?100:T.count%g/g*100)+'%':'0%');
  const rounds=g?Math.floor(T.count/g):0;$('#targetText').textContent=g?`هدفك: ${digits(g)}${rounds?' · أتممته '+(rounds===1?'مرة':rounds===2?'مرتين':digits(rounds)+(rounds<11?' مرات':' مرة')):''}`:'بدون هدف';
}
function renderStats(){let w=0;for(let i=0;i<7;i++)w+=T.log[dayKey(daysAgo(i))]||0;$('#stToday').textContent=digits(T.log[dayKey()]||0);$('#stWeek').textContent=digits(w);$('#stAll').textContent=digits(T.total)}
$('#countBtn').onclick=()=>{T.count++;T.total++;const d=dayKey();T.log[d]=(T.log[d]||0)+1;save('tasbih',T);renderCount();renderStats();if(S.goal&&T.count%S.goal===0){buzz([90,60,90]);toast('أحسنت، أتممت '+digits(S.goal)+' تسبيحة')}else buzz(15)};
$('#resetBtn').onclick=()=>{T.count=0;save('tasbih',T);renderCount()};
$('#dhikrSelect').onchange=e=>{T.dhikr=e.target.value;T.count=0;save('tasbih',T);renderCount()};
function initTasbih(){
  if(T.dhikr)pickOption(T.dhikr);const g=$('#goalSelect'),std=[...g.options].some(o=>o.value===String(S.goal));
  g.value=std?String(S.goal):'custom';$('#goalCustom').hidden=std;if(!std)$('#goalCustom').value=S.goal;
  $('#vibrate').checked=S.vibrate;$('#vibRow').hidden=!navigator.vibrate;renderCount();renderStats();
}
$('#goalSelect').onchange=e=>{const c=e.target.value==='custom';$('#goalCustom').hidden=!c;if(c){$('#goalCustom').focus();return}S.goal=+e.target.value;save('settings',S);renderCount()};
$('#goalCustom').oninput=e=>{const n=Math.floor(+e.target.value);if(n>=1&&n<=100000){S.goal=n;save('settings',S);renderCount()}};
$('#vibrate').onchange=e=>{S.vibrate=e.target.checked;save('settings',S);buzz(30)};

// ===== المواقيت والتاريخ الهجري =====
const clock=t=>new Intl.DateTimeFormat('ar-IQ-u-nu-arab',{hour:'numeric',minute:'2-digit',hour12:true,timeZone:S.tz}).format(t);
function hijri(date=new Date()){
  const p=C.parts(date,S.tz),d=new Date(Date.UTC(p.year,p.month-1,p.day+Number(S.hijriAdj||0),12));
  const num={};for(const x of new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{day:'numeric',month:'numeric',year:'numeric',timeZone:'UTC'}).formatToParts(d))num[x.type]=parseInt(x.value);
  const M=['محرم','صفر','ربيع الأول','ربيع الآخر','جمادى الأولى','جمادى الآخرة','رجب','شعبان','رمضان','شوال','ذو القعدة','ذو الحجة'];
  const wd=new Intl.DateTimeFormat('ar',{weekday:'long',timeZone:S.tz}).format(date);
  return {d:num.day,m:num.month,text:`${wd} ${digits(num.day)} ${M[num.month-1]} ${digits(num.year)} هـ`,wd:new Date(Date.UTC(p.year,p.month-1,p.day)).getUTCDay()};
}
const OCC={'1-1':'رأس السنة الهجرية','1-10':'يوم عاشوراء','3-12':'المولد النبوي الشريف','7-27':'ذكرى الإسراء والمعراج','8-15':'ليلة النصف من شعبان ويومها','10-1':'عيد الفطر المبارك','12-9':'يوم عرفة','12-10':'عيد الأضحى المبارك'};
const span=ms=>{const m=Math.max(0,Math.ceil(ms/6e4)),h=Math.floor(m/60);return h?`${digits(h)} س ${digits(m%60)} د`:`${digits(m)} د`};
function renderPrayer(){
  const h=hijri();$('#heroDate').textContent=h.text;$('#hijriText').textContent=h.text;
  let occ=OCC[h.m+'-'+h.d]||(h.m===9?'رمضان كريم':'');if(!occ&&h.m===8&&h.d>15)occ='اقترب شهر رمضان المبارك';if(!occ&&h.wd===4)occ='الليلة ليلة الجمعة، أكثر من الصلاة على النبي ﷺ';if(!occ&&h.wd===5)occ='جمعة مباركة، لا تنس سورة الكهف والصلاة على النبي ﷺ';
  $('#occasion').textContent=occ;$('#occasion').hidden=!occ;
  const now=new Date(),p=C.parts(now,S.tz),t=C.timesFor(S,p.year,p.month,p.day),has=!!t;
  $('#noCity').hidden=C.hasPlace(S);$('#prayerBox').hidden=!has;$('#prayerSub').textContent=S.city||(has?'مواقيت يدوية':'لم تُحدد مدينة بعد');
  if(!has){$('#nextText').textContent='اختر مدينتك لعرض المواقيت';$('#nextLabel').textContent='مواقيت الصلاة';$('#nextIn').textContent='';return}
  let next=C.ALERTED.map(k=>[k,t[k]]).find(x=>x[1]>now);
  if(!next){const u=C.timesFor(S,...C.addDays(p,1));next=['fajr',u.fajr]}
  $('#nextLabel').textContent='الصلاة القادمة'+(S.city?' – '+S.city:'');$('#nextText').textContent=C.NAMES[next[0]]+' '+clock(next[1]);$('#nextIn').textContent='بعد '+span(next[1]-now);
  $('#prayerList').innerHTML=C.PRAYERS.filter(k=>t[k]).map(k=>`<div class="${k===next[0]?'next':''}${k==='sunrise'?' minor':''}"><span>${C.NAMES[k]}</span>${k===next[0]?`<em>بعد ${span(next[1]-now)}</em>`:''}<strong>${clock(k===next[0]?next[1]:t[k])}</strong></div>`).join('');
  $('#methodNote').textContent=C.hasPlace(S)?'طريقة الحساب: '+C.METHODS[S.method][0]+'. قد تختلف دقائق عن مسجد منطقتك، ويمكنك تعديلها من الإعدادات.':'مواقيت أدخلتها يدويًا. اختر مدينتك ليحسبها التطبيق تلقائيًا.';
}
setInterval(()=>{freshDay();renderPrayer()},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){freshDay();renderPrayer()}});

// ===== القبلة =====
const KAABA=[21.4225,39.8262];
function qiblaBearing(){const r=Math.PI/180,a=S.lat*r,b=KAABA[0]*r,d=(KAABA[1]-S.lng)*r;return (Math.atan2(Math.sin(d),Math.cos(a)*Math.tan(b)-Math.sin(a)*Math.cos(d))/r+360)%360}
$('#ticks').innerHTML=Array.from({length:36},(_,i)=>`<path d="M120 10v${i%9?6:12}" transform="rotate(${i*10} 120 120)"/>`).join('');
let heading=null,compassOn=false;
function renderQibla(){
  const ok=C.hasPlace(S);$('#compassBtn').hidden=!ok||compassOn;$('#dial').hidden=!ok;
  if(!ok){$('#qiblaText').innerHTML='اختر مدينتك أولًا من <button class="linkbtn" data-go="settings">الإعدادات</button>.';return}
  const q=qiblaBearing(),diff=heading===null?null:((q-heading+540)%360)-180;
  $('#needle').setAttribute('transform',`rotate(${q} 120 120)`);$('#dial').style.transform=`rotate(${-(heading??0)}deg)`;
  $('#dial').classList.toggle('aligned',diff!==null&&Math.abs(diff)<5);
  $('#qiblaText').textContent=diff===null?`القبلة على ${digits(Math.round(q))} درجة من الشمال باتجاه عقارب الساعة.`:Math.abs(diff)<5?'أنت باتجاه القبلة':`استدر ${diff>0?'يمينًا':'يسارًا'} ${digits(Math.round(Math.abs(diff)))} درجة`;
}
function onHeading(e){let h=null;if(typeof e.webkitCompassHeading==='number'&&e.webkitCompassHeading>=0)h=e.webkitCompassHeading;else if((e.absolute||e.type==='deviceorientationabsolute')&&e.alpha!==null)h=360-e.alpha;if(h===null)return;h=(h+(screen.orientation?.angle||0))%360;const was=heading;heading=was===null?h:(was+(((h-was+540)%360)-180)*.25+360)%360;if($('#qibla').classList.contains('active'))renderQibla()}
$('#compassBtn').onclick=async()=>{
  try{if(typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted')throw 0}catch(_){if(isIos){toast('لم تسمح باستخدام البوصلة');return}}
  compassOn=true;addEventListener('ondeviceorientationabsolute'in window?'deviceorientationabsolute':'deviceorientation',onHeading);$('#compassBtn').hidden=true;
  setTimeout(()=>{if(heading===null)$('#compassNote').textContent='لا توجد بوصلة في هذا الجهاز. استخدم الدرجة أعلاه مع أي بوصلة.'},2500);
};

// ===== المشاركة والبطاقة =====
const textOf=a=>a[1]+(a[3]?'\n'+a[3]:'')+'\n\nإشراقة الصباح';
async function shareText(a){const text=textOf(a);if(navigator.share){try{await navigator.share({text})}catch(_){}}else{try{await navigator.clipboard.writeText(text);toast('تم نسخ النص')}catch(_){toast('تعذرت المشاركة')}}}
function download(file){const u=URL.createObjectURL(file),l=document.createElement('a');l.href=u;l.download=file.name;document.body.append(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)}
async function shareFile(file,msg){if(navigator.canShare?.({files:[file]})&&navigator.maxTouchPoints){try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}}download(file);toast(msg)}
async function makeCard(a){
  await Promise.all([document.fonts.load('60px Amiri','ا'),document.fonts.load('700 50px "El Messiri"','ا'),document.fonts.load('36px Tajawal','ا')]);
  const w=1080,cv=document.createElement('canvas'),x=cv.getContext('2d');let size=74,lines,maxH=760;
  const wrap=s=>{x.font=s+'px Amiri, serif';const out=[];let l='';for(const word of a[1].split(/\s+/)){const t=l?l+' '+word:word;if(l&&x.measureText(t).width>w-180){out.push(l);l=word}else l=t}out.push(l);return out};
  while((lines=wrap(size)).length*size*1.85>maxH&&size>40)size-=2;
  const block=lines.length*size*1.85,H=Math.max(1350,Math.round(block+590));cv.width=w;cv.height=H;
  const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#3b2f6b');g.addColorStop(.72,'#a94f76');g.addColorStop(1,'#ffb877');x.fillStyle=g;x.fillRect(0,0,w,H);
  x.fillStyle='#fff1d2';x.beginPath();x.arc(w/2,H-190,105,0,7);x.fill();
  x.fillStyle='#8a4b78';x.globalAlpha=.85;x.beginPath();x.moveTo(0,H-190);x.bezierCurveTo(260,H-260,420,H-170,620,H-160);x.bezierCurveTo(820,H-150,950,H-200,w,H-220);x.lineTo(w,H);x.lineTo(0,H);x.fill();x.globalAlpha=1;
  x.fillStyle='#3b2f6b';x.beginPath();x.moveTo(0,H-110);x.bezierCurveTo(300,H-170,560,H-120,760,H-105);x.bezierCurveTo(900,H-95,1000,H-120,w,H-140);x.lineTo(w,H);x.lineTo(0,H);x.fill();
  x.textAlign='center';x.direction='rtl';x.fillStyle='#fff';x.font=size+'px Amiri, serif';let y=Math.max(120,(H-300-block)/2)+size;for(const l of lines){x.fillText(l,w/2,y);y+=size*1.85}
  if(a[3]){x.font='38px Tajawal, sans-serif';x.fillStyle='#ffe3c8';x.fillText(a[3],w/2,y+10)}
  x.font='700 46px "El Messiri", Tajawal, sans-serif';x.fillStyle='#fff';x.fillText('إشراقة الصباح',w/2,H-38);
  return new Promise(r=>cv.toBlob(r,'image/png'));
}
async function shareCard(a){try{await shareFile(new File([await makeCard(a)],'ishraqat-alsabah.png',{type:'image/png'}),'تم حفظ البطاقة في التنزيلات')}catch(_){toast('تعذر إنشاء البطاقة')}}

// ===== التنقل والأزرار =====
const parent={qibla:'prayer',morning:'adhkar',evening:'adhkar',after:'adhkar',sleep:'adhkar',wake:'adhkar',duas:'adhkar'};
function go(id,push=true){
  if(!$('#'+id+'.page'))id='home';
  $$('.page').forEach(p=>p.classList.toggle('active',p.id===id));$$('.nav button').forEach(b=>b.classList.toggle('selected',b.dataset.go===(parent[id]||id)));
  if(id==='qibla')renderQibla();if(id==='prayer')renderPrayer();if(id==='favorites')renderFavs();
  if(push&&history.state?.p!==id)history.pushState({p:id},'');scrollTo(0,0);
}
history.replaceState({p:'home'},'');addEventListener('popstate',e=>go(e.state?.p||'home',false));
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.go)go(d.go);
  else if(d.count)tapCount(d.count);
  else if(d.share)shareText(store[d.share]);
  else if(d.card)shareCard(store[d.card]);
  else if(d.day){const [what,k]=d.day.split('-');(what==='card'?shareCard:shareText)(today[k])}
  else if(d.wirdReset){delete W[d.wirdReset];save('wird',W);renderWird(d.wirdReset)}
  else if(d.fav){const a=store[d.fav],i=favs.findIndex(f=>f[0]===a[0]);if(i>=0)favs.splice(i,1);else favs.push(a);save('favs',favs);$$('[data-fav]').forEach(x=>{const on=isFav(store[x.dataset.fav]);x.classList.toggle('saved',on);x.setAttribute('aria-pressed',on)});if($('#favorites').classList.contains('active'))renderFavs();toast(i>=0?'أزيل من المفضلة':'أضيف إلى المفضلة')}
  else if(d.deleteDua&&confirm('حذف هذا الدعاء؟')){myDuas.splice(+d.deleteDua,1);save('my-duas',myDuas);renderMyDuas();toast('تم حذف الدعاء')}
});

// ===== صفحة الإعدادات =====
$('#citySelect').insertAdjacentHTML('beforeend',CITIES.map(([c,,L],i)=>`<optgroup label="${c}">${L.map((x,j)=>`<option value="${i}-${j}">${x[0]}</option>`).join('')}</optgroup>`).join(''));
$('#methodSelect').innerHTML=['سني','جعفري'].map(g=>`<optgroup label="${g}">${Object.entries(C.METHODS).filter(m=>m[1][1]===g).map(([k,m])=>`<option value="${k}">${m[0]}</option>`).join('')}</optgroup>`).join('');
$('#adjGrid').innerHTML=C.PRAYERS.map(k=>`<label>${C.NAMES[k]} (دقائق)<input type="number" inputmode="text" min="-60" max="60" step="1" data-adj="${k}"></label>`).join('');
function renderSettings(){
  let v='';CITIES.forEach(([, ,L],i)=>L.forEach((x,j)=>{if(x[0]===S.city&&x[1]===S.lat)v=i+'-'+j}));$('#citySelect').value=v;
  $('#citySelect').options[0].textContent=!v&&C.hasPlace(S)?'موقعي الحالي':'اختر مدينتك';
  $('#methodSelect').value=S.method;$('#hanafi').checked=S.hanafi;$('#hijriAdj').value=String(S.hijriAdj);
  for(const k of ['prayerAlerts','dhikrAlerts','dailyDuaAlert'])$('#'+k).checked=S[k];for(const k of ['morningTime','eveningTime','sleepTime'])$('#'+k).value=S[k];
  $$('[data-adj]').forEach(x=>x.value=S.adj[x.dataset.adj]||0);$('#fontSize').value=S.font;applyFont();
}
const applyFont=()=>document.documentElement.style.setProperty('--fs',[.88,1,1.18,1.4,1.7][S.font]||1);
$('#citySelect').onchange=e=>{if(!e.target.value)return;const [i,j]=e.target.value.split('-'),c=CITIES[i],x=c[2][j];Object.assign(S,{city:x[0],lat:x[1],lng:x[2],tz:c[1]});changed();renderSettings();toast('تم اختيار '+x[0])};
$('#gpsBtn').onclick=()=>{
  if(!navigator.geolocation){toast('الموقع غير متاح في هذا الجهاز');return}toast('جارٍ تحديد الموقع…');
  navigator.geolocation.getCurrentPosition(p=>{Object.assign(S,{city:'موقعك',lat:Math.round(p.coords.latitude*100)/100,lng:Math.round(p.coords.longitude*100)/100,tz:deviceTz});changed();renderSettings();toast('تم تحديد موقعك')},()=>toast('تعذر تحديد الموقع. اختر مدينتك من القائمة.'),{timeout:15000,maximumAge:6e5});
};
$('#methodSelect').onchange=e=>{S.method=e.target.value;changed()};$('#hanafi').onchange=e=>{S.hanafi=e.target.checked;changed()};$('#hijriAdj').onchange=e=>{S.hijriAdj=+e.target.value;changed(false)};
$$('[data-adj]').forEach(x=>x.onchange=()=>{S.adj[x.dataset.adj]=Math.max(-60,Math.min(60,Math.round(+x.value)||0));x.value=S.adj[x.dataset.adj];changed()});
for(const k of ['prayerAlerts','dhikrAlerts','dailyDuaAlert'])$('#'+k).onchange=e=>{S[k]=e.target.checked;changed()};
for(const k of ['morningTime','eveningTime','sleepTime'])$('#'+k).onchange=e=>{if(e.target.value){S[k]=e.target.value;changed()}};
$('#fontSize').oninput=e=>{S.font=+e.target.value;applyFont();save('settings',S)};

// ===== النسخة الاحتياطية =====
const BACKUP=['settings','favs','my-duas','tasbih','streak','wird'];
$('#exportBtn').onclick=()=>{const o={};for(const k of BACKUP){const v=load(k,null);if(v!==null)o[k]=v}shareFile(new File([JSON.stringify({app:'ishraqat-alsabah',version:1,date:new Date().toISOString(),data:o})],'ishraqat-backup-'+dayKey()+'.json',{type:'application/json'}),'تم حفظ النسخة في التنزيلات')};
$('#importBtn').onclick=()=>$('#importFile').click();
$('#importFile').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{
    const b=JSON.parse(await f.text()),d=b.data;if(b.app!=='ishraqat-alsabah'||!d||typeof d!=='object')throw 0;
    const obj=v=>v&&typeof v==='object'&&!Array.isArray(v),str=v=>typeof v==='string',ok={favs:v=>Array.isArray(v)&&v.every(a=>Array.isArray(a)&&str(a[0])&&str(a[1])),'my-duas':v=>Array.isArray(v)&&v.every(a=>obj(a)&&str(a.text)),settings:obj,tasbih:v=>obj(v)&&obj(v.log),streak:obj,wird:obj};
    for(const k of BACKUP)if(k in d&&!ok[k](d[k]))throw 0;
    if(!confirm('ستُستبدل البيانات الحالية ببيانات النسخة. هل تريد المتابعة؟'))return;
    for(const k of BACKUP)if(k in d)save(k,k==='settings'?{...d[k],alertsOn:S.alertsOn}:d[k]);
    location.reload();
  }catch(_){toast('هذا الملف ليس نسخة صالحة من التطبيق')}
};

// ===== التنبيهات =====
let timers=[];const status=t=>{$('#notificationStatus').textContent=t};
const pushSettings=()=>({...(C.hasPlace(S)?{lat:S.lat,lng:S.lng}:{manual:S.manual}),city:S.city==='موقعك'?'':S.city,tz:S.tz,method:S.method,hanafi:S.hanafi,adj:S.adj,prayerAlerts:S.prayerAlerts,dhikrAlerts:S.dhikrAlerts,dailyDuaAlert:S.dailyDuaAlert,morningTime:S.morningTime,eveningTime:S.eveningTime,sleepTime:S.sleepTime});
async function api(body){const r=await fetch(PUSH_URL,{method:'POST',body:JSON.stringify(body)});if(!r.ok)throw Error('server '+r.status);return r.json()}
const b64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function registration(){await navigator.serviceWorker.register('./sw.js');return navigator.serviceWorker.ready}
function localTimers(){ // بديل: يعمل والتطبيق مفتوح فقط
  timers.forEach(clearTimeout);timers=[];const now=new Date(),s={...pushSettings(),adj:S.adj};
  for(const e of C.events(s,now,new Date(+now+864e5)))timers.push(setTimeout(async()=>(await registration()).showNotification(e.title,{body:e.body,icon:'./fajr-192.png',badge:'./badge-96.png',tag:e.key,dir:'rtl',lang:'ar'}),e.t-now));
  timers.push(setTimeout(localTimers,864e5));
}
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIos=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function alertButtons(){$('#disableAlerts').hidden=!S.alertsOn;$('#enableAlerts').textContent=S.alertsOn?'تحديث التنبيهات وإرسال تجربة':'تفعيل التنبيهات'}
async function startAlerts(test){
  const noPlace=S.prayerAlerts&&!C.hasPlace(S)&&!S.manual?' اختر مدينتك لتصلك تنبيهات الصلاة.':'';
  try{
    const reg=await registration();if(!reg.pushManager)throw Error('no push');
    let sub=await reg.pushManager.getSubscription();
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64((await api({action:'key'})).key)});
    const r=await api({action:'subscribe',subscription:sub.toJSON(),settings:pushSettings(),test});
    if(r.test&&r.test!=='sent'){await sub.unsubscribe();throw Error('test '+r.test)}
    timers.forEach(clearTimeout);timers=[];status('التنبيهات مفعلة، وتصلك حتى والتطبيق مغلق.'+noPlace);return true;
  }catch(e){console.warn('push',e);localTimers();status(navigator.onLine?'تعذر تفعيل التنبيه عند إغلاق التطبيق. تعمل التنبيهات الآن ما دام التطبيق مفتوحًا، وأعد المحاولة لاحقًا.':'أنت غير متصل. ستُفعّل التنبيهات عند إغلاق التطبيق بعد عودة الإنترنت.');return false}
}
$('#enableAlerts').onclick=async()=>{
  if(isIos&&!standalone()){status('على الآيفون: ثبّت التطبيق أولًا على الشاشة الرئيسية (زر المشاركة ثم «إضافة إلى الشاشة الرئيسية»)، ثم افتحه من الأيقونة وفعّل التنبيهات.');return}
  if(!('Notification'in window)||!('serviceWorker'in navigator)){status('هذا المتصفح لا يدعم الإشعارات.');return}
  if(await Notification.requestPermission()!=='granted'){status('لم تسمح بالإشعارات. فعّلها من إعدادات الهاتف ثم أعد المحاولة.');return}
  const b=$('#enableAlerts');b.disabled=true;status('جارٍ التفعيل…');S.alertsOn=true;save('settings',S);await startAlerts(true);b.disabled=false;alertButtons();
};
$('#disableAlerts').onclick=async()=>{
  try{const sub=await(await registration()).pushManager?.getSubscription();if(sub){await api({action:'unsubscribe',subscription:{endpoint:sub.endpoint}});await sub.unsubscribe()}}catch(_){status('تعذر الاتصال بالخادم. اتصل بالإنترنت ثم أعد الإيقاف.');return}
  timers.forEach(clearTimeout);timers=[];S.alertsOn=false;save('settings',S);alertButtons();status('تم إيقاف التنبيهات وحذف بياناتك من الخادم.');
};
addEventListener('online',()=>{if(S.alertsOn)startAlerts(false)});

// ===== التثبيت =====
let installEvent=null;const installBtn=$('#installBtn');
if(isIos&&!standalone())installBtn.hidden=false;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;installBtn.hidden=false});
addEventListener('appinstalled',()=>{installEvent=null;installBtn.hidden=true;toast('تم تثبيت التطبيق')});
installBtn.onclick=async()=>{if(installEvent){installEvent.prompt();await installEvent.userChoice;installEvent=null;installBtn.hidden=true}else $('#iosHelp').hidden=!$('#iosHelp').hidden};

// ===== البداية =====
Object.keys(LISTS).forEach(renderWird);$('#duasList').innerHTML=data.duas.map((a,i)=>card(a,'duas-'+i)).join('');
renderFavs();renderMyDuas();renderDaily();renderStreak();initTasbih();renderSettings();renderPrayer();alertButtons();
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').then(()=>{if(S.alertsOn&&Notification.permission==='granted')startAlerts(false);else if(S.alertsOn)status('الإشعارات غير مسموحة من إعدادات الهاتف.')}).catch(()=>{});
