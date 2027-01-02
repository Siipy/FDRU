// A compact light field follows the actual footprint of the city. It stores
// sky visibility, lantern falloff and warm light spilling from rooms.
import * as T from './vendor/three.module.min.js'
import { solids, bridges, houses, trees, props, altitude, dice, clamp, pi, inside } from './layout.js'
import { reflection } from './tides.js'
const scalar = (value) => ({ value })
function bakeStreets() {
  const n = 2048,
    unit = n / 672
  const data = new Uint8Array(n * n * 4)
  for (let i = 0; i < n * n; i++) data[i * 4] = 255
  function stamp(x, z, w, d, h, layer, gain) {
    const W = w * 0.5,
      H = d * 0.5
    const l = Math.max(0, Math.floor(n / 2 + (x - W - h) * unit))
    const r = Math.min(n, n / 2 + (x + W + h) * unit)
    const top = Math.max(0, Math.floor(n / 2 + (z - H - h) * unit))
    const low = Math.min(n, n / 2 + (z + H + h) * unit)
    for (let j = top; j < low; j++)
      for (let i = l; i < r; i++) {
        const dx = Math.max(0, Math.abs((i + 0.5 - n / 2) / unit - x) - W)
        const dz = Math.max(0, Math.abs((j + 0.5 - n / 2) / unit - z) - H)
        const v = Math.min(1, Math.sqrt(dx * dx + dz * dz) / h)
        const u = 1 - v
        const idx = (j * n + i) * 4 + layer
        const value = 255 * gain * u * u
        data[idx] = layer === 0 ? Math.min(255 - value, data[idx]) : Math.min(255, data[idx] + value)
      }
  }
  for (const { x, z, w, d, shop, face, type } of houses) {
    stamp(x, z, w, d, 10, 0, shop ? 0.41 : 0.62)
    if (!shop) stamp(x, z, w, d, 1.78, 0, 0.86)
    if (type === 'shed') {
      for (const s of [-1, 1]) {
        stamp(x, z + s * (d / 2 + 0.78), 3, 0.5, 6.61, 1, 0.72)
        stamp(x + s * (w / 2 + 0.78), z, 0.5, 2, 4.38, 1, 0.38)
      }
    }
    if (shop) {
      stamp(x, z, w - 1, d - 1, 3, 3, 1)
      for (let s of [-1, 1]) {
        stamp(x + s * 2.64, z, 0, 0, 6, 2, 0.57)
        stamp(x + s * 2.19, z - 3.04, 0, 0, 5.68, 2, 0.73)
        stamp(x + s * w * 0.27, z + d * 0.354, 0, 0, 4.77, 2, 0.68)
      }
      stamp(x, z - 3.89, w - 2.89, 3.2, 3.01, 2, 0.165)
      stamp(x, z + (face * d) / 2, w * 0.87, 1, 5.8, 1, 0.89)
    }
  }
  for (const { x, z, w, d, base, top } of solids) {
    if (z > 195 && base < 0.2 && top > 2.1) stamp(x, z, w, d, 3.9, 0, 0.7)
  }
  for (const { x, z, t } of props) {
    if (t === 'light') stamp(x, z, 0, 0, 10.8, 1, 1.44)
    stamp(x, z, 0, 0, t === 'cafe' ? 4.3 : 2.2, 0, t === 'cafe' ? 0.55 : 0.32)
    if (t === 'cafe') stamp(x, z, 0, 0, 3.8, 1, 0.42)
    if (t === 'fountain') stamp(x, z, 2.32, 2.32, 2.8, 0, 0.78)
  }
  for (const { x, z, vertical, half } of bridges) {
    for (const side of [-1, 1])
      for (const end of [-1, 1]) {
        const along = end * half,
          across = side * 6.829
        stamp(x + (vertical ? across : along), z + (vertical ? along : across), 0.52, 0.52, 9.1, 1, 1.1)
      }
  }
  for (const { x, z, t } of trees) {
    stamp(x, z, 0, 0, t === 'plane' ? 7.5 : 4, 0, 0.58)
  }
  const map = new T.DataTexture(data, n, n)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipMapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}
// Smooth periodic noise. Separate frequencies for damp stone and surface grain.
export function mottling() {
  const n = 256,
    pixels = new Uint8Array(n * n * 4),
    rng = dice(970)
  const f = (t) => t * t * (3 - 2 * t)
  const mix = (x, y, t) => x + (y - x) * t
  const bands = [4, 8, 16, 32, 64, 128].map((k) => {
    const v = Float32Array.from({ length: k * k }, rng)
    return (x, y) => {
      x *= k / n
      y *= k / n
      const a = Math.floor(x),
        b = Math.floor(y)
      const c = (a + 1) % k,
        d = (b + 1) % k
      return mix(
        mix(v[b * k + a], v[b * k + c], f(x - a)),
        mix(v[d * k + a], v[d * k + c], f(x - a)),
        f(y - b),
      )
    }
  })
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4
      const [a, b, c, d, e, g] = bands.map((fn) => fn(x, y))
      pixels[i] = 255 * (0.49 * a + 0.27 * b + 0.14 * c + 0.07 * d + 0.03 * g)
      pixels[i + 1] = 255 * (0.4 * c + 0.3 * d + 0.18 * e + 0.12 * g)
      pixels[i + 2] = 255 * (0.52 * e + 0.32 * g + 0.16 * rng())
      pixels[i + 3] = 255 * rng()
    }
  const tex = new T.DataTexture(pixels, n, n)
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}
const lighting = `
  vec3 xyz=fpPosition;
  float h=xyz.y-clamp((-xyz.z-172.)*.3,0.,21.);
  vec4 field=texture2D(fpBlock,xyz.xz/672.+.5);
  float indoors=field.a*(1.-smoothstep(3.25,3.83,h));
  float ao=mix(field.r,1.,smoothstep(.17,2.23,h));
  float v=field.g*fpLamps*(1.-smoothstep(.5,6.2,h));
  float room=field.b*(1.-smoothstep(3.26,4.15,h));
  float gate=1.-smoothstep(.09,.58,abs(h));
  vec3 amber=vec3(1.,.514,.219)*v+vec3(.98,.55,.27)*room;
  outgoingLight*=mix(vec3(.17,.21,.32),vec3(1.),ao);
  outgoingLight+=amber*(diffuseColor.rgb+.046)*(.78+.79*fpLamps);
  if(fpLamps>.0 && abs(xyz.z-150.)<3.96 && abs(xyz.x+63.)<13.){
    // Light pools beneath the saloon lamps and on the wheelhouse binnacle.
    vec2 ship=xyz.xz+vec2(63.,-150.);
    float saloon=(1.-smoothstep(8.4,10.46,abs(ship.x)))*(1.-smoothstep(2.23,3.38,abs(ship.y)))*(1.-smoothstep(1.21,1.53,abs(xyz.y-2.081)));
    float wheel=(1.-smoothstep(3.49,4.51,abs(ship.x-5.04)))*(1.-smoothstep(2.,2.82,abs(ship.y)))*(1.-smoothstep(1.17,1.46,abs(xyz.y-4.814)));
    vec2 glow=vec2(mod(ship.x,3.)-1.5,abs(ship.y)-1.51);
    float pools=.82+.49/(1.+dot(glow,glow));
    outgoingLight+=vec3(.61,.279,.089)*fpLamps*(saloon+wheel)*pools*(diffuseColor.rgb+.033);
  }
  vec2 dirtUV=xyz.xz+vec2(.63,1.)*xyz.y;
  vec3 mark=texture2D(fpGrain,dirtUV*.1).rgb;
  outgoingLight*=mix(.79,1.21,mark.r)*mix(.87,1.14,mark.g)*mix(.93,1.07,mark.b);
  if(fpWet>.0){
    float damp=fpWet*(1.-indoors)*(1.-smoothstep(0.,3.,h));
    outgoingLight*=1.-damp*(.24+.28*mark.r);
  }
`
const puddles = `
  if(fpWet>.0 && gate>0. && indoors<.97 && inverseTransformDirection(nonPerturbedNormal,viewMatrix).y>.72){
    vec2 place=xyz.xz;
    vec3 broken=texture2D(fpGrain,place*.078).rgb;
    vec3 detail=texture2D(fpGrain,place*.21+vec2(.7,1.)).rgb;
    float mask=broken.r*.51+broken.g*.16+mark.g*.21+detail.g*.12;
    mask=smoothstep(.43,.587,mask)+.095;
    vec3 up=normalize(inverseTransformDirection(normal,viewMatrix));
    vec3 view=normalize(cameraPosition-xyz);
    vec2 ripple=vec2(.45,1.)*(detail.b-.5)*.027;
    // Damped concentric ring around each falling drop.
    vec2 cell=place*1.87;
    float shift=texture2D(fpGrain,(floor(cell)+.5)/256.).a;
    float age=fract(fpTime*1.61+shift);
    vec2 rel=fract(cell)-.5;
    float circle=length(rel);
    ripple+=rel*(.072*sin(circle*66.-age*35.)*(1.-age)*(1.-smoothstep(.01,.115,abs(circle-age*.5))));
    vec2 warp=(mat3(viewMatrix)*vec3(up.x*.074+ripple.x,0.,up.z*.074+ripple.y)).xz;
    float fres=pow(1.-clamp(dot(view,vec3(0.,1.,0.)),0.,1.),3.);
    vec3 ref=fpHaze;
    if(fpMirror){
      vec4 proj=fpClip*vec4(xyz,1.);
      vec2 uv=proj.xy/proj.w*.5+.5;
      ref=min(vec3(1.7),textureLod(fpRoad,clamp(uv+warp*vec2(.46,1.)*(1.42-.54*mask),.002,.998),2.71-1.83*mask).rgb);
    }
    float intensity=clamp((.105+.68*fres)*mask*gate*(1.-indoors)*fpWet,0.,.75);
    outgoingLight=mix(outgoingLight,ref,intensity*ao);
  }
`
export function streetLighting(scene, renderer, mats) {
  const atlas = bakeStreets()
  const grain = mottling()
  const mirror = reflection(scene, renderer, 640, 360)
  const values = {
    fpBlock: scalar(atlas),
    fpGrain: scalar(grain),
    fpWet: scalar(0),
    fpTime: scalar(0),
    fpLamps: scalar(0),
    fpRoad: scalar(null),
    fpClip: scalar(mirror.vp),
    fpMirror: scalar(false),
    fpHaze: scalar(scene.fog.color),
  }
  for (const [name, m] of Object.entries(mats)) {
    if (!m.isMeshStandardMaterial) continue
    const ground = ['street', 'pavement', 'cobbles'].includes(name)
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, values)
      shader.vertexShader =
        'varying vec3 fpPosition;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
        #include <project_vertex>
        #ifdef USE_INSTANCING
          fpPosition=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
        #else
          fpPosition=(modelMatrix*vec4(transformed,1.)).xyz;
        #endif
      `,
        )
      shader.fragmentShader =
        `
        varying vec3 fpPosition;
        uniform sampler2D fpBlock,fpGrain,fpRoad;
        uniform vec3 fpHaze;
        uniform mat4 fpClip;
        uniform bool fpMirror;
        uniform float fpWet,fpLamps,fpTime;
      ` +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          lighting + (ground ? puddles : '') + '\n#include <opaque_fragment>',
        )
    }
    m.customProgramCacheKey = () => (ground ? 'freeport_ground' : 'freeport_lighting')
  }
  let last = -1,
    level = -99
  return {
    grain,
    values,
    light(sky, t) {
      values.fpTime.value = t
      values.fpWet.value = sky.wet
      values.fpLamps.value = sky.lamps
    },
    reflect(p, camera, t, quality, sky) {
      const y = altitude(p.z)
      if (
        quality < 2 ||
        !sky.wet ||
        Math.abs(p.y - y) > 3 ||
        camera.position.y < y + 0.16 ||
        (p.z < -172 && p.z > -242)
      ) {
        values.fpMirror.value = false
        return
      }
      if (!sky.changed && values.fpMirror.value && t - last < 0.045 && level === y) return
      last = t
      level = y
      values.fpRoad.value = null
      values.fpMirror.value = false
      const water = scene.getObjectByName('Harbour surface')
      if (water) water.visible = false
      values.fpMirror.value = mirror.update(camera, y + 0.079)
      if (water) water.visible = true
      values.fpRoad.value = mirror.rt.texture
    },
  }
}
