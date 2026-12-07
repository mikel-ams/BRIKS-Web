import { WIDTH, HEIGHT } from '../../config/constants.js';
// Single screen-space light pass; explicit palette-dependent falloff and tint.
export const BallLight = {
  uniforms: {
    tDiffuse: { value: null },
    centers: { value: new Float32Array(10) },
    count: { value: 0 },
    tint: { value: [1, 1, 1] },
    radius: { value: 40 },
    intensity: { value: 0.08 },
    style: { value: 0 },
    surface: { value: null },
    strength: { value: 0.4 },
  },
  vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform sampler2D tDiffuse,surface;uniform vec2 centers[5];uniform int count;uniform vec3 tint;uniform float radius,intensity,style,strength;varying vec2 vUv;void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;vec2 p=vec2(vUv.x*${WIDTH}.,(1.-vUv.y)*${HEIGHT}.);float l=0.;for(int i=0;i<5;i++){if(i>=count)break;float d=length(p-centers[i])/radius;float f=exp(-4.5*d*d);l+=f;}float receiver=texture2D(surface,vUv).a;vec3 glow=tint*min(l*(intensity+receiver*strength*.68),.65);c=1.-(1.-c)*(1.-glow);gl_FragColor=vec4(clamp(c,0.,1.),1.);}`,
};
