// محرك المواقيت والتنبيهات: يستخدمه التطبيق وسيرفر الإشعارات معًا.
(function(root){
const METHODS={
  mwl:['رابطة العالم الإسلامي','سني'],umm:['أم القرى – مكة','سني'],egypt:['الهيئة المصرية','سني'],karachi:['جامعة كراتشي','سني'],kuwait:['الكويت','سني'],turkey:['تركيا','سني'],
  qom:['جعفري – معهد ليفا (قم)','جعفري'],tehran:['جعفري – جامعة طهران','جعفري']};
const PRAYERS=['fajr','sunrise','dhuhr','asr','maghrib','isha'];
const NAMES={fajr:'الفجر',sunrise:'الشروق',dhuhr:'الظهر',asr:'العصر',maghrib:'المغرب',isha:'العشاء'};
const ALERTED=['fajr','dhuhr','asr','maghrib','isha'];
const DUA='اللهم ألهمني رشدي، وقني شر نفسي.';
const dtf={};
function fmt(tz){return dtf[tz]||(dtf[tz]=new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric'}))}
function parts(date,tz){const o={};for(const p of fmt(tz).formatToParts(date))if(p.type!=='literal')o[p.type]=+p.value;return o}
function toUtc(y,m,d,hh,mm,tz){
  const want=Date.UTC(y,m-1,d,hh,mm);let t=want;
  for(let i=0;i<2;i++){const p=parts(new Date(t),tz);t+=want-Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)}
  return new Date(t);
}
function hijriMonth(y,m,d){try{return +new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{month:'numeric',timeZone:'UTC'}).formatToParts(new Date(Date.UTC(y,m-1,d))).find(p=>p.type==='month').value}catch(_){return 0}}
function params(s,y,m,d){
  const A=root.adhan,C=A.CalculationMethod;let p;
  switch(s.method){
    case 'umm':p=C.UmmAlQura();if(hijriMonth(y,m,d)===9)p.ishaInterval=120;break;
    case 'egypt':p=C.Egyptian();break;case 'karachi':p=C.Karachi();break;case 'kuwait':p=C.Kuwait();break;case 'turkey':p=C.Turkey();break;
    case 'tehran':p=C.Tehran();break;
    case 'qom':p=C.Other();p.fajrAngle=16;p.maghribAngle=4;p.ishaAngle=14;break;
    default:p=C.MuslimWorldLeague();
  }
  if(s.hanafi)p.madhab=A.Madhab.Hanafi;
  p.highLatitudeRule=A.HighLatitudeRule.recommended(new A.Coordinates(s.lat,s.lng));
  for(const k of PRAYERS)p.adjustments[k]=(s.adj&&s.adj[k])||0;
  return p;
}
const hasPlace=s=>typeof s.lat==='number'&&typeof s.lng==='number'&&isFinite(s.lat)&&isFinite(s.lng);
// مواقيت يوم محدد، أو null إذا لم تُحدد مدينة ولا أوقات يدوية.
function timesFor(s,y,m,d){
  if(hasPlace(s)){
    const t=new root.adhan.PrayerTimes(new root.adhan.Coordinates(s.lat,s.lng),new Date(y,m-1,d),params(s,y,m,d)),o={};
    for(const k of PRAYERS)o[k]=t[k];return o;
  }
  if(!s.manual)return null;
  const o={};for(const k of ALERTED)if(s.manual[k])o[k]=at(s,y,m,d,s.manual[k]);return o;
}
function at(s,y,m,d,hm){const [h,n]=hm.split(':').map(Number);return toUtc(y,m,d,h,n,s.tz)}
function addDays(p,n){const x=new Date(Date.UTC(p.year,p.month-1,p.day+n));return [x.getUTCFullYear(),x.getUTCMonth()+1,x.getUTCDate()]}
// كل التنبيهات بين وقتين (from, to]
function events(s,from,to){
  const out=[],p=parts(from,s.tz);
  for(let i=-1;i<=Math.ceil((to-from)/864e5)+1;i++){
    const [y,m,d]=addDays(p,i),day=y+'-'+m+'-'+d,add=(key,t,title,body)=>{if(t&&!isNaN(t)&&t>from&&t<=to)out.push({key:key+'-'+day,t,title,body})};
    if(s.prayerAlerts){const T=timesFor(s,y,m,d);if(T)for(const k of ALERTED)add(k,T[k],'حان وقت صلاة '+NAMES[k],(s.city?'بتوقيت '+s.city+'. ':'')+DUA)}
    if(s.dhikrAlerts){
      add('morning',at(s,y,m,d,s.morningTime),'حان وقت أذكار الصباح','ابدأ يومك بذكر الله. '+DUA);
      add('evening',at(s,y,m,d,s.eveningTime),'حان وقت أذكار المساء','اختم يومك بالطمأنينة. '+DUA);
      add('sleep',at(s,y,m,d,s.sleepTime),'أذكار النوم','اقرأ أذكار النوم واختم يومك بذكر الله.');
    }
    if(s.dailyDuaAlert)add('dua',at(s,y,m,d,'09:00'),'تذكير بالدعاء',DUA);
  }
  return out.sort((a,b)=>a.t-b.t);
}
root.IshraqCore={METHODS,PRAYERS,NAMES,ALERTED,DUA,parts,toUtc,timesFor,events,hasPlace,addDays};
})(globalThis);
