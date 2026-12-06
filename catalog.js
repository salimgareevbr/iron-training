/* IRON exercise catalogue. Existing identifiers intentionally remain stable. */
(function(root) {
'use strict';
const raw={ 'Грудь':[['Жим гантелей лёжа','Гантели','горизонтальный жим'],['Жим штанги лёжа','Штанга','горизонтальный жим'],['Жим в тренажёре','Тренажёр','горизонтальный жим'],['Жим в Смите','Смит','горизонтальный жим'],['Жим гантелей под наклоном','Гантели','наклонный жим'],['Жим штанги под наклоном','Штанга','наклонный жим'],['Сведение рук в тренажёре','Тренажёр','сведение'],['Сведение рук в кроссовере','Блок','сведение'],['Отжимания','Свой вес','горизонтальный жим']], 'Спина':[['Тяга верхнего блока','Блок','вертикальная тяга'],['Подтягивания','Свой вес','вертикальная тяга'],['Горизонтальная тяга блока','Блок','горизонтальная тяга'],['Тяга гантели с опорой','Гантели','горизонтальная тяга'],['Тяга с упором грудью','Тренажёр','горизонтальная тяга'],['Тяга Т-грифа','Тренажёр','горизонтальная тяга'],['Пуловер на блоке','Блок','пуловер']], 'Плечи':[['Жим гантелей сидя','Гантели','вертикальный жим'],['Жим плеч в тренажёре','Тренажёр','вертикальный жим'],['Разведение гантелей в стороны','Гантели','отведение'],['Отведение руки на блоке','Блок','отведение'],['Обратные разведения','Гантели','задняя дельта'],['Тяга каната к лицу','Блок','задняя дельта']], 'Ноги':[['Жим ногами','Тренажёр','коленный жим'],['Гакк-приседания','Тренажёр','коленный жим'],['Приседания со штангой','Штанга','коленный жим'],['Приседания с гантелью','Гантели','коленный жим'],['Болгарские выпады','Гантели','коленный жим'],['Румынская тяга с гантелями','Гантели','тазовый наклон'],['Румынская тяга со штангой','Штанга','тазовый наклон'],['Разгибание ног','Тренажёр','разгибание колена'],['Сгибание ног сидя','Тренажёр','сгибание колена'],['Сгибание ног лёжа','Тренажёр','сгибание колена'],['Ягодичный мост','Штанга','разгибание бедра'],['Подъём на носки','Тренажёр','икры'],['Подъём на носки с гантелями','Гантели','икры']], 'Бицепс':[['Сгибание рук с гантелями','Гантели','сгибание локтя'],['Молотковые сгибания','Гантели','сгибание локтя'],['Сгибание рук на блоке','Блок','сгибание локтя'],['Сгибание на скамье Скотта','Штанга','сгибание локтя']], 'Трицепс':[['Разгибание рук с канатом','Блок','разгибание локтя'],['Французский жим с гантелями','Гантели','разгибание локтя'],['Разгибание рук из-за головы','Блок','разгибание локтя']], 'Пресс':[['Скручивания','Свой вес','сгибание корпуса'],['Скручивания на блоке','Блок','сгибание корпуса'],['Подъём ног','Свой вес','сгибание корпуса'],['Планка','Свой вес','стабилизация'],['Упражнение Палофа','Блок','стабилизация']]};
const patternMuscles={
 'горизонтальный жим':[['chest'],['triceps','frontDelts']],
 'наклонный жим':[['chest'],['frontDelts','triceps']],
 'сведение':[['chest'],['frontDelts']],
 'вертикальная тяга':[['lats'],['biceps','upperBack']],
 'горизонтальная тяга':[['lats','upperBack'],['biceps','rearDelts']],
 'пуловер':[['lats'],['triceps']],
 'вертикальный жим':[['frontDelts'],['sideDelts','triceps']],
 'отведение':[['sideDelts'],['traps']],
 'задняя дельта':[['rearDelts'],['upperBack']],
 'коленный жим':[['quads'],['glutes']],
 'выпады':[['quads','glutes'],['hamstrings']],
 'тазовый наклон':[['hamstrings','glutes'],['spinalErectors']],
 'разгибание колена':[['quads'],[]],
 'сгибание колена':[['hamstrings'],['calves']],
 'разгибание бедра':[['glutes'],['hamstrings']],
 'икры':[['calves'],[]],
 'сгибание локтя':[['biceps'],['forearms']],
 'разгибание локтя':[['triceps'],[]],
 'сгибание корпуса':[['abs'],['obliques']],
 'стабилизация':[['abs','obliques'],[]],
 'шраги':[['traps'],['forearms']]
};
const baseMachine={'Грудь2':'chest-press','Грудь3':'smith-machine','Грудь6':'pec-fly','Грудь7':'cable-station','Спина0':'lat-pulldown','Спина2':'seated-row','Спина4':'seated-row','Спина6':'cable-station','Плечи1':'shoulder-press','Плечи3':'cable-station','Плечи5':'cable-station','Ноги0':'leg-press','Ноги7':'leg-extension','Ноги8':'seated-leg-curl','Ноги9':'leg-curl','Бицепс2':'cable-station','Трицепс0':'cable-station','Трицепс2':'cable-station','Пресс1':'cable-station','Пресс4':'cable-station'};
const exercises=Object.entries(raw).flatMap(([muscle,arr])=>arr.map(([name,equipment,pattern],i)=>{
 const id=muscle+i, m=patternMuscles[pattern]||[[],[]],measurement=name==='Планка'?'seconds':equipment==='Свой вес'?'bodyweight':'kg';
 return {id,name,muscle,equipment,pattern,step:equipment==='Гантели'?2:2.5,unit:measurement==='seconds'?'сек':'повт',measurement,factor:equipment==='Гантели'&&!/гантелью|гантели с опорой|руки на/.test(name)?2:1,primary:m[0],secondary:m[1],machineId:baseMachine[id]||null,brand:baseMachine[id]?'Life Fitness':null};
}));
function extra(id,name,muscle,equipment,pattern,options={}){const m=patternMuscles[pattern]||[[],[]];exercises.push({id,name,muscle,equipment,pattern,step:equipment==='Гантели'?2:2.5,unit:'повт',measurement:'kg',factor:1,primary:m[0],secondary:m[1],...options});}
extra('gravitron','Подтягивания в гравитроне','Спина','Тренажёр','вертикальная тяга',{measurement:'assistance',machineId:'assisted-chin',brand:'Life Fitness',description:'Записывай вес противовеса. Чем он меньше, тем тяжелее упражнение. Не сравнивай его как обычный рабочий вес.'});
extra('cable-triceps-blocks','Разгибание рук на блоке · номер блока','Трицепс','Блок','разгибание локтя',{measurement:'blocks',step:1,machineId:'cable-station',brand:'Life Fitness',description:'Единица — номер или количество плит, как в твоей записи. Килограммы не рассчитываются.'});
extra('overhead-one-dumbbell','Жим гантели из-за головы','Трицепс','Гантели','разгибание локтя',{factor:1,description:'Вес одной гантели, которую держишь двумя руками.'});
extra('lat-wide','Тяга верхнего блока широким хватом','Спина','Блок','вертикальная тяга',{machineId:'lat-pulldown',brand:'Life Fitness'});
extra('lat-close','Тяга верхнего блока узким хватом','Спина','Блок','вертикальная тяга',{machineId:'lat-pulldown',brand:'Life Fitness'});
extra('rear-delt-machine','Обратные разведения в тренажёре','Плечи','Тренажёр','задняя дельта',{machineId:'pec-fly',brand:'Life Fitness'});
extra('ez-curl','Сгибание рук с EZ-грифом','Бицепс','Штанга','сгибание локтя',{description:'Укажи общую нагрузку, включая массу грифа, либо последовательно используй одну выбранную систему учёта.'});
extra('smith-squat','Присед в Смите','Ноги','Смит','коленный жим',{machineId:'smith-machine',brand:'Life Fitness'});
extra('dumbbell-shrug','Шраги с гантелями','Плечи','Гантели','шраги',{factor:2});
extra('french-press-unspecified','Французский жим · вариант из программы','Трицепс','Другое','разгибание локтя',{step:0,description:'В исходной программе не уточнены снаряд и вариант. Выбери точный вариант через «Заменить»; его история будет отдельной.'});
extra('machine-row-one','Тяга одной рукой в тренажёре','Спина','Тренажёр','горизонтальная тяга',{machineId:'seated-row',brand:'Life Fitness',factor:1,unilateral:true,description:'Повторения записываются на одну сторону; тоннаж не удваивается автоматически.'});
extra('seated-dumbbell-curl','Сгибание гантелей сидя','Бицепс','Гантели','сгибание локтя',{factor:2});
extra('dumbbell-lunge','Выпады с гантелями','Ноги','Гантели','выпады',{factor:2,unilateral:true});
extra('dumbbell-shoulder-variation','Жим гантелей вверх · вариация','Плечи','Гантели','вертикальный жим',{factor:2,description:'Вариация из второго жимового дня. Уточни хват и положение скамьи в комментарии.'});
extra('calf-bodyweight','Подъём на носки с собственным весом','Ноги','Свой вес','икры',{measurement:'bodyweight',step:0});
extra('smith-calf','Подъём на носки в Смите','Ноги','Смит','икры',{machineId:'smith-machine',brand:'Life Fitness'});
extra('dead-hang','Вис на турнике','Пресс','Свой вес','стабилизация',{measurement:'seconds',unit:'сек',step:0,primary:['forearms'],secondary:['lats']});
extra('hip-adduction','Сведение бёдер в тренажёре','Ноги','Тренажёр','приведение бедра',{primary:['adductors'],secondary:[]});
exercises.forEach(e=>{
 e.measurementLabel={kg:'кг',assistance:'кг помощи',blocks:'блок',bodyweight:'свой вес',seconds:'сек'}[e.measurement];
 if(!e.description)e.description='Используй контролируемую амплитуду и настрой оборудование под себя. Схема показывает группы мышц, а не процент нагрузки.';
});
const item=(id,eid,count,min,max,plannedKg,plannedNote='',alternatives=[])=>({id,eid,count,min,max,plannedKg,plannedNote,alternatives});
const program={id:'ppl6-v2',name:'Жим / Тяга / Ноги',source:'Программа из листа «2.0»',cycleLength:6,days:[
 {id:'push-1',name:'Жим 1',shortName:'Жим 1',weekday:1,weekdayName:'Понедельник',focus:'Грудь · Плечи · Трицепс',color:'#c9fa55',estimatedMinutes:65,items:[
  item('push1-bench','Грудь0',4,8,10,20,'Вес одной гантели.',['Грудь1','Грудь2','Грудь3']),
  item('push1-shoulder','Плечи0',3,8,10,12,'В таблице: «Жим гантелей вверх». Вес одной гантели.',['Плечи1']),
  item('push1-incline','Грудь4',3,8,10,14,'Наклон скамьи 45°. Вес одной гантели.',['Грудь5']),
  item('push1-lateral','Плечи2',3,12,15,8,'Вес одной гантели.',['Плечи3']),
  item('push1-triceps','cable-triceps-blocks',3,10,12,6,'В исходной записи: «6 блоков». Это не килограммы.',['Трицепс0','Трицепс1']),
  item('push1-overhead','overhead-one-dumbbell',3,10,12,null,'Рабочий вес в программе не указан.',['Трицепс2','Трицепс1'])],extras:[]},
 {id:'pull-1',name:'Тяга 1',shortName:'Тяга 1',weekday:2,weekdayName:'Вторник',focus:'Спина · Задняя дельта · Бицепс',color:'#82b6ff',estimatedMinutes:70,items:[
  item('pull1-chin','Спина1',4,6,10,null,'В программе: «Подтягивания или гравитрон», 20 кг. Тип нагрузки не уточнён. Для гравитрона выбери замену и укажи противовес.',['gravitron','lat-wide']),
  item('pull1-lat','lat-wide',4,8,10,50,'Широкий хват.',['Спина0','Спина1','gravitron']),
  item('pull1-row','Спина2',3,8,10,55,'',['Спина3','Спина4','machine-row-one']),
  item('pull1-single-row','Спина3',3,10,10,22,'10 повторений на каждую сторону.',['machine-row-one','Спина4']),
  item('pull1-rear','rear-delt-machine',3,12,15,35,'В таблице: тренажёр или разведения в наклоне. 35 кг относятся к варианту на тренажёре.',['Плечи4','Плечи5']),
  item('pull1-curl','ez-curl',3,8,10,15,'Уточни, включён ли вес грифа.',['Бицепс0','Бицепс2'])],extras:[]},
 {id:'legs-1',name:'Ноги 1',shortName:'Ноги 1',weekday:3,weekdayName:'Среда',focus:'Ноги · Икры · Пресс',color:'#d7a96f',estimatedMinutes:65,items:[
  item('legs1-smith','smith-squat',4,6,8,40,'Вес в системе учёта твоего тренажёра.',['Ноги0','Ноги1','Ноги2']),
  item('legs1-press','Ноги0',3,8,10,42.5,'Нагрузка на разных моделях жима ногами не приравнивается.',['Ноги1','smith-squat']),
  item('legs1-curl','Ноги9',3,12,15,35,'',['Ноги8']),
  item('legs1-extension','Ноги7',3,12,15,57.5,'',[]),
  item('legs1-calf','Ноги11',4,15,15,25,'',['Ноги12','smith-calf','calf-bodyweight']),
  item('legs1-core','Пресс2',3,12,15,null,'В программе: подъём ног или планка. Для планки время задаётся отдельно.',['Пресс3','Пресс0'])],extras:[{id:'boxing-wed',name:'Бокс',type:'boxing',minMinutes:20,maxMinutes:30,description:'Груша или мешок, лёгкая работа.'}]},
 {id:'push-2',name:'Жим 2',shortName:'Жим 2',weekday:4,weekdayName:'Четверг',focus:'Грудь · Плечи · Трицепс',color:'#c9fa55',estimatedMinutes:55,items:[
  item('push2-chest','Грудь2',4,10,12,35,'Жим от груди в тренажёре.',['Грудь0','Грудь1']),
  item('push2-shoulder','dumbbell-shoulder-variation',3,8,10,12,'В таблице: вариация жима гантелей вверх.',['Плечи0','Плечи1']),
  item('push2-lateral','Плечи2',3,12,15,8,'Вес одной гантели.',['Плечи3']),
  item('push2-shrug','dumbbell-shrug',3,10,12,20,'В таблице: «Шраги». Вес одной гантели; уточни снаряд при необходимости.',[]),
  item('push2-triceps','french-press-unspecified',3,10,12,15,'Снаряд и вариант французского жима в программе не уточнены.',['Трицепс1','Трицепс2','overhead-one-dumbbell'])],extras:[]},
 {id:'pull-2',name:'Тяга 2',shortName:'Тяга 2',weekday:5,weekdayName:'Пятница',focus:'Спина · Задняя дельта · Бицепс',color:'#82b6ff',estimatedMinutes:60,items:[
  item('pull2-row','machine-row-one',4,10,10,50,'10 повторений на каждую сторону.',['Спина3','Спина4']),
  item('pull2-lat','lat-close',3,8,10,50,'Узкий хват.',['Спина0','lat-wide']),
  item('pull2-rear','rear-delt-machine',3,12,15,35,'Альтернатива — разведения в наклоне с отдельным весом.',['Плечи4','Плечи5']),
  item('pull2-hammer','Бицепс1',3,10,10,7,'Вес одной гантели.',['Бицепс0']),
  item('pull2-curl','seated-dumbbell-curl',3,10,12,8,'Вес одной гантели.',['Бицепс0','Бицепс2'])],extras:[]},
 {id:'legs-2',name:'Ноги 2',shortName:'Ноги 2',weekday:6,weekdayName:'Суббота',focus:'Ноги · Икры · Пресс',color:'#d7a96f',estimatedMinutes:60,items:[
  item('legs2-lunge','dumbbell-lunge',3,10,12,10,'В исходной записи: «Гантели по 10 кг».',['Ноги4']),
  item('legs2-rdl','Ноги5',3,10,12,10,'В исходной записи: «По 10». Уточни снаряд, если выполняешь другой вариант.',['Ноги6']),
  item('legs2-press','Ноги0',3,10,12,42.5,'',['Ноги1','smith-squat']),
  item('legs2-calf','Ноги11',4,15,15,25,'Стартовый ориентир — 25 кг. В заметках Нед.1: собственным весом / на Смите с грифом.',['calf-bodyweight','smith-calf','Ноги12']),
  item('legs2-core','Пресс2',3,12,15,null,'Альтернатива — планка. В Нед.1 записано 3 подхода по 1 минуте; это фактическая запись, не новый норматив.',['Пресс3','Пресс0'])],extras:[{id:'boxing-sat',name:'Бокс',type:'boxing',minMinutes:20,maxMinutes:30,description:'Бокс или мешок.'}]}
],extras:[{id:'swimming-sun',name:'Плавание',type:'swimming',weekday:0,description:'С тренером или самостоятельно. Длительность запиши после занятия.'}]};
root.IRON_CATALOG={exercises,program,patternMuscles};
})(typeof window!=='undefined'?window:globalThis);
