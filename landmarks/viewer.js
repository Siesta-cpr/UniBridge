/* UniBridge: original low-poly architectural miniatures. Units are illustrative, not survey data. */
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const point = (r, a, h, x=0, z=0) => [x+r*Math.cos(a), h, z+r*Math.sin(a)];
  const sub = (a,b) => a.map((v,i)=>v-b[i]);
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const norm = a => { const n=Math.hypot(...a)||1; return a.map(v=>v/n); };
  const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const hex = new Map();
  function rgb(c) {
    if (!hex.has(c)) hex.set(c,[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255));
    return hex.get(c);
  }

  class Mesh {
    constructor() { this.data=[]; }
    // A convex polygon is triangulated for hardware depth testing. A hint fixes the lighting normal.
    face(p,c,hint) {
      let n=norm(cross(sub(p[1],p[0]),sub(p[2],p[0])));
      if (dot(n,hint)<0) n=n.map(v=>-v);
      const light=.70+.30*Math.max(0,dot(n,[-.48,.78,.40]))+.035*Math.max(0,n[1]);
      const color=rgb(c).map(v=>Math.min(1,v*light));
      for(let i=1;i<p.length-1;i++) for(const v of [p[0],p[i],p[i+1]]) this.data.push(...v,...color);
    }
    rings(bottom,top,c,cap=c) {
      const mid=bottom.reduce((r,p)=>[r[0]+p[0]/bottom.length,0,r[2]+p[2]/bottom.length],[0,0,0]);
      for(let i=0;i<bottom.length;i++) {
        const j=(i+1)%bottom.length;
        this.face([bottom[i],bottom[j],top[j],top[i]],c,[bottom[i][0]+bottom[j][0]-2*mid[0],0,bottom[i][2]+bottom[j][2]-2*mid[2]]);
      }
      this.face(top,cap,[0,1,0]);
      this.face(bottom,c,[0,-1,0]);
    }
    box(x,z,w,d,y,h,c,top=c) {
      const ring=v=>[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([a,b])=>[x+a,v,z+b]);
      this.rings(ring(y),ring(y+h),c,top);
    }
    round(x,z,y,h,r0,r1,c,n=20,a=0,cap=c,stretch=1) {
      const ring=(r,k)=>Array.from({length:n},(_,i)=>{const u=a+TAU*i/n;return [x+r*Math.cos(u),k,z+r*stretch*Math.sin(u)];});
      this.rings(ring(r0,y),ring(Math.max(.001,r1),y+h),c,cap);
    }
    ball(x,z,y,rx,ry,rz,c,n=16,bands=9,hemi=false) {
      const start=hemi?0:-Math.PI/2;
      for(let k=0;k<bands;k++) {
        const ring=j=>Array.from({length:n},(_,i)=>{
          const lat=start+(Math.PI/2-start)*j/bands, u=TAU*i/n;
          const r=Math.max(.001,Math.cos(lat));
          return [x+rx*r*Math.cos(u), y+ry*Math.sin(lat), z+rz*r*Math.sin(u)];
        });
        const lo=ring(k),hi=ring(k+1);
        for(let i=0;i<n;i++) {
          const j=(i+1)%n, p=lo[i], q=hi[j];
          this.face([p,lo[j],q,hi[i]],c,[(p[0]+q[0])/2-x,(p[1]+q[1])/2-y,(p[2]+q[2])/2-z]);
        }
      }
    }
    beam(a,b,r,c,n=6) {
      const axis=norm(sub(b,a)),u=norm(cross(axis,Math.abs(axis[1])<.9?[0,1,0]:[1,0,0])),v=cross(axis,u);
      const ring=p=>Array.from({length:n},(_,i)=>p.map((w,k)=>w+r*(Math.cos(i*TAU/n)*u[k]+Math.sin(i*TAU/n)*v[k])));
      const lo=ring(a),hi=ring(b);
      for(let i=0;i<n;i++) {
        const j=(i+1)%n;
        this.face([lo[i],lo[j],hi[j],hi[i]],c,sub(lo[i],a));
      }
      this.face(hi,c,axis); this.face(lo,c,axis.map(v=>-v));
    }
    slab(w,d,ground,edge) {
      const corner=.5;
      const perimeter=[[-w/2+corner,-d/2],[w/2-corner,-d/2],[w/2,-d/2+corner],[w/2,d/2-corner],[w/2-corner,d/2],[-w/2+corner,d/2],[-w/2,d/2-corner],[-w/2,-d/2+corner]];
      const ring=(s,y)=>perimeter.map(([x,z])=>[x*s,y,z*s]);
      this.rings(ring(.95,-.30),ring(1,-.12),edge); this.rings(ring(1,-.12),ring(1,0),edge,ground);
    }
    tree(x,z,s=1,c='#758c67') {
      this.round(x,z,0,.38*s,.05*s,.043*s,'#775f44',6);
      this.ball(x,z,.58*s,.29*s,.39*s,.27*s,c,8,4);
    }
  }

  // Draw flat facade details on each of four vertical sides of a square footprint.
  function facade(m,x,z,side,d) {
    const a=side*Math.PI/2, nx=Math.sin(a),nz=Math.cos(a),rx=nz,rz=-nx;
    const P=(u,y,l=.004)=>[x+nx*(d+l)+rx*u,y,z+nz*(d+l)+rz*u];
    const poly=(points,c,layer)=>m.face(points.map(([u,y])=>P(u,y,layer)),c,[nx,0,nz]);
    const arch=(u,y,w,h,c,l=.007)=>{
      const r=w/2, shoulder=y+h-r, p=[[u-r,y],[u+r,y],[u+r,shoulder]];
      for(let i=1;i<=12;i++) p.push([u+r*Math.cos(Math.PI*i/12),shoulder+r*Math.sin(Math.PI*i/12)]);
      poly(p,c,l);
    };
    return {P,poly,arch};
  }
  function star(m,x,z,h,r) {
    const pts=Array.from({length:10},(_,i)=>[x+Math.sin(i*Math.PI/5)*(i%2?r*.41:r), h+Math.cos(i*Math.PI/5)*(i%2?r*.41:r),z]);
    for(let i=0;i<10;i++) for(const sign of [-1,1]) m.face([[x,h,z+sign*r*.24],pts[i],pts[(i+1)%10]],i%2?'#e1513e':'#ffb35b',[0,0,sign]);
  }
  function kremlin(m) {
    const brick='#bd5946', light='#f4ddba', roof='#557e6a', ink='#343337';
    m.slab(6.6,3.55,'#c7c498','#a99d76');
    m.box(0,.61,6.1,.98,.004,.014,'#dfcdb1');
    [-2.7,-2.14,2.25,2.74].forEach((x,i)=>m.tree(x,-1.05,.72+i%2*.25));
    m.box(0,-.22,6.4,.48,.015,1.14,brick); m.box(0,-.22,6.42,.51,1.02,.09,'#e19771');
    for(let i=-12;i<=12;i++) {
      const x=i*.25;
      // The distinctive swallow-tail merlons, rather than a generic crenellated wall.
      m.box(x,-.22,.19,.40,1.15,.12,brick);
      for(const s of [-1,1]) {
        const a=x+s*.093,b=x+s*.018;
        const face=z=>[[a,1.465,z],[b,1.29,z],[a,1.24,z]];
        m.face(face(-.012),brick,[0,0,1]);m.face(face(-.425),brick,[0,0,-1]);
        m.face([[a,1.465,-.425],[b,1.29,-.425],[b,1.29,-.012],[a,1.465,-.012]],'#e59b75',[0,1,0]);
        m.face([[a,1.24,-.425],[a,1.465,-.425],[a,1.465,-.012],[a,1.24,-.012]],brick,[s,0,0]);
      }
    }
    const x=-.25,z=.02, square=(w,y,h,c)=>m.box(x,z,w,w,y,h,c);
    square(1.40,0,1.91,brick); square(1.49,1.82,.12,light);
    square(1.2,1.93,1.18,brick); square(1.30,2.95,.12,light);
    for(let s=0;s<4;s++) {
      const base=facade(m,x,z,s,.70),f=facade(m,x,z,s,.60);
      base.arch(0,.02,.78,1.25,light);base.arch(0,.02,.62,1.14,ink,.014);
      for(const u of [-.50,0,.50]){
        base.arch(u,1.46,.17,.27,light,.010);base.arch(u,1.47,.10,.19,'#775345',.017);
      }
      for(const u of [-.57,.57]) base.poly([[u-.04,.12],[u+.04,.12],[u+.04,1.39],[u-.04,1.39]],'#d37559',.012);
      for(const u of [-.52,.52]) f.poly([[u-.024,1.99],[u+.024,1.99],[u+.024,2.93],[u-.024,2.93]],light,.009);
      const cy=2.51, radius=.349;
      const disc=(r,c,l)=>f.poly(Array.from({length:36},(_,i)=>[r*Math.cos(TAU*i/36),cy+r*Math.sin(TAU*i/36)]),c,l);
      disc(radius,'#efc465',.012);disc(.294,ink,.018);
      for(let k=0;k<12;k++) {
        const a=TAU*k/12; m.beam(f.P(.234*Math.sin(a),cy+.234*Math.cos(a),.024),f.P(.265*Math.sin(a),cy+.265*Math.cos(a),.024),.011,'#f8e5a0',4);
      }
      m.beam(f.P(0,cy,.027),f.P(-.136,cy+.098,.027),.016,'#ffe7a0',5);
      m.beam(f.P(0,cy,.027),f.P(.113,cy+.198,.027),.013,'#ffe7a0',5);
    }
    square(.91,3.07,.42,brick);
    for(let s=0;s<4;s++) for(const u of [-.22,0,.22]) facade(m,x,z,s,.455).arch(u,3.10,.14,.31,'#454e45');
    square(1.0,3.45,.07,light);
    m.round(x,z,3.52,.98,.65,.115,roof,8,Math.PI/8);
    for(const a of [-1,1]) for(const b of [-1,1]) {
      const X=x+a*.505,Z=z+b*.505;
      m.round(X,Z,3.025,.32,.115,.10,light,8);
      m.round(X,Z,3.345,.34,.15,.012,roof,8);
      m.round(X,Z,3.685,.055,.028,.018,'#eec576',6);
    }
    m.round(x,z,4.50,.27,.12,.02,light,8);m.round(x,z,4.77,.16,.028,.021,'#dfb760',8);star(m,x,z,5.06,.185);
    for(const X of [-2.80,2.80]) {
      m.box(X,-.22,.64,.65,.0,1.35,brick);m.box(X,-.22,.69,.70,1.34,.12,light);
      m.round(X,-.22,1.46,.65,.49,.028,roof,4,Math.PI/4);m.round(X,-.22,2.11,.10,.03,.01,'#e3bf84',6);
    }
  }
  function heaven(m) {
    m.slab(5.5,4.6,'#a4b199','#9a9d83');
    for(const [x,z,s] of [[-2.20,-1.38,.8],[2.12,-1.35,.90],[-1.95,1.5,.62],[2.16,.85,.66]])m.tree(x,z,s,'#627e67');
    const stone='#ece1cb',jade='#366c75', blue='#365d88',gold='#e4b35e',red='#b54f40';
    for(let n=0;n<3;n++) {
      const r=1.81-n*.205,y=n*.195;
      m.round(0,0,y,.19,r,r-.02,stone,36);
      for(let k=0;k<32;k++) if(k%8!==0) {
        const a=TAU*k/32,p=point(r-.065,a,y+.19);
        m.round(p[0],p[2],p[1],.11,.019,.018,'#f5ecdc',5);
      }
    }
    for(let i=0;i<7;i++)m.box(0,1.93-i*.105,.60,.13,i*.08,.085,stone);
    m.round(0,0,.585,.98,1.06,1.06,red,36);
    for(let k=0;k<18;k++){
      const p=point(1.06,TAU*k/18,.585);
      m.round(p[0],p[2],.585,.91,.053,.045,'#cf684c',8);
      const a=TAU*(k+.5)/18, q=point(1.055,a,.72),rx=-Math.sin(a),rz=Math.cos(a);
      const wall=(u,y)=>[q[0]+rx*u,y,q[2]+rz*u];
      m.face([wall(-.095,.84),wall(.095,.84),wall(.095,1.37),wall(-.095,1.37)],'#824c42',[Math.cos(a),0,Math.sin(a)]);
      m.beam(wall(-.075,1.11),wall(.075,1.11),.014,'#df9f70',4);
    }
    for(let n=0;n<3;n++) {
      const r=1.52-n*.30, y=1.53+n*.71;
      if(n) m.round(0,0,y-.37,.40,r*.72,r*.70,red,36);
      m.round(0,0,y-.11,.14,r*.83,r*.94,jade,48);
      m.round(0,0,y+.03,.045,r*1.04,r*1.04,gold,48);
      m.round(0,0,y+.075,.12,r*1.04,r*.80,blue,48);
      m.round(0,0,y+.195,.18,r*.8,r*.59,blue,48);
      m.round(0,0,y+.375,n===2?.32:.12,r*.59,n===2?.07:r*.51,blue,48);
      // Slim radial seams make each broad glazed roof legible from an oblique angle.
      for(let k=0;k<36;k++) {
        const a=TAU*k/36;
        m.beam(point(r*.82,a,y+.18),point(r*1.035,a,y+.08),.009,'#7395a1',4);
      }
    }
    m.round(0,0,3.65,.12,.12,.10,gold,16);m.ball(0,0,3.84,.113,.13,.113,'#f3c86c',14,7);
    m.round(0,0,3.965,.11,.053,.006,gold,12);
  }
  function bayterek(m) {
    m.slab(4.5,4.2,'#b6cba3','#9eab8f');
    m.box(0,0,4.26,.68,.006,.02,'#dfd5ba');m.box(0,0,.67,4.11,.008,.021,'#dfd5ba');
    for(let k=0;k<4;k++)for(const s of [-1,1])m.tree(-1.55+k*1.02,s*1.54,.60,'#769677');
    m.round(0,0,.03,.15,.92,.82,'#e5e1c9',32);m.round(0,0,.18,.13,.72,.56,'#ede7d4',32);
    m.round(0,0,.3,2.66,.25,.19,'#bad0c6',20);
    const layers=[[.31,.53],[1.22,.34],[2.19,.35],[2.92,.48],[3.57,.79],[3.89,.84]];
    const white='#fbf6df';
    for(let k=0;k<16;k++) {
      const a=TAU*k/16;
      for(let j=0;j<layers.length-1;j++){
        const [y,r]=layers[j],[Y,R]=layers[j+1];
        m.beam(point(r,a,y),point(R,a,Y),j>2?.028:.039,white,6);
        for(const s of [-1,1])m.beam(point(r,a,y),point(R,a+s*TAU/16,Y),.017,'#e3e5d6',5);
      }
    }
    for(const [y,r] of layers.slice(1)) {
      for(let k=0;k<16;k++)m.beam(point(r,k*TAU/16,y),point(r,(k+1)*TAU/16,y),.024,white,5);
    }
    m.ball(0,0,3.91,.73,.75,.73,'#f0bd4b',32,16);
    for(let k=0;k<16;k++){
      const a=k*TAU/16;
      m.beam(point(.84,a,3.89),point(.76,a,4.19),.022,white,5);
    }
  }
  function khalifa(m) {
    m.slab(4.85,4.50,'#d7c6a9','#b1a08b');
    m.round(-.61,.55,.005,.014,1.53,1.53,'#79b8ba',32,0,'#79b8ba',.66);
    m.round(.10,-.04,.024,.08,1.19,1.13,'#e9ddc9',12);
    for(const [x,z] of [[-1.6,-1.4],[1.61,-1.20],[1.74,1.13],[-1.83,.20]])m.tree(x,z,.68,'#869777');
    const glass='#91bec9', highlight='#d5e0dc',deep='#72a0b0';
    m.round(0,0,.10,4.35,.336,.195,glass,12);
    for(let i=0;i<12;i++){
      const a=i*TAU/12;
      m.beam(point(.338,a,.13),point(.198,a,4.43),.014,i%3===0?highlight:deep,4);
    }
    for(let f=0;f<3;f++) {
      const a=-.21+f*TAU/3;
      for(let j=0;j<5;j++) {
        const r=.87-j*.145,X=Math.cos(a)*r,Z=Math.sin(a)*r;
        const h=1.04+j*.65+f*.115,rad=.23+(4-j)*.017;
        m.round(X,Z,.104,h,rad,rad*.91,f===1?deep:glass,12,a);
        for(let y=.32;y<h;y+=.30)m.round(X,Z,y,.020,rad*(1-.09*y/h)*1.01,rad*(1-.09*y/h)*1.01,highlight,12,a);
        m.round(X,Z,h+.104,.07,rad*.93,rad*.83,highlight,12,a);
      }
    }
    for(let j=0;j<6;j++){
      const r=.195-j*.023,y=4.14+j*.23;
      m.round(.042*j/6,-.035*j/6,y,.29,r,r*.75,glass,10);
      m.round(.042*j/6,-.035*j/6,y+.23,.034,r*.83,r*.81,highlight,10);
    }
    m.round(.042,-.035,5.51,.60,.057,.020,'#b7bcb8',10);m.round(.042,-.035,6.11,.31,.022,.003,'#b7bcb8',8);
  }
  function saintSava(m) {
    const white='#f3ead7',stone='#d9cfb8',copper='#6c9e8e',window='#45656a',gold='#d9b670';
    m.slab(5.6,4.7,'#b1bd96','#9fa386');
    m.box(0,0,4.86,3.05,.01,.095,stone);m.box(0,0,1.14,4.48,.015,.08,'#ddd1b9');
    for(const [x,z] of [[-2.19,1.36],[-2.2,-1.46],[2.2,1.35],[2.22,-1.42]])m.tree(x,z,.78,'#6e886d');
    m.box(0,0,2.30,2.15,.10,1.18,white);m.box(0,0,1.64,1.65,1.27,.68,white);
    const crown=(x,z,y,s)=>{
      m.beam([x,y,z],[x,y+.46*s,z],.021*s,gold);
      m.beam([x-.13*s,y+.29*s,z],[x+.13*s,y+.29*s,z],.020*s,gold);
    };
    const dome=(x,z,y,r,h,withCross=true)=>{
      m.round(x,z,y,.30*r,r*.91,r*.91,white,24);
      m.round(x,z,y+.30*r,.09,r,r,copper,32);
      m.ball(x,z,y+.30*r+.09,r,h,r,copper,28,8,true);
      if(withCross){ m.round(x,z,y+.30*r+.09+h,.07,.07*r,.034*r,gold,12);crown(x,z,y+.30*r+.16+h,.51+r*.44); }
    };
    // Low apses form the cross plan, with half-domes outside the main drum.
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2, X=Math.sin(a)*.99,Z=Math.cos(a)*.99;
      m.round(X,Z,.1,1.03,.66,.66,white,24);dome(X,Z,1.13,.69,.44,false);
      for(const u of [-.29,0,.29]){
        const b=(i*Math.PI/2)+u/.66, px=X+Math.sin(b)*.664,pz=Z+Math.cos(b)*.664, dx=Math.cos(b),dz=-Math.sin(b);
        const arch=[[-.056,.50],[.056,.50],[.056,.87],[.037,.925],[0,.95],[-.037,.925],[-.056,.87]];
        m.face(arch.map(([v,y])=>[px+dx*v,y,pz+dz*v]),window,[Math.sin(b),0,Math.cos(b)]);
      }
      for(const s of [-1,1]) {
        const bx=X*1.20+s*.39*Math.cos(a),bz=Z*1.20-s*.39*Math.sin(a);
        m.round(bx,bz,.12,1.22,.23,.22,white,16);
      }
    }
    for(const X of [-.91,.91])for(const Z of [-.83,.83]){
      m.round(X,Z,1.14,.36,.33,.31,white,16);dome(X,Z,1.50,.35,.30);
    }
    m.round(0,0,1.90,.62,.80,.79,white,32);
    for(let k=0;k<20;k++){
      const a=k*TAU/20,r=.799,p=point(r,a,2.02),dx=-Math.sin(a),dz=Math.cos(a);
      const frame=[[ -.048,0],[.048,0],[.048,.227],[.035,.267],[0,.283],[-.035,.267],[-.048,.227]];
      m.face(frame.map(([u,h])=>[p[0]+dx*u,2.01+h,p[2]+dz*u]),window,[Math.cos(a),0,Math.sin(a)]);
    }
    dome(0,0,2.50,.91,.78);
    // West portal: three stepped archivolts with contrasting recessed doors.
    m.box(0,1.42,1.31,.49,.10,1.20,white);
    const portal=facade(m,0,1.42,0,.245);
    portal.arch(0,.10,.94,1.10,stone);portal.arch(0,.10,.79,.99,white,.014);portal.arch(0,.10,.66,.89,window,.021);
    for(let i=0;i<3;i++)m.box(0,1.76+i*.12,1.13,.14,.02,.10-i*.025,stone);
  }
  const views={
    russia:[kremlin,.46], china:[heaven,.52], kazakhstan:[bayterek,.61], uae:[khalifa,-.48], serbia:[saintSava,.55]
  };

  const canvas=document.querySelector('#landmark-canvas'), panel=document.querySelector('#landmark'), controls=document.querySelector('#landmark-controls'), mode=document.querySelector('#landmark-mode'), dialog=document.querySelector('#country');
  const poster=document.querySelector('#landmark-poster');
  let gl, program, buffer, vertexCount=0, frame=0, yaw=0, home=0, pitch=.28, active=null, width=0, height=0, bounds, drag=null, ease=null;
  let transform, viewSize;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  function staticView() {
    cancelAnimationFrame(frame); frame=0; ease=null; drag=null;
    canvas.hidden=true; poster.hidden=false; controls.hidden=true; mode.textContent='Миниатюра';
  }
  function shader(type,source) {
    const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error('shader');
    return s;
  }
  function init() {
    gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:true,powerPreference:'low-power'});
    if(!gl) return false;
    const vs=shader(gl.VERTEX_SHADER,`
      attribute vec3 pos; attribute vec3 col; varying vec3 color;
      uniform vec4 axes; uniform vec3 viewport;
      void main() {
        float d=pos.x*axes.y+pos.z*axes.x;
        float x=pos.x*axes.x-pos.z*axes.y;
        float y=pos.y*axes.z-d*axes.w;
        gl_Position=vec4(x*viewport.x,(y-viewport.z)*viewport.y,-(d*axes.z+pos.y*axes.w)*.06,1.);
        color=col;
      }`);
    const fs=shader(gl.FRAGMENT_SHADER,'precision mediump float; varying vec3 color; void main(){gl_FragColor=vec4(color,1.);}');
    program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('program');
    gl.deleteShader(vs);gl.deleteShader(fs);gl.useProgram(program);
    buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    for(const [name,offset] of [['pos',0],['col',12]]) {
      const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,24,offset);
    }
    transform=gl.getUniformLocation(program,'axes');viewSize=gl.getUniformLocation(program,'viewport');
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
    return true;
  }
  function draw() {
    frame=0;
    if(!active||!dialog.open||panel.hidden||canvas.hidden||!gl||gl.isContextLost())return;
    if(ease) {
      const t=Math.min(1,(performance.now()-ease.start)/330);
      yaw=ease.from+(ease.to-ease.from)*(1-(1-t)**3);
      if(t>=1)ease=null;
    }
    const rect=canvas.getBoundingClientRect();
    const dpr=Math.min(window.devicePixelRatio||1,2);
    const w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));
    if(w!==width||h!==height||canvas.width!==w||canvas.height!==h) { canvas.width=width=w;canvas.height=height=h; }
    gl.viewport(0,0,w,h); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const cos=Math.cos(pitch),sin=Math.sin(pitch);
    // Fit a rotational envelope so the miniature stays framed at every angle and aspect ratio.
    let top=-Infinity,bottom=Infinity;
    for(const [r,y] of bounds.samples){top=Math.max(top,y*cos+r*sin);bottom=Math.min(bottom,y*cos-r*sin);}
    const s=Math.min((w/h)*1.78/(bounds.r*2),1.85/(top-bottom));
    gl.uniform4f(transform,Math.cos(yaw),Math.sin(yaw),cos,sin);
    gl.uniform3f(viewSize,s*h/w,s,(top+bottom)/2);
    gl.drawArrays(gl.TRIANGLES,0,vertexCount);
    if(ease) frame=requestAnimationFrame(draw);
  }
  function invalidate(){if(!frame)frame=requestAnimationFrame(draw);}
  function open(id) {
    active=id;staticView();
    if(!views[id]||!dialog.open||panel.hidden)return;
    try {
      if((!gl||!program)&&!init())return;
      if(gl.isContextLost())return;
      const mesh=new Mesh();views[id][0](mesh);
      const data=new Float32Array(mesh.data);
      vertexCount=data.length/6;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
      // A few vertical slices bound everything, without scanning the mesh again on each drag.
      const bins=new Map();let radius=0;
      for(let i=0;i<data.length;i+=6) {
        const y=data[i+1],r=Math.hypot(data[i],data[i+2]),key=Math.round(y*20);
        radius=Math.max(radius,r);const b=bins.get(key)||[0,Infinity,-Infinity];
        b[0]=Math.max(b[0],r);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],y);bins.set(key,b);
      }
      bounds={r:radius,samples:[...bins.values()].flatMap(([r,min,max])=>[[r,min],[r,max]])};
      home=views[id][1];yaw=home;pitch=.28;
      poster.hidden=true;canvas.hidden=false;controls.hidden=false;mode.textContent='3D · 360°';
      draw();
    } catch { staticView(); }
  }
  function turn(delta) {
    if(!active||canvas.hidden)return;
    const target=delta===0?home:(ease?.to??yaw)+delta;
    if(delta===0)pitch=.28;
    if(reduced.matches){ease=null;yaw=target;}else ease={from:yaw,to:target,start:performance.now()};
    invalidate();
  }
  document.querySelector('#landmark-left').addEventListener('click',()=>turn(-Math.PI/6));
  document.querySelector('#landmark-right').addEventListener('click',()=>turn(Math.PI/6));
  document.querySelector('#landmark-reset').addEventListener('click',()=>turn(0));
  canvas.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;
    e.preventDefault();turn(e.key==='Home'?0:e.key==='ArrowLeft'?-Math.PI/6:Math.PI/6);
  });
  const pointerEnd=e=>{if(drag?.id===e.pointerId)drag=null;};
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    ease=null;drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    yaw=drag.yaw+(e.clientX-drag.x)*.012;
    // Touch keeps vertical scrolling native; mouse also adjusts camera elevation.
    if(e.pointerType==='mouse')pitch=Math.max(.12,Math.min(.62,drag.pitch+(e.clientY-drag.y)*.005));
    invalidate();
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,pointerEnd);
  reduced.addEventListener?.('change',()=>{if(reduced.matches&&ease){yaw=ease.to;ease=null;invalidate();}});
  if('ResizeObserver' in window)new ResizeObserver(invalidate).observe(canvas);
  else window.addEventListener('resize',invalidate);
  dialog.addEventListener('close',()=>{if(!dialog.open){active=null;staticView();}});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();program=buffer=null;staticView();});
  canvas.addEventListener('webglcontextrestored',()=>{gl=null;if(active&&dialog.open)open(active);});
  window.UniBridgeLandmarks={open};
})();
