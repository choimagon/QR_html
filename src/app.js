import * as THREE from "./vendor/three.module.js";

const sceneCanvas = document.querySelector("#scene3d");
const topCanvas = document.querySelector("#topView");
const resetButton = document.querySelector("#resetButton");
const speedValue = document.querySelector("#speedValue");
const steerValue = document.querySelector("#steerValue");
const driveValue = document.querySelector("#driveValue");
const cableForceLabel = document.querySelector("#cableForceLabel");
const trailerForceLabel = document.querySelector("#trailerForceLabel");
const quadrupedDirectionLabel = document.querySelector("#quadrupedDirectionLabel");
const trailerDirectionLabel = document.querySelector("#trailerDirectionLabel");

const state = {
  position: new THREE.Vector3(0, 0, 0),
  pullPoint: new THREE.Vector3(0, 0, 0),
  pullTarget: new THREE.Vector3(0, 0, 0),
  heading: 0,
  speed: 0,
  steer: 0,
  targetSteer: 0,
  cableSpan: 0,
  cableTension: 0,
  visualTension: 0,
  cableForceDirection: new THREE.Vector3(0, 0, 1),
  trailerForceDirection: new THREE.Vector3(0, 0, 1),
  quadrupedMoveDirection: new THREE.Vector3(0, 0, 1),
  quadrupedHeading: 0,
  pointerActive: false,
  massSelected: false,
  keyboardMove: { w: false, a: false, s: false, d: false },
};

const trailer = {
  bodyLength: 5.4,
  bodyWidth: 2.5,
  bedHeight: 0.72,
  hitchLength: 2.0,
  frontAxleZ: 1.72,
  rearAxleZ: -1.72,
  track: 2.72,
  wheelRadius: 0.46,
  wheelWidth: 0.34,
  maxSteer: THREE.MathUtils.degToRad(34),
  wheelBase: 3.44,
  hitchZ: 4.7,
  cableLength: 3.2,
  pullGain: 2.8,
  cableMaxTension: 3.8,
  forceScale: 0.62,
  keyboardMoveSpeed: 3.1,
  quadrupedWidth: 2.85,
  quadrupedLength: 4.65,
  quadrupedHeight: 0.42,
  quadrupedClearance: 0.22,
};

const renderer = new THREE.WebGLRenderer({
  canvas: sceneCanvas,
  antialias: true,
  alpha: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x111820, 16, 46);

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
camera.position.set(7.5, 5.4, 8.5);

const cameraTarget = new THREE.Vector3();
const baseCameraOffset = new THREE.Vector3(7.2, 5.2, 8.4);
const cameraControl = {
  yaw: Math.atan2(baseCameraOffset.x, baseCameraOffset.z),
  pitch: Math.asin(baseCameraOffset.y / baseCameraOffset.length()),
  distance: baseCameraOffset.length(),
  pan: new THREE.Vector3(),
  isOrbiting: false,
  isPanning: false,
  lastX: 0,
  lastY: 0,
  minPitch: THREE.MathUtils.degToRad(8),
  maxPitch: THREE.MathUtils.degToRad(78),
  minDistance: 5.6,
  maxDistance: 25,
};

const hemi = new THREE.HemisphereLight(0xb7d7ff, 0x27313a, 1.9);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xffffff, 2.6);
sun.position.set(-5, 9, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -18;
sun.shadow.camera.right = 18;
sun.shadow.camera.top = 18;
sun.shadow.camera.bottom = -18;
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(160, 160),
  new THREE.MeshStandardMaterial({
    color: 0x1d252f,
    roughness: 0.92,
    metalness: 0.05,
  }),
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const grid = new THREE.GridHelper(160, 80, 0x465463, 0x2a3541);
grid.position.y = 0.01;
scene.add(grid);

const trailerGroup = new THREE.Group();
scene.add(trailerGroup);

const materials = {
  frame: new THREE.MeshStandardMaterial({
    color: 0x334250,
    roughness: 0.52,
    metalness: 0.45,
  }),
  deck: new THREE.MeshStandardMaterial({
    color: 0x607384,
    roughness: 0.5,
    metalness: 0.25,
  }),
  rail: new THREE.MeshStandardMaterial({
    color: 0x91a3b5,
    roughness: 0.45,
    metalness: 0.35,
  }),
  hitch: new THREE.MeshStandardMaterial({
    color: 0x86d8f4,
    roughness: 0.32,
    metalness: 0.28,
    emissive: 0x123747,
    emissiveIntensity: 0.3,
  }),
  wheel: new THREE.MeshStandardMaterial({
    color: 0x14181e,
    roughness: 0.68,
    metalness: 0.12,
  }),
  tireLine: new THREE.MeshStandardMaterial({
    color: 0x697683,
    roughness: 0.62,
    metalness: 0.2,
  }),
  hub: new THREE.MeshStandardMaterial({
    color: 0xaebdcc,
    roughness: 0.38,
    metalness: 0.4,
  }),
  cable: new THREE.LineBasicMaterial({
    color: 0xff4f5e,
    transparent: true,
    opacity: 0.95,
  }),
  cableBody: new THREE.MeshStandardMaterial({
    color: 0xff4052,
    roughness: 0.32,
    metalness: 0.08,
    emissive: 0x6b0712,
    emissiveIntensity: 0.65,
  }),
  pullMass: new THREE.MeshStandardMaterial({
    color: 0xff3548,
    roughness: 0.36,
    metalness: 0.08,
    emissive: 0x520710,
    emissiveIntensity: 0.35,
  }),
  quadrupedBase: new THREE.MeshStandardMaterial({
    color: 0xff5564,
    roughness: 0.42,
    metalness: 0.08,
    transparent: true,
    opacity: 0.42,
    emissive: 0x421018,
    emissiveIntensity: 0.22,
  }),
  quadrupedFoot: new THREE.MeshStandardMaterial({
    color: 0x202833,
    roughness: 0.55,
    metalness: 0.12,
  }),
  forceOrange: new THREE.MeshBasicMaterial({
    color: 0xff9f1a,
    transparent: true,
    opacity: 0.92,
  }),
  forceGreen: new THREE.MeshBasicMaterial({
    color: 0x39e26f,
    transparent: true,
    opacity: 0.92,
  }),
  directionQuadruped: new THREE.MeshBasicMaterial({
    color: 0xb47cff,
    transparent: true,
    opacity: 0.92,
  }),
};

const wheelRefs = [];
const frontWheelPivots = [];
const cablePointCount = 18;
const cablePoints = Array.from({ length: cablePointCount }, () => new THREE.Vector3());
const cableGeometry = new THREE.BufferGeometry().setFromPoints(cablePoints);
const cableLine = new THREE.Line(cableGeometry, materials.cable);
scene.add(cableLine);

const cableSegmentGeometry = new THREE.CylinderGeometry(0.065, 0.065, 1, 14);
const cableSegments = Array.from({ length: cablePointCount - 1 }, () => {
  const segment = new THREE.Mesh(cableSegmentGeometry, materials.cableBody);
  segment.castShadow = true;
  scene.add(segment);
  return segment;
});

const pullMass3d = new THREE.Mesh(
  new THREE.SphereGeometry(0.2, 24, 16),
  materials.pullMass,
);
pullMass3d.castShadow = true;
pullMass3d.receiveShadow = true;
scene.add(pullMass3d);

const quadrupedBase3d = new THREE.Group();
scene.add(quadrupedBase3d);

const quadrupedBasePlate = new THREE.Mesh(
  new THREE.BoxGeometry(trailer.quadrupedWidth, trailer.quadrupedHeight, trailer.quadrupedLength),
  materials.quadrupedBase,
);
quadrupedBasePlate.position.y = trailer.quadrupedHeight / 2 + 0.08;
quadrupedBasePlate.castShadow = true;
quadrupedBasePlate.receiveShadow = true;
quadrupedBase3d.add(quadrupedBasePlate);

for (const x of [-1, 1]) {
  for (const z of [-1, 1]) {
    const foot = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.18, 0.24),
      materials.quadrupedFoot,
    );
    foot.position.set(
      x * trailer.quadrupedWidth * 0.38,
      0.1,
      z * trailer.quadrupedLength * 0.34,
    );
    foot.castShadow = true;
    foot.receiveShadow = true;
    quadrupedBase3d.add(foot);
  }
}

const cableForceArrow = new THREE.ArrowHelper(
  new THREE.Vector3(0, 0, 1),
  new THREE.Vector3(0, 1.12, 0),
  1,
  0xff9f1a,
  0.28,
  0.16,
);
scene.add(cableForceArrow);

const trailerForceArrow = new THREE.ArrowHelper(
  new THREE.Vector3(0, 0, 1),
  new THREE.Vector3(0, 1.12, 0),
  1,
  0x39e26f,
  0.28,
  0.16,
);
scene.add(trailerForceArrow);

const quadrupedDirectionArrow = new THREE.ArrowHelper(
  new THREE.Vector3(0, 0, 1),
  new THREE.Vector3(0, 1.12, 0),
  1,
  0xb47cff,
  0.28,
  0.16,
);
scene.add(quadrupedDirectionArrow);

const trailerDirectionArrow = new THREE.ArrowHelper(
  new THREE.Vector3(0, 0, 1),
  new THREE.Vector3(0, 1.12, 0),
  1,
  0x5df0ff,
  0.28,
  0.16,
);
scene.add(trailerDirectionArrow);

function makeBox(name, size, position, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z), material);
  mesh.name = name;
  mesh.position.copy(position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  trailerGroup.add(mesh);
  return mesh;
}

function addTrailerBody() {
  makeBox(
    "low rectangular trailer bed",
    new THREE.Vector3(trailer.bodyWidth, 0.32, trailer.bodyLength),
    new THREE.Vector3(0, trailer.bedHeight, 0),
    materials.deck,
  );

  makeBox(
    "left chassis rail",
    new THREE.Vector3(0.18, 0.24, trailer.bodyLength + 0.18),
    new THREE.Vector3(-0.92, 0.42, 0),
    materials.frame,
  );
  makeBox(
    "right chassis rail",
    new THREE.Vector3(0.18, 0.24, trailer.bodyLength + 0.18),
    new THREE.Vector3(0.92, 0.42, 0),
    materials.frame,
  );

  for (const z of [-2.2, -0.75, 0.75, 2.2]) {
    makeBox(
      "cross member",
      new THREE.Vector3(trailer.bodyWidth + 0.12, 0.22, 0.16),
      new THREE.Vector3(0, 0.43, z),
      materials.frame,
    );
  }

  makeBox(
    "front steering axle",
    new THREE.Vector3(trailer.track, 0.14, 0.14),
    new THREE.Vector3(0, 0.47, trailer.frontAxleZ),
    materials.hitch,
  );
  makeBox(
    "rear free axle",
    new THREE.Vector3(trailer.track, 0.16, 0.16),
    new THREE.Vector3(0, 0.47, trailer.rearAxleZ),
    materials.frame,
  );

  const drawbar = new THREE.Group();
  drawbar.position.set(0, 0.58, trailer.bodyLength / 2 + trailer.hitchLength / 2 - 0.08);
  trailerGroup.add(drawbar);

  const leftArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.16, trailer.hitchLength),
    materials.hitch,
  );
  leftArm.position.x = -0.34;
  leftArm.rotation.y = THREE.MathUtils.degToRad(-8);
  leftArm.castShadow = true;
  drawbar.add(leftArm);

  const rightArm = leftArm.clone();
  rightArm.position.x = 0.34;
  rightArm.rotation.y = THREE.MathUtils.degToRad(8);
  drawbar.add(rightArm);

  const coupler = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.16, 28),
    materials.hitch,
  );
  coupler.rotation.x = Math.PI / 2;
  coupler.position.set(0, 0, trailer.hitchLength / 2 + 0.08);
  coupler.castShadow = true;
  drawbar.add(coupler);

  const frontIndicator = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.055, 0.055),
    new THREE.MeshStandardMaterial({
      color: 0x54d8ff,
      emissive: 0x196c86,
      emissiveIntensity: 0.75,
      roughness: 0.28,
    }),
  );
  frontIndicator.name = "front cable hitch indicator";
  frontIndicator.position.set(0, 1.02, trailer.bodyLength / 2 + 0.48);
  frontIndicator.castShadow = true;
  trailerGroup.add(frontIndicator);
}

function makeWheel({ x, z, steering }) {
  const pivot = new THREE.Group();
  pivot.position.set(x, trailer.wheelRadius, z);
  trailerGroup.add(pivot);

  const wheel = new THREE.Group();
  pivot.add(wheel);

  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(trailer.wheelRadius, trailer.wheelRadius, trailer.wheelWidth, 40),
    materials.wheel,
  );
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  tire.receiveShadow = true;
  wheel.add(tire);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(trailer.wheelRadius * 0.38, trailer.wheelRadius * 0.38, trailer.wheelWidth + 0.03, 28),
    materials.hub,
  );
  hub.rotation.z = Math.PI / 2;
  hub.castShadow = true;
  wheel.add(hub);

  for (let i = 0; i < 8; i += 1) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(trailer.wheelRadius * 0.72, 0.035, 0.045),
      materials.tireLine,
    );
    spoke.rotation.z = i * (Math.PI / 4);
    spoke.castShadow = true;
    wheel.add(spoke);
  }

  wheelRefs.push(wheel);
  if (steering) frontWheelPivots.push(pivot);
}

function addSteeringArc() {
  const points = [];
  const radius = 1.15;
  for (let i = -34; i <= 34; i += 2) {
    const a = THREE.MathUtils.degToRad(i);
    points.push(new THREE.Vector3(Math.sin(a) * radius, 0, Math.cos(a) * radius));
  }

  const curve = new THREE.BufferGeometry().setFromPoints(points);
  const line = new THREE.Line(
    curve,
    new THREE.LineBasicMaterial({ color: 0x52c7ea, transparent: true, opacity: 0.68 }),
  );
  line.position.set(0, 1.08, trailer.bodyLength / 2 + 0.38);
  trailerGroup.add(line);
}

addTrailerBody();
makeWheel({ x: -trailer.track / 2, z: trailer.frontAxleZ, steering: true });
makeWheel({ x: trailer.track / 2, z: trailer.frontAxleZ, steering: true });
makeWheel({ x: -trailer.track / 2, z: trailer.rearAxleZ, steering: false });
makeWheel({ x: trailer.track / 2, z: trailer.rearAxleZ, steering: false });
addSteeringArc();

const top = {
  ctx: topCanvas.getContext("2d"),
  width: 1,
  height: 1,
  scale: 1,
  centerX: 0,
  centerY: 0,
  dragPoint: { x: 0, y: 0 },
};

function resizeRenderer() {
  const width = sceneCanvas.clientWidth;
  const height = sceneCanvas.clientHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / Math.max(height, 1);
  camera.fov = 42;
  camera.updateProjectionMatrix();

  const rect = topCanvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio, 2);
  top.width = Math.max(260, Math.round(rect.width * dpr));
  top.height = Math.max(260, Math.round(rect.height * dpr));
  topCanvas.width = top.width;
  topCanvas.height = top.height;
  top.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function resetTrailer() {
  state.position.set(0, 0, 0);
  state.heading = 0;
  state.quadrupedHeading = 0;
  state.speed = 0;
  state.steer = 0;
  state.targetSteer = 0;
  state.cableSpan = 0;
  state.cableTension = 0;
  state.visualTension = 0;
  state.massSelected = false;
  resetPullPoint();
  resetCameraView();
}

function trailerLocalToWorld(x, z) {
  const local = new THREE.Vector3(x, 0, z);
  local.applyAxisAngle(new THREE.Vector3(0, 1, 0), state.heading);
  return state.position.clone().add(local);
}

function trailerWorldToLocal(worldPoint) {
  const local = worldPoint.clone().sub(state.position);
  local.applyAxisAngle(new THREE.Vector3(0, 1, 0), -state.heading);
  return { x: local.x, z: local.z };
}

function getHitchWorld() {
  return trailerLocalToWorld(0, trailer.hitchZ);
}

function resetPullPoint() {
  const minZ = getQuadrupedMinLocalZ();
  const pullPoint = trailerLocalToWorld(0, Math.max(minZ, trailer.hitchZ + trailer.cableLength * 0.62));
  state.pullTarget.set(pullPoint.x, 0, pullPoint.z);
  state.pullPoint.set(pullPoint.x, 0, pullPoint.z);
}

function getQuadrupedMinLocalZ() {
  return trailer.hitchZ + getQuadrupedLocalZExtent() + trailer.quadrupedClearance;
}

function getQuadrupedRelativeHeading() {
  const raw = state.quadrupedHeading - state.heading;
  return Math.atan2(Math.sin(raw), Math.cos(raw));
}

function getQuadrupedLocalZExtent() {
  const relative = getQuadrupedRelativeHeading();
  return (
    Math.abs(Math.cos(relative)) * trailer.quadrupedLength * 0.5 +
    Math.abs(Math.sin(relative)) * trailer.quadrupedWidth * 0.5
  );
}

function updatePullConstraint() {
  const targetLocal = trailerWorldToLocal(state.pullTarget);
  const minZ = getQuadrupedMinLocalZ();
  if (targetLocal.z < minZ) {
    const correctedTarget = trailerLocalToWorld(targetLocal.x, minZ);
    state.pullTarget.set(correctedTarget.x, 0, correctedTarget.z);
  }

  const hitch = getHitchWorld();
  const targetVector = state.pullTarget.clone().sub(hitch);
  targetVector.y = 0;
  const targetDistance = targetVector.length();

  if (targetDistance > trailer.cableLength) {
    const targetDirection = targetVector.normalize();
    const constrained = hitch.clone().addScaledVector(targetDirection, trailer.cableLength);
    state.pullPoint.set(constrained.x, 0, constrained.z);
    state.cableTension = THREE.MathUtils.clamp(
      (targetDistance - trailer.cableLength) * trailer.pullGain,
      0,
      trailer.cableMaxTension,
    );
    state.cableForceDirection.copy(targetDirection);
    state.trailerForceDirection.copy(targetDirection);
    return;
  }

  state.pullPoint.copy(state.pullTarget);
  state.cableTension = 0;
  if (targetDistance > 0.001) {
    state.cableForceDirection.copy(targetVector.normalize());
    state.trailerForceDirection.copy(state.cableForceDirection);
  }
}

function setPullTargetFromLocal(localX, localZ) {
  const previousTarget = state.pullTarget.clone();
  const minZ = getQuadrupedMinLocalZ();
  const clampedX = THREE.MathUtils.clamp(localX, -5.2, 5.2);
  const clampedZ = THREE.MathUtils.clamp(localZ, minZ, trailer.hitchZ + 5.2);
  const worldPoint = trailerLocalToWorld(clampedX, clampedZ);
  const movement = worldPoint.clone().sub(previousTarget);
  movement.y = 0;
  if (movement.length() > 0.015) {
    const moveDirection = movement.normalize();
    state.quadrupedHeading = Math.atan2(moveDirection.x, moveDirection.z);
    state.quadrupedMoveDirection.copy(moveDirection);
  }
  state.pullTarget.set(worldPoint.x, 0, worldPoint.z);
  updatePullConstraint();
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function trailerToTop(x, z) {
  return {
    x: top.centerX - x * top.scale,
    y: top.centerY - z * top.scale,
  };
}

function updateTopTransform(cssW, cssH) {
  top.scale = Math.min(cssW, cssH) / 15.5;
  top.centerX = cssW / 2;
  top.centerY = cssH / 2 + trailer.hitchZ * top.scale;
}

function drawTopCable(ctx, start, end, tensionNorm, slackNorm) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy) || 1;
  const slack = slackNorm * 38 + (1 - tensionNorm) * 5;
  const normalX = -dy / length;
  const normalY = dx / length;
  const midX = (start.x + end.x) / 2 + normalX * slack;
  const midY = (start.y + end.y) / 2 + normalY * slack + slack * 0.34;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowColor = "rgba(255, 53, 72, 0.55)";
  ctx.shadowBlur = 10;
  ctx.strokeStyle = "rgba(0,0,0,0.55)";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.quadraticCurveTo(midX, midY, end.x, end.y);
  ctx.stroke();

  ctx.strokeStyle = tensionNorm > 0.02 ? "#ff4f5e" : "rgba(255, 91, 103, 0.55)";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.quadraticCurveTo(midX, midY, end.x, end.y);
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,255,255,0.58)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.quadraticCurveTo(midX, midY, end.x, end.y);
  ctx.stroke();
  ctx.restore();
}

function topDeltaFromWorldDirection(direction, lengthPx) {
  const local = direction.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -state.heading);
  const dx = -local.x;
  const dy = -local.z;
  const length = Math.hypot(dx, dy) || 1;
  return {
    x: (dx / length) * lengthPx,
    y: (dy / length) * lengthPx,
  };
}

function drawTopForceArrow(ctx, start, delta, color, label) {
  const end = {
    x: start.x + delta.x,
    y: start.y + delta.y,
  };
  const angle = Math.atan2(delta.y, delta.x);
  const head = 9;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowColor = color;
  ctx.shadowBlur = 8;
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(end.x, end.y);
  ctx.lineTo(end.x - Math.cos(angle - 0.55) * head, end.y - Math.sin(angle - 0.55) * head);
  ctx.lineTo(end.x - Math.cos(angle + 0.55) * head, end.y - Math.sin(angle + 0.55) * head);
  ctx.closePath();
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.font = "700 12px Inter, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const labelX = end.x + 8;
  const labelY = end.y - 2;
  const metrics = ctx.measureText(label);
  drawRoundedRect(ctx, labelX - 5, labelY - 10, metrics.width + 10, 20, 5);
  ctx.fillStyle = "rgba(8, 13, 18, 0.78)";
  ctx.fill();
  ctx.fillStyle = color;
  ctx.fillText(label, labelX, labelY);
  ctx.restore();
}

function offsetPoint(point, delta, amount) {
  const length = Math.hypot(delta.x, delta.y) || 1;
  return {
    x: point.x + (-delta.y / length) * amount,
    y: point.y + (delta.x / length) * amount,
  };
}

function drawTopQuadrupedBase(ctx, center, tensionNorm) {
  const width = trailer.quadrupedWidth * top.scale;
  const length = trailer.quadrupedLength * top.scale;
  const relativeHeading = getQuadrupedRelativeHeading();

  ctx.save();
  ctx.translate(center.x, center.y);
  ctx.rotate(-relativeHeading);

  drawRoundedRect(ctx, -width / 2, -length / 2, width, length, 6);
  ctx.fillStyle = "rgba(255, 72, 88, 0.24)";
  ctx.fill();
  ctx.strokeStyle = state.massSelected ? "#ffffff" : "rgba(255, 83, 99, 0.92)";
  ctx.lineWidth = state.massSelected ? 3 : 2;
  if (state.massSelected) ctx.setLineDash([7, 5]);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -length / 2 + 5);
  ctx.lineTo(0, length / 2 - 5);
  ctx.stroke();

  ctx.fillStyle = "#202833";
  const footW = 7;
  const footH = 9;
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      drawRoundedRect(
        ctx,
        sx * width * 0.34 - footW / 2,
        sy * length * 0.32 - footH / 2,
        footW,
        footH,
        3,
      );
      ctx.fill();
    }
  }

  if (tensionNorm > 0.02) {
    ctx.fillStyle = "rgba(255, 79, 94, 0.16)";
    ctx.beginPath();
    ctx.arc(0, 0, 18 + tensionNorm * 11, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function placeForceLabel(label, worldPosition, text) {
  const projected = worldPosition.clone().project(camera);
  const inFront = projected.z >= -1 && projected.z <= 1;

  if (!inFront) {
    label.style.display = "none";
    return;
  }

  const x = (projected.x * 0.5 + 0.5) * sceneCanvas.clientWidth;
  const y = (-projected.y * 0.5 + 0.5) * sceneCanvas.clientHeight;
  label.textContent = text;
  label.style.display = "block";
  label.style.transform = `translate(${x}px, ${y}px) translate(-50%, -135%)`;
}

function hideForceLabels() {
  cableForceLabel.style.display = "none";
  trailerForceLabel.style.display = "none";
  quadrupedDirectionLabel.style.display = "none";
  trailerDirectionLabel.style.display = "none";
}

function drawTopView() {
  const ctx = top.ctx;
  const cssW = topCanvas.clientWidth;
  const cssH = topCanvas.clientHeight;
  updateTopTransform(cssW, cssH);

  ctx.clearRect(0, 0, cssW, cssH);
  ctx.fillStyle = "#121820";
  ctx.fillRect(0, 0, cssW, cssH);

  ctx.save();
  ctx.translate(top.centerX, top.centerY);
  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 1;
  for (let i = -8; i <= 8; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * top.scale, -cssH);
    ctx.lineTo(i * top.scale, cssH);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-cssW, i * top.scale);
    ctx.lineTo(cssW, i * top.scale);
    ctx.stroke();
  }
  ctx.restore();

  const body = trailerToTop(trailer.bodyWidth / 2, trailer.bodyLength / 2);
  const bodyW = trailer.bodyWidth * top.scale;
  const bodyH = trailer.bodyLength * top.scale;
  drawRoundedRect(ctx, body.x, body.y, bodyW, bodyH, 7);
  ctx.fillStyle = "#536577";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const rearAxleLeft = trailerToTop(-trailer.track / 2, trailer.rearAxleZ);
  const rearAxleRight = trailerToTop(trailer.track / 2, trailer.rearAxleZ);
  ctx.strokeStyle = "#91a3b5";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(rearAxleLeft.x, rearAxleLeft.y);
  ctx.lineTo(rearAxleRight.x, rearAxleRight.y);
  ctx.stroke();

  const frontAxleLeft = trailerToTop(-trailer.track / 2, trailer.frontAxleZ);
  const frontAxleRight = trailerToTop(trailer.track / 2, trailer.frontAxleZ);
  ctx.strokeStyle = "#52c7ea";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(frontAxleLeft.x, frontAxleLeft.y);
  ctx.lineTo(frontAxleRight.x, frontAxleRight.y);
  ctx.stroke();

  drawTopWheel(-trailer.track / 2, trailer.frontAxleZ, state.steer, "#111820", "#52c7ea");
  drawTopWheel(trailer.track / 2, trailer.frontAxleZ, state.steer, "#111820", "#52c7ea");
  drawTopWheel(-trailer.track / 2, trailer.rearAxleZ, 0, "#111820", "#91a3b5");
  drawTopWheel(trailer.track / 2, trailer.rearAxleZ, 0, "#111820", "#91a3b5");

  const hitchStart = trailerToTop(0, trailer.bodyLength / 2);
  const hitchEnd = trailerToTop(0, trailer.hitchZ);
  ctx.strokeStyle = "#52c7ea";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(hitchStart.x, hitchStart.y);
  ctx.lineTo(hitchEnd.x, hitchEnd.y);
  ctx.stroke();

  const pullLocal = trailerWorldToLocal(state.pullPoint);
  const pullPoint = trailerToTop(pullLocal.x, pullLocal.z);
  const tensionNorm = THREE.MathUtils.clamp(state.cableTension / trailer.cableMaxTension, 0, 1);
  const visualTensionNorm = THREE.MathUtils.clamp(state.visualTension / trailer.cableMaxTension, 0, 1);
  const cableDistance = Math.hypot(pullPoint.x - hitchEnd.x, pullPoint.y - hitchEnd.y);
  const cablePixels = trailer.cableLength * top.scale;
  const slackNorm = THREE.MathUtils.clamp((cablePixels - cableDistance) / cablePixels, 0, 1);
  top.dragPoint.x = pullPoint.x;
  top.dragPoint.y = pullPoint.y;
  drawTopCable(ctx, hitchEnd, pullPoint, tensionNorm, slackNorm);
  drawTopQuadrupedBase(ctx, pullPoint, tensionNorm);

  if (state.visualTension > 0.02) {
    const arrowLength = 26 + visualTensionNorm * 28;
    const cableDelta = topDeltaFromWorldDirection(state.cableForceDirection, arrowLength);
    const cableStart = offsetPoint(pullPoint, cableDelta, -24);
    drawTopForceArrow(
      ctx,
      cableStart,
      cableDelta,
      "#ff9f1a",
      `Fc = ${state.visualTension.toFixed(1)}`,
    );
    drawTopForceArrow(
      ctx,
      hitchEnd,
      topDeltaFromWorldDirection(state.trailerForceDirection, arrowLength),
      "#39e26f",
      `Ft = ${state.visualTension.toFixed(1)}`,
    );
  }

  const directionLength = 34;
  const quadrupedDirectionDelta = topDeltaFromWorldDirection(
    state.quadrupedMoveDirection,
    directionLength,
  );
  const quadrupedDirectionStart = offsetPoint(pullPoint, quadrupedDirectionDelta, 42);
  const trailerDirection = new THREE.Vector3(Math.sin(state.heading), 0, Math.cos(state.heading));
  if (state.speed < -0.02) trailerDirection.multiplyScalar(-1);
  drawTopForceArrow(
    ctx,
    quadrupedDirectionStart,
    quadrupedDirectionDelta,
    "#b47cff",
    "Dq",
  );
  drawTopForceArrow(
    ctx,
    trailerToTop(0, 0),
    topDeltaFromWorldDirection(trailerDirection, directionLength),
    "#5df0ff",
    "Dt",
  );

  ctx.fillStyle = "#ff3548";
  ctx.beginPath();
  ctx.arc(pullPoint.x, pullPoint.y, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.96)";
  ctx.beginPath();
  ctx.arc(pullPoint.x - 4, pullPoint.y - 4, 3.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(255,79,94,0.48)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(hitchEnd.x, hitchEnd.y, trailer.cableLength * top.scale, 0, Math.PI * 2);
  ctx.stroke();
}

function drawTopWheel(x, z, angle, fill, stroke) {
  const ctx = top.ctx;
  const p = trailerToTop(x, z);
  const w = trailer.wheelWidth * 1.18 * top.scale;
  const h = trailer.wheelRadius * 1.8 * top.scale;

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(-angle);
  drawRoundedRect(ctx, -w / 2, -h / 2, w, h, 5);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function handleTopPointer(event) {
  const rect = topCanvas.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  updateTopTransform(rect.width, rect.height);

  const localX = THREE.MathUtils.clamp((top.centerX - x) / top.scale, -5.2, 5.2);
  const localZ = THREE.MathUtils.clamp((top.centerY - y) / top.scale, trailer.hitchZ - 1.4, trailer.hitchZ + 5.2);
  setPullTargetFromLocal(localX, localZ);
}

function isNearTopMass(event) {
  const rect = topCanvas.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  const dx = x - top.dragPoint.x;
  const dy = y - top.dragPoint.y;
  const baseHalfWidth = (trailer.quadrupedWidth * top.scale) / 2;
  const baseHalfLength = (trailer.quadrupedLength * top.scale) / 2;
  const relativeHeading = getQuadrupedRelativeHeading();
  const cos = Math.cos(relativeHeading);
  const sin = Math.sin(relativeHeading);
  const rotatedX = dx * cos - dy * sin;
  const rotatedY = dx * sin + dy * cos;
  const onBase =
    Math.abs(rotatedX) <= baseHalfWidth + 8 &&
    Math.abs(rotatedY) <= baseHalfLength + 8;
  return onBase || Math.hypot(dx, dy) <= 28;
}

topCanvas.addEventListener("pointerdown", (event) => {
  state.massSelected = isNearTopMass(event);
  state.pointerActive = true;
  topCanvas.setPointerCapture(event.pointerId);
  handleTopPointer(event);
});

topCanvas.addEventListener("pointermove", (event) => {
  if (!state.pointerActive) return;
  handleTopPointer(event);
});

topCanvas.addEventListener("pointerup", (event) => {
  state.pointerActive = false;
  topCanvas.releasePointerCapture(event.pointerId);
});

topCanvas.addEventListener("pointercancel", () => {
  state.pointerActive = false;
});

function setKeyState(event, active) {
  const key = event.key.toLowerCase();
  if (!["w", "a", "s", "d"].includes(key)) return;
  if (active && !state.massSelected) return;

  event.preventDefault();
  state.keyboardMove[key] = active;
}

window.addEventListener("keydown", (event) => setKeyState(event, true));
window.addEventListener("keyup", (event) => setKeyState(event, false));
window.addEventListener("blur", () => {
  state.keyboardMove.w = false;
  state.keyboardMove.a = false;
  state.keyboardMove.s = false;
  state.keyboardMove.d = false;
});

resetButton.addEventListener("click", resetTrailer);

function resetCameraView() {
  cameraControl.yaw = Math.atan2(baseCameraOffset.x, baseCameraOffset.z);
  cameraControl.pitch = Math.asin(baseCameraOffset.y / baseCameraOffset.length());
  cameraControl.distance = baseCameraOffset.length();
  cameraControl.pan.set(0, 0, 0);
}

function updateScenePointerCursor() {
  sceneCanvas.classList.toggle("is-orbiting", cameraControl.isOrbiting);
  sceneCanvas.classList.toggle("is-panning", cameraControl.isPanning);
}

function panCamera(dx, dy) {
  const target = state.position.clone().add(new THREE.Vector3(0, 0.95, 0)).add(cameraControl.pan);
  const forward = target.clone().sub(camera.position).normalize();
  const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
  const up = new THREE.Vector3().crossVectors(right, forward).normalize();
  const scale = cameraControl.distance * 0.00135;

  cameraControl.pan.addScaledVector(right, -dx * scale);
  cameraControl.pan.addScaledVector(up, dy * scale);
}

sceneCanvas.addEventListener("pointerdown", (event) => {
  if (event.target !== sceneCanvas) return;
  event.preventDefault();

  cameraControl.lastX = event.clientX;
  cameraControl.lastY = event.clientY;
  cameraControl.isOrbiting = event.button === 0;
  cameraControl.isPanning = event.button === 1 || event.button === 2;
  sceneCanvas.setPointerCapture(event.pointerId);
  updateScenePointerCursor();
});

sceneCanvas.addEventListener("pointermove", (event) => {
  if (!cameraControl.isOrbiting && !cameraControl.isPanning) return;

  const dx = event.clientX - cameraControl.lastX;
  const dy = event.clientY - cameraControl.lastY;
  cameraControl.lastX = event.clientX;
  cameraControl.lastY = event.clientY;

  if (cameraControl.isOrbiting) {
    cameraControl.yaw -= dx * 0.006;
    cameraControl.pitch = THREE.MathUtils.clamp(
      cameraControl.pitch + dy * 0.0045,
      cameraControl.minPitch,
      cameraControl.maxPitch,
    );
  } else {
    panCamera(dx, dy);
  }
});

sceneCanvas.addEventListener("pointerup", (event) => {
  cameraControl.isOrbiting = false;
  cameraControl.isPanning = false;
  sceneCanvas.releasePointerCapture(event.pointerId);
  updateScenePointerCursor();
});

sceneCanvas.addEventListener("pointercancel", () => {
  cameraControl.isOrbiting = false;
  cameraControl.isPanning = false;
  updateScenePointerCursor();
});

sceneCanvas.addEventListener("wheel", (event) => {
  event.preventDefault();
  const zoom = Math.exp(event.deltaY * 0.001);
  cameraControl.distance = THREE.MathUtils.clamp(
    cameraControl.distance * zoom,
    cameraControl.minDistance,
    cameraControl.maxDistance,
  );
}, { passive: false });

sceneCanvas.addEventListener("dblclick", resetCameraView);
sceneCanvas.addEventListener("contextmenu", (event) => event.preventDefault());

window.addEventListener("resize", resizeRenderer);
resizeRenderer();
resetTrailer();

let lastTime = performance.now();

function updateTrailer(dt) {
  updateKeyboardControl(dt);
  updatePullConstraint();
  const hitchWorld = getHitchWorld();
  const pullVector = state.pullPoint.clone().sub(hitchWorld);
  pullVector.y = 0;
  state.cableSpan = pullVector.length();

  const pullLocal = trailerWorldToLocal(state.pullPoint);
  const localDx = pullLocal.x;
  const localDz = pullLocal.z - trailer.hitchZ;
  const cableAngle = Math.atan2(localDx, localDz);
  state.targetSteer =
    state.cableTension > 0.02
      ? THREE.MathUtils.clamp(cableAngle, -trailer.maxSteer, trailer.maxSteer)
      : 0;
  const forceDamping = state.cableTension > state.visualTension ? 12 : 1.8;
  state.visualTension = THREE.MathUtils.damp(state.visualTension, state.cableTension, forceDamping, dt);

  state.steer = THREE.MathUtils.damp(state.steer, state.targetSteer, 8, dt);

  const forwardPull = state.cableTension * Math.cos(cableAngle);
  const acceleration = forwardPull * 2.25;
  const friction = 1.3;
  state.speed += acceleration * dt;
  state.speed -= state.speed * friction * dt;
  state.speed = THREE.MathUtils.clamp(state.speed, -1.25, 4.4);

  const angularVelocity = (Math.tan(state.steer) * state.speed) / trailer.wheelBase;
  state.heading += angularVelocity * dt;

  const forward = new THREE.Vector3(Math.sin(state.heading), 0, Math.cos(state.heading));
  state.position.addScaledVector(forward, state.speed * dt);

  trailerGroup.position.copy(state.position);
  trailerGroup.rotation.y = state.heading;

  for (const pivot of frontWheelPivots) {
    pivot.rotation.y = state.steer;
  }

  for (const wheel of wheelRefs) {
    wheel.rotation.x += (state.speed / trailer.wheelRadius) * dt;
  }

  speedValue.textContent = `${state.speed.toFixed(2)} m/s`;
  steerValue.textContent = `${THREE.MathUtils.radToDeg(state.steer).toFixed(0)} deg`;
  driveValue.textContent = `${Math.round((state.cableTension / trailer.cableMaxTension) * 100)}%`;
}

function updateKeyboardControl(dt) {
  if (!state.massSelected) return;

  let dx = 0;
  let dz = 0;
  if (state.keyboardMove.w) dz += 1;
  if (state.keyboardMove.s) dz -= 1;
  if (state.keyboardMove.a) dx += 1;
  if (state.keyboardMove.d) dx -= 1;
  if (dx === 0 && dz === 0) return;

  const length = Math.hypot(dx, dz) || 1;
  const step = trailer.keyboardMoveSpeed * dt;
  const local = trailerWorldToLocal(state.pullTarget);
  setPullTargetFromLocal(
    local.x + (dx / length) * step,
    local.z + (dz / length) * step,
  );
}

function updateCableVisual() {
  const hitch = getHitchWorld();
  const start = new THREE.Vector3(hitch.x, 0.62, hitch.z);
  const end = new THREE.Vector3(state.pullPoint.x, 0.78, state.pullPoint.z);
  const tensionNorm = THREE.MathUtils.clamp(state.visualTension / trailer.cableMaxTension, 0, 1);
  const straightDistance = start.clone().setY(0).distanceTo(end.clone().setY(0));
  const slackNorm = THREE.MathUtils.clamp(
    (trailer.cableLength - straightDistance) / trailer.cableLength,
    0,
    1,
  );
  const position = cableGeometry.attributes.position;

  for (let i = 0; i < cablePointCount; i += 1) {
    const t = i / (cablePointCount - 1);
    const p = start.clone().lerp(end, t);
    const sag = Math.sin(Math.PI * t) * (0.08 + slackNorm * 0.72 + (1 - tensionNorm) * 0.08);
    p.y = Math.max(0.18, p.y - sag);
    cablePoints[i].copy(p);
    position.setXYZ(i, p.x, p.y, p.z);
  }

  for (let i = 0; i < cableSegments.length; i += 1) {
    const a = cablePoints[i];
    const b = cablePoints[i + 1];
    const direction = b.clone().sub(a);
    const length = direction.length();
    const segment = cableSegments[i];

    if (length < 0.001) {
      segment.visible = false;
      continue;
    }

    segment.visible = true;
    segment.position.copy(a).add(b).multiplyScalar(0.5);
    segment.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    segment.scale.set(1 + tensionNorm * 0.22, length, 1 + tensionNorm * 0.22);
  }

  position.needsUpdate = true;
  cableGeometry.computeBoundingSphere();
  quadrupedBase3d.position.set(state.pullPoint.x, 0, state.pullPoint.z);
  quadrupedBase3d.rotation.y = state.quadrupedHeading;
  pullMass3d.position.copy(end);
  pullMass3d.scale.setScalar(1 + tensionNorm * 0.42 + (state.massSelected ? 0.24 : 0));
}

function updateForceVisual() {
  const tensionNorm = THREE.MathUtils.clamp(state.visualTension / trailer.cableMaxTension, 0, 1);
  const visible = state.visualTension > 0.02;
  const arrowLength = 0.45 + tensionNorm * 1.0;
  const headLength = 0.2 + tensionNorm * 0.08;
  const headWidth = 0.13 + tensionNorm * 0.05;
  const hitch = getHitchWorld();
  const cableMid = hitch.clone().lerp(state.pullPoint, 0.5);

  cableForceArrow.visible = visible;
  trailerForceArrow.visible = visible;
  if (visible) {
    const cableDirection = state.cableForceDirection.clone().normalize();
    const trailerForceDirection = state.trailerForceDirection.clone().normalize();

    cableForceArrow.position.set(cableMid.x, 1.22, cableMid.z);
    cableForceArrow.setDirection(cableDirection);
    cableForceArrow.setLength(arrowLength, headLength, headWidth);

    trailerForceArrow.position.set(hitch.x, 1.2, hitch.z);
    trailerForceArrow.setDirection(trailerForceDirection);
    trailerForceArrow.setLength(arrowLength, headLength, headWidth);

    placeForceLabel(
      cableForceLabel,
      cableForceArrow.position.clone().addScaledVector(cableDirection, arrowLength * 1.08).add(new THREE.Vector3(0, 0.22, 0)),
      `Fc = ${state.visualTension.toFixed(1)}`,
    );
    placeForceLabel(
      trailerForceLabel,
      trailerForceArrow.position.clone().addScaledVector(trailerForceDirection, arrowLength * 1.08).add(new THREE.Vector3(0, 0.22, 0)),
      `Ft = ${state.visualTension.toFixed(1)}`,
    );
  } else {
    cableForceLabel.style.display = "none";
    trailerForceLabel.style.display = "none";
  }

  const quadrupedDirection = state.quadrupedMoveDirection.clone().normalize();
  const trailerDirection = new THREE.Vector3(Math.sin(state.heading), 0, Math.cos(state.heading));
  if (state.speed < -0.02) trailerDirection.multiplyScalar(-1);

  const directionLength = 1.12;
  const directionHeadLength = 0.24;
  const directionHeadWidth = 0.14;
  const quadrupedDirectionAnchor = state.pullPoint.clone().lerp(hitch, 0.28);

  quadrupedDirectionArrow.visible = true;
  quadrupedDirectionArrow.position.set(quadrupedDirectionAnchor.x, 1.32, quadrupedDirectionAnchor.z);
  quadrupedDirectionArrow.setDirection(quadrupedDirection);
  quadrupedDirectionArrow.setLength(directionLength, directionHeadLength, directionHeadWidth);

  trailerDirectionArrow.visible = true;
  trailerDirectionArrow.position.set(state.position.x, 1.32, state.position.z);
  trailerDirectionArrow.setDirection(trailerDirection.normalize());
  trailerDirectionArrow.setLength(directionLength, directionHeadLength, directionHeadWidth);

  placeForceLabel(
    quadrupedDirectionLabel,
    quadrupedDirectionArrow.position.clone().add(new THREE.Vector3(0, 0.32, 0)),
    "Dq",
  );
  placeForceLabel(
    trailerDirectionLabel,
    trailerDirectionArrow.position.clone().addScaledVector(trailerDirection, directionLength * 1.08).add(new THREE.Vector3(0, 0.2, 0)),
    "Dt",
  );
}

function updateCamera() {
  const cosPitch = Math.cos(cameraControl.pitch);
  const offset = new THREE.Vector3(
    Math.sin(cameraControl.yaw) * cameraControl.distance * cosPitch,
    Math.sin(cameraControl.pitch) * cameraControl.distance,
    Math.cos(cameraControl.yaw) * cameraControl.distance * cosPitch,
  );

  cameraTarget.copy(state.position).add(new THREE.Vector3(0, 0.95, 0)).add(cameraControl.pan);
  const targetPos = cameraTarget.clone().add(offset);
  camera.position.lerp(targetPos, 0.16);
  camera.lookAt(cameraTarget);
}

function animate(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.033);
  lastTime = now;

  updateTrailer(dt);
  updateCamera();
  updateCableVisual();
  updateForceVisual();
  drawTopView();
  renderer.render(scene, camera);

  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
