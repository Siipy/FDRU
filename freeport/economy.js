// Vertex lighting for the Low preset. One material family covers the static
// world, vehicles and people. Maps stay in GPU memory when presets change.
import * as T from './vendor/three.module.min.js'
import { houses, trees, props } from './layout.js'
const key = (value) => ({ value })
const vertex = `
  attribute vec3 color;
  uniform vec3 keyDir,direct,upLight,bounce;
  uniform bool twoSided;
  varying vec3 tint,place;
  varying vec2 vUv;
  varying float distanceZ;
  void main(){
    mat4 transform=modelMatrix;
    #ifdef USE_INSTANCING
      transform=transform*instanceMatrix;
    #endif
    vec4 world=transform*vec4(position,1.);
    vec3 n=normalize(mat3(transform)*normal);
    float sl=dot(n,keyDir);
    float light=twoSided?.15+.64*abs(sl):max(0.,sl);
    vec3 fill=mix(bounce,upLight,n.y*.47+.53);
    tint=(fill+direct*light)*color;
    place=world.xyz;
    vec4 p=viewMatrix*world;
    distanceZ=-p.z;
    gl_Position=projectionMatrix*p;
    vUv=uv;
  }`
const fragment = `
  uniform float cut,power,light,night;
  uniform vec3 air;
  uniform sampler2D textile,field,mask,panes;
  varying vec2 vUv;
  varying vec3 tint,place;
  varying float distanceZ;
  void main(){
    vec4 c=vec4(1.);
    #ifdef FABRIC
      c=texture2D(textile,vUv);
      #ifdef CUTOUT
        if(c.a<cut)discard;
      #endif
    #endif
    vec3 col=c.rgb*tint;
    #ifndef UNLIT_FOLIAGE
    float h=place.y-clamp((-place.z-172.)*.3,0.,21.);
    if(h<4.5){
      vec2 loc=place.xz/672.+.5;
      vec4 data=texture2D(field,loc);
      float dim=mix(data.r,1.,smoothstep(.16,2.75,h));
      if(h<.42){
        float shade=texture2D(mask,loc).r;
        dim*=1.-shade*power*.59;
      }
      col*=.14+.86*dim;
      col+=vec3(1.,.49,.23)*(data.b+data.g*light)*(c.rgb+.08)*.43;
    }
    #endif
    #ifdef CHARACTER
      col+=vec3(.84,.81,.93)*(.052+.124*light)*tint;
    #endif
    #ifdef LIT_WINDOW
      col+=texture2D(panes,vUv).rgb*light*1.45;
    #endif
    float f=distanceZ*.00616;
    float fog=f*f*(1.+.54*f*f);
    fog=fog/(1.+fog);
    col=mix(col,air,fog);
    col=max(vec3(0.),col-.004);
    col=(col*(1.78*col+.16))/(col*(1.72*col+.68)+.213);
    gl_FragColor=vec4(1.034*sqrt(col+vec3(.005,.009,.021))-.017,1.);
  }`
// Ground shadows painted in map space when the sun changes sector.
function footprint() {
  const el = document.createElement('canvas')
  const n = 1024
  el.width = el.height = n
  const g = el.getContext('2d', { willReadFrequently: true })
  const map = new T.CanvasTexture(el)
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter
  map.flipY = false
  g.translate(n / 2, n / 2)
  g.scale(n / 672, n / 672)
  let sector = -1e4
  function redraw(dir) {
    const dx = -dir.x / Math.max(dir.y, 0.32),
      dz = -dir.z / Math.max(dir.y, 0.32)
    const id = Math.round(dx * 12) * 100 + Math.round(dz * 12)
    if (sector === id) return
    sector = id
    g.fillStyle = '#000'
    g.fillRect(-340, -340, 680, 680)
    g.fillStyle = '#fff'
    for (let { x, z, w, d, h } of houses) {
      const l = x - w * 0.5,
        r = x + w * 0.5,
        u = z - d * 0.5,
        b = z + d * 0.5
      const corners = [
        [l, u],
        [r, u],
        [r, b],
        [l, b],
      ]
      for (let j = 0; j < 4; j++) {
        let [a, c] = corners[j],
          [e, f] = corners[(j + 1) % 4]
        g.beginPath()
        g.moveTo(a, c)
        g.lineTo(e, f)
        g.lineTo(e + dx * h, f + dz * h)
        g.lineTo(a + dx * h, c + dz * h)
        g.closePath()
        g.fill()
      }
    }
    g.fillStyle = '#bbb'
    for (let { x, z, t } of trees) {
      g.beginPath()
      g.ellipse(
        x + dx * 6,
        z + dz * 6,
        t === 'plane' ? 3.9 : 2.5,
        t === 'plane' ? 3.8 : 1.57,
        Math.atan2(dz, dx),
        0,
        Math.PI * 2,
      )
      g.fill()
    }
    g.fillStyle = '#ededed'
    for (let { x, z, t } of props)
      if (t === 'cafe' || t === 'crate') {
        let h = t === 'cafe' ? 2.5 : 1.2
        g.beginPath()
        g.arc(x + dx * h, z + dz * h, h * 0.78, 0, Math.PI * 2)
        g.fill()
      }
    map.needsUpdate = true
  }
  return { map, redraw }
}
export function economy(scene, mats, streets, ambient, sun) {
  const shadows = footprint()
  const common = {
    keyDir: key(null),
    direct: key(new T.Color()),
    upLight: key(new T.Color()),
    bounce: key(new T.Color()),
    air: key(scene.fog.color),
    power: key(1),
    light: key(0),
    night: key(0),
    field: streets.values.fpBlock,
    mask: key(shadows.map),
    panes: key(mats.win.emissiveMap),
  }
  const materials = new Map()
  function cheap(material) {
    if (!materials.has(material)) {
      const defines = {}
      if (material.map) defines.FABRIC = 1
      if (material.alphaTest > 0) defines.CUTOUT = 1
      if (
        material === mats.canopy ||
        material === mats.frond ||
        material === mats.pine ||
        material === mats.roses ||
        material === mats.grasses ||
        material === mats.poppies
      )
        defines.UNLIT_FOLIAGE = 1
      if (material === mats.cloth) defines.CHARACTER = 1
      if (material === mats.win) defines.LIT_WINDOW = 1
      const lite = new T.ShaderMaterial({
        side: material.side,
        defines,
        uniforms: {
          ...common,
          cut: key(material.alphaTest),
          twoSided: key(material.side === T.DoubleSide),
          textile: key(material.map),
        },
        vertexShader: vertex,
        fragmentShader: fragment,
      })
      materials.set(material, lite)
    }
    return materials.get(material)
  }
  const bind = (m) => {
    if (!m.isMesh || !m.geometry.attributes.color) return
    if (m.userData.detail) return
    const mat = m.material
    if ((!mat.isMeshStandardMaterial && !mat.isMeshLambertMaterial) || mat.transparent) return
    m.userData.detail = mat
    m.userData.lite = cheap(mat)
  }
  let prev = -1
  return (sky, quality) => {
    if (!quality) {
      common.keyDir.value = sky.keyDir
      common.direct.value.copy(sun.color).multiplyScalar(sun.intensity * 0.32)
      common.upLight.value.copy(ambient.color).multiplyScalar(ambient.intensity * 0.33)
      common.bounce.value.copy(ambient.groundColor).multiplyScalar(ambient.intensity * 0.3)
      common.power.value = (1 - sky.wet * 0.86) * (1 - 0.55 * sky.night)
      common.light.value = sky.lamps
      common.night.value = sky.night
      shadows.redraw(sky.keyDir)
    }
    if (quality === 0 || prev === 0)
      scene.traverse((m) => {
        if (quality === 0) bind(m)
        if (m.userData.detail) m.material = quality ? m.userData.detail : m.userData.lite
      })
    prev = quality
  }
}
