// Colour travels through two paths in seawater. The surface filters direct
// light first. The distance from each fragment to the lens adds backscatter.
import * as T from './vendor/three.module.min.js'
const uniform = (value) => ({ value })
// Sunlight focused into fine moving ridges. Periodic cells keep the projection
// seamless on the sand, beams, shoals and suit as the water moves.
function caustics() {
  const n = 256,
    lattice = 8,
    data = new Uint8Array(n * n)
  let seed = 231
  const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296
  const cells = Array.from({ length: lattice * lattice }, () => [
    0.19 + 0.62 * random(),
    0.08 + 0.84 * random(),
  ])
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (i / n) * lattice,
        y = (j / n) * lattice
      let a = 99,
        b = 99
      for (let u = Math.floor(x) - 1; u <= Math.floor(x) + 1; u++)
        for (let v = Math.floor(y) - 1; v <= Math.floor(y) + 1; v++) {
          const p = cells[((v + lattice) % lattice) * lattice + ((u + lattice) % lattice)]
          const d = Math.hypot(x - u - p[0], y - v - p[1])
          if (d < a) {
            b = a
            a = d
          } else if (d < b) b = d
        }
      const ridge = b - a
      data[i + j * n] = Math.round(
        255 * (0.69 * Math.exp(-96 * ridge * ridge) + 0.31 * Math.exp(-14 * ridge * ridge)),
      )
    }
  const map = new T.DataTexture(data, n, n, T.RedFormat)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}
const marine = /* glsl */ `
 uniform float time,daylight;
 uniform vec3 lamp,beam;
 uniform sampler2D noiseMap;
 varying vec3 location;
 float grain(vec2 v){return texture2D(noiseMap,v).r;}
 vec3 blue(float distanceToEye,vec3 ray){
   float up=smoothstep(-.64,.8,ray.y);
   vec3 light=mix(vec3(.002,.046,.087),vec3(.033,.351,.471),up);
   float trans=exp(min(0.,cameraPosition.y+2.)*.029);
   vec3 c=mix(vec3(.0006,.009,.031),light,trans*daylight);
   c+=vec3(.001,.013,.024);
   return c;
 }
 float haze(vec3 pos,float dist){
   vec3 sun=vec3(.34,.88,-.31);
   vec3 view=normalize(pos-cameraPosition);
   float rayLength=min(dist,22.);
   if(view.y>0.001)rayLength=min(rayLength,(-1.35-cameraPosition.y)/view.y);
   vec3 q=cameraPosition+max(0.,rayLength)*.55*view;
   vec2 p=q.xz-vec2(.32,-.41)*q.y;
   float band=grain(vec2(p.x*.047+p.y*.019,p.y*.009+time*.0024));
   float fine=grain(vec2(.1*p.x+.03*p.y,.02*p.y-.003*time));
   float stream=smoothstep(.41,.738,.52*band+.48*fine);
   float edge=.12+.41*max(0.,view.y)+.48*pow(clamp(dot(sun,view),0.,1.),6.);
   return stream*daylight*edge*.334*smoothstep(2.,22.,rayLength);
 }
`
const vertex = /* glsl */ `
 attribute vec3 color;
 uniform float time;
 varying vec3 location,norm,tint;
 varying vec2 tex;
 void main(){
    mat4 world=modelMatrix;
    vec3 p=position;
    #ifdef USE_INSTANCING
      world=modelMatrix*instanceMatrix;
    #endif
    #ifdef SHOAL
      float phase=world[3].x*1.637+world[3].z+time*7.814;
      float bend=smoothstep(.015,.48,p.z);
      p.x+=sin(phase-p.z*4.)*.139*bend;
    #endif
    vec4 place=world*vec4(p,1.);
    #ifdef REEDS
      float current=place.x*.611+place.z*.24+time*1.131;
      place.x+=uv.y*uv.y*(.046+.217*sin(current));
      place.z+=uv.y*uv.y*.111*cos(current*1.21);
    #endif
    location=place.xyz;
    tint=color;
    tex=uv;
    norm=normalize(mat3(world)*normal);
    gl_Position=projectionMatrix*viewMatrix*place;
 }
`
const fragment =
  marine +
  /* glsl */ `
 varying vec3 norm,tint;
 varying vec2 tex;
 uniform sampler2D ripples,stone,caustic,occluders;
 uniform bool shade;
 uniform mat4 shineMatrix;
 float visibility(vec3 world,vec3 normal){
   if(!shade)return 1.;
   vec3 p=(shineMatrix*vec4(world+.047*normal,1.)).xyz*.5+.5;
   float edge=max(abs(p.x-.5),abs(p.y-.5))*2.;
   if(edge>.999||p.z<.001||p.z>.999)return 1.;
   float lit=0.;
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
     float d=texture2D(occluders,p.xy+vec2(float(i),float(j))*.00145).r;
     lit+=step(p.z-.00053,d);
   }
   return mix(.174+.826*lit/9.,1.,smoothstep(.74,.985,edge));
 }
 uniform vec3 scan;
 uniform float radius,on;
 void main(){
    if(location.y> -1.352)discard;
    vec3 v=location-cameraPosition;
    float dist=length(v);
    vec3 dir=normalize(v);
    vec3 base=tint,n=normalize(norm)*(gl_FrontFacing?1.:-1.);
    vec2 p=location.xz+.4*location.y;
    vec2 stretch=location.xz-vec2(.41,-.36)*location.y;
    vec3 noise=texture2D(noiseMap,p*.218).rgb;
    #ifdef SAND
      vec2 scale=location.xz*.28;
      float wave=sin(scale.x*16.+cos(scale.y*8.)*.87+noise.g*5.);
      float shelf=smoothstep(.29,.76,grain(scale*.15));
      n=normalize(n+vec3(.152*wave,noise.b*.103,.08*noise.g));
      vec3 rock=texture2D(stone,location.xz*.39).rgb;
      base=mix(base*(.827+.33*wave),rock*vec3(.8,1.28,1.32),shelf*.53);
      base*=.8+texture2D(noiseMap,location.xz*1.73).a*.355;
    #endif
    #ifdef WALL
      vec3 crag=texture2D(stone,tex*1.6).rgb;
      float algae=smoothstep(.23,.72,grain(location.xz*.221+location.y*.143)-.16*n.y);
      base*=.431+3.093*crag;
      base=mix(base,base*vec3(.59,.986,.54),algae*.72);
      n=normalize(n+(noise-.5)*.531);
    #endif
    #ifdef REEF
      base*=vec3(1.914,1.258,1.001)*(.8+.44*noise.b);
      n=normalize(n+(noise-.5)*.197);
    #endif
    #ifdef REEDS
      base*=.12+.92*tex.y;
    #endif
    float beamHeight=max(0.,-location.y-1.35);
    float direct=clamp(dot(n,vec3(.308,.831,-.39)),0.,1.);
    vec2 film=texture2D(ripples,stretch*.032+time*vec2(.008,.021)).rg;
    vec2 warps=stretch*.12+film*.177+noise.rg*.06;
    float a=texture2D(ripples,warps*.295-time*.009).b;
    float b=texture2D(ripples,warps.yx*.39+time*.013).b;
    vec2 lensing=stretch*.141+.112*film+.047*vec2(b,a)+.028*noise.rg;
    float rays=texture2D(caustic,lensing+vec2(.011,-.014)*time).r;
    float gleam=texture2D(caustic,lensing.yx*.847+vec2(.025,.008)*time).r;
    float ribbons=rays*gleam+rays*.366+gleam*.187;
    float lit=visibility(location,n);
    vec3 sun=vec3(.78,1.09,1.28)*daylight*exp(-beamHeight*vec3(.115,.061,.041));
    vec3 ambient=vec3(.007,.051,.086)+daylight*vec3(.037,.144,.209);
    vec3 col=base*(ambient*(.73+n.y*.275)+direct*sun*lit*(1.04+ribbons*2.83));
    vec3 led=location-lamp;
    float spot=smoothstep(.753,.969,dot(normalize(led),beam));
    float torch=(.046+spot*1.29)/(1.+.103*dot(led,led))*on;
    col+=base*torch*(.47+.84*max(0.,dot(n,-normalize(led))))*vec3(1.316,1.69,1.57);
    #ifdef SHOAL
      float light=pow(max(0.,dot(n,normalize(vec3(.31,.84,-.372)-dir))),21.);
      col+=vec3(.334,.79,.876)*light*(daylight+torch);
    #endif
    #ifdef BEACON
      col+=tint*(.89+.47*sin(time*3.5));
    #endif
    float distanceFromPing=length(location-scan);
    float ring=1.-smoothstep(.099,1.422,abs(distanceFromPing-radius));
    if(radius>0.)col+=vec3(.04,.83,.66)*ring*(1.-smoothstep(24.,39.,radius));
    vec3 mist=exp(-vec3(.119,.059,.053)*dist);
    col=mix(blue(dist,dir),col,mist);
    col+=vec3(.161,.81,.857)*haze(location,dist);
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
 }
`
const waterVertex = /* glsl */ `
 varying vec3 location;
 void main(){
   vec4 p=modelMatrix*vec4(position,1.);
   location=p.xyz;
   gl_Position=projectionMatrix*viewMatrix*p;
 }
`
const underside =
  marine +
  /* glsl */ `
 uniform sampler2D ripples;
 void main(){
   vec3 dir=normalize(location-cameraPosition);
   vec3 pos=cameraPosition+dir*56.;
   vec3 col=blue(58.,dir);
   if(dir.y>.012){
     float dist=(-1.35-cameraPosition.y)/dir.y;
     pos=cameraPosition+dir*min(56.,dist);
     vec2 q=pos.xz;
     vec3 c=texture2D(ripples,q*.068-vec2(.008,.025)*time).rgb-.5;
     vec3 a=texture2D(ripples,q.yx*.157+vec2(.027,.036)*time).rgb-.5;
     vec2 slope=(c.rg+.641*a.gr)*.442;
     float facing=dot(dir,normalize(vec3(slope.x,1.,slope.y)));
     float refract=smoothstep(.61,.739,facing);
     float rim=1.-smoothstep(.021,.092,abs(facing-.658));
     float source=clamp(dot(dir,normalize(vec3(.31+slope.x*.36,.82,-.35+slope.y*.46))),0.,1.);
     vec3 sun=pow(source,239.)*vec3(2.,2.41,2.49)+pow(source,23.)*vec3(.373,.597,.7);
     vec3 window=mix(vec3(.01,.194,.227),vec3(.25,.73,.756),refract);
     window+=rim*.25+sun+a.b*.157+c.b*.136;
     col=mix(col,window*daylight,exp(-dist*.047));
   }
   col+=vec3(.219,.938,.991)*haze(pos,length(pos-cameraPosition));
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
 }
`
export function deepPalette(grain, sea, rock) {
  const u = {
    noiseMap: uniform(grain),
    ripples: uniform(sea),
    stone: uniform(rock),
    caustic: uniform(caustics()),
    occluders: uniform(null),
    shineMatrix: uniform(new T.Matrix4()),
    shade: uniform(false),
    time: uniform(0),
    daylight: uniform(1),
    lamp: uniform(new T.Vector3()),
    beam: uniform(new T.Vector3()),
    scan: uniform(new T.Vector3()),
    radius: uniform(-1),
    on: uniform(1),
  }
  const materials = {}
  for (const [key, flag] of Object.entries({
    paint: 'WET',
    wall: 'WALL',
    sand: 'SAND',
    coral: 'REEF',
    light: 'BEACON',
    leaves: 'REEDS',
    fish: 'SHOAL',
  })) {
    materials[key] = new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: u,
      defines: { [flag]: 1 },
      side: T.DoubleSide,
    })
  }
  materials.sun = u
  materials.sky = new T.ShaderMaterial({
    vertexShader: waterVertex,
    fragmentShader: underside,
    uniforms: u,
    side: T.BackSide,
    depthWrite: false,
  })
  materials.update = (s, sky, t, camera) => {
    const d = s.dive,
      p = s.player
    u.time.value = t
    u.daylight.value = 0.084 + 0.92 * sky.day * (1 - sky.wet * 0.353)
    u.lamp.value.set(p.x, p.y + 0.23, p.z)
    camera.getWorldDirection(u.beam.value)
    u.on.value = d.torch ? 1 : 0
    if (d.pulse > 1 && d.echo) {
      u.radius.value = (6 - d.pulse) * 8.5
      u.scan.value.copy(d.echo)
    } else u.radius.value = -1
  }
  return materials
}
