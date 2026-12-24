/* STREET MACHINE HD — sonido real del motor del Aventador
   Usa sonidos/aventador.mp3 en bucle y modula tono y volumen según velocidad y acelerador. */
(function(){
  const RUTA = 'sonidos/aventador.mp3';
  const M = {
    audio: null,
    activo: false,
    disponible: true,
    silencio: false,
    silencioForzado: false,
    error: null
  };

  function crear(){
    if(M.audio) return M.audio;
    let a;
    try{ a = new Audio(); }catch(e){ M.disponible = false; M.error = 'sin audio'; return null; }
    a.src = RUTA;
    a.loop = true;
    a.preload = 'auto';
    a.volume = 0;
    // el tono debe subir con las revoluciones, no solo la velocidad
    try{ a.preservesPitch = false; }catch(e){}
    if('mozPreservesPitch' in a) a.mozPreservesPitch = false;
    if('webkitPreservesPitch' in a) a.webkitPreservesPitch = false;
    a.addEventListener('error', ()=>{ M.disponible = false; M.error = 'no se pudo cargar ' + RUTA; M.activo = false; });
    M.audio = a;
    return a;
  }

  M.iniciar = function(){
    if(M.silencio || M.silencioForzado || !M.disponible) return false;
    const a = crear();
    if(!a) return false;
    if(M.activo) return true;
    M.activo = true;
    try{
      const p = a.play();
      if(p && p.catch) p.catch(()=>{ M.activo = false; });
    }catch(e){ M.activo = false; }
    return true;
  };

  M.actualizar = function(kmh, gas){
    if(!M.audio || !M.activo || M.silencio) return;
    const v = Math.max(0, Math.min(1, (kmh || 0) / 260));
    const rate = .78 + v * 1.05 + (gas ? .05 : 0);
    try{
      M.audio.playbackRate = Math.max(.5, Math.min(2, rate));
      M.audio.volume = Math.min(.62, .1 + v * .3 + (gas ? .08 : 0));
    }catch(e){}
  };

  M.detener = function(){
    M.activo = false;
    if(M.audio){
      try{ M.audio.pause(); M.audio.volume = 0; }catch(e){}
    }
  };

  M.silenciar = function(v){
    M.silencio = !!v;
    if(M.silencio) M.detener();
  };

  M.estado = function(){
    return {
      activo: M.activo,
      disponible: M.disponible,
      volumen: M.audio ? M.audio.volume : 0,
      rate: M.audio ? M.audio.playbackRate : 0,
      listo: !!(M.audio && M.audio.readyState >= 2),
      error: M.error
    };
  };

  window.MotorAventador = M;
})();
