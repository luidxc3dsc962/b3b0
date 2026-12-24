/* =====================================================================
   STREET MACHINE HD: NEXT GEN — Conducción y modos (ng_game.js)
   Física, cámara, HUD, récords, ajustes y controles del mundo abierto.
   Conserva intactos los modos y sistemas anteriores del juego.
   ===================================================================== */
(function(){
const T = THREE;
const S = window.SM3D;
const NG = window.NG;
if(!S || !NG){ console.error('ng_game: faltan módulos base'); return; }

const $ = window.$ || (id=>document.getElementById(id));

/* ----------------------------- PROGRESO ----------------------------- */
if(!state.ajustes) state.ajustes = {calidad:'alto', sensibilidad:1, camara:0, clima:'dinamico'};
if(!state.ciudad) state.ciudad = {distancia:0, calle:0, autopista:0, night:0, velMax:0, mejores:{}};
if(!state.eventosHechos) state.eventosHechos = [];
if(state.ciudad.velMax === undefined) state.ciudad.velMax = 0;

NG.calidad = state.ajustes.calidad || 'alto';

/* ----------------------------- CÁMARA Y ESCENA ----------------------------- */
const cam = new T.PerspectiveCamera(62, 1, .1, 700);
let aspectoListo = false;

const P = {
  x: NG.calle(4), z: NG.calle(4), yaw: 0, vel: 0,
  dano: 0, stats: null, coche: null,
  control:{arriba:false, abajo:false, izq:false, der:false, mano:false},
  touch:{acel:false, freno:false, izq:false, der:false, mano:false},
  vapores: []
};
NG.jugador = P;

let camModo = state.ajustes.camara || 0;
const CAMARAS = ['Tercera persona', 'Primera persona', 'Cinemática'];

/* ----------------------------- ESTADÍSTICAS DEL COCHE ----------------------------- */
function statsCoche(){
  const car = CARS.find(c=>c.id===state.current) || CARS[0];
  const cu = state.custom[car.id] || base();
  const e = cu.engine*8;
  return {
    car, cu,
    velMax: (car.baseSpeed + e) * 3.15 / 3.6,     // m/s
    accel: 5.5 + (car.baseAccel + e) * .11,        // m/s²
    freno: 22,
    giro: .55 + (car.baseCtrl + (cu.wheel===2?10:0)) / 100 * .75
  };
}

/* ----------------------------- COCHE DEL JUGADOR ----------------------------- */
function crearCoche(){
  if(P.coche) NG.quitar(P.coche);
  const s = P.stats;
  P.coche = S.carro(s.car.shape, s.cu.color, s.cu.wheel, s.cu.spoiler);
  P.coche.scale.setScalar(.92);
  P.coche.position.set(P.x, 0, P.z);
  NG.agregar(P.coche);
  // faros y neón del coche del jugador (mismo sistema que la carrera HD)
  if(S.lucesJugador) S.lucesJugador(P.coche, s.cu.color);

  // humo de daños
  P.vapores.forEach(v=>NG.quitar(v));
  P.vapores = [];
  for(let i=0;i<3;i++){
    const sp = new T.Sprite(new T.SpriteMaterial({
      map:S.HALO, color:'#2a2a2e', transparent:true, opacity:0, depthWrite:false
    }));
    sp.scale.set(1.6,1.6,1);
    NG.agregar(sp);
    P.vapores.push(sp);
  }
}

/* ----------------------------- FÍSICA ----------------------------- */
let impactoAnterior = 0;
function impacto(fuerza){
  const ahora = performance.now();
  if(ahora - impactoAnterior < 350) return;
  impactoAnterior = ahora;
  const d = Math.min(45, fuerza*.9);
  P.dano = Math.min(100, P.dano + d);
  P.vel *= .28;
  sacudida = Math.min(1, sacudida + d/40);
  if(P.dano >= 100){
    P.dano = 60;
    toast('💥 Coche destrozado, reparado de emergencia');
  }
}

function fisica(dt){
  const s = P.stats;
  leerControles();
  const c = P.control;

  const enCalle = NG.enCalle(P.x, P.z);
  const velMax = s.velMax * (enCalle ? 1 : .62);

  if(c.arriba) P.vel += s.accel*dt;
  if(c.abajo){
    if(P.vel > .4) P.vel -= s.freno*dt;
    else P.vel -= s.accel*.55*dt;      // marcha atrás
  }
  if(!c.arriba && !c.abajo){
    P.vel -= P.vel * .9 * dt;          // retención
  }
  if(c.mano) P.vel -= P.vel * 2.6 * dt;

  // resistencia
  P.vel -= P.vel * .06 * dt;
  P.vel = Math.max(-9, Math.min(velMax, P.vel));
  if(Math.abs(P.vel) < .05) P.vel = 0;

  // dirección
  let giro = 0;
  if(c.izq) giro += 1;
  if(c.der) giro -= 1;
  const velAbs = Math.abs(P.vel);
  const resp = Math.min(1, velAbs/5.5) * (1 - Math.min(.5, velAbs/Math.max(1,velMax)*.5));
  const derrape = c.mano ? 1.75 : 1;
  const sentido = P.vel < 0 ? -1 : 1;
  const sens = state.ajustes.sensibilidad || 1;
  P.yaw += giro * s.giro * resp * derrape * sentido * sens * dt * 2.4;

  // avance
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
  let nx = P.x + fx*P.vel*dt;
  let nz = P.z + fz*P.vel*dt;

  // límites y agua
  if(NG.fuera(nx, nz)){
    nx = P.x; nz = P.z;
    P.vel *= .2;
  }

  // edificios
  const empuje = NG.colision(nx, nz, 1.5);
  if(empuje){
    nx += empuje.x; nz += empuje.z;
    impacto(velAbs*.9);
  }

  // tráfico
  const otro = NG.choqueTrafico(nx, nz);
  if(otro){
    nx = P.x; nz = P.z;
    impacto(velAbs*1.1);
  }

  P.x = nx; P.z = nz;

  // estadísticas de ciudad
  const dist = Math.abs(P.vel)*dt;
  state.ciudad.distancia += dist;
  const kmh = Math.abs(P.vel)*3.6;
  if(kmh > state.ciudad.velMax) state.ciudad.velMax = kmh;

  // daño baja lentamente si no chocas
  P.dano = Math.max(0, P.dano - dt*.6);
}

function leerControles(){
  const k = teclas;
  P.control.arriba = !!(k.KeyW || k.ArrowUp || P.touch.acel);
  P.control.abajo  = !!(k.KeyS || k.ArrowDown || P.touch.freno);
  P.control.izq    = !!(k.KeyA || k.ArrowLeft || P.touch.izq);
  P.control.der    = !!(k.KeyD || k.ArrowRight || P.touch.der);
  P.control.mano   = !!(k.Space || P.touch.mano);
}

const teclas = {};
let activo = false;

/* ----------------------------- CÁMARA ----------------------------- */
let sacudida = 0;
const camPos = new T.Vector3();
const camObj = new T.Vector3();
let orbita = 0;

function actualizarCamara(dt){
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
  const velKmh = Math.abs(P.vel)*3.6;
  const baseFov = 62 + Math.min(14, velKmh/22);
  if(Math.abs(cam.fov-baseFov) > .05){ cam.fov = baseFov; cam.updateProjectionMatrix(); }

  if(camModo === 1){
    // primera persona
    camPos.set(P.x + fx*1.1, 1.15, P.z + fz*1.1);
    camObj.set(P.x + fx*30, 1.0, P.z + fz*30);
    cam.position.lerp(camPos, Math.min(1, dt*18));
    cam.lookAt(camObj);
  } else if(camModo === 2){
    // cinematográfica
    orbita += dt*.35;
    camPos.set(P.x + Math.sin(orbita)*11, 4.2 + Math.sin(orbita*.7)*1.6, P.z + Math.cos(orbita)*11);
    cam.position.lerp(camPos, Math.min(1, dt*3));
    cam.lookAt(P.x, 1, P.z);
  } else {
    // tercera persona
    const dist = 8.5 + Math.min(3, velKmh/70);
    camPos.set(P.x - fx*dist, 4.1, P.z - fz*dist);
    camObj.set(P.x + fx*8, 1.2, P.z + fz*8);
    cam.position.lerp(camPos, Math.min(1, dt*6));
    cam.lookAt(camObj);
  }

  // vibración por velocidad y golpes
  if(sacudida > .01){
    cam.position.x += (Math.random()-.5)*sacudida*.5;
    cam.position.y += (Math.random()-.5)*sacudida*.35;
    sacudida *= Math.max(0, 1 - dt*4);
  } else if(velKmh > 150){
    const a = Math.min(.09, (velKmh-150)/1600);
    cam.position.x += (Math.random()-.5)*a;
    cam.position.y += (Math.random()-.5)*a;
  }
}

/* ----------------------------- HUD ----------------------------- */
const speedo = $('speedo');
const sctx = speedo ? speedo.getContext('2d') : null;
const mini = $('minimapa');
const mctx = mini ? mini.getContext('2d') : null;

function dibujarVelocimetro(){
  if(!sctx) return;
  const w = speedo.width, h = speedo.height, cx = w/2, cy = h/2, r = w*.40;
  const kmh = Math.abs(P.vel)*3.6;
  const max = P.stats ? P.stats.velMax*3.6 : 300;
  const frac = Math.max(0, Math.min(1, kmh/max));
  sctx.clearRect(0,0,w,h);

  // fondo
  sctx.beginPath(); sctx.arc(cx,cy,r+14,0,6.2832);
  sctx.fillStyle = 'rgba(8,6,18,.72)'; sctx.fill();
  sctx.strokeStyle = 'rgba(0,255,255,.35)'; sctx.lineWidth = 3; sctx.stroke();

  const ini = Math.PI*.75, fin = Math.PI*2.25;
  // arco de fondo
  sctx.beginPath(); sctx.arc(cx,cy,r,ini,fin);
  sctx.strokeStyle = 'rgba(255,255,255,.12)'; sctx.lineWidth = 10; sctx.stroke();
  // arco activo
  const grad = sctx.createLinearGradient(0,0,w,h);
  grad.addColorStop(0,'#00ffff'); grad.addColorStop(.6,'#ff0080'); grad.addColorStop(1,'#ffd23f');
  sctx.beginPath(); sctx.arc(cx,cy,r,ini,ini+(fin-ini)*frac);
  sctx.strokeStyle = grad; sctx.lineWidth = 10; sctx.lineCap = 'round'; sctx.stroke();

  // marcas
  sctx.strokeStyle = 'rgba(255,255,255,.35)'; sctx.lineWidth = 2;
  for(let i=0;i<=8;i++){
    const a = ini + (fin-ini)*(i/8);
    sctx.beginPath();
    sctx.moveTo(cx+Math.cos(a)*(r-13), cy+Math.sin(a)*(r-13));
    sctx.lineTo(cx+Math.cos(a)*(r-4), cy+Math.sin(a)*(r-4));
    sctx.stroke();
  }

  // aguja
  const ang = ini + (fin-ini)*frac;
  sctx.beginPath();
  sctx.moveTo(cx,cy);
  sctx.lineTo(cx+Math.cos(ang)*(r-16), cy+Math.sin(ang)*(r-16));
  sctx.strokeStyle = '#ff2f87'; sctx.lineWidth = 4; sctx.lineCap = 'round'; sctx.stroke();
  sctx.beginPath(); sctx.arc(cx,cy,6,0,6.2832); sctx.fillStyle = '#fff'; sctx.fill();

  // digital
  sctx.fillStyle = '#fff';
  sctx.font = 'bold 46px Segoe UI, sans-serif';
  sctx.textAlign = 'center';
  sctx.fillText(String(Math.round(kmh)), cx, cy + r*.62);
  sctx.font = 'bold 13px Segoe UI, sans-serif';
  sctx.fillStyle = '#00ffff';
  sctx.fillText('KM/H', cx, cy + r*.62 + 18);

  // marcha
  const marcha = P.vel < -.4 ? 'R' : (Math.abs(P.vel) < .4 ? 'N' : String(Math.min(6, 1 + Math.floor(kmh/50))));
  sctx.fillStyle = '#ffd23f';
  sctx.font = 'bold 22px Segoe UI, sans-serif';
  sctx.fillText(marcha, cx, cy - r*.52);
}

function actualizarHud(){
  const el = $('wVel'); if(el) el.textContent = '';
  const dinero = $('wDinero'); if(dinero) dinero.textContent = state.money;
  const reloj = $('wReloj');
  if(reloj){
    const hh = Math.floor(NG.tiempo), mm = Math.floor((NG.tiempo%1)*60);
    reloj.textContent = String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0');
  }
  const clima = $('wClima');
  if(clima) clima.textContent = NG.clima==='lluvia'?'🌧️':NG.clima==='niebla'?'🌫️':'☀️';
  const fill = $('wDanoFill');
  if(fill){ fill.style.width = (100-P.dano)+'%'; fill.style.background = P.dano>60?'#ff3355':P.dano>30?'#ffcc00':'#00ff88'; }
  const dTxt = $('wDanoTxt'); if(dTxt) dTxt.textContent = Math.round(100-P.dano)+'%';
}

/* ----------------------------- MODOS Y CHECKPOINTS ----------------------------- */
const MODO = { tipo:'libre', objetivo:null, anillo:null, haz:null, indice:0, total:0, t:0, premio:0, activo:false };
const RECOMPENSAS = {calle:600, autopista:900, night:1400};

function puntoAleatorio(){
  const i = Math.random()*NG.GRID|0, j = Math.random()*NG.GRID|0;
  return {x: NG.calle(i), z: NG.calle(j)};
}

function crearMarcador(pos){
  if(MODO.anillo){ NG.quitar(MODO.anillo); MODO.anillo = null; }
  if(MODO.haz){ NG.quitar(MODO.haz); MODO.haz = null; }
  const g = new T.Group();
  const anillo = new T.Mesh(new T.TorusGeometry(5.5,.45,10,36),
    S.mat('#ffd23f',{emissive:'#ffd23f', emissiveIntensity:2.2, roughness:.3, metalness:.4}));
  anillo.rotation.x = -Math.PI/2;
  anillo.position.y = .6;
  const haz = new T.Mesh(new T.CylinderGeometry(5.5,5.5,26,20,1,true),
    new T.MeshBasicMaterial({color:'#ffd23f', transparent:true, opacity:.14, side:T.DoubleSide, depthWrite:false, blending:T.AdditiveBlending}));
  haz.position.y = 13;
  g.add(anillo, haz);
  g.position.set(pos.x, 0, pos.z);
  NG.agregar(g);
  MODO.anillo = g;
  return g;
}

function iniciarModo(tipo){
  MODO.tipo = tipo;
  MODO.indice = 0;
  MODO.t = 0;
  MODO.activo = tipo !== 'libre';
  if(tipo === 'libre'){
    if(MODO.anillo) NG.quitar(MODO.anillo), MODO.anillo = null;
    MODO.objetivo = null;
    fijarMision('Explora la ciudad. Sin límites.');
    return;
  }
  const n = tipo === 'night' ? 7 : tipo === 'autopista' ? 5 : 6;
  MODO.total = n;
  MODO.premio = RECOMPENSAS[tipo] || 600;
  if(tipo === 'night'){ NG.tiempo = 23.2; NG.clima = 'lluvia'; }
  if(tipo === 'autopista'){ NG.clima = 'despejado'; }
  P.dano = 0;
  siguienteCheckpoint();
  fijarMision('Ve al punto marcado — 0/'+MODO.total);
}

function siguienteCheckpoint(){
  if(MODO.indice >= MODO.total){ terminarModo(true); return; }
  const p = puntoAleatorio();
  MODO.objetivo = p;
  crearMarcador(p);
  MODO.indice++;
  fijarMision('Ve al punto marcado — '+(MODO.indice-1)+'/'+MODO.total);
}

function fijarMision(txt){
  const el = $('wMision'); if(el) el.textContent = txt;
}

function terminarModo(exito){
  MODO.activo = false;
  MODO.objetivo = null;
  if(MODO.anillo){ NG.quitar(MODO.anillo); MODO.anillo = null; }
  const tipo = MODO.tipo;
  if(exito){
    const bono = Math.max(0, Math.round((180 - MODO.t) * 8));
    const premio = MODO.premio + bono;
    state.money += premio;
    state.ciudad[tipo] = (state.ciudad[tipo]||0) + 1;
    const mejor = state.ciudad.mejores[tipo];
    if(!mejor || MODO.t < mejor) state.ciudad.mejores[tipo] = Math.round(MODO.t*10)/10;
    save();
    checkChallenges();
    revisarEventos();
    toast('🏆 '+(tipo==='night'?'NIGHT RUSH':tipo==='autopista'?'AUTOPISTA':'CALLEJERA')+' completada\n⏱️ '+MODO.t.toFixed(1)+'s · 💰 +'+premio);
    fijarMision('¡Completado! +'+premio+'💰 — modo libre');
  }
  MODO.tipo = 'libre';
}

/* ----------------------------- EVENTOS ----------------------------- */
const EVENTOS = [
  {id:'e1', texto:'Gana 3 carreras callejeras', campo:'calle', meta:3, premio:2500},
  {id:'e2', texto:'Completa 2 carreras de autopista', campo:'autopista', meta:2, premio:3000},
  {id:'e3', texto:'Sobrevive a 2 Night Rush', campo:'night', meta:2, premio:4000},
  {id:'e4', texto:'Recorre 5.000 m en la ciudad', campo:'distancia', meta:5000, premio:3500},
  {id:'e5', texto:'Alcanza 250 km/h en la ciudad', campo:'velMax', meta:250, premio:5000}
];
window.EVENTOS = EVENTOS;

function revisarEventos(){
  EVENTOS.forEach(e=>{
    if(state.eventosHechos.includes(e.id)) return;
    const v = state.ciudad[e.campo] || 0;
    if(v >= e.meta){
      state.eventosHechos.push(e.id);
      state.money += e.premio;
      toast('🎪 Evento completado: +'+e.premio+'💰');
    }
  });
  save();
}
window.revisarEventos = revisarEventos;

function renderEventos(){
  const el = $('eventoList'); if(!el) return;
  el.innerHTML = EVENTOS.map(e=>{
    const v = Math.min(e.meta, Math.round(state.ciudad[e.campo]||0));
    const hecho = state.eventosHechos.includes(e.id);
    return `<div class="challenge${hecho?' done':''}"><div>${hecho?'✅':'⏳'} ${e.texto}
      <div class="progress"><div class="fill" style="width:${v/e.meta*100}%"></div></div>
      <small>${v} / ${e.meta}</small></div><div class="reward">${hecho?'✓':'💰 '+e.premio}</div></div>`;
  }).join('');
}
window.renderEventos = renderEventos;

/* ----------------------------- RÉCORDS ----------------------------- */
function renderRecords(){
  const el = $('recordList'); if(!el) return;
  const c = state.ciudad;
  const filas = [
    ['💰 Dinero', state.money],
    ['🏆 Carreras ganadas', state.wins],
    ['🚗 Coches en el garaje', state.owned.length+' / '+CARS.length],
    ['🏁 Distancia en pista', Math.round(state.totalDist)+' m'],
    ['🌆 Distancia en la ciudad', Math.round(c.distancia)+' m'],
    ['⚡ Velocidad máxima', Math.round(state.maxSpeed)+' km/h'],
    ['🏙️ Récord en la ciudad', Math.round(c.velMax)+' km/h'],
    ['🏎️ Callejeras', c.calle||0],
    ['🛣️ Autopista', c.autopista||0],
    ['🌙 Night Rush', c.night||0]
  ];
  const mejores = Object.entries(c.mejores||{});
  let extra = mejores.length
    ? '<div class="record-block"><h3>Mejores tiempos</h3>'+mejores.map(([k,v])=>{
        const n = k==='calle'?'Callejera':k==='autopista'?'Autopista':'Night Rush';
        return `<div class="record-row"><span>${n}</span><b>${v}s</b></div>`;
      }).join('')+'</div>'
    : '';
  el.innerHTML = '<div class="record-block">'+filas.map(([k,v])=>
    `<div class="record-row"><span>${k}</span><b>${v}</b></div>`).join('')+'</div>'+extra;
}
window.renderRecords = renderRecords;

/* ----------------------------- CONTROLES ----------------------------- */
window.addEventListener('keydown', e=>{
  if(!activo) return;
  teclas[e.code] = true;
  if(e.code === 'KeyC'){ camModo = (camModo+1)%3; toast('🎥 '+CAMARAS[camModo]); }
  if(e.code === 'KeyR'){ reubicar(); }
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
}, {passive:false});
window.addEventListener('keyup', e=>{ teclas[e.code] = false; });
window.addEventListener('blur', ()=>{ for(const k in teclas) teclas[k] = false; });

function reubicar(){
  const i = Math.round((P.x+NG.HALF)/NG.PITCH), j = Math.round((P.z+NG.HALF)/NG.PITCH);
  P.x = NG.calle(Math.max(0,Math.min(NG.GRID,i)));
  P.z = NG.calle(Math.max(0,Math.min(NG.GRID,j)));
  P.vel = 0; P.yaw = 0; P.dano = Math.max(0, P.dano-20);
  toast('🚗 Coche recolocado');
}

function enlazarTactil(){
  const mapa = [['tAcel','acel'],['tFreno','freno'],['tIzq','izq'],['tDer','der'],['tMano','mano']];
  mapa.forEach(([id,clave])=>{
    const b = $(id); if(!b) return;
    const on = e=>{ e.preventDefault(); P.touch[clave] = true; b.classList.add('on'); };
    const off = e=>{ e.preventDefault(); P.touch[clave] = false; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on);
    b.addEventListener('pointerup', off);
    b.addEventListener('pointerleave', off);
    b.addEventListener('pointercancel', off);
  });
  const c = $('tCam'); if(c) c.addEventListener('click', ()=>{ camModo=(camModo+1)%3; toast('🎥 '+CAMARAS[camModo]); });
}

/* ----------------------------- CICLO DE JUEGO ----------------------------- */
let ultimo = 0, frameId = null, guardado = 0, relojClima = 0;
const reloj = {valor:0, hud:0, mini:0};

function frame(t){
  if(!activo) return;
  const dt = Math.min(.05, (t-ultimo)/1000 || .016);
  ultimo = t;

  fisica(dt);
  if(MODO.activo){ MODO.t += dt; }
  NG.actualizar(dt, P);

  // postura del coche
  if(P.coche){
    P.coche.position.set(P.x, 0, P.z);
    P.coche.rotation.set(0, P.yaw + Math.PI, 0);
    // inclinación al girar
    let g = 0;
    if(P.control.izq) g += 1; if(P.control.der) g -= 1;
    P.coche.rotation.z += -g * .045 * Math.min(1, Math.abs(P.vel)/20);
    P.coche.rotation.x += Math.max(-.04, Math.min(.04, (P.vel>0?-1:0)*.02));
  }

  // humo por daños
  P.vapores.forEach((sp,i)=>{
    const intenso = Math.max(0, (P.dano-55)/45);
    sp.material.opacity = intenso * (.32 + Math.sin(reloj.valor*3 + i)*.12);
    const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
    sp.position.set(P.x + fx*(2.6+i*.4) + Math.sin(reloj.valor*2+i)*.4,
                    1.1 + i*.35 + Math.sin(reloj.valor*1.5+i)*.2,
                    P.z + fz*(2.6+i*.4));
    sp.scale.setScalar(1.6 + i*.5 + Math.sin(reloj.valor*2+i)*.3);
  });

  // checkpoint
  if(MODO.activo && MODO.objetivo){
    if(MODO.anillo){ MODO.anillo.rotation.y += dt*.6; }
    const d = Math.hypot(MODO.objetivo.x-P.x, MODO.objetivo.z-P.z);
    if(d < 8){ siguienteCheckpoint(); }
    fijarMision('Punto '+(MODO.indice)+'/'+MODO.total+' · '+MODO.t.toFixed(1)+'s · '+Math.round(d)+'m');
  }

  actualizarCamara(dt);

  // HUD
  reloj.hud += dt;
  if(reloj.hud > 1/30){
    reloj.hud = 0;
    dibujarVelocimetro();
    actualizarHud();
  }
  reloj.mini += dt;
  if(reloj.mini > 1/12 && mctx){
    reloj.mini = 0;
    NG.dibujarMinimapa(mctx, mini.width, mini.height, {x:P.x, z:P.z, yaw:P.yaw}, MODO.objetivo);
  }

  // clima dinámico
  if(state.ajustes.clima === 'dinamico'){
    relojClima += dt;
    if(relojClima > 55){
      relojClima = 0;
      const opciones = ['despejado','lluvia','niebla','despejado'];
      NG.clima = opciones[Math.random()*opciones.length|0];
    }
  } else {
    NG.clima = state.ajustes.clima;
  }

  // guardado automático
  guardado += dt;
  if(guardado > 20){ guardado = 0; save(); }

  reloj.valor += dt;
  NG.render(cam);
  frameId = requestAnimationFrame(frame);
}

/* ----------------------------- ARRANQUE ----------------------------- */
function ajustarTamano(){
  const cv = $('worldCanvas');
  if(!cv) return;
  const w = cv.clientWidth || 800, h = cv.clientHeight || 600;
  NG.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1, (state.ajustes.calidad==='bajo'?1:state.ajustes.calidad==='medio'?1.25:2)));
  NG.renderer.setSize(w, h, false);
  cam.aspect = w/h;
  cam.updateProjectionMatrix();
  aspectoListo = true;
}
window.addEventListener('resize', ()=>{ if(activo) ajustarTamano(); });

let construido = false;
async function entrarMundo(tipo){
  const overlay = $('worldLoading');
  const barra = $('worldBar');
  const texto = $('worldLoadTxt');
  go('world');
  activo = true;
  if(overlay) overlay.style.display = 'flex';

  if(NG.aplicarCalidad) NG.aplicarCalidad(state.ajustes.calidad || 'alto');
  if(!construido){
    await NG.construir((p, nombre)=>{
      if(barra) barra.style.width = Math.round(p*100)+'%';
      if(texto) texto.textContent = nombre+'…';
    });
    construido = true;
  }

  P.stats = statsCoche();
  P.x = NG.calle(4); P.z = NG.calle(4); P.yaw = 0; P.vel = 0; P.dano = 0;
  crearCoche();

  ajustarTamano();
  cam.position.set(P.x, 5, P.z-10);
  iniciarModo(tipo || 'libre');

  if(overlay) overlay.style.display = 'none';
  if(!frameId){ ultimo = performance.now(); frameId = requestAnimationFrame(frame); }
}
window.entrarMundo = entrarMundo;

function salirMundo(){
  activo = false;
  if(frameId){ cancelAnimationFrame(frameId); frameId = null; }
  // soltar teclas y botones táctiles para no arrancar acelerando al volver
  for(const k in teclas) teclas[k] = false;
  document.querySelectorAll('#touch .pad-btn').forEach(b=>b.classList.remove('on'));
  if(P.coche) NG.quitar(P.coche), P.coche = null;
  save();
  go('menu');
  if(typeof updateMenu === 'function') updateMenu();
}
window.salirMundo = salirMundo;

/* ----------------------------- AJUSTES ----------------------------- */
function initAjustes(){
  const cal = $('setCalidad');
  if(cal){
    cal.value = state.ajustes.calidad;
    cal.onchange = ()=>{
      state.ajustes.calidad = cal.value;
      if(NG.aplicarCalidad) NG.aplicarCalidad(cal.value);
      if(activo) ajustarTamano();
      save(); toast('Calidad: '+cal.value.toUpperCase());
    };
  }
  const sens = $('setSens');
  const sensV = $('setSensVal');
  if(sens){
    sens.value = state.ajustes.sensibilidad;
    if(sensV) sensV.textContent = state.ajustes.sensibilidad.toFixed(1)+'x';
    sens.oninput = ()=>{
      state.ajustes.sensibilidad = parseFloat(sens.value);
      if(sensV) sensV.textContent = state.ajustes.sensibilidad.toFixed(1)+'x';
      save();
    };
  }
  const camSel = $('setCamara');
  if(camSel){
    camSel.value = String(camModo);
    camSel.onchange = ()=>{ camModo = parseInt(camSel.value); state.ajustes.camara = camModo; save(); };
  }
  const clima = $('setClima');
  if(clima){
    clima.value = state.ajustes.clima;
    clima.onchange = ()=>{ state.ajustes.clima = clima.value; NG.clima = clima.value==='dinamico'?'despejado':clima.value; save(); };
  }
}

/* ----------------------------- ENLACES DE INTERFAZ ----------------------------- */
function initBotones(){
  const mapa = {
    btnMundo: ()=>entrarMundo('libre'),
    btnCallejera: ()=>entrarMundo('calle'),
    btnAutopista: ()=>entrarMundo('autopista'),
    btnNight: ()=>entrarMundo('night'),
    btnSalirMundo: ()=>salirMundo(),
    btnEventos: ()=>renderEventos(),
    btnRecords: ()=>renderRecords()
  };
  Object.entries(mapa).forEach(([id,fn])=>{
    const b = $(id); if(b) b.addEventListener('click', fn);
  });
}

document.addEventListener('visibilitychange', ()=>{
  if(document.hidden && activo) save();
});

window.NGMotor = {P, MODO, entrarMundo, salirMundo, camara:()=>cam, teclas};

initBotones();
initAjustes();
enlazarTactil();
})();
