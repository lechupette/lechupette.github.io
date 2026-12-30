// ---- Marco cromado: shader que se dibuja una sola vez (esquinas a inglete, perfil igual en los cuatro lados) ----
{const c=document.createElement('canvas');c.width=1080;c.height=420;const gl=c.getContext('webgl',{premultipliedAlpha:false,preserveDrawingBuffer:true,antialias:true});
if(gl){const FS=`precision highp float;
const vec2 R=vec2(1080.,420.);const float B=40.;const float RAD=54.;
float sdr(vec2 p){vec2 q=abs(p-R*.5)-(R*.5-vec2(RAD));return length(max(q,0.))+min(max(q.x,q.y),0.)-RAD;}
float sm(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
// altura del perfil (u: 0 borde exterior, 1 borde interior): labio fino, cresta redonda, escalón interior
float H(float u){float h=sm(0.,.07,u)*.25;h+=sin(clamp((u-.07)/.68,0.,1.)*3.14159)*.75;h+=sm(.75,.8,u)*.05-sm(.9,1.,u)*.35;return h;}
vec3 env(float e){
 vec3 sky=mix(vec3(.38,.55,.85),vec3(1.),sm(.02,.55,e));
 vec3 ground=mix(vec3(.01,.015,.03),vec3(.62,.7,.8),sm(-.08,-.5,e));
 float hz=sm(-.035,.035,e);
 vec3 c=mix(ground,sky,hz);
 c=mix(c,vec3(.02,.03,.05),(1.-sm(0.,.055,abs(e+.0)))*.9);            // línea de horizonte oscura
 c+=vec3(1.)*(1.-sm(0.,.06,abs(e+.52)))*.8;                            // reflejo blanco duro en el suelo
 return c;}
void main(){vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);
float d=-sdr(p);
 if(d<0.||d>=B){discard;}
 vec2 e1=vec2(1.,0.),e2=vec2(0.,1.);vec2 dir=normalize(vec2(sdr(p+e1)-sdr(p-e1),sdr(p+e2)-sdr(p-e2)));   // hacia afuera
 float u=d/B,e0=.012,dh=(H(u+e0)-H(u-e0))/(2.*e0)/B*9.;
 vec3 N=normalize(vec3(-dir*dh*-1.,1.));                       // la pendiente inclina la normal hacia afuera
 N=normalize(vec3(dir*dh,1.));
 vec3 Rf=reflect(vec3(0.,0.,-1.),N);
 float e=dot(Rf.xy,dir)*1.7;
 vec3 col=env(e);
 col*=.82+.18*sm(0.,.2,u);
 col=mix(col,vec3(.05,.06,.08),(1.-sm(0.,.012,u))*.8);            // filo exterior
 col=pow(col,vec3(.92));
 gl_FragColor=vec4(col,clamp(d/1.3,0.,1.));}`;
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},pr=gl.createProgram();
 gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);
 if(gl.getProgramParameter(pr,gl.LINK_STATUS)){gl.useProgram(pr);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3);
  $('#shot .marco').src=c.toDataURL()}
 gl.getExtension('WEBGL_lose_context')?.loseContext()}}

