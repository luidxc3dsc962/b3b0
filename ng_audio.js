/* STREET MACHINE HD — sonido del motor del Aventador
   Usa sonidos/aventador.mp3 en bucle, pero no lo reproduce tal cual: lo pasa por
   Web Audio con filtro y ganancia, y mueve tono y volumen como un motor de verdad.

   Reglas de sonido:
   - Al encender el coche suena el arranque y luego el ralentí, bajito.
   - Al acelerar sube el tono y el volumen; al soltar el gas se queda en ralentí.
   - Solo suena con el coche encendido: al salir de la carrera o del mundo abierto
     se apaga del todo, no se queda sonando de fondo.
*/
(function(){
  const RUTA = 'sonidos/aventador.mp3';
  const M = {
    activo: false,        // suena ahora mismo
    encendido: false,     // motor en marcha (aunque esté en ralentí)
    disponible: true,
    silencio: false,
    error: null,
    arrancando: false
  };

  let el = null;        // <audio> que aporta el sonido grabado
  let ctx = null;       // AudioContext
  let nodo = null;      // MediaElementSource
  let filtro = null;    // recorta los agudos: menos "latita"
  let realce = null;    // realza los graves del motor
  let ganancia = null;  // volumen
  let lfo = null, lfoGain = null; // vibrato suave del motor
  let porNodos = false; // true si Web Audio funciona
  let rate = .8, rateObj = .8;
  let vol = 0, volObj = 0;
  let tArranque = 0;
  let tUltimo = 0;

  // Cambios de marcha: el tono sube dentro de cada marcha y cae al cambiar
  const MARCHAS = [0, 45, 90, 130, 175, 220, 265, 330];

  function rpmDe(kmh){
    kmh = Math.max(0, kmh || 0);
    for(let i = 0; i < MARCHAS.length - 1; i++){
      if(kmh < MARCHAS[i + 1]){
        const f = (kmh - MARCHAS[i]) / (MARCHAS[i + 1] - MARCHAS[i]);
        return { rpm: .22 + .78 * f, marcha: i };
      }
    }
    return { rpm: 1, marcha: MARCHAS.length - 2 };
  }

  function crearElemento(){
    if(el) return el;
    try{
      el = new Audio();
    }catch(e){ M.disponible = false; M.error = 'sin audio'; return null; }
    el.src = RUTA;
    el.loop = true;
    el.preload = 'auto';
    el.volume = porNodos ? 1 : 0;
    // el tono tiene que seguir a las revoluciones, no solo a la velocidad
    try{ el.preservesPitch = false; }catch(e){}
    if('mozPreservesPitch' in el) el.mozPreservesPitch = false;
    if('webkitPreservesPitch' in el) el.webkitPreservesPitch = false;
    el.addEventListener('error', ()=>{
      M.disponible = false; M.error = 'no se pudo cargar ' + RUTA;
      M.activo = false; M.encendido = false;
    });
    return el;
  }

  function crearCadena(){
    if(porNodos || ctx) return porNodos;
    const a = crearElemento();
    if(!a) return false;
    const CA = window.AudioContext || window.webkitAudioContext;
    if(!CA) return false;                       // navegador viejo: queda el modo directo
    try{
      ctx = new CA();
      nodo = ctx.createMediaElementSource(a);
      filtro = ctx.createBiquadFilter();
      filtro.type = 'lowpass'; filtro.frequency.value = 900; filtro.Q.value = .9;
      realce = ctx.createBiquadFilter();
      realce.type = 'peaking'; realce.frequency.value = 190; realce.gain.value = 7; realce.Q.value = 1.1;
      ganancia = ctx.createGain(); ganancia.gain.value = 0;
      // vibrato muy leve: el motor nunca suena perfectamente plano
      lfo = ctx.createOscillator(); lfo.frequency.value = 6.5;
      lfoGain = ctx.createGain(); lfoGain.gain.value = 14;
      lfo.connect(lfoGain); lfoGain.connect(filtro.frequency);
      nodo.connect(filtro); filtro.connect(realce); realce.connect(ganancia);
      ganancia.connect(ctx.destination);
      lfo.start();
      porNodos = true;
      a.volume = 1;
      return true;
    }catch(e){
      porNodos = false;
      M.error = 'audio simple';
      return false;
    }
  }

  function aplicarVolumen(v){
    if(porNodos && ganancia){
      const ahora = ctx.currentTime;
      ganancia.gain.setTargetAtTime(v, ahora, .05);
    }else if(el){
      try{ el.volume = Math.max(0, Math.min(1, v)); }catch(e){}
    }
  }

  M.iniciar = function(){
    if(M.silencio || !M.disponible) return false;
    const a = crearElemento();
    if(!a) return false;
    crearCadena();
    if(ctx && ctx.state === 'suspended'){ try{ ctx.resume(); }catch(e){} }
    if(M.activo) return true;                 // ya sonaba: no reiniciar el arranque

    M.activo = true;
    M.encendido = true;
    M.arrancando = true;
    tArranque = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    rate = .45;                                // el motor arranca bajo y sube
    rateObj = .78;
    volObj = .5;
    aplicarVolumen(0);
    try{
      a.currentTime = 0;
      const p = a.play();
      if(p && p.catch) p.catch(()=>{ M.activo = false; M.encendido = false; });
    }catch(e){ M.activo = false; M.encendido = false; }
    return true;
  };

  M.actualizar = function(kmh, gas){
    if(!M.activo || M.silencio || !el) return;
    const ahora = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const dt = tUltimo ? Math.min(.25, (ahora - tUltimo) / 1000) : .016;
    tUltimo = ahora;

    const vel = Math.abs(kmh || 0);
    const { rpm } = rpmDe(vel);
    const acelerando = !!gas;

    // arranque: medio segundo de subida antes de quedarse en ralentí
    const enArranque = M.arrancando && (ahora - tArranque) < 700;
    if(!enArranque) M.arrancando = false;

    // tono: sigue las revoluciones; el ralentí se queda bajo y estable
    if(enArranque){
      const t = (ahora - tArranque) / 700;
      rateObj = .45 + (0.74 - .45) * t;
      volObj = .5 - .28 * t;
    }else if(vel < 2 && !acelerando){
      rateObj = .72 + (acelerando ? .06 : 0);   // ralentí
      volObj = .12;
    }else{
      rateObj = .64 + rpm * .62 + (acelerando ? .05 : 0);
      volObj = .16 + (acelerando ? .26 : .05) + Math.min(.18, vel / 1400);
    }
    rateObj = Math.max(.45, Math.min(1.5, rateObj));
    volObj = Math.max(0, Math.min(.62, volObj));

    // suavizado: nada de saltos bruscos de tono ni de volumen
    const suave = Math.min(1, dt * 9);
    rate += (rateObj - rate) * suave;
    vol += (volObj - vol) * suave;

    try{ el.playbackRate = rate; }catch(e){}
    if(porNodos && filtro){
      // el filtro se abre con las revoluciones: suena lleno al acelerar
      const corte = 480 + rpm * 2300 + (acelerando ? 500 : 0);
      filtro.frequency.setTargetAtTime(corte, ctx.currentTime, .08);
    }
    aplicarVolumen(M.silencio ? 0 : vol);
  };

  M.detener = function(){
    if(!M.activo && !M.encendido){ if(el) { try{ el.pause(); }catch(e){} } return; }
    M.activo = false;
    M.encendido = false;
    M.arrancando = false;
    vol = 0; volObj = 0;
    aplicarVolumen(0);
    const a = el;
    if(a){
      // pequeña caída antes de parar, para que no corte de golpe
      setTimeout(()=>{ if(!M.activo){ try{ a.pause(); a.currentTime = 0; }catch(e){} } }, 180);
    }
  };

  M.silenciar = function(v){
    M.silencio = !!v;
    if(M.silencio){ M.detener(); }
  };

  M.estado = function(){
    return {
      activo: M.activo,
      encendido: M.encendido,
      arrancando: M.arrancando,
      disponible: M.disponible,
      volumen: Math.round(vol * 100) / 100,
      rate: Math.round(rate * 100) / 100,
      listo: !!(el && el.readyState >= 2),
      pausado: el ? el.paused : true,
      porNodos: porNodos,
      error: M.error
    };
  };

  window.MotorAventador = M;
})();
