/* ===== 3D globe ===== */
const Globe = (() => {
  if(!window.THREE) return null;
  const canvas = $("#globe"), stage = $("#heroStage");
  let renderer;
  try { renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true}); } catch(e){ canvas.hidden = true; return null; }
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, .1, 100);
  camera.position.set(0, 0, 8.4);
  const R = 2;
  const world = new THREE.Group(); scene.add(world);
  world.rotation.x = .38;

  const tok = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const ll = (lat, lon, r = R) => {
    const p = (90 - lat) * Math.PI/180, t = (lon + 180) * Math.PI/180;
    return new THREE.Vector3(-r*Math.sin(p)*Math.cos(t), r*Math.cos(p), r*Math.sin(p)*Math.sin(t));
  };

  // occluding core + atmosphere ring
  const coreMat = new THREE.MeshBasicMaterial({});
  world.add(new THREE.Mesh(new THREE.SphereGeometry(R*.985, 64, 64), coreMat));

  // dotted sphere (fibonacci lattice)
  const N = 2600, pos = new Float32Array(N*3);
  for(let i = 0; i < N; i++){
    const y = 1 - (i/(N-1))*2, rad = Math.sqrt(1 - y*y), th = i * 2.39996323;
    pos[i*3] = Math.cos(th)*rad*R; pos[i*3+1] = y*R; pos[i*3+2] = Math.sin(th)*rad*R;
  }
  const dotGeo = new THREE.BufferGeometry(); dotGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const dotMat = new THREE.PointsMaterial({size:.028, transparent:true, opacity:.55});
  world.add(new THREE.Points(dotGeo, dotMat));

  // latitude rings
  const ringMat = new THREE.LineBasicMaterial({transparent:true, opacity:.18});
  [-60,-30,0,30,60].forEach(lat => {
    const pts = []; for(let lon = -180; lon <= 180; lon += 4) pts.push(ll(lat, lon, R*1.002));
    world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), ringMat));
  });

  // routes from Vancouver
  const HUB = [49.28, -123.12];
  const PORTS = [[23.02,72.57],[31.23,121.47],[25.2,55.27],[51.92,4.48],[6.45,3.39],[-23.96,-46.33],[-33.87,151.21],[1.29,103.85],[29.76,-95.37],[35.68,139.69],[-26.2,28.04],[41.0,28.97]];
  const laneMat = new THREE.LineBasicMaterial({transparent:true, opacity:.85});
  const hubMat = new THREE.MeshBasicMaterial({}), portMat = new THREE.MeshBasicMaterial({}), shipMat = new THREE.MeshBasicMaterial({});
  const a = ll(...HUB);
  const hub = new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 16), hubMat); hub.position.copy(a); world.add(hub);
  const halo = new THREE.Mesh(new THREE.RingGeometry(.1, .14, 32), new THREE.MeshBasicMaterial({transparent:true, opacity:.6, side:THREE.DoubleSide}));
  halo.position.copy(a.clone().multiplyScalar(1.01)); halo.lookAt(a.clone().multiplyScalar(2)); world.add(halo);
  const ships = PORTS.map((pt, i) => {
    const b = ll(...pt);
    const mid = a.clone().add(b);
    if(mid.length() < .01) mid.set(0, 1, 0);
    mid.normalize().multiplyScalar(R + a.distanceTo(b) * .32);
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(80)), laneMat));
    const port = new THREE.Mesh(new THREE.SphereGeometry(.035, 12, 12), portMat); port.position.copy(b); world.add(port);
    const ship = new THREE.Mesh(new THREE.SphereGeometry(.03, 10, 10), shipMat); world.add(ship);
    return {curve, ship, t: i / PORTS.length, speed: .0016 + (i % 4) * .0004};
  });

  function paint(){
    coreMat.color.set(tok("--wash") || "#E3EBE9");
    dotMat.color.set(tok("--muted") || "#55666B");
    ringMat.color.set(tok("--teal") || "#0C6466");
    laneMat.color.set(tok("--teal") || "#0C6466");
    portMat.color.set(tok("--teal") || "#0C6466");
    shipMat.color.set(tok("--ink") || "#0D1E24");
    hubMat.color.set(tok("--amber") || "#B9780F");
    halo.material.color.set(tok("--amber") || "#B9780F");
  }
  paint();
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { paint(); once(); });
  new MutationObserver(() => { paint(); once(); }).observe(document.documentElement, {attributes:true, attributeFilter:["data-theme"]});

  function size(){
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if(!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w/h;
    camera.position.z = w/h < 1 ? 8.4 / (w/h) * .85 : 8.4;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(() => { size(); once(); }).observe(stage);

  // drag to spin
  let dragging = false, lx = 0, vel = .0018;
  world.rotation.y = 4.1;
  canvas.addEventListener("pointerdown", e => { dragging = true; lx = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", e => { if(!dragging) return; const dx = e.clientX - lx; lx = e.clientX; world.rotation.y += dx * .008; vel = dx * .0006; once(); });
  canvas.addEventListener("pointerup", () => { dragging = false; });

  function once(){ renderer.render(scene, camera); }
  let running = false;
  function frame(){
    if(!running) return;
    if(!dragging){ vel += (.0018 - vel) * .02; world.rotation.y += vel; }
    ships.forEach(s => { s.t = (s.t + s.speed) % 1; s.ship.position.copy(s.curve.getPoint(s.t)); });
    halo.scale.setScalar(1 + .25 * Math.sin(performance.now() / 500));
    once(); requestAnimationFrame(frame);
  }
  ships.forEach(s => s.ship.position.copy(s.curve.getPoint(s.t)));
  size(); once();
  return {
    play(){ if(reduceMotion){ size(); once(); return; } if(!running){ running = true; size(); requestAnimationFrame(frame); } },
    pause(){ running = false; }
  };
})();
if(Globe){ Globe.play(); document.addEventListener("visibilitychange", () => document.hidden ? Globe.pause() : Globe.play()); }
else { const st = $("#heroStage"); st.style.minHeight = "0"; const m = st.querySelector(".manifest"); m.style.position = "relative"; $("#globe").hidden = true; }
