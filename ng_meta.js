/* STREET MACHINE HD — códigos, regalos diarios, retos semanales, cuentas y panel de creador.
   Todo funciona sin servidor: las cuentas y el progreso se guardan en el navegador. */
(function(){
  const $ = id => document.getElementById(id);
  const CLAVE_CUENTAS = 'sm_accounts';

  /* ------------------------- utilidades ------------------------- */
  function hoy(){
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
  }
  function claveSemana(){
    const d = new Date();
    const t = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const dia = (t.getDay() + 6) % 7;          // lunes = 0
    t.setDate(t.getDate() - dia);
    return t.getFullYear() + '-' + String(t.getMonth()+1).padStart(2,'0') + '-' + String(t.getDate()).padStart(2,'0');
  }
  // hash del código de creador: no se guarda el texto, solo su huella
  function huella(txt){
    let x = 0x811c9dc5;
    const s = 'sm#' + txt + '#hd';
    for(let i = 0; i < s.length; i++){
      x ^= s.charCodeAt(i);
      x = (x * 0x01000193) >>> 0;
    }
    return x;
  }
  const HUELLA_CREADOR = 69048512;

  function guardar(){
    if(typeof save === 'function') save();
  }
  function refrescarMenu(){
    if(typeof updateMenu === 'function') updateMenu();
    if(typeof checkChallenges === 'function') checkChallenges();
  }

  /* ------------------------- estado ------------------------- */
  function asegurar(){
    if(!state) return;
    if(!state.regalos) state.regalos = {ultimo: null, racha: 0};
    if(!state.codigos) state.codigos = {};
    if(typeof state.admin !== 'boolean') state.admin = false;
    if(typeof state.adminGod !== 'boolean') state.adminGod = false;
    if(typeof state.adminBonus !== 'boolean') state.adminBonus = false;
    if(typeof state.aventadorVel !== 'number') state.aventadorVel = 0;
    const sem = claveSemana();
    if(!state.semana || state.semana.clave !== sem){
      state.semana = {
        clave: sem,
        base: {wins: state.wins || 0, totalDist: state.totalDist || 0, ciudad: ciudadTotal()},
        hechos: [],
        regalo: false
      };
    }
    if(!Array.isArray(state.semana.hechos)) state.semana.hechos = [];
  }
  function ciudadTotal(){
    const c = state.ciudad || {};
    return (c.calle||0) + (c.autopista||0) + (c.night||0);
  }

  /* ------------------------- regalos diarios ------------------------- */
  const PREMIOS_DIA = [1000, 1500, 2000, 3000, 4000, 6000, 10000];
  function rachaSiguiente(){
    const u = state.regalos.ultimo;
    if(!u) return 1;
    const a = new Date(u + 'T00:00:00');
    const b = new Date(hoy() + 'T00:00:00');
    const dias = Math.round((b - a) / 86400000);
    if(dias === 1) return Math.min(7, (state.regalos.racha || 1) + 1);
    if(dias === 0) return Math.max(1, state.regalos.racha || 1);
    return 1;
  }
  function reclamarDiario(){
    asegurar();
    if(state.regalos.ultimo === hoy()){
      toast('El regalo de hoy ya está reclamado');
      return false;
    }
    const dia = rachaSiguiente();
    const premio = PREMIOS_DIA[dia-1];
    state.money += premio;
    state.regalos.ultimo = hoy();
    state.regalos.racha = dia;
    guardar();
    refrescarMenu();
    toast('🎁 Regalo del día ' + dia + ': +' + premio + '💰');
    renderRegalos();
    return true;
  }

  function renderRegalos(){
    asegurar();
    const el = $('regalosBody');
    if(!el) return;
    const reclamado = state.regalos.ultimo === hoy();
    const diaHoy = reclamado ? state.regalos.racha : rachaSiguiente();

    let html = '<div class="stat-hero">RACHA DE ' + (state.regalos.racha || 0) + ' DÍA(S) · UN REGALO CADA 24 H</div>';
    PREMIOS_DIA.forEach((p, i)=>{
      const n = i + 1;
      const hecho = (state.regalos.racha || 0) >= n && (reclamado || n < diaHoy);
      const esHoy = !reclamado && n === diaHoy;
      html += '<div class="gift-row' + (hecho ? ' claimed' : '') + (esHoy ? ' today' : '') + '">'
        + '<span>' + (hecho ? '✅' : '🎁') + ' Día ' + n + '</span>'
        + '<b class="reward">+' + p + '💰</b></div>';
    });
    html += '<div style="text-align:center;margin-top:12px">'
      + '<button class="mini-btn" id="btnDiario"' + (reclamado ? ' disabled' : '') + '>'
      + (reclamado ? 'Ya reclamado hoy' : 'RECLAMAR REGALO DE HOY') + '</button></div>';

    html += '<h2 style="margin-top:24px">🎯 RETOS DE LA SEMANA</h2>';
    const sem = state.semana;
    SEMANALES.forEach(w=>{
      const hecho = sem.hechos.includes(w.id);
      const prog = Math.min(w.meta, Math.max(0, progresoSemanal(w)));
      html += '<div class="code-row' + (hecho ? ' done' : '') + '">'
        + '<span>' + (hecho ? '✅' : '⏳') + ' ' + w.texto
        + '<div class="progress"><div class="fill" style="width:' + (prog / w.meta * 100) + '%"></div></div>'
        + '<small>' + prog + ' / ' + w.meta + '</small></span>'
        + (hecho ? '<b style="color:#0f8">✓</b>'
                 : (prog >= w.meta
                    ? '<button class="mini-btn" data-sem="' + w.id + '">RECLAMAR</button>'
                    : '<b class="reward">' + w.premio + '💰</b>'))
        + '</div>';
    });
    if(sem.regalo){
      html += '<div class="code-row done"><span>🎁 Regalo semanal por completar los 3 retos</span><b style="color:#0f8">✓ +15000💰</b></div>';
    }else{
      html += '<div class="code-row"><span>🎁 Regalo semanal: completa los 3 retos</span><b class="reward">15000💰</b></div>';
    }
    el.innerHTML = html;

    const bd = $('btnDiario');
    if(bd) bd.onclick = reclamarDiario;
    el.querySelectorAll('[data-sem]').forEach(b=>{
      b.onclick = ()=>reclamarSemanal(b.dataset.sem);
    });
  }

  const SEMANALES = [
    {id: 'w1', texto: 'Gana 3 carreras esta semana', meta: 3, campo: 'wins', premio: 2500},
    {id: 'w2', texto: 'Recorre 8.000 m esta semana', meta: 8000, campo: 'totalDist', premio: 3000},
    {id: 'w3', texto: 'Corre 4 carreras en la ciudad', meta: 4, campo: 'ciudad', premio: 4000}
  ];
  function progresoSemanal(w){
    const base = state.semana.base || {};
    const ahora = w.campo === 'ciudad' ? ciudadTotal() : (state[w.campo] || 0);
    return ahora - (base[w.campo] || 0);
  }
  function reclamarSemanal(id){
    asegurar();
    const w = SEMANALES.find(x=>x.id === id);
    if(!w || state.semana.hechos.includes(id)) return;
    if(progresoSemanal(w) < w.meta) return;
    state.semana.hechos.push(id);
    state.money += w.premio;
    let extra = '';
    if(state.semana.hechos.length === SEMANALES.length && !state.semana.regalo){
      state.semana.regalo = true;
      state.money += 15000;
      extra = '\n🎁 Regalo semanal: +15000💰';
    }
    guardar();
    refrescarMenu();
    toast('🎯 Reto semanal: +' + w.premio + '💰' + extra);
    renderRegalos();
  }

  /* ------------------------- códigos ------------------------- */
  /* Códigos públicos. Cada uno tiene su nombre nuevo, sus alias antiguos (para
     que los que ya conocías sigan funcionando) y su propio efecto. */
  const CODIGOS = [
    {clave:'map33', nombre:'MUNDO33', alias:['map33'], tipo:'dinero',
      texto:'1.000.000 de monedas', premio:'1.000.000💰',
      aplicar: ()=>{ state.money += 1000000; }},
    {clave:'garaje22', nombre:'GARAJE22', alias:['garaje22'], tipo:'coche',
      texto:'Todos los coches desbloqueados', premio:'🚗 ALL',
      aplicar: ()=>{ CARS.forEach(c=>{ if(!state.owned.includes(c.id)){ state.owned.push(c.id); state.custom[c.id] = state.custom[c.id] || base(); } }); }},
    {clave:'turbo44', nombre:'MOTOR44', alias:['turbo44'], tipo:'motor',
      texto:'Motor nitro en todos tus coches', premio:'⚙️',
      aplicar: ()=>{ state.owned.forEach(id=>{ state.custom[id] = state.custom[id] || base(); state.custom[id].engine = 2; }); }},
    {clave:'ruedas55', nombre:'LLANTAS55', alias:['ruedas55'], tipo:'llantas',
      texto:'Llantas racing en todos tus coches', premio:'🛞',
      aplicar: ()=>{ state.owned.forEach(id=>{ state.custom[id] = state.custom[id] || base(); state.custom[id].wheel = 2; }); }},
    {clave:'aleron66', nombre:'ALERON66', alias:['aleron66'], tipo:'aleron',
      texto:'Alerón alto en todos tus coches', premio:'🏁',
      aplicar: ()=>{ state.owned.forEach(id=>{ state.custom[id] = state.custom[id] || base(); state.custom[id].spoiler = 2; }); }},
    {clave:'neon77', nombre:'NEON77', alias:['neon77'], tipo:'color',
      texto:'Pintura cian neón en todos tus coches', premio:'🎨',
      aplicar: ()=>{ state.owned.forEach(id=>{ state.custom[id] = state.custom[id] || base(); state.custom[id].color = '#00f0ff'; }); }},
    {clave:'regalo88', nombre:'REGALO88', alias:['regalo88'], tipo:'regalo',
      texto:'Reabre el regalo del día y suma 5.000', premio:'🎁',
      aplicar: ()=>{ state.money += 5000; if(state.regalos) state.regalos.ultimo = null; }},
    {clave:'turbo99', nombre:'PACK99', alias:['turbo99'], tipo:'combo',
      texto:'100.000 monedas y todos los coches al máximo', premio:'💎',
      aplicar: ()=>{
        state.money += 100000;
        CARS.forEach(c=>{
          if(!state.owned.includes(c.id)) state.owned.push(c.id);
          const cu = state.custom[c.id] = state.custom[c.id] || base();
          cu.engine = 2; cu.wheel = 2; cu.spoiler = 2;
        });
      }}
  ];

  // Los códigos se aceptan en mayúsculas, minúsculas, con espacios o guiones
  function normalizar(txt){
    let t = String(txt == null ? '' : txt).trim().toLowerCase();
    try{ t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }catch(e){}
    return t.replace(/[\s\-_·.]/g, '');
  }

  function canjear(txt){
    asegurar();
    const codigo = normalizar(txt == null ? ($('codeInput') ? $('codeInput').value : '') : txt);
    if(!codigo){ toast('Escribe un código'); return false; }

    if(huella(codigo) === HUELLA_CREADOR){
      if(state.admin){ toast('Ya tienes los poderes de creador'); return false; }
      state.admin = true;
      guardar();
      actualizarCreador();
      renderCodigos();
      toast('🛠️ Código de creador aceptado\nPanel de creador desbloqueado');
      return true;
    }

    const def = CODIGOS.find(c=> c.clave === codigo
      || normalizar(c.nombre) === codigo
      || (c.alias || []).indexOf(codigo) >= 0);
    if(!def){ toast('Código no válido'); return false; }
    if(state.codigos[def.clave]){ toast('Ese código ya lo usaste'); return false; }
    def.aplicar();
    state.codigos[def.clave] = true;
    guardar();
    refrescarMenu();
    if(typeof renderGarage === 'function') renderGarage();
    toast('🔑 Código canjeado: ' + def.texto);
    renderCodigos();
    return true;
  }

  function renderCodigos(){
    asegurar();
    const el = $('codigosBody');
    if(!el) return;
    el.innerHTML = '<div class="stat-hero">CÓDIGOS DISPONIBLES</div>' + CODIGOS.map(c=>{
      const usado = !!state.codigos[c.clave];
      return '<div class="code-row' + (usado ? ' done' : '') + '">'
        + '<span><code>' + c.nombre + '</code><br><small>' + c.texto + '</small></span>'
        + '<b style="color:' + (usado ? '#0f8' : '#fc0') + '">' + (usado ? '✓ USADO' : c.premio) + '</b></div>';
    }).join('');
    const inp = $('codeInput'), btn = $('codeBtn');
    if(btn && !btn.onclick){
      btn.onclick = ()=>{ canjear(); if(inp) inp.value = ''; };
    }
    if(inp && !inp.onkeydown){
      inp.onkeydown = e=>{ if(e.key === 'Enter'){ canjear(); inp.value = ''; } };
    }
  }

  /* ------------------------- panel de creador ------------------------- */
  function actualizarCreador(){
    const card = $('cardCreador');
    if(card) card.style.display = state.admin ? '' : 'none';
  }
  function renderCreador(){
    asegurar();
    const el = $('creadorBody');
    if(!el) return;
    if(!state.admin){
      el.innerHTML = '<div class="code-row"><span>Necesitas el código de creador para entrar aquí.</span></div>';
      return;
    }
    const filas = [
      ['💰 Añadir 1.000.000 de monedas', 'darDinero'],
      ['🚗 Desbloquear todos los coches', 'darCoches'],
      ['⚙️ Mejoras al máximo en todos los coches', 'darMejoras'],
      ['🛡️ Modo dios: sin daños y +40% de velocidad', 'dios'],
      ['💎 Premios x3 en las carreras', 'bonus'],
      ['🔄 Reiniciar el contador de regalos diarios', 'resetRegalos']
    ];
    el.innerHTML = '<div class="stat-hero">PODERES DE CREADOR ACTIVOS</div>'
      + filas.map(([txt, acc])=>{
          const on = (acc === 'dios' && state.adminGod) || (acc === 'bonus' && state.adminBonus);
          return '<div class="code-row' + (on ? ' done' : '') + '"><span>' + txt + '</span>'
            + '<button class="mini-btn' + (on ? '' : ' alt') + '" data-admin="' + acc + '">'
            + (acc === 'dios' || acc === 'bonus' ? (on ? 'ON' : 'OFF') : 'USAR') + '</button></div>';
        }).join('')
      + '<div class="code-row"><span>👤 Cuenta: ' + cuentaActiva() + '</span><b style="color:#0f8">CREADOR</b></div>';
    el.querySelectorAll('[data-admin]').forEach(b=>{
      b.onclick = ()=>accionCreador(b.dataset.admin);
    });
  }
  function accionCreador(acc){
    if(!state.admin) return;
    if(acc === 'darDinero'){ state.money += 1000000; toast('💰 +1.000.000'); }
    if(acc === 'darCoches'){ CARS.forEach(c=>{ if(!state.owned.includes(c.id)){ state.owned.push(c.id); state.custom[c.id] = state.custom[c.id] || base(); } }); toast('🚗 Todos los coches son tuyos'); }
    if(acc === 'darMejoras'){ state.owned.forEach(id=>{ state.custom[id] = state.custom[id] || base(); state.custom[id].engine = 2; state.custom[id].wheel = 2; state.custom[id].spoiler = 2; }); toast('⚙️ Mejoras al máximo'); }
    if(acc === 'dios'){ state.adminGod = !state.adminGod; toast('🛡️ Modo dios: ' + (state.adminGod ? 'activado' : 'desactivado')); }
    if(acc === 'bonus'){ state.adminBonus = !state.adminBonus; toast('💎 Premios x3: ' + (state.adminBonus ? 'activado' : 'desactivado')); }
    if(acc === 'resetRegalos'){ state.regalos = {ultimo: null, racha: 0}; toast('🔄 Regalos diarios reiniciados'); }
    guardar();
    refrescarMenu();
    if(typeof renderGarage === 'function') renderGarage();
    renderCreador();
  }

  /* ------------------------- cuentas ------------------------- */
  function cargarCuentas(){
    try{
      const c = JSON.parse(localStorage.getItem(CLAVE_CUENTAS));
      if(c && c.lista && typeof c.lista === 'object') return c;
    }catch(e){}
    return {activo: 'INVITADO', lista: {}};
  }
  let cuentas = cargarCuentas();
  function cuentaActiva(){ return cuentas.activo; }

  function estadoNuevo(){
    return {money: 500, wins: 0, totalDist: 0, maxSpeed: 0, owned: ['starter'], current: 'starter',
      custom: {starter: base()}, challengesDone: [], ajustes: state && state.ajustes ? state.ajustes : undefined};
  }

  function espejar(){
    try{
      cuentas.lista[cuentas.activo] = state;
      localStorage.setItem(CLAVE_CUENTAS, JSON.stringify(cuentas));
    }catch(e){}
  }
  function guardarCuentas(){
    try{ localStorage.setItem(CLAVE_CUENTAS, JSON.stringify(cuentas)); }catch(e){}
  }

  function cambiarCuenta(nombre){
    if(!cuentas.lista[nombre]) return;
    espejar();
    try{ localStorage.setItem('sm_save', JSON.stringify(cuentas.lista[nombre])); }catch(e){}
    cuentas.activo = nombre;
    guardarCuentas();
    location.reload();
  }
  function crearCuenta(correo){
    // las cuentas se registran con un correo de Gmail
    const n = String(correo || '').trim().toLowerCase();
    if(!n){ toast('Escribe tu correo de Gmail'); return false; }
    if(!/^[^\s@]+@gmail\.com$/.test(n)){ toast('Usa un correo de Gmail (@gmail.com)'); return false; }
    if(cuentas.lista[n]){ toast('Ese correo ya tiene cuenta'); return false; }
    espejar();
    cuentas.lista[n] = estadoNuevo();
    cuentas.activo = n;
    try{ localStorage.setItem('sm_save', JSON.stringify(cuentas.lista[n])); }catch(e){}
    guardarCuentas();
    toast('👤 Cuenta ' + n + ' creada');
    location.reload();
    return true;
  }
  function borrarCuenta(nombre){
    const nombres = Object.keys(cuentas.lista);
    if(nombres.length <= 1){ toast('No puedes borrar la única cuenta'); return false; }
    delete cuentas.lista[nombre];
    if(cuentas.activo === nombre){
      const otro = Object.keys(cuentas.lista)[0];
      cuentas.activo = otro;
      try{ localStorage.setItem('sm_save', JSON.stringify(cuentas.lista[otro])); }catch(e){}
    }
    guardarCuentas();
    toast('Cuenta borrada');
    location.reload();
    return true;
  }
  function exportar(){
    try{
      return btoa(unescape(encodeURIComponent(JSON.stringify(state))));
    }catch(e){ return ''; }
  }
  function importar(codigo){
    try{
      const txt = decodeURIComponent(escape(atob(String(codigo || '').trim())));
      const datos = JSON.parse(txt);
      if(!datos || typeof datos.money !== 'number' || !Array.isArray(datos.owned)) throw new Error('formato');
      espejar();
      let nombre = 'IMPORTADA';
      let n = 2;
      while(cuentas.lista[nombre]) nombre = 'IMPORTADA' + (n++);
      cuentas.lista[nombre] = datos;
      cuentas.activo = nombre;
      try{ localStorage.setItem('sm_save', JSON.stringify(datos)); }catch(e){}
      guardarCuentas();
      toast('👤 Partida importada en la cuenta ' + nombre);
      location.reload();
      return true;
    }catch(e){
      toast('El código de partida no es válido');
      return false;
    }
  }

  function renderCuenta(){
    asegurar();
    const el = $('cuentaBody');
    if(!el) return;
    const nombres = Object.keys(cuentas.lista);
    el.innerHTML = '<div class="stat-hero">CUENTA ACTIVA: ' + cuentaActiva() + '</div>'
      + '<div class="account-row"><span>💰 ' + state.money + ' · 🏆 ' + state.wins + ' victorias · 🚗 ' + state.owned.length + ' coches</span></div>'
      + '<div class="account-row"><span>👥 PERSONAJE: ' + (function(){try{var p=(window.pjActual?pjActual():window.personajeActual);return p&&p.nombre?p.nombre:'sin elegir'}catch(e){return 'sin elegir'}})() + '</span>'
      + '<button class="mini-btn" onclick="if(window.abrirPersonajes) abrirPersonajes()">CAMBIAR</button></div>'
      + nombres.map(n=>{
          const d = cuentas.lista[n] || {};
          return '<div class="account-row' + (n === cuentas.activo ? ' today' : '') + '">'
            + '<span>' + (n === cuentas.activo ? '✅ ' : '👤 ') + n
            + '<br><small>💰 ' + (d.money || 0) + ' · 🚗 ' + ((d.owned || []).length || 0) + '</small></span>'
            + (n === cuentas.activo
                ? '<b style="color:#0f8">ACTIVA</b>'
                : '<span><button class="mini-btn" data-usar="' + n + '">USAR</button> '
                  + '<button class="mini-btn alt" data-borrar="' + n + '">BORRAR</button></span>')
            + '</div>';
        }).join('')
      + '<div class="stat-hero" style="margin-top:16px">CREAR CUENTA CON GMAIL</div>'
      + '<div class="code-input"><input id="cuentaNombre" type="email" placeholder="tucorreo@gmail.com" maxlength="60" autocomplete="email" inputmode="email">'
      + '<button class="mini-btn" id="btnCrearCuenta">CREAR</button></div>'
      + '<div class="account-row"><span><small>Solo se aceptan correos de Gmail (@gmail.com).</small></span></div>'
      + '<div class="stat-hero" style="margin-top:16px">GUARDAR EN OTRO DISPOSITIVO</div>'
      + '<div class="code-input"><input id="codigoPartida" placeholder="PEGA AQUÍ TU CÓDIGO DE PARTIDA"><button class="mini-btn alt" id="btnImportar">IMPORTAR</button></div>'
      + '<div style="text-align:center"><button class="mini-btn alt" id="btnExportar">COPIAR MI CÓDIGO DE PARTIDA</button></div>'
      + '<div class="account-row"><span><small>El progreso se guarda en este navegador. El código de partida sirve para llevarlo a otro dispositivo.</small></span></div>';

    el.querySelectorAll('[data-usar]').forEach(b=>{ b.onclick = ()=>cambiarCuenta(b.dataset.usar); });
    el.querySelectorAll('[data-borrar]').forEach(b=>{ b.onclick = ()=>borrarCuenta(b.dataset.borrar); });
    const bc = $('btnCrearCuenta');
    if(bc) bc.onclick = ()=>crearCuenta($('cuentaNombre') ? $('cuentaNombre').value : '');
    const be = $('btnExportar');
    if(be) be.onclick = ()=>{
      const codigo = exportar();
      if(navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(codigo).then(()=>toast('Código de partida copiado'), ()=>toast('Copia este código:\n' + codigo.slice(0,60) + '…'));
      } else {
        toast('Código de partida:\n' + codigo.slice(0, 60) + '…');
      }
    };
    const bi = $('btnImportar');
    if(bi) bi.onclick = ()=>importar($('codigoPartida') ? $('codigoPartida').value : '');
  }

  /* ------------------------- arranque ------------------------- */
  function mostrar(id){
    if(id === 'regalos') renderRegalos();
    if(id === 'codigos') renderCodigos();
    if(id === 'cuenta') renderCuenta();
    if(id === 'creador') renderCreador();
  }

  asegurar();
  if(!cuentas.lista[cuentas.activo]) cuentas.lista[cuentas.activo] = state;
  espejar();

  // cada guardado del juego actualiza también la cuenta activa
  const guardarJuego = window.save;
  window.save = function(){
    try{ guardarJuego(); }catch(e){}
    espejar();
  };

  actualizarCreador();

  window.Meta = {
    mostrar, canjear, reclamarDiario, reclamarSemanal,
    exportar, importar, crearCuenta, cambiarCuenta, borrarCuenta,
    accionCreador,
    cuentaActiva, renderCuenta, renderRegalos, renderCodigos, renderCreador,
    estado: ()=>({
      admin: !!state.admin, dios: !!state.adminGod, bonus: !!state.adminBonus,
      regaloHoy: state.regalos.ultimo === hoy(), racha: state.regalos.racha || 0,
      semana: state.semana.clave, hechos: state.semana.hechos.slice(),
      cuenta: cuentas.activo, cuentas: Object.keys(cuentas.lista), codigos: Object.keys(state.codigos || {})
    })
  };
})();
