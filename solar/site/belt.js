// Flight through the main belt. Lengths below are in projected pixels at
// one second's distance from the camera. z therefore decreases by 1 per second.
(() => {
  'use strict'
  const {sin, cos, sqrt, abs, min, max, floor, ceil, PI} = Math
  const sat = x => x < 0 ? 0 : x > 1 ? 1 : x
  function smooth(a,b,x) { const t=sat((x-a)/(b-a)); return t*t*(3-2*t) }
  function random(seed) {
    return () => (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  }
  const rng=random(319642)
  const gaussian=()=>rng()+rng()+rng()-1.5
  const tau=PI*2
  const canvas=(w,h=w)=>{
    const el=document.createElement('canvas')
    el.width=w; el.height=h
    return el
  }

  // Continuous solid noise in object space, including across cube edges.
  const noise=new Float32Array(32768)
  for(let i=0;i<noise.length;i++) noise[i]=rng()*2-1
  function N(x,y,z) {
    let a=floor(x), b=floor(y), c=floor(z)
    x-=a; y-=b; z-=c
    x*=x*(3-2*x); y*=y*(3-2*y); z*=z*(3-2*z)
    const d=(a+1)&31, e=((b+1)&31)<<5, f=((c+1)&31)<<10
    a&=31; b=(b&31)<<5; c=(c&31)<<10
    return (1-z)*((1-y)*((1-x)*noise[a+b+c]+x*noise[d+b+c])+y*((1-x)*noise[a+e+c]+x*noise[d+e+c]))+
      z*((1-y)*((1-x)*noise[a+b+f]+x*noise[d+b+f])+y*((1-x)*noise[a+e+f]+x*noise[d+e+f]))
  }

  // A displaced cube-sphere with a wide range of impact basins and
  // weathered, broken ridges. Each face has its own albedo/normal map.
  function *asteroid(seed, n, step) {
    const rand=random(seed)
    const grid=n/step+1, stride=n+3, area=stride*stride
    const meshSize=grid*grid
    const xyz=new Float32Array(meshSize*6*3)
    const maps=new Float32Array(area*6*4)
    const surface=new Float32Array(area*4)
    const impacts=[]
    for(let i=0;i<n;i++){
      const phi=tau*rand(), z=rand()*2-1, r=sqrt(1-z*z)
      const radius=i<3?.17+rand()*.18:.024+.155*rand()**3
      impacts.push([cos(phi)*r,sin(phi)*r,z,radius,rand()*.16+.27])
    }
    const ox=rand()*22, oy=rand()*22, oz=rand()*22
    const sy=.59+rand()*.36, sz=.66+rand()*.33, shear=rand()*.46-.23
    for(let face=0;face<6;face++){
      // Orient each grid so that increasing U cross increasing V is outward.
      const axis=face>>1, sign=face%2 ? -1:1
      for(let j=0,k=0;j<stride;j++){
        const v=sign*(2*(j-1)/n-1)
        for(let i=0;i<stride;i++,k+=4) {
          const u=2*(i-1)/n-1
          const t=1/sqrt(1+u*u+v*v)
          surface[k]=(axis===0?sign:axis===1?v:u)*t
          surface[k+1]=(axis===1?sign:axis===2?v:u)*t
          surface[k+2]=(axis===2?sign:axis===0?v:u)*t
          surface[k+3]=0
        }
      }
      // Project craters only into the faces they can affect.
      for(const [x,y,z,r,depth] of impacts){
        const side=sign*(axis===0?x:axis===1?y:z)
        if(side<.54-r)continue
        const u=(1+(axis===0?y:axis===1?z:x)/side)*n/2+1
        const v=(1+sign*(axis===0?z:axis===1?x:y)/side)*n/2+1
        const span=1.65*n*r
        const i0=max(0,floor(u-span)), i1=min(stride,ceil(u+span))
        const j0=max(0,floor(v-span)), j1=min(stride,ceil(v+span))
        for(let j=j0;j<j1;j++) for(let i=i0;i<i1;i++){
          const k=(i+j*stride)*4
          const d=2*(1-surface[k]*x-surface[k+1]*y-surface[k+2]*z)/(r*r)
          if(d>=1.5)continue
          const bowl=max(0,1-d*1.22), lip=max(0,1-abs(d-.84)*1.65)
          surface[k+3]+=r*(lip*lip*.103-depth*bowl*bowl)
        }
      }
      for(let k=0;k<area*4;k+=4){
        const x=surface[k],y=surface[k+1],z=surface[k+2]
        const a=N(ox+x*1.64,oy+y*1.64,oz+z*1.64)
        const b=N(ox+x*3.82,oy+y*3.82,oz+z*3.82)
        const c=N(ox+x*8.3,oy+y*8.3,oz+z*8.3)
        const d=N(ox+x*18,oy+y*18,oz+z*18)
        const e=N(ox+x*41,oy+y*41,oz+z*41)
        const f=N(ox+x*87,oy+y*87,oz+z*87)
        const fissure=1-sat(12*abs(b*.8+c*.25+d*.135+e*.09))
        const grit=d*.022+e*.013+f*.007
        const r=.989+.275*a+.10*b+.045*c+grit-.026*fissure+surface[k+3]
        const tint=.83+.10*a+.095*b+.11*c+.16*d+.17*e+.17*f-.23*fissure+surface[k+3]*1.55
        surface[k]=(x+shear*y)*r; surface[k+1]=y*r*sy; surface[k+2]=z*r*sz
        surface[k+3]=max(.14,tint)
      }
      for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
        const k=((j+1)*stride+i+1)*4, s=4*stride
        const ux=surface[k+4]-surface[k-4],uy=surface[k+5]-surface[k-3],uz=surface[k+6]-surface[k-2]
        const vx=surface[k+s]-surface[k-s],vy=surface[k+s+1]-surface[k-s+1],vz=surface[k+s+2]-surface[k-s+2]
        const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
        const m=1/sqrt(x*x+y*y+z*z+1e-20), q=k+face*area*4
        maps[q]=x*m;maps[q+1]=y*m;maps[q+2]=z*m;maps[q+3]=surface[k+3]
        if(!(i%step||j%step)){
          const p=3*(face*meshSize+(i+j*grid)/step)
          xyz[p]=surface[k];xyz[p+1]=surface[k+1];xyz[p+2]=surface[k+2]
        }
      }
      if(face<5)yield
    }
    return {xyz,maps,grid,step,stride,area,verts:new Float32Array(xyz.length)}
  }

  const buffers=new Map()
  function target(n){
    if(!buffers.has(n)) {
      const el=canvas(n), g=el.getContext('2d')
      const frame=g.createImageData(n,n)
      buffers.set(n,{el,g,frame,z:new Float32Array(n*n),rgba:frame.data})
    }
    return buffers.get(n)
  }

  // The closest boulders are rendered afresh as they tumble. Project a
  // triangle mesh into a depth buffer, and shade with the finer surface map.
  const lx=-.818, ly=-.554, lz=.156
  function sample(map,k,stride,x,y) {
    const m=k+stride*4
    return (map[k]*(1-x)+map[k+4]*x)*(1-y)+(map[m]*(1-x)+map[m+4]*x)*y
  }
  function render(model, pitch, yaw, roll, n, x=0, y=0, width=96) {
    const {grid,step,stride,area,xyz,verts,maps}=model
    const {el,g,frame,rgba,z}=target(n)
    rgba.fill(0); z.fill(-1e4)
    const ax=sin(pitch),bx=cos(pitch),ay=sin(yaw),by=cos(yaw),az=sin(roll),bz=cos(roll)
    const xx=by*bz,xy=ax*ay*bz-bx*az,xz=bx*ay*bz+ax*az
    const yx=by*az,yy=ax*ay*az+bx*bz,yz=bx*ay*az-ax*bz
    const zx=-ay,zy=ax*by,zz=bx*by
    const sunX=lx*xx+ly*yx+lz*zx,sunY=lx*xy+ly*yy+lz*zy,sunZ=lx*xz+ly*yz+lz*zz
    const scale=n*.35, mid=n*.5
    // Skip the cropped parts of a rock during a near miss.
    const left=max(0,floor(mid-(962+x)*n/width))
    const right=min(n-1,ceil(mid+(962-x)*n/width))
    const top=max(0,floor(mid-(542+y)*n/width))
    const bottom=min(n-1,ceil(mid+(542-y)*n/width))
    for(let p=0;p<xyz.length;p+=3){
      const x=xyz[p],y=xyz[p+1],d=xyz[p+2]
      verts[p]=mid+scale*(x*xx+y*xy+d*xz)
      verts[p+1]=mid+scale*(x*yx+y*yy+d*yz)
      verts[p+2]=scale*(x*zx+y*zy+d*zz)
    }
    const skip=n<=128&&step===8 ? 2:1
    for(let face=0;face<6;face++)for(let row=0;row<grid-1;row+=skip)for(let col=0;col<grid-1;col+=skip){
      for(let h=0;h<2;h++) {
        const p=3*(face*grid*grid+(row+h*skip)*grid+col+h*skip)
        const b=p+(h?-3:3)*skip,c=p+(h?-3:3)*grid*skip
        const x0=verts[p],y0=verts[p+1],z0=verts[p+2]
        const ux=verts[b]-x0,uy=verts[b+1]-y0,uz=verts[b+2]-z0
        const vx=verts[c]-x0,vy=verts[c+1]-y0,vz=verts[c+2]-z0
        const det=ux*vy-uy*vx
        if(det<=.00001)continue
        const xx0=max(left,ceil(x0+min(0,ux,vx))),xx1=min(right,floor(x0+max(0,ux,vx)))
        const yy0=max(top,ceil(y0+min(0,uy,vy))),yy1=min(bottom,floor(y0+max(0,uy,vy)))
        if(xx0>xx1||yy0>yy1)continue
        const dx=vy/det,dy=-vx/det,ex=-uy/det,ey=ux/det
        const m=step*skip*(h?-1:1)
        const base=(face*area+((row+h*skip)*step+1)*stride+(col+h*skip)*step+1)
        for(let j=yy0;j<=yy1;j++){
          let u=dx*(xx0-x0)+dy*(j-y0),v=ex*(xx0-x0)+ey*(j-y0)
          for(let i=xx0,idx=j*n+i;i<=xx1;i++,idx++,u+=dx,v+=ex){
            if(u<-.00001||v<-.00001||u+v>1.00001)continue
            const depth=z0+uz*u+vz*v
            if(depth<=z[idx])continue
            z[idx]=depth
            let nx,ny,nz,albedo
            if(n>=320){
              const a=u*m,b=v*m,p=floor(a),q=floor(b),k=(base+p+q*stride)*4
              nx=sample(maps,k,stride,a-p,b-q)
              ny=sample(maps,k+1,stride,a-p,b-q)
              nz=sample(maps,k+2,stride,a-p,b-q)
              albedo=sample(maps,k+3,stride,a-p,b-q)
            }else{
              const k=(base+floor(u*m+.5)+floor(v*m+.5)*stride)*4
              nx=maps[k];ny=maps[k+1];nz=maps[k+2];albedo=maps[k+3]
            }
            const sun=sunX*nx+sunY*ny+sunZ*nz
            const rim=1-sat(nx*zx+ny*zy+nz*zz)
            const hot=sat(((i-mid)*lx+(j-mid)*ly+depth*lz)/scale+.41)
            const light=albedo*max(0,sun)*(116+178*hot+54*rim)*sat(hot*3.8)
            const fill=albedo*(7+11*max(0,-sun)+rim*rim*16)
            const o=idx*4
            rgba[o]=light+fill*.69;rgba[o+1]=light*.84+fill*.88;rgba[o+2]=light*.68+fill*1.21
            rgba[o+3]=255
          }
        }
      }
    }
    g.putImageData(frame,0,0)
    return el
  }

  const tiles=[], heroes=[], builders=[]
  function makeRock(i,oneFace=false){
    if(heroes[i])return heroes[i]
    if(!builders[i])builders[i]=asteroid(2649+325*i,144,8)
    do {
      const next=builders[i].next()
      if(next.done)heroes[i]=next.value
    }while(!oneFace && !heroes[i])
    return heroes[i]
  }
  function sprite(i) {
    if(!tiles[i]){
      const rand=random(1295+i*98791)
      const build=asteroid(6470+i*7231,32,2)
      let next=build.next()
      while(!next.done)next=build.next()
      let image=render(next.value,rand()*tau,rand()*tau,rand()*tau,96)
      tiles[i]=[96,48,24,12,6].map(width=>{
        const el=canvas(width)
        el.getContext('2d').drawImage(image,0,0,width,width)
        image=el
        return el
      })
    }
    return tiles[i]
  }

  // Orbits form an inclined sheet passing through both sides of the frame.
  const rocks=[], dust=[]
  function piece(time,x,y,r,hero) {
    return {time,x,y,r,hero,idx:floor(rng()*24),p:tau*rng(),q:tau*rng(),s:tau*rng(),
      spin:.24+rng()*.43,bright:.58+rng()*.42}
  }
  for(let i=0;i<5600;i++){
    const time=34.95+gaussian()*2.15
    const x=(rng()*2-1)*1710
    const y=-.247*x+gaussian()*(120+480*rng())
    dust.push({time,x,y,bright:floor(rng()*5)})
  }
  for(let i=0;i<1190;i++){
    const time=35.12+gaussian()*2.03
    const x=(rng()*2-1)*1530
    const y=-.247*x+gaussian()*(120+410*rng())
    const r=1.02+rng()**4*12.7
    if(x*x+y*y>r*r*37)rocks.push(piece(time,x,y,r))
  }
  for(let i=0;i<70;i++){
    const time=35.13+gaussian()*1.8
    const x=(rng()*2-1)*1190, y=-.28*x+gaussian()*415
    const r=13+rng()*23
    if(x*x+y*y>r*r*72)rocks.push(piece(time,x,y,r))
  }
  const flights=[
    [34.15,-527,127,73],[34.54,350,-106,102],[34.98,-292,-71,87],
    [35.39,191,188,67],[35.83,340,-139,65],[36.20,-610,105,78]
  ]
  // Warm one stone face or sprite between animation frames. Direct seeks
  // finish any remaining work synchronously to keep every frame repeatable.
  let preload=0
  function warm(){
    if(preload<24)sprite(preload++)
    else if(makeRock(preload-24,true))preload++
    if(preload<24+flights.length){
      if(window.requestIdleCallback)window.requestIdleCallback(warm,{timeout:240})
      else setTimeout(warm,90)
    }
  }
  setTimeout(warm,240)
  flights.forEach((f,i)=>rocks.push(piece(...f,i)))
  rocks.sort((a,b)=>b.time-a.time)
  const haze=['#6880ad','#8a92a6','#b2bac6','#ffd8a3','#efe4db']
  function stream(ctx,t,fade) {
    for(let group=0;group<haze.length;group++) {
      ctx.beginPath()
      for(const d of dust){
        if(d.bright!==group)continue
        const z=d.time-t
        if(z<.04||z>3.45)continue
        const x=d.x/z,y=d.y/z
        if(abs(x)>1000||abs(y)>580)continue
        const length=min(.085,.008/z)
        ctx.moveTo(960+x,540+y);ctx.lineTo(960+x*(1-length),540+y*(1-length))
      }
      ctx.lineWidth=.72+.16*group
      ctx.strokeStyle=haze[group]
      ctx.globalAlpha=fade*(.15+.027*group)
      ctx.stroke()
    }
  }
  window.drawBelt=(ctx,time)=>{
    const fade=smooth(32.25,33.46,time)*(1-smooth(35.46,37.13,time))
    if(!fade)return
    ctx.save()
    const base=ctx.globalAlpha*fade
    const resolution=min(1,ctx.canvas.width/1920)
    stream(ctx,time,base)
    for(const o of rocks){
      const z=o.time-time
      if(z<=0||z>4.23)continue
      const x=o.x/z, y=o.y/z, radius=o.r/z
      if(abs(x)>965+radius*1.4||abs(y)>545+radius*1.4)continue
      let alpha=base*(1-smooth(1.3,4.22,z))
      alpha*=1-smooth(-350,-45,x)*smooth(35.48,36.55,time)
      if(alpha<.003)continue
      const w=radius/.35
      const pixels=w*resolution
      if(o.hero!==undefined){
        const i=o.hero
        const size=pixels<148?128:pixels<260?208:pixels<396?320:pixels<550?448:576
        const angle=(time-34.6)*o.spin
        const el=render(makeRock(i),o.p+angle*.68,o.q+angle,o.s-angle*.47,size,x,y,w)
        ctx.globalAlpha=alpha
        ctx.drawImage(el,960+x-w*.5,540+y-w*.5,w,w)
      }else{
        ctx.globalAlpha=alpha*o.bright
        const level=pixels<6?4:pixels<12?3:pixels<24?2:pixels<48?1:0
        ctx.drawImage(sprite(o.idx)[level],960+x-w*.5,540+y-w*.5,w,w)
      }
    }
    ctx.restore()
  }
})()
