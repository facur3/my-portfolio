# From paper to products: propuesta de dirección

Estado: experiencia completa construida sobre la dirección A, en la rama `feat/portfolio-paper-to-products`. **No está publicada ni mergeada.** Falta la aprobación visual.

## Tres direcciones

| | A · El escritorio | B · Pop-up | C · Inventario |
|---|---|---|---|
| Captura | `captures/desktop.webp` | `directions/b.webp` | `directions/c.webp` |
| Idea | El cuaderno de la ferretería abierto sobre un escritorio en miniatura. La cámara recorre la mesa y el papel se transforma. | Una hoja blanca de la que se levanta cada proyecto. | La mesa vista desde arriba, sobre papel araña. Cada objeto es una entrada. |
| A favor | Une la ferretería, los datos y los productos en una sola historia. Da lugar al modo escritorio y al día y la noche. | Muy gráfica. Cada proyecto tiene una silueta clara. | La más rápida de leer y la más liviana. El nombre domina. |
| En contra | Es la que más peso y trabajo de arte pide. | Podría ser de cualquiera: pierde la ferretería y la luz de la mesa. | Hay poca transformación, y el scroll pasa a ser un catálogo. |

**Recomendación: A.** Es la única en la que el papel puede volverse recibo, comanda, barco y carta sin cambiar de mundo. De C tomaría la vista cenital para el modo escritorio. De B, el papel plegado para Último Crucero.

## El recorrido

Una sola hoja cruza el escritorio. Cada paso depende solo del scroll, así que funciona igual hacia atrás.

| Paso | Qué pasa |
|---|---|
| Portada | Cuaderno abierto con nombre, perfil y seis accesos directos. Es texto HTML real. |
| Ferretería | La página gira, el lápiz anota el stock y la misma tabla aparece en la notebook. |
| Meranto | La anotación se recorta, se vuelve recibo, se corta en tres cuotas y el monedero las guarda. |
| Angel's Kitchen | Del monedero sale la comanda #024, cruza la mesa, se cuelga en el riel y recibe el sello. |
| Último Crucero | La comanda se pliega como un barco de papel, por sus pliegues reales, y navega en un teatro de juguete. |
| Prospecting Calculator | El barco se despliega y en la hoja aparece la cuenta de una batea, con la fórmula real. |
| Contacto | La hoja se pliega en avión. |

Después viene la lectura en HTML común: cuatro casos, experiencia, educación, habilidades, artículos y contacto. Desde la barra se llega a Proyectos, Experiencia o CV sin pasar por la animación.

### Para probar

- **Meranto:** ver cuánto del saldo está comprometido y repartir un precio en cuotas, antes o después del cierre. Los centavos que sobran van a las primeras.
- **Angel's Kitchen:** seguir un pedido del kiosco a la cocina y cortarle el Wi-Fi a la pantalla.
- **Último Crucero:** tres decisiones entre trabajar rápido o en silencio. Es una versión simplificada de una regla del juego.
- **Calculadora:** la fórmula del proyecto, con la curva de probabilidad.
- **Experiencia:** una conciliación con registros inventados. **FIUBA:** A* y Dijkstra sobre las mismas calles.
- **Explorar el escritorio:** arrastrar, usar las flechas o el teclado. Se sale con Esc o con el botón.
- **Contacto:** si el mensaje se envía, la carta se pliega y sale volando. Si falla, el texto queda en su lugar.

### Qué se conservó

Las URLs de los artículos, `/blog/`, `/resume.pdf`, `/cv-es.pdf`, las anclas (`#projects`, `#experience`, `#about-me`, `#skills`, `#contact`), el formulario y los datos estructurados. Se sumó `/es/` con `hreflang`. En los artículos solo cambiaron el diseño y dos enlaces a las demos, con la frase de Angel's Kitchen que describía la anterior.

## Mediciones

`node art/tools/measure.mjs`, Chromium sin GPU (dibuja por software) y red limitada a 10 Mb/s con 80 ms de latencia.

| | FCP | LCP | CLS | Datos, sin bajar por la página |
|---|---|---|---|---|
| Escritorio | 0,36 s | 0,36 s | 0,003 | 3,2 MB |
| Celular | 0,31 s | 0,31 s | 0,006 | 3,1 MB |
| Home anterior, escritorio | 0,31 s | 0,33 s | 0,0009 | 165 KB |

- Primero aparece una imagen fija del escritorio (51 KB en celular, 91 KB en computadora) con los enlaces ya activos. La escena 3D se carga después y la reemplaza en el mismo encuadre.
- **Es mucho más pesada que la home anterior.** Con ahorro de datos o movimiento reducido, la escena no se descarga.
- La escena 3D se detiene cuando sale de la pantalla y baja la resolución si el equipo no llega. **Los FPS no están medidos en una GPU real.**
- Sin JavaScript, con movimiento reducido y sin WebGL se ve la misma historia con imágenes fijas.
- **Sin probar: Safari (incluido iPhone), Firefox y lectores de pantalla.**

| Antes | Ahora |
|---|---|
| ![](captures/before-desktop.webp) | ![](captures/desktop.webp) |

![](captures/story.webp)
![](captures/mobile.webp)

## Qué falta y brief de arte

| Recurso | Pedido |
|---|---|
| Retrato (opcional) | Foto horizontal con luz de ventana desde la izquierda, fondo claro, 3000 px o más. |

Nada de esto se reemplaza con imágenes inventadas.

## De dónde salen las capturas de los proyectos

Son las aplicaciones reales, ejecutadas en copias temporales de sus repositorios y con datos ficticios. Están en `src/assets/images/shots/`.

- **Meranto**: el código de la app, abierto en un navegador con su versión web y una base en memoria. No es un iPhone: si más adelante hay capturas del teléfono, conviene cambiarlas. Hubo que corregir en la copia una carrera de `expo-sqlite` al iniciar en web.
- **Angel's Kitchen**: el modo demo de la pantalla de cocina, sin su pedido de prueba con texto largo; el kiosco con un menú de prueba; y la tienda.
- **Último Crucero**: una sala local con cinco pasajeros. La dirección de red es inventada.

## Rehacer los recursos

```bash
python art/blender/desk.py bake bake/
python art/blender/pack.py bake/ public/desk
python art/blender/town.py bake bake-town/
python art/blender/pack.py bake-town/ public/desk/town
node art/tools/stills.mjs http://localhost:4321
node art/tools/record.mjs scroll.mp4 http://localhost:4321
```

Hace falta Python con `bpy`, `numpy`, `opencv-python` y `pillow`, además de Playwright y ffmpeg. Los dos últimos comandos se corren con `astro preview` levantado. El monedero viene del sitio de Meranto.

## Mapa del código

| Archivo | Qué hace |
|---|---|
| `src/desk/scene.ts`, `town.ts` | La escena, en dos mitades. La segunda se carga cuando la primera ya se ve. |
| `src/desk/fold.ts` | Los pliegues del barco y del avión. |
| `src/desk/story.ts` | Une el scroll con la escena y maneja la exploración. |
| `src/desk/labs.ts`, `sums.ts` | Las demos y sus cuentas. |
| `src/desk/copy.ts` | Todos los textos, en inglés y español. |
| `art/blender/` | Los modelos y la luz, generados por código. |

## Correcciones en los artículos

- `astar-vs-dijkstra` recomendaba Dijkstra con pesos negativos. **Corregido:** en ese caso corresponde Bellman-Ford.
- `tfidf-plagiarism-detection` afirmaba 92 % de precisión y 5 % de falsos positivos sin respaldo, y describía TF-IDF aunque el repositorio compara secuencias de palabras. **Corregido:** se reescribió sobre el código real y con las mediciones de `docs/plagiarism-benchmark.py`.
