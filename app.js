const $=s=>document.querySelector(s);
const data={
morning:[
["أصبحنا وأصبح الملك لله","أصبحنا وأصبح الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير.","مرة واحدة","صحيح مسلم"],
["اللهم بك أصبحنا","اللهم بك أصبحنا، وبك أمسينا، وبك نحيا، وبك نموت، وإليك النشور.","مرة واحدة","سنن أبي داود والترمذي"],
["رضيت بالله ربًا","رضيت بالله ربًا، وبالإسلام دينًا، وبمحمد ﷺ نبيًا.","ثلاث مرات","سنن أبي داود والترمذي"],
["سيد الاستغفار","اللهم أنت ربي لا إله إلا أنت، خلقتني وأنا عبدك، وأنا على عهدك ووعدك ما استطعت، أعوذ بك من شر ما صنعت، أبوء لك بنعمتك عليّ، وأبوء بذنبي، فاغفر لي؛ فإنه لا يغفر الذنوب إلا أنت.","مرة واحدة","صحيح البخاري"],
["آية الكرسي","﴿اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ...﴾ إلى نهاية الآية.","مرة واحدة","سورة البقرة: ٢٥٥"],
["المعوذات","سورة الإخلاص، وسورة الفلق، وسورة الناس.","ثلاث مرات لكل سورة","سنن أبي داود والترمذي"]
],
evening:[
["أمسينا وأمسى الملك لله","أمسينا وأمسى الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير.","مرة واحدة","صحيح مسلم"],
["اللهم بك أمسينا","اللهم بك أمسينا، وبك أصبحنا، وبك نحيا، وبك نموت، وإليك المصير.","مرة واحدة","سنن أبي داود والترمذي"],
["رضيت بالله ربًا","رضيت بالله ربًا، وبالإسلام دينًا، وبمحمد ﷺ نبيًا.","ثلاث مرات","سنن أبي داود والترمذي"],
["سيد الاستغفار","اللهم أنت ربي لا إله إلا أنت، خلقتني وأنا عبدك، وأنا على عهدك ووعدك ما استطعت، أعوذ بك من شر ما صنعت، أبوء لك بنعمتك عليّ، وأبوء بذنبي، فاغفر لي؛ فإنه لا يغفر الذنوب إلا أنت.","مرة واحدة","صحيح البخاري"],
["المعوذات","سورة الإخلاص، وسورة الفلق، وسورة الناس.","ثلاث مرات لكل سورة","سنن أبي داود والترمذي"]
],
duas:[
["دعاء جامع من القرآن","رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ.","—","سورة البقرة: ٢٠١"],
["دعاء الاستعانة","اللهم أعنّي على ذكرك وشكرك وحسن عبادتك.","—","سنن أبي داود والنسائي"],
["دعاء الهم والحزن","اللهم إني أعوذ بك من الهم والحزن، والعجز والكسل، والبخل والجبن، وضَلَع الدَّين وغلبة الرجال.","—","صحيح البخاري"],
["سؤال العفو والعافية","اللهم إني أسألك العفو والعافية في الدنيا والآخرة.","—","سنن أبي داود"]
]};

const connectionStatus=$('#connectionStatus');
function updateConnectionStatus(){
  if(!connectionStatus)return;
  const online=navigator.onLine;
  connectionStatus.textContent=online?'● متصل بالإنترنت':'● يعمل دون اتصال بالإنترنت';
  connectionStatus.classList.toggle('offline',!online);
}
window.addEventListener('online',updateConnectionStatus);
window.addEventListener('offline',updateConnectionStatus);
updateConnectionStatus();

const favs=JSON.parse(localStorage.getItem('ishraq-favs')||'[]');
let myDuas=JSON.parse(localStorage.getItem('ishraq-my-duas')||'[]');
let count=0, timers=[];
const ayah='﴿وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا ۝ وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ ۚ وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ ۚ إِنَّ اللَّهَ بَالِغُ أَمْرِهِ ۚ قَدْ جَعَلَ اللَّهُ لِكُلِّ شَيْءٍ قَدْرًا﴾';
const dailyDua='اللهم ألهمني رشدي، وقني شر نفسي.';
function toast(t){const x=$('#toast');x.textContent=t;x.classList.add('show');setTimeout(()=>x.classList.remove('show'),1900)}
function escapeHtml(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function renderList(id,arr,key){$(id).innerHTML=arr.map((a,i)=>`<article class="dhikr"><p class="dhikr-text">${a[1]}</p><div class="dhikr-meta"><span>${a[2]}</span><span>${a[3]}</span></div><div class="dhikr-actions"><button class="smallbtn" data-share="${encodeURIComponent(a[1])}">مشاركة</button><button class="smallbtn ${favs.some(f=>f[0]===a[0])?'saved':''}" data-fav="${key}-${i}">${favs.some(f=>f[0]===a[0])?'♥ محفوظ':'♡ حفظ'}</button></div></article>`).join('')}
function renderMyDuas(){const host=$('#myDuaList');if(!host)return;host.innerHTML=myDuas.length?myDuas.map((d,i)=>`<article class="dhikr"><strong>${escapeHtml(d.title||'دعاء محفوظ')}</strong><p class="dhikr-text">${escapeHtml(d.text)}</p><div class="dhikr-meta"><span>${escapeHtml(d.note||'دعاء شخصي')}</span><span>${new Date(d.created).toLocaleDateString('ar')}</span></div><div class="dhikr-actions"><button class="smallbtn" data-copy-dua="${i}">نسخ الدعاء</button><button class="delete-btn" data-delete-dua="${i}">حذف</button></div></article>`).join(''):'<article class="dhikr">لم تضف أدعية بعد. اكتب أول دعاء من النموذج أعلاه.</article>'}
function refresh(){renderList('#morningList',data.morning,'morning');renderList('#eveningList',data.evening,'evening');renderList('#duaList',data.duas,'duas');renderMyDuas();$('#favoriteList').innerHTML=favs.length?favs.map(a=>`<article class="dhikr"><p class="dhikr-text">${a[1]}</p><div class="dhikr-meta"><span>${a[2]}</span><span>${a[3]}</span></div><button class="smallbtn" data-remove="${a[0]}">إزالة من المفضلة</button></article>`).join(''):'<article class="dhikr">لم تحفظ أي ذكر بعد.</article>'}
function go(id){document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id===id));document.querySelectorAll('.nav button').forEach(b=>b.classList.toggle('selected',b.dataset.go===id));window.scrollTo({top:0,behavior:'smooth'})}
document.addEventListener('click',async e=>{
 const nav=e.target.closest('[data-go]');if(nav){go(nav.dataset.go);return}
 const f=e.target.closest('[data-fav]');if(f){const [kind,n]=f.dataset.fav.split('-'),a=data[kind][+n];const idx=favs.findIndex(x=>x[0]===a[0]);if(idx>=0)favs.splice(idx,1);else favs.push(a);localStorage.setItem('ishraq-favs',JSON.stringify(favs));refresh();toast(idx>=0?'تمت الإزالة':'أضيف إلى المفضلة');return}
 const rem=e.target.closest('[data-remove]');if(rem){const i=favs.findIndex(x=>x[0]===rem.dataset.remove);if(i>=0)favs.splice(i,1);localStorage.setItem('ishraq-favs',JSON.stringify(favs));refresh();return}
 const cp=e.target.closest('[data-copy-dua]');if(cp){await navigator.clipboard?.writeText(myDuas[+cp.dataset.copyDua].text);toast('تم نسخ الدعاء');return}
 const del=e.target.closest('[data-delete-dua]');if(del){myDuas.splice(+del.dataset.deleteDua,1);localStorage.setItem('ishraq-my-duas',JSON.stringify(myDuas));renderMyDuas();toast('تم حذف الدعاء');return}
 const sh=e.target.closest('[data-share]');if(sh){const txt=decodeURIComponent(sh.dataset.share);if(navigator.share){try{await navigator.share({text:txt})}catch(_){}}else{await navigator.clipboard?.writeText(txt);toast('تم نسخ الذكر')}return}
});
$('#duaForm')?.addEventListener('submit',e=>{e.preventDefault();const title=$('#newDuaTitle').value.trim(),text=$('#newDuaText').value.trim(),note=$('#newDuaNote').value.trim();if(!text)return;myDuas.unshift({title,text,note,created:Date.now()});localStorage.setItem('ishraq-my-duas',JSON.stringify(myDuas));$('#duaForm').reset();renderMyDuas();toast('تم حفظ الدعاء')});
const digits=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);function update(){if($('#counter'))$('#counter').textContent=digits(count)}
$('#countBtn').onclick=()=>{count++;update();if(count%33===0)toast('أحسنت، أتممت ٣٣ تسبيحة')};$('#resetBtn').onclick=()=>{count=0;update()};$('#dhikrSelect').onchange=()=>{count=0;update()};
$('#themeBtn').onclick=()=>{document.body.classList.toggle('dark');localStorage.setItem('ishraq-dark',document.body.classList.contains('dark')?'1':'0')};if(localStorage.getItem('ishraq-dark')==='1')document.body.classList.add('dark');

const reminderIds=['fajr','dhuhr','asr','maghrib','isha','morning','evening','sleep'];
const defaultSettings={fajrTime:'05:00',dhuhrTime:'12:00',asrTime:'15:00',maghribTime:'18:00',ishaTime:'19:30',morningTime:'07:00',eveningTime:'17:00',sleepTime:'22:00',prayerAlerts:true,dhikrAlerts:true,dailyDuaAlert:true};
let settings={...defaultSettings,...JSON.parse(localStorage.getItem('ishraq-reminders')||'{}')};
function loadSettings(){Object.keys(defaultSettings).forEach(k=>{const el=$('#'+k);if(el){if(el.type==='checkbox')el.checked=!!settings[k];else el.value=settings[k]}})}
function saveSettings(){Object.keys(defaultSettings).forEach(k=>{const el=$('#'+k);if(el)settings[k]=el.type==='checkbox'?el.checked:el.value});localStorage.setItem('ishraq-reminders',JSON.stringify(settings))}
function notify(title,body){if(!('Notification'in window)||Notification.permission!=='granted')return;if(navigator.serviceWorker?.controller){navigator.serviceWorker.ready.then(reg=>reg.showNotification(title,{body,icon:'./icon-192.png',badge:'./badge-96.png',tag:title,renotify:true,data:{url:'./index.html'}})).catch(()=>new Notification(title,{body}))}else new Notification(title,{body})}
function nextDate(time){const [h,m]=time.split(':').map(Number);const d=new Date();d.setHours(h,m,0,0);if(d<=new Date())d.setDate(d.getDate()+1);return d}
function clearTimers(){timers.forEach(clearTimeout);timers=[]}
function scheduleOne(label,time,body){if(!time)return;const at=nextDate(time),delay=at-Date.now();const id=setTimeout(()=>{notify(label,body);scheduleOne(label,time,body)},Math.min(delay,2147480000));timers.push(id)}
function scheduleReminders(){clearTimers();if(settings.prayerAlerts){[['الفجر','fajrTime'],['الظهر','dhuhrTime'],['العصر','asrTime'],['المغرب','maghribTime'],['العشاء','ishaTime']].forEach(([n,k])=>scheduleOne('حان وقت صلاة '+n,settings[k],ayah+'\n'+dailyDua))}
if(settings.dhikrAlerts){scheduleOne('حان وقت أذكار الصباح',settings.morningTime,'لا تنس أذكار الصباح. '+dailyDua);scheduleOne('حان وقت أذكار المساء',settings.eveningTime,'لا تنس أذكار المساء. '+dailyDua);scheduleOne('أذكار النوم',settings.sleepTime,'اقرأ أذكار النوم واختم يومك بذكر الله. '+dailyDua)}
if(settings.dailyDuaAlert)scheduleOne('تذكير بالدعاء', '09:00',dailyDua+'\n'+ayah)}
$('#enableAlerts')?.addEventListener('click',async()=>{saveSettings();if(!('Notification'in window)){ $('#notificationStatus').textContent='هذا المتصفح لا يدعم إشعارات الويب.';return}const permission=await Notification.requestPermission();if(permission!=='granted'){$('#notificationStatus').textContent='لم تسمح بالإشعارات. فعّلها من إعدادات المتصفح أو الهاتف.';return}if('serviceWorker'in navigator){try{await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready}catch(_){}}scheduleReminders();$('#notificationStatus').textContent='تم تفعيل التنبيهات وحفظ المواعيد. اترك التطبيق مسموحًا له بالعمل في الخلفية.';toast('تم تفعيل التنبيهات')});
loadSettings();refresh();if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').then(()=>scheduleReminders()).catch(()=>{}));

// زر تثبيت التطبيق على الهاتف
let installEvent=null;
const installBtn=$('#installBtn');
const isStandalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIos=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
if(isIos&&!isStandalone())installBtn.hidden=false;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;installBtn.hidden=false});
window.addEventListener('appinstalled',()=>{installEvent=null;installBtn.hidden=true;toast('تم تثبيت التطبيق')});
installBtn.addEventListener('click',async()=>{
  if(installEvent){installEvent.prompt();await installEvent.userChoice;installEvent=null;installBtn.hidden=true;return}
  $('#iosHelp').hidden=!$('#iosHelp').hidden;
});
