import * as T from "./three.module.min.js";
import { randomizer, tau } from "./kit.js";

// A shared tile gives the dust lanes detail without a large panorama or 3D noise loop.
export function skyDome() {
  const rng = randomizer(319);
  const noise = new T.DataTexture(
    Uint8Array.from({ length: 128 * 128 }, () => rng(0, 256)),
    128,
    128,
    T.RedFormat
  );
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.minFilter = noise.magFilter = T.LinearFilter;
  noise.needsUpdate = true;
  const material = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: {
      noiseMap: { value: noise },
      night: { value: 0 },
      time: { value: 0 },
      viewport: { value: new T.Vector2() },
      aurora: { value: 0 },
      sunset: { value: 0 },
    },
    vertexShader: `varying vec3 vDir;
      void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 vDir;
      uniform float night,time,aurora,sunset;
      uniform vec2 viewport;
      uniform sampler2D noiseMap;
      float clouds(vec2 p){
        return .49*texture2D(noiseMap,p).r + .27*texture2D(noiseMap,p*2.3).r
             + .16*texture2D(noiseMap,p*5.1).r + .08*texture2D(noiseMap,p*14.5).r;
      }
      // Smooth the broad folds while retaining the finer, irregular rays.
      float drift(vec2 p) {
        vec2 f=fract(p);
        return texture2D(noiseMap,(floor(p)+.5+f*f*(3.-2.*f))/128.).r;
      }
      vec3 veil(vec2 dir, float height, float seed) {
        vec2 wind=vec2(.105,-.046)*time;
        vec2 p=dir+seed;
        float fold=drift(p*3.7+wind*.54);
        float eddy=drift(p*9.5-wind+fold*1.4);
        float curl=drift(p*18.+wind+vec2(fold,eddy));
        float y=height-.124*(fold-.5)-.039*(eddy-.5)-.014*(curl-.5);
        float rise=y/(.085+.10*eddy+.07*fold);
        // Branch the luminous filaments as they fan out, then let their colour
        // soften to violet in the upper atmosphere.
        vec2 strand=dir+vec2(-dir.y,dir.x)*y*(.1+.28*fold);
        float ray=drift(strand*51.+wind*1.7+curl);
        float silk=texture2D(noiseMap,strand*1.69+wind*.031+ray*.017).r;
        float edge=smoothstep(-.23,.11,rise)*exp2(-max(rise,0.)*3.2);
        float mist=exp2(-abs(rise-.17)*2.6);
        float flare=(.27+.32*fold+.43*curl)*(.44+.58*ray+.29*silk);
        vec3 hue=mix(vec3(.27,1.,.56),vec3(.07,.74,.93),smoothstep(-.18,.53,rise+.27*(eddy-.5)));
        hue=mix(hue,vec3(.62,.24,.91),smoothstep(.32,.89,rise));
        return hue*(edge*flare+.21*mist)+vec3(.31,.07,.47)*.21*exp2(-abs(rise-.76)*3.5);
      }
      vec3 northernLights(vec3 d) {
        if(d.y<-.5 || d.y>.87)return vec3(0.);
        // The horizontal direction wraps continuously when the camera orbits.
        // The southern arc sits higher as seen from the end of the pier.
        vec2 dir=normalize(d.xz);
        float y=d.y+.03-.137*dir.y;
        float ripple=.09*sin(4.7*dir.x+.9*dir.y+.43*sin(.14*time));
        vec3 nearArc=veil(dir,y+ripple,0.);
        vec3 distantArc=veil(dir.yx,y-.105-.53*ripple,4.7);
        return (.78*nearArc+.46*distantArc)*smoothstep(-.5,-.31,d.y)*(1.-smoothstep(.61,.87,d.y));
      }
      vec3 goldenHour(vec3 d) {
        vec3 sun=normalize(vec3(-.10,.085,1.));
        float r=length(d-sun);
        float facing=smoothstep(-.7,1.,dot(d,sun));
        vec3 sky=mix(vec3(.92,.42,.51),vec3(1.,.72,.41),facing);
        sky=mix(sky,vec3(.96,.42,.56),smoothstep(.015,.195,d.y));
        sky=mix(sky,vec3(.35,.24,.63),smoothstep(.12,.365,d.y));
        sky=mix(sky,vec3(.075,.12,.37),smoothstep(.285,.68,d.y));
        sky=mix(sky,vec3(.43,.25,.57),smoothstep(.0,.5,-d.y));
        // Feathered cirrus lit from below. The colour and the projected
        // direction of the sun are independent of the viewport aspect.
        vec2 uv=vec2(d.x+.3*d.z+.004*time,d.y*4.9);
        float wisps=clouds(uv*.072+vec2(0.,.37));
        float streaks=clouds(uv*vec2(.12,.36)+wisps*.025);
        float density=smoothstep(.5,.77,wisps*.63+streaks*.37)*smoothstep(.0,.14,d.y)*(1.-smoothstep(.36,.6,d.y));
        vec3 rim=mix(vec3(1.,.77,.48),vec3(.98,.45,.61),smoothstep(.13,.43,d.y));
        sky=mix(sky,mix(rim,vec3(.59,.29,.55),smoothstep(.54,1.,density)),density*.81);
        sky+=vec3(.24,.19,.025)*exp(-3.8*r)+vec3(.22,.28,.32)*exp(-15.*r);
        return mix(sky,vec3(1.,1.,.88),1.-smoothstep(.046,.049,r));
      }
      vec3 galaxy(vec3 d) {
        vec2 p=vec2(d.x+.37*d.z,d.y-.17*d.z);
        float n=clouds(p*vec2(.062,.15));
        float strand=clouds(.35*p+vec2(.25,.64));
        float y=d.y-.44*d.x-.14*d.z + .11*(n-.5);
        float band=exp(-abs(y)*9.);
        float rift=smoothstep(.0,.064,abs(y+.04*(strand-.4)));
        vec3 hue=mix(vec3(.06,.37,.71),vec3(.63,.17,.6),smoothstep(.32,.76,n));
        return (hue*.95 + vec3(.32,.28,.24)*strand)*band*(.36+.64*rift)*n*(.36+strand);
      }
      vec3 meteor() {
        float cycle=floor(time/9.);
        float u=mod(time,9.)-1.2;
        if(u<0.||u>1.45)return vec3(0.);
        vec2 p=gl_FragCoord.xy/viewport;
        vec2 head=vec2(.72+.12*sin(cycle*17.),.97)-vec2(.32,.24)*u;
        vec2 d=(p-head)*viewport/min(viewport.x,viewport.y);
        vec2 dir=normalize(vec2(.32,.24)*viewport);
        float l=dot(d,dir),w=abs(dot(d,vec2(-dir.y,dir.x)));
        float tail=exp(-w*680.-max(0.,l)*14.)*step(0.,l)*max(0.,1.-l*3.);
        float light=tail+1.6*exp(-length(d)*225.);
        return vec3(.68,.86,1.)*light*smoothstep(0.,.28,u)*(1.-smoothstep(.72,1.45,u));
      }
      void main(){
        vec3 d=normalize(vDir);
        float h=smoothstep(-.65,.08,d.y);
        float glow=pow(max(0.,dot(d,normalize(vec3(-.8,.17,-1.)))),6.);
        vec3 day=mix(vec3(.99,.83,.84),vec3(.29,.69,.98),h);
        day=mix(day,vec3(.72,.91,1.),.67*exp(-36.*pow(abs(d.y+.31),2.)));
        vec3 dusk=mix(vec3(.23,.16,.42),vec3(.019,.045,.16),h);
        if(night>.001)dusk+=galaxy(d)*(1.-.47*aurora)+meteor();
        if(aurora>.001)dusk+=northernLights(d)*aurora;
        vec3 sky=mix(day+glow*vec3(.2,.08,0.),dusk+glow*vec3(.085,.06,.13),night);
        if(sunset>.001)sky=mix(sky,goldenHour(d),sunset);
        gl_FragColor=vec4(sky,1.);
      }`,
  });
  const dome = new T.Mesh(new T.SphereGeometry(110, 32, 20), material);
  dome.renderOrder = 1;
  dome.onBeforeRender = (renderer) => renderer.getDrawingBufferSize(material.uniforms.viewport.value);
  return dome;
}

// One draw call for both the all-sky field and the denser ribbon of stars.
export function starField() {
  const rng = randomizer(7351);
  const positions = [],
    seeds = [];
  for (let i = 0; i < 12400; i++) {
    const a = rng(0, tau),
      x = Math.cos(a),
      z = Math.sin(a);
    const p = new T.Vector3();
    if (i < 7900) {
      const y = rng(-1, 1),
        radius = Math.sqrt(1 - y * y);
      p.set(radius * x, y, radius * z);
    } else p.set(x, 0.44 * x + 0.14 * z + 0.106 * (rng() + rng() + rng() - 1.5), z).normalize();
    positions.push(...p.multiplyScalar(90).toArray());
    seeds.push(rng(0, tau), rng(), rng());
  }
  const space = new T.BufferGeometry();
  space.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  space.setAttribute("seed", new T.Float32BufferAttribute(seeds, 3));
  const material = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, night: { value: 0 }, ratio: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 seed;
      uniform float time,ratio;
      varying float intensity,flare;
      varying vec3 tint;
      void main(){
        float big=pow(seed.y,9.);
        float wave=.76+.24*sin(seed.x+time*(.63+seed.z*1.1));
        intensity=(.28+.85*seed.y)*wave;
        flare=smoothstep(.68,1.,big);
        tint=mix(vec3(.52,.77,1.),vec3(1.,.9,.7),seed.z);
        gl_PointSize=ratio*(1.4+big*3.+flare*7.*wave);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `varying float intensity,flare;
      varying vec3 tint;
      uniform float night;
      void main(){
        vec2 q=abs(gl_PointCoord-.5)*2.;
        float r=length(q);
        float core=1.-smoothstep(.06,.98-.65*flare,r);
        float spikes=exp(-min(q.x,q.y)*15.)*max(0.,1.-r);
        gl_FragColor=vec4(tint,night*intensity*(core+flare*(spikes+.3*exp(-r*3.))));
      }`,
  });
  const points = new T.Points(space, material);
  points.onBeforeRender = (renderer) => (material.uniforms.ratio.value = renderer.getPixelRatio());
  return points;
}
