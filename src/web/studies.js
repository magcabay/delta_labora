// Each study is drawn in a 180 × 180 coordinate system.
import { still } from './dom.js'

function line(ctx, points, color, width = 1) {
  ctx.beginPath()
  for (const [x,y] of points) ctx.lineTo(x,y)
  ctx.lineWidth = width
  ctx.strokeStyle = color
  ctx.stroke()
}

function helix(ctx, time) {
  ctx.translate(90,90)
  ctx.rotate(.48)
  const rods = [], balls = []
  for (let i = 0; i < 22; i++) {
    const a = time * .54 + i * .56, y = (i - 10.5) * 7.25
    const x = Math.sin(a) * 32
    rods.push([[-x,y],[x,y]])
    for (const sign of [-1, 1]) balls.push({ x: sign*x, y, z: sign*Math.cos(a), sign })
  }
  for (const sign of [-1,1]) line(ctx,balls.filter(b=>b.sign===sign).map(b=>[b.x,b.y]),sign>0?'#159d89':'#427ccc',3.4)
  for (const rod of rods) line(ctx, rod, '#abc7d6', 2.2)
  for (const { x,y,z,sign } of balls.sort((a,b) => a.z-b.z)) {
    const r = 5.25 + z
    const light = ctx.createRadialGradient(x-2,y-2,0,x,y,r)
    light.addColorStop(0,'white')
    light.addColorStop(.34,sign > 0 ? '#4acbbb' : '#669cff')
    light.addColorStop(1,sign > 0 ? '#007c69' : '#1547aa')
    ctx.fillStyle = light
    ctx.beginPath()
    ctx.arc(x,y,r,0,Math.PI*2)
    ctx.fill()
  }
}

function spring(ctx, time) {
  const end = 106 + 16 * Math.cos(time*3.3)
  const steel = ctx.createLinearGradient(64,0,116,0)
  for (const [at,color] of [[0,'#222e3c'],[.22,'#aebbc9'],[.38,'#f8fcff'],[.58,'#71839a'],[.8,'#23364b'],[1,'#879aaf']]) steel.addColorStop(at,color)
  line(ctx, [[46,13],[134,13]], '#394962', 4)
  const coil = []
  for (let i=0; i<=480; i++) {
    const a=i/480
    coil.push([90+23*Math.sin(20*Math.PI*a),13+(end-13)*a+4*Math.cos(20*Math.PI*a)])
  }
  line(ctx, coil, '#34425b', 4.5)
  line(ctx, coil, steel, 3.2)
  line(ctx, [[90,end],[90,end+14]], '#34425b', 3)
  ctx.fillStyle=steel
  ctx.fillRect(64,end+13,52,28)
  for (const delta of [41,13]) {
    ctx.beginPath()
    ctx.ellipse(90,end+delta,26,5,0,0,Math.PI*2)
    ctx.fillStyle=delta===13?'#b9c6d6':steel
    ctx.fill()
  }
  ctx.fillStyle='#12273b'
  ctx.font='bold 11px Inter'
  ctx.fillText('100 g',74,end+33)
}

function prism(ctx, time) {
  const y=88+8*Math.sin(time*.85)
  const shade=ctx.createLinearGradient(45,45,126,140)
  shade.addColorStop(0,'#83c4ee')
  shade.addColorStop(.5,'#f1fbff')
  shade.addColorStop(1,'#91b3da')
  for (const [points, color] of [[[[79,29],[105,22],[153,128],[128,142]],'#a4ceec'], [[[29,142],[79,29],[128,142],[29,142]],shade]]) {
    line(ctx,points,'#416789',1.4)
    ctx.fillStyle=color
    ctx.fill()
  }
  const entry=79-(y-29)*50/113
  line(ctx,[[0,y+16],[entry,y],[106,91]],'#627b96',4)
  line(ctx,[[0,y+16],[entry,y],[106,91]],'#fff',2)
  for (let i=0; i<72; i++) {
    const offset = i/72
    line(ctx,[[entry,y],[106,87+offset*9],[180,81+offset*57+(88-y)*1.4]],'hsla('+offset*275+',90%,49%,.64)',1.6)
  }
}

function string(ctx,time) {
  for (let i=0; i<5; i++) {
    const y=36+i*26
    line(ctx,[[8,y],[172,y]],'#cfdbdf')
    const samples=[]
    for (let j=0; j<=160; j++) {
      const phase=j*Math.PI/160
      samples.push([10+j,y+12*Math.sin(phase*(i+1))*Math.cos(time*(i+1)*1.6)])
    }
    line(ctx,samples,['#bf5c14','#d89810','#16966b','#1569b0','#6641bb'][i],2.4)
  }
}

function flask(ctx, time) {
  const glass = new Path2D('M73 17 L73 65 L27 143 Q21 158 37 160 H143 Q159 158 153 143 L107 65 V17 Z')
  const tint = ctx.createLinearGradient(26,0,154,0)
  for (const [pos,color] of [[0,'#c0d9ed'],[.19,'#ffffff'],[.42,'#cde2ee'],[.56,'#f3faff'],[.86,'#b0c6e0'],[1,'#d0e3f4']]) tint.addColorStop(pos,color)
  ctx.fillStyle=tint
  ctx.fill(glass)
  ctx.lineWidth=1.6
  ctx.strokeStyle='#7a98b0'
  ctx.stroke(glass)
  ctx.save()
  ctx.clip(glass)
  const water=ctx.createLinearGradient(32,0,150,0)
  water.addColorStop(0,'#006ea6')
  water.addColorStop(.32,'#25c1de')
  water.addColorStop(1,'#124bc0')
  ctx.fillStyle=water
  ctx.fillRect(20,99,140,62)
  ctx.beginPath()
  ctx.ellipse(90,99,39,5,.038*Math.sin(time*2),0,Math.PI*2)
  ctx.fillStyle='#70e2f5'
  ctx.fill()
  for (let i=0;i<20;i++) {
    const u=(i*.38197+time*(.28+i*.008))%1
    ctx.beginPath()
    ctx.arc(90+Math.sin(i*21)*31+Math.cos(u*7+i)*2,151-u*50,1.1+i%4*.45,0,Math.PI*2)
    ctx.strokeStyle='rgba(255,255,255,'+(.75-u*.48)+')'
    ctx.lineWidth=1
    ctx.stroke()
  }
  line(ctx,[[80,18],[80,65],[35,148]],'#ffffff9a',5)
  for(let i=0;i<7;i++) line(ctx,[[108,86+i*9],[i%2?116:122,86+i*9]],'#ffffffdf',2)
  ctx.restore()
  ctx.beginPath()
  ctx.ellipse(90,17,20,4,0,0,Math.PI*2)
  ctx.fillStyle='#eafaff'
  ctx.fill()
  ctx.strokeStyle='#7392ab'
  ctx.stroke()
}

const drawings={ free:flask, division:helix, spring, refraction:prism, music:string }
// The globe always stays in front. Depth orders the studies relative to each other.
function orbitCards(host) {
  const cards = [...host.querySelectorAll('.study')]
  let width = 0, height = 0, size = 0, phase = -.27, hovered = false
  const draw = () => {
    if (!width || !height) return
    const radius = (width - size * 1.12) / 2
    for (const [i, card] of cards.entries()) {
      const angle = phase + i * 2 * Math.PI / cards.length
      const side = Math.sin(angle), depth = Math.cos(angle)
      const x = radius * side, y = height * (.21 * depth + .045 * side)
      const scale = .86 + depth * .14
      card.style.zIndex = String(Math.round(10 + depth * 9))
      const visibility = Math.min(1, Math.max(0, (Math.abs(x) / height - .08) / .43))
      card.style.opacity = String(visibility)
      card.style.pointerEvents = visibility < .6 ? 'none' : ''
      card.style.transform = 'translate(-50%, -50%) translate3d(' + x + 'px,' + y + 'px,0) rotateY(' +
        (-side * 24) + 'deg) rotateZ(' + (side * 6) + 'deg) scale(' + scale + ')'
    }
  }
  const resize = new ResizeObserver(() => {
    size = cards[0].offsetWidth
    width = host.clientWidth
    height = host.clientHeight
    draw()
  })
  resize.observe(host)
  for (const card of cards) {
    card.onpointerenter = event => { if (event.pointerType === 'mouse') hovered = true }
    card.onpointerleave = () => { hovered = false }
    card.onfocus = () => {
      if (!card.matches(':focus-visible')) return
      // Keyboard focus must never disappear behind the globe.
      phase = 1.1 - cards.indexOf(card) * Math.PI * 2 / cards.length
      draw()
    }
  }
  return {
    step(dt) {
      if (hovered || host.querySelector('.study:focus-visible')) return
      phase = (phase + dt * Math.PI / 20) % (Math.PI * 2)
      draw()
    },
    stop: () => resize.disconnect()
  }
}

export function mountStudies(host) {
  const orbit = orbitCards(host)
  const views = [...host.querySelectorAll('canvas[data-study]')].map(canvas => ({
    ctx: canvas.getContext('2d'), paint: drawings[canvas.dataset.study]
  }))
  let previous=0, frame=0, visible=false, last=0, time=.7
  function render() {
    for (const {ctx,paint} of views) {
      ctx.setTransform(2,0,0,2,0,0)
      ctx.clearRect(0,0,180,180)
      paint(ctx,time)
    }
  }
  function tick(now) {
    orbit.step(Math.min(.05,(now-previous)/1000))
    previous = now
    if (now-last >= 30) {
      time += Math.min(.08,(now-last)/1000)
      last=now
      render()
    }
    frame=requestAnimationFrame(tick)
  }
  function sync() {
    cancelAnimationFrame(frame)
    previous=last=performance.now()
    if (visible && !document.hidden && !still()) frame=requestAnimationFrame(tick)
  }
  const watch = new IntersectionObserver(([entry]) => { visible=entry.isIntersecting; sync() })
  const media=matchMedia('(prefers-reduced-motion: reduce)')
  watch.observe(host)
  media.addEventListener('change',sync)
  window.addEventListener('labora:motion',sync)
  document.addEventListener('visibilitychange',sync)
  render()
  return () => {
    orbit.stop()
    watch.disconnect()
    cancelAnimationFrame(frame)
    media.removeEventListener('change',sync)
    window.removeEventListener('labora:motion',sync)
    document.removeEventListener('visibilitychange',sync)
  }
}
