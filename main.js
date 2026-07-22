import * as THREE from "three";
import { MindARThree } from "mindar-image-three";
import { APP_CONFIG } from "./config.js";

const $ = (s) => document.querySelector(s);
const landing = $("#landing");
const permissionPanel = $("#permission-panel");
const arView = $("#ar-view");
const demoModal = $("#demo-modal");
const trackingStatus = $("#tracking-status");
const mdVideo = $("#md-video");
const playVideoBtn = $("#play-video-btn");
const replayBtn = $("#replay-btn");
const soundToggle = $("#sound-toggle");

let mindarThree;
let root;
let clock;
let flagMaterial;
let chakra;
let confetti;
let videoScreen;
let videoFrame;
let targetVisible = false;
let muted = true;

const show = (el) => el.classList.remove("hidden");
const hide = (el) => el.classList.add("hidden");

function canvasTexture(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function createGreetingBoard() {
  const texture = canvasTexture(1000, 1250, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "rgba(3,18,30,.98)");
    g.addColorStop(1, "rgba(1,8,14,.96)");
    ctx.fillStyle = g;
    roundedRect(ctx, 12, 12, w - 24, h - 24, 54);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,155,40,.85)";
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#ff8a00";
    ctx.font = "800 92px Arial";
    ctx.fillText("HAPPY", w / 2, 180);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 90px Arial";
    ctx.fillText("INDEPENDENCE", w / 2, 310);
    ctx.fillStyle = "#3dbd63";
    ctx.font = "900 104px Arial";
    ctx.fillText("DAY!", w / 2, 450);

    ctx.strokeStyle = "rgba(255,255,255,.28)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(150, 535); ctx.lineTo(850, 535); ctx.stroke();

    ctx.fillStyle = "#dce8ee";
    ctx.font = "500 48px Arial";
    const lines = ["Freedom in mind,", "Faith in our words,", "Pride in our hearts,", "Memories in our souls."];
    lines.forEach((line, i) => ctx.fillText(line, w / 2, 650 + i * 78));

    ctx.fillStyle = "#ff8a00";
    ctx.font = "900 76px Arial";
    ctx.fillText("JAI HIND!", w / 2, 1080);
  });

  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(0.6, 0.75),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide, toneMapped: false })
  );
  board.position.set(0.74, 0.05, 0.52);
  board.rotation.y = -0.12;
  return board;
}

function createFlag() {
  const geometry = new THREE.PlaneGeometry(1.42, 0.82, 72, 30);
  flagMaterial = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    side: THREE.DoubleSide,
    transparent: true,
    vertexShader: `
      uniform float time;
      varying vec2 vUv;
      void main(){
        vUv=uv;
        vec3 p=position;
        float influence = smoothstep(0.0, 1.0, uv.x);
        p.z += sin(uv.x*12.0-time*3.0)*0.07*influence;
        p.y += sin(uv.x*7.0-time*2.0)*0.018*influence;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      void main(){
        vec3 c;
        if(vUv.y>0.666) c=vec3(1.0,0.47,0.0);
        else if(vUv.y>0.333) c=vec3(0.98,0.98,0.98);
        else c=vec3(0.03,0.48,0.12);
        float shade=.83+.17*sin(vUv.x*25.0);
        gl_FragColor=vec4(c*shade,1.0);
      }
    `
  });
  const flag = new THREE.Mesh(geometry, flagMaterial);
  flag.position.set(-0.28, 0.58, 0.28);
  flag.rotation.z = 0.04;
  flag.rotation.y = 0.04;

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.025, 1.62, 24),
    new THREE.MeshStandardMaterial({ color: 0xc9933f, metalness: 0.78, roughness: 0.22 })
  );
  pole.position.set(-0.75, 0.0, -0.02);
  flag.add(pole);

  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 24, 24),
    new THREE.MeshStandardMaterial({ color: 0xe1ae57, metalness: 0.85, roughness: 0.18 })
  );
  finial.position.set(-0.75, 0.81, -0.02);
  flag.add(finial);
  return flag;
}

function createIndiaGate() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.52, -0.62);
  shape.lineTo(0.52, -0.62);
  shape.lineTo(0.52, 0.55);
  shape.lineTo(-0.52, 0.55);
  shape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(-0.20, -0.62);
  hole.lineTo(-0.20, 0.02);
  hole.absarc(0, 0.02, 0.20, Math.PI, 0, false);
  hole.lineTo(0.20, -0.62);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.18, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2 });
  geo.center();
  const stone = new THREE.MeshStandardMaterial({ color: 0xc89455, roughness: 0.72, metalness: 0.04 });
  const body = new THREE.Mesh(geo, stone);

  const group = new THREE.Group();
  group.add(body);
  const top1 = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.16, 0.25), stone);
  top1.position.y = 0.62;
  group.add(top1);
  const top2 = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.15, 0.24), stone);
  top2.position.y = 0.78;
  group.add(top2);
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.15, 0.28), stone);
  base.position.y = -0.69;
  group.add(base);

  for (const x of [-0.45, -0.32, 0.32, 0.45]) {
    const column = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.0, 0.22), new THREE.MeshStandardMaterial({ color: 0xd5a365, roughness: 0.68 }));
    column.position.set(x, -0.02, 0.11);
    group.add(column);
  }

  group.scale.setScalar(0.55);
  group.position.set(-0.62, -0.18, 0.52);
  group.rotation.x = -0.12;
  group.rotation.y = 0.12;
  return group;
}

function createChakra() {
  const group = new THREE.Group();
  const blue = new THREE.MeshStandardMaterial({ color: 0x0a3978, metalness: 0.42, roughness: 0.28 });
  group.add(new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.022, 16, 96), blue));
  for (let i = 0; i < 24; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.19, 0.014), blue);
    spoke.position.y = 0.095;
    spoke.rotation.z = i * Math.PI * 2 / 24;
    group.add(spoke);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.035, 24), blue);
  hub.rotation.x = Math.PI / 2;
  group.add(hub);
  group.position.set(0.05, -0.35, 0.68);
  group.scale.setScalar(1.15);
  return group;
}

function createRibbon() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.0, -0.48, 0.38),
    new THREE.Vector3(-0.55, -0.56, 0.50),
    new THREE.Vector3(0.0, -0.48, 0.62),
    new THREE.Vector3(0.55, -0.58, 0.50),
    new THREE.Vector3(1.05, -0.45, 0.40)
  ]);
  const geometry = new THREE.TubeGeometry(curve, 80, 0.025, 12, false);
  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.35,
    metalness: 0.08,
    emissive: 0x111111
  });
  return new THREE.Mesh(geometry, material);
}

function createJetTrail(color, y, z, offset) {
  const group = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.3 + offset, y, z),
    new THREE.Vector3(0.7 + offset, y + 0.13, z + 0.03),
    new THREE.Vector3(1.1 + offset, y + 0.25, z + 0.05)
  ]);
  const trail = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.018, 8, false), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 }));
  group.add(trail);
  const jet = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 3), new THREE.MeshStandardMaterial({ color: 0x526474, metalness: 0.75, roughness: 0.3 }));
  jet.rotation.z = -Math.PI / 2.5;
  jet.position.set(1.12 + offset, y + 0.27, z + 0.06);
  group.add(jet);
  return group;
}

function createConfetti() {
  const count = 160;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const palette = [new THREE.Color(0xff8a00), new THREE.Color(0xffffff), new THREE.Color(0x20a653), new THREE.Color(0x19b8bd)];
  for (let i = 0; i < count; i++) {
    pos[i*3] = (Math.random() - 0.5) * 2.6;
    pos[i*3+1] = (Math.random() - 0.5) * 1.6;
    pos[i*3+2] = 0.45 + Math.random() * 0.5;
    const c = palette[Math.floor(Math.random()*palette.length)];
    col.set([c.r,c.g,c.b], i*3);
  }
  geo.setAttribute("position", new THREE.BufferAttribute(pos,3));
  geo.setAttribute("color", new THREE.BufferAttribute(col,3));
  return new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.025, vertexColors: true, transparent: true, opacity: 0.95 }));
}

function createVideoScreen() {
  const texture = new THREE.VideoTexture(mdVideo);
  texture.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.46), new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, toneMapped: false }));
  screen.position.set(0.18, -0.02, 0.77);
  screen.rotation.y = -0.05;

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.54, 0.045), new THREE.MeshStandardMaterial({ color: 0x07131c, metalness: 0.7, roughness: 0.22 }));
  frame.position.copy(screen.position);
  frame.position.z -= 0.035;
  frame.rotation.copy(screen.rotation);
  return { screen, frame };
}

async function targetExists() {
  try { return (await fetch(APP_CONFIG.targetFile, { method: "HEAD", cache: "no-store" })).ok; }
  catch { return false; }
}

async function startAR() {
  hide(permissionPanel); hide(landing); show(arView);
  trackingStatus.textContent = "Loading AR engine…";

  if (!(await targetExists())) {
    trackingStatus.textContent = "card.mind is missing. Add the compiled MindAR target file.";
    return;
  }

  mindarThree = new MindARThree({
    container: $("#ar-container"),
    imageTargetSrc: APP_CONFIG.targetFile,
    maxTrack: 1,
    filterMinCF: 0.001,
    filterBeta: 0.01,
    uiLoading: "yes",
    uiScanning: "no",
    uiError: "yes"
  });

  const { renderer, scene, camera } = mindarThree;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

  scene.add(new THREE.HemisphereLight(0xe8f5ff, 0x17120d, 2.4));
  const key = new THREE.DirectionalLight(0xffd19c, 4.0);
  key.position.set(1.4, 2.2, 2.8);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x48c7d2, 2.0);
  rim.position.set(-2, 1, 1.5);
  scene.add(rim);

  const anchor = mindarThree.addAnchor(0);
  root = anchor.group;
  root.visible = false;

  const stage = new THREE.Mesh(
    new THREE.CylinderGeometry(1.22, 1.32, 0.10, 80),
    new THREE.MeshStandardMaterial({ color: 0x08131b, metalness: 0.72, roughness: 0.24 })
  );
  stage.rotation.x = Math.PI / 2;
  stage.position.set(0, -0.48, 0.28);
  root.add(stage);

  root.add(createFlag());
  root.add(createIndiaGate());
  chakra = createChakra(); root.add(chakra);
  root.add(createGreetingBoard());
  root.add(createRibbon());
  root.add(createJetTrail(0xff8a00, 0.44, 0.45, 0));
  root.add(createJetTrail(0xffffff, 0.36, 0.47, 0.03));
  root.add(createJetTrail(0x22a85a, 0.28, 0.49, 0.06));
  confetti = createConfetti(); root.add(confetti);

  const vid = createVideoScreen();
  videoScreen = vid.screen; videoFrame = vid.frame;
  root.add(videoFrame, videoScreen);

  anchor.onTargetFound = async () => {
    targetVisible = true;
    root.visible = true;
    root.scale.setScalar(0.02);
    root.position.z = 0.04;
    trackingStatus.textContent = "Card detected • Cinematic experience ready";
    show(playVideoBtn);
    mdVideo.muted = true;
    try { await mdVideo.play(); } catch {}
  };

  anchor.onTargetLost = () => {
    targetVisible = false;
    root.visible = false;
    trackingStatus.textContent = "Point your camera at the UPICON greeting card";
    hide(playVideoBtn);
    mdVideo.pause();
  };

  await mindarThree.start();
  trackingStatus.textContent = "Point your camera at the UPICON greeting card";
  clock = new THREE.Clock();

  renderer.setAnimationLoop(() => {
    const t = clock.getElapsedTime();
    if (flagMaterial) flagMaterial.uniforms.time.value = t;
    if (chakra) chakra.rotation.z = t * 0.45;
    if (confetti) {
      confetti.rotation.z = Math.sin(t * .25) * .08;
      confetti.position.y = Math.sin(t * .8) * .03;
    }
    if (targetVisible && root.scale.x < 1) {
      const s = Math.min(1, root.scale.x + 0.045);
      root.scale.setScalar(s);
    }
    if (targetVisible) root.rotation.z = Math.sin(t * .55) * 0.006;
    renderer.render(scene, camera);
  });
}

async function stopAR() {
  mdVideo.pause();
  if (mindarThree) {
    mindarThree.renderer.setAnimationLoop(null);
    await mindarThree.stop();
  }
  mindarThree = undefined;
  hide(arView); show(landing);
}

$("#launch-btn").addEventListener("click", () => show(permissionPanel));
$("#start-camera-btn").addEventListener("click", () => startAR().catch((e) => {
  console.error(e);
  trackingStatus.textContent = "Could not start camera. Use HTTPS and allow permission.";
}));
$("#open-card-btn").addEventListener("click", () => window.open(APP_CONFIG.targetImage, "_blank", "noopener"));
$("#close-ar-btn").addEventListener("click", stopAR);
$("#demo-btn").addEventListener("click", () => show(demoModal));
$(".demo-close").addEventListener("click", () => { hide(demoModal); demoModal.querySelector("video").pause(); });
$(".modal-close").addEventListener("click", () => hide(permissionPanel));

playVideoBtn.addEventListener("click", async () => {
  if (mdVideo.paused) {
    mdVideo.muted = muted;
    await mdVideo.play();
    playVideoBtn.textContent = "❚❚ Pause leadership message";
    show(replayBtn);
  } else {
    mdVideo.pause();
    playVideoBtn.textContent = "▶ Play leadership message";
  }
});
replayBtn.addEventListener("click", async () => { mdVideo.currentTime = 0; await mdVideo.play(); });
soundToggle.addEventListener("click", () => {
  muted = !muted;
  mdVideo.muted = muted;
  soundToggle.textContent = muted ? "🔇" : "🔊";
});

if (new URLSearchParams(location.search).get("source") === "qr") {
  $(".kicker").textContent = "QR VERIFIED • EXPERIENCE READY";
}
