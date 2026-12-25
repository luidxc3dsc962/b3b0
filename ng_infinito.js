/* =====================================================================
   STREET MACHINE HD: NEXT GEN — Mapa infinito (ng_infinito.js)
   El modo libre no tiene fin: la ciudad se genera por trozos alrededor del
   jugador y se retira la que queda lejos. Se apoya en ng_world.js (NG) y en
   el motor (window.SM3D). No cambia los modos con recorrido ni la ciudad
   original: solo la amplía sin límite cuando se conduce libre.
   ===================================================================== */
(function(){
const T = THREE;
const S = window.SM3D;
const NG = window.NG;
if(!S || !NG){ console.error('ng_infinito: faltan módulos base'); return; }

const INF = {
  activo: false,
  bloques: 3,          // manzanas por trozo
  radio: 360,          // distancia a la que se genera un trozo
  olvido: 620,         // distancia a la que se retira
  trozos: new Map(),   // clave -> {grupo, cajas, cx, cz}
  pendientes: [],      // trozos apuntados y aun sin construir
  porCuadro: 3,        // trozos que se construyen como maximo en un fotograma
  generados: 0,
  listo: false
};
window.NGInfinito = INF;

const PITCH = NG.PITCH;
const HALF = NG.HALF;
const LADO = INF.bloques * PITCH;                 // 210 unidades por trozo
const calle = NG.calle;

/* ----------------------------- ALEATORIO ESTABLE ----------------------------- */
function azar(semilla){
  let a = semilla >>> 0;
  return function(){
    a += 0x6D2B79F5;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* ----------------------------- TEXTURAS ----------------------------- */
function lienzo(w, h, dib){
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  dib(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  // mismas correcciones de color que la ciudad original: sin esto las
  // fachadas y el asfalto se veian lavados
  t.encoding = T.sRGBEncoding;
  t.anisotropy = 4;
  return t;
}

const texAsfalto = lienzo(64, 64, (g,w,h)=>{
  g.fillStyle = '#3a3a44'; g.fillRect(0,0,w,h);
  for(let i=0;i<900;i++){
    const v = 40 + Math.random()*40 | 0;
    g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v+6) + ',.5)';
    g.fillRect(Math.random()*w|0, Math.random()*h|0, 1, 1);
  }
});
texAsfalto.repeat.set(1, 12);

const texAcera = lienzo(64, 64, (g,w,h)=>{
  g.fillStyle = '#6f6c78'; g.fillRect(0,0,w,h);
  g.strokeStyle = 'rgba(30,28,40,.5)'; g.lineWidth = 2;
  for(let i=0;i<=4;i++){
    g.beginPath(); g.moveTo(i*w/4,0); g.lineTo(i*w/4,h); g.stroke();
    g.beginPath(); g.moveTo(0,i*h/4); g.lineTo(w,i*h/4); g.stroke();
  }
});
texAcera.repeat.set(4,4);

function texFachada(filas){
  return lienzo(64, 128, (g,w,h)=>{
    const base = 18 + Math.random()*10 | 0;
    g.fillStyle = 'rgb(' + base + ',' + base + ',' + (base+8) + ')';
    g.fillRect(0,0,w,h);
    const cols = 6, fh = h / filas;
    for(let f=0; f<filas; f++){
      for(let c=0; c<cols; c++){
        const enc = Math.random() < .38;
        g.fillStyle = enc ? 'rgba(255,222,160,.92)' : 'rgba(20,24,40,.9)';
        g.fillRect(c*w/cols + 3, f*fh + 4, w/cols - 6, fh*.5);
      }
    }
  });
}
const texEdif = [texFachada(10), texFachada(16), texFachada(22)];

/* ----------------------------- MATERIALES COMPARTIDOS ----------------------------- */
const matAsfalto = S.mat('#b9b9c4',{map:texAsfalto, roughness:.62, metalness:.25, envMapIntensity:.4});
const matAsfaltoH = S.mat('#b9b9c4',{map:(()=>{ const t = texAsfalto.clone(); t.needsUpdate = true; t.repeat.set(12,1); return t; })(), roughness:.62, metalness:.25, envMapIntensity:.4});
const matAcera = S.mat('#8d8a96',{map:texAcera, roughness:.85, metalness:.1});
const matTierra = S.mat('#12111c',{roughness:.95, metalness:.05});
const matCesped = S.mat('#1d3a24',{roughness:.9, metalness:0});
const matBlanco = S.mat('#eeeeee',{emissive:'#333333', roughness:.5});
/* las fachadas no se estiran: cada edificio recibe la textura repetida segun
   lo ancho y lo alto que sea, para que las ventanas mantengan su tamano */
const variantesEdif = new Map();
function matEdifVar(k, rx, ry){
  const clave = k + '|' + rx + '|' + ry;
  let m = variantesEdif.get(clave);
  if(!m){
    const t = texEdif[k].clone();
    t.needsUpdate = true;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(rx, ry);
    m = S.mat('#c8c8d2',{map:t, emissive:'#241d14', emissiveIntensity:.3, roughness:.72, metalness:.18});
    variantesEdif.set(clave, m);
  }
  return m;
}
const matPoste = S.mat('#3a3a46',{roughness:.6, metalness:.55});
const matLuzCalle = S.mat('#ffe9b8',{emissive:'#ffd9a0', emissiveIntensity:1.5, roughness:.5});

const geoEdif = new T.BoxGeometry(1,1,1);
const geoAcera = new T.BoxGeometry(1,.26,1);
const geoPoste = new T.CylinderGeometry(.16,.16,7,6);
const geoFoco = new T.BoxGeometry(.9,.3,.5);
const geoPiso = new T.PlaneGeometry(LADO, LADO);
const geoDash = new T.BoxGeometry(.16,.02,2.6);
const geoCalle = new T.PlaneGeometry(1, 1);

/* ----------------------------- PIEZAS POR TROZO ----------------------------- */
function construirTrozo(cx, cz){
  const g = new T.Group();
  const rnd = azar(cx * 9187 + cz * 7331 + 17);
  const o = new T.Object3D();
  const cajas = [];
  const i0 = cx * INF.bloques, j0 = cz * INF.bloques;
  const x0 = calle(i0), z0 = calle(j0);

  // suelo del trozo
  const piso = new T.Mesh(geoPiso, matTierra);
  piso.rotation.x = -Math.PI/2;
  piso.position.set(x0 + LADO/2, -0.46, z0 + LADO/2);
  g.add(piso);

  // calles: una por cada línea de la rejilla que cae dentro del trozo.
  // van instanciadas para que el trozo entero cueste dos dibujados y no ocho
  const callesV = new T.InstancedMesh(geoCalle, matAsfalto, INF.bloques + 1);
  const callesH = new T.InstancedMesh(geoCalle, matAsfaltoH, INF.bloques + 1);
  for(let k=0; k<=INF.bloques; k++){
    o.rotation.set(-Math.PI/2, 0, 0);
    o.position.set(calle(i0 + k), .004, z0 + LADO/2);
    o.scale.set(NG.ROAD, LADO, 1);
    o.updateMatrix(); callesV.setMatrixAt(k, o.matrix);
    o.position.set(x0 + LADO/2, .006, calle(j0 + k));
    o.scale.set(LADO, NG.ROAD, 1);
    o.updateMatrix(); callesH.setMatrixAt(k, o.matrix);
  }
  callesV.instanceMatrix.needsUpdate = true;
  callesH.instanceMatrix.needsUpdate = true;
  callesV.frustumCulled = false;
  callesH.frustumCulled = false;
  g.add(callesV, callesH);

  // lineas discontinuas de la calzada, iguales a las de la ciudad original
  const porLinea = Math.floor(LADO / 6);
  const totalDash = (INF.bloques + 1) * porLinea * 2;
  const dashes = new T.InstancedMesh(geoDash, matBlanco, totalDash);
  let nd = 0;
  for(let k=0; k<=INF.bloques; k++){
    for(let d=0; d<porLinea; d++){
      const avance = z0 + d*6 + 2;
      o.position.set(calle(i0 + k), .03, avance);
      o.rotation.set(0,0,0); o.scale.set(1,1,1);
      o.updateMatrix(); dashes.setMatrixAt(nd++, o.matrix);
      o.rotation.set(0,Math.PI/2,0);
      o.position.set(avance, .03, calle(j0 + k));
      o.updateMatrix(); dashes.setMatrixAt(nd++, o.matrix);
    }
  }
  dashes.count = nd;
  dashes.instanceMatrix.needsUpdate = true;
  dashes.frustumCulled = false;
  g.add(dashes);

  // aceras de cada manzana
  const aceras = new T.InstancedMesh(geoAcera, matAcera, INF.bloques * INF.bloques);
  const lado = PITCH - NG.ROAD;
  let na = 0;
  for(let bi=0; bi<INF.bloques; bi++){
    for(let bj=0; bj<INF.bloques; bj++){
      o.position.set(calle(i0+bi) + PITCH/2, .13, calle(j0+bj) + PITCH/2);
      o.scale.set(lado, 1, lado);
      o.rotation.set(0,0,0);
      o.updateMatrix();
      aceras.setMatrixAt(na++, o.matrix);
    }
  }
  aceras.count = na;
  aceras.instanceMatrix.needsUpdate = true;
  aceras.frustumCulled = false;
  g.add(aceras);

  // edificios: una malla instanciada por tipo de fachada y densidad de ventanas
  const listas = {};
  for(let bi=0; bi<INF.bloques; bi++){
    for(let bj=0; bj<INF.bloques; bj++){
      const mx = calle(i0+bi) + PITCH/2, mz = calle(j0+bj) + PITCH/2;
      if(rnd() < .09){
        // plaza con césped en vez de edificios
        const cesped = new T.Mesh(geoAcera, matCesped);
        cesped.position.set(mx, .14, mz);
        cesped.scale.set(lado - 12, .6, lado - 12);
        g.add(cesped);
        continue;
      }
      const n = 2 + (rnd() * 3 | 0);
      for(let e=0; e<n; e++){
        const w = 16 + rnd()*26, d = 16 + rnd()*26;
        const alto = 18 + rnd()*78;
        const px = mx + (rnd() - .5) * (PITCH - NG.ROAD - w - 6);
        const pz = mz + (rnd() - .5) * (PITCH - NG.ROAD - d - 6);
        const tipo = (rnd() * 3) | 0;
        const ry = alto < 34 ? 1 : alto < 68 ? 2 : 3;
        const clave = tipo + ':' + ry;
        (listas[clave] = listas[clave] || []).push({x:px, z:pz, w, d, alto});
        cajas.push({x0:px - w/2, x1:px + w/2, z0:pz - d/2, z1:pz + d/2});
      }
    }
  }
  for(const clave in listas){
    const lista = listas[clave];
    if(!lista.length) continue;
    const [tipo, ry] = clave.split(':').map(Number);
    const im = new T.InstancedMesh(geoEdif, matEdifVar(tipo, 1, ry), lista.length);
    lista.forEach((b, n)=>{
      o.position.set(b.x, b.alto/2, b.z);
      o.scale.set(b.w, b.alto, b.d);
      o.rotation.set(0,0,0);
      o.updateMatrix();
      im.setMatrixAt(n, o.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
    im.frustumCulled = false;
    g.add(im);
  }

  // farolas en las esquinas de cada manzana
  const farolas = [];
  for(let bi=0; bi<INF.bloques; bi++){
    for(let bj=0; bj<INF.bloques; bj++){
      if(rnd() < .45) continue;
      farolas.push({x:calle(i0+bi) + 9, z:calle(j0+bj) + 9});
    }
  }
  if(farolas.length){
    const postes = new T.InstancedMesh(geoPoste, matPoste, farolas.length);
    const focos = new T.InstancedMesh(geoFoco, matLuzCalle, farolas.length);
    farolas.forEach((f, n)=>{
      o.position.set(f.x, 3.5, f.z); o.scale.set(1,1,1); o.rotation.set(0,0,0);
      o.updateMatrix(); postes.setMatrixAt(n, o.matrix);
      o.position.set(f.x, 7.05, f.z);
      o.updateMatrix(); focos.setMatrixAt(n, o.matrix);
    });
    postes.instanceMatrix.needsUpdate = true;
    focos.instanceMatrix.needsUpdate = true;
    postes.frustumCulled = false;
    focos.frustumCulled = false;
    g.add(postes, focos);
  }

  NG.agregar(g);
  INF.generados++;
  return {grupo:g, cajas, cx, cz};
}

function retirarTrozo(t){
  NG.quitar(t.grupo);
  t.grupo.traverse(o=>{
    if(o.isMesh && o.geometry && o.geometry !== geoEdif && o.geometry !== geoAcera &&
       o.geometry !== geoPoste && o.geometry !== geoFoco && o.geometry !== geoPiso &&
       o.geometry !== geoDash && o.geometry !== geoCalle){
      o.geometry.dispose();
    }
  });
  // liberar las cajas de colisión de este trozo
  for(const c of t.cajas){
    const k = NG.cajas.indexOf(c);
    if(k >= 0) NG.cajas.splice(k, 1);
  }
}

/* ----------------------------- GENERACIÓN ALREDEDOR ----------------------------- */
function trozoDe(x, z){
  return {
    cx: Math.floor((x + HALF) / LADO),
    cz: Math.floor((z + HALF) / LADO)
  };
}

function enCiudadOriginal(cx, cz){
  const x0 = calle(cx * INF.bloques), x1 = calle(cx * INF.bloques + INF.bloques);
  const z0 = calle(cz * INF.bloques), z1 = calle(cz * INF.bloques + INF.bloques);
  const toca = (a0,a1,b0,b1)=>a0 < b1 - 1 && a1 > b0 + 1;
  return toca(x0,x1,-HALF,HALF) && toca(z0,z1,-HALF,HALF);
}

/* La ciudad crece por trozos, pero no todos en el mismo fotograma: se apuntan
   en una cola y se construyen unos pocos por cuadro para que en equipos lentos
   no se note un tiron al entrar en zona nueva. */
function planearTrozos(px, pz){
  if(!INF.activo) return;
  const base = trozoDe(px, pz);
  const r = Math.ceil(INF.radio / LADO) + 1;
  const lista = [];
  for(let dx=-r; dx<=r; dx++){
    for(let dz=-r; dz<=r; dz++){
      const cx = base.cx + dx, cz = base.cz + dz;
      const mx = calle(cx * INF.bloques) + LADO/2;
      const mz = calle(cz * INF.bloques) + LADO/2;
      const d = Math.hypot(mx - px, mz - pz);
      if(d > INF.radio) continue;
      if(enCiudadOriginal(cx, cz)) continue;    // la ciudad original ya está ahí
      const clave = cx + ',' + cz;
      if(INF.trozos.has(clave)) continue;
      lista.push({clave, cx, cz, d});
    }
  }
  // primero los trozos mas cercanos al jugador
  lista.sort((a, b)=>a.d - b.d);
  INF.pendientes = lista;
  // retirar lo que queda lejos
  for(const [clave, t] of INF.trozos){
    const mx = calle(t.cx * INF.bloques) + LADO/2;
    const mz = calle(t.cz * INF.bloques) + LADO/2;
    if(Math.hypot(mx - px, mz - pz) > INF.olvido){
      retirarTrozo(t);
      INF.trozos.delete(clave);
    }
  }
}

function construirPendientes(px, pz){
  let hechos = 0;
  while(INF.pendientes.length && hechos < INF.porCuadro){
    const p = INF.pendientes.shift();
    if(INF.trozos.has(p.clave)) continue;
    if(enCiudadOriginal(p.cx, p.cz)) continue;
    // si el jugador ya se alejó, este trozo ya no hace falta
    const mx = calle(p.cx * INF.bloques) + LADO/2;
    const mz = calle(p.cz * INF.bloques) + LADO/2;
    if(Math.hypot(mx - px, mz - pz) > INF.radio) continue;
    const t = construirTrozo(p.cx, p.cz);
    for(const c of t.cajas) NG.cajas.push(c);
    INF.trozos.set(p.clave, t);
    hechos++;
  }
}

/* ----------------------------- LÍMITES Y CALLES ----------------------------- */
let fueraOriginal = null, enCalleOriginal = null, actualizarOriginal = null;

function fueraInfinito(x, z){
  // sin muros: solo el río sigue siendo agua, con su puente
  if(x < -HALF - 4 && x > -HALF - 322 && Math.abs(z + 35) > 10.5) return true;
  return false;
}

function enCalleInfinito(x, z){
  const m = NG.ROAD/2 + 2.2;
  const i = Math.round((x + HALF) / PITCH), j = Math.round((z + HALF) / PITCH);
  if(Math.abs(x - calle(i)) < m) return true;
  if(Math.abs(z - calle(j)) < m) return true;
  if(x < -HALF && x > -HALF - 150 && Math.abs(z + 35) < 11) return true;
  return false;
}

/* ----------------------------- ACTIVAR / DESACTIVAR ----------------------------- */
let aguaLarga = null;

INF.activar = function(){
  if(INF.activo) return true;
  if(!NG.listo){ return false; }
  INF.activo = true;
  if(!fueraOriginal){
    fueraOriginal = NG.fuera;
    enCalleOriginal = NG.enCalle;
    actualizarOriginal = NG.actualizar;
    NG.fuera = fueraInfinito;
    NG.enCalle = enCalleInfinito;
    NG.actualizar = function(dt, jug){
      actualizarOriginal(dt, jug);
      if(jug) INF.actualizar(dt, jug.x, jug.z);
    };
  }
  // el río continúa hacia el norte y el sur para que la costa no se corte
  if(!aguaLarga){
    aguaLarga = new T.Mesh(new T.PlaneGeometry(320, 24000), S.mat('#0a2a4a',{roughness:.08, metalness:.95, envMapIntensity:1.6}));
    aguaLarga.rotation.x = -Math.PI/2;
    aguaLarga.position.set(-HALF - 160, -0.27, 0);
    NG.agregar(aguaLarga);
  }
  INF.pendientes = [];
  ultimoX = 1e9; ultimoZ = 1e9;
  INF.listo = true;
  return true;
};

INF.desactivar = function(){
  if(!INF.activo) return false;
  INF.activo = false;
  if(fueraOriginal){
    NG.fuera = fueraOriginal;
    NG.enCalle = enCalleOriginal;
    NG.actualizar = actualizarOriginal;
    fueraOriginal = enCalleOriginal = actualizarOriginal = null;
  }
  for(const [, t] of INF.trozos) retirarTrozo(t);
  INF.trozos.clear();
  INF.pendientes = [];
  if(aguaLarga){ NG.quitar(aguaLarga); aguaLarga.geometry.dispose(); aguaLarga = null; }
  return true;
};

/* Solo se genera cuando el jugador se mueve lo suficiente */
let ultimoX = 1e9, ultimoZ = 1e9;
INF.actualizar = function(dt, x, z){
  if(!INF.activo) return;
  if(Math.hypot(x - ultimoX, z - ultimoZ) >= 24){
    ultimoX = x; ultimoZ = z;
    planearTrozos(x, z);
  }
  if(INF.pendientes.length) construirPendientes(x, z);
};

INF.estado = function(){
  return {
    activo: INF.activo,
    trozos: INF.trozos.size,
    generados: INF.generados,
    radio: INF.radio,
    version: 'v2-calles'
  };
};
})();
