const $ = id => document.getElementById(id);
const services = [
  {
    slug:'implantation', name:'Имплантация', clinician:'Ибодуллоев', role:'Стоматолог-хирург',
    practice:'Установка имплантов, удаление зубов и синус-лифтинг.',
    keywords:'имплант имплантолог восстановить зуб хирург'
  },
  {
    slug:'prosthetics', name:'Протезирование', clinician:'Опрышко', role:'Стоматолог-ортопед',
    practice:'Коронки на зубы и импланты, мосты и съёмные протезы.',
    keywords:'коронка протез мост цирконий ортопед'
  },
  {slug:'therapy', name:'Лечение зубов', keywords:'кариес болит боль пломба терапевт'}
];
const prices = [
  {name:'Установка импланта', group:0, unit:'за один имплант'},
  {name:'Циркониевая коронка на свой зуб', group:1, unit:'за одну коронку'},
  {name:'Циркониевая коронка на имплант', group:1, unit:'за одну коронку'}
];
const doctorAnchors = {Опрышко:'doctor-orthopedist',Ибодуллоев:'doctor-surgeon'};
const names = {Опрышко:'Евгений Владимирович Опрышко', Ибодуллоев:'Комёб Хуршедович Ибодуллоев'};
const defaults = [24900,24900,34900];
const statuses = ['На подтверждении','Подтверждена','Отменена'];
const times = ['09:00','11:00','14:00','16:00'];
const key = 'stom-expert-local-demo-v1';
const fmt = new Intl.NumberFormat('ru-RU');
const money = x => fmt.format(x)+' ₽';
const dateText = d => new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));
function clinicNow(){
  const parts=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Vladivostok',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
  const get=type=>parts.find(p=>p.type===type).value;
  return {date:[get('year'),get('month'),get('day')].join('-'),time:get('hour')+':'+get('minute')};
}
function dayOffset(days){
  const date=new Date(clinicNow().date+'T12:00:00Z');
  date.setUTCDate(date.getUTCDate()+days);
  return date.toISOString().slice(0,10);
}
const serviceIndex = n => Number.isInteger(n) && n>=0 && n<services.length;
function validRecord(r){
  return r && Number.isSafeInteger(r.id) && serviceIndex(r.s) && /^\d{4}-\d{2}-\d{2}$/.test(r.d) && Number.isFinite(Date.parse(r.d+'T12:00:00Z')) && times.includes(r.t) && statuses.includes(r.status);
}
function validOffer(o){
  return o && Number.isInteger(o.item) && !!prices[o.item] &&
    Number.isSafeInteger(o.amount) && o.amount>0 && o.amount<=9999999 &&
    /^\d{4}-\d{2}-\d{2}$/.test(o.until) && Number.isFinite(Date.parse(o.until+'T12:00:00Z'));
}
let state={requests:[],prices:[...defaults],offer:null}, persistent=true;
function readState(){
  if(!persistent)return state;
  try{
    const raw=localStorage.getItem(key);
    if(!raw)return {requests:[],prices:[...defaults]};
    const data=JSON.parse(raw);
    return {offer:validOffer(data.offer)?data.offer:null,requests:Array.isArray(data.requests)?data.requests.filter(validRecord):[],prices:defaults.map((n,i)=>Number.isSafeInteger(data.prices?.[i])&&data.prices[i]>0&&data.prices[i]<=9999999?data.prices[i]:n)};
  }catch{return state}
}
state=readState();
let pageTab='requests',statusFilter='Все',flow=null,timer;
function note(message){
  $('notice').textContent=message;
  clearTimeout(timer);
  timer=setTimeout(()=>$('notice').textContent='',4200);
}
async function commit(change){
  const update=()=>{
    state=readState();
    const error=change(state);
    if(error)return error;
    try{localStorage.setItem(key,JSON.stringify(state))}catch{persistent=false}
    render();
    return '';
  };
  return navigator.locks ? navigator.locks.request(key,update) : update();
}
function currentPrice(i){
  const o=state.offer;
  if(validOffer(o)&&o.item===i&&o.until>=clinicNow().date&&o.amount<state.prices[i])return o.amount;
  return state.prices[i];
}
function offerEditor(){
  const o=state.offer;
  return '<h2>Акция на услугу</h2><p class="small">Спеццена действует в демоверсии до конца выбранного дня по Хабаровску.</p>'+
    '<form id="offerForm" class="offer-form"><label>Услуга<select name="item">'+prices.map((p,i)=>'<option value="'+i+'" '+(i===o?.item?'selected':'')+'>'+p.name+'</option>').join('')+'</select></label>'+
    '<label>Цена по акции, ₽<input name="amount" type="number" step="1" min="1" max="9999999" required value="'+(o?.amount||'')+'"></label>'+
    '<label>Действует по<input name="until" type="date" min="'+dayOffset(0)+'" required value="'+(o?.until||dayOffset(7))+'"></label>'+
    '<div class="actions"><button class="btn primary">Сохранить акцию</button>'+(o?'<button type="button" class="plain" data-end-offer>Снять акцию</button>':'')+'</div></form>';
}
function priceRows(ids) {
  return ids.map(i => {
    const item = prices[i];
    const amount = money(currentPrice(i));
    const offer = currentPrice(i) === state.prices[i] ? '' : ' по акции до ' + dateText(state.offer.until);
    return `<div class="price">
      <div><strong>${item.name}</strong><small>${item.unit}${offer}</small></div>
      <button class="price-action" data-book="${item.group}" data-item="${i}" aria-label="Записаться на услугу «${item.name}» за ${amount}">
        ${amount} <span aria-hidden="true">→</span>
      </button>
    </div>`;
  }).join('');
}

function recordList(admin){
  const today=clinicNow();
  const past=r=>r.d<today.date || (r.d===today.date&&r.t<=today.time);
  let rows=state.requests.filter(r=>!admin||statusFilter==='Все'||r.status===statusFilter).slice();
  rows.sort((a,b)=>Number(past(a)||a.status===statuses[2])-Number(past(b)||b.status===statuses[2]) || (a.d+a.t).localeCompare(b.d+b.t) || b.id-a.id);
  if(!rows.length)return '<p class="empty">'+(admin?'В этой очереди пока нет заявок.':'Записей пока нет. После демозаписи здесь появятся услуга, дата и статус заявки.')+'</p>';
  return rows.map(r=>{
    const active=!past(r)&&r.status!==statuses[2];
    let actions='';
    if(admin&&active&&r.status===statuses[0])actions+='<button class="btn primary" data-confirm="'+r.id+'">Подтвердить</button>';
    if(active)actions+='<button class="plain" data-move="'+r.id+'">Перенести</button><button class="plain minor" data-cancel="'+r.id+'">Отменить</button>';
    const item=Number.isInteger(r.item)&&prices[r.item]?.group===r.s?prices[r.item].name:services[r.s].name;
    return '<div class="record"><div><strong>'+item+'</strong><small>'+dateText(r.d)+' · '+r.t+' · Хабаровск</small><small>'+([admin?'Анна (демо)':'',Object.hasOwn(names,r.doctor)?names[r.doctor]:''].filter(Boolean).join(' · '))+'</small></div><div class="record-right"><span class="status state-'+statuses.indexOf(r.status)+'">'+r.status+'</span><div class="actions">'+actions+'</div></div></div>';
  }).join('');
}
function dashboard(admin) {
  const title = admin ? 'Кабинет администратора' : 'Мои записи';
  const tabs = [['requests', 'Заявки'], ['prices', 'Прайс'], ['offer', 'Акция']];
  const switcher = admin ? `<div class="tabs" role="group" aria-label="Разделы администратора">
    ${tabs.map(([id,label]) => `<button class="btn outline" aria-pressed="${pageTab === id}" data-tab="${id}">${label}</button>`).join('')}
  </div>` : '';
  let content;
  if (admin && pageTab === 'offer') {
    content = offerEditor();
  } else if (admin && pageTab === 'prices') {
    content = `<h2>Прайс</h2>
      <p class="small">Цены в рублях. Изменения появятся на главной, на странице услуги и в форме демозаписи.</p>
      ${prices.map((item, i) => `<form class="edit" data-price="${i}">
        <label for="p${i}">${item.name}, ₽</label>
        <input id="p${i}" type="number" step="1" min="1" max="9999999" required value="${state.prices[i]}">
        <button class="btn outline">Сохранить</button>
      </form>`).join('')}`;
  } else if (admin) {
    const filters = ['Все', ...statuses].map(label => {
      const count = state.requests.filter(r => label === 'Все' || r.status === label).length;
      return `<button class="btn outline" aria-pressed="${statusFilter === label}" data-filter="${label}">${label} <span>${count}</span></button>`;
    });
    content = `<h2>Очередь заявок</h2>
      <div class="tabs filters" role="group" aria-label="Статус заявки">${filters.join('')}</div>
      ${recordList(true)}`;
  } else {
    content = recordList(false);
  }
  return `<a class="back" href="#home">На главную</a>
    <div class="dashhead">
      <div>
        <h1>${title}</h1>
        <p class="demo">${admin ? 'Демодоступ. Изменения видны только в этом браузере.' : 'Анна, демопрофиль. Записи хранятся в этом браузере.'}</p>
      </div>
      ${admin ? '<a class="btn outline" href="#patient">Кабинет пациента</a>' : '<button class="btn primary" data-book>Записаться на приём</button>'}
    </div>
    ${switcher}
    <div class="panel">${content}</div>`;
}

const publicPage = $('home') || $('detail');
const originalTitle = document.title;

function render() {
  const view = location.hash.slice(1);
  const admin = view === 'admin';
  const dashboardVisible = admin || view === 'patient';
  publicPage.hidden = dashboardVisible;
  $('panel').hidden = !dashboardVisible;
  if (dashboardVisible) {
    $('panel').innerHTML = dashboard(admin);
    publicLinks($('panel'));
    document.title = (admin ? 'Администратору' : 'Кабинет пациента') + ' · Стомэксперт';
  } else {
    document.title = originalTitle;
    const target = document.querySelector('#pricelist, [data-prices-for]');
    if (target) {
      const group = target.dataset.pricesFor;
      const ids = prices.flatMap((p, index) => group === undefined || p.group === Number(group) ? [index] : []);
      if (ids.length) target.innerHTML = priceRows(ids);
    }
  }
}


const searchItems = [
  ...services.map(s => ({label:s.name, h:s.slug, keys:s.keywords})),
  ...prices.map((p,i) => ({label:p.name, h:services[p.group].slug, keys:'цена цены стоимость '+services[p.group].keywords, item:i})),
  {label:'Уточнить стоимость лечения зубов', h:'therapy', keys:'цена цены прайс сколько стоит лечение кариеса', detailPrice:true},
  ...services.filter(s => s.clinician).map(s => ({
    label:names[s.clinician], h:doctorAnchors[s.clinician], keys:s.role+' '+s.practice, practice:s.practice
  })),
  {label:'Направления лечения', h:'services', keys:'услуги'},
  {label:'Врачи клиники', h:'doctors', keys:'специалисты стоматологи'},
  {label:'Цены на услуги', h:'prices', keys:'цена прайс стоимость'},
  {label:'Адрес и телефон', h:'contacts', keys:'контакты карта маршрут как добраться часы работы график Волочаевская 10'},
  {label:'Личный кабинет', h:'patient', keys:'мои записи'},
  {label:'Памятка и документы', h:'patients', keys:'пациентам приём лицензия политика карта сайта'}
];
const sitePaths={
  implantation:'implantaciya-zubov-v-habarovske-59800-pod-klyuch-stomekspert/',
  prosthetics:'protezirovanie-zubov-v-habarovske-ot-24-900-stomekspert/',
  therapy:'lechenie-zubov/',
  patients:'pacientam/'
};
function publicLinks(root){
  if(!document.body.dataset.page)return;
  for(const a of root.querySelectorAll('a[href^="#"]')){
    const name=a.getAttribute('href').slice(1), dir=document.body.dataset.base;
    if(Object.hasOwn(sitePaths,name))a.href=dir+sitePaths[name];
    else if(['home','services','prices','contacts','doctors',...Object.values(doctorAnchors)].includes(name)&&document.body.dataset.page!=='home')a.href=dir+(name==='home'?'':'#'+name);
  }
}
function normalize(s) {
  return s.toLowerCase().replaceAll('ё','е').replace(/зуб(?:а|ов|ы)(?![а-я])/g,'зуб').trim();
}
function showResults(){
  const tokens=normalize($('query').value).split(/\s+/).filter(Boolean);
  const hits=searchItems.filter(x=>tokens.every(t=>normalize(x.label+' '+x.keys).includes(t)));
  $('found').textContent=hits.length?'Найдено: '+hits.length:'Совпадений нет. Попробуйте название услуги или фамилию врача.';
  if (!hits.length) $('found').insertAdjacentHTML('beforeend','<br><a class="plain" href="#contacts">Адрес и телефон клиники</a>');
  $('results').innerHTML=hits.map(x=>{
    const destination = x.item != null || x.detailPrice
      ? (document.body.dataset.base || './')+sitePaths[x.h]+'#detail-prices'
      : '#'+x.h;
    if (x.item == null) {
      const description = x.practice ? `<br><small>${x.practice}</small>` : '';
      return `<a href="${destination}"><span>${x.label}${description}</span><b aria-hidden="true">→</b></a>`;
    }
    const amount = money(currentPrice(x.item));
    return `<div class="search-price">
      <a href="${destination}">${x.label}</a>
      <button class="price-action" data-book="${prices[x.item].group}" data-item="${x.item}" aria-label="Записаться на услугу «${x.label}» за ${amount}">
        ${amount} <span aria-hidden="true">→</span>
      </button>
    </div>`;
  }).join('');
  publicLinks($('finder'));
}
function isClosedDay(date) {
  return new Date(date + 'T12:00:00Z').getUTCDay() === 0;
}
function slotAvailable(data,d,t,ignore){
  const now=clinicNow();
  return !isClosedDay(d)&&d>=now.date&&(d!==now.date||t>now.time)&&!data.requests.some(r=>r.id!==ignore&&r.d===d&&r.t===t&&r.status!==statuses[2]);
}
function refreshTimes(){
  const d=$('day').value;
  const previous=$('hours').querySelector(':checked')?.value || flow?.previousTime;
  const free=times.filter(t=>d&&slotAvailable(state,d,t,flow?.id));
  const selected=free.includes(previous)?previous:free[0];
  $('hours').innerHTML=times.map(t=>'<label class="slot"><input type="radio" name="time" value="'+t+'" '+(free.includes(t)?'':'disabled')+(t===selected?' checked':'')+'><span>'+t+'</span></label>').join('');
  $('submitRequest').disabled=!free.length;
  if (isClosedDay(d)) {
    $('formMessage').textContent = 'Воскресенье — выходной. Выберите другой день.';
    return;
  }
  $('formMessage').textContent=free.length?'Это демозапись. Заявка сохранится в этом браузере. В клинику она не отправляется.':'На эту дату нет доступного времени. Выберите другой день.';
}
function openBooking(group,doctor='',item=null,record=null){
  state=readState();
  flow={id:record?.id,doctor:Object.hasOwn(names,doctor)?doctor:'',item:prices[item]?.group===group?item:null,previousTime:record?.t};
  $('booking-title').textContent=record?'Перенести приём':'Заявка на приём';
  $('submitRequest').textContent=record?'Сохранить новое время':'Оставить демозаявку';
  $('service').value = serviceIndex(group) ? String(group) : '';
  $('service').disabled = Boolean(flow.doctor || flow.item !== null || record);
  $('chosen').textContent=[names[flow.doctor],flow.item!==null?prices[flow.item].name+' · '+money(currentPrice(flow.item)):''].filter(Boolean).join(' · ');
  $('chosen').hidden=!$('chosen').textContent;
  $('day').min=dayOffset(0);$('day').max=dayOffset(60);$('day').value=record?.d || dayOffset(isClosedDay(dayOffset(1)) ? 2 : 1);
  $('hours').replaceChildren();refreshTimes();$('booking').showModal();
}
$('day').oninput=refreshTimes;
$('service').required = true;
$('service').innerHTML = '<option value="" disabled>Выберите направление</option>' +
  services.map((s,i) => `<option value="${i}">${s.name}</option>`).join('');
$('request').onsubmit=async e=>{
  e.preventDefault();
  if (!$('service').value) return;
  const d=$('day').value,t=$('hours').querySelector(':checked')?.value,s=Number($('service').value);
  if(!flow||!serviceIndex(s)||!times.includes(t)||d<dayOffset(0)||d>dayOffset(60))return;
  const action={...flow};const inAdmin=location.hash==='#admin';
  const error=await commit(data=>{
    const original=action.id?data.requests.find(r=>r.id===action.id):null;
    if(action.id&&(!original||original.status===statuses[2]))return 'Запись уже отменена.';
    if(!slotAvailable(data,d,t,action.id))return 'Это время уже занято. Выберите другое.';
    if(original){
      if(original.d===d&&original.t===t)return 'Выберите другую дату или время.';
      Object.assign(original,{d,t,status:statuses[0]});
    }else data.requests.push({id:Math.max(Date.now(),...data.requests.map(r=>r.id+1)),s,d,t,doctor:action.doctor,item:action.item,status:statuses[0]});
    return '';
  });
  if(error){refreshTimes();$('formMessage').textContent=error;return}
  $('booking').close();flow=null;
  if(inAdmin){statusFilter='Все';render()}else location.hash='patient';
  note(persistent?'Заявка ожидает подтверждения':'Сохранено только до закрытия страницы');
};
$('panel').addEventListener('submit',async e=>{
  if(e.target.id==='offerForm'){
    e.preventDefault();
    const f=e.target.elements, item=Number(f.namedItem('item').value),amount=Number(f.amount.value),until=f.until.value;
    const offer={item,amount,until};
    if(!validOffer(offer)||until<dayOffset(0))return;
    const error=await commit(data=>{
      if(amount>=data.prices[item])return 'Укажите цену ниже базовой.';
      data.offer=offer;return '';
    });note(error||'Акция сохранена');return;
  }
  const form=e.target.closest('[data-price]');if(!form)return;
  e.preventDefault();const idx=Number(form.dataset.price), amount=Number(form.querySelector('input').value);
  if(!prices[idx]||!Number.isSafeInteger(amount)||amount<1||amount>9999999)return;
  await commit(data=>{data.prices[idx]=amount});note(persistent?'Цена обновлена':'Цена изменена только до закрытия страницы');
});
const trigger=document.querySelector('.directory-trigger');
function toggleDirectory(open,focus=false){
  $('directory').hidden=!open;trigger.setAttribute('aria-expanded',String(open));
  if (open) $('directory').scrollTop = 0;
  if(focus)trigger.focus();
}
trigger.onclick=()=>{const open=$('directory').hidden;toggleDirectory(open);if(open)$('directory').querySelector('a').focus({preventScroll:true})};
document.addEventListener('pointerdown',e=>{if(!$('mast').contains(e.target))toggleDirectory(false)});
$('mast').addEventListener('focusout',e=>{if(e.relatedTarget&&!$('mast').contains(e.relatedTarget))toggleDirectory(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('directory').hidden)toggleDirectory(false,true)});
const homeSections = ['services','prices','doctors','contacts',...Object.values(doctorAnchors)];
function route() {
  const slug = location.hash.slice(1);
  const base = document.body.dataset.base;
  // Old bookmarks point at hash-based directions. Use their static equivalents.
  if (Object.hasOwn(sitePaths, slug) && document.body.dataset.page !== slug) {
    location.replace(base + sitePaths[slug]);
    return;
  }
  if (!$('home') && (slug === 'home' || homeSections.includes(slug))) {
    location.replace(base + (slug === 'home' ? '' : '#' + slug));
    return;
  }
  render();
  toggleDirectory(false);
  const section = [...homeSections, 'detail-prices', 'documents'].includes(slug) ? $(slug) : null;
  if (section) section.scrollIntoView();
  else window.scrollTo({top:0,behavior:'instant'});
  const target = section || ($('panel').hidden ? null : $('panel'));
  if (target) {
    target.tabIndex = -1;
    target.focus({preventScroll:true});
  }
  document.querySelectorAll('.mast-nav a').forEach(link => {
    if (link.pathname === location.pathname && link.hash === location.hash) {
      link.setAttribute('aria-current', link.hash ? 'location' : 'page');
    } else link.removeAttribute('aria-current');
  });
}

document.addEventListener('click',async e=>{
  if(e.target.closest('.skip')){
    e.preventDefault();
    $('main').focus();
    $('main').scrollIntoView();
    return;
  }
  const link = e.target.closest('a');
  if (link?.closest('#finder')) $('finder').close();
  const l=e.target.closest('a[href^="#"]');
  if(l){if(l.closest('#mast'))toggleDirectory(false);if(l.hash===location.hash)route();return}
  const b=e.target.closest('button');if(!b)return;
  const a=b.dataset;
  if('search'in a){toggleDirectory(false);$('query').value='';showResults();$('finder').showModal();$('query').focus()}
  if('close'in a)b.closest('dialog').close();
  if ('book' in a) {
    if ($('finder').open) $('finder').close();
    toggleDirectory(false);
    const pageGroup = publicPage.hidden ? -1 : services.findIndex(s => s.slug === document.body.dataset.page);
    const group = a.book === '' ? pageGroup : Number(a.book);
    openBooking(group, a.doctor, a.item == null ? null : Number(a.item));
  }
  if('endOffer'in a){await commit(data=>{data.offer=null});note('Акция снята')}
  if(a.tab || a.filter){
    if(a.tab)pageTab=a.tab;
    if(a.filter)statusFilter=a.filter;
    render();
    const attribute=a.tab?'tab':'filter';
    $('panel').querySelector('[data-'+attribute+'="'+CSS.escape(a[attribute])+'"]')?.focus({preventScroll:true});
  }
  if(a.move){const r=state.requests.find(x=>x.id===Number(a.move));if(r&&r.status!==statuses[2])openBooking(r.s,r.doctor,r.item,r)}
  if(a.confirm||a.cancel){
    const id=Number(a.confirm||a.cancel);
    if(a.cancel&&!window.confirm('Отменить эту демозаявку?'))return;
    const err=await commit(data=>{
      const r=data.requests.find(x=>x.id===id);
      if(!r||(a.confirm&&r.status!==statuses[0])||r.status===statuses[2])return 'Статус записи уже изменился.';
      r.status=a.confirm?statuses[1]:statuses[2];return '';
    });note(err||'Статус записи обновлён');
  }
});
$('query').oninput=showResults;
$('finder').addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    event.preventDefault();
    $('finder').close();
  }
});
window.addEventListener('storage',e=>{if(e.key!==key)return;state=readState();render();if($('booking').open)refreshTimes();if($('finder').open)showResults()});
function setReadMode(enabled){
 document.documentElement.classList.toggle('large-type',enabled);
 document.querySelectorAll('#readMode,[data-read-mode]').forEach(b=>b.setAttribute('aria-pressed',String(enabled)));
}
try{setReadMode(localStorage.getItem('stom-large-type')==='yes')}catch{}
document.querySelectorAll('#readMode,[data-read-mode]').forEach(button=>button.onclick=()=>{const on=$('readMode').getAttribute('aria-pressed')!=='true';setReadMode(on);try{localStorage.setItem('stom-large-type',on?'yes':'no')}catch{};note(on?'Крупный шрифт включён':'Обычный размер шрифта')});
window.addEventListener('hashchange',route);
route();

const photoStrip = document.querySelector('.photo-strip');
if (photoStrip) {
  const switches = [...photoStrip.querySelectorAll('[data-photo]')];
  let requested = 0;
  async function selectPhoto(selected) {
    const request = ++requested;
    const target = $('photo-' + selected.dataset.photo);
    if (target.dataset.src && !target.hasAttribute('src')) target.src = target.dataset.src;
    try {
      await target.decode();
    } catch {
      if (request === requested) note('Фото не загрузилось. Выберите его ещё раз.');
      return;
    }
    if (request !== requested) return;
    for (const button of switches) {
      const active = button === selected;
      const image = $('photo-' + button.dataset.photo);
      button.setAttribute('aria-pressed', String(active));
      image.setAttribute('aria-hidden', String(!active));
      image.hidden = !active;
    }
  }
  photoStrip.addEventListener('click', event => {
    const button = event.target.closest('button[data-photo]');
    if (button) selectPhoto(button);
  });
}
