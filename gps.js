// Sitúa el GPS sobre el plano con dos o más lugares marcados en el hotel (giro + escala + traslado).
export const BASE=120; // metros mínimos entre los lugares más alejados
const KX=111320,KY=110574,rad=Math.PI/180;
export const metros=(a,b)=>Math.hypot((a.lon-b.lon)*KX*Math.cos(a.lat*rad),(a.lat-b.lat)*KY);
export function ajuste(P){
  if(!P||P.length<2)return null;
  let base=0;for(const a of P)for(const b of P)base=Math.max(base,metros(a,b));if(base<BASE)return null;
  const o=P[0],c=Math.cos(o.lat*rad),en=(lat,lon)=>[(lon-o.lon)*KX*c,-(lat-o.lat)*KY],n=P.length; // este, sur
  const Q=P.map(p=>[...en(p.lat,p.lon),p.x,p.y]),m=[0,1,2,3].map(k=>Q.reduce((s,q)=>s+q[k],0)/n);
  let A=0,B=0,S=0;for(const q of Q){const[e,s,x,y]=q.map((v,k)=>v-m[k]);A+=e*x+s*y;B+=e*y-s*x;S+=e*e+s*s}
  A/=S;B/=S;const escala=Math.hypot(A,B);if(escala<.7||escala>4.5)return null; // píxeles por metro imposibles: puntos mal marcados
  const aPlano=(lat,lon)=>{const[e,s]=en(lat,lon),u=e-m[0],v=s-m[1];return{x:m[2]+A*u-B*v,y:m[3]+B*u+A*v}};
  const error=Math.max(8,Math.sqrt(P.reduce((t,p)=>{const q=aPlano(p.lat,p.lon);return t+(q.x-p.x)**2+(q.y-p.y)**2},0)/n)/escala);
  return{aPlano,escala,error};
}
