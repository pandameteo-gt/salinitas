# Salinitas Explorer

Guía web personal para recorrer el complejo Salinitas (El Salvador): mapa, buscador, agenda y rutas. Funciona sin internet después de la primera visita.

**Proyecto independiente, sin afiliación con Decameron.** El mapa es un dibujo propio basado en la distribución del plano del complejo.

## Publicar en GitHub Pages

1. En GitHub, con la cuenta `PandaMeteo-GT`, crea un repositorio público llamado `salinitas`.
2. Descomprime el ZIP. Todos los archivos están en un solo nivel, sin subcarpetas.
3. En el repositorio, elige **Add file → Upload files**, selecciona todos los archivos y pulsa **Commit changes**. `index.html` debe quedar en la raíz.
4. Ve a **Settings → Pages**. En **Source** elige *Deploy from a branch*, luego la rama `main` y la carpeta `/ (root)`. Guarda.
5. Espera unos minutos y abre <https://pandameteo-gt.github.io/salinitas/>.

Para instalarla en Android, abre esa dirección en Chrome y elige **Agregar a la pantalla principal**. Ábrela una vez con internet antes de depender de ella sin conexión.

Para probarla en una computadora hace falta un servidor local, porque no abre con doble clic: `python -m http.server` y luego <http://localhost:8000>.

## Privacidad

- El repositorio no contiene números de habitación de huéspedes ni ubicaciones personales.
- La habitación, los favoritos, las actividades propias y los caminos corregidos se guardan solo en el navegador de cada teléfono (`localStorage`).
- No hay servidor propio, base de datos, claves de API ni rastreadores. Solo quien activa «Familia» envía su posición, cifrada.
- **No subas** el archivo `copia-privada-salinitas.json`. Incluye la habitación y sirve solo para pasar tus datos a otro teléfono de la familia.

## Actualizar los eventos

`eventos.json` tiene dos listas:

- `servicios`: horarios generales publicados por Decameron (comidas, bares, discoteca).
- `eventos`: actividades de los programas impresos del hotel. Lo que empieza después de medianoche lleva la fecha del día siguiente.
- `avisos` (opcional): un texto por fecha que se muestra en la agenda de ese día.

### Con una foto del programa

1. En la app, abre **Agenda → Copiar texto para enviar con la foto**.
2. Envía a Claude la foto junto con ese texto.
3. En **Agenda → Importar agenda**, elige el archivo o pega la respuesta. La app muestra lo que encontró antes de guardarlo.

Eso actualiza un solo teléfono. Para que lo vean todos, usa **Exportar agenda** y reemplaza `eventos.json` en el repositorio. Cada teléfono descargará los cambios cuando tenga conexión.

### Formato

```json
{
  "id": "ejemplo-1",
  "titulo": "Nombre de la actividad",
  "fecha": "2027-01-15",
  "dias": null,
  "inicio": "16:00",
  "fin": "17:00",
  "lugar": "48",
  "lugarTexto": "",
  "categorias": ["familia", "ninos"],
  "reserva": false,
  "nota": ""
}
```

- `fecha` en `null` significa todos los días. Con `dias` se limita a algunos (0 = domingo … 6 = sábado).
- `inicio` y `fin` van en formato de 24 horas, hora de El Salvador. `fin` puede ser `null`. Si termina antes de lo que empieza, la app entiende que pasa de medianoche.
- `lugar` es el número del mapa. Si no se conoce, usa `null` y escribe el nombre en `lugarTexto`.
- `lugares`: lista de números, si hay más de un lugar posible (con `lugar` en `null`).
- `privado`: `true` evita que la actividad salga al exportar. Las actividades familiares van así y se envían con el botón de compartir, nunca en este archivo.
- `categorias`: `show`, `ninos`, `familia`, `deporte`, `adultos`, `comida`.

## Mostrar dónde estoy

El plano no trae coordenadas, así que el GPS se ajusta en el hotel:

1. Toca el botón de ubicación, marca dónde estás y acepta el permiso.
2. Repite en otro lugar alejado (más de 120 metros). El punto azul empezará a seguirte.
3. Para que la familia no tenga que hacerlo, usa **Ajustes → Guardar GPS para la familia** y reemplaza `gps.json` en el repositorio. El archivo omite los puntos cercanos a la habitación.

La posición es aproximada, no sale del teléfono y se puede marcar siempre a mano.

## Familia en el mapa

En **Familia → Crear link familiar** se genera un link privado con `#familia=…`. Quien lo abra pone su nombre y un emoji, y decide si comparte su ubicación.

- **No publiques ese link** ni lo pongas en el repositorio. Quien lo tenga puede ver a los que comparten. Si se filtra, todos salen del grupo y se crea otro.
- No hay cuentas ni base de datos. Los mensajes viajan cifrados por tres servicios MQTT públicos y gratuitos (Eclipse, EMQX y HiveMQ), que no garantizan disponibilidad. No sirve para emergencias.
- Se comparte solo con la guía abierta en pantalla y con internet. Se apaga a las 4 a.m.

## Rutas

`senderos.json` contiene la red de caminos leída del plano. Cada tramo tiene un estado `s`:

| Estado | Significado | En el mapa |
|---|---|---|
| `visible` | El plano lo dibuja con claridad | Línea coral animada |
| `ambiguo` | Tapado por árboles o incompleto | Puntos naranjas |
| `hueco` | El plano no dibuja paso | Puntos grises |

Nada se comprobó en el terreno. Al recorrer el hotel puedes confirmar, bloquear o dibujar tramos en **Ajustes → Corregir caminos en el mapa**. No se muestran distancias ni tiempos porque el plano no tiene escala.

## Archivos

| Archivo | Contenido |
|---|---|
| `lugares.json` | 59 lugares del plano, 7 puntos de encuentro y edificios |
| `senderos.json` | Red de caminos |
| `eventos.json` | Horarios y programa |
| `gps.json` | Puntos para situar el GPS; empieza vacío |
| `mapa-dia.svg`, `mapa-noche.svg` | Mapa vectorial |
| `app.js`, `mapa.js`, `rutas.js`, `gps.js`, `familia.js`, `agenda.js`, `buscar.js`, `util.js`, `iconos.js` | Aplicación |
| `sw.js`, `manifest.webmanifest` | Instalación y uso sin internet |

Si agregas o quitas archivos, actualiza la lista `TODO` y el número de versión `V` en `sw.js`.

## Fuentes

- Horarios: [restaurantes](https://www.decameron.com/en/hotels/sonsonate/royal-decameron-salinitas/restaurants) y [ficha del hotel](https://booking.decameron.com/es/pe-destinos/el-salvador/acajutla/royal-decameron-salinitas) de Decameron, consultados el 30 de diciembre de 2026. Pueden cambiar.
- Tipografías Figtree y Bricolage Grotesque, con licencia SIL OFL (`LICENCIA-FUENTES.txt`).
