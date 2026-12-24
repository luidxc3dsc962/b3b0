/* STREET MACHINE HD — visor 3D del garaje
   Selector de cámara para ver el coche (y el Aventador) desde cerca.
   Renderiza solo cuando hace falta, para no gastar GPU en equipos modestos. */
(function(){
  const T = window.THREE;
  const cv = document.getElementById('garage3d');
  if(!cv || !T || !window.SM3D) return;

  let ren = null, esc = null, cam = null, coche = null;
  let modo = 'completa', yaw = 0, claveActual = '', usandoModelo = false;
  let arrastrando = false, ultimoX = 0;

  function iniciar(){
    if(ren) return true;
    try{
      ren = new T.WebGLRenderer({canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power'});
      ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      ren.toneMapping = T.ACESFilmicToneMapping;
      ren.toneMappingExposure = 1.06;
      if(T.sRGBEncoding !== undefined) ren.outputEncoding = T.sRGBEncoding;
    }catch(e){
      ren = null;
      cv.style.display = 'none';
      return false;
    }
    esc = new T.Scene();
    if(SM3D.ENV) esc.environment = SM3D.ENV;
    esc.add(new T.HemisphereLight('#d6dcff', '#2a1830', 1.05));

    const principal = new T.DirectionalLight('#fff6ea', 1.4);
    principal.position.set(4, 7, -5);
    esc.add(principal);

    const neonA = new T.DirectionalLight('#ff2fa0', .9);
    neonA.position.set(-6, 3, 4);
    esc.add(neonA);

    const neonB = new T.DirectionalLight('#22e6ff', .8);
    neonB.position.set(5, 3, 6);
    esc.add(neonB);

    cam = new T.PerspectiveCamera(38, cv.width / cv.height, .1, 200);
    return true;
  }

  function limpiar(){
    if(!coche) return;
    esc.remove(coche);
    coche.traverse(o=>{
      if(o.geometry) o.geometry.dispose();
      if(o.material && o.material.dispose) o.material.dispose();
    });
    coche = null;
  }

  function encuadrar(){
    if(!coche || !cam) return;
    coche.rotation.set(0, yaw, 0);
    const caja = new T.Box3().setFromObject(coche);
    const centro = caja.getCenter(new T.Vector3());
    const tam = caja.getSize(new T.Vector3());
    const r = Math.max(tam.x, tam.y, tam.z) || 3;

    const vistas = {
      completa: {p: [r*1.12, tam.y*.85, -r*1.12], fov: 38, look: [0, 0, 0]},
      frente:   {p: [0, tam.y*.55, -r*1.22], fov: 32, look: [0, 0, 0]},
      lateral:  {p: [r*1.2, tam.y*.5, 0], fov: 34, look: [0, 0, 0]},
      trasera:  {p: [0, tam.y*.6, r*1.22], fov: 33, look: [0, 0, 0]},
      rueda:    {p: [r*.66, tam.y*.34, -r*.72], fov: 32, look: [tam.x*.24, -tam.y*.2, -tam.z*.24]},
      aerea:    {p: [0, r*1.55, -r*.3], fov: 40, look: [0, 0, 0]}
    };
    const v = vistas[modo] || vistas.completa;

    const ca = Math.cos(yaw), sa = Math.sin(yaw);
    const px = v.p[0]*ca - v.p[2]*sa;
    const pz = v.p[0]*sa + v.p[2]*ca;
    cam.position.set(centro.x + px, centro.y + v.p[1], centro.z + pz);
    cam.fov = v.fov;
    cam.updateProjectionMatrix();
    cam.lookAt(centro.x + v.look[0], centro.y + v.look[1], centro.z + v.look[2]);
  }

  function pintar(){
    if(!ren || !esc || !cam) return;
    ren.render(esc, cam);
  }

  function actualizar(v, cu){
    if(!v || !cu) return;
    if(!iniciar()) return;
    const modeloAhora = !!(SM3D.hayAventador && SM3D.hayAventador());
    const clave = v.shape + '|' + cu.color + '|' + cu.wheel + '|' + cu.spoiler;
    if(coche && clave === claveActual && modeloAhora === usandoModelo){ pintar(); return; }
    limpiar();
    try{
      coche = SM3D.carro(v.shape, cu.color, cu.wheel, cu.spoiler);
    }catch(e){ coche = null; return; }
    coche.scale.setScalar(.92);
    esc.add(coche);
    claveActual = clave;
    usandoModelo = modeloAhora;
    encuadrar();
    pintar();
  }

  document.querySelectorAll('#camGaraje button').forEach(b=>{
    b.addEventListener('click', ()=>{
      modo = b.dataset.cam || 'completa';
      document.querySelectorAll('#camGaraje button').forEach(o=>o.classList.toggle('active', o === b));
      encuadrar();
      pintar();
    });
  });

  cv.addEventListener('pointerdown', e=>{
    arrastrando = true; ultimoX = e.clientX;
    if(cv.setPointerCapture) cv.setPointerCapture(e.pointerId);
  });
  cv.addEventListener('pointermove', e=>{
    if(!arrastrando) return;
    const dx = e.clientX - ultimoX;
    if(!dx) return;
    ultimoX = e.clientX;
    yaw += dx * .012;
    encuadrar();
    pintar();
  });
  const soltar = ()=>{ arrastrando = false; };
  cv.addEventListener('pointerup', soltar);
  cv.addEventListener('pointercancel', soltar);
  cv.addEventListener('pointerleave', soltar);

  window.Garaje3D = {
    actualizar: actualizar,
    modo: m=>{ modo = m; encuadrar(); pintar(); },
    visible: ()=>{ if(coche){ encuadrar(); pintar(); } },
    estado: ()=>({listo: !!ren, modo, clave: claveActual, modelo: usandoModelo})
  };
})();
