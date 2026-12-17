import * as THREE from "three";

// Effects for the avatar preview. Only drawn in Moony's own 3D viewer; nothing here touches Roblox.

// Roblox-style name above the head: bold white text with a dark outline.
function nameTag(text, hgt) {
  const c = document.createElement("canvas"), g = c.getContext("2d");
  const font = "800 64px Inter, 'Segoe UI', sans-serif";
  g.font = font; const w = Math.ceil(g.measureText(text).width) + 40;
  c.width = w; c.height = 96;
  g.font = font; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 10; g.lineJoin = "round"; g.strokeStyle = "rgba(10,12,18,.85)"; g.strokeText(text, w / 2, 48);
  g.fillStyle = "#fff"; g.fillText(text, w / 2, 48);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  const h = hgt * 0.085; s.scale.set((h * w) / 96, h, 1); s.position.y = hgt * 1.1; s.renderOrder = 10;
  return s;
}

export function buildFx(tagText, hgt) {
  const group = new THREE.Group();
  if (tagText?.trim()) group.add(nameTag(tagText.trim().slice(0, 32), hgt));
  return { group, bg: "#14151a" };
}

// Background for exported pictures: the aura's tint fading to near black.
export function exportBackground(top) {
  const c = document.createElement("canvas"); c.width = 4; c.height = 256;
  const g = c.getContext("2d"), r = g.createLinearGradient(0, 0, 0, 256);
  r.addColorStop(0, top); r.addColorStop(1, "#0b0c10"); g.fillStyle = r; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Shared GLSL: hash, value noise, fbm.
const NOISE = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*vn(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return v; }
float stars(vec2 p, float t){ vec2 c=floor(p); float s=h21(c); vec2 o=fract(p)-.5-(vec2(h21(c+3.),h21(c+7.))-.5)*.6;
  return step(.94,s)*smoothstep(.13,0.,length(o))*(.55+.45*sin(t*3.+s*60.)); }
`;

// Skins swap the avatar's materials. Some keep your clothes' textures (Toon), the rest replace them.
export const CHAMS = [
  { id: "none", name: "Original" },
  { id: "clay", name: "Clay", swatch: "#e6dfd3" },
  { id: "toon", name: "Toon", swatch: "#ffcf5a" },
  { id: "chrome", name: "Chrome", swatch: "#d8dde6" },
  { id: "gold", name: "Gold", swatch: "#f2c045" },
  { id: "obsidian", name: "Obsidian", swatch: "#1a1a22" },
  { id: "ice", name: "Ice", swatch: "#bfe8ff" },
  { id: "holo", name: "Holo foil", swatch: "#c7a6ff" },
  { id: "galaxy", name: "Galaxy", swatch: "#5b35e0" },
  { id: "lava", name: "Lava", swatch: "#ff6a1f" },
  { id: "neon", name: "Neon", swatch: "#36e2ff" },
];

const CHAM_VERT = `varying vec3 vN; varying vec3 vV; varying float vY; varying vec3 vP;
void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vV=-mv.xyz; vN=normalize(normalMatrix*normal); vP=position;
  vY=(modelMatrix*vec4(position,1.)).y; gl_Position=projectionMatrix*mv; }`;

const CHAM_FRAG = {
  // A window into space: the nebula is drawn in screen space so it stays sharp on any body part.
  galaxy: `vec2 p=vV.xy/max(vV.z,.1)*3.+vec2(uTime*.03,uTime*.015);
    float n=fbm(p*2.), m=fbm(p*3.5+n*1.5+5.);
    vec3 col=vec3(.02,.01,.06);
    col=mix(col,vec3(.36,.12,.78),smoothstep(.35,.75,n));
    col=mix(col,vec3(.1,.55,1.),smoothstep(.55,.9,m)*.8);
    col+=vec3(1.,.4,.8)*pow(smoothstep(.6,1.,n*m*1.6),2.)*.7;
    col+=stars(p*40.,uTime);
    col+=vec3(.6,.45,1.)*fr*.8;
    gl_FragColor=vec4(col,1.);`,
  neon: `float scan=.5+.5*sin(vY*14.-uTime*4.);
    gl_FragColor=vec4(vec3(.015,.02,.035)+vec3(.21,.89,1.)*(fr*1.8+scan*.26+.06),1.);`,
  // Thin-film foil: colour shifts with viewing angle, with fine print lines like a trading card.
  holo: `float a=fr*1.6+vY*.18+uTime*.08+fbm(vP.xy*1.5)*.6;
    vec3 film=.55+.45*cos(6.2832*(vec3(0.,.33,.67)+a));
    float lines=.97+.03*sin((vP.x+vP.y)*60.);
    vec3 col=mix(vec3(.78,.8,.86),film,.75)*lines+fr*.35;
    gl_FragColor=vec4(col,1.);`,
  // Cooling rock with glowing cracks that slowly crawl.
  lava: `float n=fbm(vP.xy*1.3+vec2(0.,uTime*.06))*.65+fbm(vP.zy*1.3-uTime*.04)*.35;
    float crack=1.-smoothstep(.0,.045,abs(n-.5));
    float pulse=.75+.25*sin(uTime*2.+n*12.);
    vec3 rock=mix(vec3(.05,.035,.03),vec3(.16,.1,.08),fbm(vP.xy*5.));
    vec3 col=rock+vec3(1.,.38,.06)*crack*pulse*1.6+vec3(1.,.55,.2)*pow(crack,6.)*.8;
    gl_FragColor=vec4(col,1.);`,
};

export function makeCham(id, time) {
  const std = (o) => () => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, ...o });
  const phys = (o) => () => new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, ...o });
  if (id === "clay") return std({ color: 0xe6dfd3, roughness: 0.95, metalness: 0 });
  if (id === "chrome") return std({ color: 0xe6eaf0, metalness: 1, roughness: 0.1 });
  if (id === "gold") return std({ color: 0xf1c04a, metalness: 1, roughness: 0.22 });
  if (id === "obsidian") return phys({ color: 0x0d0d12, metalness: 0.1, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.04 });
  if (id === "ice") return phys({ color: 0xcdeeff, metalness: 0, roughness: 0.18, transmission: 0.85, thickness: 0.8, ior: 1.31, clearcoat: 1 });
  // Toon keeps each part's own texture and colour, shaded in three flat steps.
  if (id === "toon") {
    const steps = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat);
    steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true;
    return (orig) => new THREE.MeshToonMaterial({ map: orig?.map || null, color: orig?.color?.clone() || new THREE.Color(0xffffff), gradientMap: steps, side: THREE.DoubleSide, alphaTest: orig?.alphaTest || 0 });
  }
  const body = CHAM_FRAG[id];
  if (!body) return null;
  return () => new THREE.ShaderMaterial({
    uniforms: { uTime: time },
    vertexShader: CHAM_VERT,
    fragmentShader: `uniform float uTime; varying vec3 vN; varying vec3 vV; varying float vY; varying vec3 vP;${NOISE}
      void main(){ float fr=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.); ${body} }`,
    side: THREE.DoubleSide,
  });
}

// Backgrounds: an inside-out sphere with a shader. Studio keeps the stud floor.
export const BACKDROPS = [
  { id: "studio", name: "Stud floor" },
  { id: "photo", name: "Photo studio", swatch: "#e9e9ec" },
  { id: "sky", name: "Clear sky", swatch: "#6fb6ff" },
  { id: "sunset", name: "Sunset", swatch: "#ff8a5c" },
  { id: "city", name: "City night", swatch: "#2b2f6b" },
  { id: "ocean", name: "Underwater", swatch: "#0d6e9e" },
  { id: "space", name: "Space", swatch: "#2a1660" },
  { id: "aurora", name: "Aurora", swatch: "#1fd8a0" },
  { id: "vapor", name: "Retro grid", swatch: "#ff4fa8" },
];

const BG_FRAG = {
  // A seamless white sweep, like a product photo.
  photo: `vec3 col=mix(vec3(.80,.80,.83),vec3(.97,.97,.98),smoothstep(-.6,.5,d.y));
    col*=1.-.08*smoothstep(.3,1.,length(d.xz));`,
  sky: `vec3 col=mix(vec3(.62,.8,.98),vec3(.18,.45,.9),smoothstep(-.05,.8,d.y));
    vec2 c=d.xz/max(d.y+.25,.05)*.5+vec2(uTime*.02,0.);
    float cl=smoothstep(.5,.78,fbm(c*1.4));
    col=mix(col,vec3(1.),cl*.85*smoothstep(-.1,.2,d.y));
    col=mix(col,vec3(.42,.62,.4),smoothstep(0.,-.08,d.y));`,
  sunset: `vec3 col=mix(vec3(1.,.55,.32),vec3(.98,.34,.42),smoothstep(-.02,.18,d.y));
    col=mix(col,vec3(.36,.18,.45),smoothstep(.15,.6,d.y));
    col=mix(col,vec3(.08,.06,.18),smoothstep(.6,1.,d.y));
    float sun=smoothstep(.12,.1,length(vec2(d.x-.0,d.y-.05)*vec2(1.,1.4)));
    col=mix(col,vec3(1.,.9,.6),sun);
    col+=vec3(1.,.6,.3)*pow(max(0.,1.-length(vec2(d.x,d.y-.05))),6.)*.35;
    float cl=fbm(vec2(d.x*3.+uTime*.02,d.y*9.));
    col=mix(col,vec3(.95,.45,.45),smoothstep(.55,.75,cl)*smoothstep(.02,.12,d.y)*smoothstep(.45,.2,d.y)*.6);
    if(d.y<0.) col=mix(vec3(.12,.06,.12),col,smoothstep(-.25,0.,d.y)*.4);`,
  city: `float ang=atan(d.z,d.x)*12.;
    vec3 col=mix(vec3(.04,.04,.1),vec3(.16,.12,.32),smoothstep(.5,-.05,d.y));
    col+=stars(vec2(ang*6.,d.y*60.),uTime)*smoothstep(.1,.45,d.y);
    float id=floor(ang*2.5), h=-.02+h21(vec2(id,1.))*.1;
    if(d.y<h){ col=vec3(.025,.025,.06);
      vec2 w=vec2(fract(ang*2.5)*7.,d.y*160.); vec2 wi=floor(w);
      float lit=step(.78,h21(wi+id*13.))*step(.3,fract(w.x))*step(.35,fract(w.y))*step(d.y,h-.008);
      col+=mix(vec3(1.,.8,.45),vec3(.6,.8,1.),h21(wi))*lit*.8; }
    if(d.y<-.06){ col=mix(vec3(.02,.02,.04),vec3(.08,.06,.14),smoothstep(-.5,-.06,d.y)); }
    col+=vec3(.55,.35,.95)*pow(max(0.,1.-abs(d.y-h)*8.),3.)*.15;`,
  ocean: `vec3 col=mix(vec3(.01,.16,.25),vec3(.05,.48,.62),smoothstep(-.6,.9,d.y));
    vec2 q=d.xz/max(abs(d.y)+.3,.05)*1.5+uTime*.05;
    float c=pow(abs(sin(fbm(q*2.)*12.+uTime)),8.);
    col+=vec3(.5,.9,1.)*c*.18*smoothstep(-.2,.6,d.y);
    float rays=pow(max(0.,sin(atan(d.z,d.x)*14.+fbm(d.xz*3.+uTime*.1)*3.)),6.)*smoothstep(0.,.9,d.y);
    col+=vec3(.6,.95,1.)*rays*.12;`,
  space: `vec3 col=mix(vec3(.02,.015,.05),vec3(.04,.02,.09),d.y*.5+.5);
    float n=mix(fbm(d.xy*3.+uTime*.02),fbm(d.zy*3.-uTime*.02),abs(d.x));
    float m=mix(fbm(d.xy*5.+7.),fbm(d.zy*5.+7.),abs(d.x));
    col+=vec3(.3,.1,.6)*smoothstep(.45,.85,n)*.9;
    col+=vec3(.1,.4,.9)*smoothstep(.55,.9,m)*.5;
    col+=stars(mix(d.xy,d.zy,step(abs(d.z),abs(d.x)))*90.,uTime);`,
  aurora: `vec3 col=mix(vec3(.01,.03,.04),vec3(.01,.02,.07),smoothstep(-.1,.8,d.y));
    float band=fbm(vec2(d.x*2.+uTime*.06,d.z*2.-uTime*.04));
    float curtain=pow(.5+.5*sin(band*12.+uTime*.6),3.)*smoothstep(-.5,-.15,d.y)*smoothstep(.7,.1,d.y);
    col+=mix(vec3(.1,1.,.6),vec3(.6,.3,1.),smoothstep(-.3,.4,d.y))*curtain*1.1;
    col+=stars(mix(d.xy,d.zy,step(abs(d.z),abs(d.x)))*90.,uTime)*smoothstep(-.4,.2,d.y);`,
  vapor: `vec3 col=mix(vec3(.98,.32,.6),vec3(.12,.04,.25),smoothstep(-.02,.5,d.y));
    col=mix(col,vec3(.05,.01,.1),smoothstep(.5,1.,d.y));
    if(d.y<0.){ vec2 g=d.xz/max(-d.y,.02)*.6+vec2(0.,uTime*.4);
      vec2 l=abs(fract(g)-.5); float line=smoothstep(.04,0.,min(l.x,l.y)-.02*(1.+(-d.y)));
      col=mix(vec3(.06,.01,.1),vec3(1.,.3,.85),line*smoothstep(-.9,0.,d.y)); }
    col+=vec3(1.,.5,.8)*smoothstep(.06,0.,abs(d.y))*.6;`,
};

export function makeBackdrop(id, time) {
  const body = BG_FRAG[id];
  if (!body) return null;
  const m = new THREE.Mesh(new THREE.SphereGeometry(200, 48, 32), new THREE.ShaderMaterial({
    uniforms: { uTime: time },
    vertexShader: "varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `uniform float uTime; varying vec3 vD;${NOISE} void main(){ vec3 d=normalize(vD); ${body} gl_FragColor=vec4(col,1.); }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  }));
  m.renderOrder = -1;
  return m;
}
