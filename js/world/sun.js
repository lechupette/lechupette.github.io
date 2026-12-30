// ---- Sol (shader WebGL) en la capa del cielo: mismo tamaño, misma profundidad de parallax, z justo encima del cielo ----
(function(){
 const FS=`precision highp float;
uniform vec2 iResolution;uniform float iTime;uniform vec2 uSun;
void mainImage(out vec4 fragColor,in vec2 fragCoord){
 vec2 uv=fragCoord/iResolution.xy;vec2 st=uv;st.x*=iResolution.x/iResolution.y;
 vec2 sunPos=uSun;
 vec2 delta=st-sunPos;float dist=length(delta);float angle=atan(delta.y,delta.x);
 vec3 colorAura=vec3(1.0,0.92,0.75);vec3 colorNuc=vec3(1.0,0.96,0.85);vec3 colorRayo=vec3(1.0,0.85,0.65);
 float core=0.12/(dist+0.12);
 float auraVal=1.0-smoothstep(0.0,0.9,dist);
 vec3 finalAura=mix(colorAura,colorNuc,auraVal)*core*auraVal;
 float spinSpeed=iTime*3.5;
 float rays1=sin(angle*10.0+spinSpeed)*0.5+0.5;
 float rays2=sin(angle*16.0-spinSpeed*0.8)*0.5+0.5;
 float rayPattern=pow(rays1*rays2,2.0);
 float rayLength=1.0-smoothstep(0.02,0.25,dist);
 float raysFinal=rayPattern*0.15*rayLength;
 vec3 finalLight=finalAura+(colorRayo*raysFinal);
 float alpha=max(max(finalLight.r,finalLight.g),finalLight.b);
 fragColor=vec4(finalLight,alpha);
}
void main(){vec4 c;mainImage(c,gl_FragCoord.xy);gl_FragColor=c;}`;
 const c=document.createElement('canvas');
 const gl=c.getContext('webgl',{alpha:true,premultipliedAlpha:true});if(!gl)return;
 const sh=(t,src)=>{const o=gl.createShader(t);gl.shaderSource(o,src);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.warn(gl.getShaderInfoLog(o));return o};
 const pr=gl.createProgram();
 gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
 gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const ap=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(ap);gl.vertexAttribPointer(ap,2,gl.FLOAT,false,0,0);
 const uR=gl.getUniformLocation(pr,'iResolution'),uT=gl.getUniformLocation(pr,'iTime'),uS=gl.getUniformLocation(pr,'uSun');
 // mismo recuadro que el cielo (left:-6vw; width:112vw; height:100vh) => la misma profundidad .29.
 // z-index 5 y agregado al final del body: queda delante de todas las capas del paisaje (y del viñeteado), detrás de las cards
 c.className='L bl';c.dataset.d=.29;c.dataset.keep=1;
 c.style.cssText='left:-6vw;top:0;width:112vw;height:100lvh;z-index:5';
 function size(){const q=__Q.sun;c.width=Math.max(2,Math.round(innerWidth*1.12*q));c.height=Math.max(2,Math.round((c.clientHeight||innerHeight)*q));gl.viewport(0,0,c.width,c.height)}
 document.body.append(c);size();addEventListener('resize',size);
 const t0=performance.now();
 let lastD=0;
 (function draw(now){
  // el brillo del sol es lento: se redibuja ~15 veces por segundo (y se copia al lente solo entonces)
  if(now-lastD<66){requestAnimationFrame(draw);return}lastD=now||performance.now();
  // el lienzo empieza 6vw a la izquierda de la pantalla, por eso se suma ese desfase
  gl.uniform2f(uR,c.width,c.height);gl.uniform1f(uT,(performance.now()-t0)/1000);
  gl.uniform2f(uS,.06*innerWidth/innerHeight+SUN.x,SUN.y);
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,3);
  if(SUNMIR){if(SUNMIR.width!==c.width||SUNMIR.height!==c.height){SUNMIR.width=c.width;SUNMIR.height=c.height}SUNMIR.getContext('2d').drawImage(c,0,0)}
  requestAnimationFrame(draw)})(0);
})();





