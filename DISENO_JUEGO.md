# 🎲 TBE Party — Diseño de Juego de Mesa Híbrido (Físico + Digital)

> **Concepto:** Un juego de mesa multijugador estilo *Mario Party* inspirado en los proyectos, procesos y materialidad de **Tatiana Bilbao Estudio (`tatianabilbao.com`)**, pensado para una dinámica navideña presencial en la oficina. Combina un **tablero físico artesanal con fichas de barro moldeadas a mano** y una **app web móvil** que sustituye al dado y lanza microjuegos simultáneos para todos.

---

## 1. Filosofía del Juego: Presencia Física + Dinamismo Digital

Para que el celular **potencie** la convivencia en lugar de aislar a la gente en pantallas:
- **80% mesa, 20% pantalla:** El celular solo se usa para tirar el dado digital, resolver eventos aleatorios y jugar microjuegos rápidos (20 a 60 segundos).
- **Movimiento táctil y colectivo:** Todas las decisiones de ruta, negociaciones, risas y movimientos se hacen con las manos sobre el tablero físico usando los **monitos de barro**.
- **Sin descargas:** Un código **QR integrado en el centro del tablero** abre la app web directo en el navegador de cualquier celular.

---

## 2. Diseño del Tablero Físico

### Estética y Producción (ADN Tatiana Bilbao Estudio)
- **Formato recomendado:** `60 × 60 cm` o `70 × 50 cm` (ideal para mesa de trabajo o comedor; también puede hacerse en **4 módulos encajables** tipo rompecabezas/collage para guardarlo fácil).
- **Materiales sugeridos (fáciles de fabricar en taller de maquetas):**
  - Base en **MDF de 6 mm o cartón batería rígido** con trazos grabados en corte láser (simulando planos, curvas de nivel y retículas arquitectónicas).
  - Capas superpuestas en **papel algodón, corcho o impresión tipo collage** para dar color a las 4 zonas temáticas.
  - **QR central** impreso o grabado en una pieza circular desmontable en el centro del tablero.
- **Fichas — Monitos de Barro:**
  - Pequeñas "escalas humanas" moldeadas a mano en **barro natural / terracota** (3–4 cm de altura, con base estable de 2 cm de diámetro).
  - Para distinguir fácilmente a cada jugador/equipo sobre el tablero, basta un **detalle sutil de color en la base** o una postura/objeto distintivo (ej. cargando un rollo de planos, una plantita, una taza de café, un perro, un ladrillo, una piñata navideña).

### Estructura del Recorrido (Estilo *Mario Party*)
Un **circuito cerrado de 32 casillas con 2 bifurcaciones (atajos/desvíos)** dividido en **4 territorios** inspirados en las categorías reales de `tatianabilbao.com`:

1. **Territorio Doméstico (*Domesticity*)** — Tono terracota / barro
   - *Proyectos:* Casa Ajijic, Los Terrenos, Casa Escondida, Casa Ventura, Solo House, Ways of Life.
2. **Paisaje Social (*Social Landscape*)** — Tono verde botánico / azul mar
   - *Proyectos:* Jardín Botánico de Culiacán, Gran Acuario Mar de Cortés, Ruta del Peregrino, Parque Ecológico La Huasteca.
3. **Densidad y Ciudad (*Density*)** — Tono concreto / ocre
   - *Proyectos:* Campos Elíseos, Tornel 34, Estoa UDEM, Olive West, Porte de Montreuil.
4. **Taller y Comunidad (*Housing+ / Research*)** — Tono kraft / rojo ladrillo
   - *Proyectos:* Prototipos de Vivienda Social (Chiapas / Acuña), Kloster Maria Friedenshort, Bioinnova, Jinhua Architecture Park.

```mermaid
flowchart LR
    S["🏁 INICIO / EL ESTUDIO<br/>(QR Central)"] --> D1["🟦 Casa Ajijic"]
    D1 --> D2["🟨 Microjuego"]
    D2 --> D3["🟩 Collage / Taller"]
    D3 --> D4{"🔀 BIFURCACIÓN 1<br/>¿Atajo de Obra?"}

    D4 -->|"Ruta Larga (Segura)"| P1["🟦 Jardín Botánico"]
    P1 --> P2["⭐ Hito: Mar de Cortés"]
    P2 --> P3["🟥 Cambio de Cliente"]
    P3 --> P4["🟨 Microjuego"]

    D4 -->|"Atajo Riesgoso"| A1["🟪 Evento TBE"]
    A1 --> A2["🟥 Retraso en Plotter"]
    A2 --> P4

    P4 --> C1["🟦 Ruta del Peregrino"]
    C1 --> C2["🟩 Collage / Taller"]
    C2 --> C3{"🔀 BIFURCACIÓN 2<br/>¿Escala Urbana?"}

    C3 -->|"Ruta Densidad"| U1["🟦 Estoa UDEM"]
    U1 --> U2["⭐ Hito: Campos Elíseos"]
    U2 --> U3["🟨 Microjuego"]

    C3 -->|"Ruta Taller"| T1["🟦 Vivienda Social"]
    T1 --> T2["🟪 Evento TBE"]
    T2 --> U3

    U3 --> F1["🟥 Crítica Final"]
    F1 --> F2["🟦 Kloster Maria Friedenshort"]
    F2 --> S
```

### Tipos de Casillas (Iconografía minimalista)

| Símbolo / Color | Nombre | Qué pasa al caer |
|---|---|---|
| 🟦 **Azul (Proyecto)** | **Avance de Obra** | Avanzas **+1 o +2 casillas** o ganas **Ladrillos** (puntos) tras responder una pregunta rápida del proyecto. |
| 🟥 **Roja (Revisión)** | **Cambio del Cliente** | Retrocedes **-1 o -2 casillas** (ej. *"El cliente pidió un sótano más"*, *"Se acabó el papel bond del plotter"*). |
| 🟨 **Amarilla (Todos)** | **¡Microjuego Grupal!** | Se dispara un microjuego en los celulares donde **juegan todos**. El 1.º avanza **+3**, el 2.º **+1**, el último retrocede **-1**. |
| 🟩 **Verde (Taller)** | **Reto Creativo** | Mini-reto de **Collage**, **Adivina el Proyecto** o **Dibujo/Mímica** en equipo. |
| 🟪 **Morada (Caos)** | **Evento TBE** | La app gira la ruleta de caos (intercambiar monitos de barro, cambiar de ruta, dado doble, regalar casillas por espíritu navideño). |
| ⭐ **Dorada (Hito)** | **Obra Inaugurada** | Como la *Estrella* de Mario Party: al pasar por aquí obtienes **1 Maqueta de Oro** (el trofeo que define al ganador) y el hito se mueve a otro proyecto del tablero. |

---

## 3. Cómo Funciona una Ronda

1. **Tiro de dado digital:** El jugador/equipo en turno pulsa el dado en la app (1–6, con opción de usar *Dados Especiales* ganados en el juego: *Dado Tapial 1–3 seguro*, *Dado Rascacielos 4–8*, *Dado Doble*).
2. **Movimiento físico:** Mueve su monito de barro por el tablero, elige ruta en las bifurcaciones y resuelve el efecto de la casilla.
3. **Cierre de ronda — ¡Microjuego para Todos!:** Cuando todos los jugadores/equipos terminaron su turno en la ronda, la app lanza un **microjuego grupal** (~45 s). Los resultados hacen avanzar a los ganadores y retroceder (o perder ladrillos) al último lugar.
4. **Condición de victoria (2 modos configurables):**
   - **Modo Mario Party (recomendado para posada — 8 o 10 rondas, ~45 min):** Gana quien acumule más **Maquetas de Oro** (y desempata por casilla más avanzada + premios bonus sorpresa al final estilo Mario Party: *"Mejor Collagista"*, *"Más Retrocesos"*, *"Rey de la Trivia"*).
   - **Modo Carrera Express (20–30 min):** Circuito lineal con bifurcaciones; gana el primero en cruzar la meta final (*La Inauguración*).

---

## 4. Catálogo de Microjuegos (Temática Tatiana Bilbao Estudio)

Todos están diseñados para jugarse desde el celular en menos de 60 segundos y ser divertidos incluso para gente nueva en el estudio:

### 1. ✂️ Collage Exprés *(Creativo + Votación — estilo Jackbox)*
- **Mecánica:** La app lanza un brief divertido/navideño (ej. *"Pabellón para la posada en el Jardín Botánico con un perro salchicha"* o *"Casa de fin de semana para Santa Claus en tapial"*). En **60 segundos**, cada jugador arrastra, escala y rota recortes (texturas de concreto, tierra compactada, palmeras, escalas humanas, elementos arquitectónicos y adornos navideños) sobre un lienzo táctil.
- **Cómo se gana:** Al acabar el tiempo, se muestran todos los collages de forma anónima y todos votan por su favorito. ¡Las risas en la mesa están garantizadas!

### 2. 🏛️ ¿Qué Proyecto Es? *(Adivinanza progresiva)*
- **Mecánica:** En pantalla se revelan pistas cada 4 segundos de un proyecto de `tatianabilbao.com`:
  1. Textura/materialidad (ej. *"Tierra compactada"*)
  2. Ciudad/contexto (ej. *"Lago de Chapala, Jalisco"*)
  3. Silueta, planta esquemática o fotografía recortada
- **Cómo se gana:** Quien seleccione el proyecto correcto más rápido suma más puntos y avanza en el tablero.

### 3. ⚡ Trivia TBE + Preguntas de Oficina *(Velocidad)*
- **Mecánica:** Ráfaga de 5 preguntas rápidas mezclando cultura del estudio (*¿En qué ciudad está el Gran Acuario?*, *¿Qué proyecto diseñó Tatiana en el parque de Ai Weiwei en China?*, *¿Qué material caracteriza a Casa Ajijic?*) con **preguntas internas personalizadas de su equipo** (anécdotas del año, frases típicas del estudio, etc.).

### 4. 🧱 Apila el Tapial / Construye la Maqueta *(Habilidad táctil — estilo WarioWare)*
- **Mecánica:** Un bloque oscila de izquierda a derecha en tu celular; tocas en el momento preciso para dejarlo caer y levantar un muro de tapial (*Los Terrenos*) o apilar módulos de *Vivienda Social*. Si cae chueco, se recorta el sobrante.
- **Cómo se gana:** Quien logre la torre más alta en 25 segundos gana el avance.

### 5. 🗺️ ¿Dónde en el Mundo está TBE? *(Geografía rápida)*
- **Mecánica:** Aparece un proyecto internacional o mexicano del estudio (*Kloster Maria Friedenshort*, *Olive West*, *Porte de Montreuil*, *Solo House*, *Casa Sisal*, *Bioinnova*). Todos ponen un pin en el mapa en 10 segundos. Quien quede más cerca gana.

### 6. ⚖️ El Cliente Cambió el Programa *(Swipe rápido — Sí / No)*
- **Mecánica:** Te toca un proyecto real (ej. *Jardín Botánico de Culiacán*) y en 25 segundos pasan tarjetas que debes deslizar a la derecha (✅ Sí va) o izquierda (❌ No va): *"Pabellones discretos"*, *"Estacionamiento de 10 pisos"*, *"Vegetación tropical"*, *"Concreto pigmentado"*. Quien tenga mayor precisión gana.

### 7. 🎭 Pictionary / Dibuja el Proyecto *(Híbrido Cel + Mesa)*
- **Mecánica:** A un jugador le sale un proyecto o término del estudio en su cel (ej. *"Ruta del Peregrino"*, *"Entrega a medianoche"*, *"Corte fugado"*, *"Maqueta de barro"*). Tiene 40 segundos para dibujarlo en la pantalla (o actuarlo en la mesa) mientras todos escriben su respuesta en su celular.

### 8. 🔍 Encuentra la Escala Humana *(Observación relámpago)*
- **Mecánica:** Aparece un collage denso lleno de personajes, plantas y volúmenes; la app pide encontrar un elemento específico (ej. *"La escala humana con gorro navideño"* o *"El perrito escondido"*) y tocarlo primero en tu pantalla.

---

## 5. Escalabilidad para la Dinámica en el Trabajo

- **4 a 6 jugadores:** Individual (1 monito de barro por persona).
- **8 a 25+ jugadores:** **Por equipos** (4 a 6 equipos = 4 a 6 monitos de barro en la mesa). En los microjuegos todos pueden participar desde su celular sumando al puntaje de su equipo, o rotarse el rol de "capitán" en cada ronda.

---

## 6. Siguientes Pasos Propuestos (Qué Podemos Construir Aquí)

1. **Diseño gráfico del tablero físico:** Crear el plano completo del tablero en formato **SVG / HTML imprimible y editable** (listo para imprimir en plotter o mandar a corte láser en MDF/cartón), con casillas numeradas, rutas, zonas TBE y QR central.
2. **Web App jugable en celular:** Construir la aplicación en esta carpeta (`juegodemesa`) con:
   - Sala multijugador (o modo mesa compartido + celulares)
   - Dado digital + dados especiales + ruleta de Eventos TBE
   - Los primeros **4 a 6 microjuegos totalmente jugables** (incluyendo el **armador de Collage táctil**, **Trivia TBE**, **¿Qué proyecto es?**, **Apila el Tapial** y **¿Dónde está TBE?**).
   - Editor sencillo (un archivo JSON) para que puedan agregar fotos reales de sus proyectos y chistes internos de la oficina en minutos.
