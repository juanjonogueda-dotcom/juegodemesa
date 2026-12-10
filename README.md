# 🎲 TBE Party — De la Maqueta al Territorio (Edición Navidad)

Juego de mesa **híbrido (físico + digital)** inspirado en los proyectos, materialidad y procesos de **Tatiana Bilbao Estudio (`tatianabilbao.com`)**:
- **Tablero físico `60 × 60 cm`** con 27 casillas, 2 bifurcaciones (*Atajo Norte* y *Atajo Sur*), 4 territorios (*Domesticity*, *Social Landscape*, *Density*, *Housing+ & Research*), 5 hitos rotativos de **Maqueta de Oro** y un **QR central**.
- **6 monitos de barro** moldeados a mano (1 por equipo: *Ajijic*, *Culiacán*, *Mazatlán*, *Monterrey*, *Chapultepec*, *Oaxaca*).
- **App web multijugador en vivo** (Cloudflare Workers + Durable Objects + WebSockets): todos entran desde su celular escaneando el QR, juegan microjuegos simultáneos y mueven los monitos de barro en la mesa.

---

## 🗺️ Archivos del Tablero Físico (`tablero/`) — 100% en español
- [`tablero/tablero-tbe-web-60x60cm.svg`](tablero/tablero-tbe-web-60x60cm.svg): **Listo para imprimir en plotter a 60×60 cm** (estilo visual exacto de `tatianabilbao.com`: blanco puro, dibujo a línea, 27 proyectos reales y los 8 colores de categoría).
- [`tablero/preview-tablero-tatianabilbao.png`](tablero/preview-tablero-tatianabilbao.png): Vista previa en PNG del tablero terminado.
- [`tablero/tablero-tbe-color-60x60cm.svg`](tablero/tablero-tbe-color-60x60cm.svg): Versión **vectorial pura minimalista** editable en Illustrator/Rhino.
- [`tablero/tablero-tbe-laser-60x60cm.svg`](tablero/tablero-tbe-laser-60x60cm.svg): Versión **corte láser** (negro grabado, rojo corte + guías de 4 módulos encajables de 30×30 cm).
- [`tablero/guia-monitos-barro.jpg`](tablero/guia-monitos-barro.jpg): Referencia visual para esculpir los 6 monitos de barro.
- **Estudio interactivo del tablero:** al correr o desplegar la app, abre `/tablero/` para cambiar el **QR central** por tu URL definitiva antes de exportar SVG o imprimir PDF.
- **Regenerar SVGs por terminal con tu URL real:**
  ```bash
  node tablero/export-svgs.mjs https://juego-de-mesa.<tu-subdominio>.workers.dev
  ```

---

## 📱 Microjuegos y Mecánicas en Vivo (Bilingüe ES / EN)
Cada jugador puede cambiar entre **Español e Inglés (`ES / EN`)** en cualquier momento desde su celular.
1. **🧠 Trivia TBE:** Preguntas de proyectos, materiales y cultura del estudio (bono por rapidez).
2. **🏛️ Adivina el Proyecto:** 3 pistas progresivas de materialidad, lugar y concepto.
3. **✂️ Collage Exprés:** Lienzo táctil en tu celular para armar un collage estilo TBE + votación anónima en vivo.
4. **🧱 Apila el Tapial:** Juego de reflejos (60 fps) para levantar muros de tierra compactada en 24 s.
5. **⚖️ El Cliente Cambió el Programa:** Verdadero o Falso relámpago.
6. **🎲 Dado Digital + 🟪 Ruleta Evento TBE:** Disponibles en la pausa de movimiento para resolver casillas especiales, empates o caos estilo *Mario Party*, además de sincronizar el tablero SVG en pantalla con las **Maquetas de Oro**.

---

## ✏️ Personalizar Preguntas y Chistes de la Oficina
Todo vive en [`content/content.json`](content/content.json): preguntas (`trivia`, `adivina`, `vf`, `collage`, `tapial`), eventos de la ruleta (`events`) y frases de movimiento (`copy`).

---

## 🚀 Correr en Local y Desplegar Gratis (Cloudflare)
```bash
npm install
npm run dev        # Abre http://localhost:8787 (y http://localhost:8787/tablero/)
npm test           # Pruebas del motor (9 tests)
npm run e2e        # Prueba E2E con 6 jugadores (con npm run dev activo)
```
Para desplegar en internet gratis y que todos entren con sus datos/Wi-Fi escaneando el QR:
```bash
npx wrangler login
npm run deploy
```
*(Nota en Windows PowerShell si aparece bloqueo de scripts: usa `npm.cmd install`, `npm.cmd run dev`, `npx.cmd wrangler deploy`.)*
