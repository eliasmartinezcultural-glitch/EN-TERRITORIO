const sections=[
 ["Sociedad","La vida cotidiana, las instituciones y las personas.","01"],
 ["Política","Decisiones públicas, gestión y asuntos institucionales.","02"],
 ["Economía","Comercio, empleo, producción y actividad económica.","03"],
 ["Producción","Chacras, industrias, trabajo y desarrollo local.","04"],
 ["Cultura","Arte, música, danza, literatura y patrimonio.","05"],
 ["Deportes","Clubes, disciplinas, deportistas y competencias.","06"],
 ["Educación","Escuelas, formación, estudiantes y comunidad educativa.","07"],
 ["Salud","Prevención, campañas, servicios y bienestar comunitario.","08"],
 ["Ambiente","Territorio, agua, naturaleza y sostenibilidad.","09"],
 ["Turismo","Lugares, experiencias, identidad y patrimonio.","10"],
 ["Servicios","Información útil, trámites, transporte y comunidad.","11"],
 ["Región","Hechos regionales que impactan en nuestra localidad.","12"]
];
const nav=document.getElementById('navLinks');
const grid=document.getElementById('categoryGrid');
sections.forEach((s,i)=>{
 const slug=s[0].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,'-');
 const link=document.createElement('a');link.href='#secciones';link.textContent=s[0];nav.appendChild(link);
 const card=document.createElement('a');card.className='category-card';card.href='#secciones';card.innerHTML='<span class="number">'+s[2]+' / 12</span><div><h3>'+s[0]+'</h3><p>'+s[1]+'</p></div><span class="arrow" aria-hidden="true">↗</span>';grid.appendChild(card);
});
grid.id='secciones';
const now=new Date();
const fmt=new Intl.DateTimeFormat('es-AR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
document.getElementById('today').textContent=fmt.format(now);
document.getElementById('editionDate').textContent=fmt.format(now);
document.getElementById('year').textContent=now.getFullYear();
const toggle=document.getElementById('menuToggle');
const menu=document.getElementById('mainNav');
toggle.addEventListener('click',()=>{const open=menu.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open));});
