import * as T from './three.module.min.js';

export async function start(box, ink) {
  const canvas = document.createElement('canvas');
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(30, 1, .1, 50);
  camera.position.set(0, 0, 10);

  // pantulan lembut: tiga panel cahaya netral
  const env = new T.Scene();
  env.background = new T.Color(0x222222);
  for (const [x, y, z, s] of [[-4, 3, 3, 3], [4, 1, 2, 2], [0, 4, -3, 4]]) {
    const light = new T.Mesh(new T.PlaneGeometry(s, s), new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide }));
    light.position.set(x, y, z); light.lookAt(0, 0, 0); env.add(light);
  }
  scene.environment = new T.PMREMGenerator(renderer).fromScene(env, .04).texture;

  const W = 2, H = 2.86;
  const rounded = (w, h, r) => {
    const s = new T.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  };
  const slab = new T.ExtrudeGeometry(rounded(W, H, .16), { depth: .06, bevelSize: .02, bevelThickness: .02, bevelSegments: 3 });
  const face = new T.ShapeGeometry(rounded(W - .12, H - .12, .12));
  const pos = face.attributes.position, uv = face.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / (W - .12) + .5, pos.getY(i) / (H - .12) + .5);
  const edge = new T.BufferGeometry().setFromPoints(rounded(W + .04, H + .04, .18).getPoints(12));

  const load = new T.TextureLoader();
  const maps = await Promise.all([1, 2, 3, 4].map(i => load.loadAsync(`card-${i}.webp`)));
  const fan = new T.Group();
  maps.forEach((map, i) => {
    map.colorSpace = T.SRGBColorSpace;
    const card = new T.Group(), k = i - 1.5;
    card.add(new T.Mesh(slab, new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .22, roughness: .08, clearcoat: 1, depthWrite: false })));
    const shot = new T.Mesh(face, new T.MeshBasicMaterial({ map })); shot.position.z = .09; card.add(shot);
    const rim = new T.LineLoop(edge, new T.LineBasicMaterial({ color: ink(), transparent: true, opacity: .7 })); rim.position.z = .095; card.add(rim);
    card.position.set(k * 1.05, -Math.abs(k) * .16, i * .22);
    card.rotation.set(0, -.22, -k * .11);
    fan.add(card);
  });
  scene.add(fan);

  let visible = true, px = 0;
  const size = () => {
    const w = box.clientWidth, h = box.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // jarak kamera dibuat pas supaya kipas tidak terpotong
    camera.position.z = Math.max(9.4, 12 / camera.aspect);
    camera.updateProjectionMatrix();
  };
  size();
  addEventListener('resize', size);
  addEventListener('pointermove', e => { px = e.clientX / innerWidth - .5; }, { passive: true });
  new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(box);

  const draw = t => {
    if (!visible) return;
    fan.rotation.y += (px * .35 - fan.rotation.y) * .05;
    fan.position.y = Math.sin(t / 1400) * .05;
    fan.children.forEach(c => c.children[2].material.color.set(ink()));
    renderer.render(scene, camera);
  };
  draw(0);
  box.appendChild(canvas);
  box.classList.add('live');
  return draw;
}
