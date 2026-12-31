import{aMin,sumaDias,diaSemana,ahora,norm}from'./util.js';
export const CATS={show:'Espectáculos',ninos:'Niños',familia:'Familia',deporte:'Deportes',adultos:'Adultos',comida:'Comida'};
// Convierte un registro (servicio o evento) en su ocurrencia de una fecha, o null.
function ocurre(e,f){
  if(e.fecha&&e.fecha!==f)return null;
  if(!e.fecha&&Array.isArray(e.dias)&&e.dias.length&&!e.dias.includes(diaSemana(f)))return null;
  const i=aMin(e.inicio);if(i==null)return null;
  let z=aMin(e.fin);if(z!=null&&z<=i)z+=1440;
  return{...e,i,z,f};
}
export function delDia(todos,f){return todos.map(e=>ocurre(e,f)).filter(Boolean).sort((a,b)=>a.i-b.i||(a.servicio?1:0)-(b.servicio?1:0))}
export function enCurso(todos,n=ahora()){
  const o=[];
  for(const[f,ex]of[[sumaDias(n.fecha,-1),1440],[n.fecha,0]])for(const e of delDia(todos,f)){const m=n.min+ex;if(m>=e.i&&m<(e.z??e.i+30))o.push({...e,queda:e.z==null?null:e.z-m})}
  return o;
}
export function proximos(todos,n=ahora(),cuantos=6){
  const o=[];
  for(let d=0;d<8&&o.length<cuantos;d++)for(const e of delDia(todos,sumaDias(n.fecha,d))){const en=e.i+d*1440-n.min;if(en>0)o.push({...e,en})}
  return o.slice(0,cuantos);
}
export const momento=m=>m%1440<720?'manana':m%1440<1080?'tarde':'noche';
// Valida una agenda importada. Nunca completa horas ni lugares que falten.
export function validar(j,lugares){
  const L=Array.isArray(j)?j:j&&Array.isArray(j.eventos)?j.eventos:null;
  if(!L)throw new Error('El archivo no contiene una lista «eventos».');
  const ids=new Set(lugares.map(l=>l.id)),bien=[],mal=[];
  L.slice(0,500).forEach((e,k)=>{
    const p=[];
    if(!e||typeof e!=='object'){mal.push({n:k+1,titulo:'(vacío)',p:['formato']});return}
    const titulo=String(e.titulo||'').trim().slice(0,120);
    if(!titulo)p.push('falta el título');
    if(aMin(e.inicio)==null)p.push('hora de inicio no válida');
    if(e.fin&&aMin(e.fin)==null)p.push('hora de fin no válida');
    if(e.fecha&&!(/^\d{4}-\d\d-\d\d$/.test(e.fecha)&&!isNaN(Date.parse(e.fecha))))p.push('fecha no válida');
    if(p.length){mal.push({n:k+1,titulo:titulo||'(sin título)',p});return}
    const lugar=e.lugar!=null&&ids.has(String(e.lugar))?String(e.lugar):null;
    const varios=Array.isArray(e.lugares)?[...new Set(e.lugares.map(String))].filter(i=>ids.has(i)).slice(0,4):[];
    const cat=(Array.isArray(e.categorias)?e.categorias:[]).map(c=>norm(c)).filter(c=>CATS[c]);
    bien.push({id:String(e.id||'ev-'+norm(titulo).replace(/ /g,'-').slice(0,40)+'-'+(e.fecha||'diario')+'-'+e.inicio.replace(':','')).slice(0,90),titulo,fecha:e.fecha||null,dias:Array.isArray(e.dias)?e.dias.filter(d=>Number.isInteger(d)&&d>=0&&d<7):null,inicio:e.inicio,fin:e.fin||null,lugar,...(varios.length>1&&!lugar?{lugares:varios}:{}),...(e.privado?{privado:true}:{}),lugarTexto:lugar?'':String(e.lugarTexto||(e.lugar??'')).slice(0,80),categorias:cat,reserva:!!e.reserva,nota:String(e.nota||'').slice(0,300)});
  });
  return{bien,mal};
}
