# Juego de mesa híbrido

Tablero físico (fichas de barro) + app web en los celulares. Sin dado: el ranking de cada microjuego decide cuántas casillas avanza o retrocede cada equipo, y la app lo dice (“Mueve +3”).

**Stack (todo gratis):** Cloudflare Workers + Durable Objects (SQLite) + Workers Static Assets. Una sala = un Durable Object con WebSockets. Sin cuentas ni base de datos externa. Sin paso de build.

## Cómo se juega
1. El anfitrión abre la app → **Crear sala** (pantalla grande/laptop/TV). Aparece un código de 4 letras y un QR.
2. Cada jugador escanea el QR (o escribe el código), pone su nombre y elige equipo (o “Automático”). Cada equipo = una ficha del tablero físico.
3. El anfitrión ajusta equipos, rondas, preguntas por ronda, segundos, casillas y tipos de microjuego, y pulsa **Empezar**.
4. Cada ronda es un microjuego (trivia / adivina el proyecto / verdadero o falso) de varias preguntas. Puntos: 100 por acertar + hasta 100 por rapidez. Puntaje de equipo = promedio de sus miembros (justo con equipos desiguales).
5. Al terminar la ronda se muestra el ranking y el movimiento (por defecto +3 al primero hasta −2 al último; empates comparten lugar; si todos empatan nadie se mueve). Se hace una pausa para mover las fichas físicas y el anfitrión pulsa **Siguiente ronda**.
6. Termina al completar las rondas o cuando una ficha llegue a la última casilla.

## Cambiar el contenido
Todo vive en [`content/content.json`](content/content.json): preguntas (`trivia`, `adivina`, `vf`), textos de humor de movimiento (`copy`) y nombres/emojis de microjuegos (`types`). Lo que hay ahora es **relleno** (`demo-*`). Reemplázalo y haz deploy; no hay que tocar código. Se puede agregar un tipo nuevo de pregunta con opciones sin tocar el motor (solo agrégalo en `types` y úsalo en `questions`).

## Reestilizar
`public/style.css`: las variables de `:root` (colores, radio, fuentes) controlan todo.

## Desarrollo local
```
npm install
npm run dev        # http://localhost:8787
npm test           # pruebas del motor
npm run e2e        # simulación de 6 jugadores (con `npm run dev` activo)
```

## Desplegar (gratis)
```
npx wrangler login
npm run deploy
```
Te da una URL `https://juego-de-mesa.<tu-subdominio>.workers.dev`. Alternativa: conectar este repo en Cloudflare (Workers & Pages → Create → Import a repository) con comando de deploy `npx wrangler deploy`.

## Límites del plan gratis (para ~40 jugadores)
- Los mensajes WebSocket entrantes cuentan 20:1 contra las 100,000 peticiones/día de Workers y de Durable Objects; una partida de 40 jugadores usa unos cientos de peticiones. Los mensajes salientes no cuentan.
- Las salas se borran solas tras 8 h sin actividad.
- Límite de 120 jugadores por sala (configurable en `src/room.js`).

## Pendiente / siguientes pasos
- Contenido real (otro hilo), estilo visual definitivo, sonidos/animaciones.
- Moderación fina de reconexión y pantalla de “mi ficha” con foto/emoji de la ficha física.
