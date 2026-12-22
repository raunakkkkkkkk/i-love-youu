export const TEXT_VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec4 bounds;
layout(location=1) in vec4 tile;
layout(location=2) in float shade;
uniform vec3 camera;
uniform vec2 view;
out vec2 atlasUV;
out float across;
flat out float style;
void main(){
  vec2 corner=vec2(gl_VertexID&1,gl_VertexID>>1);
  vec2 p=(bounds.xy+corner*bounds.zw)*camera.z+camera.xy;
  gl_Position=vec4(p/view*2.-1.,0.,1.);
  atlasUV=tile.xy+corner*tile.zw;
  across=corner.x;
  style=shade;
}`;

export const TEXT_FRAGMENT = `#version 300 es
precision highp float;
in vec2 atlasUV;
in float across;
flat in float style;
uniform sampler2D atlas;
out vec4 frag;
void main(){
  float a=texture(atlas,atlasUV,-.12).a;
  vec3 ivory=vec3(1.,.965,.949);
  vec3 rose=vec3(.91,.35,.49);
  vec3 blush=vec3(.95,.6,.69);
  vec3 rgb=style==3. ? (across<.59 ? rose : ivory) :
    style==0. ? ivory : style==1. ? rose : blush;
  frag=vec4(rgb*a,a);
}`;

export const VERTEX = `#version 300 es
precision highp float;
out vec2 uv;
void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(uv*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 frag;
uniform sampler2D photo, ink;
uniform vec4 frame, light;
uniform vec2 view, source;
uniform float time, tint, blur;
const vec3 luma=vec3(.2126,.7152,.0722);

vec4 letters(vec2 p, float lod) {
  return textureLod(ink,(p*frame.z+frame.xy)/view,lod);
}

void main(){
  vec2 px=uv*view;
  vec2 delta=px-light.xy;
  float d=length(delta)/light.z;
  float spot=light.w*(1.-smoothstep(.04,1.,d));
  vec2 p=(px-frame.xy)/frame.z;
  vec2 coord=p/source;
  if(any(lessThan(coord,vec2(0))) || any(greaterThan(coord,vec2(1)))) {
    frag=vec4(0,0,0,1); return;
  }
  vec4 color=texture(photo,coord);
  if(color.a<.002) {frag=vec4(0,0,0,1);return;}
  // Unsharp masking in photograph space preserves lashes and smile even
  // when a single phrase spans several different facial tones.
  float lum=dot(color.rgb,luma);
  float local=dot(textureLod(photo,coord,3.8).rgb,luma);
  float tone=clamp((lum-.10)*1.34+.68*(lum-local),0.,1.);
  tone=.08+.92*tone*tone*(2.12-1.12*tone);
  float wave=spot>0. ? sin(time*3.5+p.x*.11+p.y*.48) : 0.;
  vec2 lens=p-spot*(delta*.135+vec2(0.,wave*1.4))/frame.z;
  vec4 glyph=letters(lens,-.48);
  if(blur>0.){
    vec2 ray=(px-view*.5)*blur/frame.z;
    glyph=glyph*.48+.16*(letters(lens+ray*.45,0.)+letters(lens-ray*.45,0.))
                 +.10*(letters(lens+ray,0.)+letters(lens-ray,0.));
  }
  // Lift subpixel coverage only as the words shrink into a portrait.
  float coverage=min(1.,glyph.a*(1.+1.12*(1.-smoothstep(1.4,6.,frame.z))));
  vec3 silver=vec3(coverage*tone);
  vec3 rgb=silver;
  if(tint>0.) {
    vec3 glow=letters(lens,3.).rgb*.29+letters(lens,5.).rgb*.25;
    rgb=mix(silver,glyph.rgb+glow*vec3(1.,.74,.83),tint);
  }
  if(spot>0.){
    vec3 natural=mix(vec3(lum),color.rgb,1.55);
    vec3 warmth=mix(vec3(1.,.93,.85),vec3(1.,.39,.55),wave*.34+.36);
    vec3 lit=natural*.65+warmth*(.52+.10*tone+.13*wave)*coverage;
    rgb=mix(rgb,lit,spot)+vec3(1.,.71,.62)*.105*spot*spot;
  }
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
  rgb+=grain*.018*min(1.,rgb.r*6.);
  frag=vec4(rgb*color.a,1.);
}`;
