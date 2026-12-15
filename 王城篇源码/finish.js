import * as T from 'three'
// High-quality path. Multisampled linear lighting, depth-aware contact shadows and a soft highlight roll-off.
export function finishing(renderer, scene, camera) {
  let rt = new T.WebGLRenderTarget(16, 16, {
    type: T.HalfFloatType,
    samples: 2,
    depthTexture: new T.DepthTexture(16, 16),
  })
  let size = new T.Vector2()
  const quad = new T.Scene(),
    eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  const uniforms = {
    picture: { value: rt.texture },
    depth: { value: rt.depthTexture },
    res: { value: size },
    clip: { value: new T.Vector2(camera.near, camera.far) },
  }
  let fx = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
 uniform sampler2D picture,depth;
 uniform vec2 res,clip; varying vec2 v;
 float viewZ(vec2 st){
 float x=texture2D(depth,st).x;return clip.x*clip.y/(clip.y-x*(clip.y-clip.x));
 }
 float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 void main(){
 vec3 c=texture2D(picture,v).rgb;
 float z=viewZ(v);
 float jitter=hash(gl_FragCoord.xy);
 float ao=0.;
 float theta=6.283*jitter;
 vec2 direction=vec2(cos(theta),sin(theta));
 float range=clamp(z*.065,.19,1.8);
 float span=clamp(res.y*range/z,5.,41.);
 vec3 haze=vec3(0.);
 for(int i=0;i<12;i++){
 float t=(float(i)+.7)/12.;
 vec2 delta=direction/res*(1.5+span*t*t);
 float a=z-viewZ(v+delta),b=z-viewZ(v-delta);
 float grad=min(abs(a),abs(b));
 float d=max(a,b)-grad;
 ao+=smoothstep(.0015*z,.022*z,d)*(1.-smoothstep(.14*range,range*1.7,d));
 vec3 halo=texture2D(picture,v+direction*res.y/res*.035*t*t).rgb;
 haze+=clamp(halo-.72,vec3(0.),vec3(3.));
 direction=mat2(-.7374,.6755,-.6755,-.7374)*direction;
 }
 c*=1.-.062*ao;
 c+=haze*.008;
 c=mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),.094);
 c*=vec3(.973,1.,1.036);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor.rgb=(gl_FragColor.rgb-vec3(.418))*1.042+.418+vec3((jitter-.5)*.009);
 }`,
  })
  quad.add(new T.Mesh(new T.PlaneGeometry(2, 2), fx))
  return (quality) => {
    if (!quality) {
      renderer.render(scene, camera)
      return
    }
    renderer.getDrawingBufferSize(size)
    if (rt.width !== size.x || rt.height !== size.y) rt.setSize(size.x, size.y)
    renderer.setRenderTarget(rt)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    renderer.render(quad, eye)
  }
}
