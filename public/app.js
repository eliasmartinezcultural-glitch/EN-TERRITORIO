const grid=document.querySelector('#news-grid');
const statusNode=document.querySelector('#system-status');
const updatedNode=document.querySelector('#updated-at');
const searchNode=document.querySelector('#search');
const countNode=document.querySelector('#news-count');
const sourceNode=document.querySelector('#source-count');
const editionNode=document.querySelector('#edition-status');
let allItems=[];
let activeFilter='Todas';

function safeDate(value){
  if(!value)return 'Fecha no informada';
  const date=new Date(value);
  if(Number.isNaN(date.getTime()))return 'Fecha no informada';
  return new Intl.DateTimeFormat('es-AR',{dateStyle:'medium',timeStyle:'short'}).format(date);
}
function escapeHTML(value=''){
  return String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
function validLink(value){
  try{
    const url=new URL(value);
    return ['https:','http:'].includes(url.protocol)?url.href:'#';
  }catch{return '#';}
}
function render(){
  const term=searchNode.value.trim().toLocaleLowerCase('es');
  const filtered=allItems.filter(item=>{
    const categoryOk=activeFilter==='Todas'||item.category===activeFilter;
    const text=(item.title+' '+(item.summary||'')+' '+(item.source||'')).toLocaleLowerCase('es');
    return categoryOk&&text.includes(term);
  });
  if(!filtered.length){
    grid.innerHTML='<div class="empty">Todavía no encontramos publicaciones locales para este filtro.<br>El sistema seguirá consultando sus fuentes.</div>';
    return;
  }
  grid.innerHTML=filtered.map(item=>{
    const summary=item.summary?'<p>'+escapeHTML(item.summary)+'</p>':'<p>Consultá la publicación original para conocer todos los detalles de esta información.</p>';
    return '<article class="story"><div class="story-meta"><span>'+escapeHTML(item.category||'Actualidad local')+'</span><span>'+escapeHTML(safeDate(item.published_at))+'</span></div><h3>'+escapeHTML(item.title)+'</h3>'+summary+'<div class="story-bottom"><span class="story-source">'+escapeHTML(item.source||'Fuente original')+'</span><a href="'+escapeHTML(validLink(item.url))+'" target="_blank" rel="noopener noreferrer">LEER FUENTE ↗</a></div></article>';
  }).join('');
}
async function init(){
  try{
    const response=await fetch('./data/news.json?ts='+Date.now(),{cache:'no-store'});
    if(!response.ok)throw new Error('No se pudo leer el archivo de noticias');
    const data=await response.json();
    allItems=Array.isArray(data.items)?data.items:[];
    const failed=(data.source_errors||[]).length;
    const providers=(data.source_health||[]).length;
    statusNode.textContent=data.status==='ok'?'SISTEMA ACTIVO · FUENTES CONSULTADAS':data.status==='partial'?'ACTUALIZACIÓN PARCIAL':data.status==='error'?'FUENTES CON ERROR':'SIN RESULTADOS RECIENTES';
    updatedNode.textContent='Actualizado: '+safeDate(data.generated_at);
    countNode.textContent=String(data.count??allItems.length);
    sourceNode.textContent=String(providers);
    editionNode.textContent=failed?'PARCIAL':data.status==='ok'?'OPERATIVA':String(data.status||'SIN DATOS').toUpperCase();
    if(data.notice){
      const note=document.createElement('p');
      note.className='data-notice';
      note.textContent=data.notice;
      grid.after(note);
    }
    render();
  }catch(error){
    statusNode.textContent='FUENTES TEMPORALMENTE NO DISPONIBLES';
    editionNode.textContent='SIN CONEXIÓN';
    grid.innerHTML='<div class="empty">No pudimos cargar las noticias en este momento. Volvé a intentar más tarde.</div>';
    updatedNode.textContent='Estado de conexión no disponible';
  }
}
document.querySelectorAll('.filter').forEach(button=>button.addEventListener('click',()=>{
  document.querySelectorAll('.filter').forEach(node=>node.classList.remove('active'));
  button.classList.add('active');
  activeFilter=button.dataset.filter;
  render();
}));
searchNode.addEventListener('input',render);
init();
