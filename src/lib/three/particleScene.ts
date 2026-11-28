import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { fragmentShader, vertexShader } from './shaders';
import { samplePoints, seededRandom } from './sample';

export interface ParticleSceneOptions {
  /** Element the canvas is appended to. It should be positioned and sized by CSS. */
  container: HTMLElement;
  /** URL of the image the particles are sampled from. */
  imageUrl: string;
  /** Skip all motion and interaction and draw a single static frame. */
  reducedMotion: boolean;
}

export interface ParticleScene {
  /** Plays the scatter-to-face intro. Safe to call once. */
  assemble: () => void;
  dispose: () => void;
}

const CYAN = '#00f0ff';
const PURPLE = '#5b36a6';

function loadImageData(url: string, maxWidth: number): Promise<ImageData> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const scale = Math.min(1, maxWidth / img.naturalWidth);
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        reject(new Error('2D canvas not available'));
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(ctx.getImageData(0, 0, w, h));
    };
    img.onerror = () => reject(new Error(`Failed to load ${url}`));
    img.src = url;
  });
}

/**
 * Builds the hero scene: a cloud of cyan and purple particles sampled from an image, pushed away
 * by the cursor with a GLSL vertex shader. Throws if WebGL is unavailable (the caller catches it,
 * and the hero simply stays text-only).
 */
export async function createParticleScene(options: ParticleSceneOptions): Promise<ParticleScene> {
  const { container, imageUrl, reducedMotion } = options;

  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const small = window.innerWidth < 768;
  const lowPower = coarse || small;

  const image = await loadImageData(imageUrl, 480);
  const sampled = samplePoints(image, {
    stride: lowPower ? 3 : 2,
    threshold: 0.05,
    gamma: 0.6,
    maxCount: lowPower ? 9000 : 32000,
    worldHeight: 3,
    depth: 0.45,
    random: seededRandom(1337),
  });
  if (sampled.count === 0) throw new Error('No particles sampled');

  const renderer = new WebGLRenderer({
    alpha: true,
    antialias: false,
    powerPreference: 'high-performance',
  });
  const pixelRatio = Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 1.75);
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  container.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 50);
  camera.position.z = 6;
  const group = new Group();
  scene.add(group);

  // Per-particle attributes
  const random = seededRandom(99);
  const scatter = new Float32Array(sampled.count * 3);
  const rand = new Float32Array(sampled.count);
  for (let i = 0; i < sampled.count; i++) {
    const angle = random() * Math.PI * 2;
    const radius = 2.5 + random() * 4;
    scatter[i * 3] = Math.cos(angle) * radius;
    scatter[i * 3 + 1] = Math.sin(angle) * radius;
    scatter[i * 3 + 2] = (random() - 0.5) * 8;
    rand[i] = random();
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(sampled.positions, 3));
  geometry.setAttribute('aScatter', new BufferAttribute(scatter, 3));
  geometry.setAttribute('aRand', new BufferAttribute(rand, 1));
  geometry.setAttribute('aBright', new BufferAttribute(sampled.brightness, 1));

  const uniforms = {
    uTime: { value: 0 },
    uProgress: { value: reducedMotion ? 1 : 0 },
    uMouse: { value: new Vector2(999, 999) },
    uRadius: { value: 0.65 },
    uStrength: { value: 0.55 },
    uSize: { value: lowPower ? 16 : 15 },
    uPixelRatio: { value: pixelRatio },
    uCyan: { value: new Color(CYAN) },
    uPurple: { value: new Color(PURPLE) },
    uOpacity: { value: 1 },
  };

  const material = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });

  const points = new Points(geometry, material);
  points.frustumCulled = false;
  group.add(points);

  // ----- layout -----
  const layout = () => {
    const width = container.clientWidth || 1;
    const height = container.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    const visibleHeight = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    const visibleWidth = visibleHeight * camera.aspect;
    const wide = camera.aspect > 1.1;
    // Desktop: face on the right. Mobile: centred behind the text and dimmed.
    group.position.x = wide ? visibleWidth * 0.27 : 0;
    group.position.y = wide ? 0 : visibleHeight * 0.08;
    const scale = wide ? 1.2 : Math.min(1, (visibleWidth * 0.95) / (3 * 0.5625));
    group.scale.setScalar(scale);
    uniforms.uOpacity.value = wide ? 1 : 0.5;
  };

  // ----- pointer -----
  const target = new Vector2(0, 0); // normalised device coords
  const smoothed = new Vector2(0, 0);
  const raycastPoint = new Vector3();
  const direction = new Vector3();
  let pointerActive = false;

  const onPointerMove = (event: PointerEvent) => {
    const rect = container.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    target.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -(((event.clientY - rect.top) / rect.height) * 2 - 1),
    );
    pointerActive = true;
  };
  const onPointerLeave = () => {
    pointerActive = false;
  };

  // Converts the smoothed pointer into the particle plane's local space for the shader.
  const updateMouseUniform = () => {
    if (!pointerActive) {
      uniforms.uMouse.value.set(999, 999);
      return;
    }
    raycastPoint.set(smoothed.x, smoothed.y, 0.5).unproject(camera);
    direction.copy(raycastPoint).sub(camera.position).normalize();
    const distance = -camera.position.z / direction.z;
    raycastPoint.copy(camera.position).addScaledVector(direction, distance);
    const s = group.scale.x || 1;
    uniforms.uMouse.value.set(
      (raycastPoint.x - group.position.x) / s,
      (raycastPoint.y - group.position.y) / s,
    );
  };

  // ----- render loop -----
  let frame = 0;
  let last = performance.now();
  let running = false;
  let visible = true;
  let disposed = false;

  const render = () => renderer.render(scene, camera);

  const tick = (now: number) => {
    frame = 0;
    if (disposed || !running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    uniforms.uTime.value += dt;
    const ease = 1 - Math.exp(-dt * 9);
    smoothed.x += (target.x - smoothed.x) * ease;
    smoothed.y += (target.y - smoothed.y) * ease;
    group.rotation.y += (smoothed.x * 0.22 - group.rotation.y) * ease;
    group.rotation.x += (-smoothed.y * 0.1 - group.rotation.x) * ease;
    updateMouseUniform();

    render();
    frame = requestAnimationFrame(tick);
  };

  const start = () => {
    if (running || disposed || reducedMotion) return;
    running = true;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  const stop = () => {
    running = false;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };
  const syncRunning = () => {
    if (visible && !document.hidden) start();
    else stop();
  };

  layout();
  render();

  const resizeObserver = new ResizeObserver(() => {
    layout();
    if (!running) render();
  });
  resizeObserver.observe(container);

  const intersection = new IntersectionObserver(
    (entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      syncRunning();
    },
    { threshold: 0 },
  );
  intersection.observe(container);

  const onVisibility = () => syncRunning();
  const onContextLost = (event: Event) => {
    event.preventDefault();
    stop();
  };

  if (!reducedMotion) {
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibility);
    canvas.addEventListener('webglcontextlost', onContextLost);
    syncRunning();
  }

  let assembled = reducedMotion;

  return {
    assemble() {
      if (assembled || disposed) return;
      assembled = true;
      import('gsap').then(({ gsap }) => {
        if (disposed) return;
        gsap.to(uniforms.uProgress, { value: 1, duration: 2.6, ease: 'power3.out' });
      });
    },
    dispose() {
      disposed = true;
      stop();
      resizeObserver.disconnect();
      intersection.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
