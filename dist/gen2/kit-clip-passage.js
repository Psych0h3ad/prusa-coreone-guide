// Community rendering code: MIT License
import * as THREE from 'three';

// Clip cross-section coordinates: Prusa Research CORE One CAD, clip 857,
// Open Community License v1 (see dist/licenses/OCL-1.0.txt).
const outline = [[-1.2398,-50.0417],[-2.4469,-51.2488],[-2.496,-51.2919],[-2.5504,-51.3283],[-2.6091,-51.3572],[-2.671,-51.3782],[-2.7351,-51.391],[-2.8004,-51.3953],[-14.7373,-51.3953],[-14.8026,-51.391],[-14.8667,-51.3782],[-14.9287,-51.3572],[-14.9873,-51.3283],[-15.0417,-51.2919],[-15.0909,-51.2488],[-18.298,-48.0417],[-18.3491,-47.9815],[-18.3802,-47.9333],[-18.4144,-47.8568],[-18.4259,-47.823],[-18.438,-47.7669],[-18.4434,-47.7098],[-18.4444,-46.3953],[-18.4402,-46.33],[-18.4274,-46.2658],[-18.4064,-46.2039],[-18.3775,-46.1453],[-18.3411,-46.0909],[-18.298,-46.0417],[-18.2488,-45.9986],[-18.1944,-45.9622],[-18.1358,-45.9333],[-18.0739,-45.9123],[-18.0097,-45.8995],[-17.9444,-45.8953],[-16.9444,-45.8953],[-16.8792,-45.8995],[-16.815,-45.9123],[-16.7531,-45.9333],[-16.6944,-45.9622],[-16.6401,-45.9986],[-16.5909,-46.0417],[-16.5478,-46.0909],[-16.528,-46.1205],[-16.5114,-46.1453],[-16.4825,-46.2039],[-16.4615,-46.2658],[-16.4487,-46.33],[-16.4444,-46.3953],[-16.4444,-46.8597],[-16.4402,-46.925],[-16.4274,-46.9891],[-16.4064,-47.0511],[-16.3775,-47.1097],[-16.3411,-47.1641],[-16.298,-47.2133],[-14.2625,-49.2488],[-14.2133,-49.2919],[-14.1589,-49.3283],[-14.1003,-49.3572],[-14.0383,-49.3782],[-13.9742,-49.391],[-13.9089,-49.3953],[-11.1049,-49.3953],[-11.037,-49.3906],[-10.9703,-49.3768],[-10.9061,-49.354],[-10.8456,-49.3227],[-10.7899,-49.2835],[-10.74,-49.237],[-10.6969,-49.1843],[-10.6614,-49.1261],[-10.6342,-49.0637],[-10.6156,-48.9981],[-10.6105,-48.9613],[-10.6062,-48.9307],[-10.606,-48.8626],[-10.6151,-48.795],[-10.6333,-48.7294],[-10.6602,-48.6668],[-10.6954,-48.6085],[-13.8463,-44.1085],[-13.8893,-44.0552],[-13.9393,-44.0083],[-13.9952,-43.9686],[-14.0559,-43.937],[-14.1205,-43.9139],[-14.1875,-43.8999],[-14.2559,-43.8953],[-26.1444,-43.8953],[-26.4444,-43.5953],[-26.4444,-35.6953],[-12.9444,-35.6953],[-12.9444,-41.3953],[-11.9444,-41.3953],[-11.9444,-43.8953],[-11.5336,-44.482],[-11.4905,-44.5353],[-11.4406,-44.5823],[-11.3847,-44.6219],[-11.3239,-44.6535],[-11.2594,-44.6766],[-11.1923,-44.6906],[-11.124,-44.6953],[-1.5933,-44.6953],[-1.528,-44.6995],[-1.4639,-44.7123],[-1.402,-44.7333],[-1.3433,-44.7622],[-1.2889,-44.7986],[-1.2398,-44.8417],[-1.1966,-44.8909],[-1.1603,-44.9453],[-1.1314,-45.0039],[-1.1103,-45.0658],[-1.0976,-45.13],[-1.0933,-45.1953],[-1.0933,-45.6953],[-1.1019,-45.8258],[-1.1274,-45.9541],[-1.1694,-46.0779],[-1.2273,-46.1953],[-1.3,-46.304],[-1.3862,-46.4024],[-1.4845,-46.4886],[-1.5933,-46.5613],[-1.7106,-46.6191],[-1.8345,-46.6612],[-1.9628,-46.6867],[-2.0933,-46.6953],[-2.5933,-46.6953],[-2.6586,-46.691],[-2.7227,-46.6782],[-2.7846,-46.6572],[-2.8113,-46.644],[-2.8433,-46.6283],[-2.8977,-46.5919],[-2.9469,-46.5488],[-2.99,-46.4996],[-3.0627,-46.3909],[-3.1058,-46.3417],[-3.155,-46.2986],[-3.2093,-46.2622],[-3.268,-46.2333],[-3.3299,-46.2123],[-3.3941,-46.1995],[-3.4593,-46.1953],[-7.0933,-46.1953],[-7.1586,-46.1995],[-7.2227,-46.2123],[-7.2509,-46.2218],[-7.2846,-46.2333],[-7.3433,-46.2622],[-7.3977,-46.2986],[-7.4469,-46.3417],[-7.49,-46.3909],[-7.5263,-46.4453],[-7.5552,-46.5039],[-7.5763,-46.5658],[-7.589,-46.63],[-7.5933,-46.6953],[-7.5933,-48.8953],[-7.589,-48.9605],[-7.5763,-49.0247],[-7.5552,-49.0866],[-7.5263,-49.1453],[-7.49,-49.1996],[-7.4469,-49.2488],[-7.3977,-49.2919],[-7.3433,-49.3283],[-7.3113,-49.344],[-7.2846,-49.3572],[-7.2227,-49.3782],[-7.1586,-49.391],[-7.0933,-49.3953],[-3.6288,-49.3953],[-3.5636,-49.391],[-3.4994,-49.3782],[-3.4375,-49.3572],[-3.3788,-49.3283],[-3.3245,-49.2919],[-3.2398,-49.2133],[-3.1966,-49.1641],[-3.1603,-49.1097],[-3.1314,-49.0511],[-3.1103,-48.9891],[-3.0976,-48.925],[-3.0933,-48.8597],[-3.0933,-48.6953],[-3.089,-48.63],[-3.0763,-48.5658],[-3.0552,-48.5039],[-3.0263,-48.4453],[-2.99,-48.3909],[-2.9469,-48.3417],[-2.8977,-48.2986],[-2.8433,-48.2622],[-2.7846,-48.2333],[-2.7227,-48.2123],[-2.6586,-48.1995],[-2.5933,-48.1953],[-2.0933,-48.1953],[-1.9628,-48.2038],[-1.8345,-48.2293],[-1.7106,-48.2714],[-1.5933,-48.3292],[-1.534,-48.3689],[-1.4845,-48.4019],[-1.3862,-48.4881],[-1.3,-48.5865],[-1.2273,-48.6953],[-1.1957,-48.7592],[-1.1694,-48.8126],[-1.1274,-48.9364],[-1.1019,-49.0647],[-1.0933,-49.1953],[-1.0933,-49.6881],[-1.0976,-49.7534],[-1.1103,-49.8176],[-1.1314,-49.8795],[-1.1603,-49.9381],[-1.1966,-49.9925],[-1.2398,-50.0417]];

export const CUT_END = 0.55;

// Role-coded cable colors (derived from scene materials when present).
const TRACKS = [
  { id: 'T0', radius: 0.475, color: 0xe2e8f0, pts: [[-22, -44.9], [-16.5, -45.3], [-13.32, -46.19]] },
  { id: 'T1', radius: 0.475, color: 0x94a3b8, pts: [[-22, -44.9], [-16.5, -45.3], [-15.9, -45.8], [-13.8, -48.68]] },
  { id: 'H1', radius: 0.875, color: 0xdc2626, pts: [[-22, -44.9], [-16.5, -44.9], [-14.42, -45.12]] },
  { id: 'H0', radius: 0.875, color: 0x991b1b, pts: [[-22, -44.9], [-16.5, -44.9], [-16.35, -44.95]] },
];

export function clipClock(globalProgress) {
  const g = Math.max(0, Math.min(1, Number(globalProgress) || 0));
  const actor = g < 0.5 ? 0 : 1;
  const local = g >= 1 ? 1 : (g < 0.5 ? g * 2 : (g - 0.5) * 2);
  if (local < CUT_END) {
    return {
      actor,
      phase: 'cutaway',
      cut: Math.min(1, local / CUT_END),
      seat: 0,
      seat2: actor,
    };
  }
  const seat = local >= 1 ? 1 : Math.max(0, Math.min(1, (local - CUT_END) / (1 - CUT_END)));
  return {
    actor,
    phase: 'seat',
    cut: 1,
    seat,
    seat2: actor + seat,
  };
}

function samplePolyline(pts, u) {
  if (u <= 0) return [pts[0][0], pts[0][1]];
  if (u >= 1) return [pts[pts.length - 1][0], pts[pts.length - 1][1]];
  const segs = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const len = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    segs.push(len);
    total += len;
  }
  let s = u * total;
  for (let i = 0; i < segs.length; i++) {
    if (s <= segs[i] || i === segs.length - 1) {
      const f = segs[i] > 0 ? Math.min(1, s / segs[i]) : 1;
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f];
    }
    s -= segs[i];
  }
  return [pts[pts.length - 1][0], pts[pts.length - 1][1]];
}

function slotU(cut, start, end, pad = 0.1) {
  if (cut < start) return -1;
  const local = (cut - start) / (end - start);
  if (local <= pad) return 0;
  if (local >= 1 - pad) return 1;
  return (local - pad) / (1 - 2 * pad);
}

export function clipWireStates(op, globalProgress) {
  const clk = clipClock(globalProgress);
  const isHeater = op === 'heater' || op === 1 || (op == null && clk.actor === 1);
  const cut = clk.cut;
  const us = isHeater
    ? [1, 1, slotU(cut, 0, 0.5), slotU(cut, 0.5, 1)]
    : [slotU(cut, 0, 0.5), slotU(cut, 0.5, 1), -1, -1];
  return TRACKS.map((tr, i) => {
    const visible = us[i] >= 0;
    const u = visible ? us[i] : 0;
    const [x, y] = samplePolyline(tr.pts, u);
    return { id: tr.id, radius: tr.radius, visible, x, y, u };
  });
}

function isClipEligible(viewer) {
  return !!(
    viewer?.operationScene?.plan?.gen2KitConnection &&
    !viewer.operationScene.full &&
    viewer.state?.flow === 'build' &&
    !viewer.state?.explore &&
    viewer.state?.comparison !== 'before'
  );
}

export function isClipCutaway(viewer) {
  return isClipEligible(viewer) && clipClock(viewer.operationProgress).phase === 'cutaway';
}

export function clipStageLabel(viewer, actor) {
  if (!isClipEligible(viewer)) return '';
  const clk = clipClock(viewer.operationProgress);
  if (clk.phase === 'cutaway') {
    const wire = clk.cut < 0.5 ? '1本目' : '2本目';
    return clk.actor === 1
      ? `ヒーター配線（P1・クリップ断面 ${wire}）`
      : `温度センサー配線（J1・クリップ断面 ${wire}）`;
  }
  return actor?.label || '';
}

const HIDE_SEL = '#hotspots,.work-detail,#selected-card,.stage-tools,.stage-utilities,.camera-presets,.view-presets,#camera-presets,#compact-view-toggle';

function shadeHex(hex, factor) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(factor);
  return c.getHex();
}

function resolveWireColors(viewer) {
  let thermHex = null;
  let heatHex = null;
  viewer?.scene?.traverse?.((obj) => {
    if (!obj?.isMesh || !obj.material) return;
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    const hex = mat?.color?.getHex?.();
    if (typeof hex !== 'number') return;
    const tag = `${obj.name || ''} ${mat.name || ''}`.toLowerCase();
    if (tag.includes('clip')) return;
    if (thermHex === null && (tag.includes('thermistor') || tag.includes('sensor') || /\bj1\b/.test(tag))) thermHex = hex;
    if (heatHex === null && (tag.includes('heater') || /\bp1\b/.test(tag))) heatHex = hex;
  });
  return [
    thermHex ?? TRACKS[0].color,
    thermHex != null ? shadeHex(thermHex, 0.82) : TRACKS[1].color,
    heatHex ?? TRACKS[2].color,
    heatHex != null ? shadeHex(heatHex, 0.72) : TRACKS[3].color,
  ];
}

export class ClipPassage {
  constructor() {
    this.scene = this.camera = null;
    this.wires = [];
    this.disposables = [];
    this.hidden = [];
    this.active = false;
  }

  init(viewer) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf3f5f8);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x64748b, 1.1));
    const key = new THREE.DirectionalLight(0xffffff, 1.0);
    key.position.set(12, 18, 30);
    scene.add(key);

    let cx = -13.77;
    let cy = -43.55;
    if (Array.isArray(outline) && outline.length >= 3) {
      const shape = new THREE.Shape();
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      outline.forEach(([x, y], i) => {
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      });
      shape.closePath();
      cx = (minX + maxX) / 2;
      cy = (minY + maxY) / 2;
      const geom = new THREE.ExtrudeGeometry(shape, { depth: 2, bevelEnabled: false });
      const mat = new THREE.MeshStandardMaterial({ color: 0x2f353d, roughness: 0.72, metalness: 0.08 });
      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.z = -1;
      scene.add(mesh);
      this.disposables.push(geom, mat);
    }

    const colors = resolveWireColors(viewer);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xe6a87c });
    this.disposables.push(coreMat);
    this.wires = TRACKS.map((tr, i) => {
      const geom = new THREE.CylinderGeometry(tr.radius, tr.radius, 2.5, 20);
      geom.rotateX(Math.PI / 2);
      const mat = new THREE.MeshStandardMaterial({ color: colors[i], roughness: 0.45, metalness: 0.1 });
      const mesh = new THREE.Mesh(geom, mat);
      const coreGeom = new THREE.CircleGeometry(tr.radius * 0.28, 16);
      const core = new THREE.Mesh(coreGeom, coreMat);
      core.position.z = 1.26;
      mesh.add(core);
      mesh.visible = false;
      scene.add(mesh);
      this.disposables.push(geom, mat, coreGeom);
      return mesh;
    });

    const cam = new THREE.OrthographicCamera(-16.5, 16.5, 11.5, -11.5, 0.1, 200);
    cam.up.set(0, 1, 0);
    cam.position.set(cx + 3.5, cy + 4.5, 40);
    cam.lookAt(cx, cy, 0);
    this.scene = scene;
    this.camera = cam;
  }

  setHidden(viewer, hide) {
    if (hide === this.active) return;
    if (!hide) {
      for (const [el, prev] of this.hidden) el.style.visibility = prev;
      this.hidden = [];
      this.active = false;
      return;
    }
    const dom = viewer?.renderer?.domElement;
    const root =
      dom?.closest?.('#stage') ||
      (typeof document !== 'undefined' ? document.querySelector('#stage') : null) ||
      dom?.parentElement;
    if (!root) return;
    const els = new Set(root.querySelectorAll(HIDE_SEL));
    if (viewer?.workDetail?.element) els.add(viewer.workDetail.element);
    for (const el of els) {
      if (dom && (el === dom || el.contains?.(dom))) continue;
      this.hidden.push([el, el.style.visibility]);
      el.style.visibility = 'hidden';
    }
    this.active = true;
  }

  render(viewer) {
    if (!isClipEligible(viewer)) {
      if (this.scene || this.active) this.dispose();
      return false;
    }
    const clk = clipClock(viewer.operationProgress);
    if (clk.phase !== 'cutaway') {
      this.setHidden(viewer, false);
      return false;
    }
    if (!this.scene) this.init(viewer);
    this.setHidden(viewer, true);

    const renderer = viewer.renderer;
    const dom = renderer.domElement;
    const aspect = (dom.clientWidth || dom.width || 1) / Math.max(1, dom.clientHeight || dom.height || 1);
    const halfH = Math.max(11.5, 16.5 / Math.max(aspect, 0.25));
    const halfW = halfH * aspect;
    Object.assign(this.camera, { left: -halfW, right: halfW, top: halfH, bottom: -halfH });
    this.camera.updateProjectionMatrix();

    clipWireStates(clk.actor, viewer.operationProgress).forEach((st, i) => {
      this.wires[i].visible = st.visible;
      if (st.visible) this.wires[i].position.set(st.x, st.y, 0);
    });

    const prevAutoClear = renderer.autoClear;
    const prevScissorTest = typeof renderer.getScissorTest === 'function' ? renderer.getScissorTest() : false;
    try {
      renderer.autoClear = true;
      renderer.setScissorTest(false);
      renderer.render(this.scene, this.camera);
    } finally {
      renderer.autoClear = prevAutoClear;
      renderer.setScissorTest(prevScissorTest);
    }
    return true;
  }

  dispose() {
    this.setHidden(null, false);
    for (const d of this.disposables) d.dispose();
    this.disposables = [];
    this.wires = [];
    this.scene = this.camera = null;
  }
}
