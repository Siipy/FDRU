import * as T from './vendor/three.module.min.js'
import { ripples, coastMap, reflection } from './tides.js'
import { ground, clamp } from './layout.js'

const uniforms = (values) => Object.fromEntries(Object.entries(values).map(([k, value]) => [k, { value }]))
const flat = new T.PlaneGeometry(2500, 2500)
// Perspective grid with small cells under the camera and wide swells offshore.
function swellGrid() {
  const steps = 104
  const mesh = new T.PlaneGeometry(2, 2, steps, steps)
  const p = mesh.attributes.position
  const warp = (u) => u * (28 + 134 * u ** 2 + 1100 * u ** 12)
  for (let i = 0; i < p.count; i++) p.setXY(i, warp(p.getX(i)), warp(p.getY(i)))
  return mesh
}

export function sea(scene, renderer) {
  const mirror = reflection(scene, renderer, 768, 432)
  const swell = swellGrid()
  const u = uniforms({
    chop: ripples(),
    beach: coastMap(),
    image: mirror.rt.texture,
    vp: mirror.vp,
    mode: 0,
    reflecting: false,
    boat: new T.Vector4(),
    wake: new T.Vector3(),
    t: 0,
    sun: new T.Vector3(),
    keyLight: new T.Color(),
    day: 1,
    night: 0,
    rain: 0,
    haze: scene.fog.color,
  })
  const mat = new T.ShaderMaterial({
    uniforms: u,
    vertexShader: `
      uniform float t,rain;
      uniform int mode;
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        vec2 q=world.xz;
        if(mode>0){
          float d=length(cameraPosition.xz-q);
          float v=sin(q.x*.35+q.y*.63+t*1.28)*.058+sin(q.x*.76-q.y*.35-t*1.57)*.031;
          v+=sin(dot(q,vec2(.18,-.24))+t*.96)*.081;
          world.y+=v*(.63+rain*.61)*(1.-smoothstep(55.,190.,d));
        }
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: `
      varying vec3 world;
      uniform sampler2D chop,beach,image;
      uniform mat4 vp;
      uniform float t,day,night,rain;
      uniform int mode;
      uniform bool reflecting;
      uniform vec3 sun,haze,keyLight,wake;
      uniform vec4 boat;
      void main(){
        vec2 q=world.xz;
        vec3 sight=cameraPosition-world;
        float d=length(sight);
        vec3 view=normalize(sight);
        vec4 coast=texture2D(beach,q/672.+.5);
        if(max(abs(q.x),abs(q.y))>335.)coast=vec4(1.);
        vec3 shore=coast.rgb;
        float cover=coast.a;
        // Incommensurate wave trains, each sampled at its own scale and velocity.
        vec4 a=texture2D(chop,q*.056+vec2(.012,.035)*t)-.5;
        vec4 b=texture2D(chop,vec2(q.x*.081-q.y*.117,q.y*.081+q.x*.117)+vec2(.043,-.054)*t)-.5;
        vec2 slope=a.rg*.24+vec2(.57*b.r+.82*b.g,.57*b.g-.82*b.r)*.151;
        float wave=a.b+.48*b.b;
        float small=b.a,foam=0.;
        if(mode>0){
          vec4 h=texture2D(chop,q.yx*vec2(.37,-.31)+vec2(-.085,.061)*t)-.5;
          slope+=h.rg*(.077+.13*rain);
          slope+=vec2(.022,.036)*cos(q.x*.35+q.y*.63+t*1.28);
          slope+=vec2(.015,-.018)*cos(q.x*.76-q.y*.35-t*1.57);
          small+=h.b+h.a*.49;
        }
        slope*=1.+rain*.7;
        float lip=min(shore.g,shore.b);
        float fizz=lip+.134*sin(9.*lip+t*2.)+.28*wave+.17*small;
        foam+=(1.-smoothstep(.03,.21,fizz))*smoothstep(-.23,.3,small+.6*a.b)*.68;
        if(boat.w>=0.){
          vec2 fwd=vec2(sin(boat.z),cos(boat.z)),rel=q-boat.xy;
          float along=dot(rel,fwd),across=abs(dot(rel,vec2(-fwd.y,fwd.x)));
          float hull=length(vec2(across,along*.412));
          cover*=.33+.67*smoothstep(.76,1.46,hull);
          float edge=abs(across-.32*along-.93+.54*wave);
          float trail=1.-smoothstep(.23,1.27+abs(along)*.024,edge);
          float center=(1.-smoothstep(0.,1.18+.17*max(0.,along),across))*smoothstep(1.,2.6,along);
          float fade=smoothstep(-2.2,-.07,along)*(1.-smoothstep(3.,5.+boat.w*20.,along));
          foam+=(trail*.88+center*.79)*fade*boat.w*(1.06+.55*small+wave);
          slope+=b.gr*.35*fade*trail;
        }
        if(wake.z>0.){
          float delta=distance(q,wake.xy);
          float pulse=sin(14.*delta-5.*t);
          float f=1.-smoothstep(.15,2.3,delta);
          slope+=f*normalize(q-wake.xy+vec2(.0001))*pulse*.133;
          foam+=f*smoothstep(.16,.38,small+pulse*.32)*.3;
        }
        vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
        float facing=clamp(dot(N,view),0.,1.);
        float fr=.038+.864*pow(1.-facing,4.5);
        vec3 ray=reflect(-view,N);
        vec3 top=mix(haze,vec3(.085,.32,.65)*day,clamp(ray.y*1.65,0.,1.));
        vec3 reflectColor=top;
        if(reflecting){
          vec4 coord=vp*vec4(world.x,-1.35,world.z,1.);
          vec2 uv=coord.xy/coord.w*.5+.5;
          // Project only the local slope in camera space. Limit excessive
          // minification from discontinuous normals along the horizon.
          vec2 offset=(mat3(viewMatrix)*vec3(slope.x,0.,slope.y)).xz;
          offset*=vec2(.147,.375)*min(1.,18./d);
          float mip=clamp(log2(max(1.,d*.045))+.6+rain,.32,3.7);
          vec3 mirror=textureLod(image,clamp(uv+offset,.001,.999),mip).rgb;
          float fade=smoothstep(-.065,.003,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
          reflectColor=mix(top,mirror,fade);
        }
        float shelf=1.-smoothstep(.0,.93,shore.r);
        float bottom=shelf*sqrt(facing);
        vec3 deep=vec3(.002,.067,.117);
        vec3 c=mix(deep,vec3(.008,.334,.274),bottom);
        float lacing=abs(wave+.084*sin(4.*q.x+3.4*q.y));
        float caustic=(1.-smoothstep(.015,.082,lacing))*bottom*bottom;
        c*=.93+wave*.57+caustic*.54;
        c*=mix(vec3(day),vec3(.009,.043,.15),night);
        c=mix(c,c.bgr*vec3(.24,.61,.84)+vec3(.018,.061,.109)*day,.75*rain);
        c*=cover*mix(.35,1.,smoothstep(0.,.87,lip));
        reflectColor*=.62+.38*cover;
        float glitter=clamp(dot(ray,sun),0.,1.);
        float sunbeam=pow(glitter,630.)*6.9+pow(glitter,94.)*.51;
        float surf=clamp(foam,0.,.93);
        vec3 color=mix(c,reflectColor,mix(fr,.59,.13));
        color+=cover*cover*sunbeam*keyLight*(1.-.9*rain);
        color=mix(color,vec3(.72,.94,.95)*day*cover,surf);
        float fog=1.-exp(-d*d*mix(.000008,.000047,rain));
        color=mix(color,haze,fog);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  })
  const surface = new T.Mesh(swell, mat)
  surface.name = 'Harbour surface'
  surface.frustumCulled = false
  surface.renderOrder = 10
  surface.position.y = -1.35
  surface.rotation.x = -Math.PI / 2
  scene.add(surface)
  const lastPoint = new T.Vector3()
  let last = -10,
    lastYaw = 0
  return function (camera, t, sky, quality, ride, p) {
    surface.position.x = Math.floor(camera.position.x)
    surface.position.z = Math.floor(camera.position.z)
    surface.geometry = quality ? swell : flat
    u.t.value = t
    u.mode.value = quality
    u.day.value = sky.day
    u.rain.value = sky.wet
    u.night.value = sky.night
    u.sun.value.copy(sky.keyDir)
    u.keyLight.value
      .set(0xffe4b4)
      .lerp(new T.Color(0xff9743), sky.twilight)
      .lerp(new T.Color(0x85bbff), sky.night)
      .multiplyScalar(0.27 + 0.73 * sky.day)
    if (ride?.boat)
      u.boat.value.set(
        ride.x,
        ride.z,
        ride.yaw + (ride.speed < 0 ? Math.PI : 0),
        Math.min(1, Math.abs(ride.speed) / 12),
      )
    else u.boat.value.w = -1
    u.wake.value.set(p.x, p.z, !ride && p.y < -0.8 ? 1 : 0)
    // Avoid rendering the entire world twice when surrounded by dry land.
    let visible = quality === 2 && camera.position.y > -1.31
    if (visible && p.y < 4 && ground(p.x, p.z) >= 0) {
      visible = false
      for (let i = 0; i < 8 && !visible; i++) {
        const a = (i * Math.PI) / 4
        for (let r = 9; r <= 42; r += 13)
          if (ground(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r) < 0) {
            visible = true
            break
          }
      }
    }
    if (!visible) {
      u.reflecting.value = false
      return
    }
    if (
      sky.changed ||
      t - last >= 0.034 ||
      !u.reflecting.value ||
      lastPoint.distanceToSquared(camera.position) > 0.19 ||
      Math.abs(lastYaw - p.yaw) > 0.045
    ) {
      surface.visible = false
      u.reflecting.value = mirror.update(camera, -1.35)
      surface.visible = true
      lastPoint.copy(camera.position)
      lastYaw = p.yaw
      last = t
    }
  }
}
