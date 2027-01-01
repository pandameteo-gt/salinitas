import{norm,dist}from'./util.js';
export const CAT={lobby:'Lobby',restaurante:'Restaurante',bar:'Bar y café',piscina:'Piscina',playa:'Playa',diversion:'Entretenimiento',deporte:'Deporte',convencion:'Convenciones',servicio:'Servicio',tienda:'Tienda',parqueo:'Parqueo',habitacion:'Habitaciones',encuentro:'Punto de encuentro'};
const SIN={piscinas:'piscina',pileta:'piscina',alberca:'piscina',nadar:'piscina',restaurantes:'restaurante',comer:'comida',hambre:'comida',almorzar:'almuerzo',desayunar:'desayuno',cenar:'cena',tomar:'bebidas',trago:'bebidas',bebida:'bebidas',bares:'bar',cuarto:'habitacion',cuartos:'habitacion',habitaciones:'habitacion',recepcion:'lobby',disco:'discoteca',bailar:'discoteca',toallas:'toalla',enfermera:'enfermeria',medico:'enfermeria',doctor:'enfermeria',ejercicio:'gimnasio',pesas:'gimnasio',carro:'parqueo',estacionamiento:'parqueo',kayaks:'kayak',mar:'playa',tienda:'boutique',souvenir:'boutique',nino:'ninos',teatros:'teatro',helado:'helados',plata:'cajero',evacuacion:'encuentro',emergencia:'enfermeria'};
export function indice(L){return L.map(l=>({l,nom:norm(l.nombre).split(' '),cat:norm(CAT[l.cat]).split(' '),ali:norm((l.alias||'')+' '+(l.plano||'')).split(' '),des:norm(l.desc).split(' '),todo:norm(l.nombre)}))}
const uno=(t,ps)=>{let m=0;for(const p of ps){if(!p)continue;if(p===t)return 1;if(p.startsWith(t)&&t.length>1)m=Math.max(m,.85);else if(t.length>3){const k=t.length>6?2:1;const d=dist(t,p.length>t.length+k?p.slice(0,t.length):p,k);if(d<=k)m=Math.max(m,.7-.12*d)}}return m};
export function buscar(ix,q){
  const n=norm(q);if(!n)return[];
  const num=/^(?:pe ?)?\d{1,2}$/.test(n)?n.replace(/^pe ?/,'PE'):null;
  const vacias=new Set(['de','la','el','los','las','del','a','en','y','un','una','para','donde','esta','hay']);
  let T=n.split(' ').filter(t=>!vacias.has(t));if(!T.length)T=n.split(' ');
  const o=[];
  for(const e of ix){
    if(num){if(e.l.ref===num)o.push({l:e.l,p:99});continue}
    let s=0,ok=true;
    for(const t of T){const alt=SIN[t],f=w=>Math.max(uno(w,e.nom)*3,uno(w,e.cat)*2.7,uno(w,e.ali)*2.2,uno(w,e.des)*.9);const v=Math.max(f(t),alt?f(alt)*.98:0);if(v<.6){ok=false;break}s+=v}
    if(ok)o.push({l:e.l,p:s/T.length+(e.todo.startsWith(n)?.6:0)+({3:.5,20:.3,48:.35,45:.2,57:-.01}[e.l.id]||0)});
  }
  o.sort((a,b)=>b.p-a.p||a.l.nombre.localeCompare(b.l.nombre));
  const top=o[0]?.p||0;return o.filter(r=>r.p>=top*.3).slice(0,24).map(r=>r.l);
}
export function habitacion(q,bloques){ // 4 cifras -> bloque y piso, según la leyenda del plano
  const m=/^(\d)(\d)(\d\d)$/.exec(String(q).trim());if(!m)return null;
  const b=bloques.find(b=>b.prefijo===+m[1]);if(!b||+m[2]<1||+m[2]>b.pisos||+m[3]<1||+m[3]>b.hasta)return null;
  return{numero:m[0],bloque:b,piso:+m[2],orden:+m[3]};
}
