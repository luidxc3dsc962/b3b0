# STREET MACHINE HD

Versión en alta definición de STREET MACHINE, el juego de carreras 3D en HTML con three.js.
Personaliza tu máquina en el garaje, esquiva rivales en la pista, completa desafíos y colecciona coches.

**Juega ahora:** https://luidxc3dsc962.github.io/b3b0/

## Capturas

### Menú principal

![Menú principal de STREET MACHINE HD](capturas/01-menu.png)

### Garaje

![Garaje con el coche en 3D y las opciones de personalización](capturas/02-garaje.png)

### Carrera a 150 km/h

![Carrera nocturna a 150 km/h con estelas de velocidad](capturas/04-carrera.png)

### Colección

![Colección de coches desbloqueados y bloqueados](capturas/03-coleccion.png)

## Cómo jugar en local

1. Descarga `index.html`, `race3d_hd.js` y tu `model.js` en la misma carpeta.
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

### Sobre model.js en Pages

`model.js` contiene la geometría del Aventador en base64. No está en este repositorio, así que la versión publicada funciona con los seis coches base y el Aventador no aparece. El juego tiene una comprobación para arrancar igual sin ese archivo.

Si lo tienes, súbelo a la raíz del repositorio con el nombre exacto `model.js`: se cargará solo y el Aventador pasará a estar disponible como séptimo coche.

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

## Ajustes

Todos los ajustes están en el bloque `CFG` al inicio de `race3d_hd.js`. También puedes cambiarlos en vivo desde la consola del navegador con `SM_HD`.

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
