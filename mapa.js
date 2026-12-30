import{ico}from'./iconos.js';
const X0=-600,Y0=-1120,VW=3335,VH=3750,NS='http://www.w3.org/2000/svg';
const LIMITE=[250,0,1985,1500]; // zona del complejo
export class Mapa{
  constructor(el,cb){
    this.el=el;this.cb=cb;this.L=el.querySelector('#lienzo');this.capa=el.querySelector('#capa');this.G=el.querySelector('#capag');this.P=el.querySelector('#pines');
    this.s=.3;this.tx=0;this.ty=0;this.pad={t:0,r:0,b:0,l:0};this.items=[];this.filtro=null;this.sel=null;this.grupos=[];this.sAg=0;
    this.medir();new ResizeObserver(()=>{const c=this.centro();this.medir();this.centrar(c[0],c[1],this.s)}).observe(el);
    this.gestos();
  }
  medir(){this.w=this.el.clientWidth||innerWidth;this.h=this.el.clientHeight||innerHeight;this.sMin=Math.max(this.w/VW,this.h/VH,.15);this.sMax=5}
  aMapa(x,y){return[(x-this.tx)/this.s,(y-this.ty)/this.s]}
  aPant(x,y){return[x*this.s+this.tx,y*this.s+this.ty]}
  centro(){const p=this.pad;return this.aMapa((p.l+this.w-p.r)/2,(p.t+this.h-p.b)/2)}
  ajustar(){
    this.s=Math.max(this.sMin,Math.min(this.sMax,this.s));const s=this.s;
    this.tx=Math.min(-X0*s,Math.max(this.w-(X0+VW)*s,this.tx));this.ty=Math.min(-Y0*s,Math.max(this.h-(Y0+VH)*s,this.ty));
  }
  pintar(){
    this.ajustar();const{s,tx,ty}=this;
    this.L.style.transform=`translate(${tx+X0*s}px,${ty+Y0*s}px) scale(${s})`;
    this.G.setAttribute('transform',`matrix(${s} 0 0 ${s} ${tx} ${ty})`);
    if(Math.abs(Math.log(s/(this.sAg||1e-9)))>.1)this.agrupar();
    for(const g of this.grupos)g.el.style.transform=`translate(${g.x*s+tx}px,${g.y*s+ty}px)`;
  }
  pedir(){if(!this.raf)this.raf=requestAnimationFrame(()=>{this.raf=0;this.pintar()})}
  mover(on){this.L.classList.toggle('mov',on);if(!on)this.agrupar(),this.pintar()}
  poner(x,y,s){const p=this.pad;this.s=Math.max(this.sMin,Math.min(this.sMax,s));this.tx=(p.l+this.w-p.r)/2-x*this.s;this.ty=(p.t+this.h-p.b)/2-y*this.s}
  centrar(x,y,s){this.poner(x,y,s);this.agrupar();this.pintar()}
  volar(x,y,s=this.s,ms=750){
    cancelAnimationFrame(this.an);s=Math.max(this.sMin,Math.min(this.sMax,s));
    if(matchMedia('(prefers-reduced-motion:reduce)').matches||ms===0){this.centrar(x,y,s);return Promise.resolve()}
    const[cx,cy]=this.centro(),s0=this.s,t0=performance.now(),d=Math.hypot(x-cx,y-cy)*Math.min(s0,s),salto=d>this.w*1.3?Math.max(this.sMin,Math.min(s0,s)*.72):null;
    this.mover(true);
    return new Promise(ok=>{const f=t=>{
      let k=Math.min(1,(t-t0)/ms),e=k<.5?4*k*k*k:1-(-2*k+2)**3/2,z=Math.exp(Math.log(s0)*(1-e)+Math.log(s)*e);
      if(salto)z*=1-(1-salto/Math.min(s0,s))*Math.sin(Math.PI*e);
      this.poner(cx+(x-cx)*e,cy+(y-cy)*e,z);this.pintar();
      if(k<1)this.an=requestAnimationFrame(f);else{this.mover(false);ok()}
    };this.an=requestAnimationFrame(f)});
  }
  encajar(b,ms,max=2.2,m=36){const p=this.pad,w=Math.max(60,this.w-p.l-p.r-m*2),h=Math.max(60,this.h-p.t-p.b-m*2);return this.volar((b[0]+b[2])/2,(b[1]+b[3])/2,Math.min(max,w/Math.max(1,b[2]-b[0]),h/Math.max(1,b[3]-b[1])),ms)}
  todo(ms){return this.encajar(LIMITE,ms,2.2,14)}
  zoom(f){const[c,d]=this.centro();this.volar(c,d,this.s*f,260)}
  // --- marcadores
  fijar(items){
    this.P.textContent='';this.items=items.map(o=>{
      const el=document.createElement('button');el.type='button';el.className=`pin c-${o.cat}${o.clase?' '+o.clase:''}`;el.setAttribute('aria-label',o.nombre);
      el.innerHTML=`<span class="g">${o.clase==='mia'?'<i class="pulso"></i>':''}${o.emoji?`<em>${o.emoji}</em>`:ico(o.icono)}</span><b>${o.corto}</b>`;
      el.addEventListener('click',()=>{if(!this.arrastro)this.cb.pin(o)});this.P.append(el);return{...o,el,ancho:o.corto.length*7.4+10};
    });
    this.sAg=0;this.agrupar();this.pintar();
  }
  agrupar(){
    this.sAg=this.s;this.P.classList.toggle('lejos',this.s<.5);const s=this.s,R=s>2.4?25:s>1.5?33:46,out=[];
    this.P.querySelectorAll('.grupo').forEach(e=>e.remove());
    const V=this.items.filter(i=>{const v=i.fijo||i.id===this.sel||(!this.filtro||this.filtro(i));i.el.hidden=!v;return v}).sort((a,b)=>(b.id===this.sel)-(a.id===this.sel)||b.prio-a.prio);
    for(const i of V){
      const solo=i.fijo||i.id===this.sel;
      if(!solo){const g=out.find(g=>!g.solo&&Math.hypot(g.x-i.x,g.y-i.y)*s<R);if(g){g.m.push(i);const n=g.m.length;g.x+=(i.x-g.x)/n;g.y+=(i.y-g.y)/n;continue}}
      out.push({x:i.x,y:i.y,m:[i],solo});
    }
    // un grupo nunca tapa a un marcador destacado
    for(const g of out)if(!g.solo)for(const f of out)if(f.solo){let dx=(g.x-f.x)*s,dy=(g.y-f.y)*s,D=Math.hypot(dx,dy);if(D<40){if(D<1){dx=0;dy=1;D=1}g.x=f.x+dx/D*40/s;g.y=f.y+dy/D*40/s}}
    const cajas=out.map(g=>[g.x*s-20,g.y*s-22,g.x*s+20,g.y*s+20]);
    out.forEach((g,k)=>{
      if(g.m.length>1){
        for(const i of g.m)i.el.hidden=true;
        const e=document.createElement('button');e.type='button';e.className='grupo';e.textContent=g.m.length;e.setAttribute('aria-label',`${g.m.length} lugares: ${g.m.slice(0,4).map(i=>i.nombre).join(', ')}`);
        const xs=g.m.map(i=>i.x),ys=g.m.map(i=>i.y),b=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
        e.addEventListener('click',()=>{if(this.arrastro)return;const z=Math.max(this.s*1.7,Math.min(4.5,Math.min((this.w-120)/Math.max(20,b[2]-b[0]),(this.h-this.pad.t-this.pad.b-120)/Math.max(20,b[3]-b[1]))));this.volar((b[0]+b[2])/2,(b[1]+b[3])/2,z,500)});
        this.P.append(e);g.el=e;return;
      }
      const i=g.m[0];g.el=i.el;i.el.classList.toggle('sel',i.id===this.sel);
      const c=[g.x*s-i.ancho/2,g.y*s+20,g.x*s+i.ancho/2,g.y*s+38],libre=(s>.85||i.fijo||i.id===this.sel)&&!cajas.some((q,j)=>j!==k&&q[0]<c[2]&&q[2]>c[0]&&q[1]<c[3]&&q[3]>c[1]);
      const ver=i.id===this.sel||libre;i.el.classList.toggle('txt',ver);if(ver)cajas.push(c);
    });
    this.grupos=out;
  }
  moverItem(id,x,y){const i=this.items.find(i=>i.id===id);if(!i)return;i.x=x;i.y=y;const g=this.grupos.find(g=>g.m[0]===i);if(g){g.x=x;g.y=y}this.pintar()}
  // --- dibujo encima del mapa (rutas, edificios)
  trazo(html){this.G.innerHTML=html}
  gestos(){
    const E=this.el,pt=new Map();let ini=null,larga=0,vel=[0,0,0],ult=0,tap=0;
    const pos=e=>{const r=E.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
    const rei=()=>{const a=[...pt.values()];ini=a.length>1?{d:Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])||1,m:[(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2],s:this.s,tx:this.tx,ty:this.ty}:a.length?{m:a[0],s:this.s,tx:this.tx,ty:this.ty}:null};
    E.addEventListener('pointerdown',e=>{
      if(e.button>0)return;cancelAnimationFrame(this.an);cancelAnimationFrame(this.iner);
      if(!pt.size){this.arrastro=false;vel=[0,0,0]}
      pt.set(e.pointerId,pos(e));rei();clearTimeout(larga);
      if(pt.size===1){const p=pos(e);larga=setTimeout(()=>{if(pt.size===1&&!this.arrastro){this.arrastro=true;pt.clear();ini=null;navigator.vibrate?.(18);this.cb.larga(...this.aMapa(...p))}},560)}
    });
    addEventListener('pointermove',e=>{
      if(!pt.has(e.pointerId)||!ini)return;const p=pos(e),a=pt.get(e.pointerId);pt.set(e.pointerId,p);
      const q=[...pt.values()];
      if(q.length>1){
        clearTimeout(larga);this.arrastro=true;const d=Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1])||1,m=[(q[0][0]+q[1][0])/2,(q[0][1]+q[1][1])/2],s=Math.max(this.sMin,Math.min(this.sMax,ini.s*d/ini.d));
        const X=(ini.m[0]-ini.tx)/ini.s,Y=(ini.m[1]-ini.ty)/ini.s;this.s=s;this.tx=m[0]-X*s;this.ty=m[1]-Y*s;
      }else{
        const dx=p[0]-ini.m[0],dy=p[1]-ini.m[1];if(!this.arrastro&&Math.hypot(dx,dy)<9)return;
        if(!this.arrastro){this.arrastro=true;this.L.classList.add('mov');clearTimeout(larga)}
        this.tx=ini.tx+dx;this.ty=ini.ty+dy;const t=performance.now(),dt=Math.max(1,t-vel[2]);vel=[.7*vel[0]+.3*(p[0]-a[0])/dt,.7*vel[1]+.3*(p[1]-a[1])/dt,t];
      }
      this.pedir();
    });
    const fin=e=>{
      if(!pt.has(e.pointerId)){clearTimeout(larga);if(!pt.size)setTimeout(()=>{this.arrastro=false},60);return}
      const uno=pt.size===1;pt.delete(e.pointerId);clearTimeout(larga);
      if(pt.size){this.ajustar();rei();return}
      ini=null;
      if(this.arrastro){
        let[vx,vy,t]=vel;if(!uno||performance.now()-t>70||matchMedia('(prefers-reduced-motion:reduce)').matches){vx=vy=0}
        let u=performance.now();const f=n=>{const dt=n-u;u=n;this.tx+=vx*dt;this.ty+=vy*dt;const k=.995**dt;vx*=k;vy*=k;this.pintar();if(Math.hypot(vx,vy)>.03)this.iner=requestAnimationFrame(f);else this.mover(false)};this.iner=requestAnimationFrame(f);
        setTimeout(()=>{this.arrastro=false},60);
      }else if(e.type==='pointerup'&&!e.target.closest('.pin,.grupo')){
        const p=pos(e),n=performance.now();
        if(n-ult<300&&Math.hypot(p[0]-this.up[0],p[1]-this.up[1])<30){clearTimeout(tap);ult=0;const m=this.aMapa(...p),z=Math.min(this.sMax,this.s*1.9),c=[(this.pad.l+this.w-this.pad.r)/2,(this.pad.t+this.h-this.pad.b)/2];this.volar(m[0]+(c[0]-p[0])/z,m[1]+(c[1]-p[1])/z,z,280)}
        else{ult=n;this.up=p;tap=setTimeout(()=>this.cb.toque(...this.aMapa(...p)),this.rapido?0:300)}
      }
    };
    addEventListener('pointerup',fin);addEventListener('pointercancel',fin);
    E.addEventListener('contextmenu',e=>e.preventDefault());
    let rw=0;E.addEventListener('wheel',e=>{e.preventDefault();cancelAnimationFrame(this.an);const p=pos(e),m=this.aMapa(...p);this.L.classList.add('mov');this.s=Math.max(this.sMin,Math.min(this.sMax,this.s*Math.exp(-e.deltaY*(e.ctrlKey?.01:.0016))));this.tx=p[0]-m[0]*this.s;this.ty=p[1]-m[1]*this.s;this.pedir();clearTimeout(rw);rw=setTimeout(()=>this.mover(false),160)},{passive:false});
  }
}
export const camino=p=>'M'+p.map(q=>q.map(v=>Math.round(v*10)/10).join(' ')).join('L');
