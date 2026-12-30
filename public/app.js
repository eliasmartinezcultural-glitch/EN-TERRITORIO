const $=selector=>document.querySelector(selector);
const grid=$('#news-grid'),featuredSlot=$('#featured-slot'),searchNode=$('#search');
let allItems=[],archiveItems=null,viewMode='latest',activeFilter='Todas',installPrompt=null,currentSort='recent',visibleLimit=18,savedOnly=false,savedIds=new Set();
const categories=['Todas','Comunidad','Economía y producción','Política y gestión','Deportes','Cultura y agenda','Seguridad y tránsito','Ambiente y territorio'];
function loadSaved(){try{const value=JSON.parse(localStorage.getItem('et_saved_stories')||'[]');savedIds=new Set(Array.isArray(value)?value.map(String):[]);}catch{savedIds=new Set();}}
function persistSaved(){try{localStorage.setItem('et_saved_stories',JSON.stringify([...savedIds]));}catch(e){}}
function toggleSaved(id){const key=String(id||'');if(!key)return;if(savedIds.has(key))savedIds.delete(key);else savedIds.add(key);persistSaved();render();}
function shareStory(id){const item=[...allItems,...(archiveItems||[])].find(x=>String(x.id||x.url)===String(id));if(!item)return;const payload={title:item.title,text:(item.summary||'Referencia publicada en EN TERRITORIO')+' · '+(item.source||'Fuente'),url:safeUrl(item.url)};if(navigator.share){navigator.share(payload).catch(()=>{});}else if(navigator.clipboard?.writeText){navigator.clipboard.writeText(payload.title+' — '+payload.url).then(()=>{const status=$('#pagination-status');if(status)status.textContent='Enlace copiado al portapapeles.';}).catch(()=>{});}}
function escapeHTML(value=''){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function safeDate(value,options={dateStyle:'medium'}){if(!value)return 'Fecha no informada';const d=new Date(value);return Number.isNaN(d.getTime())?'Fecha no informada':new Intl.DateTimeFormat('es-AR',options).format(d);}
function safeUrl(value){try{const u=new URL(value);return ['https:','http:'].includes(u.protocol)?u.href:'#';}catch{return '#';}}
function ageLabel(value){if(!value)return 'FECHA NO INFORMADA';const hours=(Date.now()-new Date(value).getTime())/36e5;if(!Number.isFinite(hours))return 'FECHA NO INFORMADA';if(hours<24)return 'ÚLTIMAS 24 H';if(hours<72)return 'ÚLTIMOS 3 DÍAS';return 'ARCHIVO';}
function coverageBlock(item){
 const sources=Array.isArray(item.coverage_sources)?item.coverage_sources:[];
 if(sources.length<2)return '';
 const rows=sources.map(s=>'<li><div><strong>'+escapeHTML(s.source||'Publicación')+'</strong><small>'+escapeHTML(s.title||'Cobertura del tema')+'</small>'+(s.summary?'<p>'+escapeHTML(s.summary.slice(0,190))+'</p>':'')+'</div><a href="'+escapeHTML(safeUrl(s.url))+'" target="_blank" rel="noopener noreferrer">ABRIR ↗</a></li>').join('');
 return '<details class="coverage-details"><summary><span>↗</span> '+sources.length+' publicaciones sobre este tema <b>VER COBERTURAS</b></summary><ol>'+rows+'</ol><p class="coverage-caveat">Mide circulación de la información. No significa que todas las publicaciones hayan verificado el hecho de forma independiente.</p></details>';
}
function articleCard(item){
 const url=safeUrl(item.url);
 const summary=item.summary?escapeHTML(item.summary):'Consultá la publicación para conocer el contenido completo.';
 const sourceLabel=item.link_provider==='agregador'?'ABRIR PUBLICACIÓN ↗':'FUENTE ORIGINAL ↗';
 const saved=savedIds.has(String(item.id||item.url));
 const saveButton='<button class="save-story'+(saved?' is-saved':'')+'" type="button" data-save="'+escapeHTML(item.id||item.url)+'" aria-pressed="'+saved+'">'+(saved?'★ GUARDADA':'☆ GUARDAR')+'</button>';
 const coverage=item.coverage_count>1?'<span class="coverage-pill">'+Number(item.coverage_count)+' PUBLICACIONES</span>':'';
 const editorial='<small class="editorial-status">REFERENCIA AUTOMÁTICA · NO VERIFICADA</small>';
 const shareButton='<button class="share-story" type="button" data-share="'+escapeHTML(item.id||item.url)+'">↗ COMPARTIR</button>';
 return '<article class="story"><div class="story-meta"><span>'+escapeHTML(item.category||'Actualidad local')+'</span><span>'+escapeHTML(safeDate(item.published_at))+'</span></div><h3>'+escapeHTML(item.title)+'</h3><p>'+summary+'</p>'+coverageBlock(item)+editorial+'<div class="story-actions">'+saveButton+shareButton+'</div><div class="story-bottom"><span class="story-source">'+escapeHTML(item.source||'Fuente consultada')+'</span><a href="'+escapeHTML(url)+'" target="_blank" rel="noopener noreferrer">'+sourceLabel+'</a></div></article>';
}

function weatherInfo(code){
 const map={0:["Despejado","☀"],1:["Mayormente despejado","🌤"],2:["Parcialmente nublado","⛅"],3:["Nublado","☁"],45:["Niebla","🌫"],48:["Niebla engelante","🌫"],51:["Llovizna débil","🌦"],53:["Llovizna","🌦"],55:["Llovizna intensa","🌧"],56:["Llovizna helada","🌧"],57:["Llovizna helada intensa","🌧"],61:["Lluvia débil","🌧"],63:["Lluvia","🌧"],65:["Lluvia intensa","🌧"],66:["Lluvia helada","🌧"],67:["Lluvia helada intensa","🌧"],71:["Nieve débil","🌨"],73:["Nevada","🌨"],75:["Nieve intensa","❄"],77:["Granizo pequeño","🌨"],80:["Chaparrones débiles","🌦"],81:["Chaparrones","🌧"],82:["Chaparrones fuertes","⛈"],85:["Nieve y chaparrones","🌨"],86:["Nevada intensa","❄"],95:["Tormenta","⛈"],96:["Tormenta con granizo","⛈"],99:["Tormenta fuerte con granizo","⛈"]};
 return map[Number(code)]||["Condición variable","🌤"];
}
function renderWeather(data){
 const current=data.current||{},daily=data.daily||{};
 $('#weather-source').innerHTML='Datos meteorológicos: <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>';
 const [label,icon]=weatherInfo(current.weather_code);
 $('#weather-symbol').textContent=icon;
 $('#weather-temp').textContent=Math.round(current.temperature_2m)+'°';
 $('#weather-description').textContent=label;
 $('#weather-feels').textContent='Sensación térmica '+Math.round(current.apparent_temperature)+'°';
 $('#weather-humidity').textContent=Math.round(current.relative_humidity_2m)+'%';
 $('#weather-wind').textContent=Math.round(current.wind_speed_10m)+' km/h';
 $('#weather-rain').textContent=(daily.precipitation_probability_max?.[0]??'—')+'% prob.';
 $('#weather-uv').textContent=daily.uv_index_max?.[0]??'—';
 $('#weather-sunrise').textContent=daily.sunrise?.[0]?new Intl.DateTimeFormat('es-AR',{hour:'2-digit',minute:'2-digit'}).format(new Date(daily.sunrise[0])):'—';
 $('#weather-sunset').textContent=daily.sunset?.[0]?new Intl.DateTimeFormat('es-AR',{hour:'2-digit',minute:'2-digit'}).format(new Date(daily.sunset[0])):'—';
 $('#weather-updated').textContent='Actualizado '+safeDate(current.time,{hour:'2-digit',minute:'2-digit'});
 const days=(daily.time||[]).map((date,i)=>{
  const day=new Intl.DateTimeFormat('es-AR',{weekday:'short',day:'2-digit'}).format(new Date(date+'T12:00:00'));
  const [desc,emoji]=weatherInfo(daily.weather_code?.[i]);
  const rain=daily.precipitation_probability_max?.[i]??0;
  return '<div class="forecast-day"><span>'+escapeHTML(day)+'</span><b>'+emoji+'</b><strong>'+Math.round(daily.temperature_2m_max?.[i]??0)+'°</strong><small>'+Math.round(daily.temperature_2m_min?.[i]??0)+'° mín.</small><em>'+(rain>0?rain+'% lluvia':'Sin lluvia prevista')+'</em></div>';
 }).join('');
 $('#weather-forecast').innerHTML=days||'<span>Pronóstico extendido no disponible.</span>';
}
async function loadWeather(){
 const url='https://api.open-meteo.com/v1/forecast?latitude=-38.625782&longitude=-68.298646&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,sunrise,sunset&timezone=America%2FArgentina%2FSalta&forecast_days=5';
 try{
  const response=await fetch(url,{cache:'no-store'});
  if(!response.ok)throw new Error('Pronóstico no disponible');
  const data=await response.json();
  if(!data.current||!data.daily)throw new Error('Datos meteorológicos incompletos');
  renderWeather(data);
  try{localStorage.setItem('et_weather_cache',JSON.stringify({saved_at:Date.now(),data}));}catch(e){}
 }catch(error){
  let cached=null;
  try{cached=JSON.parse(localStorage.getItem('et_weather_cache')||'null');}catch(e){}
  if(cached?.data?.current){
   renderWeather(cached.data);
   $('#weather-updated').textContent='Último dato guardado '+safeDate(cached.data.current.time,{hour:'2-digit',minute:'2-digit'});
   $('#weather-source').innerHTML='Último dato guardado · <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>';
  }else{
   $('#weather-description').textContent='Clima temporalmente no disponible';
   $('#weather-updated').textContent='No se pudo consultar el servicio meteorológico';
   $('#weather-forecast').innerHTML='<span>Probá nuevamente más tarde o consultá el Servicio Meteorológico Nacional.</span>';
  }
 }
}
function recentItems(days){
 const limit=days*24*60*60*1000,now=Date.now();
 return allItems.filter(item=>{
  const date=new Date(item.published_at||item.discovered_at||'');
  return !Number.isNaN(date.getTime())&&now-date.getTime()<=limit&&date.getTime()<=now+60*60*1000;
 });
}
function renderTopicRadar(){
 const recent=recentItems(14);
 const groups=new Map();
 recent.forEach(item=>{const id=item.coverage_id||item.id||item.url;if(!groups.has(id))groups.set(id,item);});
 const topics=[...groups.values()].filter(item=>(item.coverage_count||0)>1).sort((a,b)=>(b.coverage_count||0)-(a.coverage_count||0)).slice(0,4);
 const categoryCounts=new Map();
 recent.forEach(item=>{const c=item.category||'Actualidad local';categoryCounts.set(c,(categoryCounts.get(c)||0)+1);});
 const categories=[...categoryCounts.entries()].sort((a,b)=>b[1]-a[1]).slice(0,4);
 const topicHtml=topics.map((item,i)=>'<article class="radar-card"><span class="radar-number">0'+(i+1)+' / TEMA EN CIRCULACIÓN</span><h3>'+escapeHTML(item.title)+'</h3><p>'+escapeHTML(item.summary||'Tema detectado en publicaciones públicas.')+'</p><div><strong>'+Number(item.coverage_count)+' publicaciones</strong><span>'+escapeHTML(item.category||'Actualidad local')+'</span></div></article>').join('');
 const catHtml=categories.map(([name,count])=>'<div class="radar-category"><span>'+escapeHTML(name)+'</span><b>'+count+'</b></div>').join('');
 $('#topic-radar').innerHTML=(topicHtml||'<div class="radar-empty">Todavía no hay suficientes publicaciones coincidentes para señalar temas replicados. El radar se completa a medida que las fuentes publican información.</div>')+(catHtml?'<div class="radar-categories"><span class="radar-caption">VOLUMEN DE REFERENCIAS POR SECCIÓN</span>'+catHtml+'</div>':'');
}
function renderAgenda(){
 const keywords=/agenda|inscrip|convoc|festival|fiesta|encuentro|taller|curso|campeonato|torneo|muestra|recital|presentacion|presentación|celebr|actividad|jornada|feria|evento|cultura|deporte/;
 const rows=recentItems(30).filter(item=>(item.category==='Cultura y agenda'||item.category==='Deportes'||keywords.test((item.title||'')+' '+(item.summary||'')))).slice(0,4);
 $('#agenda-list').innerHTML=rows.length?rows.map(item=>'<article class="agenda-item"><span>'+escapeHTML(item.category||'ACTIVIDAD LOCAL')+' · '+escapeHTML(safeDate(item.published_at))+'</span><h3>'+escapeHTML(item.title)+'</h3><p>'+escapeHTML(item.summary||'Consultá la publicación para conocer los detalles.')+'</p><a href="'+escapeHTML(safeUrl(item.url))+'" target="_blank" rel="noopener noreferrer">CONSULTAR PUBLICACIÓN ↗</a></article>').join(''):'<div class="radar-empty">No se detectaron convocatorias o actividades recientes en las fuentes consultadas. Esto no significa que no haya eventos: la agenda depende de la información pública disponible.</div>';
}
function updateDailyDate(){
 const now=new Date();
 $('#today-date').textContent=new Intl.DateTimeFormat('es-AR',{day:'2-digit',month:'long'}).format(now);
 $('#today-weekday').textContent=new Intl.DateTimeFormat('es-AR',{weekday:'long',year:'numeric'}).format(now);
}

function render(){
 const term=searchNode.value.trim().toLocaleLowerCase('es');
 const sourceItems=viewMode==='archive'?(archiveItems||[]):allItems;
 let filtered=sourceItems.filter(item=>{const matchesCategory=activeFilter==='Todas'||item.category===activeFilter;const haystack=[item.title,item.summary,item.source,item.category,item.source_domain].join(' ').toLocaleLowerCase('es');const matchesSearch=haystack.includes(term);const matchesSaved=!savedOnly||savedIds.has(String(item.id||item.url));return matchesCategory&&matchesSearch&&matchesSaved;});
 filtered.sort((a,b)=>{if(currentSort==='coverage')return Number(b.coverage_count||1)-Number(a.coverage_count||1)||(b.published_at||'').localeCompare(a.published_at||'');if(currentSort==='oldest')return (a.published_at||'').localeCompare(b.published_at||'');if(currentSort==='source')return String(a.source||'').localeCompare(String(b.source||''),'es')||(b.published_at||'').localeCompare(a.published_at||'');return (b.published_at||'').localeCompare(a.published_at||'');});
 const grouped=[],seenGroups=new Set();
 filtered.forEach(item=>{const key=item.coverage_id||item.id||item.url;if(seenGroups.has(key))return;seenGroups.add(key);grouped.push(item);});
 const visible=grouped;
 const pageItems=visible.slice(0,visibleLimit);
 const savedToggle=$('#saved-toggle');if(savedToggle)savedToggle.textContent=savedOnly?'VER TODAS LAS NOTICIAS':'GUARDADAS ('+savedIds.size+')';
 $('#result-count').textContent=visible.length+' TEMAS';
 $('#pagination-status').textContent=visible.length>pageItems.length?'Mostrando '+pageItems.length+' de '+visible.length+' temas':'';
 $('#load-more').hidden=pageItems.length>=visible.length;
 $('#load-more').textContent='VER '+Math.min(18,visible.length-pageItems.length)+' MÁS ↓';
 const showLead=viewMode==='latest'&&activeFilter==='Todas'&&!term&&visible.length>0;
 if(showLead){
   const lead=visible[0];
   featuredSlot.innerHTML='<article class="featured"><div class="featured-copy"><span class="featured-label">✦ DESTACADO EN LA EDICIÓN</span><h3>'+escapeHTML(lead.title)+'</h3><p>'+escapeHTML(lead.summary||'Una referencia local detectada por el sistema. Ingresá a la fuente para consultar la publicación completa.')+'</p>'+coverageBlock(lead)+'<button class="save-story'+(savedIds.has(String(lead.id||lead.url))?' is-saved':'')+'" type="button" data-save="'+escapeHTML(lead.id||lead.url)+'" aria-pressed="'+savedIds.has(String(lead.id||lead.url))+'">'+(savedIds.has(String(lead.id||lead.url))?'★ GUARDADA':'☆ GUARDAR')+'</button><button class="share-story" type="button" data-share="'+escapeHTML(lead.id||lead.url)+'">↗ COMPARTIR</button><a href="'+escapeHTML(safeUrl(lead.url))+'" target="_blank" rel="noopener noreferrer">'+(lead.link_provider==='agregador'?'ABRIR PUBLICACIÓN ↗':'LEER EN LA FUENTE ORIGINAL ↗')+'</a></div><div class="featured-side"><span>'+escapeHTML(lead.category||'ACTUALIDAD LOCAL')+'</span><strong>'+escapeHTML(ageLabel(lead.published_at))+'</strong></div></article>';
   grid.innerHTML=pageItems.slice(1).map(articleCard).join('');
 }else{
   featuredSlot.innerHTML='';
   grid.innerHTML=pageItems.map(articleCard).join('');
 }
 if(!visible.length)grid.innerHTML='<div class="empty">No encontramos referencias para esta búsqueda.<br>Probá con otra palabra o seleccioná otro tema.</div>';
}
function renderHealth(data){
 const health=Array.isArray(data.source_health)?data.source_health:[];
 const unique=[...new Set(health.map(x=>x.provider||'Proveedor'))];
 $('#source-count').textContent=String(health.length);
 $('#source-health').innerHTML=health.length?health.map(x=>'<div class="health-item"><span>'+escapeHTML(x.provider||'Proveedor')+(x.query?' · '+escapeHTML(x.query):'')+'</span><strong class="'+(x.status==='ok'?'':'bad')+'">'+(x.status==='ok'?'CONSULTA OK':'ERROR')+' · '+Number(x.found||0)+'</strong></div>').join(''):'<span>No hay información de estado disponible.</span>';
 const failed=health.filter(x=>x.status!=='ok').length;
 $('#edition-status').textContent=failed?failed+' consultas con inconvenientes':data.status==='ok'?'Fuentes consultadas sin errores':'Estado: '+String(data.status||'sin datos');
 $('#connection-state').innerHTML='<i></i> '+(navigator.onLine?'EN LÍNEA':'MODO SIN CONEXIÓN');
 $('#ticker-text').textContent=data.notice||'Información reunida desde fuentes públicas.';
}
async function loadEdition(){
 try{
  const response=await fetch('./data/news.json?update='+Date.now(),{cache:'no-store'});
  if(!response.ok)throw new Error('No se pudo cargar la edición');
  const data=await response.json();
  allItems=Array.isArray(data.items)?data.items:[];
  allItems.sort((a,b)=>(b.published_at||'').localeCompare(a.published_at||''));
  $('#news-count').textContent=String(data.count??allItems.length);
  const multiTopics=Number(data.stats?.multi_publication_topics||0);
  const multiNode=$('#multi-source-count');
  if(multiNode)multiNode.textContent=String(multiTopics);
  $('#updated-at').textContent='Actualizado '+safeDate(data.generated_at,{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'short'});
  $('#edition-date').textContent='EDICIÓN · '+safeDate(data.generated_at,{day:'2-digit',month:'long',year:'numeric'}).toLocaleUpperCase('es');
  renderHealth(data);renderTopicRadar();renderAgenda();render();
  if(!allItems.length)grid.innerHTML='<div class="empty">Todavía no hay referencias locales en esta edición. El sistema seguirá consultando las fuentes.</div>';
 }catch(error){
  $('#connection-state').innerHTML='<i></i> '+(navigator.onLine?'DATOS NO DISPONIBLES':'MODO SIN CONEXIÓN');
  $('#edition-status').textContent='No se pudo actualizar la edición';
  $('#ticker-text').textContent='No se pudo establecer conexión con los datos más recientes.';
  grid.innerHTML='<div class="empty">No pudimos cargar la edición. Si ya visitaste el sitio, puede haber una versión anterior disponible sin conexión.</div>';
 }
}
grid.addEventListener('click',event=>{const save=event.target.closest('[data-save]');const share=event.target.closest('[data-share]');if(save)toggleSaved(save.dataset.save);if(share)shareStory(share.dataset.share);});
featuredSlot.addEventListener('click',event=>{const save=event.target.closest('[data-save]');const share=event.target.closest('[data-share]');if(save)toggleSaved(save.dataset.save);if(share)shareStory(share.dataset.share);});
$('#saved-toggle').addEventListener('click',()=>{savedOnly=!savedOnly;visibleLimit=18;render();});
document.querySelectorAll('.filter').forEach(button=>button.addEventListener('click',()=>{document.querySelectorAll('.filter').forEach(x=>x.classList.remove('active'));button.classList.add('active');activeFilter=button.dataset.filter;visibleLimit=18;render();}));
searchNode.addEventListener('input',()=>{visibleLimit=18;render();});
$('#clear-search').addEventListener('click',()=>{searchNode.value='';activeFilter='Todas';document.querySelectorAll('.filter').forEach(x=>x.classList.toggle('active',x.dataset.filter==='Todas'));visibleLimit=18;render();searchNode.focus();});
document.addEventListener('keydown',event=>{if(event.key==='/'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)){event.preventDefault();searchNode.focus();}if(event.key==='Escape'&&document.activeElement===searchNode){searchNode.value='';visibleLimit=18;render();searchNode.blur();}});
$('#sort-news').addEventListener('change',event=>{currentSort=event.target.value;visibleLimit=18;render();});
$('#load-more').addEventListener('click',()=>{visibleLimit+=18;render();});
$('#archive-toggle').addEventListener('click',toggleArchive);
async function toggleArchive(){
 const button=$('#archive-toggle');
 if(viewMode==='archive'){
  viewMode='latest';visibleLimit=18;button.textContent='VER ARCHIVO HISTÓRICO ↗';$('#view-label').textContent='ÚLTIMAS REFERENCIAS';$('#news-count').textContent=String(allItems.length);render();return;
 }
 button.disabled=true;button.textContent='CARGANDO ARCHIVO…';
 try{
  if(!archiveItems){
   const response=await fetch('./data/archive.json?update='+Date.now(),{cache:'no-store'});
   if(!response.ok)throw new Error('Archivo no disponible');
   const data=await response.json();archiveItems=Array.isArray(data.items)?data.items:[];
  }
  viewMode='archive';visibleLimit=18;$('#news-count').textContent=String(archiveItems.length);$('#view-label').textContent='ARCHIVO HISTÓRICO · '+archiveItems.length+' REFERENCIAS';
  button.textContent='← VOLVER A ÚLTIMAS NOTICIAS';render();
 }catch(error){button.textContent='ARCHIVO NO DISPONIBLE';}
 finally{button.disabled=false;}
}
window.addEventListener('online',()=>{$('#connection-state').innerHTML='<i></i> EN LÍNEA';loadEdition();});
window.addEventListener('offline',()=>{$('#connection-state').innerHTML='<i></i> MODO SIN CONEXIÓN';});
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;$('#install-button').hidden=false;});
$('#install-button').addEventListener('click',async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$('#install-button').hidden=true;});
if('serviceWorker' in navigator){window.addEventListener('load',async()=>{try{const registrations=await navigator.serviceWorker.getRegistrations();await Promise.all(registrations.map(registration=>registration.unregister()));if('caches' in window){const keys=await caches.keys();await Promise.all(keys.filter(key=>key.startsWith('en-territorio-')).map(key=>caches.delete(key)));}}catch(error){console.warn('No se pudo limpiar la caché anterior.',error);}});}
loadSaved();updateDailyDate();loadWeather();loadEdition();
setInterval(()=>{if(document.visibilityState==='visible'&&navigator.onLine){loadEdition();loadWeather();}},1800000);
