// GLSL for the hero particle field. Kept as plain strings so no bundler loader is needed.

export const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uProgress;   // 0 = scattered, 1 = assembled into the face
  uniform vec2  uMouse;      // cursor position in the particle plane's local space
  uniform float uRadius;     // cursor influence radius
  uniform float uStrength;   // how far particles are pushed away
  uniform float uSize;
  uniform float uPixelRatio;

  attribute vec3  aScatter;  // random start position for the assemble intro
  attribute float aRand;
  attribute float aBright;

  varying float vBright;
  varying float vGlow;

  void main() {
    // Staggered assemble: each particle starts a little later than the last.
    float t = clamp((uProgress - aRand * 0.45) / 0.55, 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);
    vec3 p = mix(aScatter, position, t);

    // Idle drift so the face feels alive even when the cursor is still.
    float ph = aRand * 40.0;
    p += vec3(sin(uTime * 0.6 + ph), cos(uTime * 0.5 + ph * 0.7), sin(uTime * 0.4 + ph * 0.4))
         * 0.008 * (0.4 + aRand);

    // Cursor repulsion: particles near the pointer are pushed outward and toward the camera.
    vec2 d = p.xy - uMouse;
    float dist = length(d);
    float f = smoothstep(uRadius, 0.0, dist);
    vec2 dir = dist > 0.0001 ? d / dist : vec2(0.0);
    p.xy += dir * f * uStrength * (0.4 + aRand * 0.8);
    p.z  += f * uStrength * 1.6 * (aRand - 0.15);

    vGlow = f;
    vBright = aBright;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uPixelRatio * (0.55 + aBright * 0.9 + f * 1.4) * (1.0 / -mv.z);
  }
`;

export const fragmentShader = /* glsl */ `
  precision highp float;

  uniform vec3  uCyan;
  uniform vec3  uPurple;
  uniform float uOpacity;

  varying float vBright;
  varying float vGlow;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;

    // Soft round sprite
    float a = pow(smoothstep(0.5, 0.0, d), 1.6);

    // Purple in the shadows, cyan in the highlights, white-hot near the cursor.
    vec3 col = mix(uPurple, uCyan, smoothstep(0.1, 0.6, vBright));
    col = mix(col, vec3(1.0), vGlow * 0.65 + smoothstep(0.9, 1.0, vBright) * 0.35);

    gl_FragColor = vec4(col, a * (0.4 + vBright * 0.6 + vGlow) * uOpacity);
  }
`;
