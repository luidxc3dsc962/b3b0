# STREET MACHINE HD: NEXT GEN

Juego de conducción 3D en HTML con three.js: mundo abierto con ciudad, tráfico y ciclo de día y noche,
más todo lo que ya tenía el juego original (garaje, carreras, desafíos y colección).

**Juega ahora:** https://luidxc3dsc962.github.io/b3b0/

## Qué hay dentro

- Ciudad de mundo abierto de 9×9 manzanas con avenidas, aceras, rascacielos, parques, un puente colgante sobre el río, un túnel y una autopista elevada de fondo.
- Tráfico con IA que circula por su carril y frena si tiene un coche delante, peatones en las aceras y colisiones contra edificios y coches.
- Ciclo de día y noche completo, con amanecer, atardecer, noche estrellada y farolas que se encienden solas.
- Clima dinámico: despejado, lluvia con calzada mojada y niebla.
- Cuatro modos de mundo abierto: libre, carreras callejeras, autopista y Night Rush, con checkpoints luminosos y recompensas en dinero.
- Carreras contra rivales: 2 o 3 coches bot salen contigo, recorren la misma ruta de checkpoints por la ciudad, frenan en las curvas y esquivan tráfico. El HUD muestra tu puesto (P1/4) y si un rival llega antes, pierdes la carrera.
- Sonido real de motor para el Lamborghini Aventador: el clip `sonidos/aventador.mp3` suena en bucle y cambia de tono y volumen según la velocidad y el acelerador.
- Eventos con progreso, récords y estadísticas, ajustes de calidad, sensibilidad y cámara.
- HUD con velocímetro animado de aguja, minimapa que gira con el coche, reloj, clima y barra de integridad del vehículo.
- Todo lo anterior del juego sigue en pie: garaje con 7 coches, 8 colores, llantas, alerones y motores, carreras con dificultad, 8 desafíos y colección.
- El Lamborghini Aventador Roadster entra como séptimo coche, con su carrocería real de 32 piezas y casi 500.000 vértices, faros, cristales, llantas y alerón propios.

## Capturas

### Menú principal

![Menú principal de STREET MACHINE HD](capturas/01-menu.png)

### Garaje

![Garaje con el coche en 3D y las opciones de personalización](capturas/02-garaje.png)

### Carrera a 150 km/h

![Carrera nocturna a 150 km/h con estelas de velocidad](capturas/04-carrera.png)

### Colección

![Colección de coches desbloqueados y bloqueados](capturas/03-coleccion.png)

### Mundo abierto de día

![Ciudad del mundo abierto con tráfico y rascacielos](capturas/05-mundo.png)

### Mundo abierto de noche

![Ciudad de noche con farolas y ventanas encendidas](capturas/06-noche.png)

### Aventador Roadster en el garaje

![Lamborghini Aventador Roadster en el garaje con sus estadísticas](capturas/07-aventador.png)

### Carrera contra rivales en el mundo abierto

![Carrera callejera contra tres coches rivales por las avenidas de la ciudad](capturas/08-rivales.png)

## Cómo jugar en local

1. Descarga `index.html`, `race3d_hd.js`, `ng_world.js`, `ng_game.js` y `model.js` en la misma carpeta.
2. Abre `index.html` en Chrome, Edge o Firefox. Necesita internet: three.js se carga desde un CDN.
3. Si el navegador bloquea la carga local, abre una terminal en esa carpeta y ejecuta:

```
python -m http.server 8000
```

Y entra a `http://localhost:8000`.

Para probarlo en el móvil, deja el servidor activo y abre `http://IP-DE-TU-PC:8000` desde el mismo Wi-Fi.

## Publicarlo con GitHub Pages

El repositorio ya tiene Pages activado desde la rama `main` y la raíz del proyecto, por eso el juego funciona en https://luidxc3dsc962.github.io/b3b0/.

Para activarlo en un repositorio nuevo, o si alguna vez se desactiva:

1. Entra al repositorio en GitHub y abre la pestaña **Settings**.
2. En la barra lateral, elige **Pages**.
3. En **Build and deployment**, pon **Source** en `Deploy from a branch`.
4. En **Branch** selecciona `main` y la carpeta `/ (root)`. Pulsa **Save**.
5. Espera un par de minutos: el propio GitHub publica una acción de build y la página queda en `https://TU-USUARIO.github.io/TU-REPO/`.

El juego debe quedar en la raíz del repositorio, junto a `index.html`. GitHub Pages sirve `index.html` como página de inicio, así que la URL abre el juego directamente.

### Sobre model.js

`model.js` guarda la geometría del Aventador comprimida en base64 y son unos 6 MB. Se carga antes que el motor, así que la primera visita tarda un poco más; después queda en la caché del navegador.

El juego detecta el archivo solo. Si lo quitas, arranca igual con los seis coches base y el Aventador desaparece del garaje y de la colección sin dar errores.

Cada pieza del modelo viene como `[clave, posiciones, índices]`, con la clave en formato `tipo|color` (`paint`, `mate`, `metal`, `vidrio`, `goma` o `luz`). El motor entiende ese formato y también el antiguo, donde la clave era solo el color.

## Controles del mundo abierto

| Acción | Teclado | Táctil |
| --- | --- | --- |
| Acelerar | W o flecha arriba | Botón ▲ |
| Frenar y marcha atrás | S o flecha abajo | Botón ▼ |
| Girar | A y D o flechas | Botones ◀ ▶ |
| Freno de mano | Espacio | Botón P |
| Cambiar cámara | C | Botón 🎥 |
| Recolocar el coche | R | — |
| Salir al menú | Botón Salir | Botón Salir |

La primera persona, la tercera persona y la cámara cinemática se eligen con la tecla C o desde Ajustes, donde también se regulan la sensibilidad de dirección, la calidad gráfica, el clima y el sonido del motor.

## Calidad gráfica

Tres niveles en Ajustes. Cambian la resolución de render, las sombras, la cantidad de tráfico, peatones y lluvia, y la distancia de dibujado.

| Nivel | Resolución | Sombras | Tráfico | Peatones | Lluvia | Distancia |
| --- | --- | --- | --- | --- | --- | --- |
| Baja | 1x | No | 10 | 18 | 700 | 170 m |
| Media | 1.25x | Sí | 22 | 40 | 1400 | 230 m |
| Alta | 2x | Sí | 38 | 70 | 2800 | 320 m |

En un Chromebook o un móvil modesto conviene empezar en Baja: la ciudad se construye igual, solo baja la densidad.

## Qué cambia respecto al original

- La pista se dibuja según la densidad de pantalla del dispositivo, hasta 2x. Antes se veía borrosa en móviles y pantallas retina.
- Las imágenes del garaje y la colección pasan a 800×400, con lo que los coches se ven más nítidos.
- Pintura con barniz tipo laca (clearcoat), reflejos de neón en la carrocería y las ventanas, y sombras suaves bajo los coches.
- Llantas redondas con radios, carrocerías más suaves, faros y pilotos con más brillo.
- Halos de luz en farolas y faros, estrellas en el cielo y asfalto con reflejos.
- Faros que iluminan la pista y neón del color del coche bajo la carrocería.
- Partículas de velocidad que se alargan al acelerar.
- El campo de visión se abre al acelerar y la cámara vibra a alta velocidad.
- Tono cinematográfico (ACES) y color más fiel.

## Archivos

- `index.html`: menús, HUD, pantallas nuevas y estilos.
- `race3d_hd.js`: motor del juego original mejorado en HD, expone `window.SM3D` para que el mundo abierto reutilice coches, materiales y luces.
- `ng_world.js`: ciudad, iluminación, clima, tráfico, peatones, colisiones y minimapa.
- `ng_game.js`: física del mundo abierto, cámara, HUD, modos, rivales de las carreras, eventos, récords, ajustes y guardado.
- `ng_audio.js`: sonido del motor del Aventador, con bucle, cambio de tono por velocidad y silencio desde Ajustes.
- `sonidos/aventador.mp3`: el clip de motor que usa el Aventador.
- `model.js`: el Aventador Roadster, incluido en el repositorio.

## Límites conocidos

- El mundo abierto es una ciudad grande pero acotada: si el coche acaba fuera de los límites, el juego lo devuelve solo al cruce más cercano, y la tecla R lo recoloca cuando quieras.
- Los rivales de las carreras chocan con los edificios y frenan por el tráfico, pero no tienen choque físico contra tu coche: se esquivan entre ellos y contigo.
- El sonido del motor usa un único clip en bucle con cambio de tono, no muestras por régimen como un motor simulado.
- La autopista elevada es parte del paisaje; el modo Autopista es una carrera por las avenidas del perímetro, no un circuito elevado.
- El suelo del mundo es plano: no hay rampas ni saltos.
- El tráfico y los peatones usan rutas fijas por manzanas, no navegación completa por toda la ciudad.

## Ajustes

Todos los ajustes del motor de carreras están en el bloque `CFG` al inicio de `race3d_hd.js`. También puedes cambiarlos en vivo desde la consola del navegador con `SM_HD`.

### Rendimiento en móviles

El móvil se detecta automáticamente y aplica estos cambios: resolución máxima de 1.5x, sombras desactivadas, 350 estrellas y 90 partículas.

- `pixelRatioMax: 1` si aún va lento.
- `sombras: true` para activar sombras en el móvil.
- `sombraTamano: 1024` para aligerar el mapa de sombras.
- `estrellas` y `cantidadParticulas` bajan el número de elementos.

### Partículas de velocidad

- `particulas: false` las apaga.
- `colorParticulas` cambia su color.
- `cantidadParticulas` cambia cuántas hay.

### Luces del coche

- `colorFaros: '#00ffff'` cambia el color de los faros, su halo y la luz que proyectan.
- `colorNeon: '#ff0080'` fija el neón bajo el coche. Con `null` usa el color del coche.
- `intensidadNeon` controla su fuerza.

### Vibración de la cámara

- `vibracion: 0` la apaga, `1` es normal y `2` es fuerte.
- `vibracionDesde: 150` es la velocidad en km/h a la que empieza.

La intensidad sube con la velocidad hasta el máximo del coche.

### Cámara

- `fovDinamico: false` desactiva la apertura del campo de visión.
- `fovBase` y `fovVelocidad` controlan cuánto se abre.

## Requisitos

- three.js r128, cargado desde `https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js`.
- Un navegador con WebGL.
- `model.js` es opcional.
