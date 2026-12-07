import { WIDTH, HEIGHT } from '../../config/constants.js';
const vertexShader = `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    contrast: { value: 1 },
    sat: { value: 1 },
    levels: { value: 0 },
    dither: { value: 0 },
  },
  vertexShader,
  fragmentShader: `uniform sampler2D tDiffuse;uniform float contrast,sat,levels,dither;varying vec2 vUv;float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec3 col=texture2D(tDiffuse,vUv).rgb;col=(col-.5)*contrast+.5;float l=dot(col,vec3(.299,.587,.114));col=mix(vec3(l),col,sat);if(levels>0.){float n=(hash(gl_FragCoord.xy)-.5)*dither;col=floor((col+n/levels)*levels+.5)/levels;}gl_FragColor=vec4(clamp(col,0.,1.),1.);}`,
};
export const SkylineCRT = {
  uniforms: {
    tDiffuse: { value: null },
    uScan: { value: 0 },
    uCurve: { value: 0 },
    uMask: { value: 0 },
    uAberr: { value: 0 },
    uVignette: { value: 0 },
    uNoise: { value: 0 },
    uRes: { value: [WIDTH, HEIGHT] },
    uTime: { value: 0 },
  },
  vertexShader,
  fragmentShader: `uniform sampler2D tDiffuse;uniform float uScan,uCurve,uMask,uAberr,uVignette,uNoise,uTime;uniform vec2 uRes;varying vec2 vUv;float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec2 cc=vUv-.5;vec2 uv=.5+cc*(1.+uCurve*dot(cc,cc));if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.)))){gl_FragColor=vec4(0.,0.,0.,1.);return;}float ab=uAberr/max(1.,uRes.x);vec3 col=vec3(texture2D(tDiffuse,uv+vec2(ab,0.)).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-vec2(ab,0.)).b);float scan=.5+.5*cos(gl_FragCoord.y*3.14159265);col*=mix(1.,scan,uScan);float x=mod(floor(gl_FragCoord.x),3.);vec3 mask=x<1.?vec3(1.,.35,.35):x<2.?vec3(.35,1.,.35):vec3(.35,.35,1.);col*=mix(vec3(1.),mask,uMask);float v=1.-smoothstep(.2,.9,length(cc)*1.3);col*=mix(1.,v,uVignette);col*=1.+uScan*.22+uMask*.30;col+=(hash(gl_FragCoord.xy+uTime)-.5)*uNoise;gl_FragColor=vec4(clamp(col,0.,1.),1.);}`,
};
