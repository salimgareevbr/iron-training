/* IRON 2.0: local data, lossless migration and transparent progression. */
(function(root) {
'use strict';
const KEY='iron-v1', SNAPSHOT='iron-backup-pre-v2', SCHEMA=2;
const CATALOG=root.IRON_CATALOG.exercises, PROGRAM=root.IRON_CATALOG.program;
// Revision metadata stays in memory, never in a backup or a public bundle.
const revisions=new WeakMap();
const clone=x=>JSON.parse(JSON.stringify(x));
const finite=x=>x!==null&&x!==''&&x!==undefined&&Number.isFinite(Number(x));
const num=(x,f=0)=>finite(x)?Number(x):f;
const uid=()=>root.crypto?.randomUUID?.()||'iron-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const isoDate=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
function addDays(s,n){const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return isoDate(d);}
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(+new Date(s+'T12:00:00'))&&isoDate(new Date(s+'T12:00:00'))===s;
const rpeValue=s=>finite(s.rpe)&&num(s.rpe)>=1&&num(s.rpe)<=10?num(s.rpe):null;
const plain=x=>x&&typeof x==='object'&&!Array.isArray(x);
const defaultSettings={name:'',days:6,weeklyGoal:6,duration:60,rest:120,cycle:0,programDay:0,programId:PROGRAM.id,equipment:['Гантели','Штанга','Тренажёр','Блок','Смит','Свой вес','Другое']};
function defaultDB(){return {version:1,schemaVersion:SCHEMA,catalogVersion:2,exercises:clone(CATALOG),history:[],active:null,calendar:{},weights:[],favorites:[],excluded:[],settings:clone(defaultSettings),template:{},programOverrides:{},activities:[],timer:0};}
function inferMeasurement(e){
 if(e.measurement)return e.measurement;
 if(/противовес|гравитрон/i.test(e.name)&&!/или/i.test(e.name))return 'assistance';
 if(/номер блока|количество блоков/i.test(e.name))return 'blocks';
 if(e.unit==='сек'||/планка|вис на/i.test(e.name))return 'seconds';
 if(e.equipment==='Свой вес')return 'bodyweight';
 return 'kg';
}
function enrich(e){
 const known=CATALOG.find(x=>x.id===e.id);
 const result={...(known?clone(known):{}),...e};
 result.measurement=inferMeasurement(result);
 if(!result.primary?.length){const map={'Грудь':['chest'],'Спина':['lats','upperBack'],'Плечи':['sideDelts'],'Бицепс':['biceps'],'Трицепс':['triceps'],'Ноги':['quads'],'Икры':['calves'],'Пресс':['abs'],'Кор':['abs'],'Плечи и трапеции':['traps']};result.primary=map[result.muscle]||[];}
 if(!Array.isArray(result.secondary))result.secondary=[];
 return result;
}
function migrate(old){
 const result=validateBackup(old);if(!result.ok)throw Object.assign(new Error(result.error),{code:'INVALID_BACKUP'});
 const db=clone(old),previousSchema=num(db.schemaVersion,1);
 const existing=new Set(db.exercises.map(e=>e.id));
 db.exercises=db.exercises.map(enrich);
 CATALOG.forEach(e=>{if(!existing.has(e.id))db.exercises.push(clone(e));});
 db.settings={...clone(defaultSettings),...db.settings};
 db.programOverrides=plain(db.programOverrides)?db.programOverrides:{};
 db.activities=Array.isArray(db.activities)?db.activities:[];
 if(previousSchema<SCHEMA){
  db.legacyProgram={...(plain(db.legacyProgram)?db.legacyProgram:{}),settings:clone(old.settings),template:clone(old.template||{})};
  db.settings.programDay=old.settings.programId===PROGRAM.id||old.settings.split==='ppl'?Math.max(0,num(old.settings.programDay, num(old.settings.cycle)))%6:0;
  db.settings.programId=PROGRAM.id;
  db.settings.days=6;
  db.settings.weeklyGoal=6;
  db.migration={from:previousSchema,to:SCHEMA,historyCount:db.history.length};
 }
 db.version=1;db.schemaVersion=SCHEMA;db.catalogVersion=2;
 if(revisions.has(old))revisions.set(db,revisions.get(old));
 return db;
}
function load(storage=root.localStorage){
 let raw;try{raw=storage.getItem(KEY);}catch(error){throw Object.assign(new Error('Не удалось открыть хранилище. Данные не изменены.'),{code:'STORAGE_UNAVAILABLE',cause:error});}
 if(raw===null){const db=defaultDB();revisions.set(db,{storage,raw:null});return db;}
 let parsed;try{parsed=JSON.parse(raw);}catch(error){throw Object.assign(new Error('Сохранённые данные не читаются. Сначала скачай их копию; история не удалена.'),{code:'CORRUPT_STORAGE',raw,cause:error});}
 let db;try{db=migrate(parsed);}catch(error){throw Object.assign(new Error('Не удалось проверить сохранённые данные. История не изменена.'),{code:'CORRUPT_STORAGE',raw,cause:error});}
 const next=JSON.stringify(db);
 if(next!==raw){try{if(!storage.getItem(SNAPSHOT))storage.setItem(SNAPSHOT,raw);storage.setItem(KEY,next);}catch(error){throw Object.assign(new Error('Не хватило места для безопасного обновления. Скачай резервную копию.'),{code:'STORAGE_UNAVAILABLE',raw,cause:error});}}
 revisions.set(db,{storage,raw:next});
 return db;
}
function save(db,storage=root.localStorage){
 const check=validateBackup(db);if(!check.ok)throw new Error(check.error);
 const revision=revisions.get(db);
 try{
  if(revision?.storage===storage&&storage.getItem(KEY)!==revision.raw)throw Object.assign(new Error('Данные изменились в другой вкладке. Скачай текущую копию и загрузи актуальные данные.'),{code:'STORAGE_CONFLICT'});
  const raw=JSON.stringify(db);storage.setItem(KEY,raw);revisions.set(db,{storage,raw});return true;
 }catch(error){if(error.code==='STORAGE_CONFLICT')throw error;throw Object.assign(new Error('Не удалось сохранить данные. Скачай резервную копию.'),{code:'STORAGE_UNAVAILABLE',cause:error});}
}
function validateBackup(x){
 const fail=error=>({ok:false,error});
 if(!plain(x)||![1,2].includes(x.version))return fail('Это не резервная копия IRON.');
 if(num(x.schemaVersion,1)>SCHEMA)return fail('Файл создан более новой версией IRON. Сначала обнови приложение.');
 for(const key of ['exercises','history','weights','favorites','excluded'])if(!Array.isArray(x[key]))return fail('В копии отсутствует раздел '+key+'.');
 if(!plain(x.settings)||!plain(x.calendar)||!plain(x.template))return fail('В копии не хватает настроек или календаря.');
 if(x.active!==undefined&&x.active!==null&&!plain(x.active))return fail('Некорректная незавершённая тренировка.');
 if(x.settings.equipment!==undefined&&(!Array.isArray(x.settings.equipment)||!x.settings.equipment.every(e=>typeof e==='string')))return fail('Некорректный список оборудования.');
 for(const key of ['favorites','excluded'])if(!x[key].every(id=>typeof id==='string'))return fail('Некорректный список '+key+'.');
 if(x.activities!==undefined&&(!Array.isArray(x.activities)||!x.activities.every(a=>plain(a)&&typeof a.id==='string'&&validDate(a.date))))return fail('Некорректные дополнительные занятия.');
 if(x.importConflicts!==undefined&&!Array.isArray(x.importConflicts))return fail('Некорректный архив конфликтов импорта.');
 if(x.programOverrides!==undefined){
  if(!plain(x.programOverrides))return fail('Некорректные настройки программы.');
  for(const items of Object.values(x.programOverrides))if(!Array.isArray(items)||!items.every(i=>plain(i)&&typeof i.eid==='string'&&finite(i.count)&&Number.isInteger(Number(i.count))&&num(i.count)>0&&num(i.count)<=100&&finite(i.min)&&num(i.min)>0&&finite(i.max)&&num(i.max)>=num(i.min)))return fail('Некорректные упражнения в программе.');
 }
 const ids=new Set();
 for(const e of x.exercises){if(!plain(e)||typeof e.id!=='string'||!e.id||typeof e.name!=='string'||!e.name||ids.has(e.id)||(e.primary!==undefined&&!Array.isArray(e.primary))||(e.secondary!==undefined&&!Array.isArray(e.secondary)))return fail('Некорректная библиотека упражнений.');ids.add(e.id);}
 if(x.history.length>100000||x.exercises.length>10000)return fail('Слишком большая резервная копия.');
 const sessions=[...x.history,...(x.active?[x.active]:[])];
 for(const h of sessions){
  if(!plain(h)||typeof h.id!=='string'||!validDate(h.date)||!Array.isArray(h.items))return fail('В копии есть некорректная тренировка.');
  for(const item of h.items){if(!plain(item)||typeof item.eid!=='string'||!Array.isArray(item.sets))return fail('Некорректные подходы в тренировке.');
   for(const s of item.sets){if(!plain(s)||(!finite(s.kg)&&s.kg!==null&&s.kg!==undefined&&s.kg!=='')||num(s.kg)<0||(!finite(s.reps)&&s.reps!==null&&s.reps!==undefined&&s.reps!=='')||num(s.reps)<0)return fail('Некорректный вес или повторения.');}
  }
 }
 for(const w of x.weights)if(!plain(w)||!validDate(w.date)||!finite(w.kg)||num(w.kg)<=0)return fail('Некорректная запись массы тела.');
 return {ok:true};
}
function stable(x){if(Array.isArray(x))return '['+x.map(stable).join(',')+']';if(plain(x))return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}';return JSON.stringify(x);}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(36);}
function sessionFingerprint(h){return stable({date:h.date,title:h.title,items:h.items});}
function mergeBackup(current,incoming){
 const a=migrate(current),b=migrate(incoming),eidMap={};
 const conflicts=Array.isArray(a.importConflicts)?a.importConflicts:[];
 for(const e of b.exercises){let target=a.exercises.find(x=>x.id===e.id);if(!target){a.exercises.push(clone(e));continue;}
  if(target.name!==e.name||inferMeasurement(target)!==inferMeasurement(e)){const id=e.id+'-import-'+hash(stable(e));eidMap[e.id]=id;if(!a.exercises.some(x=>x.id===id))a.exercises.push({...clone(e),id});}
 }
 const seen=new Set(a.history.map(sessionFingerprint));
 for(const source of b.history){const h=clone(source);h.items.forEach(i=>{i.eid=eidMap[i.eid]||i.eid;});const f=sessionFingerprint(h);if(seen.has(f))continue;
  const collision=a.history.find(x=>x.id===h.id);if(collision){const cid='history-'+hash(stable(h));if(!conflicts.some(c=>c.id===cid))conflicts.push({id:cid,type:'history',currentId:h.id,incoming:h});continue;}
  a.history.push(h);seen.add(f);
 }
 a.history.sort((x,y)=>x.date.localeCompare(y.date)||num(x.started)-num(y.started));
 for(const [d,e]of Object.entries(b.calendar)){if(!a.calendar[d])a.calendar[d]=clone(e);}
 for(const w of b.weights){const existing=a.weights.find(x=>x.date===w.date);if(!existing)a.weights.push(clone(w));else if(num(existing.kg)!==num(w.kg)){const cid='weight-'+hash(stable(w));if(!conflicts.some(c=>c.id===cid))conflicts.push({id:cid,type:'weight',incoming:clone(w)});}}
 a.weights.sort((x,y)=>x.date.localeCompare(y.date));
 const activityIds=new Set(a.activities.map(x=>x.id));for(const act of b.activities)if(!activityIds.has(act.id)){a.activities.push(clone(act));activityIds.add(act.id);}
 const importedActive=b.active?clone(b.active):null;
 if(importedActive)importedActive.items.forEach(i=>{i.eid=eidMap[i.eid]||i.eid;});
 if(!a.active&&importedActive)a.active=importedActive;
 else if(a.active&&importedActive&&stable(a.active)!==stable(importedActive)){const cid='active-'+hash(stable(importedActive));if(!conflicts.some(c=>c.id===cid))conflicts.push({id:cid,type:'active',incoming:importedActive});}
 a.favorites=[...new Set([...a.favorites,...b.favorites.map(i=>eidMap[i]||i)])];
 a.excluded=[...new Set([...a.excluded,...b.excluded.map(i=>eidMap[i]||i)])];
 a.importConflicts=conflicts;
 return a;
}
function exercise(db,id){return db.exercises.find(e=>e.id===id)||CATALOG.find(e=>e.id===id)||{id,name:'Упражнение из истории',muscle:'Другое',primary:[],secondary:[],measurement:'kg',equipment:'Другое',unit:'повт',factor:1,step:0};}
function setMeasurement(e,item,s){return s?.measurement||item?.measurement||e.measurement||inferMeasurement(e);}
function historyFor(db,eid){const e=exercise(db,eid);return db.history.flatMap(h=>h.items.filter(i=>i.eid===eid).map(i=>({...i,sessionId:h.id,date:h.date,started:h.started,title:h.title,measurement:i.measurement||e.measurement,sets:i.sets.filter(s=>s.done&&!s.warm)}))).filter(i=>i.sets.length).sort((a,b)=>a.date.localeCompare(b.date)||num(a.started)-num(b.started));}
function volume(db,item){const e=exercise(db,item.eid);return item.sets.filter(s=>s.done&&!s.warm&&setMeasurement(e,item,s)==='kg'&&finite(s.kg)&&finite(s.reps)).reduce((n,s)=>n+num(s.kg)*num(s.reps)*num(item.factor,num(e.factor,1)),0);}
function metrics(db,eid,days=30){
 const e=exercise(db,eid),now=isoDate(),start=days?addDays(now,-days+1):'0000-00-00';
 const history=historyFor(db,eid).filter(h=>h.date>=start&&h.date<=now),measurement=e.measurement||inferMeasurement(e);
 const comparable=history.map(h=>({...h,sets:h.sets.filter(s=>setMeasurement(e,h,s)===measurement)})).filter(h=>h.sets.length);
 const points=comparable.map(h=>{const values=h.sets.filter(s=>finite(s.kg)).map(s=>num(s.kg)),rpes=h.sets.map(rpeValue).filter(v=>v!==null),timed=measurement==='seconds';return {date:h.date,weight:values.length?(measurement==='assistance'?Math.min(...values):Math.max(...values)):null,reps:h.sets.reduce((n,s)=>n+num(s.reps),0),bestReps:Math.max(...h.sets.map(s=>num(s.reps))),rpe:rpes.length?rpes.reduce((a,b)=>a+b,0)/rpes.length:null,volume:volume(db,h),sets:h.sets.length,value:timed?Math.max(...h.sets.map(s=>num(s.reps))):measurement==='bodyweight'?Math.max(...h.sets.map(s=>num(s.reps))):values.length?(measurement==='assistance'?Math.min(...values):Math.max(...values)):null};});
 const scores=comparable.slice(-4).map(h=>({score:measurement==='kg'?Math.max(...h.sets.map(s=>num(s.kg)*(1+Math.min(num(s.reps),15)/30))):null,rpe:(()=>{let r=h.sets.map(rpeValue).filter(x=>x!==null);return r.length?r.reduce((a,b)=>a+b,0)/r.length:null;})()}));
 let stagnation='Недостаточно сопоставимых тренировок для оценки застоя.';
 if(scores.length===4&&measurement==='kg')stagnation=scores.slice(1).every(s=>s.score<=scores[0].score*1.01)&&scores.every(s=>s.rpe!==null)&&scores.at(-1).rpe>=scores[0].rpe?'Возможное плато. Сравни повторения, технику и самочувствие.':'Прогресс оценивается по весу, повторениям и указанному RPE.';
 const values=points.map(p=>p.value).filter(v=>v!==null);
 return {history:comparable,points,measurement,count:comparable.length,best:values.length?(measurement==='assistance'?Math.min(...values):Math.max(...values)):null,volume:points.reduce((a,p)=>a+p.volume,0),stagnation};
}
function recommendation(db,item){
 const e=exercise(db,item.eid),measurement=item.measurement||e.measurement||inferMeasurement(e),min=Math.max(1,num(item.min,8)),max=Math.max(min,num(item.max,min)),base=finite(item.plannedKg)?num(item.plannedKg):null;
 const result=(kg,reps,message,extra={})=>({kg,reps,rpe:null,measurement,message,msg:message,reason:message,canIncrease:false,source:'plan',...extra});
 const last=historyFor(db,item.eid).filter(h=>h.date<=isoDate()&&h.sets.some(s=>setMeasurement(e,h,s)===measurement)).at(-1);
 if(!last)return result(measurement==='bodyweight'||measurement==='seconds'?0:base,min,base!==null?'Стартовый ориентир из программы. Укажи фактическую нагрузку после разминки.':'Подбери нагрузку после разминки и запиши фактический результат.');
 const sets=last.sets.filter(s=>setMeasurement(e,last,s)===measurement&&finite(s.reps)&&num(s.reps)>0);
 if(!sets.length)return result(base,min,'Нет сопоставимых подходов. Подбери нагрузку после разминки.');
 const kgValues=sets.filter(s=>finite(s.kg)).map(s=>num(s.kg)),weight=kgValues.length?Math.max(...kgValues):base;
 const reps=Math.min(max,Math.max(min,Math.min(...sets.map(s=>num(s.reps)))));
 if(last.date<addDays(isoDate(),-60))return result(null,min,'Последняя запись старше 60 дней. Подбери текущий рабочий вес заново.',{source:'stale',previousKg:weight});
 if(measurement==='seconds')return result(0,reps,'Повтори последнее время с контролем положения тела.',{source:'history'});
 if(measurement==='bodyweight')return result(0,reps,'Ориентир — последние повторения. Добавляй их постепенно.',{source:'history'});
 if(measurement==='assistance')return result(weight,reps,'В гравитроне меньше противовес — тяжелее. Автоматически его не меняем.',{source:'history'});
 if(measurement==='blocks')return result(weight,reps,'Сохрани номер блока. Он не равен килограммам.',{source:'history'});
 const allRpe=sets.every(s=>rpeValue(s)!==null),same=kgValues.length===sets.length&&kgValues.every(k=>k===weight),enough=sets.length>=Math.max(1,num(item.count,sets.length));
 if(allRpe&&same&&enough&&sets.every(s=>num(s.reps)>=max&&rpeValue(s)<=8)&&num(e.step)>0){return result(Math.round((weight+num(e.step))*100)/100,min,'Все плановые подходы достигли верхней границы при RPE не выше 8. Можно рассмотреть следующий шаг веса.',{canIncrease:true,source:'history',previousKg:weight});}
 if(allRpe&&same&&sets.some(s=>rpeValue(s)>=9.5&&num(s.reps)<min)&&num(e.step)>0)return result(Math.max(0,weight-num(e.step)),min,'В прошлый раз тяжёлые подходы не достигли нижней границы. Рассмотри меньший вес.',{source:'history'});
 return result(weight,reps,allRpe?'Сохрани вес и постепенно набирай повторения в целевом диапазоне.':'RPE не указан: вес автоматически не повышаем. Сверь нагрузку после разминки.',{source:'history'});
}
function dayItems(db,index){const d=PROGRAM.days[((num(index)%6)+6)%6];return clone(db.programOverrides?.[d.id]||d.items);}
function makeSession(db,dayIndex=db.settings.programDay){
 if(db.active)return db.active;
 const index=((num(dayIndex)%6)+6)%6,day=PROGRAM.days[index];
 const items=dayItems(db,index).map(item=>{const e=exercise(db,item.eid),rec=recommendation(db,item);return {...item,measurement:item.measurement||e.measurement,factor:e.factor||1,exerciseSnapshot:clone(e),note:item.plannedNote||'',sets:Array.from({length:Math.max(1,num(item.count,3))},()=>({kg:rec.kg,reps:rec.reps,rpe:null,warm:false,done:false,measurement:rec.measurement}))};});
 if(!items.length)throw new Error('В этом дне нет упражнений. Добавь их в программе.');
 db.active={id:uid(),date:isoDate(),started:Date.now(),title:day.name,programId:PROGRAM.id,programDay:index,dayId:day.id,index:0,items,cycle:db.settings.cycle};return db.active;
}
function completeSession(db){
 const a=db.active;if(!a)throw new Error('Нет активной тренировки.');
 if(!a.items.some(i=>i.sets.some(s=>s.done&&!s.warm)))throw new Error('Отметь хотя бы один выполненный рабочий подход.');
 const h={...clone(a),finished:Date.now()};
 if(db.history.some(x=>x.id===h.id))throw new Error('Эта тренировка уже сохранена.');
 db.history.push(h);db.calendar[h.date]={...(db.calendar[h.date]||{}),status:'completed',title:h.title};
 if(a.programId===PROGRAM.id)db.settings.programDay=(num(a.programDay)+1)%6;
 db.settings.cycle=num(db.settings.cycle)+1;db.active=null;db.timer=0;return h;
}
root.IRON={KEY,SNAPSHOT,SCHEMA,CATALOG,PROGRAM,defaultDB,migrate,load,save,validateBackup,mergeBackup,exercise,historyFor,metrics,recommendation,makeSession,completeSession,volume,isoDate,addDays,dayItems,inferMeasurement,rpeValue};
})(typeof window!=='undefined'?window:globalThis);
