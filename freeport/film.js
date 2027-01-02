// One linear scene target, half resolution depth occlusion and a small
// highlight pyramid. Keep display conversion out of both reflection passes.
import * as T from './vendor/three.module.min.js'
const passVertex = `
varying vec2 at;
void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}
`
const depthUtils = `
varying vec2 at;
uniform sampler2D distances;
uniform vec2 nearFar,px,focal;
float depthAt(vec2 uv) {
  float v=texture2D(distances,uv).r;
  return nearFar.x*nearFar.y/(nearFar.y-v*(nearFar.y-nearFar.x));
}
vec3 pointAt(vec2 uv){
  return vec3((uv*2.-1.)*focal,-1.)*depthAt(uv);
}
`
const occlusion =
  depthUtils +
  `
// Resolve the normal with the shorter slope on either side of the sample
// to keep nearby objects from bleeding onto the sky.
void main(){
  vec3 p=pointAt(at);
  float z=-p.z;
  if(z>125.) {gl_FragColor=vec4(1.,z,.0,1.);return;}
  vec3 l=p-pointAt(at-vec2(px.x,0.)),r=pointAt(at+vec2(px.x,0.))-p;
  vec3 b=p-pointAt(at-vec2(0.,px.y)),u=pointAt(at+vec2(0.,px.y))-p;
  vec3 norm=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(u.z)?b:u));
  float radius=clamp(z*.078,.38,2.45);
  vec2 spread=min(vec2(.103),radius/(z*2.*focal));
  float phase=6.2831853*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
  vec2 dir=vec2(cos(phase),sin(phase));
  float total=0.;
  for(int i=0;i<12;i++){
    vec2 a=at+spread*dir*(float(i)+1.)/12.;
    vec3 v=pointAt(a)-p;
    float d2=dot(v,v);
    float c=max(0.,(dot(norm,v)-.0014*z)*inversesqrt(d2+.00004)-.08);
    total+=c*max(0.,1.-d2/(radius*radius));
    dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
  }
  float shade=clamp(1.-total*.25*(1.-smoothstep(65.,125.,z)),.39,1.);
  gl_FragColor=vec4(shade,z,0.,1.);
}`
const downsample = `
varying vec2 at;
uniform sampler2D src;
uniform float cutoff;
uniform vec2 stepUV;
vec3 sampleAt(float a,float b){
  return texture2D(src,at+vec2(a,b)*stepUV).rgb;
}
void main(){
  vec3 c=(sampleAt(-.76,-.76)+sampleAt(.76,-.76)+sampleAt(-.76,.76)+sampleAt(.76,.76))*.25;
  if(cutoff>0.){
    float v=max(max(c.x,c.y),c.z);
    c*=smoothstep(cutoff*.57,cutoff*1.7,v);
  }
  gl_FragColor=vec4(min(vec3(5.),c),1.);
}`
const composite =
  depthUtils +
  `
uniform sampler2D src,aoMap,haloA,haloB,haloC;
uniform bool shade,aa,focus;
uniform float bloom,night,wet,subject;
float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 softened(vec3 c){
  float n=luma(texture2D(src,at+vec2(0.,px.y)).rgb);
  float s=luma(texture2D(src,at-vec2(0.,px.y)).rgb);
  float e=luma(texture2D(src,at+vec2(px.x,0.)).rgb);
  float w=luma(texture2D(src,at-vec2(px.x,0.)).rgb);
  float minL=min(luma(c),min(min(n,s),min(e,w)));
  float maxL=max(luma(c),max(max(n,s),max(e,w)));
  if(maxL-minL<max(.027,.14*maxL))return c;
  vec2 grad=vec2(s-n,e-w);
  vec2 off=grad*px*clamp(.86/(.05+max(abs(grad.x),abs(grad.y))),.05,16.);
  vec3 avg=(texture2D(src,at-off).rgb+texture2D(src,at+off).rgb)*.5;
  return mix(c,avg,.48);
}
float contact(){
  float z=depthAt(at);
  if(z>125.)return 1.;
  vec2 acc=vec2(0.);
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
    vec2 sampleAO=texture2D(aoMap,at+vec2(float(x),float(y))*px*1.92).rg;
    float w=1./(1.+abs(sampleAO.y-z)*80./z);
    acc+=vec2(sampleAO.x,1.)*w;
  }
  return clamp(acc.x/max(.001,acc.y),.4,1.);
}
vec3 tonemap(vec3 c){
  c=max(c-.003,vec3(0.));
  vec3 film=(c*(1.91*c+.133))/(c*(1.80*c+.66)+.155);
  vec3 alt=c/(.68+c);
  return mix(film,alt,.21);
}
// A disk-shaped aperture with depth rejection. Use the centre of the
// viewfinder as the focal plane, independent of screen resolution.
vec3 aperture(vec3 original){
  float target=subject>0.?subject:depthAt(vec2(.5));
  float here=depthAt(at);
  float f=max(0.98,1./focal.y);
  float confusion=clamp(abs(1./here-1./target)*f+.18*abs(here-target)/(1.+target),0.,1.);
  float radius=subject>0.?smoothstep(.195,.89,confusion)*.008:confusion*.011;
  if(radius<.6*px.y)return original;
  vec3 sum=original;float total=1.;
  vec2 axis=vec2(1.,0.);
  for(int i=0;i<20;i++){
    vec2 uv=at+axis*sqrt((float(i)+.5)*.05)*vec2(px.x/px.y,1.)*radius;
    vec3 color=texture2D(src,uv).rgb;
    float z=depthAt(uv);
    float weight=smoothstep(.17,.87,z/here)*(.68+.45*min(luma(color),2.8));
    total+=weight;
    sum+=color*weight;
    axis=mat2(-.737369,.67549,-.67549,-.737369)*axis;
  }
  return mix(original,sum/total,smoothstep(.6,2.,radius/px.y));
}
void main(){
  vec3 c=texture2D(src,at).rgb;
  if(aa)c=softened(c);
  if(focus)c=aperture(c);
  if(shade)c*=pow(contact(),1.32);
  vec3 glow=texture2D(haloA,at).rgb*.33+texture2D(haloB,at).rgb*.39+texture2D(haloC,at).rgb*.28;
  c+=glow*bloom;
  vec2 rim=(at-.5);
  float lens=clamp(1.-.39*dot(rim,rim),.78,1.);
  c=tonemap(c*(.89+night*.31+wet*.055)*lens);
  float light=luma(c);
  c=mix(vec3(light),c,1.105-.12*wet);
  c+=vec3(.004,.011,.024)*(1.-light)*(1.-light);
  gl_FragColor=vec4(max(vec3(0.),c),1.);
  #include <colorspace_fragment>
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))))-.5;
  gl_FragColor.rgb+=grain*.006;
}`
function target(type) {
  return new T.WebGLRenderTarget(1, 1, { type, depthBuffer: false })
}
export function film(renderer, camera, software) {
  const gl = renderer.getContext()
  const type = renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType
  const supported = gl.getInternalformatParameter(
    gl.RENDERBUFFER,
    type === T.HalfFloatType ? gl.RGBA16F : gl.RGBA8,
    gl.SAMPLES,
  )
  const msaa = !software && supported.includes(4) ? 4 : 0
  const main = new T.WebGLRenderTarget(1, 1, {
    type,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  })
  const ao = target(type),
    chain = [target(type), target(type), target(type), target(type), target(type)]
  const unitCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const triangle = new T.BufferGeometry()
  triangle.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  triangle.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))
  const quad = new T.Mesh(triangle, null)
  quad.frustumCulled = false
  const key = (value) => ({ value })
  const common = {
    distances: key(main.depthTexture),
    nearFar: key(new T.Vector2(camera.near, camera.far)),
    focal: key(new T.Vector2()),
    px: key(new T.Vector2()),
  }
  const shader = (fragmentShader, uniforms) =>
    new T.ShaderMaterial({
      uniforms,
      vertexShader: passVertex,
      fragmentShader,
      depthWrite: false,
      depthTest: false,
    })
  const shade = shader(occlusion, common)
  const decimate = shader(downsample, { src: key(null), cutoff: key(1), stepUV: key(new T.Vector2()) })
  const resolve = shader(composite, {
    ...common,
    src: key(main.texture),
    aoMap: key(ao.texture),
    haloA: key(chain[1].texture),
    haloB: key(chain[3].texture),
    haloC: key(chain[4].texture),
    bloom: key(0),
    night: key(0),
    wet: key(0),
    shade: key(false),
    aa: key(false),
    focus: key(false),
    subject: key(0),
  })
  const size = new T.Vector2()
  const pass = (mat, rt) => {
    quad.material = mat
    renderer.setRenderTarget(rt)
    renderer.render(quad, unitCamera)
  }
  const resize = (quality) => {
    renderer.getDrawingBufferSize(size)
    let w = quality ? size.x : 1,
      h = quality ? size.y : 1
    let samples = quality === 2 ? msaa : 0
    if (samples !== main.samples) {
      main.dispose()
      main.samples = samples
    }
    main.setSize(w, h)
    common.px.value.set(1 / w, 1 / h)
    for (let i = 0; i < chain.length; i++) {
      w = Math.ceil(w / 2)
      h = Math.ceil(h / 2)
      chain[i].setSize(w, h)
      if (!i) ao.setSize(w, h)
    }
  }
  const render = (scene, quality, sky, focus) => {
    if (!quality) {
      renderer.render(scene, camera)
      return
    }
    const rad = Math.tan((camera.fov * Math.PI) / 360)
    common.focal.value.set(rad * camera.aspect, rad)
    renderer.setRenderTarget(main)
    renderer.render(scene, camera)
    const u = resolve.uniforms
    u.shade.value = quality === 2 && type === T.HalfFloatType
    u.aa.value = main.samples === 0
    u.focus.value = !!focus
    u.subject.value = typeof focus === 'number' ? focus : 0
    if (u.shade.value) pass(shade, ao)
    for (let i = 0; i < chain.length; i++) {
      const prev = i === 0 ? main : chain[i - 1]
      decimate.uniforms.src.value = prev.texture
      decimate.uniforms.stepUV.value.set(1 / prev.width, 1 / prev.height)
      decimate.uniforms.cutoff.value = i ? 0 : 1.09 - 0.55 * sky.lamps
      pass(decimate, chain[i])
    }
    u.night.value = sky.night
    u.wet.value = sky.wet
    u.bloom.value = 0.145 + 0.29 * sky.lamps
    pass(resolve, null)
  }
  return { resize, render }
}
