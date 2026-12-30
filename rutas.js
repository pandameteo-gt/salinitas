// Rutas peatonales sobre los caminos del plano (Dijkstra).
// Los tramos ambiguos y los huecos cuestan más: solo se usan si no hay otra opción, y siempre se señalan.
const PESO={visible:1,ambiguo:4,hueco:14};
export const largo=p=>{let s=0;for(let i=1;i<p.length;i++)s+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return s};
export class Red{
  constructor(base,correcciones){this.base=base;this.corr=correcciones||{estado:{},propios:[]}}
  tramos(){
    const o=this.base.tramos.map(t=>({id:t.id,a:t.a,b:t.b,t:t.t,orig:t.s,s:t.s,nota:t.nota||'',pts:[this.base.nodos[t.a],...(t.via||[]),this.base.nodos[t.b]]}));
    for(const u of this.corr.propios)o.push({id:u.id,a:u.a,b:u.b,t:'propio',orig:'propio',s:'visible',propio:true,nota:'Dibujado por ti',pts:u.pts});
    for(const t of o){const c=this.corr.estado[t.id];if(c==='ok'){t.s='visible';t.confirmado=true}else if(c==='no')t.s='bloqueado'}
    return o;
  }
  cercano(x,y,lista=this.tramos(),soloVisibles=true){ // punto más próximo sobre la red
    let m=null;
    for(const t of lista){
      if(t.s==='bloqueado'||soloVisibles&&t.s!=='visible')continue;
      for(let i=1;i<t.pts.length;i++){
        const[a,b]=t.pts[i-1],[c,d]=t.pts[i],L=(c-a)**2+(d-b)**2||1,k=Math.max(0,Math.min(1,((x-a)*(c-a)+(y-b)*(d-b))/L)),px=a+k*(c-a),py=b+k*(d-b),D=Math.hypot(x-px,y-py);
        if(!m||D<m.d)m={d:D,t,i,p:[px,py]};
      }
    }
    return m;
  }
  nodoCercano(x,y,max){let m=null;for(const[k,p]of Object.entries(this.base.nodos)){const D=Math.hypot(x-p[0],y-p[1]);if(D<=max&&(!m||D<m.d))m={k,d:D,p}}return m}
  // extremo: {accesos:[...]} o {x,y}
  calcular(de,a,soloClaros=false){
    let T=this.tramos().filter(t=>t.s!=='bloqueado'&&(!soloClaros||t.s==='visible'));
    const ext=(e,n)=>{
      if(e.accesos)return e.accesos;
      const c=this.cercano(e.x,e.y,T);if(!c)return[];
      e.salto=c.d;const id='*'+n,A=[...c.t.pts.slice(0,c.i),c.p],B=[c.p,...c.t.pts.slice(c.i)];
      T=T.filter(t=>t!==c.t).concat({...c.t,b:id,pts:A},{...c.t,a:id,pts:B});return[id];
    };
    const S=ext(de,1),D=new Set(ext(a,2)),ady=new Map(),add=(n,t,o,r)=>{(ady.get(n)||ady.set(n,[]).get(n)).push({t,o,r})};
    for(const t of T){add(t.a,t,t.b,false);add(t.b,t,t.a,true)}
    const dist=new Map(S.map(s=>[s,0])),prev=new Map(),hecho=new Set();
    for(;;){
      let u=null,m=Infinity;for(const[k,v]of dist)if(!hecho.has(k)&&v<m){m=v;u=k}
      if(u==null)return null;
      if(D.has(u)){
        const o=[];let k=u;while(prev.has(k)){const p=prev.get(k);o.unshift({...p.t,pts:p.r?[...p.t.pts].reverse():p.t.pts});k=p.de}
        return{tramos:o,inicio:k,fin:u,costo:m};
      }
      hecho.add(u);
      for(const{t,o,r}of ady.get(u)||[]){const c=m+largo(t.pts)*PESO[t.s]*(t.t==='playa'?1.3:1)+(t.s==='visible'?0:150);if(c<(dist.get(o)??Infinity)){dist.set(o,c);prev.set(o,{t,r,de:u})}}
    }
  }
}
