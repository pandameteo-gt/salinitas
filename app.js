import{ico}from'./iconos.js';
import{ls,esc,norm,ahora,sumaDias,fechaLarga,diaCorto,hora,falta,aMin,fijarAhora}from'./util.js';
import{Mapa,camino}from'./mapa.js';
import{Red}from'./rutas.js';
import{CATS,delDia,enCurso,proximos,momento,validar}from'./agenda.js';
import*as gps from'./gps.js';
import{Familia,EMOJIS,azar,codigoValido}from'./familia.js';
import{CAT,indice,buscar,habitacion}from'./buscar.js';

const $=q=>document.querySelector(q),hj=$('#hoja'),hjC=$('#hojaC'),vista=$('#vista'),bus=$('#buscador');
document.querySelectorAll('[data-i]').forEach(e=>e.innerHTML=ico(e.dataset.i));
const COMIDA=['restaurante','bar'],CORTO={1:'Entrada',2:'Videojuegos',3:'Oliva',4:'Ceviches',5:'Piscina Oliva',6:'Cajero',7:'Parqueo 1',9:'La Mar',10:'Piscina La Mar',13:'Canchas',14:'Bicicletas',15:'Tenis',16:'Convenciones',18:'Boutique 1',19:'Explorer 1',20:'Lobby principal',27:'Parque infantil',28:'Tiro con arco',31:'Explorer 2',33:'Boutique 2',35:'Bambú Thai',37:'La Pérgola',39:'Ping-pong',40:'Toallas',41:'Kayaks',43:'Gran Akan',44:'Café y helados',45:'Chack Balam',46:'Ping-pong',47:'Terraza',48:'Piscina principal',49:'Piscina natural',51:'Toallas',52:'Maya Grill',53:'Camas bali',54:'Los limones',55:'Grama',56:'Camas bali'};
const PRIO={20:100,32:80,48:60,45:58,58:50,57:50,59:49,60:49,61:49,34:47,49:40,22:38,23:38,41:37};
const est={vista:'mapa',hoja:null,filtro:null,dia:null,fMom:'todo',fCat:'todo',ruta:null,modo:null};
let D,EV,ix,red,mapa,porId,instalar=null,GB={pts:[]};
const E={hab:()=>ls.get('habitacion'),fam:()=>ls.get('familia'),favs:()=>ls.get('favoritos',[]),mios:()=>ls.get('eventos',[]),aj:()=>({tema:'auto',grande:false,claros:false,...ls.get('ajustes',{})})};

// ---------- arranque
const json=async u=>{const r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw new Error(u);return r.json()};
async function iniciar(){
  tema();
  let S;[D,S,EV,GB]=await Promise.all([json('./lugares.json'),json('./senderos.json'),json('./eventos.json'),json('./gps.json').catch(()=>({pts:[]}))]);
  porId=Object.fromEntries(D.lugares.map(l=>[l.id,l]));ix=indice(D.lugares);red=new Red(S,ls.get('senderos'));
  mapa=new Mapa($('#mapa'),{pin:tocarPin,toque:tocarMapa,larga});
  if(new URLSearchParams(location.search).has('pruebas'))window.__t={gps,get fam(){return fam},mapa,red,est,fijarAhora,refrescar};
  const cod=leerLink(),evl=leerEvento();const y0=ls.get('yo');if(y0&&Date.now()-y0.t<36e5)est.yo=y0;nav();rapidos();padBase();pines();
  const h=E.hab();h?mapa.centrar(h.x,h.y,Math.max(mapa.sMin,.95)):mapa.todo(0);
  reloj();setInterval(reloj,1000);if(ls.get('gpsOn')&&gps.ajuste(ptsGps()))seguir(false);
  await Promise.race([Promise.all([$('#fondo').decode?.().catch(()=>{}),document.fonts?.ready]),new Promise(r=>setTimeout(r,2500))]);
  setTimeout(()=>{$('#carga').classList.add('fuera');setTimeout(()=>$('#carga').remove(),500);if(evl){ls.set('visto',1);verInvitacion(evl)}else if(cod){ls.set('visto',1);verFamilia()}else if(!h&&!ls.get('visto'))bienvenida()},650);
  if(E.fam())conectar();
  if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
iniciar().catch(e=>{console.error(e);$('#carga').innerHTML='<strong>No se pudo abrir la guía</strong><p>Revisa la conexión y vuelve a cargar la página. Después de la primera carga funcionará sin internet.</p>'});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();instalar=e;if(est.vista==='ajustes')verVista()});
addEventListener('online',()=>{actualizar(false);fam?.ya()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){fam?.ya();avisarPos(true)}});
addEventListener('hashchange',()=>{const v=leerEvento();if(v)return verInvitacion(v);if(leerLink()){conectar();verFamilia()}});
async function actualizar(avisar){
  try{
    const[a,b,c,g]=await Promise.all([json('./eventos.json'),json('./lugares.json'),json('./senderos.json'),json('./gps.json').catch(()=>GB)]);GB=g;
    const cambio=JSON.stringify(a)!==JSON.stringify(EV)||JSON.stringify(b)!==JSON.stringify(D);
    EV=a;D=b;porId=Object.fromEntries(D.lugares.map(l=>[l.id,l]));ix=indice(D.lugares);red=new Red(c,ls.get('senderos'));
    if(cambio){pines();refrescar();toast('Datos actualizados')}else if(avisar)toast('Ya tienes la versión más reciente');
  }catch{if(avisar)toast('Sin conexión: sigues con los datos guardados')}
}
function tema(){
  const a=E.aj(),o=a.tema==='oscuro'||a.tema==='auto'&&matchMedia('(prefers-color-scheme:dark)').matches;
  document.documentElement.dataset.tema=o?'oscuro':'claro';document.documentElement.classList.toggle('grande',a.grande);
  $('#fondo').src=o?'./mapa-noche.svg':'./mapa-dia.svg';$('meta[name=theme-color]').content=o?'#06273f':'#0b7fb8';
}
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',tema);

// ---------- eventos combinados
const todos=()=>{
  const mios=E.mios(),ids=new Set(mios.map(e=>e.id));
  return[...EV.servicios.map(s=>({...s,servicio:true})),...EV.eventos.filter(e=>!ids.has(e.id)),...mios.map(e=>({...e,mio:true}))];
};
const sedes=e=>(e.lugares||(e.lugar?[e.lugar]:[])).filter(i=>porId[i]);
const sede=e=>{const s=sedes(e);return s.length?s.map(i=>porId[i].nombre).join(e.servicio?', ':' o '):e.lugarTexto||'Lugar por confirmar'};
const rango=e=>hora(e.inicio)+(e.fin?` – ${hora(e.fin)}`:'');

// ---------- mapa y marcadores
const horiz=()=>matchMedia('(orientation:landscape) and (max-height:560px)').matches;
function padBase(){
  const r=e=>e.hidden?null:e.getBoundingClientRect(),n=$('#nav').getBoundingClientRect(),b=$('#barra').getBoundingClientRect(),h=r(hj),H=innerHeight;
  mapa.pad=horiz()?{t:b.bottom,l:n.right+(h?hj.offsetWidth+8:0),r:70,b:10}:{t:est.modo||est.ruta?(est.modo?80:44):b.bottom,l:0,r:0,b:h&&innerWidth<900?Math.min(hj.offsetHeight+n.height,H*.72):H-n.top+54};
}
function pines(){
  const h=E.hab(),L=D.lugares.map(l=>({...l,corto:CORTO[l.id]||l.nombre,prio:PRIO[l.id]||({restaurante:35,piscina:34,diversion:25,playa:22,deporte:20,bar:19,encuentro:3,parqueo:5}[l.cat]||12),fijo:l.id==='20',clase:l.id==='20'?'lobbyp':l.id==='32'?'lobbys':''}));
  if(h)L.push({id:'mia',nombre:'Nuestra habitación',corto:'Nuestra habitación',cat:'mia',icono:'casa',x:h.x,y:h.y,prio:200,fijo:true,clase:'mia'});
  if(est.yo)L.push({id:'yo',nombre:'Estás aquí',corto:'Estás aquí',cat:'yo',icono:'yo',x:est.yo.x,y:est.yo.y,prio:300,fijo:true,clase:'yo'});
  if(fam)for(const g of fam.gente.values())L.push(pinG(g));
  mapa.fijar(L);marcarVivos();dibujar();
}
const edif=id=>D.edificios.find(e=>e.id===id);
function dibujar(){
  let s='';const h=E.hab(),pol=p=>p.map(q=>q.join()).join(' ');
  const sel=est.edifSel||h?.edificio;
  if(sel&&edif(sel))s+=`<polygon class="ed" points="${pol(edif(sel).poly)}"/>`;
  if(est.yo?.r)s+=`<circle class="prec" cx="${est.yo.x}" cy="${est.yo.y}" r="${est.yo.r}"/>`;
  if(est.modo?.t==='red'){
    for(const t of red.tramos())s+=`<path class="red ${t.s}${t.propio?' propio':''}" d="${camino(t.pts)}"/>`;
    if(est.modo.pts){for(const p of Object.values(red.base.nodos))s+=`<path class="nodo" d="M${p[0]} ${p[1]}h0"/>`;if(est.modo.pts.length)s+=`<path class="nuevo" d="${camino(est.modo.pts)}"/><path class="nuevo pto" d="${est.modo.pts.map(p=>`M${p[0]} ${p[1]}h0`).join('')}"/>`}
  }else if(est.ruta?.r){
    const g=[];for(const t of est.ruta.r.tramos){const u=g.at(-1);if(u&&u.s===t.s)u.p.push(...t.pts.slice(1));else g.push({s:t.s,p:[...t.pts]})}
    for(const x of g)s+=`<path class="rt-b ${x.s}" d="${camino(x.p)}"/>`;
    for(const x of g)s+=`<path class="rt ${x.s}" d="${camino(x.p)}"/>`;
    const p0=est.ruta.r.tramos[0]?.pts[0];if(p0)s+=`<path class="rt-i" d="M${p0[0]} ${p0[1]}h0"/><path class="rt-i in" d="M${p0[0]} ${p0[1]}h0"/>`;
  }
  mapa.trazo(s);
}
function tocarPin(o){if(est.modo?.t==='red')return;if(est.modo?.t==='elegir'){est.modo.cb(o.id==='mia'?{tipo:'hab'}:o.id==='yo'?{tipo:'yo'}:o.cat==='fam'?{tipo:'punto',x:o.x,y:o.y}:{tipo:'lugar',id:o.id});return}if(o.id==='yo')return queHacer();if(o.cat==='fam')return verPersona(o.gid);o.id==='mia'?verMia():verLugar(o.id)}
const dentro=(p,x,y)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c};
const edEn=(x,y)=>D.edificios.find(e=>dentro(e.poly,x,y));
function tocarMapa(x,y){
  if(est.modo?.t==='red')return tocarRed(x,y);
  if(est.modo?.t==='elegir')return est.modo.cb({tipo:'punto',x,y});
  const e=edEn(x,y);if(e){est.formHab&&est.formHab.bloque===e.bloque?elegirEd(e.id):verLugar(e.bloque,{edificio:e.id,volar:false});return}
  if(!hj.hidden&&!est.ruta&&!est.formHab)cerrarHoja();
}
function larga(x,y){
  if(est.modo)return;const h=E.hab(),c=D.lugares.filter(l=>l.cat!=='encuentro').map(l=>[Math.hypot(l.x-x,l.y-y),l]).sort((a,b)=>a[0]-b[0])[0][1];
  est.punto={x:Math.round(x),y:Math.round(y)};
  hoja(`<h2>Punto elegido</h2><p class="sub">Cerca de ${esc(c.nombre)}</p><div class="pila">
  ${h?`<button class="bt pri" data-a="moverHab">${ico('casa')}Mover «Nuestra habitación» aquí</button>`:`<button class="bt pri" data-a="configHab">${ico('casa')}Configurar mi habitación</button>`}
  <button class="bt" data-a="salirPunto">${ico('ruta')}Usar como punto de partida</button><button class="bt" data-a="lugar" data-id="${c.id}">${ico('ubicar')}Ver ${esc(c.nombre)}</button></div>`);
  mapa.trazo(mapa.G.innerHTML+`<path class="rt-i" d="M${x} ${y}h0"/><path class="rt-i in" d="M${x} ${y}h0"/>`);
}

// ---------- hoja inferior y botón Atrás de Android
let abiertoPor=null;
function hoja(html,o={}){
  abiertoPor??=document.activeElement;hjC.innerHTML=html;hjC.scrollTop=0;hj.hidden=false;hj.style.transform='';hj.className=o.clase||'';document.body.classList.add('conhoja');est.hoja=o.id||'x';marcarAtras();if(mapa)padBase();
  if(!o.sinFoco)hjC.querySelector('h2')?.setAttribute('tabindex','-1'),hjC.querySelector('h2')?.focus({preventScroll:true});
}
function cerrarHoja(){
  if(hj.hidden)return;hj.hidden=true;est.hoja=null;est.formHab=null;est.edifSel=null;mapa.sel=null;
  document.body.classList.remove('conhoja');if(est.ruta){est.ruta=null;document.body.classList.remove('enruta')}
  padBase();dibujar();mapa.agrupar();mapa.pintar();abiertoPor?.isConnected&&abiertoPor.focus?.({preventScroll:true});abiertoPor=null;
}
const hayCapa=()=>!bus.hidden||!hj.hidden||est.vista!=='mapa'||est.modo;
function marcarAtras(){if(!history.state?.capa)history.pushState({capa:1},'')}
addEventListener('popstate',()=>{
  if(!hayCapa())return;
  if(!bus.hidden)cerrarBuscar();else if(est.modo)salirModo();else if(!hj.hidden)cerrarHoja();else ir('mapa');
  if(hayCapa())marcarAtras();
});
{let y0=null;const asa=$('#asa');
 asa.addEventListener('pointerdown',e=>{y0=e.clientY;asa.setPointerCapture(e.pointerId)});
 asa.addEventListener('pointermove',e=>{if(y0!=null&&!horiz())hj.style.transform=`translateY(${Math.max(0,e.clientY-y0)}px)`});
 asa.addEventListener('pointerup',e=>{const d=e.clientY-y0;y0=null;if(d>70)cerrarHoja();else hj.style.transform=''});
 asa.addEventListener('pointercancel',()=>{y0=null;hj.style.transform=''})}
addEventListener('keydown',e=>{if(e.key==='Escape'&&hayCapa())history.back()});
let tt;function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),3600)}

// ---------- ficha de lugar
const filaEv=(e,o={})=>`<article class="ev${o.vivo?' vivo':''}"><div class="h"><b>${hora(e.i??aMin(e.inicio))}</b>${e.fin?`<small>a ${hora(e.fin)}</small>`:''}</div><div class="c"><h4>${esc(e.titulo)}</h4><p>${esc(sede(e))}</p>
${o.extra?`<p class="mar">${o.extra}</p>`:''}<div class="et">${(e.categorias||[]).map(c=>CATS[c]?`<i>${CATS[c]}</i>`:'').join('')}${e.reserva?'<i class="res">Con reserva</i>':''}${e.privado?'<i class="mio">Privado</i>':e.mio?'<i class="mio">Agregado por ti</i>':''}</div>${e.nota?`<p class="nota">${esc(e.nota)}</p>`:''}</div>
<div class="b">${sedes(e).length?`<button type="button" class="red" data-a="ubicar" data-id="${esc(sedes(e).join())}" aria-label="Ver ${esc(e.titulo)} en el mapa">${ico('ubicar')}</button>`:''}${!e.servicio&&!o.fijo&&e.id?`<button type="button" class="red sua" data-a="compEv" data-id="${esc(e.id)}" aria-label="Compartir ${esc(e.titulo)}">${ico('compartir')}</button>`:''}${e.mio&&!o.fijo?`<button type="button" class="red sua" data-a="editarEv" data-id="${esc(e.id)}" aria-label="Editar ${esc(e.titulo)}">${ico('editar')}</button>`:''}</div></article>`;
function verLugar(id,o={}){
  const l=porId[id];if(!l)return;if(est.vista!=='mapa')ir('mapa',true);cerrarBuscar();
  if(est.ruta){est.ruta=null;document.body.classList.remove('enruta')}
  est.formHab=null;est.edifSel=o.edificio||null;est.lugar=id;const n=ahora(),T=todos().filter(e=>sedes(e).includes(id)),ser=T.filter(e=>e.servicio),ev=[...delDia(T.filter(e=>!e.servicio),n.fecha),...madrugada(T,n.fecha)],fav=E.favs().includes(id),ed=o.edificio&&edif(o.edificio),bl=D.bloques.find(b=>b.ref===id);
  const h=E.hab();
  hoja(`<div class="cab c-${l.cat}"><span class="gi">${ico(l.icono)}</span><div><h2>${esc(l.nombre)}</h2><p class="sub">${CAT[l.cat]} <span class="ref">N.º ${esc(l.ref)} del mapa</span></p></div>
  <button type="button" class="fav${fav?' on':''}" data-a="fav" data-id="${id}" aria-pressed="${fav}" aria-label="Favorito">${ico('estrella')}</button></div>
  <p>${esc(l.desc)}</p>${ed&&bl&&D.edificios.filter(e=>e.bloque===id).length>1?`<p class="nota">Tocaste el ${ed.n}.º edificio, contando ${esc(bl.orden)}.</p>`:''}
  <div class="dos"><button class="bt pri" data-a="como" data-id="${id}">${ico('ruta')}Cómo llegar</button><button class="bt" data-a="ubicar" data-id="${id}">${ico('ubicar')}Ver en el mapa</button></div>
  ${bl&&h?.bloque!==id?`<button class="bt lin" data-a="configHab" data-ed="${o.edificio||''}">${ico('casa')}Me hospedo aquí</button>`:''}
  ${ser.length?`<h3>Horarios</h3><ul class="hor">${ser.map(e=>`<li><span>${esc(e.titulo)}${e.reserva?' <i class="res">Con reserva</i>':''}</span><b>${rango(e)}</b>${e.nota?`<small>${esc(e.nota)}</small>`:''}</li>`).join('')}</ul><p class="fte">Publicado por Decameron, consultado el ${fechaLarga(EV.actualizado)}. Puede cambiar: confirma en recepción.</p>`
   :COMIDA.concat('piscina','deporte','servicio','diversion','tienda').includes(l.cat)?'<p class="nota">El hotel no publica el horario de este lugar.</p>':''}
  ${l.carta?`<details><summary>Ver la carta</summary>${l.carta.map(([t,p])=>`<p><b>${esc(t)}</b><br>${p.map(esc).join('<br>')}</p>`).join('')}<p class="fte">Tomada de la carta impresa. Puede contener nueces, salsas y otros alérgenos: consulta al personal.</p></details>`:''}
  <h3>Actividades de hoy aquí</h3>${ev.length?ev.map(e=>filaEv(e)).join(''):'<p class="nota">No hay actividades cargadas para hoy en este lugar.</p>'}`,{id:'lugar'});
  mapa.sel=id;dibujar();
  if(o.volar!==false)mapa.volar(ed?ed.x:l.x,ed?ed.y:l.y,Math.max(1.5,Math.min(2.4,mapa.s)));else mapa.agrupar(),mapa.pintar();
}
const nomEd=h=>{const b=D.bloques.find(b=>b.ref===h.bloque),n=D.edificios.filter(e=>e.bloque===h.bloque).length;return b?b.nombre+(n>1?`, ${edif(h.edificio)?.n}.º edificio`:''):''};
function verMia(){
  const h=E.hab();if(!h)return formHab();if(est.vista!=='mapa')ir('mapa',true);
  if(est.ruta){est.ruta=null;document.body.classList.remove('enruta')}est.formHab=null;est.edifSel=null;
  hoja(`<div class="cab c-mia"><span class="gi">${ico('casa')}</span><div><h2>Nuestra habitación</h2><p class="sub">${h.numero?`Habitación ${esc(h.numero)}. `:''}${esc(nomEd(h))}${h.piso?`, piso ${h.piso}`:''}</p></div></div>
  <p class="nota">${h.movida?'Ajustaste esta posición a mano.':'El marcador señala el edificio, no la puerta exacta. Mantén presionado el mapa para corregirlo.'}</p>
  <div class="dos"><button class="bt pri" data-a="desdeCasa">${ico('ruta')}Ir a un lugar</button><button class="bt" data-a="configHab">${ico('editar')}Cambiar</button></div>
  <p class="fte">Este dato vive solo en este teléfono.</p>`,{id:'mia'});
  mapa.sel=null;dibujar();mapa.volar(h.x,h.y,1.9);
}

// ---------- mi habitación
function bienvenida(){ls.set('visto',1);formHab(null,true)}
function formHab(edId,nuevo){
  const h=E.hab();if(est.vista!=='mapa')ir('mapa',true);if(est.ruta){est.ruta=null;document.body.classList.remove('enruta')}
  est.formHab={bloque:edId?edif(edId).bloque:h?.bloque||null,edificio:edId||h?.edificio||null,numero:edId&&edif(edId).bloque!==h?.bloque?'':h?.numero||''};
  hoja(`<h2>${nuevo?'¡Bienvenidos! ¿Cuál es su habitación?':'Mi habitación'}</h2><p class="sub">La guía resaltará su edificio y calculará las rutas desde allí.</p>
  <label class="camp">Número de habitación<input id="numHab" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="4 cifras" value="${esc(est.formHab.numero)}"></label><div id="infoHab"></div>
  <div class="dos fija"><button class="bt pri" data-a="guardarHab" id="btG">${ico('ok')}Guardar</button>${h?`<button class="bt" data-a="borrarHab">${ico('borrar')}Quitar</button>`:`<button class="bt" data-a="cerrarHoja">Ahora no</button>`}</div>
  <p class="fte">Se guarda solo en este teléfono. No se envía ni se publica.</p>`,{id:'hab',sinFoco:true});
  $('#numHab').addEventListener('input',e=>{e.target.value=e.target.value.replace(/\D/g,'');leerNum(e.target.value)});leerNum(est.formHab.numero,true);
}
function leerNum(v,ini){
  const F=est.formHab,r=habitacion(v,D.bloques);F.numero=r?v:'';F.piso=r?.piso||null;
  if(r&&(F.bloque!==r.bloque.ref||!ini)){
    F.bloque=r.bloque.ref;const L=D.edificios.filter(e=>e.bloque===F.bloque);
    F.edificio=L.length===1?L[0].id:r.bloque.numeracionSupuesta?L[Math.min(L.length-1,Math.floor((r.orden-1)/r.bloque.hasta*L.length))].id:null;F.sugerido=L.length>1&&!!F.edificio;
  }else if(v.length===4&&!r){F.bloque=null;F.edificio=null}
  pintaHab(v);
}
function elegirEd(id){est.formHab.edificio=id;est.formHab.sugerido=false;pintaHab($('#numHab').value)}
function pintaHab(v){
  const F=est.formHab,b=D.bloques.find(b=>b.ref===F.bloque),L=D.edificios.filter(e=>e.bloque===F.bloque);
  $('#infoHab').innerHTML=v.length===4&&!F.numero?'<p class="nota mal">Ese número no aparece en la leyenda del plano. Revísalo.</p>':
  b?`<p class="nota"><b>${esc(b.nombre)}</b>${F.piso?`, piso ${F.piso}`:''}</p>${L.length>1?`<p class="lab" id="lE">¿Qué edificio es? El 1.º se cuenta ${esc(b.orden)}.</p><div class="op siete" role="group" aria-labelledby="lE">${L.map(e=>`<button type="button" class="${e.id===F.edificio?'on':''}" data-a="elegirEd" data-id="${e.id}" aria-pressed="${e.id===F.edificio}">${e.n}.º</button>`).join('')}</div>${F.sugerido?`<p class="nota">Sugerimos este edificio porque suponemos que los números crecen ${esc(b.orden)}. Cámbialo si no es el suyo.</p>`:''}`:''}`:'<p class="nota">También puedes tocar tu edificio en el mapa y elegir «Me hospedo aquí».</p>';
  $('#btG').disabled=!F.edificio;est.edifSel=F.edificio||'-';padBase();dibujar();
  if(L.length){if(F.edificio){const e=edif(F.edificio);mapa.volar(e.x,e.y,Math.min(1.6,Math.max(1.1,mapa.s)),500)}else{const x=L.map(e=>e.x),y=L.map(e=>e.y);mapa.encajar([Math.min(...x)-40,Math.min(...y)-30,Math.max(...x)+40,Math.max(...y)+30],500,1.6)}}
}

// ---------- rutas
const nomDe=o=>!o?'Elegir inicio':o.tipo==='yo'?'Donde estás ahora':o.tipo==='hab'?'Nuestra habitación':o.tipo==='lugar'?porId[o.id].nombre:o.nombre||'Punto del mapa';
function extremo(o){
  if(o.tipo==='lugar')return{accesos:porId[o.id].accesos};if(o.tipo==='punto')return{x:o.x,y:o.y};if(o.tipo==='yo')return{x:est.yo.x,y:est.yo.y};
  const h=E.hab(),e=h.movida?edEn(h.x,h.y):edif(h.edificio);return e?{accesos:e.accesos}:{x:h.x,y:h.y};
}
const xy=o=>o.tipo==='lugar'?porId[o.id]:o.tipo==='hab'?E.hab():o.tipo==='yo'?est.yo:o;
function como(a,de){
  de??=est.yo?{tipo:'yo'}:est.partida?.tipo==='hab'&&!E.hab()?null:est.partida||(E.hab()?{tipo:'hab'}:null);
  est.ruta={de,a,r:null};document.body.classList.add('enruta');if(est.vista!=='mapa')ir('mapa',true);verRuta(true);
}
function verRuta(vuela){
  const R=est.ruta,{de,a}=R;let m='',lista='';R.r=null;const igual=de&&de.tipo===a.tipo&&(de.id===a.id&&de.tipo!=='punto');
  if(!de)m='<p class="nota">Elige desde dónde sales y dibujamos el recorrido.</p>';
  else if(igual)m='<p class="nota">El inicio y el destino son el mismo lugar.</p>';
  else{
    const e=extremo(de),z=extremo(a),r=red.calcular(e,z,E.aj().claros);
    if(!r)m=`<div class="av ojo">${ico('alerta')}<div><b>Solo mostramos el destino</b><p>El plano no permite trazar un camino continuo hasta allí. Sigue la señalización o pregunta en recepción.</p></div></div>`;
    else if(!r.tramos.length)m='<p class="nota">En el plano, los dos lugares comparten el mismo acceso. Ya están juntos.</p>';
    else{
      R.r=r;const am=r.tramos.filter(t=>t.s==='ambiguo'),hu=r.tramos.filter(t=>t.s==='hueco'),pl=r.tramos.some(t=>t.t==='playa');
      m=!am.length&&!hu.length?`<div class="av">${ico('ruta')}<div><b>Todo el trayecto sigue caminos dibujados en el plano</b></div></div>`
      :`<div class="av ojo">${ico('alerta')}<div><b>${[hu.length&&(hu.length>1?`${hu.length} pasos sin camino en el plano`:'1 paso sin camino en el plano'),am.length&&(am.length>1?`${am.length} tramos sin confirmar`:'1 tramo sin confirmar')].filter(Boolean).join(' y ')}</b><p>La línea ${hu.length&&am.length?'punteada o discontinua':hu.length?'punteada':'discontinua'} marca dónde debes guiarte por la señalización.</p></div></div>`;
      if(pl)m+='<p class="nota">Parte del recorrido va por la playa. Ten cuidado con la marea alta. De noche, pregunta en recepción por un camino iluminado.</p>';
      if(z.accesos&&a.tipo==='lugar'&&!porId[a.id].puerta||z.salto>14)m+='<p class="nota">El plano no dibuja sendero hasta la puerta: la línea termina en el camino más cercano.</p>';
      if(e.salto>14||de.tipo==='lugar'&&!porId[de.id].puerta)m+='<p class="nota">La línea empieza en el camino más cercano al punto de partida.</p>';
      const du=[...hu,...am];if(du.length)lista=`<details><summary>Revisar tramos dudosos (${du.length})</summary>${du.map(t=>`<div class="tr"><button class="tx" data-a="verTramo" data-id="${t.id}">${ico('ubicar')}<span>${esc(t.nota||'Tramo incompleto en el plano')}</span></button><div><button class="mini" data-a="tramo" data-id="${t.id}" data-e="ok">Sí se pasa</button><button class="mini" data-a="tramo" data-id="${t.id}" data-e="no">No se pasa</button></div></div>`).join('')}</details>`;
    }
  }
  hoja(`<h2 class="t2">Cómo llegar</h2><div class="od"><div><button data-a="elegirDe"><small>Desde</small><b>${esc(nomDe(de))}</b></button><button data-a="elegirA"><small>Hasta</small><b>${esc(nomDe(a))}</b></button></div><button class="red sua" data-a="invertir" aria-label="Invertir ruta" ${de?'':'disabled'}>${ico('invertir')}</button></div>
  ${m}${lista}<p class="fte">Trazado según el plano, sin comprobar en el terreno. No mostramos distancias ni tiempos porque el plano no tiene escala.</p>`,{id:'ruta',clase:'ruta'});
  mapa.sel=a.tipo==='lugar'?a.id:null;dibujar();mapa.agrupar();
  if(vuela){
    const P=R.r?R.r.tramos.flatMap(t=>t.pts):[];P.push([xy(a).x,xy(a).y]);if(de&&R.r)P.push([xy(de).x,xy(de).y]);const X=P.map(p=>p[0]),Y=P.map(p=>p[1]);
    P.length>1?mapa.encajar([Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)],800,2.2,44):mapa.volar(X[0],Y[0],1.9);
  }else mapa.pintar();
}
function corregir(id,e){const c=red.corr;e?c.estado[id]=e:delete c.estado[id];ls.set('senderos',c)}
function modoAviso(t,b=''){const e=$('#avisoModo');e.hidden=!t;e.innerHTML=t?`<span>${t}</span><div>${b}<button class="mini" data-a="salirModo">Listo</button></div>`:'';document.body.classList.toggle('enmodo',!!t)}
function salirModo(){const m=est.modo;est.modo=null;modoAviso('');mapa.rapido=false;dibujar();padBase();if(m?.t==='elegir'&&m.volver)verRuta(true)}
function modoRed(){if(!hj.hidden)cerrarHoja();ir('mapa',true);est.modo={t:'red'};mapa.rapido=true;marcarAtras();modoAviso('Toca un camino para confirmarlo o bloquearlo.',`<button class="mini" data-a="dibujarTramo">Dibujar camino</button>`);padBase();dibujar();toast('Turquesa: claro. Naranja: dudoso. Rojo: sin camino en el plano.')}
function tocarRed(x,y){
  const M=est.modo;
  if(M.pts){
    const n=red.nodoCercano(x,y,26/mapa.s),p=n?[...n.p]:[Math.round(x),Math.round(y)];if(!M.pts.length&&!n)return toast('Empieza sobre uno de los puntos del camino');
    if(!M.pts.length)M.a=n.k;M.pts.push(p);
    if(n&&M.pts.length>1&&n.k!==M.a){const u={id:'u'+Date.now(),a:M.a,b:n.k,pts:M.pts};red.corr.propios.push(u);ls.set('senderos',red.corr);M.pts=[];M.a=null;toast('Camino guardado en este teléfono')}
    return dibujar();
  }
  const c=red.cercano(x,y,red.tramos().map(t=>({...t,s:'visible',r:t.s})));if(!c||c.d*mapa.s>26)return;
  const t=c.t;hoja(`<h2>${t.propio?'Camino dibujado por ti':{visible:'Camino claro en el plano',ambiguo:'Tramo dudoso',hueco:'Sin camino en el plano',bloqueado:'Camino bloqueado por ti'}[t.confirmado?'visible':t.r]}</h2><p>${esc(t.confirmado?'Lo confirmaste tú.':t.nota||'El plano lo dibuja completo.')}</p><div class="pila">${t.propio?`<button class="bt" data-a="borrarTramo" data-id="${t.id}">${ico('borrar')}Borrar este camino</button>`:`<button class="bt pri" data-a="tramo" data-id="${t.id}" data-e="ok">${ico('ok')}Sí se puede pasar</button><button class="bt" data-a="tramo" data-id="${t.id}" data-e="no">${ico('cerrar')}No se puede pasar</button>${red.corr.estado[t.id]?`<button class="bt lin" data-a="tramo" data-id="${t.id}" data-e="">Volver a lo que dice el plano</button>`:''}`}</div>`,{id:'tramo'});
  mapa.trazo(mapa.G.innerHTML+`<path class="foco" d="${camino(t.pts)}"/>`);
}

// ---------- dónde estoy y qué hacer
const ptsGps=()=>{const m=ls.get('gps',[]);return m.length>=2&&gps.ajuste(m)?m:[...(GB.pts||[]),...m]};
const cercaDe=(x,y)=>{const c=D.lugares.filter(l=>l.cat!=='encuentro').map(l=>[Math.hypot(l.x-x,l.y-y),l]).sort((a,b)=>a[0]-b[0])[0];return c[0]<8?'En '+c[1].nombre:'Cerca de '+c[1].nombre};
function ponerYo(y,vuela){
  const antes=est.yo;est.yo=y;if(y.modo==='mano')ls.set('yo',{...y,t:Date.now()});
  if(antes&&mapa.items.some(i=>i.id==='yo')){mapa.moverItem('yo',y.x,y.y);dibujar()}else pines();
  if(est.ruta?.de?.tipo==='yo'&&(!est.yoRuta||Math.hypot(est.yoRuta.x-y.x,est.yoRuta.y-y.y)>30)&&!est.modo&&bus.hidden){est.yoRuta=y;verRuta(false)}
  est.yo.t=Date.now();avisarPos();
  if(vuela)mapa.volar(y.x,y.y,Math.max(1.5,Math.min(2.4,mapa.s)));
}
let vigia=null,avisado=0;
function seguir(vuela){
  if(!navigator.geolocation)return toast('Este teléfono no comparte su ubicación con el navegador');
  if(vigia!=null){if(vuela&&est.yo)ponerYo(est.yo,true);return}
  let v=vuela;ls.set('gpsOn',true);
  vigia=navigator.geolocation.watchPosition(p=>{
    const a=gps.ajuste(ptsGps());if(!a)return;const q=a.aPlano(p.coords.latitude,p.coords.longitude);
    if(q.x<180||q.x>2010||q.y<-20||q.y>1530){if(!avisado++)toast('Parece que estás fuera del hotel. Puedes marcar tu lugar a mano.');return}
    ponerYo({x:Math.round(q.x),y:Math.round(q.y),r:Math.round(Math.min(260,Math.max(p.coords.accuracy,a.error)*a.escala)),modo:'gps'},v);if(v){v=false;comparte()?verFamilia():queHacer()}
  },e=>{if(e.code===1){pararGps();toast('No diste permiso de ubicación. Puedes marcar tu lugar a mano.');if(vuela)marcarYo()}else if(e.code===3&&!est.yo)toast('Buscando señal de GPS. También puedes marcar tu lugar a mano.')},{enableHighAccuracy:true,maximumAge:4000,timeout:25000});
}
function pararGps(){if(vigia!=null)navigator.geolocation.clearWatch(vigia);vigia=null;ls.del('gpsOn')}
function dondeEstoy(){
  if(est.modo)salirModo();if(gps.ajuste(ptsGps()))return seguir(true);
  if(est.yo)return queHacer();marcarYo();
}
function marcarYo(){
  if(est.vista!=='mapa')ir('mapa',true);const n=ls.get('gps',[]).length;
  hoja(`<h2>¿Dónde estás ahora?</h2><p>Márcalo y te decimos a dónde puedes ir.</p><div class="pila"><button class="bt pri" data-a="yoMapa">${ico('ubicar')}Tocar mi punto en el mapa</button><button class="bt" data-a="yoLugar">${ico('buscar')}Elegir un lugar de la lista</button></div>
  ${gps.ajuste(ptsGps())?'':`<div class="av">${ico('yo')}<div><b>Activar el GPS: ${n?'falta 1 lugar':'marca 2 lugares'}</b><p>Al marcar, acepta el permiso de ubicación. ${n?'Hazlo ahora en un lugar lejos del primero':'Hazlo en dos lugares alejados, por ejemplo la piscina principal y la piscina Oliva'}. Después el punto azul se moverá solo.</p></div></div>`}<p class="fte">Tu ubicación no sale de este teléfono.</p>`,{id:'yo'});
}
function fijarYo(p){
  const q=xy(p);pararGps();ponerYo({x:q.x,y:q.y,modo:'mano'},true);comparte()?verFamilia():queHacer();
  if(p.tipo==='hab'||!navigator.geolocation||gps.ajuste(ptsGps()))return;
  navigator.geolocation.getCurrentPosition(g=>{
    if(g.coords.accuracy>35)return toast('La señal de GPS es débil aquí. Marca otra vez en un lugar abierto.');
    const N={x:q.x,y:q.y,lat:g.coords.latitude,lon:g.coords.longitude,acc:Math.round(g.coords.accuracy)},L=[...ls.get('gps',[]).filter(o=>gps.metros(o,N)>40),N].slice(-6),a=gps.ajuste(L);
    if(a){ls.set('gps',L);toast('GPS activado: el punto azul te seguirá');seguir(false)}
    else if(L.length>1){ls.set('gps',[N]);toast(gps.metros(L[0],N)<gps.BASE?'Los dos lugares están muy cerca. Marca otro más lejos.':'Los puntos no coinciden con el plano. Marca otro lugar para corregirlo.')}
    else{ls.set('gps',L);toast('Primer lugar guardado. Marca otro más lejos para activar el GPS.')}
  },()=>{},{enableHighAccuracy:true,timeout:20000,maximumAge:0});
}
function mejorSede(e){ // la sede con el camino más claro y corto desde donde estás
  const S=sedes(e);if(S.length<2)return S[0];const o=est.yo?{x:est.yo.x,y:est.yo.y}:E.hab()?extremo({tipo:'hab'}):null;if(!o)return S[0];
  return S.map(i=>[red.calcular({...o},{accesos:porId[i].accesos},E.aj().claros)?.costo??1e9,i]).sort((a,b)=>a[0]-b[0])[0][1];
}
function queHacer(){
  if(est.vista!=='mapa')ir('mapa',true);if(est.ruta){est.ruta=null;document.body.classList.remove('enruta')}est.formHab=null;est.edifSel=null;mapa.sel=null;
  const n=ahora(),T=todos(),ord=l=>[...l].sort((a,b)=>(a.servicio?1:0)-(b.servicio?1:0)),A=ord(enCurso(T,n)),P=proximos(T,n,24).filter(e=>e.f===n.fecha||!e.servicio&&e.f===sumaDias(n.fecha,1)&&e.i<300),hay=delDia(T,n.fecha).some(e=>!e.servicio);
  const f=(e,t)=>{const V=!e.servicio&&sedes(e).length>1?sedes(e):null,s=mejorSede(e);if(V)return`<article class="op2 var"><div><h4>${esc(e.titulo)}</h4><p class="mar">${t}</p><p>${esc(sede(e))}</p>${e.nota?`<p>${esc(e.nota)}</p>`:''}</div><div class="dos">${V.map(i=>`<button class="bt pri" data-a="como" data-id="${i}">${ico('ruta')}${esc(CORTO[i]||porId[i].nombre)}</button>`).join('')}</div></article>`;return`<article class="op2"><div><h4>${esc(e.titulo)}</h4><p class="mar">${t}</p><p>${s?esc(porId[s].nombre):esc(e.lugarTexto||'Lugar por confirmar')}${e.reserva?' <i class="res">Con reserva</i>':''}</p></div>${s?`<button class="bt pri" data-a="como" data-id="${s}">${ico('ruta')}Llévame</button>`:''}</article>`};
  hoja(`<h2>¿A dónde vamos?</h2><div class="aqui"><span>${ico('yo')}</span><p>${est.yo?`<b>${esc(cercaDe(est.yo.x,est.yo.y))}</b><small>${est.yo.modo==='gps'?'Tu posición aproximada por GPS':'Lo marcaste tú'}</small>`:`<b>No sabemos dónde estás</b><small>${E.hab()?'Las rutas saldrán de tu habitación':'Marca tu lugar para trazar la ruta'}</small>`}</p><button class="mini" data-a="marcarYo">${est.yo?'Cambiar':'Marcar'}</button></div>
  ${A.length?`<h3>Ahora mismo</h3>${A.map(e=>f(e,e.queda!=null?`Hasta las ${hora(e.z)}`:`Empezó a las ${hora(e.i)}`)).join('')}`:''}
  ${P.length?`<h3>Más tarde hoy</h3>${P.map(e=>f(e,`A las ${hora(e.i)}, en ${falta(e.en)}`)).join('')}`:''}
  ${hay?'':`<p class="nota">Solo ves comidas y bares: todavía no se carga el programa de actividades de hoy.</p>`}<button class="bt lin" data-a="ir" data-v="agenda">${ico('agenda')}Ver la agenda completa</button>`,{id:'que'});
  dibujar();mapa.agrupar();mapa.pintar();
}
// ---------- compartir actividades
const b64=o=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');
const raiz=()=>location.origin+location.pathname;
async function compartir(texto,url){
  if(navigator.share){try{await navigator.share({title:'Salinitas Explorer',text:texto,url});return}catch(e){if(e.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(texto+'\n'+url);toast('Texto copiado: pégalo en WhatsApp')}catch{hoja(`<h2>Texto para compartir</h2><textarea rows="9" readonly>${esc(texto+'\n'+url)}</textarea>`,{clase:'alta'})}
}
function leerEvento(){ // #evento=... : actividad enviada por la familia; no pasa por ningún servidor
  const c=/^#evento=([\w-]{10,4000})$/.exec(location.hash)?.[1];if(!c)return null;history.replaceState(history.state,'',location.pathname+location.search);
  try{const j=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(c.replace(/-/g,'+').replace(/_/g,'/')),x=>x.charCodeAt(0)))),v=validar([j],D.lugares).bien;if(v.length)return v}catch{}
  toast('Ese link de actividad está incompleto. Pide que te lo envíen otra vez.');return null;
}
function verInvitacion(v){est.imp=v;est.dia=v[0].fecha;if(est.vista!=='mapa')ir('mapa',true);
  hoja(`<h2>Te invitaron a esta actividad</h2>${v.map(e=>filaEv(e,{fijo:1,extra:e.fecha?fechaLarga(e.fecha):'Todos los días'})).join('')}<div class="dos"><button class="bt pri" data-a="aceptarEv">${ico('ok')}Agregar a mi agenda</button><button class="bt" data-a="cerrarHoja">Ahora no</button></div><p class="fte">Se guarda solo en este teléfono.</p>`,{id:'inv'})}

// ---------- familia
let fam=null,ultPos=0,espera=0;
const EMO=n=>`<span class="emo">${n}</span>`,hace=t=>{const m=Math.floor((Date.now()-t)/6e4);return m<1?'ahora':m<60?`hace ${m} min`:`hace ${Math.floor(m/60)} h`};
const pinG=g=>({id:'f-'+g.id,gid:g.id,nombre:g.n,corto:esc(g.n),emoji:g.e,cat:'fam',icono:'yo',x:g.x,y:g.y,prio:250,fijo:true,clase:'fam'+(Date.now()-g.t>6e5?' viejo':'')});
function leerLink(){ // #familia=CODIGO : se guarda y se quita de la barra
  const c=/^#familia=(.+)$/.exec(location.hash)?.[1];if(!c)return null;history.replaceState(history.state,'',location.pathname+location.search);
  if(!codigoValido(c)){toast('Ese link familiar está incompleto. Pide que te lo envíen otra vez.');return null}
  const f=E.fam();if(f?.codigo!==c)ls.set('familia',{codigo:c,id:azar(9),nombre:f?.nombre||'',emoji:f?.emoji||'',hasta:0});return c;
}
const finDia=()=>{const n=ahora();return Date.now()+((n.min<240?240:1680)-n.min)*6e4}; // próxima 4 a.m.
const comparte=()=>(E.fam()?.hasta||0)>Date.now();
function conectar(){const f=E.fam();if(!f||!window.isSecureContext||fam?.codigo===f.codigo)return;fam?.cerrar();fam=new Familia(f.codigo,f.id,t=>{
  if(t==='hola')return setTimeout(()=>avisarPos(true),300+Math.random()*1200);
  if(t==='red')avisarPos(true);if(t==='gente'||t==='tiempo')pintaGente();if(est.hoja==='familia'&&!hjC.contains(document.activeElement?.closest?.('input')))listaFam()})}
setInterval(()=>avisarPos(true),30000);
function avisarPos(ya){
  if(!fam||!est.yo||!comparte())return;const q=Date.now()-ultPos,min=ya?1500:7000;clearTimeout(espera);
  if(q<min){espera=setTimeout(()=>avisarPos(true),min-q);return}
  const f=E.fam();ultPos=Date.now();fam.enviar({k:'pos',n:f.nombre,e:f.emoji,x:est.yo.x,y:est.yo.y,t:est.yo.t||Date.now(),g:est.yo.modo==='gps'?1:0});
}
function pintaGente(){
  const G=new Map([...fam.gente].map(([k,g])=>['f-'+k,g])),hay=mapa.items.filter(i=>i.cat==='fam');
  if(hay.length!==G.size||hay.some(i=>{const g=G.get(i.id);return!g||g.n!==i.nombre||g.e!==i.emoji||(Date.now()-g.t>6e5)!==i.clase.includes('viejo')}))pines();else for(const i of hay){const g=G.get(i.id);if(g.x!==i.x||g.y!==i.y)mapa.moverItem(i.id,g.x,g.y)}
}
const linkFam=()=>location.origin+location.pathname+'#familia='+E.fam().codigo;
function verFamilia(){
  if(est.vista!=='mapa')ir('mapa',true);if(est.ruta){est.ruta=null;document.body.classList.remove('enruta')}est.formHab=null;est.edifSel=null;mapa.sel=null;const f=E.fam();
  if(!f)return hoja(`<h2>Verse en el mapa</h2><p>Crea un link para tu familia. Cada quien pone su nombre y un emoji, y aparece en el mapa.</p><button class="bt pri" data-a="crearFam">${ico('familia')}Crear link familiar</button><p class="fte">Quien solo tenga el link normal de la guía no verá a nadie.</p>`,{id:'familia0'});
  const c=comparte();
  hoja(`<h2>Familia en el mapa</h2><div id="gente"></div>${c?`<div class="aqui">${EMO(f.emoji)}<p><b>${esc(f.nombre)}, te están viendo</b><small id="miEst"></small></p><button class="mini" data-a="pararFam">Dejar de compartir</button></div><button class="bt" data-a="marcarYo">${ico('yo')}Cambiar mi lugar</button>`
  :`<label class="camp">Tu nombre<input id="nomF" maxlength="14" autocomplete="off" value="${esc(f.nombre)}"></label><div><p class="lab" id="lF">Tu emoji</p><div class="emos" role="group" aria-labelledby="lF">${EMOJIS.map(e=>`<button type="button" data-a="emoji" data-e="${e}" class="${e===f.emoji?'on':''}" aria-pressed="${e===f.emoji}">${e}</button>`).join('')}</div></div><button class="bt pri" data-a="compartirFam">${ico('yo')}Compartir mi ubicación</button>`}
  <button class="bt" data-a="enviarFam">${ico('exportar')}Enviar link familiar</button>
  <p class="fte">Quien tenga el link familiar puede ver a los que comparten. Se comparte solo con la guía abierta en pantalla y se apaga a las 4 a.m. Viaja cifrado por un servicio público gratuito que puede fallar: no lo uses para emergencias.</p>
  <button class="bt lin" data-a="salirFam">Salir de este grupo</button>`,{id:'familia',sinFoco:!c});listaFam();dibujar();
}
function listaFam(){
  const G=[...(fam?.gente.values()||[])].sort((a,b)=>a.n.localeCompare(b.n)),e=$('#gente');if(!e)return;
  e.innerHTML=G.map(g=>`<div class="favf"><button class="fila" data-a="persona" data-id="${g.id}">${EMO(g.e)}<span><b>${esc(g.n)}</b><small>${esc(cercaDe(g.x,g.y))}, ${hace(g.t)}</small></span></button><button class="red" data-a="irPersona" data-id="${g.id}" aria-label="Cómo llegar a ${esc(g.n)}">${ico('ruta')}</button></div>`).join('')||`<p class="nota">${!window.isSecureContext?'Esta función necesita abrir la guía desde su dirección https.':fam?.conectada?'Nadie más está compartiendo ahora.':'Conectando… necesita internet.'}</p>`;
  const m=$('#miEst');if(m)m.textContent=!est.yo?'Falta marcar tu lugar':!fam?.conectada?'Sin conexión: se enviará al volver internet':cercaDe(est.yo.x,est.yo.y);
}
function verPersona(id){
  const g=fam?.gente.get(id);if(!g)return toast('Ya no está compartiendo');if(est.vista!=='mapa')ir('mapa',true);if(est.ruta){est.ruta=null;document.body.classList.remove('enruta')}
  hoja(`<div class="cab">${EMO(g.e)}<div><h2>${esc(g.n)}</h2><p class="sub">${esc(cercaDe(g.x,g.y))}</p></div></div><p class="nota">Posición de ${hace(g.t)}, ${g.gps?'aproximada por GPS':'marcada a mano'}.</p><div class="dos"><button class="bt pri" data-a="irPersona" data-id="${g.id}">${ico('ruta')}Cómo llegar</button><button class="bt" data-a="familia">${ico('familia')}Ver a todos</button></div>`,{id:'persona'});
  mapa.volar(g.x,g.y,Math.max(1.5,Math.min(2.4,mapa.s)));
}
function marcarVivos(){if(!mapa||!EV)return;const v=new Set(enCurso(todos()).filter(e=>e.id!=='bares').flatMap(sedes));for(const i of mapa.items)i.el.classList.toggle('viva',v.has(i.id))}

// ---------- accesos rápidos
const RAP=[['queHacer','agenda','¿A dónde vamos?'],['familia','familia','Familia'],['miHabitacion','casa','Mi habitación'],['lobby','campana','Lobby principal'],['f:restaurante','restaurante','Restaurantes'],['f:piscina','piscina','Piscinas'],['eventosMapa','teatro','Eventos'],['explorar','explorar','Explorar']];
function rapidos(){$('#rapidos').innerHTML=RAP.map(([a,i,t])=>`<button type="button" data-a="${a.startsWith('f:')?'filtrar':a}" ${a.startsWith('f:')?`data-c="${a.slice(2)}"`:''} class="${est.filtro===(a.startsWith('f:')?a.slice(2):a)?'on':''}">${ico(i)}${t}</button>`).join('')}
function filtrar(c,ids){
  if(!hj.hidden)cerrarHoja();if(est.vista!=='mapa')ir('mapa',true);
  if(est.filtro===c||!c){est.filtro=null;mapa.filtro=null;rapidos();mapa.agrupar();mapa.pintar();if(c)mapa.todo();return}
  est.filtro=c;mapa.filtro=ids?l=>ids.includes(l.id):l=>l.cat===c||c==='piscina'&&l.id==='49';rapidos();const L=mapa.items.filter(i=>mapa.filtro(i));if(!L.length)return;
  const X=L.map(l=>l.x),Y=L.map(l=>l.y);mapa.agrupar();L.length===1?mapa.volar(X[0],Y[0],1.8):mapa.encajar([Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)]);
}

// ---------- buscador
function abrirBuscar(o={}){
  est.bus=o;bus.hidden=false;marcarAtras();
  bus.innerHTML=`<div class="bb"><button data-a="cerrarBuscar" aria-label="Volver">${ico('atras')}</button><input id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="${o.titulo||'Lugar, comida, número o habitación'}" aria-label="Buscar"></div><div id="res"></div>`;
  $('#q').addEventListener('input',pintaRes);$('#q').addEventListener('keydown',e=>{if(e.key==='Enter')$('#res button.fila')?.click()});pintaRes();if(!o.sinTeclado)$('#q').focus();
}
function cerrarBuscar(){bus.hidden=true;bus.innerHTML='';est.bus=null}
const fila=l=>`<button class="fila c-${l.cat}" data-a="res" data-id="${l.id}"><span class="gi">${ico(l.icono)}</span><span><b>${esc(l.nombre)}</b><small>${CAT[l.cat]}</small></span><i>${esc(l.ref)}</i></button>`;
function pintaRes(){
  const q=$('#q').value.trim(),o=est.bus,R=$('#res');let s='';
  if(!q){
    if(o.elegir){if(est.yo&&!o.sinYo)s+=`<button class="fila c-yo" data-a="res" data-id="yo"><span class="gi">${ico('yo')}</span><span><b>Donde estás ahora</b></span></button>`;if(E.hab())s+=`<button class="fila c-mia" data-a="res" data-id="mia"><span class="gi">${ico('casa')}</span><span><b>Nuestra habitación</b></span></button>`;s+=`<button class="fila c-playa" data-a="res" data-id="punto"><span class="gi">${ico('ubicar')}</span><span><b>Elegir en el mapa</b><small>Toca el punto exacto</small></span></button>`}
    s+=`<h3>Buscar por tipo</h3><div class="cats">${Object.entries(CAT).map(([c,t])=>`<button class="c-${c}" data-a="catBus" data-t="${esc(t)}"><span class="gi">${ico(c)}</span>${t}</button>`).join('')}</div><h3>Los más buscados</h3>${['20','45','48','49','22','23','41','11'].map(i=>fila(porId[i])).join('')}`;
  }else{
    const h=habitacion(q,D.bloques);if(h){s+=`<p class="nota">Habitación ${esc(q)}: ${esc(h.bloque.nombre)}, piso ${h.piso}.</p>`+fila(porId[h.bloque.ref])+(o.elegir?'':`<button class="fila c-mia" data-a="numMio" data-n="${esc(q)}"><span class="gi">${ico('casa')}</span><span><b>Es mi habitación</b><small>Guardarla en este teléfono</small></span></button>`)}
    else{const L=buscar(ix,q);s=L.length?L.map(fila).join(''):`<div class="vacio">${ico('buscar')}<b>No encontramos «${esc(q)}»</b><p>Prueba con otra palabra, un número del mapa o una habitación de 4 cifras.</p></div>`}
  }
  R.innerHTML=s;R.scrollTop=0;
}

// ---------- secciones
const NAV=[['mapa','mapa','Mapa'],['agenda','agenda','Agenda'],['comida','restaurante','Comida'],['favoritos','estrella','Favoritos'],['ajustes','ajustes','Ajustes']];
function nav(){$('#nav').innerHTML=NAV.map(([v,i,t])=>`<button type="button" data-a="ir" data-v="${v}" ${est.vista===v?'aria-current="page"':''}><span>${ico(i)}</span>${t}</button>`).join('')}
function ir(v,callado){
  if(est.modo)salirModo();cerrarBuscar();if(!hj.hidden&&!callado)cerrarHoja();
  est.vista=v;document.body.dataset.vista=v;nav();vista.hidden=v==='mapa';if(v!=='mapa'){marcarAtras();verVista();vista.scrollTop=0}else if(mapa)padBase();
}
function verVista(){const y=vista.scrollTop;vista.innerHTML=({agenda:vAgenda,comida:vComida,favoritos:vFav,ajustes:vAj}[est.vista]||(()=>''))();vista.scrollTop=y}
function refrescar(){if(est.vista!=='mapa')verVista();reloj()}
let minPrev=-1;
function reloj(){
  if(!EV)return;const n=ahora(),T=todos(),p=proximos(T,n,1)[0],c=enCurso(T,n);
  const b=$('#ahora');if(p){const f=p.en-n.seg/60;const t=`<span>${ico(p.servicio?'reloj':'agenda')}</span><span><small>${c.length?`Ahora: ${esc(c[0].titulo)}${c.length>1?` y ${c.length-1} más`:''}`:'Lo que sigue'}</small><b>${esc(p.titulo)} en ${falta(Math.ceil(f))}</b></span>`;if(b._t!==t)b.innerHTML=b._t=t}b.hidden=!p;
  const k=$('#cuenta');if(k&&p){const s=Math.max(0,p.en*60-n.seg);k.textContent=[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(v=>String(v).padStart(2,'0')).join(':')}
  if(n.min!==minPrev){marcarVivos();if(minPrev>=0&&['agenda','comida'].includes(est.vista)&&!vista.contains(document.activeElement))verVista();minPrev=n.min}
}
const madrugada=(T,f)=>delDia(T.filter(e=>!e.servicio),sumaDias(f,1)).filter(e=>e.i<300).map(e=>({...e,sig:true}));
const chip=(a,k,v,t,on)=>`<button type="button" class="${on?'on':''}" data-a="${a}" data-${k}="${v}" aria-pressed="${on}">${t}</button>`;
function cinta(n){ // barra del día: mañana, tarde y noche con el sol en la hora actual
  const x=n.min/14.4,noche=n.min<330||n.min>1070;return`<div class="cinta" role="img" aria-label="Son las ${hora(n.min)}"><i class="ast${noche?' luna':''}" style="left:${Math.min(95,Math.max(3,x))}%"></i><span style="left:25%">6 a.m.</span><span style="left:50%">12 m.</span><span style="left:75%">6 p.m.</span></div>`;
}
function vAgenda(){
  const n=ahora(),f=est.dia&&est.dia>=n.fecha?est.dia:n.fecha,hoy=f===n.fecha,T=todos(),L=delDia(T,f),pasa=e=>(est.fMom==='todo'||momento(e.i)===est.fMom)&&(est.fCat==='todo'||(est.fCat==='reserva'?e.reserva:(e.categorias||[]).includes(est.fCat)));
  const viv=hoy?enCurso(T,n).filter(pasa):[],px=proximos(T,n,1)[0],hayEv=L.some(e=>!e.servicio&&e.i>=300),X=L.filter(pasa),antes=e=>!e.servicio&&e.i<300,pn=e=>(est.fMom==='todo'||est.fMom==='noche')&&(est.fCat==='todo'||(est.fCat==='reserva'?e.reserva:(e.categorias||[]).includes(est.fCat))),sec=[['Madrugada',X.filter(antes)],...[['manana','Mañana'],['tarde','Tarde'],['noche','Noche']].map(([k,t])=>[t,X.filter(e=>!antes(e)&&momento(e.i)===k)]),['Después de medianoche',madrugada(T,f).filter(pn)]].filter(s=>s[1].length),av=EV.avisos?.[f];
  const vk=new Set(viv.map(e=>e.id+e.f));
  return`<header class="vh"><h1>¿Qué hacemos hoy?</h1><p>${fechaLarga(n.fecha)}, ${hora(n.min)}</p>${cinta(n)}</header><div class="vc">
  ${px?`<div class="sig"><div><small>Lo que sigue</small><b>${esc(px.titulo)}</b><p>${hora(px.i)}${px.f!==n.fecha?`, ${diaCorto(px.f)}`:''}<br>${esc(sede(px))}</p></div><time id="cuenta" aria-label="Cuenta regresiva">--:--:--</time></div>`:''}
  <div class="dias" role="group" aria-label="Día">${[...Array(7)].map((_,i)=>{const d=sumaDias(n.fecha,i);return`<button type="button" class="${d===f?'on':''}" data-a="dia" data-d="${d}" aria-pressed="${d===f}"><small>${i?diaCorto(d):'hoy'}</small><b>${+d.slice(8)}</b></button>`}).join('')}</div>
  <div class="chips" role="group" aria-label="Momento del día">${[['todo','Todo el día'],['manana','Mañana'],['tarde','Tarde'],['noche','Noche']].map(([k,t])=>chip('fMom','k',k,t,est.fMom===k)).join('')}</div>
  <div class="chips" role="group" aria-label="Tipo de actividad">${[['todo','Todo'],['show','Espectáculos'],['ninos','Niños'],['familia','Familia'],['deporte','Deportes'],['adultos','Adultos'],['comida','Comida'],['reserva','Con reserva']].map(([k,t])=>chip('fCat','k',k,t,est.fCat===k)).join('')}</div>
  ${viv.length?`<h3 class="sv">Ahora mismo</h3>${viv.map(e=>filaEv(e,{vivo:1,extra:e.queda!=null?`Termina en ${falta(e.queda)}`:`Empezó a las ${hora(e.i)}`})).join('')}`:''}
  ${av?`<div class="aviso">${ico('agenda')}<div><b>Sobre este día</b><p>${esc(av)}</p></div></div>`:''}${hayEv?'':`<div class="aviso">${ico('agenda')}<div><b>Falta el programa de actividades ${hoy?'de hoy':'de ese día'}</b><p>Decameron no publica en internet las horas de juegos ni espectáculos. Toma una foto del programa impreso del hotel, envíasela a Claude y pide el archivo para importar aquí. También puedes agregar cada actividad a mano.</p></div></div>`}
  ${sec.map(([t,l])=>{const r=l.filter(e=>!vk.has(e.id+e.f));return r.length?`<h3>${t}</h3>${r.map(e=>{const z=hoy&&!e.sig&&(e.z??e.i+30)<=n.min,en=e.i+(e.sig?1440:0)-n.min;return filaEv(e,{extra:hoy&&en>0?`Empieza en ${falta(en)}`:z?'Ya terminó':''}).replace('class="ev',`class="${z?'fue ':''}ev`)}).join('')}`:''}).join('')||(viv.length?'':'<div class="vacio"><b>Nada con ese filtro</b><p>Prueba con otro momento u otro tipo.</p></div>')}
  <h3>Actualizar la agenda</h3><div class="pila"><button class="bt pri" data-a="nuevoEv">${ico('mas')}Agregar actividad</button><button class="bt" data-a="importar">${ico('importar')}Importar agenda</button><button class="bt" data-a="exportar">${ico('exportar')}Exportar agenda</button><button class="bt" data-a="compDia">${ico('compartir')}Compartir las actividades del día</button><button class="bt" data-a="copiarPed">${ico('copiar')}Copiar texto para enviar con la foto</button></div>
  <p class="fte">Horarios de comida, bares y discoteca: Decameron, consultados el ${fechaLarga(EV.actualizado)}. Hora de El Salvador.</p></div>`;
}
function vComida(){
  const n=ahora(),T=EV.servicios,ab=enCurso(T,n),S=id=>T.filter(e=>e.lugares.includes(id)),tar=id=>{const l=porId[id],A=ab.find(e=>e.lugares.includes(id)),P=proximos(S(id),n,1)[0],bar=l.cat==='bar';
   return`<button class="com c-${l.cat}" data-a="lugar" data-id="${id}"><span class="gi">${ico(l.icono)}</span><span class="ct"><b>${esc(l.nombre)}</b><small>${esc(l.desc)}</small><span class="et">${A?`<i class="ab">${bar?'En horario de bares':`${esc(A.titulo.replace(/ bufé| en rest.*/,''))} hasta ${hora(A.fin)}`}</i>`:P?`<i>Abre a las ${hora(P.i)}${P.f!==n.fecha?' de mañana':''}</i>`:'<i>Horario sin publicar</i>'}${S(id).some(e=>e.reserva)?'<i class="res">Con reserva</i>':''}</span></span></button>`};
  return`<header class="vh"><h1>Comida y bebida</h1><p>Son las ${hora(n.min)}</p>${cinta(n)}</header><div class="vc">
  <h3>Bufé, sin reserva</h3>${['45','34'].map(tar).join('')}<h3>Especialidades para la cena</h3>${['3','9','35','52'].map(tar).join('')}
  <div class="aviso">${ico('agenda')}<div><b>Cómo reservar la cena</b><p>Con la app de Decameron o escaneando los códigos QR que hay en el hotel. Pregunta en el lobby si hay cupo para esa noche.</p></div></div>
  <h3>Bares, café y helados</h3>${['43','44','4','37','36'].map(tar).join('')}<p class="nota">Los bares comparten un horario general. Cada día abren uno o más según la operación del hotel.</p>
  <h3>Horario del día</h3><ul class="hor tar">${T.filter(e=>e.categorias.includes('comida')||e.id==='bares').map(e=>`<li class="${ab.some(a=>a.id===e.id)?'on':''}"><span>${esc(e.titulo)}</span><b>${rango(e)}</b></li>`).join('')}</ul>
  <p class="fte">Publicado por Decameron, consultado el ${fechaLarga(EV.actualizado)}. Puede cambiar: confirma en recepción.</p></div>`;
}
function vFav(){
  const F=E.favs().filter(i=>porId[i]);
  return`<header class="vh"><h1>Favoritos</h1><p>${F.length?`${F.length} ${F.length>1?'lugares guardados':'lugar guardado'}`:'Tus lugares preferidos'}</p></header><div class="vc">${F.length?F.map(i=>{const l=porId[i];return`<div class="favf"><button class="fila c-${l.cat}" data-a="lugar" data-id="${i}"><span class="gi">${ico(l.icono)}</span><span><b>${esc(l.nombre)}</b><small>${CAT[l.cat]}</small></span></button><button class="red" data-a="como" data-id="${i}" aria-label="Cómo llegar a ${esc(l.nombre)}">${ico('ruta')}</button><button class="red sua" data-a="fav" data-id="${i}" aria-label="Quitar ${esc(l.nombre)}">${ico('cerrar')}</button></div>`}).join(''):`<div class="vacio">${ico('estrella')}<b>Aún no guardas lugares</b><p>Abre un lugar en el mapa y toca la estrella para tenerlo aquí.</p><button class="bt pri" data-a="buscar">${ico('buscar')}Buscar un lugar</button></div>`}</div>`;
}
const seg=(k,v,ops)=>`<div class="op" role="group">${ops.map(([o,t])=>`<button type="button" class="${v===o?'on':''}" data-a="aj" data-k="${k}" data-v="${o}" aria-pressed="${v===o}">${t}</button>`).join('')}</div>`;
const sw=(k,v,t,d)=>`<button type="button" class="sw" role="switch" aria-checked="${v}" data-a="aj" data-k="${k}" data-v="${!v}"><span><b>${t}</b><small>${d}</small></span><i></i></button>`;
function vAj(){
  const a=E.aj(),h=E.hab(),c=red.corr,nc=Object.keys(c.estado).length+c.propios.length,ins=matchMedia('(display-mode:standalone)').matches;
  return`<header class="vh"><h1>Ajustes</h1><p>Se guardan solo en este teléfono</p></header><div class="vc">
  <h3>Mi habitación</h3><div class="caja"><p>${h?`<b>${h.numero?`Habitación ${esc(h.numero)}`:'Edificio elegido'}</b><br>${esc(nomEd(h))}${h.piso?`, piso ${h.piso}`:''}${h.movida?'. Posición ajustada a mano':''}`:'Todavía no la has configurado.'}</p><div class="dos"><button class="bt pri" data-a="configHab">${ico('casa')}${h?'Cambiar':'Configurar'}</button>${h?`<button class="bt" data-a="miHabitacion">${ico('ubicar')}Ver</button>`:''}</div>${h?'<p class="nota">Para afinar la posición, mantén presionado el punto correcto en el mapa.</p>':''}</div>
  <h3>Apariencia</h3><div class="caja">${seg('tema',a.tema,[['auto','Automático'],['claro','Claro'],['oscuro','Oscuro']])}${sw('grande',a.grande,'Letra grande','Textos y botones más fáciles de leer')}</div>
  <h3>Mi ubicación</h3><div class="caja"><p>${gps.ajuste(ptsGps())?'<b>GPS listo.</b> El punto azul muestra tu posición aproximada.':`<b>GPS sin activar.</b> Marca dónde estás en ${ls.get('gps',[]).length?'un lugar más':'dos lugares alejados del hotel'} y acepta el permiso de ubicación.`}</p><button class="bt pri" data-a="marcarYo">${ico('yo')}Marcar dónde estoy</button>${ls.get('gps',[]).length>1?`<button class="bt" data-a="bajarGps">${ico('exportar')}Guardar GPS para la familia</button><p class="nota">Sube ese gps.json a GitHub y los demás no tendrán que marcar nada.</p>`:''}${est.yo||ls.get('gps')?'<button class="bt lin" data-a="borrarGps">Borrar mi ubicación</button>':''}</div>
  <h3>Rutas</h3><div class="caja">${sw('claros',a.claros,'Solo caminos claros','Si el plano deja dudas, muestra únicamente el destino')}<button class="bt" data-a="modoRed">${ico('ruta')}Corregir caminos en el mapa</button>${nc?`<button class="bt lin" data-a="borrarCorr">Borrar mis ${nc} correcciones</button>`:''}</div>
  <h3>Aplicación</h3><div class="caja">${ins?'<p>La guía ya está instalada.</p>':instalar?`<button class="bt pri" data-a="instalar">${ico('descargar')}Instalar en este teléfono</button>`:'<p>Para instalarla en Android, abre el menú de Chrome y elige «Agregar a la pantalla principal».</p>'}<button class="bt" data-a="compApp">${ico('compartir')}Compartir la guía</button><button class="bt" data-a="actualizar">${ico('importar')}Buscar datos nuevos</button></div>
  <h3>Copia de mis datos</h3><div class="caja"><p>Sirve para pasar favoritos, actividades, habitación y caminos corregidos a otro teléfono de la familia.</p><div class="dos"><button class="bt" data-a="copiaOut">${ico('exportar')}Guardar copia</button><button class="bt" data-a="copiaIn">${ico('importar')}Abrir copia</button></div><p class="nota">La copia incluye tu número de habitación. Compártela solo con tu familia y no la subas a GitHub.</p></div>
  <h3>Acerca de</h3><div class="caja"><p><b>Guía personal e independiente.</b> No está afiliada a Decameron ni la representa. El mapa es un dibujo propio que toma como referencia la distribución del plano del complejo.</p><p class="fte">En una emergencia, contacta a recepción.</p></div></div>`;
}

// ---------- agenda: alta, importación y exportación
function formEv(e={}){
  const ops=D.lugares.filter(l=>!['encuentro','parqueo'].includes(l.cat)).sort((a,b)=>a.nombre.localeCompare(b.nombre));
  hoja(`<h2>${e.id?'Editar actividad':'Agregar actividad'}</h2><form id="fe" novalidate><label class="camp">Nombre<input name="titulo" maxlength="120" value="${esc(e.titulo)}"></label>
  <label class="camp">Día<select name="cuando"><option value="uno">Un día</option><option value="diario" ${e.id&&!e.fecha?'selected':''}>Todos los días</option></select></label><label class="camp" id="cF">Fecha<input type="date" name="fecha" value="${esc(e.fecha||est.dia||ahora().fecha)}"></label>
  <div class="dos"><label class="camp">Empieza<input type="time" name="inicio" value="${esc(e.inicio)}"></label><label class="camp">Termina (opcional)<input type="time" name="fin" value="${esc(e.fin)}"></label></div>
  <label class="camp">Lugar<select name="lugar"><option value="">Por confirmar</option>${ops.map(l=>`<option value="${l.id}" ${e.lugar===l.id?'selected':''}>${esc(l.nombre)}</option>`).join('')}</select></label>
  <fieldset><legend>Tipo</legend>${Object.entries(CATS).map(([k,t])=>`<label class="ck"><input type="checkbox" name="cat" value="${k}" ${(e.categorias||[]).includes(k)?'checked':''}>${t}</label>`).join('')}<label class="ck"><input type="checkbox" name="reserva" ${e.reserva?'checked':''}>Con reserva</label></fieldset><label class="ck"><input type="checkbox" name="privado" ${!e.id||e.privado?'checked':''}>Privado: no incluir al exportar</label>
  <label class="camp">Nota<input name="nota" maxlength="300" value="${esc(e.nota)}"></label><p id="mal" class="nota mal" role="alert"></p>
  <div class="dos"><button class="bt pri" type="submit">${ico('ok')}Guardar</button>${e.id?`<button class="bt" type="button" data-a="borrarEv" data-id="${esc(e.id)}">${ico('borrar')}Eliminar</button>`:'<button class="bt" type="button" data-a="cerrarHoja">Cancelar</button>'}</div></form>`,{id:'ev',clase:'alta',sinFoco:true});
  const F=$('#fe'),cf=()=>{$('#cF').hidden=F.cuando.value==='diario'};F.cuando.onchange=cf;cf();
  F.addEventListener('submit',v=>{
    v.preventDefault();const d=new FormData(F),{bien,mal}=validar([{id:e.id||'mio-'+Date.now(),titulo:d.get('titulo'),fecha:d.get('cuando')==='diario'?null:d.get('fecha')||'x',inicio:d.get('inicio'),fin:d.get('fin'),lugar:d.get('lugar')||null,lugarTexto:d.get('lugar')?'':e.lugarTexto,categorias:d.getAll('cat'),reserva:d.has('reserva'),privado:d.has('privado'),lugares:d.get('lugar')?null:e.lugares,nota:d.get('nota')}],D.lugares);
    if(mal.length){$('#mal').textContent='Revisa: '+mal[0].p.join(', ')+'.';return}
    ls.set('eventos',[...E.mios().filter(x=>x.id!==bien[0].id),...bien]);if(bien[0].fecha)est.dia=bien[0].fecha;cerrarHoja();refrescar();toast('Actividad guardada');
  });
}
function archivo(cb){const i=document.createElement('input');i.type='file';i.accept='.json,application/json,text/plain';i.onchange=async()=>{const f=i.files[0];if(!f)return;try{if(f.size>2e6)throw new Error('El archivo es demasiado grande.');cb(JSON.parse(await f.text()))}catch(e){toast(e instanceof SyntaxError?'Ese archivo no es un JSON válido':e.message)}};i.click()}
function bajar(nombre,o){const u=URL.createObjectURL(new Blob([JSON.stringify(o,null,1)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=nombre;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
function pegarAgenda(){
  hoja(`<h2>Importar agenda</h2><p>Elige el archivo o pega aquí el texto que te dio Claude.</p><div class="pila"><button class="bt pri" data-a="impArch">${ico('importar')}Elegir archivo</button></div><label class="camp">O pega el texto<textarea id="pega" rows="5" spellcheck="false" placeholder='{"eventos":[ … ]}'></textarea></label><button class="bt" data-a="impTexto">Revisar texto pegado</button>`,{id:'imp',clase:'alta'});
}
function revisar(j){
  const r=validar(j,D.lugares);est.imp=r.bien;
  hoja(`<h2>${r.bien.length} ${r.bien.length===1?'actividad lista':'actividades listas'}</h2>${r.mal.length?`<div class="av ojo">${ico('alerta')}<div><b>${r.mal.length} con datos incompletos, no se importarán</b><p>${r.mal.slice(0,6).map(m=>`${esc(m.titulo)}: ${m.p.join(', ')}`).join('<br>')}</p></div></div>`:''}
  ${r.bien.length?`<div class="dos"><button class="bt pri" data-a="impOk">Agregar a mi agenda</button><button class="bt" data-a="impRe">Reemplazar las mías</button></div>${r.bien.slice(0,40).map(e=>filaEv(e,{fijo:1,extra:e.fecha?fechaLarga(e.fecha):'Todos los días'})).join('')}`:''}`,{id:'imp',clase:'alta'});
}
const PEDIDO=()=>`Te envío una foto del programa de actividades del hotel. Conviértela en un archivo JSON con esta forma exacta: {"eventos":[{"titulo":"","fecha":"AAAA-MM-DD","inicio":"HH:MM","fin":"HH:MM o null","lugar":"número de la lista o null","lugarTexto":"nombre impreso si no está en la lista","categorias":["show","ninos","familia","deporte","adultos","comida"],"reserva":false,"nota":""}]}. Usa hora de 24 horas. No inventes horas ni lugares: si algo no se lee, déjalo en null y dímelo. Lugares: ${D.lugares.filter(l=>!['encuentro','parqueo','habitacion'].includes(l.cat)).map(l=>`${l.id} ${l.nombre}`).join('; ')}.`;

// ---------- acciones
const ACC={
  acercar:()=>mapa.zoom(1.6),alejar:()=>mapa.zoom(1/1.6),cerrarHoja,buscar:()=>abrirBuscar(),cerrarBuscar,ir:d=>d.v==='mapa'&&est.vista==='mapa'?(cerrarHoja(),filtrar(null),mapa.todo()):ir(d.v),
  compEv(d){const e=todos().find(e=>e.id===d.id&&!e.servicio);if(!e)return;const{id,titulo,fecha,dias,inicio,fin,lugar,lugares,lugarTexto,categorias,reserva,nota,privado}=e;
    compartir(`${titulo}\n📅 ${fecha?fechaLarga(fecha):'Todos los días'}\n🕘 ${rango(e)}\n📍 ${sede(e)}${nota?`\n${nota}`:''}\n\nAbre el link y toca «Agregar a mi agenda»:`,raiz()+'#evento='+b64({id,titulo,fecha,dias,inicio,fin,lugar,lugares,lugarTexto,categorias,reserva,nota,privado}))},
  compDia(){const n=ahora(),f=est.dia&&est.dia>=n.fecha?est.dia:n.fecha,L=[...delDia(todos(),f).filter(e=>e.i>=300),...madrugada(todos(),f)].filter(e=>!e.servicio&&!e.privado);
    compartir(L.length?`🌴 Actividades del ${fechaLarga(f)}\n\n${L.map(e=>`${rango(e)}: ${e.titulo} (${sede(e)})`).join('\n')}\n\nMapa y rutas:`:'🌴 Mapa de Salinitas, con comidas, rutas y agenda:',raiz())},
  compApp:()=>compartir('🌴 Mapa de Salinitas\n1. Escribe tu habitación.\n2. Busca arriba «piscina», «comida» o «baile».\n3. Toca el lugar y luego «Cómo llegar».\n4. «¿A dónde vamos?» muestra qué hay ahora.\n5. El botón azul de la casita te regresa al cuarto.\nÁbrelo una vez con internet y después el mapa funciona sin señal.',raiz()),
  aceptarEv(){const n=new Set(est.imp.map(e=>e.id));ls.set('eventos',[...E.mios().filter(e=>!n.has(e.id)),...est.imp]);cerrarHoja();ir('agenda');marcarVivos();toast('Agregado a tu agenda')},
  familia:()=>verFamilia(),persona:d=>verPersona(d.id),irPersona(d){const g=fam?.gente.get(d.id);if(g)como({tipo:'punto',x:g.x,y:g.y,nombre:g.n})},
  crearFam(){ls.set('familia',{codigo:azar(16),id:azar(9),nombre:'',emoji:'',hasta:0});conectar();verFamilia()},
  emoji(d){const f=E.fam();ls.set('familia',{...f,nombre:$('#nomF').value.trim(),emoji:d.e});hjC.querySelectorAll('.emos button').forEach(b=>{const o=b.dataset.e===d.e;b.classList.toggle('on',o);b.setAttribute('aria-pressed',o)})},
  compartirFam(){
    const f=E.fam(),n=$('#nomF').value.trim();if(!n){$('#nomF').focus();return toast('Escribe tu nombre')}if(!f.emoji)return toast('Elige un emoji');
    ls.set('familia',{...f,nombre:n,hasta:finDia()});conectar();if(est.yo){avisarPos(true);verFamilia();toast('Tu familia ya puede verte')}else dondeEstoy();
  },
  pararFam(){const f=E.fam();fam?.enviar({k:'adios'});ls.set('familia',{...f,hasta:0});verFamilia();toast('Dejaste de compartir')},
  async enviarFam(){const u=linkFam(),t='Míranos en el mapa de Salinitas. Pon tu nombre y un emoji:';if(navigator.share){try{await navigator.share({title:'Salinitas Explorer',text:t,url:u});return}catch(e){if(e.name==='AbortError')return}}try{await navigator.clipboard.writeText(u);toast('Link familiar copiado')}catch{toast('No se pudo copiar el link')}},
  async salirFam(){if(comparte())await fam?.enviar({k:'adios'});const x=fam;fam=null;setTimeout(()=>x?.cerrar(),400);ls.del('familia');cerrarHoja();pines();toast('Saliste del grupo')},
  queHacer:()=>queHacer(),dondeEstoy,marcarYo:()=>marcarYo(),yoLugar:()=>abrirBuscar({titulo:'¿En qué lugar estás?',elegir:fijarYo,sinYo:true}),
  yoMapa(){est.modo={t:'elegir',cb:p=>{est.modo=null;modoAviso('');fijarYo(p)}};hj.hidden=true;est.hoja=null;document.body.classList.remove('conhoja');marcarAtras();modoAviso('Toca el punto del mapa donde estás ahora.');padBase()},
  borrarGps(){pararGps();ls.del('gps');ls.del('yo');est.yo=null;pines();verVista();toast('Ubicación borrada')},
  bajarGps(){const h=E.hab();bajar('gps.json',{version:1,nota:'Puntos comunes del hotel para situar el GPS en el plano.',pts:ls.get('gps',[]).filter(p=>!edEn(p.x,p.y)&&!(h&&Math.hypot(h.x-p.x,h.y-p.y)<70))})},
  miHabitacion:()=>E.hab()?verMia():formHab(),lobby:()=>verLugar('20'),filtrar:d=>filtrar(d.c),lugar:d=>verLugar(d.id),
  eventosMapa(){
    if(est.filtro==='eventosMapa')return filtrar('eventosMapa');const n=ahora(),ids=[...new Set(delDia(todos().filter(e=>!e.servicio),n.fecha).flatMap(sedes))];
    filtrar('eventosMapa',ids.length?ids:['12','16','17','22','23']);toast(ids.length?'Sedes con actividades hoy':'Aún no cargas el programa de hoy. Estos son los espacios para eventos.');
  },
  explorar(){est.filtro&&filtrar(null);mapa.todo();abrirBuscar({sinTeclado:true})},
  catBus(d){$('#q').value=d.t;pintaRes()},
  res(d){const o=est.bus;if(o?.elegir){cerrarBuscar();if(d.id==='punto'){est.modo={t:'elegir',volver:true,cb:p=>{est.modo=null;modoAviso('');o.elegir(p)}};hj.hidden=true;document.body.classList.remove('conhoja');marcarAtras();padBase();modoAviso('Toca en el mapa el punto que quieres usar.');return}o.elegir(d.id==='mia'?{tipo:'hab'}:d.id==='yo'?{tipo:'yo'}:{tipo:'lugar',id:d.id})}else verLugar(d.id)},
  numMio(d){cerrarBuscar();formHab();$('#numHab').value=d.n;leerNum(d.n)},
  ubicar(d){const I=d.id.split(',');if(est.vista==='mapa'&&est.hoja==='lugar'&&est.lugar===d.id){const l=porId[d.id];hj.classList.add('mini');padBase();mapa.volar(l.x,l.y,2.4);return}if(I.length===1)return verLugar(I[0]);ir('mapa');est.filtro=null;filtrar('sedes',I)},
  fav(d){const F=E.favs(),on=!F.includes(d.id);ls.set('favoritos',on?[...F,d.id]:F.filter(i=>i!==d.id));toast(on?'Guardado en favoritos':'Quitado de favoritos');if(est.vista==='favoritos')verVista();const b=hjC.querySelector('.fav');b?.classList.toggle('on',on);b?.setAttribute('aria-pressed',on)},
  como:d=>como({tipo:'lugar',id:d.id}),desdeCasa(){est.partida={tipo:'hab'};abrirBuscar({titulo:'¿A dónde van?',elegir:a=>como(a,{tipo:'hab'})})},
  elegirDe:()=>abrirBuscar({titulo:'¿Desde dónde sales?',elegir:p=>{est.partida=p;est.ruta.de=p;verRuta(true)}}),elegirA:()=>abrirBuscar({titulo:'¿A dónde van?',elegir:p=>{est.ruta.a=p;verRuta(true)}}),
  invertir(){const R=est.ruta;[R.de,R.a]=[R.a,R.de];verRuta(true)},
  salirPunto(){est.partida={tipo:'punto',...est.punto};abrirBuscar({titulo:'¿A dónde van?',elegir:a=>como(a,est.partida)})},
  verTramo(d){const t=red.tramos().find(t=>t.id===d.id),m=t.pts[Math.floor(t.pts.length/2)],a=t.pts[0],b=t.pts.at(-1);hj.classList.add('mini');padBase();mapa.volar(t.pts.length>2?m[0]:(a[0]+b[0])/2,t.pts.length>2?m[1]:(a[1]+b[1])/2,3)},
  tramo(d){corregir(d.id,d.e);toast(d.e==='ok'?'Gracias: camino confirmado en este teléfono':d.e==='no'?'Camino bloqueado':'Corrección borrada');if(est.ruta)verRuta(true);else{cerrarHoja();dibujar()}},
  borrarTramo(d){red.corr.propios=red.corr.propios.filter(u=>u.id!==d.id);ls.set('senderos',red.corr);cerrarHoja();dibujar()},
  modoRed,salirModo,dibujarTramo(){est.modo.pts=[];modoAviso('Toca un punto blanco, marca las curvas y termina en otro punto blanco.');dibujar()},
  borrarCorr(){red.corr={estado:{},propios:[]};ls.del('senderos');verVista();toast('Correcciones borradas')},
  configHab:d=>formHab(d.ed||null),elegirEd:d=>elegirEd(d.id),
  guardarHab(){const F=est.formHab,e=edif(F.edificio),v=E.hab(),mism=v?.edificio===F.edificio&&v.movida;ls.set('habitacion',{numero:F.numero,piso:F.piso||null,bloque:F.bloque,edificio:F.edificio,x:mism?v.x:e.x,y:mism?v.y:e.y,movida:!!mism});cerrarHoja();pines();verMia();toast('Habitación guardada en este teléfono')},
  borrarHab(){ls.del('habitacion');if(est.partida?.tipo==='hab')est.partida=null;cerrarHoja();pines();toast('Habitación borrada')},
  moverHab(){const h=E.hab(),p=est.punto,e=edEn(p.x,p.y);ls.set('habitacion',{...h,...p,movida:true,...(e?{edificio:e.id,bloque:e.bloque,...(e.bloque!==h.bloque?{numero:'',piso:null}:{})}:{})});cerrarHoja();pines();verMia();toast('Posición corregida y guardada')},
  dia(d){est.dia=d.d;verVista()},fMom(d){est.fMom=d.k;verVista()},fCat(d){est.fCat=d.k;verVista()},
  nuevoEv:()=>formEv(),editarEv(d){const e=E.mios().find(e=>e.id===d.id);e&&formEv(e)},borrarEv(d){ls.set('eventos',E.mios().filter(e=>e.id!==d.id));cerrarHoja();refrescar();toast('Actividad eliminada')},
  importar:pegarAgenda,impArch:()=>archivo(revisar),impTexto(){try{const t=$('#pega').value,a=t.search(/[[{]/),b=Math.max(t.lastIndexOf('}'),t.lastIndexOf(']'));revisar(JSON.parse(t.slice(a,b+1)))}catch(e){toast(e instanceof SyntaxError?'El texto no es un JSON válido':e.message)}},
  impOk(){const n=new Set(est.imp.map(e=>e.id));ls.set('eventos',[...E.mios().filter(e=>!n.has(e.id)),...est.imp]);cerrarHoja();refrescar();toast('Agenda actualizada')},impRe(){ls.set('eventos',est.imp);cerrarHoja();refrescar();toast('Agenda reemplazada')},
  exportar(){const m=E.mios().filter(e=>!e.privado),i=new Set(m.map(e=>e.id));bajar('eventos.json',{...EV,actualizado:EV.actualizado,eventos:[...EV.eventos.filter(e=>!i.has(e.id)),...m]});toast('Se guardó eventos.json en tus descargas')},
  async copiarPed(){try{await navigator.clipboard.writeText(PEDIDO());toast('Texto copiado: pégalo junto a la foto')}catch{hoja(`<h2>Texto para enviar con la foto</h2><textarea rows="9" readonly>${esc(PEDIDO())}</textarea>`,{clase:'alta'})}},
  aj(d){const a=E.aj();a[d.k]=d.v==='true'?true:d.v==='false'?false:d.v;ls.set('ajustes',a);tema();verVista()},
  async instalar(){await instalar?.prompt();instalar=null;verVista()},actualizar:()=>actualizar(true),
  copiaOut(){const o={tipo:'salinitas-copia',privado:'Contiene tu habitación. No publicar.'};for(const k of['habitacion','gps','favoritos','eventos','senderos','ajustes'])o[k]=ls.get(k);bajar('copia-privada-salinitas.json',o)},
  copiaIn:()=>archivo(j=>{if(j.tipo!=='salinitas-copia')throw new Error('Ese archivo no es una copia de esta guía.');
    const h=j.habitacion;if(h&&edif(h.edificio)&&isFinite(h.x)&&isFinite(h.y))ls.set('habitacion',{numero:/^\d{4}$/.test(h.numero)?h.numero:'',piso:+h.piso||null,bloque:edif(h.edificio).bloque,edificio:h.edificio,x:+h.x,y:+h.y,movida:!!h.movida});
    if(Array.isArray(j.favoritos))ls.set('favoritos',j.favoritos.filter(i=>porId[i]));if(Array.isArray(j.eventos))ls.set('eventos',validar(j.eventos,D.lugares).bien);
    const s=j.senderos;if(s&&s.estado&&Array.isArray(s.propios)){const c={estado:{},propios:s.propios.filter(u=>red.base.nodos[u.a]&&red.base.nodos[u.b]&&Array.isArray(u.pts)&&u.pts.every(p=>isFinite(p[0])&&isFinite(p[1]))).map((u,i)=>({id:'u'+Date.now()+i,a:u.a,b:u.b,pts:u.pts.map(p=>[+p[0],+p[1]])}))};for(const[k,v]of Object.entries(s.estado))if(v==='ok'||v==='no')c.estado[k]=v;ls.set('senderos',c);red.corr=c}
    if(Array.isArray(j.gps))ls.set('gps',j.gps.filter(p=>[p.x,p.y,p.lat,p.lon].every(Number.isFinite)).slice(-6));
    if(j.ajustes)ls.set('ajustes',{tema:['auto','claro','oscuro'].includes(j.ajustes.tema)?j.ajustes.tema:'auto',grande:!!j.ajustes.grande,claros:!!j.ajustes.claros});tema();pines();verVista();toast('Copia abierta en este teléfono')})
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled&&ACC[b.dataset.a]){try{ACC[b.dataset.a](b.dataset,b)}catch(x){console.error(x);toast('Algo falló. Inténtalo de nuevo.')}}});
addEventListener('resize',()=>{if(mapa){padBase()}});
