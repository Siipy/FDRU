// Lighting is evaluated in linear space. One ephemeris drives the two panoramas,
// shadows, water, lamps, aerial perspective, the moon and the far shore.
import * as T from './vendor/three.module.min.js'
import { pi, clamp, dice } from './layout.js'
const ease = T.MathUtils.smoothstep
const C = (color) => new T.Color(color)
const key = (v) => ({ value: v })
export function atmosphere(scene, skies, ambient, sun) {
  for (const sky of skies) {
    sky.mapping = T.UVMapping
    sky.wrapS = T.RepeatWrapping
  }
  const sunDir = new T.Vector3(),
    moonDir = new T.Vector3()
  const uniforms = {
    noonSky: key(skies[0]),
    duskSky: key(skies[1]),
    sunVec: key(sunDir),
    moonVec: key(moonDir),
    air: key(scene.fog.color),
    noon: key(1),
    twilight: key(0),
    night: key(0),
    overcast: key(0),
    cloudTime: key(0),
    lite: key(false),
  }
  const skyMat = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    side: T.BackSide,
    vertexShader: `
    varying vec3 ray;
    void main(){
      ray=position;
      vec4 clip = projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      gl_Position=clip.xyww;
    }`,
    fragmentShader: `
    uniform vec3 sunVec,moonVec,air;
    uniform sampler2D noonSky,duskSky;
    uniform float noon,twilight,night,overcast,cloudTime;
    uniform bool lite;
    varying vec3 ray;
    float seed(vec3 a){
      a=fract(a*.1031);
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    vec3 nightSky(vec3 d,float cloud){
      float up=max(d.y,0.);
      vec3 ink=mix(vec3(.03,.081,.135),vec3(.002,.006,.029),sqrt(min(1.,up*2.)));
      float m=length(d-moonVec);
      ink+=vec3(.19,.29,.41)*(.75*exp(-m*11.)+.14*exp(-m*3.)+.12*exp(-m*33.));
      if(m<.024){
        float marble=seed(floor(1400.*d));
        ink+=vec3(1.35,1.62,2.1)*(1.-smoothstep(.019,.023,m))*(1.-marble*.24);
      }
      if(!lite){
        vec3 st=d*292.;
        vec3 cell=floor(st);
        float v=seed(cell);
        float brightness=step(.987,v)*(.7+.3*cos(230.*v+cloudTime*1.6));
        float star=1.-smoothstep(.055,.36,length(fract(st)-vec3(.5)));
        ink+=vec3(.75,.85,1.)*star*brightness*smoothstep(.04,.34,up);
      }
      return ink+vec3(.023,.038,.064)*cloud;
    }
    void main(){
      vec3 d=normalize(ray);
      float h=clamp(d.y,0.,1.);
      float a=atan(d.z,d.x);
      float sv=atan(sunVec.z,sunVec.x);
      float distSun=length(d-sunVec);
      float v=.5+asin(min(h,.99999))*.318309886;
      vec2 uv=vec2(.59+(a-sv)*.159154943,v);
      vec2 gradX=fract(dFdx(uv)+.5)-.5,gradY=fract(dFdy(uv)+.5)-.5;
      vec3 clouds=textureGrad(noonSky,vec2(uv.x+cloudTime*.00027,uv.y),gradX,gradY).rgb;
      vec3 dusk=textureGrad(duskSky,uv,gradX,gradY).rgb;
      float cloud=smoothstep(.18,.91,clouds.r);
      float low=exp(-h*3.4);
      float corona=exp(-distSun*3.5);
      vec3 blue=clouds*vec3(.44,.91,1.17);
      blue=mix(blue,clouds*vec3(1.59,1.62,1.66),smoothstep(.08,.96,clouds.r));
      blue+=vec3(.06,.082,.07)*low;
      vec3 gold=vec3(1.35,.44,.18)*pow(low,.91)+vec3(.029,.09,.25);
      gold=mix(gold,dusk*vec3(1.68,.8,.79),.32);
      gold*=.46+cloud*.76+corona*.8;
      gold+=vec3(.53,.17,.071)*exp(-17.*abs(h-.12))*(.33+corona);
      vec3 sky=blue*noon+gold*twilight+nightSky(d,cloud)*night;
      float mass=dot(clouds,vec3(.43,.41,.16));
      vec3 grey=mix(vec3(.05,.091,.14),vec3(.54,.61,.64),smoothstep(.13,1.1,mass));
      grey*=mix(.68,1.,low);
      grey*=noon+.64*twilight+.12*night;
      sky=mix(sky,grey,overcast);
      sky=mix(air,sky,smoothstep(-.06,.135,h));
      float aGlow=exp(-distSun*9.);
      vec3 glare=mix(vec3(1.9,.62,.13),vec3(1.11,.99,.74),noon);
      float strength=(.55*corona+.74*aGlow+2.6*exp(-distSun*43.));
      strength+=8.5*(1.-smoothstep(.013,.016,distSun));
      sky+=glare*strength*(1.-overcast)*(1.-night);
      if(lite)sky=sky*(1.08/(1.+sky*.37));
      gl_FragColor=vec4(sky,1.);
      #include <colorspace_fragment>
    }`,
  })
  const simpleSky = globe(uniforms),
    simpleCoast = foothills(uniforms)
  const sky = new T.Mesh(new T.SphereGeometry(1, 36, 18), skyMat)
  sky.frustumCulled = false
  sky.renderOrder = 100
  scene.add(sky)
  const coast = mountains(scene, uniforms)
  const state = { sunDir, moonDir, keyDir: new T.Vector3(), day: 1, twilight: 0, night: 0, wet: 0, lamps: 0 }
  return (s, p, t, quality) => {
    const angle = ((s.hour - 13) * pi) / 12
    const rise = Math.cos(angle)
    const night = 1 - ease(rise, -0.395, -0.022)
    const noon = ease(rise, 0.028, 0.52)
    const twilight = 1 - night - noon
    const wet = +(s.weather === 'Rain')
    const day = noon + twilight * 0.62 + night * 0.105
    sunDir.set(-Math.sin(angle), rise * 0.93 + 0.155, rise * 1.02 - 0.29).normalize()
    moonDir.set(Math.sin(angle - 0.48), 0.46 - 0.16 * rise, -0.8).normalize()
    state.keyDir.copy(night > 0.72 ? moonDir : sunDir)
    Object.assign(state, {
      day,
      twilight,
      night,
      wet,
      lamps: clamp(0.92 * twilight + night + wet * 0.36, 0, 1),
    })
    uniforms.noon.value = noon
    uniforms.twilight.value = twilight
    uniforms.night.value = night
    uniforms.overcast.value = wet
    uniforms.lite.value = quality === 0
    uniforms.cloudTime.value = t
    const fog = scene.fog
    fog.color.set(0xffb686).lerp(C(0xc7e0ec), noon).lerp(C(0x315177), night)
    if (wet) fog.color.lerp(C(0xb8d0df).multiplyScalar(day * 0.66), 0.91)
    fog.density = (quality === 0 ? 0.0064 : 0.00355) + wet * 0.0045 + night * 0.00052
    ambient.intensity = 1.53 * noon + 1.17 * twilight + 0.65 * night + 0.56 * wet * (1 - night)
    ambient.color.set(0xaed7ff).lerp(C(0x9cbaff), twilight).lerp(C(0x729ff7), night)
    ambient.groundColor.set(0xeac1a0).lerp(C(0xe89274), twilight).lerp(C(0x9374a2), night)
    if (wet) {
      ambient.color.lerp(C(0xc4daf2), 0.67)
      ambient.groundColor.lerp(C(0x96949c), 0.65)
    }
    sun.intensity = (4.35 * noon + 4.18 * twilight + 0.86 * night) * (1 - wet * 0.87)
    sun.color.set(0xff9a50).lerp(C(0xffe7c4), noon).lerp(C(0xc5e0ff), night)
    if (wet) sun.color.lerp(C(0xe8f9ff), 0.82)
    sky.material = quality ? skyMat : simpleSky
    for (const m of coast) {
      m.material = quality ? m.userData.land : simpleCoast
      m.position.set(p.x * 0.93, 0, p.z * 0.93)
      m.visible = quality > 0 || m.userData.nearCoast
    }
    return state
  }
}
// A continuous two-layer terrain mesh. Eroded ridges split into cliffs and wooded slopes.
function mountains(scene, uniforms) {
  const out = []
  for (let l = 0; l < 2; l++) {
    let near = !l,
      n = near ? 568 : 394,
      layers = near ? 8 : 6
    let rad = near ? 492 : 693
    const values = [],
      positions = [],
      indices = [],
      r = dice(64231 + l)
    const oct = (q) =>
      Math.sin(q * 7.1 + 9.3) +
      0.41 * Math.sin(q * 15.6) +
      0.24 * Math.cos(q * 31.3) +
      0.09 * Math.sin(q * 101.4)
    for (let i = 0; i <= n; i++) {
      const f = i / n
      const a = pi * (0.12 + 1.76 * f)
      const crown = oct(a + l * 8)
      const height = (near ? 53 + 16 * crown : 91 + 26 * crown) + 20 * Math.sin(a * 2.4 + 1.1)
      const tip = ease(Math.min(f, 1 - f), 0, 0.083)
      const sm = 18 * oct(a * 1.78 + l * 3)
      for (let k = 0; k <= layers; k++) {
        const v = k / layers
        const d =
          rad +
          sm +
          (v - 1) * 82 +
          (10 * Math.sin(39 * a + v) + 5 * Math.sin(61 * a - v * 5)) * (1 - v) +
          r() * 5
        const folds = oct(4.73 * a + 0.12 * v + 8.3 * l) * (0.54 + 0.46 * Math.sin(v * pi))
        const h =
          -9 +
          tip *
            (height * v +
              folds * 8 +
              (r() - 0.5) * 6 +
              3.2 * oct(17 * a + 0.1 * v) +
              6 * Math.sin(v * 16 + a * 6) * (1 - v))
        // Bury the base under sea level even where the ridge noise is
        // positive. The summit view can see across the water to its foot.
        positions.push(Math.sin(a) * d, k === 0 ? Math.min(-13, h) : h, Math.cos(a) * d)
        values.push(v, folds, r())
        const b = i * (layers + 1) + k
        if (i && k) indices.push(b - layers - 2, b - 1, b, b - layers - 2, b, b - layers - 1)
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    g.setAttribute('terrain', new T.Float32BufferAttribute(values, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    const m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        uniforms,
        side: T.DoubleSide,
        vertexShader: `
      attribute vec3 terrain;
      varying vec3 vTerrain,vN,vP;
      void main(){
        vTerrain=terrain;vN=normal;vP=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
        fragmentShader: `
      uniform vec3 air, sunVec;
      uniform float noon,twilight,night,overcast;
      varying vec3 vTerrain,vN,vP;
      float hash2(vec2 t) {
        vec3 q=fract(t.xyx*vec3(.123,.116,.107));
        q+=dot(q,q.yzx+39.);
        return fract((q.x+q.y)*q.z);
      }
      float relief(vec2 a){
        vec2 g=floor(a),v=fract(a);
        v=v*v*(3.-2.*v);
        return mix(mix(hash2(g),hash2(g+vec2(1.,0.)),v.x),mix(hash2(g+vec2(0.,1.)),hash2(g+1.),v.x),v.y);
      }
      void main(){
        vec3 n=normalize(vN);
        if(dot(n,vP)>0.) n=-n;
        vec2 surface=vec2((vP.x+vP.z*.72)*.17,vP.y*.11+vP.z*.04);
        float g=relief(surface)*.54+relief(surface*2.47)*.28+relief(surface*6.6)*.18;
        float r=vTerrain.y+.27*vTerrain.z;
        float light=max(0.,dot(n,sunVec)*.83+.36*(g-.55));
        float fold=(.62+.17*r+.06*sin(r*8.+vP.y*.13))*(.29+1.3*g);
        float forest=1.-smoothstep(.54,.89,vTerrain.x+.21*vN.y+.15*r+.38*(g-.5));
        vec3 rock=mix(vec3(.175,.227,.28),vec3(.023,.092,.108),forest);
        rock*=fold;
        rock*=vec3(.61,.75,.87)*noon+vec3(.34,.20,.38)*twilight+vec3(.04,.068,.137)*night;
        rock+=mix(vec3(1.,.48,.25),vec3(.96,.91,.88),noon)*(1.-night)*light*fold*(.071+.20*(1.-forest))*(1.-overcast);
        float mist=${near ? '.137' : '.36'}+(1.-vTerrain.x)*.32+overcast*.46;
        gl_FragColor=vec4(mix(rock,air,clamp(mist,0.,1.)),1.);
        #include <colorspace_fragment>
      }`,
      }),
    )
    m.userData.land = m.material
    m.userData.nearCoast = near
    scene.add(m)
    out.push(m)
  }
  return out
}
// Low reuses the globe's geographical UVs. Interpolate cloud drift, mist,
// twilight and horizon colour instead of evaluating the full sky per pixel.
function globe(uniforms) {
  return new T.ShaderMaterial({
    uniforms,
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `
      uniform float cloudTime,noon,night,twilight,overcast;
      uniform vec3 sunVec,moonVec,air;
      varying vec3 addLight,tint,warm,ray;
      varying vec2 pano;
      void main(){
        float h=max(0.,position.y);
        pano=vec2(1.09-uv.x-atan(sunVec.z,sunVec.x)*.159155+cloudTime*.00027,uv.y);
        float amount=smoothstep(-.04,.14,position.y);
        float low=exp(-3.*h);
        float star=exp(-length(position-moonVec)*8.);
        vec3 dark=mix(vec3(.03,.081,.135),vec3(.003,.008,.035),sqrt(min(1.,h*2.)));
        vec3 gold=vec3(1.22,.41,.142)*low+vec3(.02,.07,.19);
        tint=amount*(mix(vec3(.61,.96,1.13),vec3(.68),overcast)*noon + vec3(.047)*night);
        warm=amount*twilight*mix(vec3(.48,.26,.28),vec3(.41),overcast);
        vec3 c=noon*.062*low+twilight*gold*.58+night*(dark+vec3(.14,.22,.33)*star);
        c=mix(c,vec3(.16,.2,.24)*(noon+twilight*.65+night*.05),overcast);
        addLight=mix(air,c,amount);
        ray=position;
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=clip.xyww;
      }`,
    fragmentShader: `
      uniform float noon,night,twilight,overcast;
      uniform vec3 sunVec,moonVec;
      uniform sampler2D noonSky,duskSky;
      varying vec3 addLight,tint,warm,ray;
      varying vec2 pano;
      void main(){
        vec2 uv=vec2(pano.x,max(pano.y,.51));
        vec3 c=addLight+tint*texture2D(noonSky,uv).rgb;
        if(twilight>.001)c+=warm*texture2D(duskSky,uv).rgb;
        vec3 r=ray-sunVec;
        float d=dot(r,r);
        float corona=.014/(.008+d)+.34/(1.+d*8.)+1.-smoothstep(.0001,.00038,d);
        c+=vec3(1.,.51+.41*noon,.29+.42*noon)*corona*(1.-night)*(1.-overcast);
        vec3 m=ray-moonVec;
        c+=vec3(.9,1.,1.)*night*(1.-smoothstep(.0003,.0006,dot(m,m)))*(1.-overcast);
        gl_FragColor=vec4(sqrt(max(c,vec3(.0))),1.);
      }`,
  })
}
function foothills(uniforms) {
  return new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: `
      attribute vec3 terrain;
      uniform vec3 air,sunVec;
      uniform float noon,twilight,night,overcast;
      varying vec3 pigment;
      void main(){
        vec3 n=normal;
        if(dot(n,position)>0.)n=-n;
        float light=max(0.,dot(n,sunVec));
        float leaf=1.-smoothstep(.46,.98,terrain.x+.14*terrain.y+.31*n.y);
        vec3 stone=mix(vec3(.129,.194,.244),vec3(.043,.081,.103),leaf);
        vec3 key=vec3(.7,.87,.95)*noon+vec3(.47,.24,.33)*twilight+vec3(.047,.08,.17)*night;
        vec3 land=stone*key*(.59+.23*terrain.y+.2*terrain.z+light*.69);
        pigment=sqrt(max(vec3(.0),mix(land,air,.119+.31*(1.-terrain.x)+overcast*.45)));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 pigment;
      void main(){gl_FragColor=vec4(pigment,1.);}`,
  })
}
