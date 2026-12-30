// Guardado local, texto y hora de El Salvador (UTC-6, sin horario de verano).
const PRE='salinitas.';
export const ls={
  get(k,d=null){try{const v=localStorage.getItem(PRE+k);return v==null?d:JSON.parse(v)}catch{return d}},
  set(k,v){try{localStorage.setItem(PRE+k,JSON.stringify(v));return true}catch{return false}},
  del(k){try{localStorage.removeItem(PRE+k)}catch{}}
};
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9ñ ]+/g,' ').replace(/\s+/g,' ').trim();
export function dist(a,b,max=3){ // Levenshtein acotado
  if(Math.abs(a.length-b.length)>max)return max+1;
  let p=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){const q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=q}
  return p[b.length];
}
let desfase=0; // solo para pruebas
export const fijarAhora=ms=>{desfase=ms-Date.now()};
export function ahora(){
  const d=new Date(Date.now()+desfase-6*3600e3);
  return{fecha:d.toISOString().slice(0,10),min:d.getUTCHours()*60+d.getUTCMinutes(),seg:d.getUTCSeconds(),dia:d.getUTCDay()};
}
export const sumaDias=(f,n)=>new Date(Date.parse(f+'T00:00:00Z')+n*864e5).toISOString().slice(0,10);
export const diaSemana=f=>new Date(f+'T00:00:00Z').getUTCDay();
const DS=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'],MS=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
export const fechaLarga=f=>`${DS[diaSemana(f)]} ${+f.slice(8)} de ${MS[+f.slice(5,7)-1]}`;
export const diaCorto=f=>DS[diaSemana(f)].slice(0,3);
export const aMin=h=>{const m=/^([01]?\d|2[0-3]):([0-5]\d)$/.exec(h||'');return m?+m[1]*60+ +m[2]:null};
export function hora(h){const m=typeof h==='number'?h%1440:aMin(h);if(m==null)return'';const H=Math.floor(m/60),M=String(m%60).padStart(2,'0');return`${H%12||12}:${M} ${H<12?'a.m.':'p.m.'}`}
export function falta(min){if(min<1)return'menos de 1 min';const h=Math.floor(min/60),m=Math.floor(min%60);return h?`${h} h${m?` ${m} min`:''}`:`${m} min`}
