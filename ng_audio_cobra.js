/* STREET MACHINE HD — motor del Mustang SVT Cobra R
   El Cobra no usa un clip grabado: su motor se sintetiza con Web Audio (un V8
   con cuerpo de graves, ligeras variaciones de ralentí y un arranque propio de
   motor de arranque que engancha y sube de vueltas). Suena distinto al Aventador.

   También expone window.MotorAuto, que elige el motor del coche que conduces y
   apaga el otro, para que nunca se queden dos sonando a la vez.
*/
(function(){
  const C = {
    activo: false,
    encendido: false,
    silencio: false,
    arrancando: false,
    error: null
  };

  let ctx = null, maestro = null, filtro = null, cuerpo = null, lope = null;
  let fuentes = [];        // osciladores y ruido en marcha
  let gananciaRuido = null, lfoNodo = null;
  let vol = 0, volObj = 0, f0 = 42, f0Obj = 42, corte = 600, corteObj = 600;
  let tArranque = 0, tUltimo = 0;
  let porNodos = false;

  // Marchas del V8: el tono sube dentro de cada marcha y cae al cambiar
  const MARCHAS = [0, 55, 105, 160, 215, 275, 340];

  function rpmDe(kmh){
    kmh = Math.max(0, kmh || 0);
    for(let i = 0; i < MARCHAS.length - 1; i++){
      if(kmh < MARCHAS[i + 1]){
        const f = (kmh - MARCHAS[i]) / (MARCHAS[i + 1] - MARCHAS[i]);
        return {rpm: .2 + .8 * f, marcha: i};
      }
    }
    return {rpm: 1, marcha: MARCHAS.length - 2};
  }

  function curvaDistorsion(){
    const n = 1024, c = new Float32Array(n);
    for(let i = 0; i < n; i++){
      const x = (i / (n - 1)) * 2 - 1;
      c[i] = Math.tanh(x * 2.4);
    }
    return c;
  }

  function ruidoBuffer(){
    const largo = Math.floor(ctx.sampleRate * 1.6);
    const b = ctx.createBuffer(1, largo, ctx.sampleRate);
    const d = b.getChannelData(0);
    for(let i = 0; i < largo; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  function crearCadena(){
    if(porNodos) return true;
    const CA = window.AudioContext || window.webkitAudioContext;
    if(!CA){ C.error = 'sin Web Audio'; return false; }
    try{
      ctx = new CA();
      maestro = ctx.createGain(); maestro.gain.value = 0;

      filtro = ctx.createBiquadFilter();
      filtro.type = 'lowpass'; filtro.frequency.value = 640; filtro.Q.value = 1.1;

      cuerpo = ctx.createBiquadFilter();
      cuerpo.type = 'peaking'; cuerpo.frequency.value = 105; cuerpo.gain.value = 9; cuerpo.Q.value = 1.3;

      const suave = ctx.createWaveShaper();
      suave.curve = curvaDistorsion(); suave.oversample = '2x';

      // el ralentí de un V8 nunca es perfectamente regular
      lope = ctx.createGain(); lope.gain.value = 1;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 7.5;
      const lfoG = ctx.createGain(); lfoG.gain.value = .12;
      lfo.connect(lfoG); lfoG.connect(lope.gain);
      lfo.start();
      lfoNodo = lfo;

      filtro.connect(cuerpo); cuerpo.connect(suave); suave.connect(maestro);
      maestro.connect(lope); lope.connect(ctx.destination);
      porNodos = true;
      return true;
    }catch(e){
      C.error = 'audio simple';
      porNodos = false;
      return false;
    }
  }

  function arrancarFuentes(){
    if(!porNodos) return;
    detenerFuentes();
    try{
      // tres capas: el golpe grave, el cuerpo y el filo metálico del escape
      const capas = [
        {tipo:'sawtooth', mul:.5,  gain:.55, det:0},
        {tipo:'sawtooth', mul:1,   gain:.42, det:6},
        {tipo:'square',   mul:1.98, gain:.16, det:-8}
      ];
      for(const c of capas){
        const o = ctx.createOscillator();
        o.type = c.tipo;
        o.frequency.value = f0 * c.mul;
        o.detune.value = c.det;
        const g = ctx.createGain(); g.gain.value = c.gain;
        o.connect(g); g.connect(filtro);
        o.start();
        fuentes.push(o);
      }
      // aire del escape
      const ns = ctx.createBufferSource();
      ns.buffer = ruidoBuffer(); ns.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = .9;
      gananciaRuido = ctx.createGain(); gananciaRuido.gain.value = .04;
      ns.connect(bp); bp.connect(gananciaRuido); gananciaRuido.connect(maestro);
      ns.start();
      fuentes.push(ns);
    }catch(e){ C.error = 'sin osciladores'; }
  }

  function detenerFuentes(){
    for(const f of fuentes){
      try{ f.stop(); }catch(e){}
      try{ f.disconnect(); }catch(e){}
    }
    fuentes = [];
  }

  C.iniciar = function(){
    if(C.silencio) return false;
    if(C.activo) return true;
    if(!crearCadena()) return false;
    if(ctx.state === 'suspended'){ try{ ctx.resume(); }catch(e){} }
    C.activo = true;
    C.encendido = true;
    C.arrancando = true;
    tArranque = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    vol = 0; volObj = .28;
    f0 = 28; f0Obj = 28;
    corte = 420; corteObj = 420;
    arrancarFuentes();
    try{
      maestro.gain.cancelScheduledValues(ctx.currentTime);
      maestro.gain.setValueAtTime(0, ctx.currentTime);
    }catch(e){}
    return true;
  };

  C.actualizar = function(kmh, gas){
    if(!C.activo || C.silencio || !porNodos) return;
    const ahora = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const dt = tUltimo ? Math.min(.25, (ahora - tUltimo) / 1000) : .016;
    tUltimo = ahora;

    const vel = Math.abs(kmh || 0);
    const {rpm} = rpmDe(vel);
    const acelerando = !!gas;
    const t = (ahora - tArranque) / 1000;

    if(t < .8){
      // motor de arranque: golpes cortos y bajos antes de encender
      const pulso = Math.abs(Math.sin(t * Math.PI * 9));
      f0Obj = 27 + 7 * pulso;
      volObj = .16 + .12 * pulso;
      corteObj = 380;
      C.arrancando = true;
    }else if(t < 1.3){
      // engancha y sube de vueltas hasta el ralentí
      const k = (t - .8) / .5;
      f0Obj = 34 + 70 * Math.sin(k * Math.PI);
      volObj = .24 + .16 * Math.sin(k * Math.PI);
      corteObj = 420 + 900 * Math.sin(k * Math.PI);
      C.arrancando = true;
    }else{
      C.arrancando = false;
      if(vel < 2 && !acelerando){
        f0Obj = 42;                    // ralentí bajo y redondo
        volObj = .16;
        corteObj = 520;
      }else{
        f0Obj = 42 + rpm * 118 + (acelerando ? 6 : 0);
        volObj = .2 + (acelerando ? .3 : .06) + Math.min(.18, vel / 1300);
        corteObj = 520 + rpm * 1500 + (acelerando ? 450 : 0);
      }
    }
    f0Obj = Math.max(24, Math.min(190, f0Obj));
    volObj = Math.max(0, Math.min(.6, volObj));

    const suave = Math.min(1, dt * 8);
    f0 += (f0Obj - f0) * suave;
    vol += (volObj - vol) * suave;
    corte += (corteObj - corte) * suave;

    try{
      const mul = [.5, 1, 1.98];
      let k = 0;
      for(const f of fuentes){
        if(f.frequency && mul[k] !== undefined){
          f.frequency.setTargetAtTime(f0 * mul[k++], ctx.currentTime, .04);
        }
      }
      filtro.frequency.setTargetAtTime(corte, ctx.currentTime, .06);
      if(gananciaRuido) gananciaRuido.gain.setTargetAtTime(.02 + (acelerando ? .05 : .015), ctx.currentTime, .08);
      maestro.gain.setTargetAtTime(C.silencio ? 0 : vol, ctx.currentTime, .05);
    }catch(e){}
  };

  C.detener = function(){
    if(!C.activo && !C.encendido) return;
    C.activo = false;
    C.encendido = false;
    C.arrancando = false;
    vol = 0; volObj = 0;
    if(porNodos && maestro && ctx){
      try{ maestro.gain.setTargetAtTime(0, ctx.currentTime, .04); }catch(e){}
    }
    setTimeout(()=>{ if(!C.activo) detenerFuentes(); }, 160);
  };

  C.silenciar = function(v){
    C.silencio = !!v;
    if(C.silencio) C.detener();
  };

  C.estado = function(){
    return {
      activo: C.activo,
      encendido: C.encendido,
      arrancando: C.arrancando,
      disponible: !!porNodos,
      volumen: Math.round(vol * 100) / 100,
      rpm: Math.round(f0),
      filtro: Math.round(corte),
      porNodos: porNodos,
      error: C.error
    };
  };

  window.MotorCobra = C;

  /* ------------------- SELECTOR DEL MOTOR QUE SUENA ------------------- */
  const MOTORES = {aventador: window.MotorAventador, cobra: C};
  const AUTO = {
    actual: null,
    iniciar(id){
      const m = MOTORES[id];
      if(!m) return false;
      if(this.actual && this.actual !== m){ try{ this.actual.detener(); }catch(e){} }
      this.actual = m;
      return m.iniciar();
    },
    actualizar(id, kmh, gas){
      const m = MOTORES[id];
      if(!m) return;
      if(this.actual !== m){
        if(this.actual){ try{ this.actual.detener(); }catch(e){} }
        this.actual = m;
        m.iniciar();
      }
      m.actualizar(kmh, gas);
    },
    detener(){
      for(const k in MOTORES){ try{ MOTORES[k].detener(); }catch(e){} }
      this.actual = null;
    },
    silenciar(v){
      for(const k in MOTORES){ if(MOTORES[k].silenciar) MOTORES[k].silenciar(v); }
    },
    activo(){ return !!(this.actual && this.actual.estado && this.actual.estado().activo); },
    motor(){ return this.actual; },
    estado(){
      return {
        actual: this.actual === MOTORES.aventador ? 'aventador' : this.actual === MOTORES.cobra ? 'cobra' : null,
        aventador: MOTORES.aventador.estado(),
        cobra: C.estado()
      };
    }
  };
  window.MotorAuto = AUTO;
})();
