import { BallLight } from './shaders/ball-light.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Vector2 } from 'three';
import { CRT } from './shaders/crt.glsl.js';
import { GradeShader, SkylineCRT } from './shaders/skyline-fx.js';
export function post(renderer, scene, camera, background, bgCamera) {
  const composer = new EffectComposer(renderer);
  const bg = new RenderPass(background, bgCamera),
    render = new RenderPass(scene, camera),
    bloom = new UnrealBloomPass(new Vector2(288, 512), 0.4, 0.35, 0.75),
    crt = new ShaderPass(CRT),
    out = new OutputPass(),
    grade = new ShaderPass(GradeShader),
    skyCRT = new ShaderPass(SkylineCRT),
    light = new ShaderPass(BallLight);
  for (const pass of [bg, render, bloom, crt, out, grade, light, skyCRT])
    composer.addPass(pass);
  return { composer, bg, render, bloom, crt, out, grade, light, skyCRT };
}
