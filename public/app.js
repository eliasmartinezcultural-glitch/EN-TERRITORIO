const $=selector=>document.querySelector(selector);
const grid=$('#news-grid'),featuredSlot=$('#featured-slot'),searchNode=$('#search');
let allItems=[],archiveItems=null,viewMode='latest',activeFilter='Todas',installPrompt=null;
const categories=['Todas','Comunidad','Economía y producción','Política y gestión','Deportes','Cultura y agenda','Seguridad y tránsito','Ambiente y territorio'];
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
function articleCard(item){const url=safeUrl(item.url);const summary=item.summary?escapeHTML(item.summary):'Consultá la publicación original para conocer el contenido completo.';return '<article class="story"><div class="story-meta"><span>'+escapeHTML(item.category||'Actualidad local')+'</span><span>'+escapeHTML(safeDate(item.published_at))+'</span></div><h3>'+escapeHTML(item.title)+'</h3><p>'+summary+'</p>'+coverageBlock(item)+'<div class="story-bottom"><span class="story-source">'+escapeHTML(item.source||'Fuente original')+'</span><a href="'+escapeHTML(url)+'" target="_blank" rel="noopener noreferrer">FUENTE ORIGINAL ↗</a></div></article>';}
function render(){
 const term=searchNode.value.trim().toLocaleLowerCase('es');
 const sourceItems=viewMode==='archive'?(archiveItems||[]):allItems;
 const filtered=sourceItems.filter(item=>(activeFilter==='Todas'||item.category===activeFilter)&&((item.title+' '+(item.summary||'')+' '+(item.source||'')+' '+(item.category||'')).toLocaleLowerCase('es').includes(term)));
 const grouped=[],seenGroups=new Set();
 filtered.forEach(item=>{const key=item.coverage_id||item.id||item.url;if(seenGroups.has(key))return;seenGroups.add(key);grouped.push(item);});
 const visible=grouped;
 $('#result-count').textContent=visible.length+' TEMAS';
 const showLead=viewMode==='latest'&&activeFilter==='Todas'&&!term&&visible.length>0;
 if(showLead){
   const lead=visible[0];
   featuredSlot.innerHTML='<article class="featured"><div class="featured-copy"><span class="featured-label">✦ DESTACADO EN LA EDICIÓN</span><h3>'+escapeHTML(lead.title)+'</h3><p>'+escapeHTML(lead.summary||'Una referencia local detectada por el sistema. Ingresá a la fuente para consultar la publicación completa.')+'</p>'+coverageBlock(lead)+'<a href="'+escapeHTML(safeUrl(lead.url))+'" target="_blank" rel="noopener noreferrer">LEER EN LA FUENTE ORIGINAL ↗</a></div><div class="featured-side"><span>'+escapeHTML(lead.category||'ACTUALIDAD LOCAL')+'</span><strong>'+escapeHTML(ageLabel(lead.published_at))+'</strong></div></article>';
   grid.innerHTML=visible.slice(1).map(articleCard).join('');
 }else{
   featuredSlot.innerHTML='';
   grid.innerHTML=visible.map(articleCard).join('');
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
  $('#archive-toggle').addEventListener('click',toggleArchive);
  $('#updated-at').textContent='Actualizado '+safeDate(data.generated_at,{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'short'});
  $('#edition-date').textContent='EDICIÓN · '+safeDate(data.generated_at,{day:'2-digit',month:'long',year:'numeric'}).toLocaleUpperCase('es');
  renderHealth(data);render();
  if(!allItems.length)grid.innerHTML='<div class="empty">Todavía no hay referencias locales en esta edición. El sistema seguirá consultando las fuentes.</div>';
 }catch(error){
  $('#connection-state').innerHTML='<i></i> '+(navigator.onLine?'DATOS NO DISPONIBLES':'MODO SIN CONEXIÓN');
  $('#edition-status').textContent='No se pudo actualizar la edición';
  $('#ticker-text').textContent='No se pudo establecer conexión con los datos más recientes.';
  grid.innerHTML='<div class="empty">No pudimos cargar la edición. Si ya visitaste el sitio, puede haber una versión anterior disponible sin conexión.</div>';
 }
}
document.querySelectorAll('.filter').forEach(button=>button.addEventListener('click',()=>{document.querySelectorAll('.filter').forEach(x=>x.classList.remove('active'));button.classList.add('active');activeFilter=button.dataset.filter;render();}));
searchNode.addEventListener('input',render);
$('#archive-toggle').addEventListener('click',toggleArchive);
async function toggleArchive(){
 const button=$('#archive-toggle');
 if(viewMode==='archive'){
  viewMode='latest';button.textContent='VER ARCHIVO HISTÓRICO ↗';$('#view-label').textContent='ÚLTIMAS REFERENCIAS';$('#news-count').textContent=String(allItems.length);render();return;
 }
 button.disabled=true;button.textContent='CARGANDO ARCHIVO…';
 try{
  if(!archiveItems){
   const response=await fetch('./data/archive.json?update='+Date.now(),{cache:'no-store'});
   if(!response.ok)throw new Error('Archivo no disponible');
   const data=await response.json();archiveItems=Array.isArray(data.items)?data.items:[];
  }
  viewMode='archive';$('#news-count').textContent=String(archiveItems.length);$('#view-label').textContent='ARCHIVO HISTÓRICO · '+archiveItems.length+' REFERENCIAS';
  button.textContent='← VOLVER A ÚLTIMAS NOTICIAS';render();
 }catch(error){button.textContent='ARCHIVO NO DISPONIBLE';}
 finally{button.disabled=false;}
}
window.addEventListener('online',()=>{$('#connection-state').innerHTML='<i></i> EN LÍNEA';loadEdition();});
window.addEventListener('offline',()=>{$('#connection-state').innerHTML='<i></i> MODO SIN CONEXIÓN';});
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;$('#install-button').hidden=false;});
$('#install-button').addEventListener('click',async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$('#install-button').hidden=true;});
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));}
loadEdition();
setInterval(()=>{if(document.visibilityState==='visible'&&navigator.onLine)loadEdition();},300000);
