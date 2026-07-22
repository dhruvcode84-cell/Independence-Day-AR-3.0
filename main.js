import * as THREE from "three";
import { MindARThree } from "mindar-image-three";
import { APP_CONFIG } from "./config.js";

const $ = (selector) => document.querySelector(selector);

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
let contentRoot;
let clock;
let flagMaterial;
let chakra;
let confetti;
let videoScreen;
let videoFrame;
let targetVisible = false;
let muted = true;
let isStarting = false;

const show = (element) => {
  if (element) {
    element.classList.remove("hidden");
  }
};

const hide = (element) => {
  if (element) {
    element.classList.add("hidden");
  }
};

function canvasTexture(width, height, draw) {
  const canvas = document.createElement("canvas");

  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Canvas context could not be created.");
  }

  draw(context, width, height);

  const texture = new THREE.CanvasTexture(canvas);

  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  return texture;
}

function roundedRect(context, x, y, width, height, radius) {
  context.beginPath();

  if (typeof context.roundRect === "function") {
    context.roundRect(x, y, width, height, radius);
    return;
  }

  const r = Math.min(radius, width / 2, height / 2);

  context.moveTo(x + r, y);
  context.lineTo(x + width - r, y);
  context.quadraticCurveTo(x + width, y, x + width, y + r);
  context.lineTo(x + width, y + height - r);
  context.quadraticCurveTo(
    x + width,
    y + height,
    x + width - r,
    y + height
  );
  context.lineTo(x + r, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - r);
  context.lineTo(x, y + r);
  context.quadraticCurveTo(x, y, x + r, y);
  context.closePath();
}

function createGreetingBoard() {
  const texture = canvasTexture(1000, 1250, (context, width, height) => {
    const gradient = context.createLinearGradient(0, 0, 0, height);

    gradient.addColorStop(0, "rgba(3,18,30,0.98)");
    gradient.addColorStop(1, "rgba(1,8,14,0.96)");

    context.fillStyle = gradient;

    roundedRect(
      context,
      12,
      12,
      width - 24,
      height - 24,
      54
    );

    context.fill();

    context.strokeStyle = "rgba(255,155,40,0.85)";
    context.lineWidth = 8;
    context.stroke();

    context.textAlign = "center";
    context.textBaseline = "middle";

    context.fillStyle = "#ff8a00";
    context.font = "800 92px Arial";
    context.fillText("HAPPY", width / 2, 180);

    context.fillStyle = "#ffffff";
    context.font = "900 90px Arial";
    context.fillText("INDEPENDENCE", width / 2, 310);

    context.fillStyle = "#3dbd63";
    context.font = "900 104px Arial";
    context.fillText("DAY!", width / 2, 450);

    context.strokeStyle = "rgba(255,255,255,0.28)";
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(150, 535);
    context.lineTo(850, 535);
    context.stroke();

    context.fillStyle = "#dce8ee";
    context.font = "500 48px Arial";

    const lines = [
      "Freedom in mind,",
      "Faith in our words,",
      "Pride in our hearts,",
      "Memories in our souls."
    ];

    lines.forEach((line, index) => {
      context.fillText(
        line,
        width / 2,
        650 + index * 78
      );
    });

    context.fillStyle = "#ff8a00";
    context.font = "900 76px Arial";
    context.fillText("JAI HIND!", width / 2, 1080);
  });

  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(0.6, 0.75),
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      side: THREE.DoubleSide,
      toneMapped: false
    })
  );

  board.position.set(0.74, 0.05, 0.52);
  board.rotation.y = -0.12;

  return board;
}

function createFlag() {
  const geometry = new THREE.PlaneGeometry(
    1.42,
    0.82,
    72,
    30
  );

  flagMaterial = new THREE.ShaderMaterial({
    uniforms: {
      time: {
        value: 0
      }
    },
    side: THREE.DoubleSide,
    transparent: true,
    vertexShader: `
      uniform float time;
      varying vec2 vUv;

      void main() {
        vUv = uv;

        vec3 transformedPosition = position;

        float influence = smoothstep(
          0.0,
          1.0,
          uv.x
        );

        transformedPosition.z +=
          sin(uv.x * 12.0 - time * 3.0)
          * 0.07
          * influence;

        transformedPosition.y +=
          sin(uv.x * 7.0 - time * 2.0)
          * 0.018
          * influence;

        gl_Position =
          projectionMatrix
          * modelViewMatrix
          * vec4(transformedPosition, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;

      void main() {
        vec3 color;

        if (vUv.y > 0.666) {
          color = vec3(1.0, 0.47, 0.0);
        } else if (vUv.y > 0.333) {
          color = vec3(0.98, 0.98, 0.98);
        } else {
          color = vec3(0.03, 0.48, 0.12);
        }

        float shade =
          0.83
          + 0.17
          * sin(vUv.x * 25.0);

        gl_FragColor = vec4(
          color * shade,
          1.0
        );
      }
    `
  });

  const flag = new THREE.Mesh(
    geometry,
    flagMaterial
  );

  flag.position.set(-0.28, 0.58, 0.28);
  flag.rotation.z = 0.04;
  flag.rotation.y = 0.04;

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(
      0.022,
      0.025,
      1.62,
      24
    ),
    new THREE.MeshStandardMaterial({
      color: 0xc9933f,
      metalness: 0.78,
      roughness: 0.22
    })
  );

  pole.position.set(-0.75, 0, -0.02);
  flag.add(pole);

  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(
      0.055,
      24,
      24
    ),
    new THREE.MeshStandardMaterial({
      color: 0xe1ae57,
      metalness: 0.85,
      roughness: 0.18
    })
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
  hole.absarc(
    0,
    0.02,
    0.20,
    Math.PI,
    0,
    false
  );
  hole.lineTo(0.20, -0.62);
  hole.closePath();

  shape.holes.push(hole);

  const geometry = new THREE.ExtrudeGeometry(
    shape,
    {
      depth: 0.18,
      bevelEnabled: true,
      bevelSize: 0.018,
      bevelThickness: 0.018,
      bevelSegments: 2
    }
  );

  geometry.center();

  const stoneMaterial =
    new THREE.MeshStandardMaterial({
      color: 0xc89455,
      roughness: 0.72,
      metalness: 0.04
    });

  const body = new THREE.Mesh(
    geometry,
    stoneMaterial
  );

  const group = new THREE.Group();

  group.add(body);

  const topOne = new THREE.Mesh(
    new THREE.BoxGeometry(
      1.22,
      0.16,
      0.25
    ),
    stoneMaterial
  );

  topOne.position.y = 0.62;
  group.add(topOne);

  const topTwo = new THREE.Mesh(
    new THREE.BoxGeometry(
      0.92,
      0.15,
      0.24
    ),
    stoneMaterial
  );

  topTwo.position.y = 0.78;
  group.add(topTwo);

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(
      1.28,
      0.15,
      0.28
    ),
    stoneMaterial
  );

  base.position.y = -0.69;
  group.add(base);

  const columnMaterial =
    new THREE.MeshStandardMaterial({
      color: 0xd5a365,
      roughness: 0.68
    });

  for (
    const x of [
      -0.45,
      -0.32,
      0.32,
      0.45
    ]
  ) {
    const column = new THREE.Mesh(
      new THREE.BoxGeometry(
        0.07,
        1,
        0.22
      ),
      columnMaterial
    );

    column.position.set(
      x,
      -0.02,
      0.11
    );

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

  const material =
    new THREE.MeshStandardMaterial({
      color: 0x0a3978,
      metalness: 0.42,
      roughness: 0.28
    });

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(
      0.21,
      0.022,
      16,
      96
    ),
    material
  );

  group.add(outerRing);

  for (let index = 0; index < 24; index += 1) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(
        0.008,
        0.19,
        0.014
      ),
      material
    );

    spoke.position.y = 0.095;

    spoke.rotation.z =
      index
      * Math.PI
      * 2
      / 24;

    group.add(spoke);
  }

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(
      0.035,
      0.035,
      0.035,
      24
    ),
    material
  );

  hub.rotation.x = Math.PI / 2;
  group.add(hub);

  group.position.set(0.05, -0.35, 0.68);
  group.scale.setScalar(1.15);

  return group;
}

function createRibbon() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1, -0.48, 0.38),
    new THREE.Vector3(-0.55, -0.56, 0.50),
    new THREE.Vector3(0, -0.48, 0.62),
    new THREE.Vector3(0.55, -0.58, 0.50),
    new THREE.Vector3(1.05, -0.45, 0.40)
  ]);

  const geometry = new THREE.TubeGeometry(
    curve,
    80,
    0.025,
    12,
    false
  );

  const material =
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.35,
      metalness: 0.08,
      emissive: 0x111111
    });

  return new THREE.Mesh(
    geometry,
    material
  );
}

function createJetTrail(
  color,
  y,
  z,
  offset
) {
  const group = new THREE.Group();

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(
      0.3 + offset,
      y,
      z
    ),
    new THREE.Vector3(
      0.7 + offset,
      y + 0.13,
      z + 0.03
    ),
    new THREE.Vector3(
      1.1 + offset,
      y + 0.25,
      z + 0.05
    )
  ]);

  const trail = new THREE.Mesh(
    new THREE.TubeGeometry(
      curve,
      40,
      0.018,
      8,
      false
    ),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.85
    })
  );

  group.add(trail);

  const jet = new THREE.Mesh(
    new THREE.ConeGeometry(
      0.045,
      0.16,
      3
    ),
    new THREE.MeshStandardMaterial({
      color: 0x526474,
      metalness: 0.75,
      roughness: 0.3
    })
  );

  jet.rotation.z = -Math.PI / 2.5;

  jet.position.set(
    1.12 + offset,
    y + 0.27,
    z + 0.06
  );

  group.add(jet);

  return group;
}

function createConfetti() {
  const count = 160;

  const geometry =
    new THREE.BufferGeometry();

  const positions =
    new Float32Array(count * 3);

  const colors =
    new Float32Array(count * 3);

  const palette = [
    new THREE.Color(0xff8a00),
    new THREE.Color(0xffffff),
    new THREE.Color(0x20a653),
    new THREE.Color(0x19b8bd)
  ];

  for (
    let index = 0;
    index < count;
    index += 1
  ) {
    positions[index * 3] =
      (Math.random() - 0.5) * 2.6;

    positions[index * 3 + 1] =
      (Math.random() - 0.5) * 1.6;

    positions[index * 3 + 2] =
      0.45 + Math.random() * 0.5;

    const color =
      palette[
        Math.floor(
          Math.random()
          * palette.length
        )
      ];

    colors.set(
      [
        color.r,
        color.g,
        color.b
      ],
      index * 3
    );
  }

  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(
      positions,
      3
    )
  );

  geometry.setAttribute(
    "color",
    new THREE.BufferAttribute(
      colors,
      3
    )
  );

  const material =
    new THREE.PointsMaterial({
      size: 0.025,
      vertexColors: true,
      transparent: true,
      opacity: 0.95
    });

  return new THREE.Points(
    geometry,
    material
  );
}

function createVideoScreen() {
  const videoTexture =
    new THREE.VideoTexture(mdVideo);

  videoTexture.colorSpace =
    THREE.SRGBColorSpace;

  videoTexture.minFilter =
    THREE.LinearFilter;

  videoTexture.magFilter =
    THREE.LinearFilter;

  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(
      0.82,
      0.46
    ),
    new THREE.MeshBasicMaterial({
      map: videoTexture,
      side: THREE.DoubleSide,
      toneMapped: false
    })
  );

  screen.position.set(
    0.18,
    -0.02,
    0.77
  );

  screen.rotation.y = -0.05;

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(
      0.90,
      0.54,
      0.045
    ),
    new THREE.MeshStandardMaterial({
      color: 0x07131c,
      metalness: 0.7,
      roughness: 0.22
    })
  );

  frame.position.copy(
    screen.position
  );

  frame.position.z -= 0.035;
  frame.rotation.copy(screen.rotation);

  return {
    screen,
    frame
  };
}

async function targetExists() {
  try {
    const response = await fetch(
      APP_CONFIG.targetFile,
      {
        method: "HEAD",
        cache: "no-store"
      }
    );

    return response.ok;
  } catch {
    return false;
  }
}

function resetSceneState() {
  targetVisible = false;
  contentRoot = undefined;
  flagMaterial = undefined;
  chakra = undefined;
  confetti = undefined;
  videoScreen = undefined;
  videoFrame = undefined;
}

async function startAR() {
  if (isStarting || mindarThree) {
    return;
  }

  isStarting = true;

  hide(permissionPanel);
  hide(landing);
  show(arView);

  trackingStatus.textContent =
    "Loading AR engine…";

  try {
    const targetAvailable =
      await targetExists();

    if (!targetAvailable) {
      trackingStatus.textContent =
        "card.mind is missing. Add the compiled MindAR target file.";

      return;
    }

    mindarThree = new MindARThree({
      container: $("#ar-container"),
      imageTargetSrc:
        APP_CONFIG.targetFile,
      maxTrack: 1,
      filterMinCF: 0.001,
      filterBeta: 0.01,
      uiLoading: "yes",
      uiScanning: "no",
      uiError: "yes"
    });

    const {
      renderer,
      scene,
      camera
    } = mindarThree;

    renderer.outputColorSpace =
      THREE.SRGBColorSpace;

    renderer.setPixelRatio(
      Math.min(
        window.devicePixelRatio || 1,
        2
      )
    );

    renderer.setClearColor(
      0x000000,
      0
    );

    scene.add(
      new THREE.HemisphereLight(
        0xe8f5ff,
        0x17120d,
        2.4
      )
    );

    const keyLight =
      new THREE.DirectionalLight(
        0xffd19c,
        4
      );

    keyLight.position.set(
      1.4,
      2.2,
      2.8
    );

    scene.add(keyLight);

    const rimLight =
      new THREE.DirectionalLight(
        0x48c7d2,
        2
      );

    rimLight.position.set(
      -2,
      1,
      1.5
    );

    scene.add(rimLight);

    const anchor =
      mindarThree.addAnchor(0);

    /*
     * MindAR owns anchor.group and continuously
     * updates its tracking transform.
     *
     * Never scale, rotate or reposition anchor.group.
     * Put all custom AR content inside contentRoot.
     */
    contentRoot = new THREE.Group();

    contentRoot.visible = false;
    contentRoot.position.set(
      0,
      0.05,
      0.12
    );

    contentRoot.scale.setScalar(1);

    anchor.group.add(contentRoot);

    /*
     * This angle makes the virtual stage look like
     * it rises from the physical target.
     */
    contentRoot.rotation.x = -0.18;

    const stage = new THREE.Mesh(
      new THREE.CylinderGeometry(
        1.22,
        1.32,
        0.10,
        80
      ),
      new THREE.MeshStandardMaterial({
        color: 0x08131b,
        metalness: 0.72,
        roughness: 0.24
      })
    );

    stage.rotation.x = Math.PI / 2;

    stage.position.set(
      0,
      -0.48,
      0.28
    );

    contentRoot.add(stage);

    contentRoot.add(createFlag());
    contentRoot.add(createIndiaGate());

    chakra = createChakra();
    contentRoot.add(chakra);

    contentRoot.add(
      createGreetingBoard()
    );

    contentRoot.add(
      createRibbon()
    );

    contentRoot.add(
      createJetTrail(
        0xff8a00,
        0.44,
        0.45,
        0
      )
    );

    contentRoot.add(
      createJetTrail(
        0xffffff,
        0.36,
        0.47,
        0.03
      )
    );

    contentRoot.add(
      createJetTrail(
        0x22a85a,
        0.28,
        0.49,
        0.06
      )
    );

    confetti = createConfetti();
    contentRoot.add(confetti);

    const videoElements =
      createVideoScreen();

    videoScreen =
      videoElements.screen;

    videoFrame =
      videoElements.frame;

    contentRoot.add(
      videoFrame,
      videoScreen
    );

    anchor.onTargetFound =
      async () => {
        targetVisible = true;

        contentRoot.visible = true;

        contentRoot.scale.setScalar(
          0.02
        );

        contentRoot.position.set(
          0,
          0.05,
          0.12
        );

        trackingStatus.textContent =
          "Card detected • Cinematic experience ready";

        show(playVideoBtn);

        mdVideo.muted = true;
        muted = true;

        if (soundToggle) {
          soundToggle.textContent = "🔇";
        }

        try {
          await mdVideo.play();

          playVideoBtn.textContent =
            "❚❚ Pause leadership message";
        } catch (error) {
          console.warn(
            "Muted video autoplay did not start.",
            error
          );

          playVideoBtn.textContent =
            "▶ Play leadership message";
        }
      };

    anchor.onTargetLost = () => {
      targetVisible = false;

      if (contentRoot) {
        contentRoot.visible = false;
      }

      trackingStatus.textContent =
        "Point your camera at the UPICON greeting card";

      hide(playVideoBtn);
      hide(replayBtn);

      mdVideo.pause();

      playVideoBtn.textContent =
        "▶ Play leadership message";
    };

    await mindarThree.start();

    trackingStatus.textContent =
      "Point your camera at the UPICON greeting card";

    clock = new THREE.Clock();

    renderer.setAnimationLoop(() => {
      const elapsedTime =
        clock.getElapsedTime();

      if (flagMaterial) {
        flagMaterial.uniforms.time.value =
          elapsedTime;
      }

      if (chakra) {
        chakra.rotation.z =
          elapsedTime * 0.45;
      }

      if (confetti) {
        confetti.rotation.z =
          Math.sin(
            elapsedTime * 0.25
          ) * 0.08;

        confetti.position.y =
          Math.sin(
            elapsedTime * 0.8
          ) * 0.03;
      }

      if (
        targetVisible
        && contentRoot
      ) {
        const nextScale =
          THREE.MathUtils.lerp(
            contentRoot.scale.x,
            1,
            0.12
          );

        contentRoot.scale.setScalar(
          nextScale
        );

        contentRoot.position.y =
          0.05
          + Math.sin(
            elapsedTime * 0.9
          ) * 0.012;

        contentRoot.rotation.z =
          Math.sin(
            elapsedTime * 0.55
          ) * 0.006;
      }

      renderer.render(
        scene,
        camera
      );
    });
  } catch (error) {
    console.error(
      "Unable to start AR:",
      error
    );

    trackingStatus.textContent =
      "Could not start camera. Use HTTPS and allow camera permission.";

    if (mindarThree) {
      try {
        await mindarThree.stop();
      } catch (stopError) {
        console.warn(
          "Unable to stop MindAR after failure:",
          stopError
        );
      }
    }

    mindarThree = undefined;
    resetSceneState();

    throw error;
  } finally {
    isStarting = false;
  }
}

async function stopAR() {
  targetVisible = false;

  mdVideo.pause();
  mdVideo.currentTime = 0;

  if (mindarThree) {
    try {
      mindarThree.renderer
        .setAnimationLoop(null);

      await mindarThree.stop();
    } catch (error) {
      console.warn(
        "Error while stopping AR:",
        error
      );
    }
  }

  mindarThree = undefined;

  resetSceneState();

  hide(arView);
  show(landing);
}

$("#launch-btn")?.addEventListener(
  "click",
  () => {
    show(permissionPanel);
  }
);

$("#start-camera-btn")?.addEventListener(
  "click",
  () => {
    startAR().catch((error) => {
      console.error(error);
    });
  }
);

$("#open-card-btn")?.addEventListener(
  "click",
  () => {
    window.open(
      APP_CONFIG.targetImage,
      "_blank",
      "noopener"
    );
  }
);

$("#close-ar-btn")?.addEventListener(
  "click",
  stopAR
);

$("#demo-btn")?.addEventListener(
  "click",
  () => {
    show(demoModal);
  }
);

$(".demo-close")?.addEventListener(
  "click",
  () => {
    hide(demoModal);

    const demoVideo =
      demoModal?.querySelector("video");

    if (demoVideo) {
      demoVideo.pause();
    }
  }
);

$(".modal-close")?.addEventListener(
  "click",
  () => {
    hide(permissionPanel);
  }
);

playVideoBtn?.addEventListener(
  "click",
  async () => {
    if (!videoScreen) {
      return;
    }

    if (mdVideo.paused) {
      mdVideo.muted = muted;

      try {
        await mdVideo.play();

        playVideoBtn.textContent =
          "❚❚ Pause leadership message";

        show(replayBtn);
      } catch (error) {
        console.error(
          "Video playback failed:",
          error
        );

        trackingStatus.textContent =
          "The leadership video could not be played.";
      }
    } else {
      mdVideo.pause();

      playVideoBtn.textContent =
        "▶ Play leadership message";
    }
  }
);

replayBtn?.addEventListener(
  "click",
  async () => {
    mdVideo.currentTime = 0;

    try {
      await mdVideo.play();

      playVideoBtn.textContent =
        "❚❚ Pause leadership message";
    } catch (error) {
      console.error(
        "Replay failed:",
        error
      );
    }
  }
);

soundToggle?.addEventListener(
  "click",
  () => {
    muted = !muted;
    mdVideo.muted = muted;

    soundToggle.textContent =
      muted ? "🔇" : "🔊";
  }
);

mdVideo?.addEventListener(
  "ended",
  () => {
    playVideoBtn.textContent =
      "▶ Play leadership message";

    show(replayBtn);
  }
);

window.addEventListener(
  "beforeunload",
  () => {
    if (mindarThree) {
      mindarThree.renderer
        .setAnimationLoop(null);

      mindarThree.stop();
    }
  }
);

if (
  new URLSearchParams(
    window.location.search
  ).get("source") === "qr"
) {
  const kicker = $(".kicker");

  if (kicker) {
    kicker.textContent =
      "QR VERIFIED • EXPERIENCE READY";
  }
}
