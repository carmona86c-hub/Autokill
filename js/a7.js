/* =====================================================================================
   CARTERA DE SISTEMAS (rediseño, 30/11)
   Lo que se aprendió (y lo que dicen los que llevan años en trading algorítmico):
   - pocos mercados, bien entendidos; velas de 1 h y 4 h (en 15 min la comisión se come la ganancia);
   - una sola dirección (compras); sistemas simples, de 2-3 reglas, sin capas de filtros;
   - no fiarse de un backtest bonito: cada sistema pasa pruebas de robustez antes de operar;
   - no buscar el sistema perfecto: una CARTERA de sistemas distintos que funcionan en momentos distintos
     (tendencia, retroceso, ruptura), con el riesgo repartido y vigilados uno a uno en vivo.
   Funciona en el servidor 24/7 (y en el dispositivo si no hay servidor). Gate EU para cripto, Alpaca para bolsa.
   ===================================================================================== */
const PF_VER=4; /* v4 (01/12): de 13 a unos 100 mercados para que haya muchas más oportunidades; mismas 6 pruebas */
/* cripto: las más líquidas que se pueden comprar en Gate EU (pares en USDC); las velas se leen de Binance */
const PF_CRY=[['BTC','Bitcoin'],['ETH','Ethereum'],['SOL','Solana'],['XRP','XRP'],['BNB','BNB'],['DOGE','Dogecoin'],['ADA','Cardano'],['TRX','Tron'],['AVAX','Avalanche'],
  ['LINK','Chainlink'],['DOT','Polkadot'],['LTC','Litecoin'],['BCH','Bitcoin Cash'],['NEAR','Near'],['ATOM','Cosmos'],['UNI','Uniswap'],['FIL','Filecoin'],['ICP','Internet Computer'],
  ['APT','Aptos'],['ARB','Arbitrum'],['OP','Optimism'],['INJ','Injective'],['SUI','Sui'],['RENDER','Render'],['FET','Fetch.ai'],['SHIB','Shiba Inu'],['PEPE','Pepe'],['TIA','Celestia'],
  ['SEI','Sei'],['STX','Stacks'],['ALGO','Algorand'],['LDO','Lido'],['CRV','Curve'],['RUNE','THORChain'],['WIF','dogwifhat'],['ENA','Ethena']];
/* bolsa de EE. UU. en Alpaca: índices, sectores, materias primas, bonos y las acciones con más volumen */
const PF_STK=[['SPY','S&P 500 (SPY)'],['QQQ','Nasdaq 100 (QQQ)'],['DIA','Dow Jones (DIA)'],['IWM','Pequeñas empresas (IWM)'],['SH','S&P 500 inverso (SH)'],
  ['GLD','Oro (GLD)'],['SLV','Plata (SLV)'],['USO','Petróleo (USO)'],['GDX','Mineras de oro (GDX)'],['TLT','Bonos EE. UU. 20 años (TLT)'],['VGK','Bolsa europea (VGK)'],['EEM','Emergentes (EEM)'],
  ['EWZ','Brasil (EWZ)'],['FXI','China (FXI)'],['XLE','Energía (XLE)'],['XLK','Tecnología (XLK)'],['XLF','Bancos (XLF)'],['XLV','Salud (XLV)'],['XLI','Industria (XLI)'],['XLY','Consumo (XLY)'],
  ['XLU','Eléctricas (XLU)'],['SMH','Semiconductores (SMH)'],['XBI','Biotecnología (XBI)'],['KRE','Bancos regionales (KRE)'],['ARKK','Innovación (ARKK)'],
  ['AAPL','Apple'],['MSFT','Microsoft'],['NVDA','Nvidia'],['AMZN','Amazon'],['GOOGL','Alphabet'],['META','Meta'],['TSLA','Tesla'],['AVGO','Broadcom'],['AMD','AMD'],['NFLX','Netflix'],
  ['ORCL','Oracle'],['CRM','Salesforce'],['ADBE','Adobe'],['INTC','Intel'],['QCOM','Qualcomm'],['MU','Micron'],['PLTR','Palantir'],['COIN','Coinbase'],['MSTR','MicroStrategy'],
  ['UBER','Uber'],['SHOP','Shopify'],['SMCI','Supermicro'],['ARM','Arm'],['PYPL','PayPal'],['JPM','JPMorgan'],['BAC','Bank of America'],['GS','Goldman Sachs'],['V','Visa'],['MA','Mastercard'],
  ['UNH','UnitedHealth'],['LLY','Eli Lilly'],['MRK','Merck'],['ABBV','AbbVie'],['PFE','Pfizer'],['XOM','Exxon'],['CVX','Chevron'],['WMT','Walmart'],['COST','Costco'],['HD','Home Depot'],
  ['KO','Coca-Cola'],['PEP','PepsiCo'],['MCD','McDonald\'s'],['NKE','Nike'],['DIS','Disney'],['BA','Boeing'],['CAT','Caterpillar'],['GE','GE Aerospace'],['RIVN','Rivian'],['SOFI','SoFi'],['HOOD','Robinhood']];
const PF_MK=[...PF_CRY.map(([b,n])=>({k:'BN:'+b+'USDT',n})),...PF_STK.map(([b,n])=>({k:'AL:'+b,n}))];
const PF_TF=['1h','4h'];
/* tres sistemas de libro, con sus parámetros clásicos (no se optimizan: así no se ajustan al pasado) */
const PF_SYS={
  T:{name:'Tendencia',desc:'compra cuando la media de 20 está por encima de la de 50 y el precio por encima de la de 200 (en cuanto se cumplen las dos); sale cuando vuelve a cruzar hacia abajo o salta el stop móvil (3 ATR)',p:{f:20,s:50,l:200,stop:2,trail:3}},
  R:{name:'Retroceso',desc:'con el precio sobre la media de 200, compra cuando el RSI de 2 baja de 10 (caída corta dentro de la subida); sale al cerrar sobre la media de 5 o a las 10 velas',p:{l:200,lo:10,ex:5,max:10,stop:3}},
  B:{name:'Ruptura',desc:'compra cuando el cierre supera el máximo de las 55 velas anteriores; sale cuando cierra bajo el mínimo de las 20 anteriores',p:{hi:55,lo:20,stop:2}}};
const PF_RISK=.06,PF_RMAX=.01,PF_RMIN=.005; /* riesgo total abierto a la vez como máximo, y riesgo por operación (entre 0,5 % y 1 %) */
const pfOf=()=>S.pf||(S.pf={ver:0,at:0,combos:{},run:null,last:{},act:{}});
const pfMode=()=>S.settings.engine!=='anterior';
const pfId=(s,k,tf)=>s+'|'+k+'|'+tf;
const pfMk=k=>PF_MK.find(m=>m.k===k)||{n:base(k)};
const pfAct=()=>S.running&&alive().length>0&&!(typeof REM!=='undefined'&&REM.on)&&!(typeof srvLive==='function'&&srvLive());
const PFH={}; /* velas en memoria: PFH[k][tf] = [{t,o,h,l,c}] solo cerradas (no se guardan en el estado: se descargan al arrancar) */
/* los valores de bolsa que no estaban en la lista de ETF inversos necesitan su ficha (mercado, sesión) */
function pfMeta(){for(const m of PF_MK)if(m.k.startsWith('AL:')&&!market.meta[m.k])market.meta[m.k]={name:m.k.slice(3),cat:'Acciones',vol:0,sess:'us'};}
/* coste por lado: comisión del bróker + medio diferencial + deslizamiento */
const pfCost=k=>k.startsWith('AL:')?.0003:(typeof gateFee==='function'?gateFee():.001)+.0005;

/* ---------- indicadores (series completas) ---------- */
function emaS(v,n){const o=new Array(v.length).fill(NaN),a=2/(n+1);let e=NaN;for(let i=0;i<v.length;i++){if(i===n-1){let s=0;for(let j=0;j<n;j++)s+=v[j];e=s/n;}else if(i>=n)e=v[i]*a+e*(1-a);o[i]=e;}return o;}
function smaS(v,n){const o=new Array(v.length).fill(NaN);let s=0;for(let i=0;i<v.length;i++){s+=v[i];if(i>=n)s-=v[i-n];if(i>=n-1)o[i]=s/n;}return o;}
function rsiS(c,n){const o=new Array(c.length).fill(NaN);let g=0,l=0;for(let i=1;i<c.length;i++){const d=c[i]-c[i-1],up=Math.max(d,0),dn=Math.max(-d,0);
  if(i<=n){g+=up/n;l+=dn/n;if(i===n)o[i]=l===0?100:100-100/(1+g/l);}else{g=(g*(n-1)+up)/n;l=(l*(n-1)+dn)/n;o[i]=l===0?100:100-100/(1+g/l);}}return o;}
function atrS(h,l,c,n=14){const o=new Array(c.length).fill(NaN);let a=NaN,s=0;for(let i=1;i<c.length;i++){const tr=Math.max(h[i]-l[i],Math.abs(h[i]-c[i-1]),Math.abs(l[i]-c[i-1]));
  if(i<=n){s+=tr;if(i===n){a=s/n;o[i]=a;}}else{a=(a*(n-1)+tr)/n;o[i]=a;}}return o;}
/* máximo / mínimo de las n velas ANTERIORES (sin la actual) */
function hhS(h,n){const o=new Array(h.length).fill(NaN);for(let i=n;i<h.length;i++){let m=-Infinity;for(let j=i-n;j<i;j++)if(h[j]>m)m=h[j];o[i]=m;}return o;}
function llS(l,n){const o=new Array(l.length).fill(NaN);for(let i=n;i<l.length;i++){let m=Infinity;for(let j=i-n;j<i;j++)if(l[j]<m)m=l[j];o[i]=m;}return o;}

/* ---------- reglas de cada sistema sobre una serie ---------- */
function pfPrep(s,bars,p){
  const c=bars.map(b=>b.c),h=bars.map(b=>b.h),l=bars.map(b=>b.l),I={c,h,l,atr:atrS(h,l,c,14)};
  if(s==='T'){I.f=emaS(c,p.f);I.s=emaS(c,p.s);I.L=emaS(c,p.l);}
  if(s==='R'){I.L=smaS(c,p.l);I.r=rsiS(c,2);I.x=smaS(c,p.ex);}
  if(s==='B'){I.hh=hhS(h,p.hi);I.ll=llS(l,p.lo);}
  return I;
}
const pfWarm=(s,p)=>s==='T'?p.l+2:s==='R'?p.l+2:Math.max(p.hi,p.lo)+15;
function pfEntry(s,I,i,p){
  if(!(I.atr[i]>0))return false;
  if(s==='T'){const A=j=>I.f[j]>I.s[j]&&I.c[j]>I.L[j];return A(i)&&!A(i-1);} /* entra cuando por fin se cumplen las dos cosas a la vez */
  if(s==='R')return I.c[i]>I.L[i]&&I.r[i]<p.lo;
  if(s==='B')return I.c[i]>I.hh[i];
  return false;
}
function pfExit(s,I,i,p,bars){
  if(s==='T')return I.f[i]<I.s[i];
  if(s==='R')return I.c[i]>I.x[i]||bars>=p.max;
  if(s==='B')return I.c[i]<I.ll[i];
  return false;
}
/* stop móvil al cierre de cada vela (solo Tendencia; los otros salen por su regla) */
function pfTrail(s,I,i,p,pos){if(s==='T'){pos.hc=Math.max(pos.hc||pos.e,I.c[i]);return Math.max(pos.stop,pos.hc-p.trail*I.atr[i]);}return pos.stop;}

/* ---------- backtest de una combinación: entra y sale al precio de apertura de la vela siguiente; el stop, dentro de la vela
   (si abre por debajo, al precio de apertura: hueco). Costes reales por lado. Resultado de cada operación en R y en %. ---------- */
function pfBacktest(s,bars,p,cost){
  const I=pfPrep(s,bars,p),T=[],w=pfWarm(s,p);let pos=null,pend=false;
  for(let i=w;i<bars.length;i++){
    const b=bars[i],fin=x=>{const r=(x-pos.e)/pos.r-cost*(pos.e+x)/pos.r;T.push({t0:pos.t,t1:b.t,r,ret:x/pos.e-1-2*cost,n:pos.n});pos=null;};
    if(pend){pend=false;const a=I.atr[i-1];if(a>0)pos={e:b.o,r:p.stop*a,stop:b.o-p.stop*a,t:b.t,n:0};}
    if(pos&&pos.x){fin(b.o);}
    if(pos&&b.l<=pos.stop){fin(Math.min(b.o,pos.stop));}
    if(pos){pos.n++;if(pfExit(s,I,i,p,pos.n))pos.x=1;else pos.stop=pfTrail(s,I,i,p,pos);}
    if(!pos&&pfEntry(s,I,i,p)&&i<bars.length-1)pend=true;
  }
  return T;
}
/* números de una lista de operaciones */
function pfStats(T){
  const n=T.length,rs=T.map(x=>x.r),win=rs.filter(r=>r>0),loss=rs.filter(r=>r<=0),gw=win.reduce((a,b)=>a+b,0),gl=-loss.reduce((a,b)=>a+b,0);
  let eq=0,pk=0,dd=0;for(const r of rs){eq+=r;pk=Math.max(pk,eq);dd=Math.max(dd,pk-eq);}
  return {n,exp:n?rs.reduce((a,b)=>a+b,0)/n:0,pf:gl>0?gw/gl:gw>0?9:0,win:n?win.length/n:0,dd,sum:eq};
}
/* generador pseudoaleatorio con semilla (para que las pruebas se puedan repetir) */
function pfRng(seed){let x=seed>>>0||1;return()=>{x^=x<<13;x>>>=0;x^=x>>17;x^=x<<5;x>>>=0;return x/4294967296;};}
/* Monte Carlo: 1000 órdenes al azar de las mismas operaciones → caída máxima que no se supera en el 95 % de los casos;
   y remuestreo con reposición → probabilidad de que la ganancia media sea positiva */
function pfMC(T){
  const rs=T.map(x=>x.r),n=rs.length,R=pfRng(n*7919+13),dds=[],means=[];
  for(let k=0;k<1000;k++){let eq=0,pk=0,dd=0;const a=rs.slice();for(let i=n-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
    for(const r of a){eq+=r;pk=Math.max(pk,eq);dd=Math.max(dd,pk-eq);}dds.push(dd);
    let s=0;for(let i=0;i<n;i++)s+=rs[Math.floor(R()*n)];means.push(s/n);}
  dds.sort((x,y)=>x-y);means.sort((x,y)=>x-y);
  return {dd95:dds[Math.floor(.95*dds.length)],pPos:means.filter(m=>m>0).length/means.length,lo5:means[Math.floor(.05*means.length)]};
}
const pfScale=(p,f)=>{const o={};for(const x in p)o[x]=['stop','trail','lo'].includes(x)?p[x]:Math.max(2,Math.round(p[x]*f));return o;};
/* LAS PRUEBAS DE ROBUSTEZ: todas tienen que pasar */
function pfRobust(s,bars,k){
  const p=PF_SYS[s].p,cost=pfCost(k),T=pfBacktest(s,bars,p,cost),st=pfStats(T),why=[],res={n:st.n,exp:+st.exp.toFixed(3),pf:+st.pf.toFixed(2),win:+st.win.toFixed(2),dd:+st.dd.toFixed(1)};
  if(bars.length<500){res.on=false;res.why=['pocas velas de historia ('+bars.length+')'];return res;}
  const t0=bars[0].t,t1=bars[bars.length-1].t;res.days=Math.round((t1-t0)/864e5);
  /* 1) suficientes operaciones */
  if(st.n<30)why.push(`pocas operaciones en ${res.days} días (${st.n}; pide 30)`);
  /* 2) gana en conjunto después de costes */
  if(st.pf<1.15||st.exp<=0)why.push(`no gana lo bastante tras costes (factor de beneficio ${st.pf.toFixed(2)}; pide 1,15)`);
  /* 3) fuera de muestra: el último 30 % del tiempo, que no se usó para nada, también gana */
  const cut=t0+(t1-t0)*.7,oos=pfStats(T.filter(x=>x.t0>=cut));res.oos={n:oos.n,pf:+oos.pf.toFixed(2),exp:+oos.exp.toFixed(3)};
  if(oos.n<6||oos.pf<1||oos.exp<=0)why.push(`en el último 30 % del tiempo no gana (factor ${oos.pf.toFixed(2)} en ${oos.n} operaciones)`);
  /* 4) por periodos: 4 tramos iguales, gana en al menos 3 */
  const per=[0,1,2,3].map(q=>{const a=t0+(t1-t0)*q/4,b=t0+(t1-t0)*(q+1)/4;return +T.filter(x=>x.t0>=a&&x.t0<b).reduce((u,x)=>u+x.r,0).toFixed(1);});
  res.per=per;if(per.filter(v=>v>0).length<3)why.push(`solo gana en ${per.filter(v=>v>0).length} de 4 periodos`);
  /* 5) vecindad de parámetros: con todos los periodos un 20 % más cortos y más largos sigue ganando (no es un ajuste fino a la suerte) */
  const nb=[.8,1.2].map(f=>pfStats(pfBacktest(s,bars,pfScale(p,f),cost)).pf);res.nb=nb.map(x=>+x.toFixed(2));
  if(nb.some(x=>x<1))why.push(`con parámetros un 20 % distintos deja de ganar (factores ${nb.map(x=>x.toFixed(2)).join(' y ')})`);
  /* 6) Monte Carlo: la ganancia media es positiva en al menos el 90 % de los remuestreos */
  if(st.n>=10){const mc=pfMC(T);res.dd95=+mc.dd95.toFixed(1);res.pPos=+mc.pPos.toFixed(2);res.lo5=+mc.lo5.toFixed(3);if(mc.pPos<.9)why.push(`en el remuestreo solo gana el ${Math.round(mc.pPos*100)} % de las veces (pide 90 %)`);}
  res.on=!why.length;res.why=why;return res;
}

/* ---------- datos: historia de unos 2 años y actualización ---------- */
const PF_DAYS=tf=>tf==='4h'?1825:730; /* 4 h: unos 5 años; 1 h: unos 2 años */
const pfSleep=ms=>new Promise(r=>setTimeout(r,ms));
async function pfFetchBN(k,tf,from){
  const sym=k.slice(3),ms=TF_MS[tf],out=[];let st=from;
  for(let g=0;g<60&&st<Date.now()-ms;g++){
    const r=await jget(`/api/v3/klines?symbol=${sym}&interval=${tf}&startTime=${Math.floor(st)}&limit=1000`);
    if(!Array.isArray(r)||!r.length)break;
    for(const x of r)if(+x[6]<Date.now())out.push({t:+x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],v:+x[5]});
    st=+r[r.length-1][0]+ms;if(r.length<1000)break;await pfSleep(250);
  }
  return out;
}
/* bolsa: barras de 1 h de Alpaca (solo la sesión normal); las de 4 h se forman con ellas: 9:30-13:30 y 13:30-16:00 (hora de Nueva York) */
async function pfFetchAL(k,from){
  const sym=k.slice(3),out=[];let tok=null;
  for(let g=0;g<60;g++){
    const r=await alData(`/v2/stocks/${sym}/bars?timeframe=1Hour&feed=iex&adjustment=all&limit=10000&start=${new Date(from).toISOString()}${tok?'&page_token='+encodeURIComponent(tok):''}`);
    for(const b of (r&&r.bars)||[]){const t=Date.parse(b.t);if(t+3600e3<=Date.now()&&sessOpen('us',t+59*60e3))out.push({t,o:+b.o,h:+b.h,l:+b.l,c:+b.c,v:+b.v||0});}
    tok=r&&r.next_page_token;if(!tok)break;await pfSleep(300);
  }
  return out;
}
function pfAgg4(h1){
  const days={},out=[];for(const b of h1){const d=new Date(b.t).toISOString().slice(0,10);(days[d]=days[d]||[]).push(b);}
  const now=Date.now(),open=sessOpen('us',now),today=new Date(now).toISOString().slice(0,10);
  for(const d of Object.keys(days).sort()){const L=days[d].sort((x,y)=>x.t-y.t),A=L.slice(0,4),B=L.slice(4);
    const mk=x=>({t:x[0].t,o:x[0].o,h:Math.max(...x.map(y=>y.h)),l:Math.min(...x.map(y=>y.l)),c:x[x.length-1].c,v:x.reduce((u,y)=>u+(y.v||0),0)});
    if(A.length===4)out.push(mk(A));else if(A.length&&(d!==today||!open))out.push(mk(A));
    if(B.length&&(d!==today||!open))out.push(mk(B));}
  return out;
}
async function pfLoad(k,full){
  const H=PFH[k]||(PFH[k]={}),now=Date.now();
  if(k.startsWith('AL:')){
    if(typeof alData!=='function')throw new Error('sin datos de Alpaca en este dispositivo');
    const have=H.h1||[],from=full||!have.length?now-PF_DAYS('4h')*864e5:have[have.length-1].t-2*86400e3;
    const nw=await pfFetchAL(k,from),m=new Map((full?[]:have).map(b=>[b.t,b]));nw.forEach(b=>m.set(b.t,b));
    H.h1=[...m.values()].sort((x,y)=>x.t-y.t);H['1h']=H.h1.filter(b=>b.t>=now-PF_DAYS('1h')*864e5);H['4h']=pfAgg4(H.h1);
  }else for(const tf of PF_TF){
    const have=H[tf]||[],from=full||!have.length?now-PF_DAYS(tf)*864e5:have[have.length-1].t-3*TF_MS[tf];
    const nw=await pfFetchBN(k,tf,from),m=new Map((full?[]:have).map(b=>[b.t,b]));nw.forEach(b=>m.set(b.t,b));
    H[tf]=[...m.values()].sort((x,y)=>x.t-y.t);
  }
  H.at=now;
}

/* ---------- validación de toda la cartera (al arrancar si no hay resultados y cada semana) ---------- */
let PF_BUSY=false;
/* only: lista de mercados a volver a probar (los que se quedaron sin historia por un fallo de datos); sin ella, todos */
async function pfValidate(why,only){
  if(PF_BUSY)return;PF_BUSY=true;const F=pfOf(),part=Array.isArray(only)&&only.length>0,MK=part?PF_MK.filter(m=>only.includes(m.k)):PF_MK,combos={},tot=MK.length;
  F.run={at:Date.now(),done:0,tot,why};
  try{
    pfMeta();
    for(const m of MK){
      if(m.k.startsWith('BN:')&&typeof gatePairs==='function'&&gatePairs()&&!gatePair(m.k)){for(const tf of PF_TF)for(const s in PF_SYS)combos[pfId(s,m.k,tf)]={k:m.k,tf,s,on:false,why:['no se puede comprar en Gate EU']};F.run.done++;continue;}
      try{await pfLoad(m.k,true);}catch(e){for(const tf of PF_TF)for(const s in PF_SYS)combos[pfId(s,m.k,tf)]={k:m.k,tf,s,on:false,why:['sin historia: '+((e&&e.message)||e)]};F.run.done++;continue;}
      for(const tf of PF_TF)for(const s in PF_SYS){const bars=PFH[m.k][tf]||[];combos[pfId(s,m.k,tf)]=Object.assign({k:m.k,tf,s},pfRobust(s,bars,m.k));await pfSleep(20);}
      if(!PF_TF.some(tf=>Object.keys(PF_SYS).some(s=>combos[pfId(s,m.k,tf)].on))&&!(pfAgent()||{positions:[]}).positions.some(p=>p.sym===m.k))delete PFH[m.k]; /* sin sistema activo: sus velas no se guardan (memoria del servidor) */
      F.run.done++;
    }
    const old=F.combos||{};
    for(const id in combos){const o=old[id];if(o&&o.live)combos[id].live=o.live;}
    if(part){const nw=Object.assign({},old,combos),on=Object.values(combos).filter(c=>c.on),still=Object.values(combos).filter(c=>pfNoHist(c)).length;F.combos=nw;F.run=null;
      if(still<Object.keys(combos).length)L(null,'evolve',`Cartera de sistemas: se vuelven a probar ${MK.length} mercados que se habían quedado sin velas por un fallo de datos (${why}). Pasan las pruebas ${on.length}: ${on.map(c=>PF_SYS[c.s].name+' en '+pfMk(c.k).n+' '+c.tf).join(', ')||'ninguno'}.${still?` Siguen sin velas ${Math.round(still/(PF_TF.length*Object.keys(PF_SYS).length))} mercados; se reintenta en 20 min.`:''} En total operan ${Object.values(nw).filter(c=>c.on&&!c.off).length} sistemas.`);
      return;}
    F.combos=combos;F.ver=PF_VER;F.at=Date.now();F.run=null;
    const on=Object.values(combos).filter(c=>c.on);
    L(null,'evolve',`Cartera de sistemas: probados ${Object.keys(combos).length} (3 sistemas × ${PF_MK.length} mercados × 1 h y 4 h) con velas reales (unos 2 años en 1 h y 5 en 4 h) y costes reales. Pasan todas las pruebas de robustez ${on.length}: ${on.map(c=>PF_SYS[c.s].name+' en '+pfMk(c.k).n+' '+c.tf).join(', ')||'ninguno'}. Solo esos operan; el riesgo se reparte entre ellos.`);
  }catch(e){F.run=null;L(null,'info','Cartera de sistemas: la validación falló ('+((e&&e.message)||e)+'); se reintenta en 1 h.');F.retry=Date.now()+3600e3;}
  finally{PF_BUSY=false;}
}
const pfNoHist=c=>(c.why||[]).some(w=>/^sin historia/.test(w));
/* riesgo por operación de cada sistema activo: el total (si todo estuviera abierto) no pasa del 6 % y ninguno pasa del 1 % */
function pfRiskEach(){const n=Object.values(pfOf().combos).filter(c=>c.on&&!c.off).length;return n?Math.min(PF_RMAX,Math.max(PF_RMIN,PF_RISK/n)):0;}
/* riesgo de lo que ya está abierto (lo que se perdería si saltaran todos los stops), en tanto por uno del capital */
function pfRiskOpen(a){const e=typeof eq==='function'?eq(a):a.cash;if(!(e>0))return 0;return a.positions.filter(p=>p.sys).reduce((t,p)=>t+Math.max(0,(p.entry-p.stop)*p.qty),0)/e;}

/* ---------- en vivo ---------- */
function pfAgent(){return alive().find(a=>a.id===0)||alive()[0];}
function pfPos(a,id){return a.positions.find(p=>p.sys===id);}
async function pfPx(k){
  if(pxFresh(k,60000))return market.price[k];
  if(k.startsWith('AL:')&&typeof alData==='function'){const j=await alData('/v2/stocks/trades/latest?feed=iex&symbols='+k.slice(3));const t=j&&j.trades&&j.trades[k.slice(3)];if(t&&+t.p>0){setPx(k,+t.p);return +t.p;}}
  const H=PFH[k],b=H&&H['1h']&&H['1h'][H['1h'].length-1];return b?b.c:null;
}
async function pfOpen(a,c,id,I,i){
  const k=c.k,sp=PF_SYS[c.s].p;if(!isOpen(k))return 'mercado cerrado';
  if(a.positions.some(p=>p.sym===k))return 'ya hay una posición en '+pfMk(k).n;
  const price=await pfPx(k);if(!(price>0))return 'sin precio';
  const r=pfRiskEach(),T=TIER[a.tier]||{risk:1};if(!(r>0))return 'sin riesgo asignado';
  if(pfRiskOpen(a)+r>PF_RISK+1e-9)return `ya hay ${Math.round(pfRiskOpen(a)*1000)/10} % del capital en riesgo en otras posiciones (máximo ${PF_RISK*100} %)`;
  const P={stopATR:sp.stop,riskPct:r/(T.risk||1),maxPosPct:.3,tpATR:2*sp.stop,maxHold:1e6,trailATR:sp.trail||3};
  const an={sym:k,side:'long',tf:c.tf,price,atr:I.atr[i],score:100,sysName:PF_SYS[c.s].name,pbFill:true};
  const err=openPosRaw(a,an,P);if(err)return err;
  const p=a.positions.find(x=>x.sym===k&&!x.sys);if(p){p.sys=id;p.hc=p.entry;p.until=Date.now()+3650*864e5;p.sysBars=0;p.krT=(pfOf().act[id]||{}).tb||bars0(c);const q=(pfOf().krSig||{})[id];if(q&&q.t===p.krT)p.krv=q.v;const q2=(pfOf().cmSig||{})[id];if(q2&&q2.t===p.krT)p.cmv=q2.v;}
  return null;
}
/* comprueba cada combinación activa con la última vela cerrada */
async function pfStep(){
  const a=pfAgent(),F=pfOf();if(!a)return;
  for(const id in F.combos){
    const c=F.combos[id],H=PFH[c.k],bars=H&&H[c.tf];if(!bars||bars.length<300)continue;
    const p=pfPos(a,id),i=bars.length-1,last=bars[i].t,sp=PF_SYS[c.s].p;
    if(F.last[id]===last&&!(F.act[id]))continue;
    const I=pfPrep(c.s,bars,sp);
    if(F.last[id]!==last){F.st=F.st||{};F.st[id]={t:last,nx:last+2*TF_MS[c.tf],txt:pfWhy(c.s,I,i,sp,c.k)};}
    if(F.last[id]!==last){F.last[id]=last;
      if(p){p.sysBars=(p.sysBars||0)+1;
        if(pfExit(c.s,I,i,sp,p.sysBars))F.act[id]={x:1,t:Date.now()};
        else if(c.s==='T'){p.hc=Math.max(p.hc||p.entry,I.c[i]);const ns=Math.max(p.stop,p.hc-sp.trail*I.atr[i]);if(ns>p.stop){p.stop=ns;syncStop(p);}}
      }else if(c.on&&!c.off&&pfEntry(c.s,I,i,sp)){F.act[id]={e:1,t:Date.now(),i,tb:last};pfKrAsk(id,c,bars);pfCmAsk(id,c,bars,I,i,sp);}
    }
    const A=F.act[id];if(!A)continue;
    /* la orden se ejecuta en cuanto el mercado está abierto; una entrada caduca si pasa una vela entera sin poder hacerse */
    if(A.x){if(!p){delete F.act[id];continue;}if(isOpen(c.k)){closePos(a,p,`${PF_SYS[c.s].name}: señal de salida (velas de ${c.tf})`);delete F.act[id];}continue;}
    if(A.e){if(p||Date.now()-A.t>(c.k.startsWith('AL:')?4*864e5:TF_MS[c.tf])){delete F.act[id];continue;}if(!isOpen(c.k))continue;
      const err=await pfOpen(a,c,id,I,i);delete F.act[id];
      if(err)L(a,'reject',`${pfMk(c.k).n}: señal de ${PF_SYS[c.s].name} (${c.tf}) sin comprar: ${err}`);}
  }
}
/* ---------- Kronos EN SOMBRA (01/12) ----------
   Con cada señal de compra de la cartera se le pregunta a Kronos qué prevé para las próximas 6 velas.
   NO decide nada: la compra se hace igual. Su opinión queda apuntada en la operación y, al cerrarse, se ve si acertó.
   Con 30 operaciones se compara: si las que él veía «en contra» salieron claramente peor, se podrá usar como filtro. */
const bars0=c=>{const H=PFH[c.k],b=H&&H[c.tf];return b&&b.length?b[b.length-1].t:0;};
function pfKrUrl(){try{const u=cleanUrl(kset().url);return /^https?:\/\/\S+$/.test(u)?u:'';}catch(e){return '';}}
async function pfKrAsk(id,c,bars,tries=0){
  const F=pfOf(),u=pfKrUrl();if(!u||!bars||bars.length<60)return;
  const t=bars[bars.length-1].t;F.krSig=F.krSig||{};
  try{
    const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),120000);let j;
    try{const r=await fetch(u+'/forecast',{method:'POST',headers:{'Content-Type':'application/json'},signal:ctl.signal,
        body:JSON.stringify({pred_len:6,samples:8,series:[{id,tf_ms:TF_MS[c.tf],candles:bars.slice(-200).map(b=>[b.t,b.o,b.h,b.l,b.c,b.v||0])}]})});
      j=await r.json();if(r.status===503&&tries<3){setTimeout(()=>pfKrAsk(id,c,bars,tries+1),60e3);return;}if(!r.ok)throw new Error(j.error||('HTTP '+r.status));}
    finally{clearTimeout(to);}
    const x=j.results&&j.results[id];if(!x)throw new Error('sin respuesta para este mercado');
    const cost=2*pfCost(c.k),v=x.ret>cost&&x.up>=.6?'a favor':x.ret<-cost&&x.up<=.4?'en contra':'neutral';
    F.krSig[id]={t,v,ret:x.ret,up:x.up,at:Date.now()};
    const a=pfAgent(),p=a&&a.positions.find(q=>q.sys===id&&q.krT===t);if(p)p.krv=v;
    L(null,'info',`Kronos (en sombra) sobre la señal de ${PF_SYS[c.s].name} en ${pfMk(c.k).n} ${c.tf}: ${v} (prevé ${(x.ret*100).toFixed(2).replace('.',',')} % en 6 velas; ${Math.round(x.up*100)} % de sus escenarios al alza). No cambia nada: solo se apunta para ver si acierta.`);
  }catch(e){F.krErr={at:Date.now(),msg:(e&&e.name==='AbortError')?'no responde a tiempo':(e&&e.message)||String(e)};}
}
/* ---------- COMITÉ DE 12 INVERSORES EN SOMBRA (15/12) ----------
   Con cada señal de compra, el servidor pregunta a Claude qué votaría cada uno de 12 estilos de inversión
   (Buffett, Munger, Graham, Lynch, Fisher, Burry, Ackman, Cathie Wood, Druckenmiller, Soros, Dalio, Livermore).
   NO decide nada: la compra se hace igual. Los votos se apuntan en la operación y, con 30 cerradas, se mira
   quién habría evitado pérdidas con sus «en contra». Solo en el servidor (comiteVoto) y con ANTHROPIC_API_KEY. */
const CM_N=()=>typeof comiteNombres==='object'&&comiteNombres?comiteNombres:{};
async function pfCmAsk(id,c,bars,I,i,sp){
  if(typeof comiteVoto!=='function'||!bars||!bars.length)return;
  const F=pfOf(),t=bars[bars.length-1].t,pr=I.c[i],atr=I.atr[i],stop=pr-sp.stop*atr,m=pfMk(c.k),f=x=>px(x);
  const sal={T:'sale cuando la media de 20 cruza bajo la de 50 o salta el stop móvil de 3 ATR',R:'sale al cerrar sobre la media de 5 o a las 10 velas',B:'sale al cerrar bajo el mínimo de las 20 velas anteriores'}[c.s];
  const signal=`sistema «${PF_SYS[c.s].name}» (${PF_SYS[c.s].desc}) en velas de ${c.tf}: compra a ${f(pr)} con stop en ${f(stop)} (${((1-stop/pr)*100).toFixed(1).replace('.',',')} % por debajo); ${sal}. Arriesga como mucho un 1 % del capital.`;
  try{
    const r=await comiteVoto({k:c.k,name:m.n,cls:c.k.startsWith('BN:')?'Cripto':'Acciones',sym:c.k.startsWith('BN:')?c.k.slice(3).replace(/USDT$/,''):c.k.slice(3),signal});
    const vs=Object.values(r.v),nf=vs.filter(x=>x==='f').length,nc=vs.filter(x=>x==='c').length,nn=vs.length-nf-nc,N=CM_N();
    F.cmSig=F.cmSig||{};F.cmSig[id]={t,v:r.v,at:Date.now()};
    for(const k in F.cmSig)if(Date.now()-(F.cmSig[k].at||0)>30*864e5)delete F.cmSig[k];
    const a=pfAgent(),p=a&&a.positions.find(q=>q.sys===id&&q.krT===t);if(p)p.cmv=r.v;
    const who=x=>Object.entries(r.v).filter(([k,v])=>v===x).map(([k])=>(N[k]||k).split(' ').pop()).join(', ');
    L(null,'info',`Comité de 12 (en sombra) sobre la señal de ${PF_SYS[c.s].name} en ${m.n} ${c.tf}: ${nf} a favor${nf?' ('+who('f')+')':''}, ${nc} en contra${nc?' ('+who('c')+')':''}, ${nn} neutral. ${r.resumen} No cambia nada: solo se apunta para ver quién acierta.`);
  }catch(e){F.cmErr={at:Date.now(),msg:(e&&e.message)||String(e)};}
}
/* con 30 operaciones cerradas con votos (y luego cada 30 más): quién habría evitado pérdidas con sus «en contra» */
function pfCmStats(){
  const H=(typeof histOf==='function'?histOf():[]).filter(x=>x.sys&&x.cmv),R=x=>x.Rt!=null?x.Rt:x.R,avg=L2=>{const rs=L2.map(R).filter(v=>v!=null);return {n:rs.length,exp:rs.length?rs.reduce((a,b)=>a+b,0)/rs.length:0};};
  const inv=Object.keys(CM_N()).length?Object.keys(CM_N()):[...new Set(H.flatMap(x=>Object.keys(x.cmv)))];
  const per=inv.map(id=>({id,no:avg(H.filter(x=>x.cmv[id]==='c')),si:avg(H.filter(x=>x.cmv[id]!=='c'))}));
  const may=x=>{const v=Object.values(x.cmv);return v.filter(y=>y==='c').length>v.filter(y=>y==='f').length;};
  return {n:H.length,per,may:{no:avg(H.filter(may)),si:avg(H.filter(x=>!may(x)))}};
}
function pfCmJudge(){
  const F=pfOf(),k=pfCmStats();if(k.n<30||k.n<(F.cmDone||0)+30)return;F.cmDone=k.n;
  const f=x=>(x>=0?'+':'')+x.toFixed(2).replace('.',',')+'R',N=CM_N();
  const good=k.per.filter(x=>x.no.n>=5&&x.no.exp<0&&x.no.exp<x.si.exp-.3).sort((a,b)=>a.no.exp-b.no.exp);
  L(null,'evolve',`Comité de 12 en sombra · balance de ${k.n} operaciones. Cuando la mayoría votaba «en contra» (${k.may.no.n}) salieron de media ${f(k.may.no.exp)}; el resto (${k.may.si.n}) ${f(k.may.si.exp)}. ${good.length?'Sus «en contra» habrían evitado pérdidas: '+good.map(x=>`${N[x.id]||x.id} (${x.no.n} veces, ${f(x.no.exp)} frente a ${f(x.si.exp)})`).join('; ')+'. Esos podrían pasar a filtrar compras: decídelo tú.':'Ninguno ha demostrado todavía que sus «en contra» eviten pérdidas: mejor no usarlos para decidir.'}`);
}
/* cuántas operaciones cerradas tienen opinión de Kronos y cómo salieron según lo que dijo */
function pfKrStats(){
  const H=(typeof histOf==='function'?histOf():[]).filter(x=>x.sys&&x.krv),g=v=>{const L2=H.filter(x=>(v==='en contra')===(x.krv==='en contra')),rs=L2.map(x=>x.Rt!=null?x.Rt:x.R).filter(r=>r!=null);
    return {n:L2.length,exp:rs.length?rs.reduce((a,b)=>a+b,0)/rs.length:0,pnl:L2.reduce((t,x)=>t+(x.pnl||0),0)};};
  return {n:H.length,no:g('en contra'),si:g('otro')};
}
function pfKrJudge(){
  const F=pfOf(),k=pfKrStats();if(k.n<30||F.krDone)return;F.krDone=Date.now();
  const f=x=>(x>=0?'+':'')+x.toFixed(2).replace('.',',')+'R';
  const ayuda=k.no.n>=5&&k.no.exp<0&&k.no.exp<k.si.exp-.3;
  L(null,'evolve',`Kronos en sombra · balance de ${k.n} operaciones: cuando decía «en contra» (${k.no.n}) salieron de media ${f(k.no.exp)} (${money(k.no.pnl)}); el resto (${k.si.n}) ${f(k.si.exp)} (${money(k.si.pnl)}). ${ayuda?'Sus «en contra» habrían evitado pérdidas: merece la pena usarlo como filtro.':'No ha demostrado que evite pérdidas: mejor no usarlo para decidir.'}`);
}
/* en qué punto está cada sistema activo (para el radar): qué le falta para comprar */
function pfWhy(s,I,i,p,k){
  const c=I.c[i],f=x=>px(x),pc=x=>(x>0?'+':'')+(x*100).toFixed(1).replace('.',',')+' %';
  if(s==='T'){const a=I.f[i]>I.s[i],b=c>I.L[i];return a&&b?'tendencia al alza en marcha (compra solo al empezar)':`falta: ${a?'':'media 20 sobre la de 50'}${!a&&!b?' y ':''}${b?'':'precio sobre la media de 200 ('+pc(c/I.L[i]-1)+')'}`;}
  if(s==='R'){const b=c>I.L[i];return `RSI(2) ${I.r[i].toFixed(0)} (compra bajo ${p.lo})${b?'':' · y precio bajo la media de 200'}`;}
  if(s==='B')return `cierre ${f(c)} · máximo de 55 velas ${f(I.hh[i])} (${pc(c/I.hh[i]-1)})`;
  return '';
}
/* stops: se vigilan con cada precio (no hace falta esperar al cierre de la vela) */
function pfStops(a,ps){
  for(const p of ps){if(!pxFresh(p.sym,90000))continue;const pr=market.price[p.sym];
    p.mfe=Math.max(p.mfe||0,p.risk>0?(pr-p.entry)/p.risk:0);p.mae=Math.min(p.mae||0,p.risk>0?(pr-p.entry)/p.risk:0);
    if(!isOpen(p.sym))continue;
    if(pr<=p.stop)closePos(a,p,`${(PF_SYS[(p.sys||'').split('|')[0]]||{}).name||'sistema'}: ${p.stop>p.entry?'stop móvil':'stop'}`);}
}
/* vigilancia en vivo de cada sistema: con 10 operaciones o más, si va peor de lo que el backtest daría en el 95 % de los casos, se aparta */
function pfJudge(){
  const F=pfOf(),H=typeof histOf==='function'?histOf():[];
  for(const id in F.combos){const c=F.combos[id],L2=H.filter(x=>x.sys===id&&!x.user);
    const rs=L2.map(x=>x.Rt!=null?x.Rt:x.R).filter(v=>v!=null);c.live={n:rs.length,exp:rs.length?+(rs.reduce((a,b)=>a+b,0)/rs.length).toFixed(2):0,pnl:+L2.reduce((t,x)=>t+x.pnl,0).toFixed(2)};
    if(c.on&&!c.off&&rs.length>=10&&c.lo5!=null&&c.live.exp<Math.min(0,c.lo5)){c.off={t:Date.now(),why:`en vivo ${c.live.exp}R de media en ${rs.length} operaciones, peor que lo que daba el 95 % de las pruebas`};
      L(null,'evolve',`Cartera: se aparta ${PF_SYS[c.s].name} en ${pfMk(c.k).n} ${c.tf}: ${c.off.why}. Su riesgo pasa a los demás; se revisará en la próxima validación semanal.`);}}
}
/* 7 días sin operar: lo dice en el registro, con lo que le falta a cada sistema activo (no fuerza nada: forzar compras es lo que hacía perder) */
function pfIdle(){
  const F=pfOf(),now=Date.now(),a=pfAgent();if(!a)return;F.since=F.since||now;
  const last=Math.max(F.since,...histOf().filter(x=>x.sys).map(x=>x.t0||x.t1||0),...a.positions.filter(p=>p.sys).map(p=>p.openedAt||now));
  if(a.positions.some(p=>p.sys)||now-last<7*864e5||now-(F.idleAt||0)<7*864e5)return;F.idleAt=now;
  const on=Object.entries(F.combos).filter(([id,c])=>c.on&&!c.off);
  L(a,'info',`Cartera: ${Math.round((now-last)/864e5)} días sin operar. Ningún sistema activo ha dado señal: ${on.map(([id,c])=>`${PF_SYS[c.s].name} en ${pfMk(c.k).n} ${c.tf} (${(F.st&&F.st[id]&&F.st[id].txt)||'sin datos'})`).join('; ')}. Cada semana se vuelven a probar todos los mercados por si alguno nuevo pasa las pruebas.`);
}
let PF_T=0;
async function pfTick(){
  try{
    if(!pfMode()||!pfAct())return;const F=pfOf(),now=Date.now();
    pfMeta();
    if(PF_BUSY)return;
    if((F.ver!==PF_VER||!F.at||now-F.at>7*864e5)&&!(F.retry>now)){await pfValidate(F.at?'revisión semanal':'primera validación');return;}
    /* mercados que se quedaron sin velas por un fallo de datos (p. ej. Alpaca 401 del 4 al 13/12): se reintentan cada 20 min, sin esperar a la semana */
    if(now-(F.missAt||0)>20*60e3){const miss=[...new Set(Object.values(F.combos).filter(pfNoHist).map(c=>c.k))];if(miss.length){F.missAt=now;await pfValidate('reintento cada 20 min',miss);return;}}
    if(now-PF_T>4*60e3){PF_T=now;for(const m of PF_MK){if(!Object.values(F.combos).some(c=>c.k===m.k&&(c.on||pfPos(pfAgent()||{positions:[]},pfId(c.s,c.k,c.tf)))))continue;try{await pfLoad(m.k,!PFH[m.k]);}catch(e){}}}
    await pfStep();pfJudge();pfIdle();
  }catch(e){try{reportErr(e);}catch(x){}}
}
setInterval(pfTick,60e3);setTimeout(pfTick,20e3);

/* ---------- el sistema anterior queda apagado en modo cartera ---------- */
{const s0=agentScan;agentScan=function(a,manual){if(pfMode()){ui.summary='Opera la cartera de sistemas (Tendencia, Retroceso y Ruptura en pocos mercados, velas de 1 h y 4 h). El sistema anterior de puntuación está apagado.';ui.reasons='';return;}return s0.apply(this,arguments);};}
{const m0=maybeSpawn;maybeSpawn=function(a){if(pfMode())return;return m0.apply(this,arguments);};}
{const m1=maybeEvolve;maybeEvolve=function(a){if(pfMode())return;return m1.apply(this,arguments);};}
/* las posiciones de la cartera solo las mueve su sistema: ni el gestor anterior (mitad a +1R, objetivo, cierre de sesión) ni Kronos */
const pfHide=(a,fn)=>{const sys=a.positions.filter(p=>p.sys);if(!sys.length)return fn();a.positions=a.positions.filter(p=>!p.sys);try{return fn();}finally{const rest=a.positions;a.positions=[...rest,...sys.filter(p=>!rest.includes(p))];}};
{const c0=checkExits;checkExits=function(a){if(a.status!=='alive')return;const sys=a.positions.filter(p=>p.sys);pfHide(a,()=>c0(a));if(sys.length)pfStops(a,sys.filter(p=>a.positions.includes(p)));};}
{const k0=krExit;krExit=function(a){return pfHide(a,()=>k0(a));};}
{const c7=closePos;closePos=function(a,p,reason,at,user){const sys=p&&p.sys,r=c7.apply(this,arguments);
  if(sys){const c=a.closed[0];if(c&&c.sym===p.sym)c.sys=sys;const h=S.hist&&S.hist[0];if(h&&h.sym===p.sym&&!h.sys)h.sys=sys;
    const kv=p.krv||((pfOf().krSig||{})[sys]&&pfOf().krSig[sys].t===p.krT?pfOf().krSig[sys].v:null);if(kv&&h&&h.sym===p.sym){h.krv=kv;try{pfKrJudge();}catch(e){}}
    const cv=p.cmv||((pfOf().cmSig||{})[sys]&&pfOf().cmSig[sys].t===p.krT?pfOf().cmSig[sys].v:null);if(cv&&h&&h.sym===p.sym){h.cmv=cv;try{pfCmJudge();}catch(e){}}}return r;};}

/* ---------- tarjeta en el Panel ---------- */
function pfCard(){
  const F=pfOf(),C=Object.values(F.combos||{});if(!pfMode())return '';
  const pc=v=>v==null?'—':(v>0?'+':'')+String(v).replace('.',',');
  if(!C.length)return `<div class="card"><h2>Cartera de sistemas</h2><p class="note">${F.run?`Validando: descargando unos 2 años de velas y probando cada sistema (${F.run.done}/${F.run.tot} mercados)…`:'Pendiente de la primera validación (la hace el servidor al arrancar; tarda unos minutos).'}</p></div>`;
  const on=C.filter(c=>c.on&&!c.off),r=pfRiskEach(),a=pfAgent()||{positions:[]};
  const row=c=>{const id=pfId(c.s,c.k,c.tf),p=a.positions.find(x=>x.sys===id);return `<tr><td>${PF_SYS[c.s].name}</td><td>${esc(pfMk(c.k).n)}</td><td>${c.tf}</td><td>${c.n}</td><td>${(c.pf||0).toFixed(2).replace('.',',')}</td><td>${pc(c.exp)}R</td><td>${c.oos?(c.oos.pf).toFixed(2).replace('.',','):'—'}</td><td>${c.live&&c.live.n?`${c.live.n} · ${pc(c.live.exp)}R`:'—'}</td><td>${p?'<b>abierta</b>':c.off?'apartado':'esperando'}</td></tr>`;};
  const bad=C.filter(c=>!c.on).length;
  return `<div class="card"><h2>Cartera de sistemas</h2>
  <p class="note">${on.length} de ${C.length} combinaciones han pasado las 6 pruebas de robustez y operan (riesgo ${(r*100).toFixed(2).replace('.',',')} % por operación cada una). Validado ${new Date(F.at).toLocaleDateString('es-ES')}; se repite cada semana.${F.run?` Revalidando (${F.run.done}/${F.run.tot})…`:''}</p>
  ${on.length?`<div style="overflow-x:auto"><table class="tbl"><tr><th>Sistema</th><th>Mercado</th><th>Velas</th><th>Op. prueba</th><th>Factor</th><th>Media</th><th>Últ. 30 %</th><th>En vivo</th><th>Estado</th></tr>${on.map(row).join('')}</table></div>`:'<p class="note">Ninguna combinación ha pasado todas las pruebas: con estos datos no hay un sistema fiable y el bot no opera. Es lo correcto: mejor quieto que perdiendo.</p>'}
  ${pfKrUrl()?(()=>{const k=pfKrStats(),f=x=>(x>=0?'+':'')+x.toFixed(2).replace('.',',')+'R';return `<p class="note">🔮 <b>Kronos en sombra</b> (opina, no decide): ${k.n} de 30 operaciones cerradas con su opinión.${k.n?` Cuando decía «en contra»: ${k.no.n} · ${f(k.no.exp)}; el resto: ${k.si.n} · ${f(k.si.exp)}.`:''}${F.krErr&&Date.now()-F.krErr.at<6*3600e3?' Última consulta fallida: '+esc(F.krErr.msg)+'.':''}</p>`;})():''}
  ${typeof SRV!=='undefined'&&SRV.comite&&SRV.comite.on||F.cmSig?(()=>{const k=pfCmStats(),f=x=>(x>=0?'+':'')+x.toFixed(2).replace('.',',')+'R';return `<p class="note">🏛️ <b>Comité de 12 inversores en sombra</b> (votan, no deciden): ${k.n} de 30 operaciones cerradas con sus votos.${k.n?` Con mayoría «en contra»: ${k.may.no.n} · ${f(k.may.no.exp)}; el resto: ${k.may.si.n} · ${f(k.may.si.exp)}.`:''}${F.cmErr&&Date.now()-F.cmErr.at<6*3600e3?' Última consulta fallida: '+esc(F.cmErr.msg)+'.':''}</p>`;})():''}
  <details><summary class="note">Las ${bad} descartadas y por qué</summary>${C.filter(c=>!c.on).map(c=>`<p class="note">${PF_SYS[c.s].name} · ${esc(pfMk(c.k).n)} · ${c.tf}: ${esc((c.why||[]).join('; '))}</p>`).join('')}</details>
  <details><summary class="note">Cómo funciona</summary><p class="note">Tres sistemas simples que funcionan en momentos distintos: ${Object.values(PF_SYS).map(s=>`<b>${s.name}</b>: ${s.desc}`).join('. ')}. Pruebas que debe pasar cada uno con velas reales (2 años en 1 h, 5 en 4 h) y costes reales: 30 operaciones o más; factor de beneficio 1,15 o más; gana también en el último 30 % del tiempo; gana en 3 de 4 periodos; sigue ganando con parámetros un 20 % distintos; y la ganancia media es positiva en el 90 % de 1.000 remuestreos. En vivo, si uno va peor de lo que daban sus pruebas, se aparta solo.</p></details></div>`;
}
{const r0=renderPanel;renderPanel=function(){const r=r0.apply(this,arguments);try{const el=document.getElementById('pfCard');if(el)el.innerHTML=pfCard();if(pfMode())pfRadar();}catch(e){}return r;};}
/* cuándo se revisa la próxima vela: en cripto, cada 1 h o 4 h; en bolsa solo con la sesión abierta
   (las velas de 4 h de bolsa son dos por sesión: a media sesión y al cierre) */
function pfNextTxt(c,st){
  const hm=t=>new Date(t).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});
  if(!c.k.startsWith('AL:'))return 'próxima vela '+hm(st.nx);
  if(c.tf==='4h')return 'se revisa a media sesión y al cierre de la bolsa';
  return sessOpen('us',Date.now())?'próxima vela '+hm(Math.max(st.nx,Date.now())):'se revisa al abrir la bolsa';
}
/* el radar y el texto de abajo pasan a contar el estado de la cartera (el radar de puntuaciones era del sistema anterior) */
function pfRadar(){
  const F=pfOf(),C=Object.entries(F.combos||{}),on=C.filter(([id,c])=>c.on&&!c.off),a=pfAgent()||{positions:[]},hm=t=>new Date(t).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});
  const R=document.getElementById('radar'),I=document.getElementById('scanInfo'),P=document.getElementById('posList');
  if(P&&!a.positions.length)P.innerHTML='<div class="empty">Sin posiciones. La cartera espera una señal de sus sistemas activos (se comprueba al cerrar cada vela).</div>';
  if(R)R.innerHTML=!C.length?`<div class="empty">${F.run?`Validando la cartera (${F.run.done}/${F.run.tot} mercados)…`:'Esperando la primera validación de la cartera…'}</div>`:
    on.length?on.map(([id,c])=>{const st=F.st&&F.st[id],p=a.positions.find(x=>x.sys===id);return `<div class="radar" data-chart="${esc(c.k)}"><span>${esc(pfMk(c.k).n)}<small>${PF_SYS[c.s].name} · ${c.tf}${st?' · '+pfNextTxt(c,st):''}</small></span><span style="flex:2;font-size:12px">${p?'<b>posición abierta</b>':st?esc(st.txt):'cargando velas…'}</span></div>`;}).join(''):'<div class="empty">Ningún sistema ha pasado las pruebas: no opera.</div>';
  if(I)I.textContent=C.length?`Cartera: ${on.length} sistema${on.length===1?'':'s'} activo${on.length===1?'':'s'} de ${C.length} probados. Cada uno se comprueba al cerrar su vela (1 h o 4 h); los stops se vigilan con cada precio.${F.run?' Revalidando…':''}`:'Preparando la cartera de sistemas…';
}
/* al pasar a la cartera, se anulan las órdenes límite que dejó el sistema anterior */
setTimeout(()=>{try{if(pfMode()&&S.pend&&S.pend.length){L(null,'info',`Cartera de sistemas: se anulan ${S.pend.length} órdenes límite del sistema anterior.`);S.pend=[];}}catch(e){}},5000);

/* el móvil (que ve el estado del servidor) recibe también el último precio de los mercados de la cartera */
{const e0=exportView;exportView=function(){const v=e0.apply(this,arguments);try{if(v&&v.S&&v.S.pf){const o={};for(const m of PF_MK){const H=PFH[m.k],b=H&&(H['1h']||H['4h']),p=market.price[m.k]>0?market.price[m.k]:b&&b.length?b[b.length-1].c:0;if(p>0)o[m.k]=p;}v.S.pf.px=o;}}catch(e){}return v;};}
