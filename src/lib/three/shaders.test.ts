import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fragmentShader, vertexShader } from './shaders';

// The names the scene sets on the material. If one is renamed in only one place, the shader
// would silently ignore it, so this test keeps them in sync.
const sceneSource = readFileSync(
  path.resolve(process.cwd(), 'src/lib/three/particleScene.ts'),
  'utf8',
);

function sceneUniforms(): string[] {
  const block = sceneSource.match(/const uniforms = \{([\s\S]*?)\n  \};/);
  if (!block) throw new Error('uniforms block not found');
  return [...block[1].matchAll(/^\s{4}(u[A-Za-z]+):/gm)].map((m) => m[1]);
}

function sceneAttributes(): string[] {
  return [...sceneSource.matchAll(/setAttribute\('(a[A-Za-z]+)'/g)].map((m) => m[1]);
}

describe('particle shaders', () => {
  const all = vertexShader + fragmentShader;

  it('declares every uniform the scene provides', () => {
    const names = sceneUniforms();
    expect(names.length).toBeGreaterThan(5);
    for (const name of names) {
      expect(all, `uniform ${name}`).toMatch(new RegExp(`uniform\\s+\\w+\\s+${name}\\b`));
    }
  });

  it('declares every custom attribute the scene provides', () => {
    const names = sceneAttributes();
    expect(names.sort()).toEqual(['aBright', 'aRand', 'aScatter']);
    for (const name of names) {
      expect(vertexShader, `attribute ${name}`).toMatch(
        new RegExp(`attribute\\s+\\w+\\s+${name}\\b`),
      );
    }
  });

  it('passes varyings from the vertex to the fragment shader', () => {
    for (const v of ['vBright', 'vGlow']) {
      expect(vertexShader).toMatch(new RegExp(`varying\\s+float\\s+${v}`));
      expect(fragmentShader).toMatch(new RegExp(`varying\\s+float\\s+${v}`));
    }
  });

  it('writes a position and a colour', () => {
    expect(vertexShader).toContain('gl_Position');
    expect(vertexShader).toContain('gl_PointSize');
    expect(fragmentShader).toContain('gl_FragColor');
  });
});
