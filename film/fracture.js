// The fracture pattern lives in painting coordinates. Both halves of a cut
// and the hairline that precedes it share the very same torn edge.
window.createFracture = function createFracture() {
  const W = 1920, H = 1080, X = 960, Y = 550, focal = 1510
  const { sin, cos, hypot, PI, exp } = Math
  let seed = 0x5678b8
  const rand = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
  const between = (a, b) => a + (b - a) * rand()
  const sign = () => rand() < .5 ? -1 : 1
  const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)

  // Each spoke runs all the way to the edge, including the four corners.
  const border = []
  function side(x, y, dx, dy, n) {
    for (let i = 0; i < n; i++) {
      const f = (i + (i ? between(-.31, .31) : 0)) / n
      border.push({x: x + dx*f, y: y + dy*f})
    }
  }
  side(0, 0, W, 0, 7)
  side(W, 0, 0, H, 4)
  side(W, H, -W, 0, 7)
  side(0, H, 0, -H, 4)

  const center = { id: 0, x: X, y: Y, radius: 0, time: .18 }
  let id = 1
  const spokes = border.map(({x, y}, i) => {
    const from = border[(i + border.length - 1) % border.length]
    const to = border[(i + 1) % border.length]
    const time = between(.18, .245) + (i % 3 ? between(.06, .22) : 0)
    const speed = between(2440, 3800)
    return [center, ...[.045, .13, .265, .455, .69, 1].map((r, j) => {
      const f = r === 1 ? 1 : r * between(.8, 1.17)
      const a = r === 1 ? 0 : f * between(-.133, .133)
      const px = X + (x-X)*f + (to.x - from.x)*a
      const py = Y + (y-Y)*f + (to.y - from.y)*a
      const radius = hypot(px-X, py-Y)
      return { id: id++, x:px, y:py, radius, i, j, time: time + radius / speed }
    })]
  })
  const cuts = new Map(), scraps = [], flecks = []
  function split(a, b, roughness, points) {
    const dx = b.x-a.x, dy = b.y-a.y
    if (dx*dx+dy*dy < 99) { points.push(b); return }
    const r = between(.36, .64)
    const h = between(-roughness, roughness)
    const mid = { x:a.x+dx*r+h*dy, y:a.y+dy*r-h*dx }
    split(a, mid, roughness*.91, points)
    split(mid, b, roughness*.91, points)
  }
  function edge(a, b) {
    const key = Math.min(a.id,b.id)*1000 + Math.max(a.id,b.id)
    if (!cuts.has(key)) {
      if (a.time > b.time) [a, b] = [b, a]
      const outer = a.j === 5 && b.j === 5
      const spoke = a.i === b.i || !a.id
      const major = spoke && b.i % 3 === 0
      const points = [a]
      if (outer) points.push(b)
      else split(a, b, spoke ? .144 : .086, points)
      const start = !a.id ? b.time - b.radius/3200 : a.time
      const onset = spoke ? start : between(Math.max(start+.08,.49), .87)
      const duration = spoke ? b.time-start : between(.065, .17)
      cuts.set(key, { points, outer, onset, duration, level:major ? 2 : spoke ? 1 : 0 })
    }
    return cuts.get(key)
  }

  function piece(vertices) {
    const n = vertices.length
    const x = vertices.reduce((v,p) => v + p.x/n, 0)
    const y = vertices.reduce((v,p) => v + p.y/n, 0)
    let x0 = W, x1 = 0, y0 = H, y1 = 0
    const path = new Path2D(), fuzz = new Path2D(), seam = new Path2D()
    path.moveTo(vertices[0].x,vertices[0].y)
    for (let i = 0; i < n; i++) {
      const a = vertices[i]
      const cut = edge(a, vertices[(i+1)%n])
      const pts = cut.points
      if (cut.level) seam.moveTo(a.x,a.y)
      for (let j = 0; j < pts.length; j++) {
        const p = pts[0] === a ? pts[j] : pts[pts.length-1-j]
        x0 = Math.min(x0,p.x); y0 = Math.min(y0,p.y)
        x1 = Math.max(x1,p.x); y1 = Math.max(y1,p.y)
        if (j) path.lineTo(p.x,p.y)
        if (cut.level && j) seam.lineTo(p.x,p.y)
        if (!cut.outer && rand() < .12) {
          // Individual stray fibres pulled out of the mulberry paper.
          const vx = between(-5, 6), vy = between(-4, 6)
          fuzz.moveTo(p.x,p.y)
          fuzz.lineTo(p.x+vx,p.y+vy)
          fuzz.lineTo(p.x+vx*1.55,p.y+vy*1.33)
        }
      }
    }
    path.closePath()
    const radius = hypot(x-X,y-Y)
    const angle = Math.atan2(y-Y, x-X) + between(-.52,.52)
    const speed = between(60, 320) + 105 * exp(-radius/185)
    const spin = between(.48,1.4) * (radius < 245 ? 1.85 : 1)
    const near = rand() < .22
    const depth = near ? between(.53,.93) : between(-.52,.39)
    scraps.push({
      path, fuzz, seam, x,y, x0,y0, w:x1-x0,h:y1-y0, depth,
      delay: radius / 4950 + rand()*.042,
      dx:cos(angle)*speed, dy:sin(angle)*speed - between(9, 128),
      rx:sign()*spin*between(.9,3.1), ry:sign()*spin*between(.4,2.1),
      rz:sign()*spin*between(.2,1.25),
      g:between(135,257), life:between(2.16,3.02)
    })
  }
  spokes.forEach((s,i) => {
    const t = spokes[(i+1)%spokes.length]
    piece([center,s[1],t[1]])
    for (let j=1; j<s.length-1; j++) {
      const a=s[j], b=s[j+1], c=t[j+1], d=t[j]
      const h = rand()
      if (h < .38) piece([a,b,c,d])
      else if (h < .69) { piece([a,b,c]); piece([a,c,d]) }
      else { piece([a,b,d]); piece([b,c,d]) }
    }
  })
  scraps.sort((a,b) => a.depth-b.depth)
  for (let i=0; i<620; i++) {
    const s = scraps[Math.floor(rand()*scraps.length)]
    const angle = Math.atan2(s.y-Y, s.x-X) + between(-1.1,1.1)
    const speed = between(95, 740)
    const size = .65 + Math.pow(rand(),3)*4
    flecks.push({x:s.x, y:s.y, delay:s.delay+rand()*.16, size,
      dx:cos(angle)*speed, dy:sin(angle)*speed - between(75, 260),
      g:between(95,241), spin:between(-9,9), angle, life:between(1.64,3.24)})
  }

  function cracks(ctx,time) {
    const lines = [new Path2D(), new Path2D(), new Path2D()]
    for (const c of cuts.values()) {
      if (c.outer || time <= c.onset) continue
      const path = lines[c.level], pts = c.points
      path.moveTo(pts[0].x,pts[0].y)
      const end = Math.min((time-c.onset)/c.duration,1) * (pts.length-1)
      let j=1
      for (; j<=end; j++) path.lineTo(pts[j].x,pts[j].y)
      if (j<pts.length) {
        const a=pts[j-1], b=pts[j], t=end-j+1
        path.lineTo(a.x+(b.x-a.x)*t, a.y+(b.y-a.y)*t)
      }
    }
    ctx.save()
    ctx.lineJoin = 'round'
    for (let i=0; i<3; i++) {
      const w = [.54,1.2,2.25][i] * (1+ease((time-.74)/.24)*.58)
      if (i>0) {
        ctx.lineWidth = w * 2.4
        ctx.strokeStyle = 'rgba(42,30,22,.47)'
        ctx.stroke(lines[i])
      }
      ctx.lineWidth = w * 1.38
      ctx.strokeStyle = i === 2 ? '#ffe7b1' : '#fff6df'
      ctx.stroke(lines[i])
      ctx.lineWidth = w * .66
      ctx.strokeStyle = 'rgba(52,37,27,.84)'
      ctx.stroke(lines[i])
    }
    ctx.restore()
  }

  // Pack the cut pieces into a single transparent sheet while the cracks
  // advance. That leaves no dynamic clip masks to build during the burst.
  const atlas = document.createElement('canvas')
  const ink = atlas.getContext('2d')
  let source, pixels, prepared
  function prepare(still, progress) {
    if (source !== still || pixels !== Math.min(1,still.width/W)) {
      source = still
      pixels = Math.min(1,still.width/W)
      prepared = 0
      let x = 0, y = 0, row = 0
      atlas.width = Math.max(1024,Math.ceil(3328*pixels))
      for (const s of [...scraps].sort((a,b)=>b.h-a.h)) {
        s.aw = Math.ceil(s.w*pixels)+10
        s.ah = Math.ceil(s.h*pixels)+10
        if (x+s.aw>atlas.width) { x=0; y+=row+2; row=0 }
        s.ax = x; s.ay = y
        x += s.aw+2
        row = Math.max(row,s.ah)
      }
      atlas.height = y+row
    }
    const sw = still.width/W, sh = still.height/H
    while (prepared<scraps.length*progress) {
      const s = scraps[prepared++]
      ink.save()
      ink.setTransform(pixels,0,0,pixels,s.ax+5-s.x0*pixels,s.ay+5-s.y0*pixels)
      ink.lineJoin = 'round'
      ink.lineWidth = 2.55
      ink.strokeStyle = '#f7e8cf'
      ink.stroke(s.path)
      ink.lineWidth = .93
      ink.strokeStyle = '#a7967d'
      ink.stroke(s.fuzz)
      ink.clip(s.path)
      ink.drawImage(still,s.x0*sw,s.y0*sh,s.w*sw,s.h*sh,s.x0,s.y0,s.w,s.h)
      ink.lineWidth = 3.7
      ink.strokeStyle = 'rgba(56,34,15,.55)'
      ink.stroke(s.seam)
      ink.lineWidth = 1.9
      ink.strokeStyle = '#fff1cd'
      ink.stroke(s.seam)
      ink.restore()
    }
  }

  function fragment(ctx, s, t) {
    const u = Math.max(0, t-s.delay)
    if (u>=s.life) return
    // Explosive impulse followed by drag. Rotation continues as the paper falls.
    const m = .74*(1-exp(-3.26*u)) + .34*u
    const z = s.depth*m
    if (z>.91) return
    const k = 1/(1-z), q = ease(u/.37)
    const x = (s.x-X + s.dx*m + q*(65*sin(u*3+s.rx) + 48*u*u))*k
    const y = (s.y-Y + s.dy*m + u*u*s.g)*k
    const margin = (s.w+s.h)*k*1.3
    if (Math.abs(x)>X+margin || Math.abs(y)>Y+margin) return

    // Rotate the two basis vectors of the page in 3D, then project at
    // the fragment's centre, including the slope of the perspective divide.
    const r = m*.79 + u*u*.19
    const sx = sin(s.rx*r), cx = cos(s.rx*r), sy = sin(s.ry*r), cy = cos(s.ry*r)
    const sz = sin(s.rz*r), cz = cos(s.rz*r)
    const a = k*(cz*cy - x*sy/focal), b = k*(sz*cy - y*sy/focal)
    const c = k*(cz*sy*sx - sz*cx + x*cy*sx/focal)
    const d = k*(sz*sy*sx + cz*cx + y*cy*sx/focal)
    const face = (a*d-b*c)/(k*k)
    const tx = X+x-a*s.x-c*s.y, ty = Y+y-b*s.x-d*s.y
    const lift = ease(u/.26)
    const alpha = (1-ease((u-s.life+.88)/.88))*(1-ease((z-.72)/.19))
    ctx.save()
    ctx.globalAlpha *= alpha
    if (lift && s.w+s.h>90) {
      ctx.save()
      const sh = lift*(6+12*k)
      ctx.transform(a,b,c,d,tx+sh*.53,ty+sh)
      ctx.fillStyle = 'rgba(48,31,18,'+(.145*lift)+')'
      ctx.fill(s.path)
      ctx.restore()
    }
    ctx.transform(a,b,c,d,tx,ty)
    ctx.drawImage(atlas,s.ax,s.ay,s.aw,s.ah,s.x0-5/pixels,s.y0-5/pixels,s.aw/pixels,s.ah/pixels)
    if (face<0) {
      ctx.fillStyle='rgba(231,213,185,.87)'
      ctx.fill(s.path)
    }
    const light = -.44*sx + .3*sy - .26*(1-Math.abs(cx*cy))
    if (Math.abs(light)>.025) {
      ctx.globalAlpha *= Math.min(.5,Math.abs(light)*.83)
      ctx.fillStyle=light>0 ? '#fff5df':'#3c2a21'
      ctx.fill(s.path)
    }
    ctx.restore()
  }

  function debris(ctx,t) {
    const paths = [new Path2D(),new Path2D(),new Path2D()]
    for (let i=0; i<flecks.length; i++) {
      const f=flecks[i], u=t-f.delay
      if (u<=0 || u>f.life) continue
      const m=.93*(1-exp(-u*2.15))
      const x=f.x+f.dx*m+u*u*34, y=f.y+f.dy*m+u*u*f.g
      if (x < -20 || x > W+20 || y < -20 || y > H+20) continue
      const a=f.angle+f.spin*u
      const size=f.size*(1-ease((u-f.life+.85)/.85))
      const dx=cos(a)*size, dy=sin(a)*size
      const p=paths[i%3]
      p.moveTo(x-dx*2,y-dy*2)
      p.lineTo(x+dx+.65*dy,y+dy-.65*dx)
      p.lineTo(x+.9*dx-.5*dy,y+.9*dy+.5*dx)
      p.closePath()
    }
    ctx.fillStyle='rgba(35,28,24,.86)'; ctx.fill(paths[0])
    ctx.fillStyle='rgba(150,128,91,.88)'; ctx.fill(paths[1])
    ctx.fillStyle='#fffbeb'; ctx.fill(paths[2])
  }

  return function draw(ctx,still,elapsed) {
    if (elapsed>=4.25) return
    ctx.save()
    const t = elapsed-.93
    prepare(still,Math.min(elapsed/.88,1))
    if (t<=0) {
      ctx.drawImage(still,0,0,W,H)
      if (elapsed>.18) cracks(ctx,elapsed)
    } else {
      for (const s of scraps) fragment(ctx,s,t)
      debris(ctx,t)
    }
    ctx.restore()
  }
}
