/* =====================================================================
   STREET MACHINE HD: NEXT GEN — Mundo abierto (ng_world.js)
   Ciudad, iluminación, clima, tráfico, peatones y minimapa.
   Se apoya en el motor existente (race3d_hd.js -> window.SM3D).
   ===================================================================== */
(function(){
const T = THREE;
const S = window.SM3D;
if(!S){ console.error('ng_world: falta race3d_hd.js'); return; }

/* ----------------------------- CONFIGURACIÓN ----------------------------- */
const NG = {
  GRID: 9,            // bloques por lado
  PITCH: 70,          // distancia entre calles
  ROAD: 14,           // ancho de calzada
  calidad: 'alto',
  tiempo: 17.0,       // hora del día 0-24
  velocidadTiempo: 0.02,
  clima: 'despejado',
  listo: false
};
window.NG = NG;
const HALF = NG.GRID * NG.PITCH / 2;
NG.HALF = HALF;
const CALLE = i => -HALF + i * NG.PITCH;
NG.calle = CALLE;

const CALIDADES = {
  bajo:  {pixel:1,    sombras:false, trafico:10, peaton:18, lluvia:700,  distancia:170},
  medio: {pixel:1.25, sombras:true,  trafico:22, peaton:40, lluvia:1400, distancia:230},
  alto:  {pixel:2,    sombras:true,  trafico:38, peaton:70, lluvia:2800, distancia:320}
};

/* ----------------------------- TEXTURAS ----------------------------- */
function lienzo(w,h,dib){
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  dib(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.encoding = T.sRGBEncoding;
  t.anisotropy = 4;
  return t;
}

const texAsfalto = lienzo(128,128,(g,w,h)=>{
  g.fillStyle = '#4a4954'; g.fillRect(0,0,w,h);
  for(let i=0;i<2200;i++){
    const v = 150 + (Math.random()*70|0);
    g.fillStyle = `rgba(${v},${v},${v+8},${.03+Math.random()*.06})`;
    g.fillRect(Math.random()*w, Math.random()*h, 1.5, 1.5);
  }
});
texAsfalto.wrapS = texAsfalto.wrapT = T.RepeatWrapping;
texAsfalto.repeat.set(4,4);
/* copias para que el asfalto no se estire a lo largo de cada calle */
function copiaTex(t, rx, ry){
  const c = t.clone(); c.needsUpdate = true;
  c.wrapS = c.wrapT = T.RepeatWrapping; c.repeat.set(rx, ry); return c;
}

const texAcera = lienzo(128,128,(g,w,h)=>{
  g.fillStyle = '#4c4a55'; g.fillRect(0,0,w,h);
  g.strokeStyle = '#3a3945'; g.lineWidth = 2;
  for(let i=0;i<=w;i+=32){ g.beginPath(); g.moveTo(i,0); g.lineTo(i,h); g.stroke(); g.beginPath(); g.moveTo(0,i); g.lineTo(w,i); g.stroke(); }
  for(let i=0;i<900;i++){
    g.fillStyle = `rgba(255,255,255,${Math.random()*.05})`;
    g.fillRect(Math.random()*w, Math.random()*h, 2, 2);
  }
});
texAcera.wrapS = texAcera.wrapT = T.RepeatWrapping;

function texFachada(filas){
  /* Dos mapas: color de fachada (concreto + cristal) y emisivo (solo ventanas encendidas).
     Asi el edificio se ve de dia y brilla solo de noche. */
  const W = 128, H = 256;
  const cMap = document.createElement('canvas'); cMap.width = W; cMap.height = H;
  const cEmi = document.createElement('canvas'); cEmi.width = W; cEmi.height = H;
  const gm = cMap.getContext('2d'), ge = cEmi.getContext('2d');
  const base = 92 + (Math.random()*26|0);
  gm.fillStyle = `rgb(${base},${base+2},${base+8})`; gm.fillRect(0,0,W,H);
  // veta vertical de concreto
  for(let i=0;i<W;i+=2){
    const v = base + (Math.random()*18-9|0);
    gm.fillStyle = `rgba(${v},${v+2},${v+8},.5)`;
    gm.fillRect(i,0,1.5,H);
  }
  ge.fillStyle = '#000'; ge.fillRect(0,0,W,H);
  const alto = H/filas;
  for(let f=0; f<filas; f++){
    const y = f*alto;
    // cornisa / losa entre pisos
    gm.fillStyle = `rgba(${base+26},${base+26},${base+32},.85)`;
    gm.fillRect(0, y, W, Math.max(1.5, alto*.09));
    gm.fillStyle = `rgba(0,0,0,.22)`;
    gm.fillRect(0, y + Math.max(1.5, alto*.09), W, 1);
    for(let col=0; col<6; col++){
      const x = 8 + col*20, wv = 13, hv = Math.max(4, alto*.5), yv = y + alto*.22;
      const enc = Math.random() < .34;
      // cristal: reflejo del cielo, mas oscuro arriba
      const grd = gm.createLinearGradient(0, yv, 0, yv+hv);
      if(enc){
        grd.addColorStop(0, '#ffe3b0'); grd.addColorStop(1, '#ffc97d');
      } else {
        grd.addColorStop(0, '#4a5c74'); grd.addColorStop(.5, '#2b3a4e'); grd.addColorStop(1, '#3d4c60');
      }
      gm.fillStyle = grd; gm.fillRect(x, yv, wv, hv);
      // marco
      gm.strokeStyle = 'rgba(15,18,24,.75)'; gm.lineWidth = 1.2;
      gm.strokeRect(x+.5, yv+.5, wv-1, hv-1);
      if(enc){
        ge.fillStyle = Math.random()<.5 ? '#ffd39a' : '#d8ecff';
        ge.globalAlpha = .6 + Math.random()*.4;
        ge.fillRect(x, yv, wv, hv);
        ge.globalAlpha = 1;
      }
    }
  }
  const mk = c => { const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
  return {map: mk(cMap), emi: mk(cEmi)};
}
const texEdif = [texFachada(5), texFachada(9), texFachada(14), texFachada(20)];

const texGota = lienzo(16,64,(g,w,h)=>{
  const grd = g.createLinearGradient(0,0,0,h);
  grd.addColorStop(0,'rgba(190,220,255,0)');
  grd.addColorStop(.5,'rgba(210,235,255,.85)');
  grd.addColorStop(1,'rgba(190,220,255,0)');
  g.fillStyle = grd; g.fillRect(w*.4,0,w*.2,h);
});

const texHalo = S.HALO;

/* ----------------------------- RENDERER Y ESCENA ----------------------------- */
const conf = CALIDADES[NG.calidad];
const renderer = new T.WebGLRenderer({canvas: document.getElementById('worldCanvas'), antialias:true, powerPreference:'high-performance'});
renderer.outputEncoding = T.sRGBEncoding;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = conf.sombras;
renderer.shadowMap.type = T.PCFSoftShadowMap;
NG.renderer = renderer;

const escena = new T.Scene();
escena.background = new T.Color('#0a0618');
escena.fog = new T.Fog('#0a0618', 40, conf.distancia);
NG.escena = escena;

const hemi = new T.HemisphereLight('#b9c9ff','#221a2e', .8);
escena.add(hemi);
const sol = new T.DirectionalLight('#fff2dd', 1.1);
sol.position.set(60,90,40);
sol.castShadow = conf.sombras;
sol.shadow.mapSize.set(2048,2048);
sol.shadow.camera.left = -70; sol.shadow.camera.right = 70;
sol.shadow.camera.top = 70;   sol.shadow.camera.bottom = -70;
sol.shadow.camera.near = 1;   sol.shadow.camera.far = 260;
sol.shadow.bias = -0.0007;
escena.add(sol, sol.target);
NG.sol = sol;

/* Estrellas */
const estrellas = (()=>{
  const n = 600, geo = new T.BufferGeometry(), p = new Float32Array(n*3);
  for(let i=0;i<n;i++){
    const r = 420, th = Math.random()*Math.PI*2, ph = Math.random()*Math.PI*.48;
    p[i*3] = Math.cos(th)*Math.sin(ph+.05)*r;
    p[i*3+1] = Math.abs(Math.cos(ph))*r*.9 + 30;
    p[i*3+2] = Math.sin(th)*Math.sin(ph+.05)*r;
  }
  geo.setAttribute('position', new T.BufferAttribute(p,3));
  const m = new T.PointsMaterial({color:'#fff', size:2.2, sizeAttenuation:true, transparent:true, opacity:0, depthWrite:false, fog:false});
  const pts = new T.Points(geo,m);
  escena.add(pts);
  return pts;
})();

/* Cielo con degradado y halo solar */
const matCielo = new T.ShaderMaterial({
  uniforms:{ arr:{value:new T.Color('#0a0618')}, aba:{value:new T.Color('#0a0618')},
             haloC:{value:new T.Color('#ffb07a')}, haloF:{value:0} },
  vertexShader:'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader:[
    'uniform vec3 arr; uniform vec3 aba; uniform vec3 haloC; uniform float haloF; varying vec3 vP;',
    'void main(){',
    '  vec3 d = normalize(vP);',
    '  float f = smoothstep(-0.08, 0.62, d.y);',
    '  vec3 c = mix(aba, arr, f);',
    '  float h = pow(max(0.0, 1.0 - abs(d.y)*2.6), 3.0);',
    '  c += haloC * haloF * h;',
    '  gl_FragColor = vec4(c, 1.0);',
    '}'
  ].join('\n'),
  side: T.BackSide, depthWrite:false, fog:false
});
const cielo = new T.Mesh(new T.SphereGeometry(560,24,16), matCielo);
cielo.frustumCulled = false;
escena.add(cielo);
NG.cielo = cielo;

/* Sol y luna visibles */
const discoSol = new T.Mesh(new T.SphereGeometry(16,16,12), new T.MeshBasicMaterial({color:'#fff0c8', fog:false}));
const discoLuna = new T.Mesh(new T.SphereGeometry(11,16,12), new T.MeshBasicMaterial({color:'#dfe8ff', fog:false}));
escena.add(discoSol, discoLuna);

/* ----------------------------- MATERIALES BASE ----------------------------- */
const matAsfalto = S.mat('#c8c8d2',{map:copiaTex(texAsfalto, 1.3, 58), roughness:.62, metalness:.25, envMapIntensity:.5});
const matAsfaltoH = S.mat('#c8c8d2',{map:copiaTex(texAsfalto, 58, 1.3), roughness:.62, metalness:.25, envMapIntensity:.5});
const matAcera = S.mat('#8d8a96',{map:texAcera, roughness:.85, metalness:.1, envMapIntensity:.3});
const matHierro = S.mat('#5d5d6a',{roughness:.55, metalness:.7});
const matOscuro = S.mat('#141420',{roughness:.8, metalness:.3});
const matCristal = S.mat('#1a2a44',{roughness:.12, metalness:.9, envMapIntensity:1.4});
const matCesped = S.mat('#1d3a24',{roughness:.9, metalness:0});
const matAgua = S.mat('#0a2a4a',{roughness:.08, metalness:.95, envMapIntensity:1.8});
const matBlanco = S.mat('#eeeeee',{emissive:'#333333', roughness:.5});
const matLuz = S.mat('#fff3d0',{emissive:'#ffd9a0', emissiveIntensity:0, roughness:.4});

/* ----------------------------- COLISIONES ----------------------------- */
NG.cajas = [];   // {x0,x1,z0,z1}
const cajaCol = (x,z,w,d)=>NG.cajas.push({x0:x-w/2, x1:x+w/2, z0:z-d/2, z1:z+d/2});

NG.enCalle = (x,z)=>{
  const i = Math.round((x+HALF)/NG.PITCH), j = Math.round((z+HALF)/NG.PITCH);
  const m = NG.ROAD/2 + 2.2;
  if(i>=0 && i<=NG.GRID && Math.abs(x-CALLE(i))<m) return true;
  if(j>=0 && j<=NG.GRID && Math.abs(z-CALLE(j))<m) return true;
  // puente
  if(x < -HALF && x > -HALF-150 && Math.abs(z+35) < 11) return true;
  return false;
};

/* Zonas prohibidas: agua y exterior */
NG.fuera = (x,z)=>{
  if(x > HALF+30 || x < -HALF-160 || z > HALF+30 || z < -HALF-160) return true;
  if(x < -HALF-4 && Math.abs(z+35) > 10.5) return true; // río sin puente
  return false;
};

/* ----------------------------- CONSTRUCCIÓN ----------------------------- */
const grupo = new T.Group();
escena.add(grupo);

function buildSuelo(){
  const base = new T.Mesh(new T.PlaneGeometry(1400,1400), S.mat('#0b0a12',{roughness:.95, metalness:.05}));
  base.rotation.x = -Math.PI/2;
  base.position.set(0,-0.5,0);
  grupo.add(base);

  // río al oeste
  const agua = new T.Mesh(new T.PlaneGeometry(300,1400), matAgua);
  agua.rotation.x = -Math.PI/2;
  agua.position.set(-HALF-160,-0.25,0);
  grupo.add(agua);
}

function buildCalles(){
  const largo = 2*HALF + 60;
  for(let i=0;i<=NG.GRID;i++){
    const p1 = new T.Mesh(new T.PlaneGeometry(NG.ROAD, largo), matAsfalto);
    p1.rotation.x = -Math.PI/2; p1.position.set(CALLE(i), 0, 0);
    p1.receiveShadow = conf.sombras;
    grupo.add(p1);

    const p2 = new T.Mesh(new T.PlaneGeometry(largo, NG.ROAD), matAsfaltoH);
    p2.rotation.x = -Math.PI/2; p2.position.set(0, 0.001, CALLE(i));
    p2.receiveShadow = conf.sombras;
    grupo.add(p2);
  }

  // líneas discontinuas
  const geoDash = new T.BoxGeometry(.16,.02,2.6);
  const total = (NG.GRID+1)*2*Math.floor(2*HALF/6);
  const dash = new T.InstancedMesh(geoDash, matBlanco, total);
  const dum = new T.Object3D();
  let k = 0;
  for(let i=0;i<=NG.GRID;i++){
    for(let d=0; d<Math.floor(2*HALF/6); d++){
      const pos = -HALF + d*6 + 2;
      dum.position.set(CALLE(i), .03, pos); dum.rotation.set(0,0,0); dum.updateMatrix();
      dash.setMatrixAt(k++, dum.matrix);
      dum.rotation.set(0,Math.PI/2,0);
      dum.position.set(pos, .03, CALLE(i)); dum.updateMatrix();
      dash.setMatrixAt(k++, dum.matrix);
    }
  }
  dash.count = k;
  dash.instanceMatrix.needsUpdate = true;
  grupo.add(dash);
}

function buildAceras(){
  const lado = NG.PITCH - NG.ROAD;
  for(let i=0;i<NG.GRID;i++){
    for(let j=0;j<NG.GRID;j++){
      const x = CALLE(i) + NG.PITCH/2, z = CALLE(j) + NG.PITCH/2;
      if(esParque(i,j)) { continue; }
      const m = new T.Mesh(new T.BoxGeometry(lado, .26, lado), matAcera);
      m.position.set(x, .13, z);
      m.receiveShadow = conf.sombras;
      grupo.add(m);
    }
  }
}

const PARQUES = new Set(['1,1','7,2','2,7','6,6']);
const esParque = (i,j)=>PARQUES.has(i+','+j);

function buildEdificios(){
  const baldes = [[],[],[],[]];
  for(let i=0;i<NG.GRID;i++){
    for(let j=0;j<NG.GRID;j++){
      if(esParque(i,j)) continue;
      const cx = CALLE(i) + NG.PITCH/2, cz = CALLE(j) + NG.PITCH/2;
      const n = 1 + (Math.random()*3|0);
      for(let b=0;b<n;b++){
        const w = 14 + Math.random()*18, d = 14 + Math.random()*18;
        const alto = 18 + Math.random()*72;
        const x = cx + (Math.random()-.5)*(NG.PITCH-NG.ROAD-24);
        const z = cz + (Math.random()-.5)*(NG.PITCH-NG.ROAD-24);
        const indice = alto < 32 ? 0 : alto < 55 ? 1 : alto < 78 ? 2 : 3;
        baldes[indice].push({x,z,w,d,alto});
        cajaCol(x,z,w,d);
      }
    }
  }
  baldes.forEach((lista,k)=>{
    if(!lista.length) return;
    const geo = new T.BoxGeometry(1,1,1);
    const mat = new T.MeshStandardMaterial({
      map: texEdif[k].map, emissiveMap: texEdif[k].emi, emissive: new T.Color('#ffffff'),
      emissiveIntensity: 0, color:'#ffffff', roughness:.72, metalness:.25,
      envMap: S.ENV, envMapIntensity:.35
    });
    const im = new T.InstancedMesh(geo, mat, lista.length);
    im.castShadow = conf.sombras; im.receiveShadow = conf.sombras;
    const dum = new T.Object3D(), col = new T.Color();
    lista.forEach((b,idx)=>{
      dum.position.set(b.x, b.alto/2, b.z);
      dum.scale.set(b.w, b.alto, b.d);
      dum.rotation.set(0,0,0);
      dum.updateMatrix();
      im.setMatrixAt(idx, dum.matrix);
      const tono = .55 + Math.random()*.45;
      col.setRGB(tono*.9, tono*.92, tono);
      im.setColorAt(idx, col);
    });
    im.instanceMatrix.needsUpdate = true;
    if(im.instanceColor) im.instanceColor.needsUpdate = true;
    grupo.add(im);
    NG.matsEdificios = NG.matsEdificios || [];
    NG.matsEdificios.push(mat);
  });
}

function buildParques(){
  const geo = new T.BoxGeometry(1,1,1);
  for(const clave of PARQUES){
    const [i,j] = clave.split(',').map(Number);
    const cx = CALLE(i)+NG.PITCH/2, cz = CALLE(j)+NG.PITCH/2;
    const lado = NG.PITCH - NG.ROAD - 4;
    const cesped = new T.Mesh(new T.BoxGeometry(lado,.3,lado), matCesped);
    cesped.position.set(cx,.15,cz);
    cesped.receiveShadow = conf.sombras;
    grupo.add(cesped);
    // árboles
    const n = 9;
    const tronco = new T.InstancedMesh(new T.CylinderGeometry(.22,.28,2.4,6), S.mat('#3a2a1e'), n);
    const copa = new T.InstancedMesh(new T.ConeGeometry(2.2,4.4,7), S.mat('#1f5c33',{roughness:.9}), n);
    const dum = new T.Object3D();
    for(let t=0;t<n;t++){
      const x = cx + (Math.random()-.5)*lado*.8, z = cz + (Math.random()-.5)*lado*.8;
      dum.position.set(x,1.5,z); dum.updateMatrix(); tronco.setMatrixAt(t,dum.matrix);
      dum.position.set(x,4.6,z); dum.updateMatrix(); copa.setMatrixAt(t,dum.matrix);
    }
    grupo.add(tronco, copa);
  }
}

function buildPuente(){
  const z0 = -35;
  const x0 = -HALF-6, x1 = -HALF-150;
  const medio = (x0+x1)/2, largo = Math.abs(x1-x0);
  const tablero = new T.Mesh(new T.BoxGeometry(largo, .8, 20), matAsfalto);
  tablero.position.set(medio, -.4, z0);
  tablero.receiveShadow = conf.sombras;
  grupo.add(tablero);
  // barandillas
  for(const off of [-9.6, 9.6]){
    const b = new T.Mesh(new T.BoxGeometry(largo, .9, .4), matHierro);
    b.position.set(medio, .45, z0+off);
    grupo.add(b);
  }
  // torres y cables
  for(const tx of [x0-14, x1+14]){
    for(const off of [-8, 8]){
      const torre = new T.Mesh(new T.BoxGeometry(2.2, 34, 2.2), matHierro);
      torre.position.set(tx, 17, z0+off);
      torre.castShadow = conf.sombras;
      grupo.add(torre);
    }
    const travesa = new T.Mesh(new T.BoxGeometry(2.4, 1.4, 18), matHierro);
    travesa.position.set(tx, 32, z0);
    grupo.add(travesa);
  }
  // cables (líneas)
  const puntos = [];
  for(let s=0;s<=24;s++){
    const t = s/24;
    const x = x0-14 + (x1+14-(x0-14))*t;
    const caida = Math.sin(t*Math.PI)*9;
    for(const off of [-8,8]){
      puntos.push(new T.Vector3(x, 32-caida, z0+off), new T.Vector3(x, 1, z0+off));
    }
  }
  const geoCables = new T.BufferGeometry().setFromPoints(puntos);
  grupo.add(new T.LineSegments(geoCables, new T.LineBasicMaterial({color:'#8fa0c0', transparent:true, opacity:.5})));
}

function buildTunel(){
  // túnel sobre la calle vertical i=6, entre z=-70 y z=10
  const x = CALLE(6);
  const z0 = -70, z1 = 10, alto = 7.5, ancho = NG.ROAD + 4;
  const largo = z1-z0, medio = (z0+z1)/2;
  const boca = new T.Mesh(new T.BoxGeometry(ancho+.6, alto, 1.2), matOscuro);
  boca.position.set(x, alto/2, z0-0.6); grupo.add(boca);
  for(const off of [-ancho/2, ancho/2]){
    const pared = new T.Mesh(new T.BoxGeometry(.8, alto, largo), matOscuro);
    pared.position.set(x+off, alto/2, medio);
    pared.castShadow = conf.sombras;
    grupo.add(pared);
    cajaCol(x+off, medio, .8, largo);
  }
  const techo = new T.Mesh(new T.BoxGeometry(ancho+.8, .8, largo), matOscuro);
  techo.position.set(x, alto, medio);
  techo.castShadow = conf.sombras;
  grupo.add(techo);
  // luces del túnel
  for(let z=z0+6; z<z1-2; z+=10){
    const l = new T.Mesh(new T.BoxGeometry(2.4,.25,.5), matLuz);
    l.position.set(x, alto-.6, z);
    grupo.add(l);
  }
}

function buildAutopista(){
  // autopista elevada visual en el borde norte, con carriles anchos
  const z = -HALF - 22;
  const largo = 2*HALF;
  const via = new T.Mesh(new T.BoxGeometry(largo, .6, 26), matAsfalto);
  via.position.set(0, .3, z);
  via.receiveShadow = conf.sombras;
  grupo.add(via);
  for(const off of [-13,13]){
    const q = new T.Mesh(new T.BoxGeometry(largo, 1.1, .5), matHierro);
    q.position.set(0, .8, z+off);
    grupo.add(q);
  }
  // señales elevadas
  for(let x=-HALF+20; x<HALF; x+=90){
    for(const off of [-12,12]){
      const poste = new T.Mesh(new T.BoxGeometry(.5,9,.5), matHierro);
      poste.position.set(x, 4.5, z+off);
      grupo.add(poste);
    }
    const cartel = new T.Mesh(new T.BoxGeometry(20,4,.4), S.mat('#0b3a2a',{emissive:'#0a3', emissiveIntensity:.25, roughness:.6}));
    cartel.position.set(x, 9, z);
    grupo.add(cartel);
  }
  NG.autopistaZ = z;
  NG.autopistaAncho = 26;
}

function buildFarolas(){
  const posiciones = [];
  for(let i=0;i<=NG.GRID;i++){
    for(let p=-HALF+15; p<HALF; p+=35){
      posiciones.push([CALLE(i)-8.5, p], [CALLE(i)+8.5, p]);
      posiciones.push([p, CALLE(i)-8.5], [p, CALLE(i)+8.5]);
    }
  }
  const n = posiciones.length;
  const poste = new T.InstancedMesh(new T.CylinderGeometry(.14,.18,6.4,6), matHierro, n);
  const cabeza = new T.InstancedMesh(new T.BoxGeometry(.7,.22,.9), matLuz, n);
  const dum = new T.Object3D();
  posiciones.forEach(([x,z],k)=>{
    dum.position.set(x,3.2,z); dum.rotation.set(0,0,0); dum.updateMatrix();
    poste.setMatrixAt(k, dum.matrix);
    dum.position.set(x,6.4,z); dum.updateMatrix();
    cabeza.setMatrixAt(k, dum.matrix);
  });
  grupo.add(poste, cabeza);
  NG.matFarolas = matLuz;
}

/* ----------------------------- TRÁFICO ----------------------------- */
const MAX_TRAFICO = 40;
const trafico = [];
NG.trafico = trafico;

const geoAuto = new T.BoxGeometry(1.95,.78,4.3);
const geoCabina = new T.BoxGeometry(1.65,.62,2.1);
const geoBase = new T.BoxGeometry(2.0,.34,4.3);
const matAuto = S.mat('#ffffff',{roughness:.35, metalness:.75, envMapIntensity:1.0});
const matCabina = S.mat('#101828',{roughness:.12, metalness:.9, envMapIntensity:1.3});
const matBase = S.mat('#0b0b10',{roughness:.8, metalness:.2});

let imAuto, imCabina, imBase;

function buildTrafico(){
  imAuto = new T.InstancedMesh(geoAuto, matAuto, MAX_TRAFICO);
  imCabina = new T.InstancedMesh(geoCabina, matCabina, MAX_TRAFICO);
  imBase = new T.InstancedMesh(geoBase, matBase, MAX_TRAFICO);
  [imAuto, imCabina, imBase].forEach(m=>{ m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; });
  imAuto.castShadow = conf.sombras;
  grupo.add(imAuto, imCabina, imBase);

  const colores = ['#c8102e','#1d4ed8','#e2e8f0','#111827','#f59e0b','#0f766e','#7c3aed','#9ca3af'];
  for(let k=0;k<MAX_TRAFICO;k++){
    const i = 1 + (Math.random()*(NG.GRID-2)|0);
    const j = 1 + (Math.random()*(NG.GRID-2)|0);
    const ni = Math.random()<.5 ? i : i + (Math.random()<.5?1:-1);
    const nj = ni===i ? j + (Math.random()<.5?1:-1) : j;
    trafico.push({
      i, j, ni: Math.max(0,Math.min(NG.GRID,ni)), nj: Math.max(0,Math.min(NG.GRID,nj)),
      t: Math.random(), vel: 7 + Math.random()*7, velObj: 0,
      x: 0, z: 0, yaw: 0, activo: k < conf.trafico,
      color: new T.Color(colores[k%colores.length])
    });
    imAuto.setColorAt(k, new T.Color(colores[k%colores.length]));
  }
  if(imAuto.instanceColor) imAuto.instanceColor.needsUpdate = true;
}

function posNodoAuto(c){
  const ax = CALLE(c.ni) - CALLE(c.i), az = CALLE(c.nj) - CALLE(c.j);
  let dx = 0, dz = 0;
  if(ax !== 0){ dx = Math.sign(ax); } else if(az !== 0){ dz = Math.sign(az); }
  const comp = Math.abs(ax) + Math.abs(az) || 1;
  const px = CALLE(c.i) + ax*c.t, pz = CALLE(c.j) + az*c.t;
  // apartarse al carril derecho
  const offX = -dz * 3.4, offZ = dx * 3.4;
  c.x = px + offX; c.z = pz + offZ;
  c.yaw = Math.atan2(dx, dz);
  return comp;
}

function actualizarTrafico(dt){
  const dum = new T.Object3D();
  const mCar = new T.Matrix4(), mLocal = new T.Matrix4();
  for(let k=0;k<trafico.length;k++){
    const c = trafico[k];
    if(!c.activo || k >= conf.trafico){
      dum.position.set(0,-500,0); dum.scale.setScalar(.001); dum.updateMatrix();
      imAuto.setMatrixAt(k, dum.matrix); imCabina.setMatrixAt(k, dum.matrix); imBase.setMatrixAt(k, dum.matrix);
      continue;
    }
    posNodoAuto(c);
    c.velObj = c.vel;
    // frenar si hay otro coche delante en la misma dirección
    for(let o=0;o<trafico.length;o++){
      const otro = trafico[o];
      if(otro===c || !otro.activo || o>=conf.trafico) continue;
      const dx = otro.x-c.x, dz = otro.z-c.z;
      const dist = Math.hypot(dx,dz);
      if(dist < 9){
        const adelante = (dx*Math.sin(c.yaw) + dz*Math.cos(c.yaw)) > 0;
        if(adelante) c.velObj = Math.min(c.velObj, Math.max(0, otro.vel - 1));
      }
    }
    c.t += (c.velObj * dt) / NG.PITCH;
    if(c.t >= 1){
      c.t = 0; c.i = c.ni; c.j = c.nj;
      const opciones = [];
      const di = c.i - (c.ni - c.i), dj = c.j - (c.nj - c.j);
      opciones.push([c.i+ (c.ni-c.i===0?1:-1), c.j]);       // seguir
      if(c.i>0) opciones.push([c.i-1,c.j]);
      if(c.i<NG.GRID) opciones.push([c.i+1,c.j]);
      if(c.j>0) opciones.push([c.i,c.j-1]);
      if(c.j<NG.GRID) opciones.push([c.i,c.j+1]);
      const elegido = opciones[Math.random()*opciones.length|0];
      c.ni = Math.max(0,Math.min(NG.GRID,elegido[0]));
      c.nj = Math.max(0,Math.min(NG.GRID,elegido[1]));
      if(c.ni===c.i && c.nj===c.j){ c.ni = Math.min(NG.GRID,c.i+1); }
    }
    dum.position.set(c.x, 0, c.z);
    dum.rotation.set(0, c.yaw, 0);
    dum.scale.setScalar(1);
    dum.updateMatrix();
    mCar.copy(dum.matrix);
    imAuto.setMatrixAt(k, mCar);
    mLocal.makeTranslation(0,1.12,-0.15);
    imCabina.setMatrixAt(k, new T.Matrix4().multiplyMatrices(mCar, mLocal));
    mLocal.makeTranslation(0,.3,0);
    imBase.setMatrixAt(k, new T.Matrix4().multiplyMatrices(mCar, mLocal));
  }
  imAuto.instanceMatrix.needsUpdate = true;
  imCabina.instanceMatrix.needsUpdate = true;
  imBase.instanceMatrix.needsUpdate = true;
}

/* ----------------------------- PEATONES ----------------------------- */
const MAX_PEATONES = 80;
const peatones = [];
let imPeaton;
const geoPeaton = new T.BoxGeometry(.42,1.66,.42);
const matPeaton = S.mat('#dddddd',{roughness:.9, metalness:0});

function buildPeatones(){
  imPeaton = new T.InstancedMesh(geoPeaton, matPeaton, MAX_PEATONES);
  imPeaton.instanceMatrix.setUsage(T.DynamicDrawUsage);
  imPeaton.frustumCulled = false;
  grupo.add(imPeaton);
  const colores = ['#e5b48c','#c98b63','#8f5a3c','#f0c48a','#a86b4a'];
  const ropa = ['#e11d48','#2563eb','#f8fafc','#111827','#f59e0b','#10b981'];
  for(let k=0;k<MAX_PEATONES;k++){
    const i = Math.random()*NG.GRID|0, j = Math.random()*NG.GRID|0;
    const lado = NG.ROAD/2 + 2.5;
    const eje = Math.random()<.5 ? 'x' : 'z';
    peatones.push({
      i, j, eje, lado,
      t: Math.random(),
      dir: Math.random()<.5?1:-1,
      vel: .8 + Math.random()*.8,
      fase: Math.random()*6.28,
      x:0, z:0,
      color: new T.Color(k%3===0 ? colores[k%colores.length] : ropa[k%ropa.length])
    });
    imPeaton.setColorAt(k, new T.Color(k%3===0 ? colores[k%colores.length] : ropa[k%ropa.length]));
  }
  if(imPeaton.instanceColor) imPeaton.instanceColor.needsUpdate = true;
}

let relojPeaton = 0;
function actualizarPeatones(dt){
  const dum = new T.Object3D();
  relojPeaton += dt;
  for(let k=0;k<peatones.length;k++){
    const p = peatones[k];
    if(k >= conf.peaton){
      dum.position.set(0,-500,0); dum.scale.setScalar(.001); dum.updateMatrix();
      imPeaton.setMatrixAt(k, dum.matrix); continue;
    }
    const borde = NG.PITCH/2 - NG.ROAD/2 - 2.2;
    p.t += p.dir * p.vel * dt / (borde*2);
    if(p.t > 1){ p.t = 1; p.dir = -1; }
    if(p.t < 0){ p.t = 0; p.dir = 1; }
    const cx = CALLE(p.i) + NG.PITCH/2, cz = CALLE(p.j) + NG.PITCH/2;
    const desp = -borde + p.t*borde*2;
    if(p.eje === 'x'){ p.x = cx + desp; p.z = cz + p.lado; }
    else { p.x = cx + p.lado; p.z = cz + desp; }
    const bob = Math.abs(Math.sin(relojPeaton*4 + p.fase))*.08;
    dum.position.set(p.x, .95 + bob, p.z);
    dum.rotation.set(0, p.eje==='x' ? (p.dir>0?Math.PI/2:-Math.PI/2) : (p.dir>0?0:Math.PI), 0);
    dum.scale.setScalar(1);
    dum.updateMatrix();
    imPeaton.setMatrixAt(k, dum.matrix);
  }
  imPeaton.instanceMatrix.needsUpdate = true;
}

/* ----------------------------- CLIMA ----------------------------- */
let lluvia = null, gotas = [];
function buildLluvia(){
  const n = CALIDADES.alto.lluvia;
  const geo = new T.BufferGeometry();
  const pos = new Float32Array(n*3);
  gotas = new Array(n);
  for(let i=0;i<n;i++){
    gotas[i] = {x:(Math.random()-.5)*140, y:Math.random()*50, z:(Math.random()-.5)*140, v:26+Math.random()*18};
    pos[i*3] = gotas[i].x; pos[i*3+1] = gotas[i].y; pos[i*3+2] = gotas[i].z;
  }
  geo.setAttribute('position', new T.BufferAttribute(pos,3));
  const m = new T.PointsMaterial({map:texGota, color:'#cfe6ff', size:1.6, transparent:true, opacity:0, depthWrite:false, sizeAttenuation:true, fog:false});
  lluvia = new T.Points(geo,m);
  lluvia.frustumCulled = false;
  escena.add(lluvia);
  NG.lluvia = lluvia;
}

function actualizarLluvia(dt, jx, jz){
  if(!lluvia) return;
  const objetivo = NG.clima === 'lluvia' ? .8 : 0;
  const mm = lluvia.material;
  mm.opacity += (objetivo - mm.opacity) * Math.min(1, dt*1.5);
  lluvia.visible = mm.opacity > .02;
  if(!lluvia.visible) return;
  const attr = lluvia.geometry.attributes.position;
  const n = Math.min(gotas.length, NG.clima==='lluvia' ? conf.lluvia : 0);
  for(let i=0;i<gotas.length;i++){
    const g = gotas[i];
    g.y -= g.v*dt;
    if(g.y < 0){ g.y = 46 + Math.random()*10; g.x = (Math.random()-.5)*140; g.z = (Math.random()-.5)*140; }
    if(i < n){
      attr.array[i*3] = jx + g.x;
      attr.array[i*3+1] = g.y;
      attr.array[i*3+2] = jz + g.z;
    } else {
      attr.array[i*3+1] = -200;
    }
  }
  attr.needsUpdate = true;
}

/* ----------------------------- TIEMPO / LUCES ----------------------------- */
const PALETA = [
  {h:0,  cielo:'#05030f', suelo:'#0a0714', sol:'#22314f', amb:.32, exp:.85},
  {h:5,  cielo:'#1b0f2e', suelo:'#120a1c', sol:'#4a3a6a', amb:.42, exp:.9},
  {h:7,  cielo:'#6d4a72', suelo:'#3a2a3a', sol:'#ffb27a', amb:.7,  exp:1.0},
  {h:12, cielo:'#7fb6e8', suelo:'#4a5568', sol:'#fff4e0', amb:1.0, exp:1.1},
  {h:17, cielo:'#8a6aa8', suelo:'#4a3a52', sol:'#ffb07a', amb:.85, exp:1.05},
  {h:19, cielo:'#2a1440', suelo:'#1a1024', sol:'#7a4a8a', amb:.55, exp:.95},
  {h:21, cielo:'#0a0618', suelo:'#0a0714', sol:'#2a3a5a', amb:.38, exp:.88},
  {h:24, cielo:'#05030f', suelo:'#0a0714', sol:'#22314f', amb:.32, exp:.85}
];
const cA = new T.Color(), cB = new T.Color(), cSky = new T.Color(), cGnd = new T.Color(), cSol = new T.Color();

function paleta(tiempo){
  let a = PALETA[0], b = PALETA[PALETA.length-1];
  for(let i=0;i<PALETA.length-1;i++){
    if(tiempo >= PALETA[i].h && tiempo <= PALETA[i+1].h){ a = PALETA[i]; b = PALETA[i+1]; break; }
  }
  const f = (tiempo - a.h) / ((b.h - a.h) || 1);
  cSky.copy(cA.set(a.cielo)).lerp(cB.set(b.cielo), f);
  cGnd.copy(cA.set(a.suelo)).lerp(cB.set(b.suelo), f);
  cSol.copy(cA.set(a.sol)).lerp(cB.set(b.sol), f);
  return {amb: a.amb + (b.amb-a.amb)*f, exp: a.exp + (b.exp-a.exp)*f};
}

function actualizarTiempo(dt){
  NG.tiempo = (NG.tiempo + NG.velocidadTiempo*dt) % 24;
  const p = paleta(NG.tiempo);
  const ang = (NG.tiempo - 6) / 12 * Math.PI;
  const altura = Math.sin(ang);
  const dirX = Math.cos(ang), dirY = altura;
  sol.position.set(dirX*120, Math.max(-20, dirY*120)+8, 40);
  sol.target.position.set(0,0,0);
  sol.target.updateMatrixWorld();
  sol.color.copy(cSol);
  sol.intensity = Math.max(0, altura)*1.35 + .08;

  const noche = Math.max(0, Math.min(1, (0.16 - altura)/0.4));
  NG.noche = noche;

  escena.background.copy(cSky);
  escena.fog.color.copy(cSky);
  matCielo.uniforms.arr.value.copy(cSky).multiplyScalar(1.05);
  matCielo.uniforms.aba.value.copy(cSky).lerp(cA.set('#1a1226'), .35);
  matCielo.uniforms.haloC.value.copy(cSol);
  matCielo.uniforms.haloF.value = Math.max(0, 1 - Math.abs(altura)*1.7) * .55;
  const camT = NG._cam || S.camara;
  if(camT) cielo.position.set(camT.position.x, 0, camT.position.z);
  hemi.color.copy(cSky).lerp(cA.set('#ffffff'), .35);
  hemi.groundColor.copy(cGnd);
  hemi.intensity = .18 + p.amb*.95;
  renderer.toneMappingExposure = p.exp;

  estrellas.material.opacity = noche*.95;
  discoSol.position.copy(sol.position).multiplyScalar(2.4);
  discoSol.material.opacity = 1;
  discoSol.visible = altura > -.1;
  discoLuna.position.set(-dirX*300, -dirY*260 + 60, -180);
  discoLuna.visible = noche > .1;

  if(NG.matsEdificios) NG.matsEdificios.forEach(m=>{ m.emissiveIntensity = .06 + noche*1.15; });
  matLuz.emissiveIntensity = .1 + noche*2.6;
  matBlanco.emissiveIntensity = 0;

  // niebla por clima / calidad
  const base = conf.distancia;
  const cerca = NG.clima==='niebla' ? 12 : 40;
  const lejos = NG.clima==='niebla' ? Math.min(150, base) : (NG.clima==='lluvia' ? base*.8 : base);
  escena.fog.near = cerca; escena.fog.far = lejos;

  // calzada mojada
  const mojado = NG.clima==='lluvia' ? 1 : 0;
  for(const mA of [matAsfalto, matAsfaltoH]){
    mA.roughness += ((mojado ? .18 : .62) - mA.roughness) * Math.min(1, dt*.8);
    mA.metalness += ((mojado ? .7 : .25) - mA.metalness) * Math.min(1, dt*.8);
    mA.envMapIntensity = mojado ? 1.1 : .5;
  }
}

/* sombras siguen al jugador */
function seguirSombras(x,z){
  sol.position.x = x + Math.cos((NG.tiempo-6)/12*Math.PI)*120;
  sol.position.z = z + 40;
  sol.target.position.set(x,0,z);
  sol.target.updateMatrixWorld();
}

/* ----------------------------- MINIMAPA ----------------------------- */
NG.dibujarMinimapa = function(ctx, w, h, jug, objetivo){
  const esc = 2.2;                        // píxeles por unidad
  const cx = w/2, cy = h/2;
  ctx.clearRect(0,0,w,h);
  ctx.fillStyle = 'rgba(6,4,16,.82)';
  ctx.beginPath(); ctx.arc(cx,cy,w/2,0,6.2832); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(cx,cy,w/2-2,0,6.2832); ctx.clip();

  const sen = Math.sin(-jug.yaw), cos = Math.cos(-jug.yaw);
  const proy = (x,z)=>{
    const dx = x - jug.x, dz = z - jug.z;
    return [cx + (dx*cos - dz*sen)*esc, cy + (dx*sen + dz*cos)*esc];
  };

  // calles (en el mapa infinito siguen dibujándose más allá de la ciudad original)
  ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(120,130,170,.55)';
  const infinito = !!(window.NGInfinito && window.NGInfinito.activo);
  const iC = Math.round((jug.x + HALF) / NG.PITCH);
  const rango = 4;
  const desde = (centro, k)=> infinito ? centro - k : 0;
  const hasta = (centro, k, max)=> infinito ? centro + k : max;
  for(let i=desde(iC, rango); i<=hasta(iC, rango, NG.GRID); i++){
    let p = proy(CALLE(i), jug.z-120), q = proy(CALLE(i), jug.z+120);
    ctx.beginPath(); ctx.moveTo(p[0],p[1]); ctx.lineTo(q[0],q[1]); ctx.stroke();
    p = proy(jug.x-120, CALLE(i)); q = proy(jug.x+120, CALLE(i));
    ctx.beginPath(); ctx.moveTo(p[0],p[1]); ctx.lineTo(q[0],q[1]); ctx.stroke();
  }

  // autopista
  ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(255,150,60,.5)';
  let a = proy(-NG.HALF, NG.autopistaZ||-337), b = proy(NG.HALF, NG.autopistaZ||-337);
  ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke();

  // tráfico
  ctx.fillStyle = 'rgba(90,200,255,.85)';
  for(const c of trafico){
    if(!c.activo) continue;
    const d = Math.hypot(c.x-jug.x, c.z-jug.z);
    if(d > 110) continue;
    const p = proy(c.x,c.z);
    ctx.fillRect(p[0]-1.5, p[1]-1.5, 3, 3);
  }

  // objetivo
  if(objetivo){
    const p = proy(objetivo.x, objetivo.z);
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(p[0],p[1],6,0,6.2832); ctx.stroke();
  }

  // jugador
  ctx.fillStyle = '#ff2f87';
  ctx.beginPath(); ctx.moveTo(cx, cy-7); ctx.lineTo(cx-5, cy+5); ctx.lineTo(cx+5, cy+5); ctx.closePath(); ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(255,0,128,.75)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx,cy,w/2-1,0,6.2832); ctx.stroke();
  // norte
  const n = proy(jug.x, jug.z-1);
  ctx.fillStyle = 'rgba(255,255,255,.7)';
  ctx.font = 'bold 10px Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', n[0], n[1]-w/2+14);
};

/* ----------------------------- CALIDAD ----------------------------- */
NG.aplicarCalidad = function(nombre){
  const c = CALIDADES[nombre] || CALIDADES.alto;
  NG.calidad = nombre;
  conf.trafico = c.trafico; conf.peaton = c.peaton; conf.lluvia = c.lluvia; conf.distancia = c.distancia;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1, c.pixel));
  renderer.setSize(renderer.domElement.clientWidth, renderer.domElement.clientHeight, false);
  renderer.shadowMap.enabled = c.sombras;
  sol.castShadow = c.sombras;
  if(imAuto) { imAuto.castShadow = c.sombras; }
  escena.fog.far = c.distancia;
  for(let k=0;k<trafico.length;k++) trafico[k].activo = k < c.trafico;
  NG.distancia = c.distancia;
};

/* ----------------------------- CONSTRUCCIÓN PROGRESIVA ----------------------------- */
const PASOS = [
  ['Trazando calles', buildSuelo],
  ['Asfaltando avenidas', buildCalles],
  ['Levantando aceras', buildAceras],
  ['Construyendo rascacielos', buildEdificios],
  ['Plantando parques', buildParques],
  ['Tendiendo el puente', buildPuente],
  ['Excavando el túnel', buildTunel],
  ['Montando la autopista', buildAutopista],
  ['Encendiendo farolas', buildFarolas],
  ['Colocando tráfico', buildTrafico],
  ['Poblando las aceras', buildPeatones],
  ['Preparando la lluvia', buildLluvia]
];

NG.construir = function(alProgreso){
  return new Promise(resolve=>{
    let k = 0;
    const paso = ()=>{
      if(k >= PASOS.length){
        NG.listo = true;
        actualizarTiempo(0);
        NG.aplicarCalidad(NG.calidad);
        resolve();
        return;
      }
      const [nombre, fn] = PASOS[k];
      try{ fn(); }catch(e){ console.error('mundo/'+nombre, e); }
      k++;
      if(alProgreso) alProgreso(k/PASOS.length, nombre);
      setTimeout(paso, 0);
    };
    paso();
  });
};

/* ----------------------------- BUCLE ----------------------------- */
NG.actualizar = function(dt, jug){
  if(!NG.listo) return;
  dt = Math.min(dt, .05);
  actualizarTiempo(dt);
  if(jug) seguirSombras(jug.x, jug.z);
  actualizarTrafico(dt);
  actualizarPeatones(dt);
  actualizarLluvia(dt, jug?jug.x:0, jug?jug.z:0);
};

NG.render = (cam)=>{ NG._cam = cam; renderer.render(escena, cam); };
NG.agregar = (o)=>escena.add(o);
NG.quitar = (o)=>escena.remove(o);

/* colisión del jugador contra edificios: devuelve empuje y si chocó */
NG.colision = function(x,z,radio){
  let choque = null;
  for(let i=0;i<NG.cajas.length;i++){
    const c = NG.cajas[i];
    if(x > c.x0-radio && x < c.x1+radio && z > c.z0-radio && z < c.z1+radio){
      const dx1 = Math.abs(x - (c.x0-radio)), dx2 = Math.abs((c.x1+radio) - x);
      const dz1 = Math.abs(z - (c.z0-radio)), dz2 = Math.abs((c.z1+radio) - z);
      const m = Math.min(dx1,dx2,dz1,dz2);
      if(!choque || m < choque.m) choque = {m, dx1,dx2,dz1,dz2, c};
    }
  }
  if(!choque) return null;
  const {dx1,dx2,dz1,dz2} = choque;
  const m = Math.min(dx1,dx2,dz1,dz2);
  if(m === dx1) return {x:-m, z:0};
  if(m === dx2) return {x: m, z:0};
  if(m === dz1) return {x:0, z:-m};
  return {x:0, z: m};
};

/* tráfico como obstáculo para el jugador */
NG.choqueTrafico = function(x,z){
  for(const c of trafico){
    if(!c.activo) continue;
    if(Math.hypot(c.x-x, c.z-z) < 3.4) return c;
  }
  return null;
};
})();
