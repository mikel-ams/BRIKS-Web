export const CRT = {
  uniforms: {
    tDiffuse: { value: null },
    amount: { value: 0.5 },
    time: { value: 0 },
    hit: { value: 0 },
    noiseScale: { value: 1 },
    res: { value: [288, 512] },
  },
  vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform sampler2D tDiffuse;uniform float amount,time,hit,noiseScale;uniform vec2 res;varying vec2 vUv;void main(){vec2 q=vUv*2.-1.;vec2 uv=(q*(1.+amount*.025*dot(q,q)))*.5+.5;float shift=amount*.0009+hit*.005;vec3 c=texture2D(tDiffuse,uv).rgb;c.r=texture2D(tDiffuse,uv+vec2(shift,0.)).r;c.b=texture2D(tDiffuse,uv-vec2(shift,0.)).b;float scan=1.-amount*.05*(.5+.5*cos(gl_FragCoord.y*3.14159265));float mask=1.-amount*.022*(.5+.5*cos(gl_FragCoord.x*2.0943951));float vign=1.-dot(q,q)*(amount*.045);float noise=fract(sin(dot(uv+time*.0001,vec2(12.9898,78.233)))*43758.5453)-.5;c=c*scan*mask*vign+noise*amount*.025*noiseScale;if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)c=vec3(0.);gl_FragColor=vec4(c,1.);}`,
};
