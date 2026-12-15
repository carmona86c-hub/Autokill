/* =====================================================================================
   LIMPIEZA DE LA PANTALLA PARA LA CARTERA DE SISTEMAS (01/12)
   Con la cartera (js/a7.js) operando, se ocultan las partes del sistema anterior que ya no hacen nada
   (puntuación, experiencia por activo, replicación e hijos, Kronos, mercados de Hyperliquid y Binance Futuros,
   velas de 1-15 min, límite de ganancia por operación…) y se pone en su lugar lo que sí opera.
   No se borra nada: con S.settings.engine='anterior' vuelve todo como estaba.
   Solo pantalla: el servidor 24/7 no carga este archivo.
   ===================================================================================== */
(function(){
const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];
const card=t=>qa('.card').find(c=>{const h=c.querySelector('h2');return h&&h.textContent.trim()===t;});
const fieldOf=id=>{const e=document.getElementById(id);return e&&e.closest('.field');};
const show=(el,on)=>{if(el)el.hidden=!on;};
const setTitle=(c,t)=>{if(!c)return;const h=c.querySelector('h2');if(!(c.dataset.t0))c.dataset.t0=h.textContent;h.textContent=t||c.dataset.t0;};

/* las tarjetas se buscan una vez (su título cambia luego) */
const C={};
function grab(){
  if(C.ok)return;C.ok=1;
  for(const t of ['Mercados vigilados','Radar del mercado','Experiencia acumulada','Mercado y costes','Mercados','Cerebro IA · Kronos','Replicación y evolución','Parámetros del agente original','Broker','Motor del agente · análisis'])C[t]=card(t);
  const n=q('.card.cap .note');if(n)C.capNote0=n.innerHTML;
  const m=C['Mercado y costes'];if(m){const ns=m.querySelectorAll('p.note');C.mcNote=ns[ns.length-1];C.mcNote0=C.mcNote&&C.mcNote.innerHTML;}
}

/* precio de un mercado de la cartera: el que manda el servidor, el último en directo o el cierre de la última vela */
function pfLastPx(k){
  const F=pfOf(),s=F.px&&F.px[k];if(s>0)return s;
  if(market.price[k]>0)return market.price[k];
  const H=typeof PFH!=='undefined'&&PFH[k],b=H&&(H['1h']||H['4h']);return b&&b.length?b[b.length-1].c:null;
}
const pfOn=()=>Object.values(pfOf().combos||{}).filter(c=>c.on&&!c.off);

/* ---------- Panel: «Mercados de la cartera» en vez de los cientos de mercados del sistema anterior ---------- */
function pfMarkets(){
  const on=pfOn(),hm=t=>new Date(t).toLocaleString('es-ES',{weekday:'short',hour:'2-digit',minute:'2-digit'});
  const row=m=>{const k=m.k,cls=k.startsWith('AL:')?'us':'24x7',o=sessOpen(cls,Date.now()),no=o?null:nextOpen(cls),p=pfLastPx(k);
    const act=on.filter(c=>c.k===k).map(c=>PF_SYS[c.s].name+' '+c.tf);
    return `<div class="srcl" data-chart="${esc(k)}" style="cursor:pointer"><span class="dot ${o?'on':''}"></span><span>${esc(m.n)}${act.length?` <span class="note">· ${esc(act.join(', '))}</span>`:''}</span><span class="note">${p?px(p)+' · ':''}${o?'abierto':no?'abre '+hm(no):'cerrado'}</span></div>`;};
  const useK=new Set(on.map(c=>c.k)),use=PF_MK.filter(m=>useK.has(m.k)),rest=PF_MK.filter(m=>!useK.has(m.k));
  const nc=PF_MK.filter(m=>m.k.startsWith('BN:')).length;
  return `<p class="note" style="margin:0 0 6px">La cartera vigila ${PF_MK.length} mercados (${nc} cripto en Gate EU, las 24 h; ${PF_MK.length-nc} acciones y ETF en Alpaca, de 15:30 a 22:00 hora de España) y opera en los ${use.length} que tienen un sistema que ha pasado las pruebas. Toca uno para ver su gráfico.</p>`+
    (use.length?use.map(row).join(''):'<div class="empty">Ningún mercado tiene todavía un sistema aprobado.</div>')+
    (rest.length?`<details style="margin-top:6px"><summary class="note" style="cursor:pointer">Los otros ${rest.length}: vigilados, sin sistema aprobado</summary>${rest.map(row).join('')}</details>`:'')+
    (typeof brokersBox==='function'?brokersBox():'');
}

/* ---------- Mercados: lo que la cartera piensa de este activo, en vez de la puntuación del sistema anterior ---------- */
function pfAsset(k){
  const F=pfOf(),u=ubase(k),m=PF_MK.find(x=>ubase(x.k)===u||x.k.split(':').pop().replace(/USDT$/,'')===u);
  if(!m)return `<p class="note" style="margin:0">La cartera no opera este activo: no está entre los ${PF_MK.length} mercados que vigila (cripto que se pueden comprar en Gate EU y acciones y ETF líquidos de Alpaca). El gráfico es solo para consultarlo.</p>`;
  const C=Object.entries(F.combos||{}).filter(([id,c])=>c.k===m.k);
  if(!C.length)return '<p class="note" style="margin:0">Pendiente de la validación de la cartera.</p>';
  const pos=(pfAgent()||{positions:[]}).positions.find(p=>p.sym===m.k&&p.sys);
  return `<p class="note" style="margin:0 0 8px"><b>${esc(m.n)}</b>: ${C.filter(([i,c])=>c.on&&!c.off).length} de ${C.length} sistemas operan aquí.${pos?' <b>Hay una posición abierta.</b>':''}</p>`+
    C.map(([id,c])=>{const ok=c.on&&!c.off,st=F.st&&F.st[id];
      return `<div class="srcl" style="align-items:flex-start"><span class="dot ${ok?'on':''}" style="margin-top:6px"></span><span><b>${PF_SYS[c.s].name} · ${c.tf}</b><br><span class="note">${ok?(st?esc(st.txt):'esperando la próxima vela'):c.off?'apartado: '+esc(c.off.why):'descartado: '+esc((c.why||[])[0]||'')+((c.why||[]).length>1?` (y ${c.why.length-1} prueba${c.why.length>2?'s':''} más)`:'')}</span></span><span class="note">${c.n||0} op. · factor ${(c.pf||0).toFixed(2).replace('.',',')}</span></div>`;}).join('')+
    '<p class="note" style="margin:8px 0 0">Son las reglas de la cartera con velas de 1 h y 4 h. Las de este gráfico pueden ser de otro marco.</p>'+
    `<div id="cmBox" data-k="${esc(m.k)}" style="margin-top:10px">${cmHtml(m.k)}</div>`;
}

/* ---------- COMITÉ DE 12 INVERSORES: qué vería cada estilo en este activo (15/12) ----------
   Lo calcula el servidor con Claude (agent/comite.js) y lo guarda 12 h. Aquí solo se pide y se muestra. */
const CMC={};
const CM_V={'a favor':['👍','var(--money)'],'en contra':['👎','var(--loss,#e5484d)'],'neutral':['➖','var(--mute)']};
function cmHtml(k){
  const ttl='<div class="lbl" style="margin-bottom:4px">🏛️ Comité de 12 inversores</div>';
  if(!(typeof REM!=='undefined'&&REM.on))return ttl+'<p class="note" style="margin:0">Funciona desde el servidor 24/7 (Ajustes → «Ver el del servidor»).</p>';
  const S2=typeof SRV!=='undefined'&&SRV.comite;
  if(S2&&!S2.on)return ttl+`<p class="note" style="margin:0">Apagado: ${esc(S2.err||'')}. Para encenderlo, pon tu clave de la API de Claude en Render como ANTHROPIC_API_KEY.</p>`;
  const c=CMC[k]||{},r=c.res;
  if(!r){
    if(c.estado==='pensando')return ttl+`<p class="note" style="margin:0">Los 12 están analizando ${esc(pfMk(k).n)}: buscan sus cuentas y noticias en la web… (suele tardar 1-2 minutos)</p>`;
    return ttl+`<p class="note" style="margin:0 0 6px">Qué vería en este activo cada uno de 12 estilos de inversión famosos (Buffett, Munger, Graham, Lynch, Fisher, Burry, Ackman, Cathie Wood, Druckenmiller, Soros, Dalio y Livermore).${c.estado==='error'?' <b>Última consulta fallida:</b> '+esc(c.motivo||''):''}</p><button class="btn" type="button" data-cm="${esc(k)}">Preguntar al comité</button>${S2?`<span class="note" style="margin-left:8px">${S2.hoy||0} de ${S2.max} consultas hoy</span>`:''}`;
  }
  const N=Object.fromEntries((c.inv||[]).map(x=>[x.id,x.n])),cnt=v=>r.votos.filter(x=>x.voto===v).length;
  const st=r.stats,pc=v=>v==null?'—':(v>0?'+':'')+String(v).replace('.',',')+' %';
  return ttl+`<p class="note" style="margin:0 0 6px"><b>${cnt('a favor')} a favor · ${cnt('en contra')} en contra · ${cnt('neutral')} neutral</b> · ${new Date(r.at).toLocaleString('es-ES',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}${c.estado==='pensando'?' · actualizando…':''}</p>
    <p style="margin:0 0 8px;font-size:13.5px">${esc(r.resumen)}</p>
    ${st?`<p class="note" style="margin:0 0 6px">Precio: 1 mes ${pc(st.cambio_1_mes_pct)} · 1 año ${pc(st.cambio_1_año_pct)} · sobre la media de 200 días ${pc(st.sobre_media_200_dias_pct)} · desde el máximo del año ${pc(st.desde_maximo_1_año_pct)}</p>`:''}
    ${r.datos&&r.datos.length?`<details style="margin:0 0 6px"><summary class="note" style="cursor:pointer">Datos que han usado</summary>${r.datos.map(d=>`<p class="note" style="margin:2px 0">· ${esc(d)}</p>`).join('')}</details>`:''}
    ${r.votos.map(v=>{const [ic,col]=CM_V[v.voto]||CM_V.neutral;return `<div style="display:grid;grid-template-columns:auto 1fr;gap:8px;padding:4px 0;border-top:1px solid var(--line,#8882)"><span title="${esc(v.voto)}">${ic}</span><span style="font-size:13px"><b>${esc(N[v.id]||v.id)}</b> <span style="color:${col}">${esc(v.voto)}</span><br><span class="note">${esc(v.motivo)}</span></span></div>`;}).join('')}
    <p class="note" style="margin:6px 0 0">Son estilos de inversión interpretados por una IA a partir de lo que esos inversores han publicado, no sus opiniones reales ni un consejo de inversión. Sus métodos son para meses o años; el bot opera en días. Para ver si sus votos sirven para operar, se apuntan en sombra en cada compra (Panel → Cartera de sistemas).</p>`;
}
function cmPaint(k){const el=document.getElementById('cmBox');if(el&&el.dataset&&el.dataset.k===k)el.innerHTML=cmHtml(k);}
async function cmFetch(k,solo){
  const c=CMC[k]||(CMC[k]={});if(c.busy)return;c.busy=true;
  try{
    for(let i=0;i<50;i++){
      const hd=REM.key?{headers:{'X-Agent-Key':REM.key}}:undefined;
      const j=await fget(cleanUrl(REM.url)+'/agent/comite?k='+encodeURIComponent(k)+(solo?'&solo=1':''),hd,30000);
      if(j.comite)SRV.comite=j.comite;
      Object.assign(c,{estado:j.estado,motivo:j.motivo||null,inv:j.inv||c.inv});if(j.res)c.res=j.res;
      cmPaint(k);if(j.estado!=='pensando')break;
      await new Promise(r=>setTimeout(r,6000));
    }
  }catch(e){c.estado='error';c.motivo=(e&&e.message)||String(e);cmPaint(k);}
  finally{c.busy=false;}
}
if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('[data-cm]');if(!b)return;e.preventDefault();e.stopPropagation();cmFetch(b.dataset.cm,false);},true);

/* ---------- menú «Modo»: solo lo que afecta a la cartera ---------- */
function pfModeBox(){
  const a=S.agents[0];
  return `<p class="note" style="margin:0 0 6px">Opera la <b>cartera de sistemas</b>: compra cuando uno de sus sistemas da señal y vende cuando da la salida o salta el stop. No hay límite de ganancia por operación: cortar las ganancias es lo que más estropea estos sistemas.</p>
    <div class="lab"><div class="lbl" style="margin-bottom:4px">Límite de pérdida por operación</div>
      <div class="pre">${[null,1,2,3,5,10].map(v=>`<button class="btn" type="button" data-ml="${v==null?'':v}" aria-pressed="${(S.settings.maxLoss||null)===v}">${v==null?'Sin límite':c2(v)}</button>`).join('')}</div>
      <div class="row" style="margin-top:6px;gap:6px"><input id="mlIn" type="number" inputmode="decimal" step="0.5" min="0.5" value="${S.settings.maxLoss?S.settings.maxLoss.toFixed(2):''}" placeholder="otra cantidad" aria-label="Pérdida máxima por operación en dólares" style="flex:1"><button class="btn" type="button" data-mlok="1">Poner</button></div>
      <p class="note" style="margin:6px 0 0">${S.settings.maxLoss?`Ninguna operación perderá más de <b>${money(S.settings.maxLoss)}</b> si salta su stop: compra menos cantidad para cumplirlo.`:`Cada operación arriesga como mucho un ${(pfRiskEach()*100).toFixed(2).replace('.',',')} % del capital si salta su stop.`}</p></div>
    <label class="note" style="display:flex;gap:8px;align-items:flex-start;margin:6px 0 2px;cursor:pointer"><input type="checkbox" id="keepIn" ${S.settings.keepProfit?'checked':''} style="margin-top:3px"><span><b>Apartar el beneficio</b>: lo que gane por encima de su capital (${money(a.initial)}) se aparta a la cartera reservada y no se usa para operar.</span></label>
    ${(a.vault||0)>=.005?`<div class="note" style="margin:6px 0 2px">🔒 <b style="color:var(--money)">Cartera reservada: ${money(a.vault)}</b> · congelada. <button class="btn" type="button" data-unv="1" style="padding:4px 10px;margin-left:4px">Liberar</button></div>`:''}`;
}

/* ---------- aplicar (cada vez que se pinta: si se vuelve al sistema anterior, todo reaparece) ---------- */
function apply(){
  grab();const pf=pfMode();
  /* Linaje (replicación e hijos): la cartera no replica */
  const nb=q('nav button[data-t="lin"]');show(nb,!pf);
  if(pf&&typeof tab!=='undefined'&&tab==='lin'){try{showTab('panel');}catch(e){}}
  /* Panel */
  show(document.getElementById('scanBtn'),!pf);
  setTitle(C['Mercados vigilados'],pf?'Mercados de la cartera':null);
  show(document.getElementById('quotesBox'),!pf);
  setTitle(C['Radar del mercado'],pf?'Sistemas activos':null);
  const cn=q('.card.cap .note');if(cn&&C.capNote0)cn.innerHTML=pf?'Depósito ficticio con precios reales. Fijarlo reinicia el saldo, las posiciones y el registro; la cartera conserva sus pruebas. Cada operación arriesga una parte pequeña del capital, repartida entre los sistemas activos.':C.capNote0;
  /* Estadísticas */
  show(C['Experiencia acumulada'],!pf);
  /* Ajustes */
  for(const t of ['Mercados','Cerebro IA · Kronos','Replicación y evolución','Parámetros del agente original','Broker'])show(C[t],!pf);
  for(const id of ['sFee','sUni','sTf','s4h'])show(fieldOf(id),!pf);
  if(C.mcNote)C.mcNote.innerHTML=pf?'Con la cartera: cripto en Gate EU (0,10 % por orden) y bolsa en Alpaca (sin comisión por acción). El deslizamiento se suma a cada orden. Si un día se pierde más del máximo, no se abre nada más hasta el día siguiente.':C.mcNote0;
  setTitle(C['Mercado y costes'],pf?'Costes y riesgo':null);
}
const showTab=t=>{const b=q(`nav button[data-t="${t}"]`);if(b)b.click();};

/* ---------- enganches ---------- */
{const r0=render;render=function(){apply();return r0.apply(this,arguments);};}
{const m0=renderMarkets;renderMarkets=function(){if(!pfMode())return m0.apply(this,arguments);$('mkts').innerHTML=pfMarkets();};}
{const d0=renderMode;renderMode=function(){if(!pfMode())return d0.apply(this,arguments);
  const t=$('tMode');t.classList.remove('on');t.setAttribute('aria-expanded',String(modeOpen));$('tModeL').textContent='Modo '+(modeOpen?'▴':'▾');$('tModeV').textContent='Cartera';
  const box=$('modeDrop');box.hidden=!modeOpen;if(!modeOpen)return;const ae=document.activeElement;if(ae&&ae.id==='mlIn')return;box.innerHTML=pfModeBox();};}
if(typeof mkDetail==='function'){const k0=mkDetail;mkDetail=function(){const r=k0.apply(this,arguments);if(pfMode()&&MK.open){setTitle(C['Motor del agente · análisis'],'Cartera de sistemas · este activo');$('mkAn').innerHTML=pfAsset(MK.open);try{const k=(document.getElementById('cmBox')||{}).dataset;const kk=k&&k.k;if(kk&&REM.on&&!CMC[kk]&&!(SRV.comite&&!SRV.comite.on)){CMC[kk]={};cmFetch(kk,true);}}catch(e){}}else setTitle(C['Motor del agente · análisis'],null);return r;};}
/* ventas manuales apuntadas con el mercado cerrado: se hacen en cuanto abre y hay precio (solo donde se opera de verdad: servidor o app sin servidor) */
setInterval(()=>{try{if(typeof REM!=='undefined'&&REM.on)return;if(typeof srvLive==='function'&&srvLive())return;
  for(const a of S.agents)for(const p of a.positions.filter(q=>q.sellOpen))if(isOpen(p.sym)&&pxFresh(p.sym,90000))closePos(a,p,'venta manual (apuntada con el mercado cerrado)',undefined,'manual');}catch(e){}},20e3);
try{apply();render();}catch(e){}
})();
