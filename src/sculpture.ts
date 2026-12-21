import {
  WebGLRenderer,
  Scene,
  OrthographicCamera,
  TorusKnotGeometry,
  Mesh,
  MeshStandardMaterial,
  DirectionalLight,
  HemisphereLight,
  Vector3,
  Color,
  Float32BufferAttribute,
} from "three";

export function mount(
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,

) {
  const renderer = new WebGLRenderer({
    canvas,
    context,
    antialias: true,
    alpha: true,
  });
  const scene = new Scene();
  const camera = new OrthographicCamera(-2, 2, 2, -2, 0.1, 30);
  camera.position.z = 9;
  // Flute the tube along its length, shading the valleys a deeper red.
  const ribs = 156,
    steps = ribs * 6,
    sides = 32;
  const geo = new TorusKnotGeometry(1, 0.415, steps, sides, 2, 3);
  const pos = geo.attributes.position,
    normal = geo.attributes.normal;
  const colors = [];
  const v = new Vector3(),
    n = new Vector3();
  for (let i = 0; i < pos.count; i++) {
    const u = Math.floor(i / (sides + 1)) / steps;
    const k = (1 - Math.cos(u * ribs * 2 * Math.PI)) / 2;
    v.fromBufferAttribute(pos, i).addScaledVector(
      n.fromBufferAttribute(normal, i),
      0.038 * Math.sqrt(k),
    );
    pos.setXYZ(i, v.x, v.y, v.z);
    const c = new Color("#bc2108").lerp(
      new Color("#ff5420"),
      Math.pow(k, 0.35),
    );
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const knot = new Mesh(
    geo,
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.46 }),
  );
  knot.rotation.set(-0.38, 0.23, 0.52);
  scene.add(knot, new HemisphereLight(0xfff4ed, 0xdc5232, 1.48));
  for (const [x, y, z, intensity] of [
    [-4, 6, 3, 3.25],
    [3, 1, -3, 4],
  ]) {
    const light = new DirectionalLight(0xfff6e8, intensity);
    light.position.set(x, y, z);
    scene.add(light);
  }
  const figure = canvas.closest("figure")!;
  const caption = figure.querySelector("figcaption")!;
  function draw() {
    renderer.render(scene, camera);
  }
  function size() {
    const pixels = Math.min(
      850,
      Math.round(figure.clientWidth * devicePixelRatio),
    );
    renderer.setSize(pixels, pixels, false);
    draw();
  }
  size();
  canvas.hidden = false;
  caption.hidden = false;
  const resize = new ResizeObserver(size);
  resize.observe(figure);
  let frame=0;
  canvas.addEventListener("webglcontextlost", () => {
    canvas.hidden = caption.hidden = true;
    resize.disconnect();
  });
  return (dx:number,dy:number)=>{
    knot.rotation.y+=dx;
    knot.rotation.x+=dy;
    if (!frame) frame=requestAnimationFrame(()=>{frame=0;draw()});
  };
}
