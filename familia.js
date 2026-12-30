// Ubicación compartida entre la familia. Los mensajes viajan cifrados (AES-GCM) por tres relevos
// públicos MQTT; la clave solo está en el link familiar, después del #, y nunca se envía a un servidor.
const RELEVOS=['wss://mqtt.eclipseprojects.io:443/mqtt','wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
export const EMOJIS=['🐼','🦊','🐢','🐬','🦜','🐙','🦀','🐠','🦁','🐶','🐱','🦄','🌺','🌞','⭐','🚀','⚽','🎸','👑','😎'];
const te=new TextEncoder,td=new TextDecoder;
export const azar=n=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(n)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');
export const codigoValido=c=>/^[\w-]{22}$/.test(c||'');
const sha=async t=>new Uint8Array(await crypto.subtle.digest('SHA-256',te.encode(t)));
const con=(...p)=>{const o=new Uint8Array(p.reduce((s,a)=>s+a.length,0));let i=0;for(const a of p){o.set(a,i);i+=a.length}return o};
const lar=n=>{const o=[];do{let b=n%128;n=Math.floor(n/128);o.push(n?b|128:b)}while(n);return Uint8Array.from(o)};
const txt=s=>{const b=te.encode(s);return con(Uint8Array.of(b.length>>8,b.length&255),b)};
const paq=(t,...p)=>{const c=con(...p);return con(Uint8Array.of(t),lar(c.length),c)};
class Relevo{ // cliente MQTT 3.1.1 mínimo
  constructor(url,tema,recibir,estado){Object.assign(this,{url,tema,recibir,estado,ok:false,fin:false,n:0});this.abrir()}
  abrir(){
    if(this.fin)return;let w;try{w=this.w=new WebSocket(this.url,'mqtt')}catch{return this.luego()}
    w.binaryType='arraybuffer';let b=new Uint8Array(0);this.lim=setTimeout(()=>{if(!this.ok)w.close()},12000);
    w.onopen=()=>w.send(paq(0x10,txt('MQTT'),Uint8Array.of(4,2,0,50),txt('sal'+azar(9))));
    w.onmessage=e=>{
      if(!(e.data instanceof ArrayBuffer))return;b=con(b,new Uint8Array(e.data));
      for(;;){
        let i=1,m=1,L=0,d;do{if(i>=b.length)return;d=b[i++];L+=(d&127)*m;m*=128}while(d&128&&i<5);
        if(L>20000){w.close();return}if(b.length<i+L)return;const t=b[0]>>4,c=b.slice(i,i+L);b=b.slice(i+L);
        if(t===2){if(c[1]!==0){w.close();return}w.send(paq(0x82,Uint8Array.of(0,1),txt(this.tema),Uint8Array.of(0)))}
        else if(t===9){if(c[2]===128){w.close();return}this.ok=true;this.n=0;clearInterval(this.pi);this.pi=setInterval(()=>w.readyState===1&&w.send(Uint8Array.of(0xC0,0)),25000);this.estado(this,true)}
        else if(t===3){const z=c[0]<<8|c[1];this.recibir(c.slice(2+z))}
      }
    };
    w.onclose=()=>{if(w!==this.w)return;clearTimeout(this.lim);clearInterval(this.pi);const v=this.ok;this.ok=false;if(v)this.estado(this,false);this.luego()};
  }
  luego(){if(!this.fin){clearTimeout(this.re);this.re=setTimeout(()=>this.abrir(),Math.min(60000,2000*2**this.n++))}}
  enviar(p){if(this.ok&&this.w.readyState===1){this.w.send(paq(0x30,txt(this.tema),p));return true}return false}
  ya(){if(!this.ok&&!this.fin&&(!this.w||this.w.readyState>1)){this.n=0;clearTimeout(this.re);this.abrir()}}
  cerrar(){this.fin=true;clearTimeout(this.re);clearTimeout(this.lim);clearInterval(this.pi);this.w?.close()}
}
export class Familia{
  constructor(codigo,id,cb){this.codigo=codigo;this.id=id;this.cb=cb;this.gente=new Map();this.R=[];this.listo=this.iniciar()}
  async iniciar(){
    const[t,k]=await Promise.all([sha('tema|'+this.codigo),sha('clave|'+this.codigo)]);if(this.fin)return;
    this.k=await crypto.subtle.importKey('raw',k,'AES-GCM',false,['encrypt','decrypt']);
    const tema='salx/'+[...t.slice(0,16)].map(b=>b.toString(16).padStart(2,'0')).join('');if(this.fin)return;
    this.R=RELEVOS.map(u=>new Relevo(u,tema,p=>this.llega(p),(r,ok)=>{if(ok)this.enviar({k:'hola'},r);this.cb('red')}));
    this.lim=setInterval(()=>this.limpiar(),20000);
  }
  get conectada(){return this.R.some(r=>r.ok)}
  async enviar(m,solo){
    if(!this.k)return false;const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},this.k,te.encode(JSON.stringify({...m,id:this.id,s:Date.now()})))),p=con(iv,c);
    return(solo?[solo]:this.R).map(r=>r.enviar(p)).some(Boolean);
  }
  async llega(p){
    let m;try{if(p.length>1500)return;m=JSON.parse(td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:p.slice(0,12)},this.k,p.slice(12))))}catch{return}
    if(!m||typeof m.id!=='string'||!/^[\w-]{6,24}$/.test(m.id)||m.id===this.id||!Number.isFinite(m.s)||Math.abs(Date.now()-m.s)>6e5)return;
    if(m.k==='hola')return this.cb('hola');
    const v=this.gente.get(m.id);if(v&&m.s<=v.s)return;
    if(m.k==='adios'){if(this.gente.delete(m.id))this.cb('gente');return}
    if(m.k!=='pos'||![m.x,m.y].every(Number.isFinite)||m.x<100||m.x>2100||m.y<-60||m.y>1560||typeof m.n!=='string'||!m.n.trim())return;
    if(!v&&this.gente.size>=20)return;
    this.gente.set(m.id,{id:m.id,n:m.n.trim().slice(0,14),e:EMOJIS.includes(m.e)?m.e:'⭐',x:m.x,y:m.y,s:m.s,v:Date.now(),t:Math.min(Date.now(),Number.isFinite(m.t)?m.t:m.s),gps:!!m.g});this.cb('gente');
  }
  limpiar(){let c=0;for(const[k,g]of this.gente)if(Date.now()-g.v>36e5){this.gente.delete(k);c=1}this.cb(c?'gente':'tiempo')}
  ya(){this.R.forEach(r=>r.ya())}
  cerrar(){this.fin=true;clearInterval(this.lim);this.R.forEach(r=>r.cerrar());this.gente.clear()}
}
