'use strict';
(() => {
  const canvas=document.getElementById('terrain'), panel=canvas.parentElement;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'});
  function canvasFallback(){
    const ctx=canvas.getContext('2d');
    if(!ctx){panel.style.background='url(assets/hero.webp) 35% center/cover';panel.querySelector('.pointer-hint').textContent='Mountain landscape';return;}
    // Project a genuine 3D triangle mesh onto 2D canvas when WebGL is unavailable.
    let tx=0,ty=0,cx=0,cy=0,frame=0,visible=true;
    const rows=35,cols=44,points=[];
    function h(x,z) {
      const p=(a,b,sx,sz,k)=>k*Math.exp(-Math.pow((x-a)/sx,2)-Math.pow((z-b)/sz,2));
      return Math.max(-.2, p(-5,-7,2.9,3.5,3.4)+p(0,-9,3,3,4.6)+p(4.6,-5,2.2,3,3.4)+p(-1,-2,2.5,2,1.25)+.31*Math.sin(x*2.1+z*.91)+.22*Math.cos(z*2.6-x*1.75)+.12*Math.sin(x*5.4+z*5.4));
    }
    for(let j=0;j<=rows;j++){const row=[];for(let i=0;i<=cols;i++){let x=-10+i*20/cols,z=3-j*18/rows;row.push([x,h(x,z),z]);}points.push(row);}
    const triangles=[];
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const a=points[j][i],b=points[j][i+1],c=points[j+1][i],d=points[j+1][i+1];triangles.push([a,b,c],[b,d,c]);
    }
    function draw(t=0){
      if(!visible||document.hidden)return;
      const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,1.5);
      if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
      cx+=(tx-cx)*.06;cy+=(ty-cy)*.06;
      const scroll=reduce.matches?0:Math.max(-1,Math.min(1,panel.getBoundingClientRect().top/innerHeight-.5));
      const yaw=reduce.matches?-.10:cx*.12+Math.sin(t*.00022)*.055-.1;
      const pitch=.44+cy*.05+scroll*.05,cos=Math.cos,sin=Math.sin;
      function project([x,y,z]){
        const X=x*cos(yaw)-z*sin(yaw),Z=x*sin(yaw)+z*cos(yaw), Y=y*cos(pitch)+Z*sin(pitch),depth=13-Z*cos(pitch)+y*sin(pitch);
        const scale=Math.min(w*.92,h*1.2)/Math.max(2,depth);
        return {x:w*.51+X*scale,y:h*.64-Y*scale,d:depth,h:y};
      }
      const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#111632');sky.addColorStop(.6,'#27254f');sky.addColorStop(1,'#0c1123');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
      const moon=ctx.createRadialGradient(w*.66,h*.25,0,w*.66,h*.25,w*.33);moon.addColorStop(0,'rgba(113,102,199,.22)');moon.addColorStop(1,'rgba(113,102,199,0)');ctx.fillStyle=moon;ctx.fillRect(0,0,w,h);
      for(let i=0;i<55;i++){const x=((i*133.37)%w),y=((i*51.83)%h)*.44;ctx.fillStyle='rgba(202,204,255,'+(.14+(i%5)*.065)+')';ctx.fillRect(x,y,i%4===0?1.7:1,1);}
      const mapped=triangles.map(tri=>{const q=tri.map(project),alt=tri.reduce((sum,p)=>sum+p[1],0)/3,d=q.reduce((sum,p)=>sum+p.d,0)/3;
        const slope=tri[0][1]-tri[1][1],shade=Math.max(0,Math.min(1,.5+slope*.5)),a=Math.max(0,Math.min(1,alt/4.1));
        return {q,d,c:`rgb(${Math.round(15+a*82+shade*19)},${Math.round(26+a*37+shade*18)},${Math.round(55+a*110+shade*24)})`,a};}).sort((a,b)=>b.d-a.d);
      ctx.lineJoin='round';ctx.lineWidth=.55;
      for(const o of mapped){ctx.beginPath();ctx.moveTo(o.q[0].x,o.q[0].y);ctx.lineTo(o.q[1].x,o.q[1].y);ctx.lineTo(o.q[2].x,o.q[2].y);ctx.closePath();ctx.fillStyle=o.c;ctx.fill();ctx.strokeStyle=`rgba(143,153,240,${.11+o.a*.20})`;ctx.stroke();}
      if(!reduce.matches)frame=requestAnimationFrame(draw);
    }
    function start(){cancelAnimationFrame(frame);if(visible&&!document.hidden)frame=requestAnimationFrame(draw);}
    panel.addEventListener('pointermove',e=>{if(reduce.matches||e.pointerType==='touch')return;const r=panel.getBoundingClientRect();tx=(e.clientX-r.left)/r.width*2-1;ty=(e.clientY-r.top)/r.height*2-1;});
    panel.addEventListener('pointerleave',()=>{tx=0;ty=0;});
    if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{visible=e.isIntersecting;start();},{rootMargin:'100px'}).observe(panel);
    addEventListener('resize',start,{passive:true});document.addEventListener('visibilitychange',start);reduce.addEventListener('change',start);start();
  }
  if(!gl){canvasFallback();return;}
  const vs=`attribute vec3 a_position;attribute vec3 a_normal;attribute float a_height;uniform mat4 u_mvp;uniform float u_time;varying vec3 v_pos;varying vec3 v_normal;varying float v_h;void main(){v_pos=a_position; v_normal=a_normal;v_h=a_height;gl_Position=u_mvp*vec4(a_position,1.0);}`;
  const fs=`precision mediump float;varying vec3 v_pos;varying vec3 v_normal;varying float v_h;uniform float u_wire;void main(){vec3 low=vec3(.025,.07,.16);vec3 high=vec3(.45,.26,.72);vec3 light=normalize(vec3(-.65,.85,-.55));float diff=max(dot(normalize(v_normal),light),0.0);float h=smoothstep(.0,2.9,v_h);vec3 base=mix(low,high,h);vec3 col=base*(.45+diff*.9)+vec3(.035,.08,.13)*diff;float fog=smoothstep(3.0,16.0,-v_pos.z);col=mix(col,vec3(.075,.075,.18),fog*.58);if(u_wire>.5){col=mix(vec3(.19,.36,.65),vec3(.67,.45,1.0),h);gl_FragColor=vec4(col,.29*(1.0-fog*.48));}else{gl_FragColor=vec4(col,1.0);}}`;
  function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
  let program;
  try{program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));}catch(e){panel.querySelector('.pointer-hint').textContent='Mountain landscape';return}
  gl.useProgram(program);
  const v=[],lines=[];
  const sin=Math.sin,cos=Math.cos;
  function height(x,z){
    const ridge=Math.exp(-Math.pow((z+5.6)/4.5,2))*(1.15+.45*sin(x*.79)+.52*cos(x*1.68));
    const peak=(cx,cz,sx,sz,h)=>h*Math.exp(-Math.pow((x-cx)/sx,2)-Math.pow((z-cz)/sz,2));
    return Math.max(-.45,ridge+peak(-5,-8,2.4,3.0,2.85)+peak(.8,-10,3,2.4,3.55)+peak(5,-5,2.4,3.0,2.7)+.35*sin(x*1.59+z*.63)+.19*cos(z*1.75-x*2.33)+.13*sin(x*4.2+z*3.15)-.55);
  }
  function pos(x,z){return [x,height(x,z),z];}
  function subtract(a,b){return a.map((n,i)=>n-b[i]);}
  function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
  function normalize(a){const d=Math.hypot(...a)||1;return a.map(x=>x/d);}
  function append(dst,p,n){dst.push(...p,...n,p[1]);}
  const nx=54,nz=42,dx=20/nx,dz=18/nz;
  function triangle(a,b,c){let n=normalize(cross(subtract(c,a),subtract(b,a)));if(n[1]<0)n=n.map(v=>-v);[a,b,c].forEach(p=>append(v,p,n));}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    let x=-10+i*dx,z=3-j*dz;
    const a=pos(x,z),b=pos(x+dx,z),c=pos(x,z-dz),d=pos(x+dx,z-dz);
    triangle(a,b,c);triangle(b,d,c);
    for(const [p,q] of [[a,b],[a,c],[b,c]]){append(lines,[p[0],p[1]+.014,p[2]],[0,1,0]);append(lines,[q[0],q[1]+.014,q[2]],[0,1,0]);}
  }
  function buffer(data){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return b;}
  const mesh=buffer(v), wire=buffer(lines);
  const pLoc=gl.getAttribLocation(program,'a_position'),nLoc=gl.getAttribLocation(program,'a_normal'),hLoc=gl.getAttribLocation(program,'a_height'),mLoc=gl.getUniformLocation(program,'u_mvp'),wLoc=gl.getUniformLocation(program,'u_wire');
  function attrs(b){gl.bindBuffer(gl.ARRAY_BUFFER,b);for(const [loc,len,off] of [[pLoc,3,0],[nLoc,3,12],[hLoc,1,24]])if(loc>=0){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,len,gl.FLOAT,false,28,off)}}
  function mult(a,b){let o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o;}
  function perspective(fov,aspect,near,far){let f=1/Math.tan(fov/2),nf=1/(near-far);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0]);}
  function lookAt(eye,target){const z=normalize(subtract(eye,target)),x=normalize(cross([0,1,0],z)),y=cross(z,x);const dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);}
  let mx=0,my=0,px=0,py=0,visible=true,frame=0,tick=0;
  function draw(t=0){
    if(!visible||document.hidden)return;
    const dpr=Math.min(devicePixelRatio||1,1.5),w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);gl.clearColor(.018,.026,.07,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);
    px+=(mx-px)*.055;py+=(my-py)*.055;
    let journey=reduce.matches?0:Math.max(-1,Math.min(1,(panel.getBoundingClientRect().top/innerHeight-.45)));
    const phase=reduce.matches?0:Math.sin(t*.00021)*.28;
    const eye=[px*.9+phase,4.9+py*.48+journey*.6,9.9+journey*1.15];
    const mat=mult(perspective(Math.PI/3.25,w/h,.1,70),lookAt(eye,[0,1.05,-5.8]));
    gl.uniformMatrix4fv(mLoc,false,mat);
    gl.disable(gl.BLEND);gl.uniform1f(wLoc,0);attrs(mesh);gl.drawArrays(gl.TRIANGLES,0,v.length/7);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.uniform1f(wLoc,1);attrs(wire);gl.drawArrays(gl.LINES,0,lines.length/7);gl.depthMask(true);
    if(!reduce.matches)frame=requestAnimationFrame(draw);
  }
  function start(){cancelAnimationFrame(frame);if(visible&&!document.hidden)frame=requestAnimationFrame(draw);}
  panel.addEventListener('pointermove',e=>{if(reduce.matches||e.pointerType==='touch')return;const r=panel.getBoundingClientRect();mx=(e.clientX-r.left)/r.width*2-1;my=(e.clientY-r.top)/r.height*2-1;});
  panel.addEventListener('pointerleave',()=>{mx=0;my=0;});
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;start()},{rootMargin:'100px'}).observe(panel);
  addEventListener('resize',start,{passive:true});document.addEventListener('visibilitychange',start);reduce.addEventListener('change',start);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(frame);panel.style.background='url(assets/hero.webp) 35% center/cover';panel.querySelector('.pointer-hint').textContent='Mountain landscape';});
  start();
})();
