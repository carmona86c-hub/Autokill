'use strict';
function buildSettings(){
  {const n=nset();$('tgToken').value=n.token||'';$('tgChat').value=n.chat||'';$('nOps').value=n.ops?'1':'0';$('nDaily').value=n.daily?'1':'0';$('nBk').value=n.bk?'1':'0';$('devName').value=S.settings.device||'';
   $('sysBtn').textContent=(n.sys||sysLocal())&&('Notification' in window)&&Notification.permission==='granted'?'Activados':'Activar';}
  const s=S.settings;$('sFee').value=(s.fee*100).toFixed(3);$('sDay').value=((s.maxDay||.03)*100).toFixed(1);$('sSlip').value=(s.slip*100).toFixed(3);$('sUni').value=s.universe;$('sTf').value=s.tf;if($('s4h'))$('s4h').value=s.use4h==='auto'?'auto':s.use4h?'1':'0';['BN','BF','HL'].forEach(x=>$('m'+x).value=s.markets[x]?'1':'0');$('mSh').value=s.shorts?'1':'0';$('mCF').value=s.cryptoFut===false?'0':'1';$('sBroker').value=s.broker==='mix'&&s.stockBroker==='alpaca'?'mix-alpaca':['ibkr','mix'].includes(s.broker)?s.broker:'ex';$('sPlan').value=s.ibPlan==='fixed'?'fixed':'tiered';$('kUrl').value=kset().url||'';$('kMode').value=kset().mode||'off';$('sRep').value=s.repl?'1':'0';$('sKids').value=s.maxKids;
  const P=S.agents[0].params;
  $('pForm').innerHTML=Object.keys(DEF_PARAMS).map(k=>`<div class="field"><label class="lbl" for="p_${k}">${PLABEL[k]}</label><input id="p_${k}" type="number" step="any" inputmode="decimal" value="${P[k]}"></div>`).join('');
}
/* ---------- órdenes: el mismo código las ejecuta aquí o en el servidor 24/7 ---------- */
function applySettings(o){
  const s=S.settings;
  if(isFinite(o.fee)&&o.fee>=0)s.fee=o.fee;if(isFinite(o.maxDay)&&o.maxDay>=.005&&o.maxDay<=.2)s.maxDay=o.maxDay;if(isFinite(o.slip)&&o.slip>=0)s.slip=o.slip;
  if(o.universe>=5&&o.universe<=60&&o.universe!==s.universe){s.universe=o.universe;market.uniAt=0;}
  if(o.markets)['BN','BF','HL'].forEach(x=>{const v=!!o.markets[x];if(v!==s.markets[x]){s.markets[x]=v;market.uniAt=0;}});
  if(!s.markets.BN&&!s.markets.BF&&!s.markets.HL){s.markets.BN=true;}
  if(isFinite(o.maxKids)&&o.maxKids>=0&&o.maxKids<=5)s.maxKids=o.maxKids;
  if('repl' in o)s.repl=!!o.repl;if('shorts' in o)s.shorts=!!o.shorts;
  if('cryptoFut' in o&&!!o.cryptoFut!==(s.cryptoFut!==false)){s.cryptoFut=!!o.cryptoFut;market.uniAt=0;}
  if(o.broker&&o.broker!==s.broker&&['ibkr','mix','ex'].includes(o.broker)){const was=s.broker;s.broker=o.broker;market.uniAt=0;market.universe=[];
    if(o.broker==='mix'){if(!(s.split>=0))s.split=.7;S.agents.forEach(a=>{a.vr={IB:0,BN:0};a.positions.forEach(p=>{if(!p.ven)p.ven=was==='ex'&&catOf(p.sym)==='Cripto'?'BN':'IB';});});S.route=null;}
    L(null,'info',o.broker==='ibkr'?'Broker: IBKR. La simulación usa sus comisiones, sus mercados y sus reglas.':o.broker==='mix'?`Broker: ${IBN()} + Gate EU. Acciones, ETF y divisas en ${IBN()}; cada orden de cripto va al que le salga más barato (Gate EU, 0,10 %, o IBKR). Saldo repartido: ${Math.round(s.split*100)} % en ${IBN()} y ${Math.round((1-s.split)*100)} % en Gate EU; la app irá recomendando el reparto.`:'Broker: exchanges (Binance y Hyperliquid directamente).');}
  if(o.ibPlan&&['tiered','fixed'].includes(o.ibPlan))s.ibPlan=o.ibPlan;
  if(o.stockBroker&&['ibkr','alpaca'].includes(o.stockBroker)&&o.stockBroker!==(s.stockBroker||'ibkr')){s.stockBroker=o.stockBroker;market.uniAt=0;
    L(null,'info',o.stockBroker==='alpaca'?'Bróker de acciones: Alpaca (en preparación). Sin comisión por acción, solo la tasa de la SEC en las ventas; admite fracciones por su API; sin cripto ni divisas (la cripto va a Gate EU). En real: falta confirmar que abre cuenta a residentes en España, y cambiar euros a dólares cuesta un 1,5 % al ingresar o retirar (máximo 40 $).':'Bróker de acciones: IBKR (comisión por acción con mínimo por orden; por API solo acciones enteras).');}
  if(o.kronos){const k=kset(),u=cleanUrl(o.kronos.url),m=o.kronos.mode||'off';if(u!==k.url||m!==k.mode){k.url=u;k.mode=m;KR.cache={};KR.err=null;KR.ok=false;}}
  if(o.notify){const nn=nset(),x=o.notify;if(x.token||!REM.on&&!IS_SERVER)nn.token=x.token||'';nn.chat=x.chat||'';nn.ops=!!x.ops;nn.daily=!!x.daily;nn.bk=!!x.bk;}
  if('device' in o)s.device=String(o.device||'').slice(0,60);
  if('use4h' in o&&o.use4h!=null&&o.use4h!==s.use4h){s.use4h=o.use4h==='auto'?'auto':!!o.use4h;nextScan=0;L(null,'info',s.use4h==='auto'?'Velas de 4 horas: lo decide el bot. Las analiza siempre y empezará a operar con ellas cuando la prueba de marcos demuestre que ganan.':s.use4h?'Velas de 4 horas: siempre activas en criptos (operaciones que pueden durar días).':'Velas de 4 horas desactivadas.');}
  if(o.tf&&TF_MS[o.tf]&&o.tf!==s.tf){s.tf=o.tf;market.k={};market.kAt={};nextScan=0;market.uniAt=0;}
  if(o.params){const P=S.agents[0].params;for(const k in DEF_PARAMS){const v=parseFloat(o.params[k]);if(isFinite(v)){const [lo,hi]=BOUNDS[k];P[k]=Math.min(hi,Math.max(lo,INTS.has(k)?Math.round(v):v));}}if(P.emaF>=P.emaS)P.emaS=P.emaF+4;}
}
function applyCmd(c,a){
  a=a||{};const kid=()=>agentById(+a.kid),ok=(msg,x)=>Object.assign({ok:true,msg},x||{}),no=msg=>({ok:false,msg});
  switch(c){
    case 'run':S.running=a.on===undefined?!S.running:!!a.on;S.lastSeen=Date.now();if(S.running)nextScan=0;
      L(null,'info',S.running?'Agente reanudado.':'Agente en pausa: no abre operaciones nuevas, pero sigue vigilando los stops de las abiertas.');return ok(S.running?'Reanudado.':'En pausa.');
    case 'scan':return ok('Reevaluando.');
    case 'capital':{const v=+a.v;if(!(v>=20))return no('Mínimo $20');
      /* en un bróker real las posiciones abiertas seguirían ahí: no se puede empezar de cero con ellas dentro */
      {const n=S.agents.reduce((t,x)=>t+x.positions.length,0);if(n)return no(`Hay ${n} posici${n>1?'ones abiertas':'ón abierta'}: véndela${n>1?'s':''} o espera a que se cierre${n>1?'n':''} antes de reiniciar.`);}
      /* reiniciar el saldo no borra lo aprendido: se conservan la experiencia por activo, los ajustes,
         los parámetros que ha ido afinando el agente original, el cementerio y un resumen de cada etapa anterior */
      histOf(); /* que las operaciones de esta etapa queden en el historial permanente */
      const prev=S,r0=prev.agents[0],st0=stats(r0),tot=prev.agents.reduce((t,x)=>t+eq(x)+(x.vault||0),0);
      const run={from:prev.startedAt,to:Date.now(),initial:prev.initial,final:tot,pnl:tot-prev.initial,trades:prev.agents.reduce((t,x)=>t+x.closed.length,0),hit:st0.hit,agents:prev.agents.length,maxDD:r0.maxDD};
      S=fresh(v,prev.settings,prev.exp);S.agents[0].params=Object.assign({},r0.params);if(r0.evo)S.agents[0].evo=Object.assign({},r0.evo); /* con el historial permanente, el juicio en real de la última automejora sigue tras el reinicio */
      S.runs=(prev.runs||[]).concat([run]).slice(-50);
      /* comparación con no hacer nada: se archiva la de la etapa que termina; la Mezcla de la nueva usa la proporción media de esta */
      {const B=prev.bench;if(B&&B.sum){run.bench={verdict:B.sum.verdict,adv:B.sum.adv,bot:B.sum.per.etapa.bot&&B.sum.per.etapa.bot.ret,rk:B.sum.per.etapa.rk&&B.sum.per.etapa.rk.ret,days:B.sum.days};const e=B.sum.exp;if(e.s+e.c>0)S.benchPrevS=e.s/(e.s+e.c);}
       if(B&&B.ai)S.benchAI=B.ai;else if(prev.benchAI)S.benchAI=prev.benchAI;if(S.benchPrevS==null&&prev.benchPrevS!=null)S.benchPrevS=prev.benchPrevS;}S.graveyard=prev.graveyard||[];S.meta=prev.meta;S.lab=prev.lab;S.tfcmp=prev.tfcmp;S.sig=prev.sig;S.pause=prev.pause;S.hist=prev.hist||[];S.journal=prev.journal;S.rsiLab=prev.rsiLab;S.pushSubs=prev.pushSubs;S.krx=prev.krx;S.cupo=prev.cupo;S.tfOffK=prev.tfOffK;S.krVerdict=prev.krVerdict;
      ui.radar=[];ui.summary='';ui.scanAt=0;nextScan=0;L(null,'info',`Capital fijado en ${money(v)}. Saldo reiniciado; conserva la experiencia de ${Object.keys(S.exp).length} activos, sus parámetros afinados, el laboratorio de señales y el resumen de ${S.runs.length} etapa(s) anterior(es).`);
      const low=v<50?'Con menos de $50 casi no podrá operar: cada operación necesita al menos $5 y como mucho un 25 % del capital, así que solo cabe una posición a la vez y no podrá replicarse.':'';
      if(low)L(null,'info','Aviso: '+low);return ok('Capital fijado.'+(low?' '+low:''));}
    case 'settings':applySettings(a);L(null,'info','Ajustes guardados.');return ok('Ajustes guardados.');
    case 'spawn':{const par=agentById(+a.parentId);if(!par)return no('Elige un padre vivo.');const e=spawnChild(par,a.g||{},a.fund||null,true);return e?no('No se pudo replicar: '+e+'.'):ok('Hijo creado: arrancará en los próximos latidos.');}
    case 'fund':{const ch=kid();if(!ch)return no('No hay hijos.');const par=agentById(ch.parentId);const e=par?fundChild(par,ch,a.amt):'sin padre';return e?no('No se pudo financiar: '+e+'.'):ok(`${ch.name} financiado.`);}
    case 'msg':{const ch=kid();if(!ch)return no('No hay hijos.');const par=agentById(ch.parentId);const e=par?sendMsg(par,ch,a.text):'sin padre';if(!e)readInbox(ch);return e?no('No enviado: '+e+'.'):ok(`Mensaje entregado a ${ch.name}.`);}
    case 'verify':{const ch=kid();if(!ch)return no('No hay hijos.');const v=verifyConst(ch);if(!v&&ch.status==='alive')kill(ch,'constitución alterada: el hijo se apaga por seguridad');
      return ok(v?`Constitución de ${ch.name} verificada: huella ${ch.constHash} idéntica a la del original.`:`La constitución de ${ch.name} no coincide${ch.status!=='dead'?'; se ha apagado por seguridad':''}.`);}
    case 'retire':{const c=agentById(+a.id);if(!c||c.parentId==null)return no('Solo se pueden retirar hijos, no el agente original.');
      if(c.status==='dead'){const n=pruneDead(true);return ok(n?'Retirado; su dinero volvió al padre.':'Ya estaba retirado.');}
      /* antes de retirarlo se venden sus posiciones (como en real): si alguna no se puede vender ahora, no se retira */
      const stuck=c.positions.filter(p=>!sessOpen(sessOf(p.sym),Date.now())||!pxFresh(p.sym,90000));
      if(stuck.length)return no(`No se puede retirar ahora: ${stuck.map(p=>base(p.sym)).join(', ')} no se puede${stuck.length>1?'n':''} vender (mercado cerrado o sin precio). Inténtalo cuando abra.`);
      const n0=c.positions.length;c.positions.slice().forEach(p=>closePos(c,p,'hijo retirado',undefined,'manual'));
      kidsOf(c).forEach(k=>{k.parentId=c.parentId;});
      kill(c,'retirado por ti');const par=agentById(c.parentId);const back=c.cash+(c.reserve||0);pruneDead(true);
      return ok(`${c.name} retirado${n0?` (vendidas ${n0} posiciones)`:''}: ${money(back)} vuelven a ${par?par.name:'el agente original'}.`);}
    case 'prune':{const n=pruneDead(true);return ok(n?`${n} hijo(s) retirado(s); su dinero volvió al capital del padre.`:'No hay hijos muertos sin posiciones que retirar.');}
    case 'possell':{let ag=null,p=null;S.agents.forEach(x=>x.positions.forEach(q=>{if(q.sym===a.sym&&String(q.openedAt)===String(a.t)){ag=x;p=q;}}));
      if(!p)return no('Esa posición ya no está abierta.');
      /* mercado cerrado o sin precio: la venta queda apuntada y se hace sola al abrir (15/12). Pedirla otra vez la anula */
      const cerrado=!sessOpen(sessOf(p.sym),Date.now()),sinPx=!pxFresh(p.sym,90000);
      if(cerrado||sinPx){
        if(p.sellOpen){delete p.sellOpen;L(ag,'info',`${base(p.sym)}: venta al abrir anulada a mano.`);return ok('Venta al abrir anulada: la posición sigue abierta.');}
        p.sellOpen=Date.now();const no2=cerrado?nextOpen(sessOf(p.sym)):0,cu=no2?new Date(Math.floor(no2/300000)*300000).toLocaleString('es-ES',{weekday:'long',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Madrid'}):'';
        L(ag,'info',`${base(p.sym)}: venta manual apuntada; ${cerrado?'se hará en cuanto abra el mercado'+(cu?' ('+cu+', hora de España)':''):'se hará en cuanto haya precio actual'}.`);
        return ok(cerrado?`Mercado cerrado: ${base(p.sym)} se venderá sola en cuanto abra${cu?' ('+cu+')':''}.`:`Sin precio ahora: ${base(p.sym)} se venderá en cuanto llegue el precio.`);}
      const n0=ag.closed.length;closePos(ag,p,'venta manual',undefined,'manual');const t=ag.closed.length>n0?ag.closed[0]:null;
      return ok(t?`Vendido ${base(p.sym)} a ${px(t.exit)}: ${sgn(t.pnl)} limpios.`:'Vendido.');}
    case 'mode':{const v=a.cap==null||a.cap===''?null:Math.round(+a.cap*100)/100;
      if(v!=null&&!(v>=.01&&v<=1000))return no('Pon un límite entre 0,01 y 1000 $.');
      if(v===S.settings.capNet||(v==null&&!S.settings.capNet))return ok('Sin cambios.');
      S.settings.capNet=v;L(null,'info',v?`Modo límite: cada operación se vende en cuanto deja ${money(v)} limpios (tras comisiones). El stop y el resto de reglas del agente siguen igual. Lo que gane por encima de su capital pasa a la cartera reservada (congelada). Estas ventas van a tu registro, no al aprendizaje del agente.`:'Modo automático: el agente vuelve a vender solo con su plan. Lo ya reservado sigue congelado.');
      S.agents.forEach(checkExits);S.agents.forEach(sweep);return ok(v?'Límite '+money(v)+' activo.':'Automático.');}
    case 'maxloss':{const v=a.v==null||a.v===''?null:Math.round(+a.v*100)/100;
      if(v!=null&&!(v>=.5&&v<=1000))return no('Pon un límite de pérdida entre 0,50 y 1000 $.');
      S.settings.maxLoss=v;const n=applyMaxLoss();
      L(null,'info',v?`Límite de pérdida: ninguna operación perderá más de ${money(v)} si salta su stop (comisiones incluidas). Para conseguirlo compra menos cantidad; el stop sigue donde lo pone el plan.${n?` Ajustadas ${n} posición(es) ya abiertas.`:''} Ojo: si el precio salta de golpe por encima del stop (por ejemplo, una noticia), en real se puede perder algo más.`:'Límite de pérdida quitado: cada operación arriesga lo que marca el plan del agente.');
      return ok(v?'Límite de pérdida '+money(v)+' activo.':'Sin límite de pérdida.');}
    case 'benchundo':return bmUndo(a.k)?ok('Deshecho. No vuelve a tocarlo en un mes.'):no('No hay nada que deshacer.');
    case 'bnb':{if(isMix()&&a.on)return no('En Gate EU no hay descuento por pagar con un token: la comisión es 0,10 %.');S.settings.bnbFee=!!a.on;L(null,'info',a.on?'Comisiones de Binance pagadas con BNB: 0,075 % en vez de 0,10 %. En real: ten unos 10-20 $ en BNB en tu cuenta de Binance y activa «Usar BNB para pagar comisiones» en su app.':'Comisiones de Binance sin descuento de BNB: 0,10 %.');return ok(a.on?'Descuento BNB activado.':'Descuento BNB desactivado.');}
    case 'keep':{S.settings.keepProfit=!!a.on;L(null,'info',a.on?'Apartar el beneficio: activado también en Automático. Lo que el agente gane por encima de su capital se aparta y no se usa para operar.':'Apartar el beneficio: desactivado en Automático. El agente reinvierte lo que gana.');return ok(a.on?'Se apartará el beneficio.':'Se reinvertirá el beneficio.');}
    case 'unvault':{const ag=S.agents[0],v=ag&&ag.vault||0;if(!(v>=.01))return no('No hay nada en la cartera reservada.');
      const x=a.amt==null?v:Math.min(v,Math.round(+a.amt*100)/100);if(!(x>=.01))return no('Pon una cantidad válida.');
      ag.vault=v-x<.005?0:v-x;
      /* vuelve a la cartera de operar de cada bróker en proporción a lo que había apartado en cada uno */
      {const V=ag.vaultV||{},tot=Object.values(V).reduce((t,y)=>t+y,0)||1;for(const w in V){const part=x*V[w]/tot;if(part>0){V[w]=Math.max(0,V[w]-part);if(isMix())vrOf(ag)[w]=(vrOf(ag)[w]||0)+part;if(part>=.005)logVault(ag,w,part,false);}}}
      moveIn(ag,x);ag.released=(ag.released||0)+x;
      L(ag,'reserve',`Liberado de la cartera reservada: ${money(x)} vuelven al capital del agente (capital ahora ${money(ag.initial)}${ag.vault>=.005?', quedan reservados '+money(ag.vault):''}). Tu patrimonio total no cambia.`);
      return ok('Liberados '+money(x)+'. El agente ya opera con '+money(ag.initial)+'.');}
    case 'split':{if(!isMix())return no('El reparto solo se usa con el bróker «IBKR + exchange».');const v=Math.round(+a.share*100)/100;if(!(v>=0&&v<=1))return no('Pon un porcentaje entre 0 y 100.');
      const old=splitIB();if(Math.abs(v-old)<.005)return ok('Sin cambios.');const tot=S.agents.reduce((t,x)=>t+(x.status==='alive'?eq(x):0),0);
      S.settings.split=v;S.agents.forEach(x=>{x.vr={IB:0,BN:0};});const R=routeOf();R.miss={IB:0,BN:0};R.advAt=Date.now();
      const mv=Math.abs(v-old)*tot,to=v>old?IBN():BNN(),fr=v>old?BNN():IBN();
      L(null,'info',`Reparto cambiado: ${Math.round(v*100)} % en ${IBN()} y ${Math.round((1-v)*100)} % en ${BNN()} (antes ${Math.round(old*100)} / ${Math.round((1-old)*100)}). En real equivale a pasar unos ${money(mv)} de ${fr} a ${to}.`);
      return ok(`Reparto aplicado. En real: pasa unos ${money(mv)} de ${fr} a ${to}.`);}
    case 'study':{const r=capStudy(true);return S.capStudy&&r==='hecho'?ok('Estudio actualizado.'):no('No se pudo: '+(r||'el agente no está activo')+'.');}
    case 'report':return ok('Informe listo.',{text:reportFull()});
    case 'improve':{const r=alive().map(x=>x.name+': '+(selfImprove(x,true)||'—'));return ok('Automejora ejecutada. '+r.join(' · '));}
    case 'export':{const st=JSON.parse(JSON.stringify(S));if(st.settings.notify)st.settings.notify.token='';return ok('Copia lista.',{state:st});}
    case 'import':{const o=a.state;if(!valid(o))return no('La copia no es válida.');o.agents.forEach(x=>{delete x._st;});const tok=nset().token;S=migrate(o);if(IS_SERVER&&!nset().token&&tok)nset().token=tok;
      nextScan=0;market.uniAt=0;ui.radar=[];ui.summary='';ui.scanAt=0;S.lastSeen=Date.now();L(null,'info','Agente cargado desde una copia.');return ok('Copia restaurada.');}
  }
  return no('Orden desconocida.');
}
/* informe con las etapas anteriores (cada vez que se reinició el saldo) */
function reportFull(){
  const r=S.runs||[],ev=healthReport()+execReport()+evoReport()+labReport()+capReport();if(!r.length)return report()+ev;
  return report()+ev+'\nETAPAS ANTERIORES (reinicios de saldo)\n'+r.slice().reverse().map(x=>`  ${new Date(x.from).toLocaleString('es-ES',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})} → ${new Date(x.to).toLocaleString('es-ES',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})} · capital ${money(x.initial)} → ${money(x.final)} (${sgn(x.pnl)}) · ${x.trades} ops${x.trades?' · '+Math.round(x.hit*100)+'% aciertos':''}`).join('\n');
}
/* salud del sistema: si gana de verdad y por qué (recorrido de las operaciones) */
function healthReport(){
  const a=S.agents[0],s=stats(a),c=a.closed.filter(x=>x.mfe!=null);if(!s.n)return '\nSALUD: aún sin operaciones cerradas';
  const lo=c.filter(x=>x.pnl<=0),wi=c.filter(x=>x.pnl>0),avg=(xs,f)=>xs.length?xs.reduce((t,x)=>t+f(x),0)/xs.length:0;
  return `\nSALUD DEL SISTEMA (${s.n} operaciones${s.n<100?', muestra aún pequeña: conclusiones poco fiables':''})\n`+
    `  deja de media ${sgn(s.exp)} por operación · gana ${isFinite(s.payoff)?s.payoff.toFixed(2):'∞'} por cada 1 perdido · acierta ${Math.round(s.hit*100)}% y necesita ${Math.round(s.need*100)}%`+
    (c.length?`\n  recorrido (${c.length} con datos): ganadoras llegaron de media a ${avg(wi,x=>x.mfe).toFixed(2)}R · perdedoras a ${avg(lo,x=>x.mfe).toFixed(2)}R a favor antes de perder · ${lo.filter(x=>x.mfe>=1).length} de ${lo.length} perdedoras llegaron a +1R · ${c.filter(x=>x.half).length} con mitad asegurada`:'');
}
/* ejecución como en el exchange real: reglas, financiación y las últimas órdenes tal y como se enviarían */
function execReport(){
  const o=S.orders||[],c=S.agents[0].closed,fu=c.reduce((t,x)=>t+(x.fund||0),0),by={};o.forEach(x=>{by[x.venue]=(by[x.venue]||0)+1;});
  return `\nEJECUCIÓN · broker ${isIB()?'IBKR ('+(S.settings.ibPlan==='fixed'?'fija':'escalonada')+', '+(marginOK()?'margen':'efectivo')+')':'exchanges'} (modo simulación; real desactivado)${isIB()?'':` · reglas del exchange para ${Object.keys(market.rules||{}).length} activos · financiación en directo de ${Object.keys(market.fund||{}).length} perpetuos`}\n`+
    `  órdenes registradas: ${o.length}${o.length?' ('+Object.entries(by).map(([k,v])=>v+' '+k).join(', ')+')':''} · ${isIB()?'préstamo pagado por cortos':'financiación cobrada/pagada'} en operaciones cerradas: ${sgn(fu)}${isIB()&&S.agents[0].cash-freeCash(S.agents[0])>.005?' · pendiente de liquidar '+money(S.agents[0].cash-freeCash(S.agents[0])):''}`+
    (o.length?'\n  Últimas órdenes:\n'+o.slice(0,8).map(x=>`    ${new Date(x.t).toLocaleString('es-ES',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})} ${x.kind} ${base(x.sym)} → ${x.req.api} ${JSON.stringify(x.req.p)}`).join('\n'):'');
}
/* tu registro en el informe: así se puede revisar con Claude si el límite o las ventas manuales compensan */
function labReport(){
  const l=S.lab?S.lab.list:[];if(!l.length)return '\nTUS DECISIONES: modo '+(S.settings.capNet?'límite '+money(S.settings.capNet):'automático')+' · aún sin ventas tuyas';
  const f=(t,s)=>`  ${t}: ${s.n} ventas, ${sgn(s.pnl)} · comparadas ${s.done}: tú ${sgn(s.you)} / plan del agente ${sgn(s.plan)} → ${s.diff>=0?'ganas':'pierdes'} ${money(Math.abs(s.diff))} · mejor que el plan en ${s.better} de ${s.done} · ${s.pend} en seguimiento · media ${Math.round(s.held)} min abiertas`;
  const lims=[...new Set(l.filter(e=>e.kind==='limit').map(e=>e.limit))].sort((a,b)=>a-b);
  const d=t=>new Date(t).toLocaleString('es-ES',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  return '\nTUS DECISIONES (no cuentan en el aprendizaje del agente) · modo actual: '+(S.settings.capNet?'límite '+money(S.settings.capNet):'automático')+'\n'+
    [f('Con límite (todas)',labSum('limit')),...lims.map(v=>f('  límite '+money(v),labSum('limit',v))),f('Ventas manuales',labSum('manual'))].join('\n')+
    '\n  Últimas:\n'+l.slice(0,20).map(e=>`    ${d(e.t1)} ${e.kind==='limit'?'límite '+money(e.limit):'manual'} ${base(e.sym)} ${e.side==='short'?'corto':'largo'} ${sgn(e.pnl)} en ${Math.round((e.t1-e.t0)/60000)} min · llevaba ${e.prog==null?'—':Math.round(e.prog*100)+'%'} hacia su objetivo · plan: ${e.cf?(e.cf.pnl==null?e.cf.why:sgn(e.cf.pnl)+' ('+e.cf.why+')'):'en seguimiento'}`).join('\n');
}
/* ejecuta una orden: aquí, o en el servidor si este dispositivo lo está mirando */
async function act(c,a){
  if(REM.on){
    try{const r=await fetch(cleanUrl(REM.url)+'/agent/cmd',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({cmd:c,args:a||{},key:REM.key||''})});
      const j=await r.json();if(r.status===401)return {ok:false,msg:'El servidor pide una clave: escríbela en Ajustes → Servidor 24/7.'};
      await pullRemote().catch(()=>{});render();return j;}
    catch(e){return {ok:false,msg:'No se pudo hablar con el servidor ('+why(e)+').'};}
  }
  const r=applyCmd(c,a);
  if(r.ok){save(true);if(['scan','capital','settings','import','run'].includes(c)){if(c==='run'&&!S.running)render();else tick(c!=='run');}else render();}
  return r;
}
/* lo que el servidor manda a los dispositivos que lo miran: estado ligero, precios y estado de las fuentes */
function exportView(){
  const st=JSON.parse(JSON.stringify(S));if(st.settings.notify){st.settings.notify.hasToken=!!st.settings.notify.token;st.settings.notify.token='';}
  st.log=st.log.slice(0,150);if(st.orders)st.orders=st.orders.slice(0,60);if(st.lab)st.lab.list=st.lab.list.slice(0,150);
  st.agents.forEach((a,i)=>{const o=S.agents[i];a._st=stats(o);a.closed=a.closed.slice(0,40);if(a.hist.length>300){const k=Math.ceil(a.hist.length/300);a.hist=a.hist.filter((_,j)=>j%k===0||j===a.hist.length-1);}});
  const keys=new Set([...market.universe,...S.agents.flatMap(a=>a.positions.map(p=>p.sym))]),pick=o=>{const r={};keys.forEach(k=>{if(o[k]!==undefined)r[k]=o[k];});return r;};
  return {at:Date.now(),S:st,market:{price:pick(market.price),meta:pick(market.meta),rules:pick(market.rules||{}),fund:pick(market.fund||{}),universe:market.universe,lists:market.lists,src:market.src,err:market.err,ws:{BN:wsLive('BN'),BF:wsLive('BF'),HL:wsLive('HL')}},
    kpos:Object.fromEntries(S.agents.flatMap(a=>a.positions).map(p=>{const tf=p.tf||S.settings.tf;return [p.sym+'|'+tf,(kOf(tf,p.sym)||[]).slice(-60).map(x=>[x.t,x.o,x.h,x.l,x.c])];})),
    ui:{radar:ui.radar,summary:ui.summary,reasons:ui.reasons,scanAt:ui.scanAt},KR:{ok:KR.ok,err:KR.err,model:KR.model,ms:KR.ms,at:KR.at,fake:KR.fake,busy:KR.busy,asked:KR.asked}};
}
let remErr=null,remAt=0,remFails=0,remOk0=0;
async function pullRemote(){
  try{const j=await fget(cleanUrl(REM.url)+'/agent/state',REM.key?{headers:{'X-Agent-Key':REM.key}}:undefined,30000); /* el plan gratuito de Render es lento: se le dan 30 s */ /* la clave va en la cabecera, no en la dirección */
    if(!j||!j.S||!valid(j.S))throw new Error(j&&j.error||'el servidor aún no tiene agente');
    remApply(j,Date.now());remErr=null;remAt=Date.now();remFails=0;SRV.alpaca=j.server&&j.server.alpaca||null;SRV.gate=j.server&&j.server.gate||null;SRV.comite=j.server&&j.server.comite||null;try{remNotify(j.S.log||[]);}catch(e){}
    /* se guarda la última foto del servidor: al abrir la app se ve eso (con su hora) mientras llega la nueva, no un estado viejo de este móvil */
    if(Date.now()-(remCacheT||0)>60e3){remCacheT=Date.now();try{localStorage.setItem(REMLAST,JSON.stringify(j));}catch(e){}}
  }catch(e){remFails++;remErr=(e&&e.message&&!/^HTTP|fetch|abort/i.test(e.message))?e.message:why(e);throw e;}
}
const REMLAST='automaton.remote.last';let remCacheT=0;
/* modo servidor: el agente opera en el servidor, así que el móvil avisa él mismo de lo nuevo que ve en el Registro
   (compras, ventas y cambios importantes) cada vez que recibe datos. Funciona mientras la app esté abierta o en segundo plano reciente;
   con la app cerrada del todo solo llegan los avisos de Telegram. */
const REMLOGT='automaton.remote.logT',PUSHK='automaton.push';
/* avisos push: el móvil se suscribe en el servidor; desde entonces el servidor avisa aunque la app esté cerrada */
async function pushSubscribe(test){
  try{
    if(!('serviceWorker' in navigator)||!('PushManager' in window)||location.protocol!=='https:')return {ok:false,msg:'Avisos activados mientras la app esté abierta. Para recibirlos con la app cerrada, ábrela instalada desde su dirección web (https), no como archivo descargado.'};
    const base=cleanUrl(REM.url),hd=Object.assign({'Content-Type':'application/json'},REM.key?{'X-Agent-Key':REM.key}:{});
    const k=await fget(base+'/agent/push/key',undefined,30000);if(!k||!k.ok||!k.key)return {ok:false,msg:'El servidor aún no tiene avisos push (falta actualizar o el secreto en Render).'};
    const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();
    let old='';try{old=localStorage.getItem(PUSHK)||'';}catch(e){}
    if(sub&&old!==k.key){try{await sub.unsubscribe();}catch(e){}sub=null;}
    if(!sub){const raw=atob(k.key.replace(/-/g,'+').replace(/_/g,'/')),key=new Uint8Array([...raw].map(c=>c.charCodeAt(0)));sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});}
    const r=await fetch(base+'/agent/push/sub',{method:'POST',headers:hd,body:JSON.stringify({sub:sub.toJSON(),test:!!test})}).then(x=>x.json());
    if(!r||r.ok===false&&!/prueba/.test(r.msg||''))return {ok:false,msg:'El servidor no aceptó la suscripción: '+((r&&r.msg)||'sin respuesta')};
    try{localStorage.setItem(PUSHK,k.key);}catch(e){}
    return {ok:true,msg:!test||r.ok?'Avisos activados: te llegarán las compras, ventas y cambios importantes aunque la app esté cerrada.'+(test?' Te he mandado uno de prueba.':''):'Avisos activados, pero el aviso de prueba no llegó a salir del servidor. Si no te llegan avisos, dímelo.'};
  }catch(e){return {ok:false,msg:'No se pudieron activar los avisos con la app cerrada ('+why(e)+'). Seguirán llegando mientras esté abierta.'};}
}
/* al abrir la app: si ya tenía avisos push, se renueva la suscripción en silencio (por si el servidor cambió de clave) */
setTimeout(()=>{try{if(REM.on&&REM.url&&localStorage.getItem(PUSHK)&&'Notification' in window&&Notification.permission==='granted')pushSubscribe(false);}catch(e){}},8000);
function remNotify(log){
  try{if(localStorage.getItem(PUSHK))return;}catch(e){} /* con avisos push ya avisa el servidor: no se duplican */
  let last=0;try{last=+localStorage.getItem(REMLOGT)||0;}catch(e){}
  const top=log.length?log[0].t:0;if(!last){try{localStorage.setItem(REMLOGT,String(top||Date.now()));}catch(e){}return;}
  const n=nset(),want=e=>e.t>last&&(['open','close'].includes(e.type)?n.ops!==false:['evolve','dead','tier','spawn'].includes(e.type));
  const nu=log.filter(want).slice(0,12).reverse();if(top>last)try{localStorage.setItem(REMLOGT,String(top));}catch(e){}
  if(!nu.length)return;sysPost(nu.map(e=>(e.type==='open'?'🟢 ':e.type==='close'?'🔵 ':'⚠️ ')+e.msg).join('\n').slice(0,900));
}
function remCached(){try{const j=JSON.parse(localStorage.getItem(REMLAST)||'null');if(j&&j.S&&valid(j.S)){remApply(j,j.at||Date.now());market.src={};return true;}}catch(e){}return false;}
function remApply(j,now){
    S=j.S;
    market.price=j.market.price||{};market.pt={};for(const k in market.price)market.pt[k]=now;
    Object.assign(market.meta,j.market.meta||{});market.universe=j.market.universe||[];market.lists=j.market.lists||{BN:[],BF:[],HL:[]};market.rules=j.market.rules||{};market.fund=j.market.fund||{};market.err=j.market.err;market.wsv=j.market.ws||{};
    market.kpos={};for(const k in j.kpos||{})market.kpos[k]=j.kpos[k].map(x=>({t:x[0],o:x[1],h:x[2],l:x[3],c:x[4]}));
    market.src={};for(const k in j.market.src||{})market.src[k]=Object.assign({},j.market.src[k],{at:j.market.src[k].at?now-(j.at-j.market.src[k].at):0});
    Object.assign(ui,j.ui||{});Object.assign(KR,j.KR||{});if(KR.at)KR.at=now-(j.at-KR.at);
}
const inFrame=(()=>{try{return window.self!==window.top;}catch(e){return true;}})();
function renderBan(){
  const st=Object.values(market.src),tried=st.some(x=>'ok' in x),live=st.some(x=>x.ok&&Date.now()-x.at<90000);
  const show=tried&&!live;$('netBan').hidden=!show;if(!show)return;
  const errs=['BN','BF','HL'].filter(x=>S.settings.markets[x]&&market.src[x]&&market.src[x].err).map(x=>SRCNAME[x]+': '+market.src[x].err).join(' · ');
  const blocked=st.every(x=>!x.err||x.err==='conexión bloqueada');
  if(blocked&&(inFrame||(instantFails>=3&&!okFetches&&navigator.onLine!==false)||location.protocol!=='https:'&&location.protocol!=='http:'&&location.protocol!=='file:')){
    $('netTitle').textContent='Este visor bloquea internet';
    $('netMsg').textContent='La app está abierta dentro de un visor (la app de Claude, WhatsApp o el gestor de archivos) que corta todas las conexiones. Ábrela en Chrome: toca ⋮ → Descargas (o Descargar / Compartir → Guardar); luego en Archivos → Descargas toca index.html y elige Chrome. Si no aparece Chrome, abre Chrome y escribe file:///sdcard/Download/index.html. Después, en Chrome: ⋮ → Añadir a pantalla de inicio.';
    $('netCopy').hidden=false;
  }else if(blocked&&navigator.onLine===false){
    $('netTitle').textContent='Sin internet';
    $('netMsg').textContent='El móvil no tiene conexión a internet. En cuanto vuelva, la app se reconecta sola.';
    $('netCopy').hidden=true;
  }else if(blocked){
    $('netTitle').textContent='No se pueden cargar los mercados';
    $('netMsg').textContent='El navegador no puede conectar con ninguna fuente de precios. Comprueba que tienes internet (prueba a abrir binance.com) y que no hay un bloqueador de anuncios, VPN o modo ahorro de datos cortando la conexión. '+(errs?'Detalle: '+errs+'.':'');
    $('netCopy').hidden=true;
  }else{
    $('netTitle').textContent='No se pueden cargar los mercados';
    $('netMsg').textContent='Las fuentes de precios responden con error. '+errs+'. La app reintenta sola cada 10 segundos.';
    $('netCopy').hidden=true;
  }
}
/* ---------- vigilancia del servidor 24/7 ----------
   Si el servidor de Render se duerme o lo suspenden, el agente deja de operar sin avisar. Aquí se detecta y se dice en grande,
   con la hora del último guardado del agente (se lee del repositorio público, rama «estado») y un botón para despertarlo. */
const GH_STATE='carmona86c-hub/Autokill';
const SRV={ghAt:0,ghSave:0,warned:0,waking:false};
async function ghLastSave(){
  if(Date.now()-SRV.ghAt<2*60e3)return SRV.ghSave;SRV.ghAt=Date.now();
  try{const j=await fget('https://api.github.com/repos/'+GH_STATE+'/commits?sha=estado&per_page=1');const d=j&&j[0]&&j[0].commit&&j[0].commit.committer&&j[0].commit.committer.date;SRV.ghSave=d?Date.parse(d):0;}catch(e){}
  return SRV.ghSave;
}
const agoTxt=ms=>{const m=Math.round(ms/60000);return m<60?m+' min':m<2880?Math.round(m/60)+' h':Math.round(m/1440)+' días';};
function srvDown(){
  if(!REM.on)return null;
  /* un fallo suelto no es una caída (el servidor gratuito a veces tarda): solo se avisa tras 3 fallos seguidos y 3 min sin respuesta */
  if(remErr&&remFails>=3&&(!remAt||Date.now()-remAt>3*60e3))return 'no responde ('+remErr+')';
  if(remAt&&Date.now()-remAt>5*60e3)return 'no responde desde hace '+agoTxt(Date.now()-remAt);
  if(remAt&&S&&S.running&&S.lastSeen&&Date.now()-S.lastSeen>15*60e3)return 'responde, pero el agente lleva '+agoTxt(Date.now()-S.lastSeen)+' sin revisar el mercado';
  return null;
}
function renderSrv(){
  const why=srvDown();$('srvBan').hidden=!why;if(!why){SRV.warned=0;return;}
  const g=SRV.ghSave,last=g?' Último guardado del agente: hace '+agoTxt(Date.now()-g)+' ('+clock(g)+').':'';
  /* el agente guarda en GitHub cada 10 min y en cada operación: si ese guardado es reciente, el agente SIGUE operando;
     lo que falla es solo la conexión entre este móvil y el servidor */
  if(g&&Date.now()-g<13*60e3){$('srvTitle').textContent='El servidor tarda en contestar';
    $('srvMsg').textContent=/^responde/.test(why)?'El servidor '+why+'. Sigue guardando su estado (hace '+agoTxt(Date.now()-g)+', '+clock(g)+') y la cartera sigue funcionando, pero su bucle principal va con retraso. Se corrige solo; si dura más de 1 h, avísame.'
      :'El servidor '+why+', pero el agente sigue operando: guardó su estado hace '+agoTxt(Date.now()-g)+' ('+clock(g)+'). Solo falla la conexión entre este dispositivo y el servidor (red móvil o servidor ocupado); la app reintenta sola.';
    ghLastSave().then(v=>{if(v&&v!==g)renderSrv();});return;}
  $('srvTitle').textContent='El agente 24/7 no está funcionando';
  $('srvMsg').textContent='El servidor '+why+'. Mientras tanto no se abre ni se cierra ninguna operación y los stops no se vigilan.'+last+
    ' Si «Despertar» no lo arranca, el plan gratuito de Render lo ha suspendido (750 h al mes para todos tus servicios): entra en Render, abre «autokill» y pulsa Resume o Manual Deploy.';
  ghLastSave().then(v=>{if(v&&v!==g)renderSrv();});
  if(!SRV.warned&&SRV.ghAt){SRV.warned=Date.now();const t='⚠️ Automaton: el servidor 24/7 '+why+'. El agente no está operando.';sysPost(t);tgPost(t);}
}
$('srvWake').addEventListener('click',async()=>{
  if(SRV.waking)return;SRV.waking=true;const b=$('srvWake');b.textContent='Despertando… (hasta 1 min)';
  const c=new AbortController(),to=setTimeout(()=>c.abort(),90000);
  try{await fetch(cleanUrl(REM.url)+'/agent/health',{signal:c.signal});await pullRemote();$('srvMsg').textContent='Servidor despierto: el agente vuelve a operar.';}
  catch(e){$('srvMsg').textContent='No ha despertado. Lo más probable es que Render lo haya suspendido: entra en Render, abre «autokill» y pulsa Resume o Manual Deploy. Cuando esté en marcha, esta alerta desaparece sola.';}
  finally{clearTimeout(to);SRV.waking=false;b.textContent='Despertar el servidor';render();}
});
function render(){
  updateHero();renderBan();renderSrv();
  if(tab==='panel')renderPanel();else if(tab==='log')renderLog();else if(tab==='stats')renderStats();else if(tab==='lin')renderLin();else if(tab==='mkt'&&typeof renderMkt==='function')renderMkt();else if(tab==='set'&&REM.on)renderRem();
}
function show(t){
  tab=t;document.querySelectorAll('section').forEach(s=>s.classList.toggle('on',s.id==='s-'+t));
  document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.t===t)));
  if(t==='set'){buildSettings();renderRem();}render();document.querySelector('main').scrollTop=0;
}
document.querySelectorAll('nav button').forEach(b=>b.addEventListener('click',()=>show(b.dataset.t)));
$('stAgent').addEventListener('change',renderStats);

let armT=null;
$('capBtn').addEventListener('click',async()=>{
  const v=parseFloat($('capIn').value),b=$('capBtn');
  if(!(v>=20)){b.textContent='Mínimo $20';setTimeout(()=>{b.textContent='Fijar y reiniciar';},1800);return;}
  if(!armT){b.textContent='Toca otra vez para confirmar';b.classList.add('warn');armT=setTimeout(()=>{armT=null;b.textContent='Fijar y reiniciar';b.classList.remove('warn');},4000);return;}
  clearTimeout(armT);armT=null;b.classList.remove('warn');b.textContent='Fijar y reiniciar';
  const r=await act('capital',{v});if(!r.ok){b.textContent=r.msg;setTimeout(()=>{b.textContent='Fijar y reiniciar';},5000);}$('stAgent').innerHTML='';
});
$('runBtn').addEventListener('click',()=>act('run',{on:!S.running}));
$('scanBtn').addEventListener('click',()=>act('scan'));
$('repBtn').addEventListener('click',async()=>{
  let txt;if(REM.on){const r=await act('report');txt=r.text||r.msg;}else txt=reportFull();const ta=$('repTxt');ta.value=txt;
  const manual=()=>{ta.hidden=false;ta.focus();ta.select();$('repMsg').textContent='Selecciona todo el texto del recuadro y cópialo.';};
  try{navigator.clipboard.writeText(txt).then(()=>{$('repMsg').textContent='Informe copiado. Pégalo en el chat con Claude.';$('repMsg').className='note up';},manual);}catch(e){manual();}
});
const tgMsg=(t,ok)=>{$('tgMsg').textContent=t;$('tgMsg').className='note '+(ok===true?'up':ok===false?'down':'');};
$('tgFind').addEventListener('click',async()=>{
  const n=nset();n.token=$('tgToken').value.trim();if(!n.token){tgMsg('Primero pega el token del bot.',false);return;}
  tgMsg('Buscando…');
  try{const r=await fetch(TG('getUpdates'));const j=await r.json();if(!j.ok)throw new Error(j.description||'token no válido');
    const m=[...(j.result||[])].reverse().map(u=>u.message||u.channel_post||u.my_chat_member).find(x=>x&&x.chat);
    if(!m){tgMsg('No hay mensajes. Escríbele "hola" a tu bot en Telegram y vuelve a pulsar.',false);return;}
    n.chat=String(m.chat.id);$('tgChat').value=n.chat;save(true);tgMsg('Chat encontrado'+(m.chat.first_name?' ('+m.chat.first_name+')':'')+'. Pulsa "Enviar prueba".',true);}
  catch(e){tgMsg(e&&e.name==='TypeError'?'El navegador no deja leer la respuesta. Escribe a @userinfobot en Telegram, copia tu número (Id) y pégalo en "Número de chat".':'Telegram dice: '+e.message,false);}
});
$('tgTest').addEventListener('click',async()=>{
  const n=nset();n.token=$('tgToken').value.trim();n.chat=$('tgChat').value.trim();save(true);
  if(!tgReady()){tgMsg('Falta el token o el número de chat.',false);return;}
  const body=new URLSearchParams({chat_id:n.chat,text:'✅ Automaton conectado'+(S.settings.device?' desde '+S.settings.device:'')+'. Aquí recibirás los avisos.\n\n'+dailyText()});
  try{const r=await fetch(TG('sendMessage'),{method:'POST',body});const j=await r.json();if(!j.ok)throw new Error(j.description);tgMsg('Mensaje enviado. Míralo en Telegram.',true);}
  catch(e){if(e&&e.name==='TypeError'){fetch(TG('sendMessage'),{method:'POST',body,mode:'no-cors'}).catch(()=>{});tgMsg('Enviado. Comprueba que te ha llegado a Telegram.',true);}else tgMsg('Telegram dice: '+e.message,false);}
});
$('sysBtn').addEventListener('click',async()=>{
  if(!('Notification' in window)){tgMsg('Este navegador no tiene avisos. Usa Telegram.',false);return;}
  try{const p=await Notification.requestPermission();const n=nset();n.sys=p==='granted';try{localStorage.setItem(SYSK,n.sys?'1':'0');}catch(e){}save(true);$('sysBtn').textContent=n.sys?'Activados':'Activar';
    if(n.sys&&REM.on&&REM.url){const r=await pushSubscribe(true);tgMsg(r.msg,r.ok);if(r.ok)return;}
    if(n.sys){sysPost('Avisos activados.');tgMsg('Avisos del navegador activados.',true);}else tgMsg('Permiso denegado. Puedes activarlo en los ajustes del sitio en Chrome.',false);}
  catch(e){tgMsg('No se pudieron activar aquí. Usa Telegram.',false);}
});
/* copia completa: en modo servidor se pide al servidor (lo que se ve en pantalla es una versión resumida) */
async function fullState(){if(!REM.on)return S;const r=await act('export');if(!r.ok||!r.state)throw new Error(r.msg||'sin copia');return r.state;}
$('bkCopy').addEventListener('click',async()=>{save(true);let st;try{st=await fullState();}catch(e){$('bkMsg').textContent='No se pudo traer la copia del servidor: '+e.message+'.';return;}const j=JSON.stringify(st);try{navigator.clipboard.writeText(j).then(()=>{$('bkMsg').textContent='Copia copiada ('+Math.round(j.length/1024)+' KB). Guárdala en tus notas o pégala en el otro dispositivo con "Pegar copia".';},()=>$('expBtn').click());}catch(e){$('expBtn').click();}});
$('bkTg').addEventListener('click',async()=>{save(true);let st;try{st=await fullState();}catch(e){$('bkMsg').textContent='No se pudo traer la copia del servidor: '+e.message+'.';return;}const cur=S;S=st;const sent=tgBackup();S=cur;$('bkMsg').textContent=sent?'Copia enviada a tu Telegram como archivo.':'Primero configura Telegram en "Avisos".';});
$('bkFile').addEventListener('change',e=>{
  const f=e.target.files&&e.target.files[0];if(!f)return;const rd=new FileReader();
  rd.onload=async()=>{let o=null;try{o=JSON.parse(rd.result);}catch(err){}e.target.value='';
    const r=await act('import',{state:o});$('bkMsg').textContent=r.ok?'Copia restaurada desde el archivo'+(REM.on?' en el servidor.':'.'):'Ese archivo no es una copia válida de Automaton.';
    if(r.ok){$('capIn').value=S.initial;$('stAgent').innerHTML='';buildSettings();}};
  rd.readAsText(f);
});
/* servidor 24/7 */
function renderRem(t){
  if(!$('rUrl').value)$('rUrl').value=REM.url||'https://autokill.onrender.com';if(!$('rKey').value&&REM.key)$('rKey').value=REM.key;
  $('rMsg').className='note'+(REM.on&&remErr?' down':REM.on?' up':'');
  $('rMsg').textContent=t||(REM.on?(remErr?'Mirando el servidor, pero no responde: '+remErr+'. Reintentando.':'Mirando el agente del servidor'+(remAt?' · actualizado '+clock(remAt):'')+'. Este dispositivo no opera por su cuenta.'):'Este dispositivo opera su propio agente (solo mientras la app está abierta).');
  $('rOff').disabled=!REM.on;$('rView').disabled=REM.on;
}
const remConf=()=>{REM.url=cleanUrl($('rUrl').value||'https://autokill.onrender.com');REM.key=$('rKey').value.trim();$('rUrl').value=REM.url;};
$('rPush').addEventListener('click',async()=>{
  remConf();const b=$('rPush');b.disabled=true;renderRem('Enviando tu agente al servidor…');
  try{
    if(!REM.on)save(true);
    const local=REM.on?await loadState():S;
    const r=await fetch(REM.url+'/agent/cmd',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({cmd:'import',args:{state:local},key:REM.key})});
    const j=await r.json().catch(()=>({}));
    if(r.status===401)throw new Error('clave incorrecta');if(!r.ok||!j.ok)throw new Error(j.msg||j.error||('el servidor respondió '+r.status));
    REM.on=true;remSave();await pullRemote();render();renderRem('Hecho: tu agente ya funciona 24/7 en el servidor. Desde aquí lo ves y lo controlas.');
  }catch(e){renderRem('No se pudo: '+((e&&e.message&&!/fetch/i.test(e.message))?e.message:'el servidor no responde (si estaba dormido tarda un minuto: vuelve a probar)')+'.');}
  b.disabled=false;
});
$('rView').addEventListener('click',async()=>{
  remConf();const was=REM.on;REM.on=true;renderRem('Conectando con el servidor…');
  try{await pullRemote();remSave();render();renderRem();}
  catch(e){REM.on=was;remSave();renderRem('No se pudo ver el servidor: '+(remErr||'sin respuesta')+'.');}
});
$('rOff').addEventListener('click',async()=>{
  REM.on=false;remSave();remErr=null;S=await loadState();market.universe=[];market.uniAt=0;market.src={BN:{},BF:{},HL:{}};market.price={};ui.radar=[];ui.summary='';ui.scanAt=0;nextScan=0;
  $('capIn').value=S.initial;$('stAgent').innerHTML='';buildSettings();LOC.at=0;LOC.on=null;renderRem('Vuelves a usar el agente de este dispositivo. Si el del servidor sigue funcionando, este dispositivo no operará por su cuenta (para no tener dos agentes con el mismo dinero); solo lo hará si el servidor deja de responder.');tick(true);
});
$('kTest').addEventListener('click',async()=>{
  const u=cleanUrl($('kUrl').value),m=$('kMsg');$('kUrl').value=u;
  if(!/^https?:\/\//.test(u)){m.textContent='Pega la dirección completa, empezando por https://';m.className='note down';return;}
  m.textContent='Conectando…';m.className='note';
  try{const j=await fget(u+'/');
    if(j.ready){m.textContent='Conectado: '+(j.model||'Kronos')+(j.fake?' (modo simulado)':'')+'. Elige un uso y pulsa Guardar ajustes.';m.className='note up';}
    else{m.textContent=j.error?'El servidor responde pero el modelo falló al cargar: '+j.error:'El servidor responde; el modelo aún se está cargando. Prueba en unos minutos.';m.className='note '+(j.error?'down':'');}}
  catch(e){m.textContent='No se puede conectar ('+why(e)+'). Comprueba la dirección y que el servidor esté en marcha ("Live" en Render). Si estaba dormido, tarda un minuto en despertar: vuelve a probar.';m.className='note down';}
});
$('diagBtn').addEventListener('click',()=>{diagnose().catch(()=>{$('diagBtn').disabled=false;$('diagBtn').textContent='Comprobar conexión';});});
$('quotesBox').addEventListener('toggle',renderQuotes);
$('netRetry').addEventListener('click',()=>{market.uniAt=0;market.universe=[];market.err=null;$('netRetry').textContent='Conectando…';tick(true).finally(()=>{$('netRetry').textContent='Reintentar';});});
$('netCopy').addEventListener('click',()=>{const t=$('netMsg').textContent;try{navigator.clipboard.writeText(t).then(()=>{$('netCopy').textContent='Copiado';},()=>{});}catch(e){}});
$('gBtn').addEventListener('click',async()=>{
  const g={};if($('gName').value.trim())g.name=$('gName').value.trim();if($('gSpec').value)g.spec=$('gSpec').value;if($('gMsg').value.trim())g.msg=$('gMsg').value.trim();
  const r=await act('spawn',{parentId:+$('gPar').value,g,fund:$('gFund').value?+$('gFund').value:null});
  if(r.ok){$('gName').value='';$('gMsg').value='';$('gFund').value='';}$('gInfo').textContent=r.msg;});
const kidSel=()=>agentById(+$('hKid').value);
const hOut=(t)=>{$('hInfo').textContent=t;};
$('hFund').addEventListener('click',async()=>{const r=await act('fund',{kid:+$('hKid').value,amt:+$('hAmt').value});hOut(r.msg);if(r.ok)$('hAmt').value='';});
$('hSend').addEventListener('click',async()=>{const r=await act('msg',{kid:+$('hKid').value,text:$('hMsg').value});hOut(r.msg);if(r.ok)$('hMsg').value='';});
$('hRep').addEventListener('click',()=>{const c=kidSel();if(!c)return hOut('No hay hijos.');hOut(childReport(c));});
$('hVer').addEventListener('click',async()=>{hOut((await act('verify',{kid:+$('hKid').value})).msg);});
$('hPrune').addEventListener('click',async()=>{hOut((await act('prune')).msg);});
function collectSettings(){
  const n=id=>parseFloat($(id).value),params={};for(const k in DEF_PARAMS)params[k]=$('p_'+k).value;
  return {fee:n('sFee')/100,slip:n('sSlip')/100,maxDay:n('sDay')/100,universe:Math.round(n('sUni')),maxKids:Math.round(n('sKids')),
    markets:{BN:$('mBN').value==='1',BF:$('mBF').value==='1',HL:$('mHL').value==='1'},repl:$('sRep').value==='1',shorts:$('mSh').value==='1',cryptoFut:$('mCF').value==='1',broker:$('sBroker').value==='mix-alpaca'?'mix':$('sBroker').value,ibPlan:$('sPlan').value,stockBroker:$('sBroker').value==='mix-alpaca'?'alpaca':'ibkr',
    kronos:{url:$('kUrl').value,mode:$('kMode').value},notify:{token:$('tgToken').value.trim(),chat:$('tgChat').value.trim(),ops:$('nOps').value==='1',daily:$('nDaily').value==='1',bk:$('nBk').value==='1'},
    device:$('devName').value.trim(),tf:$('sTf').value,use4h:$('s4h')?($('s4h').value==='auto'?'auto':$('s4h').value==='1'):undefined,params};
}
$('saveSet').addEventListener('click',async()=>{
  const r=await act('settings',collectSettings());buildSettings();
  const b=$('saveSet');b.textContent=r.ok?'Guardado':r.msg;setTimeout(()=>{b.textContent='Guardar ajustes';},r.ok?1500:3500);
});
window.addEventListener('resize',()=>{if(tab==='stats')renderStats();});

/* copia de seguridad */
$('expBtn').addEventListener('click',async()=>{save(true);let st;try{st=await fullState();}catch(e){$('bkMsg').textContent='No se pudo traer la copia del servidor: '+e.message+'.';return;}const t=$('bk');t.style.display='block';t.value=JSON.stringify(st);t.focus();t.select();$('bkMsg').textContent='Copia lista: cópiala y guárdala en un sitio seguro (notas, correo).';});
$('impBtn').addEventListener('click',async()=>{
  const t=$('bk');if(t.style.display==='none'){t.style.display='block';t.value='';t.focus();$('bkMsg').textContent='Pega aquí la copia y vuelve a pulsar "Pegar copia".';return;}
  let o=null;try{o=JSON.parse(t.value);}catch(e){}
  const r=await act('import',{state:o});
  if(r.ok){t.value='';t.style.display='none';$('capIn').value=S.initial;$('stAgent').innerHTML='';$('bkMsg').textContent='Copia restaurada'+(REM.on?' en el servidor.':'.');}else $('bkMsg').textContent='La copia no es válida.';
});
/* arranque */
(async()=>{
  S=await loadState();if(REM.on)remCached(); /* mirando el servidor: se parte de su última foto, no del estado propio del móvil */
  $('capIn').value=S.initial;
  keepAwake();render();tick(true);
  window.__automaton={get S(){return S;},market,KR,tick,eq,total,stats,alive,sessOpen,nextOpen,minsToClose,sessOf,spawnChild,fundChild,sendMsg,pruneDead,verifyConst,checkChild,lifecycle,kill,CONST_HASH};
})();

/* diario de cambios: apunta los cambios que haces tú (definido en a3.js; va aquí porque applyCmd se define en este archivo) */
{const ac=applyCmd;applyCmd=function(c,a){
  if(!JCMD[c])return ac.apply(this,arguments);
  const snap=()=>JSON.parse(JSON.stringify({s:S.settings,p:(S.agents[0]||{}).params}));
  const warn=c==='possell'||c==='unvault'?[]:testsRunning(),b0=snap(),r=ac.apply(this,arguments);
  try{if(r&&r.ok&&!/^Sin cambios/.test(r.msg||'')){
    const b1=snap(),d=jDiff(b0.s,b1.s).concat(jDiff(b0.p,b1.p).map(x=>'regla '+x));
    if(c==='settings'&&!d.length)return r;
    const what=`${JCMD[c]}${d.length?': '+d.join(' · '):''}${c==='capital'?` (${(r.msg||'').slice(0,80)})`:''}`;
    jAdd('tú',c,what,warn);
    if(warn.length&&c!=='possell')r.msg=(r.msg||'')+` Aviso: hay pruebas en marcha que este cambio altera (${warn.join('; ')}). Queda apuntado en el diario de cambios para separar el antes y el después.`;}}catch(e){}
  return r;};}

/* ---------- precio casi en directo en el móvil ----------
   El estado completo llega cada 15 s (es pesado). Mientras la app está a la vista, en el Panel y con algo abierto,
   se pide además solo el precio de las posiciones cada 3 s: la última vela, el resultado y la barra hasta el
   objetivo se mueven casi a la vez que en el servidor, sin cargarle (son unos pocos bytes). */
const PXL={busy:false,at:0,fails:0};
setInterval(async()=>{
  try{
    if(!REM.on||PXL.busy||document.visibilityState==='hidden'||tab!=='panel')return;
    if(!S||!S.agents.some(a=>a.positions.length))return;
    if(PXL.fails>=3&&Date.now()-PXL.at<60e3)return; /* si el servidor no lo tiene (versión vieja) o falla, se reintenta cada minuto */
    PXL.busy=true;PXL.at=Date.now();
    const hd=REM.key?{'X-Agent-Key':REM.key}:{};
    const j=await fget(cleanUrl(REM.url)+'/agent/px',{headers:hd},4000);
    if(!j||!j.p)throw new Error('sin datos');PXL.fails=0;
    let ch=false;for(const [k,v] of Object.entries(j.p))if(v>0&&market.price[k]!==v){market.price[k]=v;ch=true;}
    if(ch&&!busy){updateHero();renderPanel();}
  }catch(e){PXL.fails++;}finally{PXL.busy=false;}
},3000);
