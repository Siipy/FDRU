import * as T from './vendor/three.module.min.js'
import { clamp, dice, pi } from './layout.js'
import { inWater, bottom, waterLine } from './diving.js'
import { reef } from './reef.js'
import { diver, shoals } from './scuba.js'
import { deepPalette } from './deepmaterials.js'

function silt(scene) {
  const total = 1728,
    r = dice(2424)
  const data = Float32Array.from({ length: total * 3 }, () => r() * 2 - 1)
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.BufferAttribute(data, 3))
  const u = { time: { value: 0 }, p: { value: new T.Vector3() }, px: { value: 600 }, eye: { value: 0 } }
  const material = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float time,px,eye;
      uniform vec3 p;
      varying float size,bubble,fade;
      void main(){
        float seed=position.x*18.;
        vec3 point;
        bubble=step(.968,position.z);
        if(bubble>.5){
          float up=fract(time*.33+position.y)*5.6;
          float spread=.042+.097*up;
          point=p+vec3(sin(4.*time+seed)*spread,up,cos(time*3.6+seed)*spread);
          size=.029+(position.z-.968)*1.61;
          fade=smoothstep(.11,.52,up)*(1.-smoothstep(3.42,5.48,up))*(1.-eye);
        }else{
          point=fract(.5*position+.5+vec3(.003,.002,.004)*time-p/38.)*38.-19.+p;
          point.x+=.268*cos(time*.41+seed);
          size=.012+.028*abs(position.x);
          fade=(1.-smoothstep(10.,19.,length(point-p)))*.317;
        }
        fade*=step(point.y,-1.36);
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
        gl_PointSize=clamp(size*px/max(.12,gl_Position.w),1.,28.);
      }`,
    fragmentShader: `
      varying float size,bubble,fade;
      void main(){
        vec2 pos=gl_PointCoord-.5;
        float d=length(pos);
        float v=(1.-smoothstep(.11,.495,d))*.51;
        if(bubble>.5)v=.068+.697*(1.-smoothstep(.022,.119,abs(d-.36)))+.83*(1.-smoothstep(.031,.12,length(pos+vec2(.19,.181))));
        gl_FragColor=vec4(.414,.779,.88,v*fade);
      }`,
  })
  const mist = new T.Points(geom, material)
  mist.frustumCulled = false
  scene.add(mist)
  return (p, t, photo) => {
    u.p.value.set(p.x - 0.52 * Math.sin(p.face), p.y + 0.116, p.z - 0.52 * Math.cos(p.face))
    u.px.value = innerHeight
    u.time.value = t
    u.eye.value = +photo
  }
}
function anchor(scene, mats) {
  // A dark keel and its descending mooring line mark the return point.
  const g = new T.Group()
  const c = new T.MeshBasicMaterial({ color: 0x102d33 })
  const float = new T.Mesh(new T.SphereGeometry(1, 18, 9), c)
  float.scale.set(0.989, 0.498, 2.171)
  g.add(float)
  const line = new T.Mesh(
    new T.CylinderGeometry(0.018, 0.022, 2.098, 6),
    new T.MeshBasicMaterial({ color: 0xd4b871 }),
  )
  line.position.y = -1.3
  g.add(line)
  const lamp = new T.Mesh(new T.SphereGeometry(0.088, 8, 5), new T.MeshBasicMaterial({ color: 0x65ffbc }))
  lamp.position.y = -2.36
  g.add(lamp)
  scene.add(g)
  return (s) => {
    const boat = s.cars[s.dive.entry.ride]
    g.visible = !!boat
    if (!boat) return
    g.position.set(boat.x, waterLine, boat.z)
    g.rotation.y = boat.yaw
  }
}
// Use a small local sun projection below the water, independently of the much
// larger city shadow map. Only the depth attachment is sampled in deepPalette.
function reefShade(renderer, scene, mats, skyDome) {
  const size = 1024
  const depth = new T.DepthTexture(size, size, T.UnsignedIntType)
  depth.minFilter = depth.magFilter = T.NearestFilter
  const target = new T.WebGLRenderTarget(size, size, { depthTexture: depth })
  const sun = new T.OrthographicCamera(-24, 24, 24, -24, 0.1, 101)
  const caster = new T.MeshDepthMaterial({ side: T.DoubleSide, colorWrite: false })
  const { occluders, shineMatrix, shade } = mats.sun
  occluders.value = depth
  let prev = -1
  const origin = new T.Vector3()
  return (p, t, quality, sky) => {
    shade.value = quality > 0 && sky.day > 0.065
    if (!shade.value) {
      prev = -1
      return
    }
    const ux = Math.round(p.x * 0.5) * 2,
      uz = Math.round(p.z * 0.5) * 2
    if (prev >= 0 && t - prev < 0.059 && origin.x === ux && origin.z === uz) return
    prev = t
    origin.set(ux, -8.5, uz)
    sun.position.set(ux + 16, -8.5 + 43, uz - 20)
    sun.lookAt(origin)
    sun.updateMatrixWorld()
    shineMatrix.value.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse)
    const previous = renderer.getRenderTarget()
    const old = scene.overrideMaterial
    skyDome.visible = false
    scene.overrideMaterial = caster
    renderer.setRenderTarget(target)
    renderer.render(scene, sun)
    renderer.setRenderTarget(previous)
    scene.overrideMaterial = old
    skyDome.visible = true
  }
}
export function underwater(renderer, camera, lens, grain, sea, rock) {
  const scene = new T.Scene()
  const mats = deepPalette(grain, sea, rock)
  const skyDome = new T.Mesh(new T.SphereGeometry(236, 24, 12), mats.sky)
  skyDome.renderOrder = -4
  skyDome.frustumCulled = false
  scene.add(skyDome)
  const shadow = reefShade(renderer, scene, mats, skyDome)
  const bed = reef(scene, mats),
    person = diver(scene, mats),
    fish = shoals(scene, mats),
    dust = silt(scene),
    boat = anchor(scene, mats)
  const gaze = new T.Vector3(),
    offset = new T.Vector3()
  return (s, t, quality, sky, photo, fov, focus) => {
    const p = s.player,
      d = s.dive
    const angle = photo ? fov : 66
    if (camera.fov !== angle) {
      camera.fov = angle
      camera.updateProjectionMatrix()
    }
    let span = 4.33
    if (photo) {
      camera.position.set(p.x, p.y, p.z)
      camera.rotation.set(-p.pitch, p.yaw, 0, 'YXZ')
    } else {
      gaze.set(p.x, p.y + 0.389, p.z)
      offset.set(Math.sin(p.yaw) * Math.cos(p.pitch), Math.sin(p.pitch), Math.cos(p.yaw) * Math.cos(p.pitch))
      for (let k = 0.273; k <= 4.38; k += 0.117) {
        const x = p.x + k * offset.x,
          z = p.z + k * offset.z,
          y = gaze.y + k * offset.y
        if (!inWater(s, x, Math.min(-1.706, y), z, 0.154)) {
          span = Math.max(0.04, k - 0.154)
          break
        }
      }
      if (span < 0.69) {
        camera.position.set(p.x, p.y + 0.284, p.z)
        camera.rotation.set(-p.pitch, p.yaw, 0, 'YXZ')
      } else {
        camera.position.copy(gaze).addScaledVector(offset, span)
        const low = bottom(camera.position.x, camera.position.z) + 0.533
        camera.position.y = clamp(camera.position.y, low, -1.699)
        camera.lookAt(gaze)
      }
    }
    camera.updateMatrixWorld()
    mats.update(s, sky, t, camera)
    skyDome.position.copy(camera.position)
    bed(s, t, quality)
    person(p, d, !photo && span > 1.352)
    dust(p, t, photo || span < 1.377)
    fish(p, t, quality)
    boat(s)
    shadow(p, t, quality, sky)
    lens.render(scene, quality, sky, photo && focus)
  }
}
