// =====================================================================
// STREET MACHINE HD — Gráficos 3D mejorados sobre STREET MACHINE
// Requiere three.js r128 (lo carga index.html desde el CDN).
// Todos los ajustes rápidos están en el bloque CFG de aquí abajo.
// =====================================================================
(function(){
const T = THREE;

/* =========================== AJUSTES =========================== */
const ES_MOVIL = /Android|iPhone|iPad|iPod|Mobile|Silk|Opera Mini/i.test(navigator.userAgent)
  || (navigator.maxTouchPoints > 1 && !window.matchMedia('(pointer:fine)').matches);

const CFG = {
  // --- Rendimiento ---
  pixelRatioMax: ES_MOVIL ? 1.5 : 2,   // nitidez máxima de la pista (1 = más rápido)
  sombras: !ES_MOVIL,                  // sombras suaves bajo los coches
  sombraTamano: ES_MOVIL ? 1024 : 2048,
  estrellas: ES_MOVIL ? 350 : 700,
  fovDinamico: true,                   // el campo de visión se abre al acelerar

  // --- Partículas de velocidad ---
  particulas: true,
  cantidadParticulas: ES_MOVIL ? 90 : 180,
  colorParticulas: '#aaccff',

  // --- Luces del coche ---
  colorFaros: '#00ffff',               // color de los faros y de lo que iluminan
  colorNeon: null,                     // null = usa el color de tu coche
  intensidadNeon: 1.6,

  // --- Cámara ---
  vibracion: 1,                        // 0 = apagada, 1 = normal, 2 = fuerte
  vibracionDesde: 150,                 // km/h a partir de los cuales vibra

  // --- Cámara ---
  fovBase: 60,
  fovVelocidad: 12
};
window.SM_HD = CFG; // editable en la consola del navegador

/* =========================== CATÁLOGO =========================== */
// El Aventador puede llegar después (model.js se carga en segundo plano para no
// bloquear el arranque del juego). En cuanto el modelo está, se registra aquí.
// Cada coche con modelo propio vive aquí. El archivo del modelo puede llegar
// después del arranque, así que el coche se registra en el catálogo en cuanto
// su modelo está disponible y hasta entonces el juego usa la silueta de siempre.
const MODELOS = {
  aventador: {
    coche: {id:'aventador',name:'AVENTADOR ROADSTER',price:25000,baseSpeed:100,baseAccel:97,baseCtrl:92,shape:'aventador'},
    datos: ()=> (typeof AVENTADOR !== 'undefined' && AVENTADOR && AVENTADOR.length) ? AVENTADOR : null,
    giro: Math.PI, geos: [], listo: false
  },
  cobra: {
    coche: {id:'cobra',name:'MUSTANG COBRA R',price:21000,baseSpeed:96,baseAccel:93,baseCtrl:88,shape:'cobra'},
    datos: ()=> (typeof COBRA !== 'undefined' && COBRA && COBRA.length) ? COBRA : null,
    giro: Math.PI, geos: [], listo: false
  }
};

function modeloListo(id){ const m = MODELOS[id]; return !!(m && m.listo); }

function registrarModelo(id){
  const m = MODELOS[id];
  if(!m) return false;
  if(m.listo) return true;
  if(!m.datos()) return false;
  m.listo = true;
  if(!CARS.some(c=>c.id===m.coche.id)){
    CARS.push(Object.assign({}, m.coche));
    CARS.sort((a,b)=>a.price-b.price);
  }
  const reto8 = CHALLENGES.find(c=>c.id==='c8');
  if(reto8) reto8.target = CARS.length;
  const spanOwned = $('owned');
  const totOwned = document.getElementById('ownedTot');
  if(totOwned) totOwned.textContent = CARS.length;
  else if(spanOwned && spanOwned.nextSibling) spanOwned.nextSibling.textContent = '/' + CARS.length;
  return true;
}

// Compatibilidad con el nombre anterior
function registrarAventador(){ return registrarModelo('aventador'); }
function hayModeloAventador(){ return modeloListo('aventador'); }
registrarModelo('aventador');
registrarModelo('cobra');

/* =========================== UTILIDADES =========================== */
const NEON = ['#ff0080','#00ffff','#ffcc00','#9900ff'];

// Halo radial reutilizable para farolas, faros y monedas
const HALO = (()=>{
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32,32,0,32,32,32);
  r.addColorStop(0,'rgba(255,255,255,1)');
  r.addColorStop(.35,'rgba(255,255,255,.45)');
  r.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0,0,64,64);
  return new T.CanvasTexture(c);
})();

const caja = (g,w,h,d,m,x,y,z)=>{
  const b = new T.Mesh(new T.BoxGeometry(w,h,d), m);
  b.position.set(x,y,z); g.add(b); return b;
};
const sombras = (o,cast,recv)=>{ if(!CFG.sombras) return; o.traverse(n=>{ if(n.isMesh){ n.castShadow=!!cast; n.receiveShadow=!!recv; } }); };

/* =========================== RENDERERS =========================== */
// Renderer del garaje (miniaturas en alta definición)
const foto = new T.WebGLRenderer({alpha:true, antialias:true, preserveDrawingBuffer:true});
foto.setPixelRatio(1);
foto.setSize(800,400);
foto.outputEncoding = T.sRGBEncoding;
foto.toneMapping = T.ACESFilmicToneMapping;
foto.toneMappingExposure = 1.05;

// Renderer de la carrera
const ren = new T.WebGLRenderer({canvas:$('raceCanvas'), antialias:true, powerPreference:'high-performance'});
ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, CFG.pixelRatioMax));
ren.setSize(500,600,false); // el tamaño CSS lo controla index.html
ren.outputEncoding = T.sRGBEncoding;
ren.toneMapping = T.ACESFilmicToneMapping;
ren.toneMappingExposure = 1.05;
if(CFG.sombras){
  ren.shadowMap.enabled = true;
  ren.shadowMap.type = T.PCFSoftShadowMap;
}

/* =========================== ENTORNO =========================== */
// Reflejos de neón sobre la carrocería y el asfalto
let ENV = null;
try{
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const x = c.getContext('2d');
  const grad = x.createLinearGradient(0,0,0,256);
  grad.addColorStop(0,'#08030f');
  grad.addColorStop(.42,'#2b0a4d');
  grad.addColorStop(.56,'#6b1240');
  grad.addColorStop(1,'#04010a');
  x.fillStyle = grad; x.fillRect(0,0,512,256);
  ['#ff0080','#00ffff','#ffcc00','#9900ff','#ff0080'].forEach((col,i)=>{
    x.globalAlpha = .8; x.fillStyle = col;
    x.fillRect(0, 54 + i*36, 512, 6);
  });
  x.globalAlpha = .35; x.fillStyle = '#00ffff';
  x.fillRect(0, 8, 512, 3);
  const tex = new T.CanvasTexture(c);
  tex.mapping = T.EquirectangularReflectionMapping;
  tex.encoding = T.sRGBEncoding;
  const pm = new T.PMREMGenerator(ren);
  ENV = pm.fromEquirectangular(tex).texture;
  tex.dispose(); pm.dispose();
}catch(e){ ENV = null; }

/* =========================== MATERIALES =========================== */
const mat = (c,o)=> new T.MeshStandardMaterial(Object.assign({
  color:c, roughness:.4, metalness:.3, side:T.DoubleSide,
  envMap:ENV, envMapIntensity:.7
},o));

// Pintura con barniz (clearcoat): el brillo tipo laca del HD
const pinturaHD = color => new T.MeshPhysicalMaterial({
  color, metalness:.6, roughness:.22,
  clearcoat:1, clearcoatRoughness:.06,
  envMap:ENV, envMapIntensity:1.15, side:T.DoubleSide
});

const vidrioHD = () => mat('#0b1a2e',{metalness:.95, roughness:.08, envMapIntensity:1.5});
const negroHD  = () => mat('#0a0a0c',{roughness:.5, metalness:.25, envMapIntensity:.6});

/* =========================== GEOMETRÍA =========================== */
function bytesB64(b64){
  const s = atob(b64);
  const u = new Uint8Array(s.length);
  for(let i=0;i<s.length;i++) u[i] = s.charCodeAt(i);
  return u;
}
function construirGeosModelo(id){
  const m = MODELOS[id];
  if(!m || !m.listo || m.geos.length) return;
  const datos = m.datos();
  if(!datos) return;
  m.geos = datos.map(parte=>{
    const clave = parte[0];
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(Float32Array.from(new Int16Array(bytesB64(parte[1]).buffer), v=>v/5000), 3));
    // formato nuevo: trae indices de triangulos; formato viejo: no
    if(parte[2]){
      const idx = new Uint32Array(bytesB64(parte[2]).buffer);
      g.setIndex(new T.BufferAttribute(idx, 1));
    }
    g.computeVertexNormals();
    return [clave,g];
  });
}
construirGeosModelo('aventador');
construirGeosModelo('cobra');

// Perfiles [z, altura]; el frente es -z
const PERFIL = {
  sedan:[ [[-2.2,.4],[-2.2,.85],[-1.2,1],[1.5,1.05],[2.2,.95],[2.2,.4]], [[-1.1,1],[-.5,1.6],[.9,1.6],[1.5,1.05]] ],
  muscle:[ [[-2.4,.4],[-2.35,.95],[-.6,1.05],[1.7,1.1],[2.3,1],[2.3,.4]], [[-.5,1.05],[0,1.5],[1,1.48],[1.8,1.08]] ],
  jdm:[ [[-2.3,.35],[-2.2,.8],[-1,1],[1.6,1.05],[2.25,1],[2.25,.35]], [[-1,1],[-.3,1.48],[.8,1.5],[1.6,1.05]] ],
  super:[ [[-2.3,.3],[-2.25,.55],[-1,.85],[1.2,1.05],[2.2,.95],[2.2,.3]], [[-.9,.85],[0,1.28],[.7,1.28],[1.5,1.02]] ],
  hyper:[ [[-2.4,.28],[-2.3,.45],[-1,.8],[1.4,1.08],[2.25,1],[2.25,.28]], [[-1.1,.78],[0,1.2],[.6,1.2],[1.6,1.05]] ],
  legend:[ [[-2.3,.3],[-2.2,.75],[-1.1,.95],[1.4,1.1],[2.3,.9],[2.25,.3]], [[-1,.93],[-.1,1.35],[.7,1.35],[1.7,1.05]] ]
};

function extruir(pts,ancho,m){
  const s = new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1])));
  const g = new T.ExtrudeGeometry(s,{depth:ancho, bevelSize:.12, bevelThickness:.16, bevelSegments:5, curveSegments:12});
  g.translate(0,0,-ancho/2); g.rotateY(-Math.PI/2);
  return new T.Mesh(g,m);
}

function ruedaHD(x,z,colorRin,g){
  const r = new T.Group();
  const llanta = new T.Mesh(new T.CylinderGeometry(.43,.43,.34,32), negroHD());
  const aro = new T.Mesh(new T.CylinderGeometry(.27,.27,.36,32), mat(colorRin,{metalness:.9, roughness:.18, envMapIntensity:1.2}));
  r.add(llanta, aro);
  // radios de la llanta
  for(let i=0;i<5;i++){
    const rayo = new T.Mesh(new T.BoxGeometry(.05,.44,.05), mat(colorRin,{metalness:.9, roughness:.25}));
    rayo.rotation.x = i * Math.PI/5;
    rayo.position.z = .0;
    const cont = new T.Group();
    cont.add(rayo); cont.rotation.z = i * Math.PI/2.5;
    r.add(cont);
  }
  r.rotation.z = Math.PI/2;
  r.position.set(x,.43,z);
  sombras(r,true,false);
  g.add(r);
  return r;
}

/* Materiales del Aventador. Formato nuevo: tipo|color (paint, mate, metal, vidrio, goma, luz).
   Tambien entiende el formato viejo, donde la clave era el color o el nombre del material. */
function materialAventador(k, pintura){
  const partes = k.split('|');
  const tipo = (partes[0]||'').toLowerCase();
  const color = partes[1] || (partes.length===1 && /^#/.test(k) ? k : null);
  if(tipo==='paint' || k==='paint') return pintura;
  if(tipo==='goma' || tipo==='tire' || tipo==='neum') return negroHD();
  if(tipo==='vidrio' || /glass|wind|cristal/i.test(k)) return vidrioHD();
  if(tipo==='luz' || tipo==='light'){
    const c = color || '#fff8e0';
    return mat(c,{emissive:c, emissiveIntensity:.9, metalness:.3, roughness:.35});
  }
  if(tipo==='metal') return mat(color||'#8a8f96',{metalness:.95, roughness:.22, envMapIntensity:1.25});
  if(tipo==='mate') return mat(color||'#2a2a2e',{metalness:.15, roughness:.62, envMapIntensity:.5});
  if(color) return mat(color,{metalness:.4, roughness:.45});
  return mat('#8a8f96',{metalness:.4, roughness:.4});
}

function carro(shape,color,wheel,spoiler){
  const g = new T.Group();
  const pintura = pinturaHD(color);

  const modelo = MODELOS[shape];
  if(modelo && modelo.listo && modelo.geos.length){
    const a = new T.Group();
    modelo.geos.forEach(([k,geo])=>{
      a.add(new T.Mesh(geo, materialAventador(k, pintura)));
    });
    a.rotation.y = modelo.giro;
    g.add(a);
  }else{
    const perfil = PERFIL[shape] || PERFIL.muscle;
    const [cuerpo,cabina] = perfil;
    const b = extruir(cuerpo,1.75,pintura);
    const cab = extruir(cabina,1.35,vidrioHD());
    g.add(b,cab);
    caja(g,1.3,.08,.7,pintura,0,Math.max(...cabina.map(p=>p[1]))+.08,.3);
    const colorRin = ['#777','#ddd','#ffcc00'][wheel] || '#777';
    for(const x of [-.95,.95]) for(const z of [-1.45,1.45]) ruedaHD(x,z,colorRin,g);
    // faros y pilotos con emisión fuerte
    for(const x of [-.6,.6]){
      caja(g,.4,.12,.08, mat('#fff',{emissive:CFG.colorFaros, emissiveIntensity:2.4, metalness:.1, roughness:.2}), x,.55,-2.45);
      caja(g,.45,.12,.08, mat('#f00',{emissive:'#cc0000', emissiveIntensity:2.2, metalness:.1, roughness:.2}), x,.75,2.42);
    }
    // halo de los faros
    for(const x of [-.6,.6]){
      const s = new T.Sprite(new T.SpriteMaterial({
        map:HALO, color:CFG.colorFaros, blending:T.AdditiveBlending,
        transparent:true, depthWrite:false, opacity:.55
      }));
      s.scale.set(1.5,1.5,1); s.position.set(x,.55,-2.5); g.add(s);
    }
  }

  if(spoiler){
    const negro = negroHD();
    const y = spoiler===2 ? 1.5 : 1.2;
    caja(g,1.8,.07,.38,negro,0,y,2.1);
    for(const x of [-.6,.6]) caja(g,.08,y-.95,.15,negro,x,(y+.95)/2,2.1);
  }

  sombras(g,true,false);
  return g;
}

/* =========================== GARAJE =========================== */
function lucesEstudio(s){
  s.add(new T.HemisphereLight('#cfd8ff','#302040',1));
  const d = new T.DirectionalLight('#fff',1.1); d.position.set(5,10,6); s.add(d);
  const relleno = new T.PointLight(CFG.colorFaros, .9, 30); relleno.position.set(-6,3,-4); s.add(relleno);
  const magenta = new T.PointLight('#ff0080', .8, 30); magenta.position.set(6,4,4); s.add(magenta);
}
const estudio = new T.Scene();
lucesEstudio(estudio);
const cam2 = new T.PerspectiveCamera(30,2,.1,100);
cam2.position.set(-7,3,-6.2); cam2.lookAt(0,.6,0);

const cache = {};
drawCar = function(svg,car,custom){
  const c = custom || state.custom[car.id] || base();
  const k = [car.shape,c.color,c.wheel,c.spoiler].join();
  if(!cache[k]){
    const o = carro(car.shape,c.color,c.wheel,c.spoiler);
    estudio.add(o);
    foto.render(estudio,cam2);
    cache[k] = foto.domElement.toDataURL('image/png');
    estudio.remove(o);
  }
  svg.innerHTML = `<image href="${cache[k]}" width="200" height="100" preserveAspectRatio="xMidYMid meet"/>`;
};

/* =========================== PISTA =========================== */
const esc = new T.Scene();
esc.background = new T.Color('#14062b');
esc.fog = new T.Fog('#14062b',40,130);

// Luces de la escena
const hemi = new T.HemisphereLight('#cfd8ff','#302040',.85);
esc.add(hemi);
const sol = new T.DirectionalLight('#fff6ea',1.15);
sol.position.set(5,12,8);
if(CFG.sombras){
  sol.castShadow = true;
  sol.shadow.mapSize.set(CFG.sombraTamano, CFG.sombraTamano);
  sol.shadow.camera.left = -14; sol.shadow.camera.right = 14;
  sol.shadow.camera.top = 14;   sol.shadow.camera.bottom = -14;
  sol.shadow.camera.near = 1;   sol.shadow.camera.far = 60;
  sol.shadow.bias = -0.0006;
  sol.shadow.radius = 2.5;
}
esc.add(sol, sol.target);

// Estrellas
(()=>{
  const n = CFG.estrellas;
  const geo = new T.BufferGeometry();
  const p = new Float32Array(n*3);
  for(let i=0;i<n;i++){
    const r = 90 + Math.random()*60;
    const th = Math.random()*Math.PI*2;
    const ph = Math.random()*Math.PI*.42;
    p[i*3]   = Math.cos(th)*Math.sin(ph+.06)*r;
    p[i*3+1] = Math.abs(Math.cos(ph))*r*.85 + 8;
    p[i*3+2] = Math.sin(th)*Math.sin(ph+.06)*r;
  }
  geo.setAttribute('position', new T.BufferAttribute(p,3));
  const m = new T.PointsMaterial({color:'#ffffff', size:.9, sizeAttenuation:true, transparent:true, opacity:.85, depthWrite:false, fog:false});
  esc.add(new T.Points(geo,m));
})();

// Suelo y calzada
const suelo = caja(esc,80,.1,320, mat('#0d0a18',{metalness:.35, roughness:.6, envMapIntensity:.45}),0,-.15,-130);
suelo.receiveShadow = CFG.sombras;
const via = caja(esc,15,.1,320, mat('#2b2b33',{metalness:.55, roughness:.42, envMapIntensity:.9}),0,-.05,-130);
via.receiveShadow = CFG.sombras;

const movil = [];
const fila = (n,sep,crear)=>{
  for(let i=0;i<n;i++){
    const o = new T.Group();
    crear(o,i);
    o.userData = {z:-i*sep+10, largo:n*sep};
    esc.add(o); movil.push(o);
  }
};
const blanco = mat('#eee',{emissive:'#555'}),
      rojo   = mat('#ff0055',{emissive:'#660022'}),
      gris   = mat('#889',{metalness:.7, roughness:.4});

fila(24,6,o=>{ for(const x of [-2.4,2.4]) caja(o,.18,.02,3,blanco,x,.02,0); });
fila(48,3,(o,i)=>{ for(const x of [-7.6,7.6]) caja(o,.5,.12,3, i%2?rojo:blanco, x,.05,0); });
fila(30,5,o=>{ for(const x of [-8.3,8.3]){ caja(o,.12,.3,5,gris,x,.75,0); caja(o,.15,.9,.15,gris,x,.4,0); } });
fila(7,22,o=>{
  for(const x of [-9,9]){
    caja(o,.18,6,.18,gris,x,3,0);
    caja(o,1.6,.12,.3,gris,x*.92,6,0);
    caja(o,.6,.1,.3, mat('#fff',{emissive:'#ffeeaa', emissiveIntensity:2}), x*.85,5.9,0);
    // halo de la farola
    const s = new T.Sprite(new T.SpriteMaterial({map:HALO, color:'#ffeeaa', blending:T.AdditiveBlending, transparent:true, depthWrite:false, opacity:.5}));
    s.scale.set(5,5,1); s.position.set(x*.85,5.9,.2); o.add(s);
  }
});
fila(16,10,(o,i)=>{
  for(const l of [-1,1]){
    const h = 5+(i*7+l*3+20)%13, x = l*(15+i%3*2);
    caja(o,6,h,7, mat('#1b1537',{metalness:.4, roughness:.6, envMapIntensity:.5}), x,h/2,0);
    for(let y=1.5;y<h-.5;y+=2){
      const col = NEON[(i+(y|0))%4];
      caja(o,.1,.35,5.5, mat(col,{emissive:col, emissiveIntensity:1.6, roughness:.3}), x-l*3.02, y, 0);
    }
  }
});

/* =========================== PARTÍCULAS DE VELOCIDAD =========================== */
const estelas = (()=>{
  const n = CFG.cantidadParticulas;
  const geo = new T.BufferGeometry();
  const pos = new Float32Array(n*6);
  geo.setAttribute('position', new T.BufferAttribute(pos,3));
  const m = new T.LineBasicMaterial({
    color: CFG.colorParticulas, transparent:true, opacity:0,
    blending:T.AdditiveBlending, depthWrite:false, fog:false
  });
  const l = new T.LineSegments(geo,m);
  l.frustumCulled = false;
  l.visible = false;
  esc.add(l);
  const datos = [];
  for(let i=0;i<n;i++){
    datos.push({
      x:(Math.random()-.5)*26,
      y:.4+Math.random()*7.5,
      z:-80+Math.random()*95
    });
  }
  return {linea:l, geo, pos, datos, n, mat:m};
})();

function actualizarParticulas(speed, maxSpd){
  if(!CFG.particulas){ estelas.linea.visible = false; return; }
  const intensidad = Math.min(1, Math.max(0,(speed-maxSpd*.12)/(maxSpd*.8)));
  estelas.linea.visible = intensidad > .02;
  if(!estelas.linea.visible) return;
  estelas.mat.opacity = .12 + intensidad*.6;
  const largo = .6 + intensidad*7;
  const avance = .3 + speed*.02;
  const {pos,datos,n} = estelas;
  for(let i=0;i<n;i++){
    const d = datos[i];
    d.z += avance;
    if(d.z > 14){
      d.z = -80 - Math.random()*20;
      d.x = (Math.random()-.5)*26;
      d.y = .4 + Math.random()*7.5;
    }
    const j = i*6;
    pos[j]   = d.x;  pos[j+1] = d.y;      pos[j+2] = d.z;
    pos[j+3] = d.x;  pos[j+4] = d.y+.02;  pos[j+5] = d.z - largo;
  }
  estelas.geo.attributes.position.needsUpdate = true;
}

/* =========================== COCHES EN PISTA =========================== */
const cam = new T.PerspectiveCamera(CFG.fovBase, 5/6, .1, 300);
let jugador = null, carrera = null;
const rivales = new Map(), monedas = new Map();
const oro = mat('#ffcc00',{emissive:'#664400', emissiveIntensity:1.2, metalness:.85, roughness:.25, envMapIntensity:1.2});
const disco = new T.CylinderGeometry(.55,.55,.15,24);

function sincronizar(mapa,lista,crear){
  mapa.forEach((o,k)=>{ if(!lista.includes(k)){ esc.remove(o); mapa.delete(k); } });
  lista.forEach(d=>{
    let o = mapa.get(d);
    if(!o){ o = crear(d); mapa.set(d,o); esc.add(o); }
    o.position.set((d.x-250)/25, o.position.y, (d.y-480)/16);
  });
}

function lucesJugador(g,color){
  // Faros que iluminan la pista
  const faros = new T.SpotLight(CFG.colorFaros, 2.2, 48, Math.PI/5.5, .45, 1.3);
  faros.position.set(0,.7,-2.1);
  faros.target.position.set(0,0,-24);
  faros.castShadow = false;
  g.add(faros, faros.target);

  // Neón bajo el coche
  const neon = new T.PointLight(CFG.colorNeon || color, CFG.intensidadNeon, 7.5, 2);
  neon.position.set(0,.18,.3);
  g.add(neon);

  // Halo del neón
  const s = new T.Sprite(new T.SpriteMaterial({
    map:HALO, color:CFG.colorNeon || color, blending:T.AdditiveBlending,
    transparent:true, depthWrite:false, opacity:.6
  }));
  s.scale.set(4.5,1.6,1); s.position.set(0,.12,0); s.rotation.x = -Math.PI/2;
  g.add(s);

  return {faros,neon};
}

/* El Mustang Cobra R lleva los faros más potentes en el mundo abierto:
   más alcance, haz más ancho y un brillo extra en las ópticas y sus halos. */
function farosCobra(g){
  if(!g) return null;
  let foco = null;
  g.traverse(o=>{
    if(o.isSpotLight && !foco) foco = o;
    if(o.isMesh && o.material && o.material.emissive){
      const e = o.material.emissive;
      const rojo = e.r > .5 && e.r > e.g * 1.8 && e.r > e.b * 1.8;
      if(!rojo && (o.material.emissiveIntensity || 0) > 0){
        o.material.emissiveIntensity = Math.max(o.material.emissiveIntensity, 2.6);
      }
    }
  });
  if(foco){
    foco.intensity = 3.8;
    foco.distance = 72;
    foco.angle = Math.min(Math.PI/3, foco.angle * 1.25);
    foco.penumbra = .38;
    foco.decay = 1.1;
  }
  // halos dobles en las ópticas: se ven encendidos de noche y de día
  for(const x of [-.62, .62]){
    const s = new T.Sprite(new T.SpriteMaterial({
      map:HALO, color:'#fff6d8', blending:T.AdditiveBlending,
      transparent:true, depthWrite:false, opacity:.8
    }));
    s.scale.set(3.1, 3.1, 1);
    s.position.set(x, .62, -2.16);
    g.add(s);
  }
  return foco;
}

window.render3D = function(r){
  if(r !== carrera){
    carrera = r;
    if(jugador) esc.remove(jugador);
    jugador = carro(r.car.shape, r.custom.color, r.custom.wheel, r.custom.spoiler);
    jugador.scale.setScalar(.85);
    lucesJugador(jugador, r.custom.color);
    esc.add(jugador);
  }

  // Avance del escenario reciclado
  const avance = .25 + r.speed*.006;
  movil.forEach(o=>{
    const u = o.userData;
    u.z += avance;
    if(u.z > 14) u.z -= u.largo;
    o.position.z = u.z;
  });

  // Coche del jugador
  const x = (r.playerX-250)/25;
  const giro = (r.keys.arrowleft||r.keys.a?1:0) - (r.keys.arrowright||r.keys.d?1:0);
  jugador.rotation.y += (giro*.12 - jugador.rotation.y)*.2;
  jugador.position.x = x;
  jugador.position.y = .02 + Math.sin(performance.now()*.006)*.006;

  // Rivales y monedas
  sincronizar(rivales, r.obstacles, d=>{
    const o = carro(['sedan','muscle','jdm','super'][Math.random()*4|0], d.color, 0, 0);
    o.scale.setScalar(.85);
    return o;
  });
  sincronizar(monedas, r.coins, ()=>{
    const m = new T.Mesh(disco, oro);
    m.rotation.x = Math.PI/2;
    m.position.y = .9;
    return m;
  });
  monedas.forEach(m=>{ m.rotation.z += .1; });

  // Partículas de velocidad
  actualizarParticulas(r.speed, r.maxSpd);

  // La luz solar y su sombra siguen al jugador
  sol.position.set(x+5, 12, 8);
  sol.target.position.set(x, 0, -8);
  sol.target.updateMatrixWorld();

  // Cámara: seguimiento, FOV dinámico y vibración por velocidad
  const t = Math.min(1, r.speed/Math.max(1,r.maxSpd));
  const fov = CFG.fovDinamico ? CFG.fovBase + CFG.fovVelocidad*t : CFG.fovBase;
  if(Math.abs(cam.fov-fov) > .01){ cam.fov = fov; cam.updateProjectionMatrix(); }

  const camX = x*.6, camY = 4.6, camZ = 9.5;
  cam.position.set(camX, camY, camZ);
  cam.lookAt(x*.75, .8, -7);

  if(CFG.vibracion > 0 && r.speed > CFG.vibracionDesde){
    const f = (r.speed - CFG.vibracionDesde) / Math.max(1, r.maxSpd - CFG.vibracionDesde);
    const amp = CFG.vibracion * f * .16;
    cam.position.x += (Math.random()-.5)*amp;
    cam.position.y += (Math.random()-.5)*amp*.8;
    cam.rotation.z += (Math.random()-.5)*amp*.03;
  }

  ren.render(esc, cam);
};

// API pública para los módulos de mundo abierto (no altera el modo carrera)
window.SM3D = {
  T, CFG, ENV, NEON, HALO, ES_MOVIL,
  carro, mat, pinturaHD, vidrioHD, negroHD, farosCobra,
  caja, sombras, lucesJugador, sincronizar,
  renderer: ren, escena: esc, camara: cam, render: (c)=>ren.render(esc,c),
  // llamado cuando model.js termina de cargar en segundo plano
  cargarModelo: (id)=>{ const ok = registrarModelo(id); if(ok) construirGeosModelo(id); return ok; },
  modeloListo: (id)=>modeloListo(id),
  cocheModelo: (id)=>MODELOS[id] ? Object.assign({}, MODELOS[id].coche) : null,
  // compatibilidad con los nombres anteriores
  cargarAventador: ()=>{ const ok = registrarModelo('aventador'); if(ok) construirGeosModelo('aventador'); return ok; },
  hayAventador: ()=>modeloListo('aventador')
};

updateMenu();
})();
