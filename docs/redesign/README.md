# From paper to products: propuesta de dirección

Estado: prototipo del Hero y de la primera transición en `/lab/paper/` (inglés) y `/lab/paper/es/` (español), con `noindex`. La home, los artículos y las URLs actuales no cambiaron.

## Tres direcciones

| | A · El escritorio | B · Pop-up | C · Inventario |
|---|---|---|---|
| Captura | `captures/desktop.webp` | `directions/b.webp` | `directions/c.webp` |
| Idea | El cuaderno de la ferretería abierto sobre un escritorio en miniatura. La cámara recorre la mesa y el papel se transforma. | Una hoja blanca de la que se levanta cada proyecto. | La mesa vista desde arriba, sobre papel araña. Cada objeto es una entrada. |
| A favor | Une la ferretería, los datos y los productos en una sola historia. Da lugar al modo escritorio y al día y la noche. | Muy gráfica. Cada proyecto tiene una silueta clara. | La más rápida de leer y la más liviana. El nombre domina. |
| En contra | Es la que más peso y trabajo de arte pide. | Podría ser de cualquiera: pierde la ferretería y la luz de la mesa. | Hay poca transformación, y el scroll pasa a ser un catálogo. |

**Recomendación: A.** Es la única en la que el papel puede volverse recibo, comanda, barco y carta sin cambiar de mundo. De C tomaría la vista cenital para el modo escritorio. De B, el papel plegado para Último Crucero.

## Qué hay en el prototipo

1. El cuaderno abierto: nombre, perfil y seis accesos directos (texto HTML real, seleccionable y navegable con teclado).
2. La página gira y el lápiz anota el stock. La misma tabla aparece en la notebook.
3. Una anotación (campera, $60, 3 cuotas) se recorta, vuela y se vuelve recibo.
4. El recibo se corta en tres y cada cuota cae en su mes.
5. El monedero azul de Meranto se las guarda.

La posición depende solo del scroll, así que funciona igual hacia atrás. La lámpara del menú cambia entre día y noche. Los datos de stock y la compra son ficticios y la página lo dice.

## Mediciones

`node art/tools/measure.mjs`, Chromium sin GPU (render por software) y red limitada a 10 Mb/s con 80 ms de latencia.

| | FCP | LCP | CLS | Carga inicial |
|---|---|---|---|---|
| Prototipo, escritorio | 0,25 s | 3,6 s | 0 | 2,3 MB |
| Prototipo, celular | 0,46 s | 3,4 s | 0 | 2,25 MB |
| Home actual, escritorio | 0,31 s | 0,33 s | 0,0009 | 165 KB |

- El LCP está por encima de los 2,5 s recomendados. Una imagen fija muestra la escena antes, pero Chrome cuenta recién el texto cuando arranca la escena 3D. Hay que resolverlo en la versión completa, junto con texturas más chicas para celular.
- La escena usa entre 19 y 36 llamadas de dibujo y entre 103 y 188 mil triángulos. **Los FPS no están medidos en una GPU real.**
- `astro check`: 0 errores. Sin JavaScript, con movimiento reducido y sin WebGL se ve la versión con imágenes fijas.
- Tamaños revisados: 320, 390, 820, 1024, 1200, 1440, 1920 y 2560 px de ancho.
- **Sin probar: Safari (incluido iPhone), Firefox y lectores de pantalla.**

## Proyectos

- Principales: Meranto, Angel's Kitchen, Último Crucero, Prospecting Calculator.
- Quinto lugar: a definir.
- Archivo: Plagiarism Detector, Fifteen y este portfolio.

## Qué falta y brief de arte

| Recurso | Pedido |
|---|---|
| Pantallas reales de Meranto | 5 capturas de iPhone sin recortar, con datos de ejemplo: inicio, cuotas, calendario, alta de gasto, tarjetas. Más un video de 10 a 15 s cargando un gasto. |
| Angel's Kitchen | Capturas del menú, la caja y la pantalla de cocina con pedidos ficticios. |
| Último Crucero | 3 capturas de la TV y 3 del celular en partida. |
| Retrato (opcional) | Foto horizontal con luz de ventana desde la izquierda, fondo claro, 3000 px o más. |

Nada de esto se reemplaza con imágenes inventadas.

## Rehacer los recursos

```bash
python art/blender/desk.py bake bake/
python art/blender/pack.py bake/ public/desk
node art/tools/stills.mjs http://localhost:4321
node art/tools/record.mjs scroll.mp4 http://localhost:4321
```

Hace falta Python con `bpy`, `numpy`, `opencv-python` y `pillow`, además de Playwright y ffmpeg. Los dos últimos comandos se corren con `astro preview` levantado. El monedero viene del sitio de Meranto.
