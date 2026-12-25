/* STREET MACHINE HD — MODO HISTORIA
   Seis pilotos nuevos con su ficha y tres misiones propias cada uno.
   Las misiones se cumplen con el progreso real de la partida (carreras ganadas,
   distancia recorrida, velocidad máxima, coches comprados y récords del Cobra
   y del Aventador) y pagan monedas al completarse. */
(function(){
  const CLAVE = 'sm_historia';

  // ---------- avatares dibujados (SVG) para los pilotos nuevos ----------
  function avatar(nombre, color, ini){
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="320" viewBox="0 0 240 320">
      <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="#050818"/>
      </linearGradient></defs>
      <rect width="240" height="320" fill="url(#g)"/>
      <circle cx="120" cy="128" r="52" fill="rgba(0,0,0,.35)"/>
      <text x="120" y="150" font-family="Segoe UI,Arial" font-size="56" font-weight="700" fill="#fff" text-anchor="middle">${ini}</text>
      <rect y="232" width="240" height="88" fill="rgba(0,0,0,.55)"/>
      <text x="120" y="268" font-family="Segoe UI,Arial" font-size="22" font-weight="700" fill="#fff" text-anchor="middle">${nombre}</text>
      <text x="120" y="296" font-family="Segoe UI,Arial" font-size="14" fill="${color}" text-anchor="middle">NEXT GEN</text>
    </svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  // ---------- los seis pilotos nuevos y sus misiones ----------
  const PILOTOS = [
    {
      nombre:'Kaira', titulo:'La hacker del asfalto.', color:'#00e5ff',
      historia:'Programaba centralitas antes de tener licencia. Ahora ajusta motores con el portátil en el asiento del copiloto.',
      objetivo:'Demostrar que el código también corre a 250.',
      misiones:[
        {text:'Gana 2 carreras con cualquier coche', stat:'wins', target:2, reward:800},
        {text:'Alcanza 220 km/h', stat:'maxSpeed', target:220, reward:1000},
        {text:'Recorre 4.000 m en total', stat:'totalDist', target:4000, reward:1500}
      ]
    },
    {
      nombre:'Mateo', titulo:'El mecánico del Bronx.', color:'#ff8a00',
      historia:'Levantó su taller con dos llaves y una radio vieja. Conoce cada motor de la ciudad por su sonido.',
      objetivo:'Tener su propio garaje con varios coches.',
      misiones:[
        {text:'Ten 2 coches en el garaje', stat:'owned', target:2, reward:700},
        {text:'Alcanza 250 km/h', stat:'maxSpeed', target:250, reward:1200},
        {text:'Gana 6 carreras', stat:'wins', target:6, reward:2000}
      ]
    },
    {
      nombre:'Nadia', titulo:'La reina de la noche.', color:'#a855ff',
      historia:'Solo compite cuando el sol se va. Dice que de día la ciudad no tiene secretos que valgan.',
      objetivo:'Dominar las calles cuando todos duermen.',
      misiones:[
        {text:'Recorre 2.500 m en total', stat:'totalDist', target:2500, reward:700},
        {text:'Gana 3 carreras', stat:'wins', target:3, reward:1100},
        {text:'Alcanza 240 km/h', stat:'maxSpeed', target:240, reward:1300}
      ]
    },
    {
      nombre:'Iván', titulo:'El ex patrullero.', color:'#3ddc84',
      historia:'Dejó el uniforme porque las reglas no siempre van con la justicia. Ahora mide su Temple en el mapa infinito.',
      objetivo:'Recorrer la ciudad entera sin pedir permiso.',
      misiones:[
        {text:'Recorre 6.000 m en total', stat:'totalDist', target:6000, reward:1400},
        {text:'Gana 5 carreras', stat:'wins', target:5, reward:1600},
        {text:'Alcanza 260 km/h', stat:'maxSpeed', target:260, reward:1800}
      ]
    },
    {
      nombre:'Zoe', titulo:'La streamer del volante.', color:'#ff2fb4',
      historia:'Empezó grabando derrapes con el móvil pegado al salpicadero. Hoy la siguen miles en cada carrera.',
      objetivo:'Llenar el chat de victorias.',
      misiones:[
        {text:'Gana 1 carrera', stat:'wins', target:1, reward:600},
        {text:'Recorre 3.000 m en total', stat:'totalDist', target:3000, reward:900},
        {text:'Gana 8 carreras', stat:'wins', target:8, reward:2400}
      ]
    },
    {
      nombre:'Kiko', titulo:'El Bandido.', color:'#2196ff', grupo:'NYC Zero Paz Bosses',
      historia:'Un joven del Bronx con un pasado duro. Ahora busca respeto en la calle.',
      objetivo:'Dominar el barrio.',
      misiones:[
        {text:'Gana 4 carreras y demuestra quién manda en el barrio', stat:'wins', target:4, reward:1200}
      ]
    },
    {
      nombre:'Valentina', titulo:'La Salvaje.', color:'#ff2b2b', grupo:'NYC Zero Paz Bosses',
      historia:'Una chica sin miedo que impone respeto con su actitud.',
      objetivo:'Ser la más temida.',
      misiones:[
        {text:'Llega a 230 km/h sin soltar el acelerador', stat:'maxSpeed', target:230, reward:1200}
      ]
    },
    {
      nombre:'Dreyy', titulo:'El Real.', color:'#2196ff', grupo:'NYC Zero Paz Bosses',
      historia:'Un callejero de Brooklyn que nunca se rinde y siempre busca avanzar.',
      objetivo:'Tener el control.',
      misiones:[
        {text:'Recorre 5.000 m por la ciudad', stat:'totalDist', target:5000, reward:1300}
      ]
    },
    {
      nombre:'Maya', titulo:'La Diamante.', color:'#a83cff', grupo:'NYC Zero Paz Bosses',
      historia:'Una reina del Bronx que brilla por su belleza y su inteligencia.',
      objetivo:'Conquistar la ciudad.',
      misiones:[
        {text:'Ten 3 coches en tu garaje', stat:'owned', target:3, reward:1400}
      ]
    },
    {
      nombre:'Tymmy', titulo:'El Discípulo.', color:'#22e03a', grupo:'NYC Zero Paz Bosses',
      historia:'Un chico con grandes sueños que quiere salir de la pobreza.',
      objetivo:'Lograr el éxito.',
      misiones:[
        {text:'Gana 7 carreras desde abajo', stat:'wins', target:7, reward:1600}
      ]
    },
    {
      nombre:'Zayden', titulo:'El Misterioso.', color:'#ffc400', grupo:'NYC Zero Paz Bosses',
      historia:'Nadie sabe su pasado, solo que corre por respeto y libertad.',
      objetivo:'Ser leyenda.',
      misiones:[
        {text:'Llega a 270 km/h para que nadie te vea venir', stat:'maxSpeed', target:270, reward:1800}
      ]
    },
    {
      nombre:'Ashley', titulo:'La Encantadora.', color:'#ffc400', grupo:'NYC Zero Paz Bosses',
      historia:'Una chica inteligente que usa su encanto para llegar lejos.',
      objetivo:'Construir su futuro.',
      misiones:[
        {text:'Recorre 7.500 m en total', stat:'totalDist', target:7500, reward:1900}
      ]
    },
    {
      nombre:'Dani', titulo:'El Fenómeno.', color:'#ff2b2b', grupo:'NYC Zero Paz Bosses',
      historia:'Un joven con talento, que quiere ser el mejor en las calles.',
      objetivo:'Ganar todo.',
      misiones:[
        {text:'Gana 10 carreras y confirma el fenómeno', stat:'wins', target:10, reward:2200}
      ]
    },
    {
      nombre:'Toni', titulo:'El Sicario.', color:'#a83cff', grupo:'NYC Zero Paz Bosses',
      historia:'Un hombre frío y calculador, siempre un paso adelante.',
      objetivo:'Controlar el juego.',
      misiones:[
        {text:'Pon el AVENTADOR a 300 km/h en la ciudad', stat:'aventadorVel', target:300, reward:2400}
      ]
    },
    {
      nombre:'Ryder', titulo:'El Velocista.', color:'#22e03a', grupo:'NYC Zero Paz Bosses',
      historia:'Un piloto nato que nació para correr y ganar.',
      objetivo:'Ser el más rápido.',
      misiones:[
        {text:'Pon el MUSTANG COBRA R a 290 km/h en la ciudad', stat:'cobraVel', target:290, reward:2500}
      ]
    },
    {
      nombre:'Rocco', titulo:'El veterano del Cobra.', color:'#ffd400',
      historia:'Corrió con el Mustang Cobra R cuando nadie apostaba por él. Guarda las llaves como si fueran una reliquia.',
      objetivo:'Volver a poner el Cobra en lo más alto.',
      misiones:[
        {text:'Pon el MUSTANG COBRA R a 250 km/h en la ciudad', stat:'cobraVel', target:250, reward:1500},
        {text:'Pon el MUSTANG COBRA R a 290 km/h en la ciudad', stat:'cobraVel', target:290, reward:2500},
        {text:'Gana 12 carreras', stat:'wins', target:12, reward:3000}
      ]
    }
  ];

  // ---------- estilos ----------
  const css = document.createElement('style');
  css.textContent = `
  #historia .hist-intro{max-width:760px;margin:0 auto 14px;text-align:center;color:#9fb3d9;line-height:1.45}
  .hist-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:14px;width:100%;max-width:1040px;margin:0 auto}
  .hist-card{background:#0a1030;border:2px solid #1e2a55;border-radius:12px;padding:12px;display:flex;gap:12px;align-items:flex-start}
  .hist-card.activo{border-color:#22e03a;box-shadow:0 0 16px rgba(34,224,58,.25)}
  .hist-card img{width:92px;border-radius:8px;flex:0 0 auto}
  .hist-body{flex:1;min-width:0}
  .hist-body h3{margin:0;font-size:1.05em;color:#fff}
  .hist-body em{color:#8fd4ff;font-size:.85em;display:block;margin-bottom:6px}
  .hist-body p{margin:0 0 8px;font-size:.82em;color:#b9c6e0;line-height:1.4}
  .hist-mision{background:rgba(255,255,255,.04);border-left:3px solid #2b3a66;border-radius:5px;padding:6px 8px;margin:5px 0;font-size:.8em}
  .hist-mision.done{border-color:#22e03a;opacity:.8}
  .hist-mision.locked{opacity:.5}
  .hist-mision.curso{border-color:#ffd400}
  .hist-mision b{display:block;font-weight:600;margin-bottom:4px;color:#e7eeff}
  .hist-bar{height:6px;background:#26304d;border-radius:4px;overflow:hidden;margin:4px 0 3px}
  .hist-bar i{display:block;height:100%;background:linear-gradient(90deg,#00ffff,#22e03a)}
  .hist-meta{display:flex;justify-content:space-between;color:#93a3c4;font-size:.95em}
  .hist-pago{color:#ffd400;font-weight:700}
  .hist-total{margin-top:10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  .hist-tag{background:#14224a;border:1px solid #2b3a66;border-radius:20px;padding:3px 10px;font-size:.75em;color:#9fd0ff}
  .hist-progreso{max-width:760px;margin:0 auto 16px;background:#0a1030;border:1px solid #1e2a55;border-radius:10px;padding:10px 14px;text-align:center;font-size:.86em;color:#b9c6e0}
  .hist-progreso b{color:#22e03a}
  .hist-progreso .hist-bar{height:9px;margin:8px 0 4px}
  @media(max-width:520px){.hist-card{flex-direction:row}.hist-card img{width:74px}.hist-grid{grid-template-columns:1fr}}
  `;
  document.head.appendChild(css);

  // ---------- estado de las misiones ----------
  let guardado = {done:[]};
  try{ const g = JSON.parse(localStorage.getItem(CLAVE)); if(g && Array.isArray(g.done)) guardado = g; }catch(e){}
  const clave = (piloto, i)=>piloto + '|' + i;
  const hecha = (piloto,i)=>guardado.done.includes(clave(piloto,i));
  function guardar(){ try{ localStorage.setItem(CLAVE, JSON.stringify(guardado)); }catch(e){} }

  function valor(stat){
    if(typeof state === 'undefined' || !state) return 0;
    if(stat === 'owned') return (state.owned || []).length;
    const v = state[stat];
    return typeof v === 'number' ? v : 0;
  }
  function desbloqueada(p, i){
    return i === 0 || hecha(p.nombre, i-1);
  }

  // ---------- completar misiones con el progreso real ----------
  function revisar(){
    let cambio = false;
    PILOTOS.forEach(p=>{
      p.misiones.forEach((m,i)=>{
        if(hecha(p.nombre,i) || !desbloqueada(p,i)) return;
        if(valor(m.stat) >= m.target){
          guardado.done.push(clave(p.nombre,i));
          cambio = true;
          try{
            if(typeof state !== 'undefined' && state){
              state.money += m.reward;
              if(typeof save === 'function') save();
            }
            if(typeof toast === 'function') toast(`🎬 Misión de ${p.nombre} completada: +${m.reward}💰`);
            if(typeof updateMenu === 'function') updateMenu();
          }catch(e){}
        }
      });
    });
    if(cambio){ guardar(); if(esVisible()) renderHistoria(); }
  }

  function imgDe(p){
    const lista = window.PERSONAJES || [];
    const m = lista.find(q=>q.nombre === p.nombre);
    return (m && m.img) ? m.img : p.img;
  }

  function esVisible(){
    const s = document.getElementById('historia');
    return !!(s && s.classList.contains('active'));
  }

  // ---------- pantalla del modo historia ----------
  function renderHistoria(){
    const cont = document.getElementById('historiaBody');
    if(!cont) return;
    const totalM = PILOTOS.reduce((a,p)=>a + p.misiones.length, 0);
    const hechasM = PILOTOS.reduce((a,p)=>a + p.misiones.filter((m,i)=>hecha(p.nombre,i)).length, 0);
    const pctM = totalM ? Math.round(hechasM / totalM * 100) : 0;
    const resumen = `<div class="hist-progreso">Progreso del modo historia: <b>${hechasM} de ${totalM}</b> misiones (${pctM}%)
      <div class="hist-bar"><i style="width:${pctM}%"></i></div></div>`;
    cont.innerHTML = resumen + PILOTOS.map(p=>{
      const total = p.misiones.length;
      const listas = p.misiones.filter((m,i)=>hecha(p.nombre,i)).length;
      const misiones = p.misiones.map((m,i)=>{
        const ok = hecha(p.nombre,i), abierta = desbloqueada(p,i);
        const n = Math.min(m.target, valor(m.stat));
        const pct = m.target ? Math.min(100, n/m.target*100) : 0;
        const estado = ok ? 'done' : (abierta ? 'curso' : 'locked');
        const icono = ok ? '✅' : (abierta ? '▶' : '🔒');
        return `<div class="hist-mision ${estado}">
          <b>${icono} ${m.text}</b>
          <div class="hist-bar"><i style="width:${pct}%"></i></div>
          <div class="hist-meta"><span>${n} / ${m.target}</span><span class="hist-pago">${ok?'✓ cobrado':'💰 '+m.reward}</span></div>
        </div>`;
      }).join('');
      const activo = listas < total ? ' activo' : '';
      const etiquetaGrupo = p.grupo ? `<span class="hist-tag">👥 ${p.grupo}</span>` : '';
      return `<div class="hist-card${activo}">
        <img src="${imgDe(p)}" alt="${p.nombre}">
        <div class="hist-body">
          <h3>${p.nombre}</h3><em>${p.titulo}</em>
          <p>${p.historia}</p>
          <div class="hist-total">${etiquetaGrupo}<span class="hist-tag">🎯 ${p.objetivo}</span><span class="hist-tag">${listas}/${total} misiones</span></div>
          ${misiones}
        </div>
      </div>`;
    }).join('');
  }

  // ---------- sumar los pilotos nuevos al selector de personajes ----------
  function sumarAlSelector(){
    const lista = window.PERSONAJES;
    if(!Array.isArray(lista)) return;
    PILOTOS.forEach(p=>{
      if(lista.some(q=>q.nombre === p.nombre)) return;
      lista.push({
        nombre: p.nombre,
        titulo: p.titulo,
        historia: p.historia,
        objetivo: p.objetivo,
        color: p.color,
        img: avatar(p.nombre, p.color, p.nombre[0])
      });
    });
    // si la partida guardada ya tenía elegido un piloto nuevo, se respeta
    try{
      const elegido = localStorage.getItem('sm_personaje');
      const encontrado = lista.find(q=>q.nombre === elegido);
      if(encontrado) window.personajeActual = encontrado;
    }catch(e){}
    if(typeof window.actualizarPJ === 'function'){ try{ window.actualizarPJ(); }catch(e){} }
  }

  // los avatares se calculan una sola vez por piloto
  PILOTOS.forEach(p=>{ p.img = avatar(p.nombre, p.color, p.nombre[0]); });

  window.renderHistoria = renderHistoria;
  window.Historia = {render: renderHistoria, revisar: revisar, pilotos: PILOTOS};

  function arrancar(){
    sumarAlSelector();
    renderHistoria();
    revisar();
    // el paquete de personajes se carga aparte: cuando llega, se suman y se repinta
    window.addEventListener('personajes-listo', ()=>{ sumarAlSelector(); if(esVisible()) renderHistoria(); });
    // el progreso se revisa cada pocos segundos y al volver al menú
    setInterval(revisar, 2500);
    document.addEventListener('click', e=>{
      const b = e.target.closest ? e.target.closest('.menu-card') : null;
      if(b && /HISTORIA/.test(b.textContent)){
        // los pilotos de NYC llegan con el paquete de personajes: se pide al abrir la historia
        if(!window.PERSONAJES && window.cargarPersonajes) window.cargarPersonajes().catch(()=>{});
        setTimeout(()=>{ revisar(); renderHistoria(); }, 60);
      }
    });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
  else arrancar();
})();
