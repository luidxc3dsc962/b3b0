/* =====================================================================
   STREET MACHINE HD — motores sintetizados (ng_motores.js)
   Ningun coche usa un clip grabado: cada motor se arma con Web Audio y
   suena distinto. El Mustang Cobra R mantiene su V8 en ng_audio_cobra.js
   y este modulo se encarga del resto (los seis coches de la tienda y el
   Aventador).

   Expone window.MotorAuto, que elige el motor del coche que conduces,
   apaga el anterior y nunca deja dos sonando a la vez.
   ===================================================================== */
(function(){
const CA = window.AudioContext || window.webkitAudioContext;
/* los motores suenan por debajo de la musica: este factor deja aire para ella */
const VOLUMEN_MOTOR = .62;

/* Cada perfil describe un motor:
   idle/rev  ralenti y cuanto sube la frecuencia base con las vueltas
   capas     osciladores del motor (tipo, multiplo de la base, ganancia, desafine)
   filtro    corte del pasa bajos en ralenti y cuanto abre al acelerar
   cuerpo    realce de graves (frecuencia y ganancia)
   aire      ruido de admision/escape (frecuencia y ganancia)
   aspereza  cuanto satura la senal (mas alto = mas ronco)
   lope      irregularidad del ralenti (frecuencia y cantidad)
   turbo     silbido del turbo (frecuencia minima, maxima y ganancia)
   marchas   km/h en los que cambia de marcha: el tono cae al subir de marcha */
const PERFILES = {
  /* 1.6 de cuatro cilindros: fino, nervioso y con el ralenti alto */
  starter: {
    nombre: 'CIVIC LX', idle: 54, rev: 104, volumen: .19,
    capas: [
      {t:'sawtooth', mul:.5, g:.38, det:0},
      {t:'sawtooth', mul:1,  g:.3,  det:12},
      {t:'square',   mul:2,  g:.13, det:-7}
    ],
    filtro: [660, 1500], cuerpo: {f:175, g:5}, aire: {f:980, g:.055},
    aspereza: 1.7, lope: {f:15, a:.06}, turbo: null, arranque: .6,
    marchas: [0, 42, 80, 118, 158, 198, 240, 300]
  },
  /* V8 de empuje americano: graves hondos y ralenti descompasado */
  muscle: {
    nombre: 'MUSTANG GT', idle: 34, rev: 96, volumen: .3,
    capas: [
      {t:'sawtooth', mul:.5, g:.6,  det:0},
      {t:'sawtooth', mul:1,  g:.4,  det:7},
      {t:'square',   mul:1.5, g:.14, det:-9}
    ],
    filtro: [360, 1050], cuerpo: {f:88, g:14}, aire: {f:290, g:.06},
    aspereza: 2.6, lope: {f:6.5, a:.22}, turbo: null, arranque: .85,
    marchas: [0, 55, 100, 150, 205, 265, 330, 400]
  },
  /* seis cilindros con dos turbos: suave, metalico y con silbido */
  jdm: {
    nombre: 'SKYLINE R34', idle: 44, rev: 128, volumen: .24,
    capas: [
      {t:'sawtooth', mul:.5, g:.42, det:0},
      {t:'triangle', mul:1,  g:.4,  det:5},
      {t:'sawtooth', mul:2,  g:.16, det:-6}
    ],
    filtro: [820, 2200], cuerpo: {f:130, g:8}, aire: {f:760, g:.05},
    aspereza: 1.8, lope: {f:9, a:.1}, turbo: {min:1500, max:5200, g:.085}, arranque: .58,
    marchas: [0, 48, 92, 138, 186, 236, 288, 350]
  },
  /* V8 de cigueñal plano: grita arriba y sube de vueltas rapidisimo */
  super: {
    nombre: 'FERRARI 488', idle: 48, rev: 148, volumen: .26,
    capas: [
      {t:'sawtooth', mul:.5, g:.36, det:0},
      {t:'sawtooth', mul:1,  g:.42, det:9},
      {t:'sawtooth', mul:2,  g:.22, det:-11},
      {t:'square',   mul:3,  g:.08, det:4}
    ],
    filtro: [1000, 2700], cuerpo: {f:150, g:8}, aire: {f:1150, g:.06},
    aspereza: 2.1, lope: {f:11, a:.08}, turbo: null, arranque: .52,
    marchas: [0, 52, 98, 146, 196, 248, 302, 360]
  },
  /* V12 italiano de 12 cilindros: agudo, limpio y con muchas harmonicas */
  hyper: {
    nombre: 'LAMBORGHINI', idle: 50, rev: 162, volumen: .27,
    capas: [
      {t:'sawtooth', mul:.5, g:.32, det:0},
      {t:'sawtooth', mul:1,  g:.44, det:8},
      {t:'square',   mul:2,  g:.24, det:-10},
      {t:'sawtooth', mul:3,  g:.12, det:5}
    ],
    filtro: [1200, 3200], cuerpo: {f:165, g:7}, aire: {f:1300, g:.05},
    aspereza: 1.9, lope: {f:12, a:.07}, turbo: null, arranque: .5,
    marchas: [0, 54, 102, 152, 204, 258, 314, 380]
  },
  /* W16 con cuatro turbos: gigante, muy grave y casi sin vibracion */
  legend: {
    nombre: 'BUGATTI CHIRON', idle: 30, rev: 132, volumen: .3,
    capas: [
      {t:'sine',     mul:.25, g:.5,  det:0},
      {t:'sawtooth', mul:.5,  g:.46, det:0},
      {t:'sawtooth', mul:1,   g:.3,  det:6},
      {t:'triangle', mul:2,   g:.1,  det:-5}
    ],
    filtro: [420, 1700], cuerpo: {f:70, g:15}, aire: {f:420, g:.05},
    aspereza: 1.5, lope: {f:5, a:.09}, turbo: {min:900, max:3600, g:.07}, arranque: .9,
    marchas: [0, 60, 112, 166, 222, 282, 344, 420]
  },
  /* V12 del Aventador: ronco abajo y con un filo metalico al acelerar */
  aventador: {
    nombre: 'AVENTADOR ROADSTER', idle: 47, rev: 155, volumen: .28,
    capas: [
      {t:'sawtooth', mul:.5, g:.44, det:0},
      {t:'sawtooth', mul:1,  g:.42, det:10},
      {t:'square',   mul:1.5, g:.16, det:-8},
      {t:'sawtooth', mul:2.5, g:.1, det:6}
    ],
    filtro: [900, 2600], cuerpo: {f:120, g:11}, aire: {f:1050, g:.06},
    aspereza: 2.3, lope: {f:10, a:.12}, turbo: null, arranque: .55,
    marchas: [0, 50, 96, 144, 194, 246, 300, 355]
  },
  /* rotativo biturbo: zumbido agudo y nervioso, sube de vueltas como una moto */
  rx7: {
    nombre: 'MAZDA RX-7', idle: 58, rev: 168, volumen: .23,
    capas: [
      {t:'sawtooth', mul:.5, g:.3,  det:0},
      {t:'square',   mul:1,  g:.34, det:14},
      {t:'sawtooth', mul:2.5,g:.2,  det:-9},
      {t:'triangle', mul:4,  g:.09, det:5}
    ],
    filtro: [1120, 3050], cuerpo: {f:210, g:4}, aire: {f:1500, g:.07},
    aspereza: 2.2, lope: {f:22, a:.05}, turbo: {min:1800, max:6000, g:.09}, arranque: .5,
    marchas: [0, 50, 96, 142, 190, 240, 292, 350]
  },
  /* seis en linea biturbo: soplado largo y grave, el clasico de las peliculas */
  supra: {
    nombre: 'TOYOTA SUPRA MK4', idle: 40, rev: 136, volumen: .26,
    capas: [
      {t:'sawtooth', mul:.5, g:.44, det:0},
      {t:'triangle', mul:1,  g:.3,  det:4},
      {t:'sawtooth', mul:2,  g:.18, det:-8}
    ],
    filtro: [760, 2100], cuerpo: {f:118, g:10}, aire: {f:700, g:.06},
    aspereza: 1.7, lope: {f:8, a:.12}, turbo: {min:1600, max:5400, g:.1}, arranque: .62,
    marchas: [0, 46, 90, 136, 184, 234, 286, 345]
  },
  /* seis atmosferico de giro alto: limpio, metalico y sin silbido */
  m3: {
    nombre: 'BMW M3 E46', idle: 46, rev: 142, volumen: .25,
    capas: [
      {t:'sawtooth', mul:.5, g:.36, det:0},
      {t:'square',   mul:1,  g:.3,  det:7},
      {t:'sawtooth', mul:2,  g:.2,  det:-6}
    ],
    filtro: [950, 2600], cuerpo: {f:145, g:6}, aire: {f:1000, g:.055},
    aspereza: 1.9, lope: {f:13, a:.06}, turbo: null, arranque: .55,
    marchas: [0, 44, 86, 130, 176, 224, 274, 330]
  },
  /* V8 con compresor volumetrico: soplido constante y graves de camion */
  hellcat: {
    nombre: 'DODGE CHALLENGER', idle: 30, rev: 118, volumen: .3,
    capas: [
      {t:'sine',     mul:.25, g:.48, det:0},
      {t:'sawtooth', mul:.5,  g:.5,  det:0},
      {t:'sawtooth', mul:1,   g:.3,  det:7}
    ],
    filtro: [540, 1500], cuerpo: {f:80, g:14}, aire: {f:520, g:.07},
    aspereza: 1.6, lope: {f:12, a:.11}, turbo: {min:700, max:3200, g:.075}, arranque: .78,
    marchas: [0, 52, 100, 150, 202, 256, 312, 370]
  },
  /* V6 biturbo: contundente y electronico, con el silbido muy presente */
  gtr: {
    nombre: 'NISSAN GT-R R35', idle: 42, rev: 132, volumen: .26,
    capas: [
      {t:'sawtooth', mul:.5, g:.4,  det:0},
      {t:'triangle', mul:1,  g:.34, det:6},
      {t:'square',   mul:2,  g:.18, det:-7}
    ],
    filtro: [800, 2300], cuerpo: {f:126, g:9}, aire: {f:820, g:.06},
    aspereza: 1.85, lope: {f:10, a:.09}, turbo: {min:1400, max:5000, g:.1}, arranque: .6,
    marchas: [0, 48, 92, 138, 186, 236, 288, 344]
  },
  /* seis cilindros boxer atmosferico: agudo, fino y con muchas harmonicas */
  gt3: {
    nombre: 'PORSCHE 911 GT3', idle: 52, rev: 156, volumen: .26,
    capas: [
      {t:'sawtooth', mul:.5, g:.34, det:0},
      {t:'sawtooth', mul:1,  g:.4,  det:9},
      {t:'square',   mul:2,  g:.2,  det:-8},
      {t:'sawtooth', mul:3,  g:.1,  det:5}
    ],
    filtro: [1050, 2900], cuerpo: {f:158, g:7}, aire: {f:1200, g:.05},
    aspereza: 2.0, lope: {f:14, a:.06}, turbo: null, arranque: .5,
    marchas: [0, 50, 96, 144, 194, 246, 300, 358]
  }
};

const M = {
  activo: false,
  coche: null,
  silencio: false,
  arrancando: false,
  error: null
};
window.MotorCoche = M;

let ctx = null, maestro = null, filtro = null, cuerpo = null, satura = null;
let lope = null, lfoNodo = null, ruidoCache = null;
let capasNodos = [], ruidoFuente = null, ruidoGan = null, turboOsc = null, turboGan = null;
let vol = 0, volObj = 0, f0 = 40, f0Obj = 40, corte = 600, corteObj = 600;
let tIni = 0, tUlt = 0, porNodos = false;
let perfil = PERFILES.starter;

const ahora = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

function curvaSaturacion(dureza){
  const n = 1024, c = new Float32Array(n);
  for(let i = 0; i < n; i++){
    const x = (i / (n - 1)) * 2 - 1;
    c[i] = Math.tanh(x * dureza);
  }
  return c;
}

function bufferRuido(){
  if(ruidoCache) return ruidoCache;
  const largo = Math.floor(ctx.sampleRate * 1.8);
  const b = ctx.createBuffer(1, largo, ctx.sampleRate);
  const d = b.getChannelData(0);
  for(let i = 0; i < largo; i++) d[i] = Math.random() * 2 - 1;
  ruidoCache = b;
  return b;
}

function rpmDe(kmh){
  const m = perfil.marchas;
  kmh = Math.max(0, kmh || 0);
  for(let i = 0; i < m.length - 1; i++){
    if(kmh < m[i + 1]){
      const f = (kmh - m[i]) / (m[i + 1] - m[i]);
      return {rpm: .18 + .82 * f, marcha: i};
    }
  }
  return {rpm: 1, marcha: m.length - 2};
}

function crearCadena(){
  if(porNodos) return true;
  if(!CA){ M.error = 'sin Web Audio'; return false; }
  try{
    ctx = new CA();
    maestro = ctx.createGain(); maestro.gain.value = 0;

    filtro = ctx.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.value = 800;
    filtro.Q.value = 1.1;

    cuerpo = ctx.createBiquadFilter();
    cuerpo.type = 'peaking';
    cuerpo.frequency.value = 110;
    cuerpo.gain.value = 9;
    cuerpo.Q.value = 1.2;

    satura = ctx.createWaveShaper();
    satura.curve = curvaSaturacion(2);
    satura.oversample = '2x';

    // ningun motor mantiene el ralenti perfectamente quieto
    lope = ctx.createGain(); lope.gain.value = 1;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 9;
    const lfoG = ctx.createGain(); lfoG.gain.value = .1;
    lfo.connect(lfoG); lfoG.connect(lope.gain);
    lfo.start();
    lfoNodo = lfo;

    filtro.connect(cuerpo); cuerpo.connect(satura); satura.connect(maestro);
    maestro.connect(lope); lope.connect(ctx.destination);
    porNodos = true;
    return true;
  }catch(e){
    M.error = 'audio simple';
    porNodos = false;
    return false;
  }
}

function detenerFuentes(){
  for(const c of capasNodos){
    try{ c.osc.stop(); }catch(e){}
    try{ c.osc.disconnect(); }catch(e){}
    try{ c.gan.disconnect(); }catch(e){}
  }
  capasNodos = [];
  if(ruidoFuente){ try{ ruidoFuente.stop(); }catch(e){} try{ ruidoFuente.disconnect(); }catch(e){} ruidoFuente = null; ruidoGan = null; }
  if(turboOsc){ try{ turboOsc.stop(); }catch(e){} try{ turboOsc.disconnect(); }catch(e){} turboOsc = null; turboGan = null; }
}

function arrancarFuentes(){
  if(!porNodos) return;
  detenerFuentes();
  try{
    for(const c of perfil.capas){
      const o = ctx.createOscillator();
      o.type = c.t;
      o.frequency.value = Math.max(18, f0 * c.mul);
      o.detune.value = c.det;
      const g = ctx.createGain(); g.gain.value = c.g;
      o.connect(g); g.connect(filtro);
      o.start();
      capasNodos.push({osc: o, gan: g, mul: c.mul});
    }
    // aire de admision y escape
    const ns = ctx.createBufferSource();
    ns.buffer = bufferRuido(); ns.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = perfil.aire.f; bp.Q.value = 1;
    ruidoGan = ctx.createGain(); ruidoGan.gain.value = perfil.aire.g;
    ns.connect(bp); bp.connect(ruidoGan); ruidoGan.connect(maestro);
    ns.start();
    ruidoFuente = ns;
    // silbido del turbo, solo en los motores que lo llevan
    if(perfil.turbo){
      turboOsc = ctx.createOscillator();
      turboOsc.type = 'sine';
      turboOsc.frequency.value = perfil.turbo.min;
      turboGan = ctx.createGain(); turboGan.gain.value = 0;
      turboOsc.connect(turboGan); turboGan.connect(maestro);
      turboOsc.start();
    }
  }catch(e){ M.error = 'sin osciladores'; }
}

M.iniciar = function(id){
  const p = PERFILES[id];
  if(!p) return false;
  if(M.silencio) return false;
  if(M.activo && perfil === p) return true;
  if(!crearCadena()) return false;
  if(ctx.state === 'suspended'){ try{ ctx.resume(); }catch(e){} }

  if(perfil !== p || !M.activo){
    perfil = p;
    // parametros propios del motor
    try{
      satura.curve = curvaSaturacion(p.aspereza);
      cuerpo.frequency.value = p.cuerpo.f;
      cuerpo.gain.value = p.cuerpo.g;
      lfoNodo.frequency.setTargetAtTime(p.lope.f, ctx.currentTime, .1);
    }catch(e){}
    if(M.activo){ try{ maestro.gain.setTargetAtTime(0, ctx.currentTime, .03); }catch(e){} }
  }

  M.activo = true;
  M.coche = id;
  M.arrancando = true;
  tIni = ahora();
  tUlt = 0;
  vol = 0; volObj = p.volumen;
  f0 = p.idle * .8; f0Obj = p.idle * .8;
  corte = p.filtro[0]; corteObj = p.filtro[0];
  arrancarFuentes();
  try{
    maestro.gain.cancelScheduledValues(ctx.currentTime);
    maestro.gain.setValueAtTime(0, ctx.currentTime);
  }catch(e){}
  return true;
};

M.actualizar = function(kmh, gas){
  if(!M.activo || M.silencio || !porNodos) return;
  const t = (ahora() - tIni) / 1000;
  const dt = tUlt ? Math.min(.25, (ahora() - tUlt) / 1000) : .016;
  tUlt = ahora();

  const vel = Math.abs(kmh || 0);
  const {rpm} = rpmDe(vel);
  const acelerando = !!gas;
  const p = perfil;

  if(t < p.arranque){
    // motor de arranque: golpes bajos y cortos antes de encender
    const pulso = Math.abs(Math.sin(t * Math.PI * 9));
    f0Obj = p.idle * .55 + p.idle * .3 * pulso;
    volObj = p.volumen * (.5 + .35 * pulso);
    corteObj = p.filtro[0] * .8;
    M.arrancando = true;
  }else if(t < p.arranque + .45){
    // engancha y sube hasta el ralenti
    const k = (t - p.arranque) / .45;
    f0Obj = p.idle * .85 + p.idle * .5 * Math.sin(k * Math.PI);
    volObj = p.volumen * (.7 + .3 * Math.sin(k * Math.PI));
    corteObj = p.filtro[0] * (1 + .6 * Math.sin(k * Math.PI));
    M.arrancando = true;
  }else{
    M.arrancando = false;
    if(vel < 2 && !acelerando){
      f0Obj = p.idle;
      volObj = p.volumen * .62;
      corteObj = p.filtro[0];
    }else{
      f0Obj = p.idle + rpm * p.rev + (acelerando ? 5 : 0);
      volObj = p.volumen * (.72 + (acelerando ? .38 : .08)) + Math.min(.06, vel / 6000);
      corteObj = p.filtro[0] + rpm * p.filtro[1] + (acelerando ? p.filtro[1] * .18 : 0);
    }
  }
  f0Obj = Math.max(16, Math.min(230, f0Obj));
  volObj = Math.max(0, Math.min(.45, volObj));

  const suave = Math.min(1, dt * 8);
  f0 += (f0Obj - f0) * suave;
  vol += (volObj - vol) * suave;
  corte += (corteObj - corte) * suave;

  try{
    for(const c of capasNodos){
      c.osc.frequency.setTargetAtTime(Math.max(12, f0 * c.mul), ctx.currentTime, .04);
    }
    filtro.frequency.setTargetAtTime(corte, ctx.currentTime, .06);
    if(ruidoGan) ruidoGan.gain.setTargetAtTime(p.aire.g * (.7 + (acelerando ? 1.4 : .4)), ctx.currentTime, .08);
    if(turboGan && p.turbo){
      const carga = acelerando ? Math.min(1, .35 + rpm * .8) : rpm * .35;
      turboGan.gain.setTargetAtTime(p.turbo.g * carga, ctx.currentTime, .12);
      turboOsc.frequency.setTargetAtTime(p.turbo.min + (p.turbo.max - p.turbo.min) * rpm, ctx.currentTime, .1);
    }
    maestro.gain.setTargetAtTime(M.silencio ? 0 : vol * VOLUMEN_MOTOR, ctx.currentTime, .05);
  }catch(e){}
};

M.detener = function(){
  if(!M.activo) return;
  M.activo = false;
  M.arrancando = false;
  vol = 0; volObj = 0;
  if(porNodos && maestro && ctx){
    try{ maestro.gain.setTargetAtTime(0, ctx.currentTime, .04); }catch(e){}
  }
  setTimeout(()=>{ if(!M.activo) detenerFuentes(); }, 180);
};

M.silenciar = function(v){
  M.silencio = !!v;
  if(M.silencio) M.detener();
};

M.estado = function(){
  return {
    activo: M.activo,
    coche: M.coche,
    arrancando: M.arrancando,
    disponible: porNodos,
    volumen: Math.round(vol * VOLUMEN_MOTOR * 100) / 100,
    rpm: Math.round(f0),
    filtro: Math.round(corte),
    error: M.error
  };
};

/* ------------------- SELECTOR DEL MOTOR QUE SUENA ------------------- */
const AUTO = {
  actual: null,
  actualId: null,
  resolver(id){
    if(!id) return null;
    if(id === 'cobra') return window.MotorCobra || null;
    if(PERFILES[id]) return M;
    return null;
  },
  iniciar(id){
    const m = this.resolver(id);
    if(!m) return false;
    if(this.actual && this.actual !== m){ try{ this.actual.detener(); }catch(e){} }
    this.actual = m; this.actualId = id;
    return m.iniciar(id);
  },
  actualizar(id, kmh, gas){
    const m = this.resolver(id);
    if(!m) return;
    if(this.actual !== m){
      if(this.actual){ try{ this.actual.detener(); }catch(e){} }
      this.actual = m; this.actualId = id;
      m.iniciar(id);
    }
    m.actualizar(kmh, gas);
  },
  detener(){
    if(this.actual){ try{ this.actual.detener(); }catch(e){} }
    this.actual = null; this.actualId = null;
  },
  silenciar(v){
    M.silenciar(v);
    if(window.MotorCobra && window.MotorCobra.silenciar) window.MotorCobra.silenciar(v);
    if(v) this.actual = null, this.actualId = null;
  },
  activo(){ return !!(this.actual && this.actual.estado && this.actual.estado().activo); },
  motor(){ return this.actual; },
  estado(){
    return {
      actual: this.actualId,
      coche: M.estado(),
      cobra: window.MotorCobra ? window.MotorCobra.estado() : null
    };
  }
};
window.MotorAuto = AUTO;
window.MotoresPerfiles = PERFILES;
})();
