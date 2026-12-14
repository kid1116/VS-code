// The viewing ray is parallel to +Z toward the observer in the local camera
// frame of each sphere. All distances below are in units of its equator radius.
const Worlds = (() => {
  const names = ['sun','mercury','venus','earth','moon','mars','jupiter','saturn','uranus','neptune'];
  const tint = [[1,.32,.04],[.84,.83,.79],[1,.63,.21],[.16,.57,1],[.9,.86,.83],[1,.43,.21],[1,.74,.53],[1,.8,.54],[.35,.98,1],[.21,.51,1]];
  const haze = [1,.02,.65,1,.01,.34,.55,.51,.65,.81];
  const palette = [[1,1,1],[1.39,1.28,1.21],[1.31,1.07,.85],[1.14,1.14,1.13],[1.21,1.21,1.23],[1.17,1.13,1.07],[1.12,1.04,.97],[1.21,1.13,1.03],[.96,1.1,1.14],[.85,1.01,1.36]];
  const vs = `#version 300 es
  uniform vec4 box;
  uniform vec2 screen;
  out vec2 pos;
  void main(){
    vec2 v = vec2(gl_VertexID==1?2.0:0.0,gl_VertexID==2?2.0:0.0);
    vec2 point=box.xy+box.zw*v;
    pos=point;
    gl_Position=vec4(point/screen*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
  }`;
  const fs = `#version 300 es
  precision highp float;
  uniform sampler2D surface,clouds,litSide,rings;
  uniform int id;
  uniform vec3 lamp,center,air,color;
  uniform vec4 rot;
  uniform vec2 anim;
  uniform float strength, opacity, px;
  in vec2 pos;
  out vec4 dst;
  const float PI=3.141592654;
  // Analytic intersection with the equatorial ring plane. Also used for
  // tracing the light in reverse to project its shadow onto the cloud tops.
  vec4 band(float r){
    float zone=(r-1.15)/1.15;
    if(zone<=0.0||zone>=1.0) return vec4(0.);
    vec4 line=textureLod(rings,vec2(zone,.5),0.);
    line.rgb=mix(line.rgb,vec3(line.r*1.09,line.r*.98,line.r*.81),.59);
    line.rgb=pow(line.rgb,vec3(.78))*1.45;
    line.a=min(1.,line.a*1.29);
    return line;
  }
  vec3 world(vec3 v){return vec3(v.x,v.y*rot.z+v.z*rot.w,v.z*rot.z-v.y*rot.w);}
  vec2 coords(vec3 n){
    return vec2(.5+atan(n.x,n.z)/(2.*PI)+anim.x,.5-asin(clamp(n.y,-1.,1.))/PI);
  }
  void main(){
    vec2 q=(pos-center.xy)/center.z; q.y=-q.y;
    q=mat2(rot.x,-rot.y,rot.y,rot.x)*q;
    vec3 l=normalize(vec3(mat2(rot.x,-rot.y,rot.y,rot.x)*lamp.xy,lamp.z));
    float rho=length(q), fade=px/center.z;
    float ff=1.-smoothstep(1.-fade*.67,1.+fade*.67,rho);
    vec3 n=vec3(q,sqrt(max(0.,1.-dot(q,q))));
    float cosine=dot(l,n);
    float sunlit=clamp(cosine*.83+.22,0.,1.);
    vec4 overlay=vec4(0.);
    if (id==7) {
      float along=-q.y*rot.z/rot.w;
      float d=length(vec3(q,along));
      if(d>1.15&&d<2.3&&(rho>1.||along>n.z)){
        vec3 p=vec3(q,along);
        float sdot=dot(p,l);
        float dist=length(p-min(sdot,0.)*l);
        vec4 ring=band(d);
        float shade=mix(.12,1.,smoothstep(.94,1.015,dist));
        ring.rgb*=shade*mix(.87,1.08,smoothstep(.0,1.2,along));
        if(rho>1.){dst=vec4(ring.rgb,ring.a*opacity);return;}
        overlay=ring;
      }
    }
    if(id==0){
      if(rho<1.0+fade){
        vec2 uv=coords(world(n));
        vec3 col=textureLod(surface,uv,0.).rgb;
        float fine=textureLod(surface,vec2(uv.x*2.6+anim.y*.005,uv.y*2.6),0.).g;
        float flame=col.g+.17*fine;
        vec3 fire=vec3(1.1, .146+.91*flame,.035+pow(flame,3.)*.67);
        fire*=.83+.23*n.z;
        fire+=vec3(.42,.32,.04)*pow(rho,18.);
        dst=vec4(fire,opacity);return;
      }
      float delta=rho-1.;
      vec2 uv=vec2(atan(q.x,q.y)/6.2831853+.5,delta*.7+anim.y*.018);
      float plumes=textureLod(surface,uv,0.).g;
      plumes=.47*plumes+.42*textureLod(surface,uv*vec2(3.67,1.)+plumes*.09,0.).g;
      float halo=exp(-delta*(16.-plumes*12.))*(.12+pow(plumes,3.)*5.0);
      halo+=exp(-delta*56.)*.7;
      dst=vec4(1.,.22+.54*exp(-delta*34.),.015,clamp(halo,0.,1.)*opacity);
      return;
    }
    if(ff<.001){
      float rim=exp((1.-rho)*107.)+.16*exp((1.-rho)*22.);
      dst=vec4(air,rim*opacity*strength*sunlit*.84);return;
    }
    vec3 normal=world(n);
    vec2 uv=coords(normal);
    float lod=max(0.,log2(340.*px/center.z));
    vec3 raw=textureLod(surface,uv,lod).rgb;
    vec3 paint=raw*color;
    float mask=smoothstep(-.09,.16,cosine);
    float light=pow(max(0.,cosine),.53);
    vec3 bounce=vec3(.009,.012,.024);
    // Small-scale albedo relief on cratered rock.
    if(id==1 || id==4 || id==5){
      float h=textureLod(surface,uv-vec2(.00078,-.00068),lod).r;
      paint*=clamp(1.+(raw.r-h)*1.79,.57,1.5);
      paint=(paint-.44)*1.12+.44;
    }
    if(id==6||id==7){
      float lum=dot(paint,vec3(.27,.59,.14));
      paint=mix(vec3(lum),paint,1.23);
      paint=(paint-.55)*(id==7?1.32:1.19)+.55;
    }
    if(id==8||id==9){
      float banding=sin(109.*normal.y+2.*sin(normal.y*30.))+.4*sin(257.*normal.y);
      paint*=1.+banding*.011;
    }
    vec3 night=vec3(0.);
    if(id==3){
      float sea=smoothstep(.04,.18,raw.b-raw.r);
      paint=mix(paint,vec3(.014,.13,.3)+raw*vec3(.26,.42,.77),sea);
      float shadow=textureLod(clouds,uv+vec2(.005*anim.y-.011,.005),lod).r;
      float vapor=textureLod(clouds,uv+vec2(.005*anim.y,0.),lod).r;
      paint*=1.-shadow*.28;
      float spec=pow(max(0.,dot(n,normalize(l+vec3(0.,0.,1.)))),86.);
      paint+=sea*spec*vec3(.94,.93,.76);
      paint=mix(paint,vec3(1.23,1.25,1.3),smoothstep(.07,.92,vapor)*.96);
      vec3 glow=textureLod(litSide,uv,lod).rgb;
      night=glow*vec3(1.85,1.53,1.21)*(1.-mask)*(1.-.63*vapor);
    }
    if(id==7) {
      vec3 star=world(l);
      float dist=-normal.y/star.y;
      if(dist>0.){
        float r=length(normal+star*dist);
        float limb=band(r).a;
        light*=1.-limb*.66;
      }
    }
    vec3 rgb=paint*(light*.96+.066*mask+.031)+night+bounce;
    float fr=pow(max(0.,1.-n.z),2.7);
    float haze=fr*sunlit;
    rgb+=strength*air*(.84*haze+.083*(1.-n.z)*mask);
    rgb+=vec3(.09,.13,.25)*fr*(1.-sunlit)*.27;
    if(id==3)rgb+=vec3(.16,.54,.95)*pow(1.-n.z,5.)*sunlit;
    dst=vec4(mix(max(vec3(.0),rgb),overlay.rgb,overlay.a),max(ff,overlay.a)*opacity);
  }`;
  let gl,board,program,u={},textures=[],maps,failover=false,scale;
  function start(images){
    maps=images;
    board=document.createElement('canvas');
    gl=board.getContext('webgl2',{antialias:false,alpha:true,preserveDrawingBuffer:true,depth:false});
    if(!gl){failover=true;return}
    function compile(src,shader){
      const s=gl.createShader(shader);gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;
    }
    program=gl.createProgram();gl.attachShader(program,compile(vs,gl.VERTEX_SHADER));gl.attachShader(program,compile(fs,gl.FRAGMENT_SHADER));
    gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
    for(const key of 'box screen center lamp id rot anim air color opacity strength px surface clouds litSide rings'.split(' '))u[key]=gl.getUniformLocation(program,key);
    for(const [i,key] of [...names,'clouds','night','ring'].entries()){
      const tex=gl.createTexture();textures.push(tex);
      gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,images[key]);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    for(const [i,k] of ['surface','clouds','litSide','rings'].entries()){
      gl.uniform1i(u[k],i);
      if(i) {gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,textures[9+i]);}
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    board.addEventListener('webglcontextlost',ev=>{ev.preventDefault();failover=true});
  }
  let context;
  function begin(c){
    context=c;scale=c.canvas.width/1920;
    if(failover)return;
    if(board.width!==c.canvas.width||board.height!==c.canvas.height){
      board.width=c.canvas.width;board.height=c.canvas.height;
      gl.viewport(0,0,board.width,board.height);
    }
    gl.disable(gl.SCISSOR_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.SCISSOR_TEST);
    gl.uniform2f(u.screen,1920,1080);gl.uniform1f(u.px,1/scale);
  }
  function add(p){
    const {id,x,y,r,tilt=0,open=.37,light=[-.79,.43,.3],spin=0,t=0,alpha=1}=p;
    if(r<.32||alpha<.003)return;
    const pad=r*(id===7?2.32:id===0?1.66:1.17)+3;
    const left=Math.max(0,x-pad),right=Math.min(1920,x+pad),top=Math.max(0,y-pad),end=Math.min(1080,y+pad);
    if(left>=right||top>=end)return;
    if(failover){cpu(p,left,top,right,end);return}
    gl.bindTexture(gl.TEXTURE_2D,textures[id]);
    gl.uniform4f(u.box,left,top,right-left,end-top);
    gl.scissor(Math.floor(left*scale),Math.floor((1080-end)*scale),Math.ceil((right-left)*scale),Math.ceil((end-top)*scale));
    gl.uniform3f(u.center,x,y,r);gl.uniform1i(u.id,id);
    gl.uniform3fv(u.lamp,light);gl.uniform3fv(u.color,palette[id]);gl.uniform3fv(u.air,tint[id]);
    gl.uniform4f(u.rot,Math.cos(tilt),Math.sin(tilt),Math.cos(open),Math.sin(open));
    gl.uniform2f(u.anim,spin,t);gl.uniform1f(u.strength,haze[id]);gl.uniform1f(u.opacity,alpha);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  function end(){
    if(!failover)context.drawImage(board,0,0,1920,1080);
  }
  const cache={};
  function pixels(name){
    if(cache[name])return cache[name];
    const canvas=document.createElement('canvas');
    canvas.width=1024;canvas.height=512;const c=canvas.getContext('2d');
    c.drawImage(maps[name],0,0,1024,512);
    return cache[name]=c.getImageData(0,0,1024,512).data;
  }
  // CPU fallback on devices with WebGL disabled.
  function cpu(p,left,top,right,end){
    const {id,x,y,r,tilt=0,open=.37,light=[-.79,.43,.3],spin=0,t=0,alpha=1}=p;
    const f=Math.min(scale,550/Math.max(right-left,end-top)),w=Math.ceil((right-left)*f),h=Math.ceil((end-top)*f);
    const out=document.createElement('canvas');out.width=w;out.height=h;
    const c=out.getContext('2d'),im=c.createImageData(w,h),dst=im.data;
    const tex=pixels(names[id]),ring=id===7&&pixels('ring'),cloud=id===3&&pixels('clouds'),cities=id===3&&pixels('night');
    const co=Math.cos(tilt),si=Math.sin(tilt),a=Math.cos(open),b=Math.sin(open);
    const [lx,ly,lz]=light,bright=Math.hypot(...light);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const k=(i+j*w)*4,dx=(left+i/f-x)/r,dy=(y-top-j/f)/r,d=dx*dx+dy*dy;
      const xx=dx*co+dy*si,yy=dy*co-dx*si,z=Math.sqrt(Math.max(0,1-d));
      if(ring){
        const dist=Math.sqrt(xx*xx+yy*yy/(b*b)),s=4*((dist-1.15)/1.15*1024|0);
        if(dist>1.15&&dist<2.3&&(d>1||-yy*a/b>z)){
          for(let m=0;m<4;m++)dst[k+m]=ring[s+m]*1.5;continue;
        }
      }
      if(d>1)continue;
      const u=(.5+spin+Math.atan2(xx,z*a-yy*b)/(2*Math.PI)+40)*1024|0;
      const v=Math.max(0,Math.min(511,(.5-Math.asin(yy*a+z*b)/Math.PI)*512|0));
      const ix=4*((u&1023)+v*1024),s=(dx*lx+dy*ly+z*lz)/bright,fade=Math.sqrt(Math.max(0,s))+.045;
      for(let m=0;m<3;m++){
        let d0=tex[ix+m];
        if(cloud)d0=d0+(260-d0)*Math.min(1,cloud[ix]/200);
        dst[k+m]=id===0?d0:d0*palette[id][m]*fade+4+(cities&&s<0?cities[ix+m]:0)+tint[id][m]*haze[id]*(1-z)**3*180;
      }
      dst[k+3]=255;
    }
    c.putImageData(im,0,0);context.save();context.globalAlpha=alpha;context.drawImage(out,left,top,w/f,h/f);context.restore();
  }
  return {start,begin,add,end,names,tint,get accelerated(){return !failover}};
})();
