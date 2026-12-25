/* STREET MACHINE HD — MODO HISTORIA
   Los veinte pilotos del juego, agrupados por equipo, con una misión propia cada uno.
   Las misiones se cumplen con el progreso real de la partida (carreras ganadas,
   distancia recorrida, velocidad máxima, coches comprados y récords del Cobra
   y del Aventador) y pagan monedas al completarse. */
(function(){
  const CLAVE = 'sm_historia';
  const GRUPOS = ['The Bronx Boys', 'NYC Zero Paz Bosses'];
  function tituloGrupo(g){
    return g === 'The Bronx Boys' ? 'THE BRONX BOYS'
      : g === 'NYC Zero Paz Bosses' ? 'NYC ZERO PAZ BOSSES'
      : String(g).toUpperCase();
  }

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
      nombre:'Derek', titulo:'El piloto callejero.', color:'#2196ff', grupo:'The Bronx Boys',
      historia:'Creció entre los talleres de Nueva York. Tras perder un campeonato, promete regresar y ser el mejor.',
      objetivo:'Ganar el campeonato.',
      misiones:[
        {text:'Gana 4 carreras', stat:'wins', target:4, reward:1200}
      ]
    },
    {
      nombre:'Maria', titulo:'La reina de las calles.', color:'#ff2b2b', grupo:'The Bronx Boys',
      historia:'Empezó con autos prestados y nadie creía en ella. Ahora quiere demostrar su talento.',
      objetivo:'Ser la primera campeona.',
      misiones:[
        {text:'Alcanza 230 km/h', stat:'maxSpeed', target:230, reward:1200}
      ]
    },
    {
      nombre:'Carlos', titulo:'El más rápido.', color:'#2196ff', grupo:'The Bronx Boys',
      historia:'Su velocidad lo hizo leyenda, pero su orgullo lo mete en problemas.',
      objetivo:'Romper el récord.',
      misiones:[
        {text:'Recorre 5.000 m en total', stat:'totalDist', target:5000, reward:1300}
      ]
    },
    {
      nombre:'Sophia', titulo:'La experta en autos.', color:'#a83cff', grupo:'The Bronx Boys',
      historia:'Una genio de los motores que sueña con crear el auto perfecto.',
      objetivo:'Construir el mejor auto.',
      misiones:[
        {text:'Ten 2 coches en el garaje', stat:'owned', target:2, reward:1300}
      ]
    },
    {
      nombre:'Jack', titulo:'El mecánico.', color:'#22e03a', grupo:'The Bronx Boys',
      historia:'Dejó las carreras tras una tragedia, ahora prepara coches para volver a la cima.',
      objetivo:'Recuperar su honor.',
      misiones:[
        {text:'Gana 6 carreras', stat:'wins', target:6, reward:1400}
      ]
    },
    {
      nombre:'Tony', titulo:'El jefe.', color:'#ffc400', grupo:'The Bronx Boys',
      historia:'Un empresario poderoso que controla la ciudad. Busca el próximo campeón.',
      objetivo:'Controlar el torneo.',
      misiones:[
        {text:'Alcanza 250 km/h', stat:'maxSpeed', target:250, reward:1400}
      ]
    },
    {
      nombre:'Lucas', titulo:'El rebelde.', color:'#ff2b2b', grupo:'The Bronx Boys',
      historia:'Un chico sin reglas que quiere demostrar que nadie lo detiene.',
      objetivo:'Triunfar por su cuenta.',
      misiones:[
        {text:'Recorre 7.000 m en total', stat:'totalDist', target:7000, reward:1500}
      ]
    },
    {
      nombre:'Rachel', titulo:'La conductora.', color:'#ff2fb4', grupo:'The Bronx Boys',
      historia:'Llegó a Nueva York buscando una nueva oportunidad y se convirtió en leyenda.',
      objetivo:'Ganar todo.',
      misiones:[
        {text:'Pon el AVENTADOR a 290 km/h', stat:'aventadorVel', target:290, reward:1500}
      ]
    },
    {
      nombre:'Lucia', titulo:'La intrépida.', color:'#a83cff', grupo:'The Bronx Boys',
      historia:'Nació en el Bronx y busca el secreto de su hermano desaparecido.',
      objetivo:'Descubrir la verdad.',
      misiones:[
        {text:'Gana 9 carreras', stat:'wins', target:9, reward:1600}
      ]
    },
    {
      nombre:'BX_Luis', titulo:'El M.', color:'#22e03a', grupo:'The Bronx Boys',
      historia:'Crecido en Dominicana, llegó al Bronx con sueños grandes y mentalidad de progreso.',
      objetivo:'Hacer historia.',
      misiones:[
        {text:'Pon el MUSTANG COBRA R a 280 km/h', stat:'cobraVel', target:280, reward:1800}
      ]
    },
    {
      nombre:'Kiko', titulo:'El Bandido.', color:'#2196ff', grupo:'NYC Zero Paz Bosses',
      historia:'Un joven del Bronx con un pasado duro. Ahora busca respeto en la calle.',
      objetivo:'Dominar el barrio.',
      misiones:[
        {text:'Gana 4 carreras y demuestra quién manda en el barrio', stat:'wins', target:4, reward:1200},
        {text:'Gana 12 carreras', stat:'wins', target:12, reward:3000}
      ]
    },
    {
      nombre:'Valentina', titulo:'La Salvaje.', color:'#ff2b2b', grupo:'NYC Zero Paz Bosses',
      historia:'Una chica sin miedo que impone respeto con su actitud.',
      objetivo:'Ser la más temida.',
      misiones:[
        {text:'Llega a 230 km/h sin soltar el acelerador', stat:'maxSpeed', target:230, reward:1200},
        {text:'Alcanza 250 km/h', stat:'maxSpeed', target:250, reward:3000}
      ]
    },
    {
      nombre:'Dreyy', titulo:'El Real.', color:'#2196ff', grupo:'NYC Zero Paz Bosses',
      historia:'Un callejero de Brooklyn que nunca se rinde y siempre busca avanzar.',
      objetivo:'Tener el control.',
      misiones:[
        {text:'Recorre 5.000 m por la ciudad', stat:'totalDist', target:5000, reward:1300},
        {text:'Recorre 15.000 m en total', stat:'totalDist', target:15000, reward:3200}
      ]
    },
    {
      nombre:'Maya', titulo:'La Diamante.', color:'#a83cff', grupo:'NYC Zero Paz Bosses',
      historia:'Una reina del Bronx que brilla por su belleza y su inteligencia.',
      objetivo:'Conquistar la ciudad.',
      misiones:[
        {text:'Ten 3 coches en tu garaje', stat:'owned', target:3, reward:1400},
        {text:'Ten 5 coches en el garaje', stat:'owned', target:5, reward:3200}
      ]
    },
    {
      nombre:'Tymmy', titulo:'El Discípulo.', color:'#22e03a', grupo:'NYC Zero Paz Bosses',
      historia:'Un chico con grandes sueños que quiere salir de la pobreza.',
      objetivo:'Lograr el éxito.',
      misiones:[
        {text:'Gana 7 carreras desde abajo', stat:'wins', target:7, reward:1600},
        {text:'Gana 15 carreras', stat:'wins', target:15, reward:3400}
      ]
    },
    {
      nombre:'Zayden', titulo:'El Misterioso.', color:'#ffc400', grupo:'NYC Zero Paz Bosses',
      historia:'Nadie sabe su pasado, solo que corre por respeto y libertad.',
      objetivo:'Ser leyenda.',
      misiones:[
        {text:'Llega a 270 km/h para que nadie te vea venir', stat:'maxSpeed', target:270, reward:1800},
        {text:'Alcanza 300 km/h', stat:'maxSpeed', target:300, reward:3400}
      ]
    },
    {
      nombre:'Ashley', titulo:'La Encantadora.', color:'#ffc400', grupo:'NYC Zero Paz Bosses',
      historia:'Una chica inteligente que usa su encanto para llegar lejos.',
      objetivo:'Construir su futuro.',
      misiones:[
        {text:'Recorre 7.500 m en total', stat:'totalDist', target:7500, reward:1900},
        {text:'Recorre 20.000 m en total', stat:'totalDist', target:20000, reward:3600}
      ]
    },
    {
      nombre:'Dani', titulo:'El Fenómeno.', color:'#ff2b2b', grupo:'NYC Zero Paz Bosses',
      historia:'Un joven con talento, que quiere ser el mejor en las calles.',
      objetivo:'Ganar todo.',
      misiones:[
        {text:'Gana 10 carreras y confirma el fenómeno', stat:'wins', target:10, reward:2200},
        {text:'Gana 20 carreras', stat:'wins', target:20, reward:3600}
      ]
    },
    {
      nombre:'Toni', titulo:'El Sicario.', color:'#a83cff', grupo:'NYC Zero Paz Bosses',
      historia:'Un hombre frío y calculador, siempre un paso adelante.',
      objetivo:'Controlar el juego.',
      misiones:[
        {text:'Pon el AVENTADOR a 300 km/h en la ciudad', stat:'aventadorVel', target:300, reward:2400},
        {text:'Ten 7 coches en el garaje', stat:'owned', target:7, reward:3800}
      ]
    },
    {
      nombre:'Ryder', titulo:'El Velocista.', color:'#22e03a', grupo:'NYC Zero Paz Bosses',
      historia:'Un piloto nato que nació para correr y ganar.',
      objetivo:'Ser el más rápido.',
      misiones:[
        {text:'Pon el MUSTANG COBRA R a 290 km/h en la ciudad', stat:'cobraVel', target:290, reward:2500},
        {text:'Recorre 25.000 m en total', stat:'totalDist', target:25000, reward:4000}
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
  .hist-grupo-fila{margin-top:10px;text-align:left}
  .hist-grupo-fila .hist-bar{height:7px;margin:3px 0 0}
  .hist-grupo-titulo{display:flex;justify-content:space-between;gap:10px;font-size:.92em;color:#9fd0ff;letter-spacing:1px}
  .hist-grupo-titulo b{color:#e7eeff;letter-spacing:0}
  .hist-grupo-head{grid-column:1/-1;display:flex;justify-content:space-between;align-items:baseline;max-width:1040px;margin:10px auto 0;color:#8fd4ff;letter-spacing:2px;font-size:.92em;border-bottom:1px solid #1b2b52;padding-bottom:5px}
  .hist-grupo-head span{color:#5f7398;letter-spacing:0;font-size:.85em}
  .hist-grupo-head em{margin-left:8px;padding:1px 8px;border-radius:20px;background:#14224a;border:1px solid #2b3a66;color:#ffd400;font-style:normal;font-size:.72em;letter-spacing:1px}
  .hist-pilotos{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px;max-width:1040px;margin:8px auto 2px}
  .hist-chip{background:#0d1733;border:1px solid #24315c;border-radius:20px;padding:3px 10px;font-size:.76em;color:#b9c6e0}
  .hist-chip b{color:#8fd4ff;font-weight:700}
  .hist-chip.done{border-color:#22e03a;color:#d6ffe2}
  .hist-chip.done b{color:#22e03a}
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
    // progreso desglosado por equipo
    const filasGrupo = GRUPOS.map(g=>{
      const ps = PILOTOS.filter(p=>(p.grupo||'') === g);
      const tot = ps.reduce((a,p)=>a + p.misiones.length, 0);
      const hec = ps.reduce((a,p)=>a + p.misiones.filter((m,i)=>hecha(p.nombre,i)).length, 0);
      const pct = tot ? Math.round(hec/tot*100) : 0;
      return `<div class="hist-grupo-fila">
        <div class="hist-grupo-titulo"><span>${tituloGrupo(g)}</span><b>${hec} de ${tot}</b></div>
        <div class="hist-bar"><i style="width:${pct}%"></i></div>
      </div>`;
    }).join('');
    const resumen = `<div class="hist-progreso">Progreso del modo historia: <b>${hechasM} de ${totalM}</b> misiones (${pctM}%)
      <div class="hist-bar"><i style="width:${pctM}%"></i></div>${filasGrupo}</div>`;
    const tarjetas = PILOTOS.map(p=>{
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
    });
    // se agrupan las fichas por equipo, con el avance de cada piloto a la vista
    cont.innerHTML = resumen + GRUPOS.map(g=>{
      const dentro = PILOTOS.map((p,i)=>({p,i})).filter(o=>(o.p.grupo||'') === g);
      if(!dentro.length) return '';
      const chips = dentro.map(o=>{
        const hec = o.p.misiones.filter((m,i)=>hecha(o.p.nombre,i)).length;
        const tot = o.p.misiones.length;
        return `<span class="hist-chip${hec===tot?' done':''}">${o.p.nombre} <b>${hec}/${tot}</b></span>`;
      }).join('');
      const principal = g === 'The Bronx Boys' ? '<em>PRINCIPAL</em>' : '';
      return `<div class="hist-grupo-head">${tituloGrupo(g)}${principal}<span>${dentro.length} pilotos</span></div>`
        + `<div class="hist-pilotos">${chips}</div>`
        + dentro.map(o=>tarjetas[o.i]).join('');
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
