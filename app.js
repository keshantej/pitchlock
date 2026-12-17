import {modes, trial, Player, staircase, advance, threshold, testLimit} from './engine.js'

const $ = selector => document.querySelector(selector)
const paths = {
  wave:'M2 10v4m4-8v12m4-15v18m4-14v10m4-12v14m4-9v4',
  layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  chart:'M4 20v-6m7 6V4m7 16V9',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2.2Q12 12 12 14m0 3v.2',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10v.2',
  sliders:'M3 7h4m6 0h8M3 17h9m6 0h3M13 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M18 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  phones:'M3 15v-3a9 9 0 0 1 18 0v3M3 14h4v7H5q-2 0-2-2zm18 0h-4v7h2q2 0 2-2z',
  replay:'M3 5v6h6M4 10a8.5 8.5 0 1 1 1 7',
  gap:'M3 5h18M3 19h18M12 2v6m-3-6 3 3 3-3M12 16v6m-3 0 3-3 3 3',
  target:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 12v.2',
  flame:'M13 2c1 6-6 7-4 12-2 0-3-2-3-4-6 8 2 12 6 12 7 0 11-8 5-14q0 3-2 4c2-5-2-10-2-10z',
  activity:'M2 12h5l4-10 4 20 3-10h4',
  sound:'M11 4 5 9H2v6h3l6 5zM15 9q3 3 0 6M18 5q7 7 0 14',
  mute:'M11 4 5 9H2v6h3l6 5zM16 9l6 6m0-6-6 6',
  play:'M5 4Q5 2 7 3L21 11Q23 12 21 13L7 21Q5 22 5 20Z',
  check:'m4 12 5 5L20 6',x:'M6 6l12 12M6 18 18 6',next:'M3 12h17m-7-7 7 7-7 7',
  piano:'M2 4h20v16H2zM9 4v16m6 0V4M7 4v9h4V4m2 0v9h4V4',
  notes:'M9 18V6l12-3v12M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0m12-3a3 3 0 1 1-6 0 3 3 0 1 1 6 0'
}
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}" ${name==='play'?'fill="currentColor" stroke="none"':''}/></svg>`
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon))
const fmt = n => n==null?'—':String(+n.toFixed(1))
const percent = (n,d) => d?Math.round(100*n/d)+'%':'—'
const modal = $('dialog')
const player = new Player()
const storeKey = 'pitchlock.discrimination.v1'
let data = {volume:65, sessions:[], config:{adaptive:true,gap:50,length:20}}
try {Object.assign(data,JSON.parse(localStorage.getItem(storeKey)))}
catch {$('#storage').hidden=false}
function save(){
  try {localStorage.setItem(storeKey,JSON.stringify(data))}
  catch {$('#storage').hidden=false}
}
function volume(v){
  if(v) data.previous=v
  data.volume=v
  player.setVolume(v)
  $('#volume').value=v
  $('#volume').style.setProperty('--level',v+'%')
  $('#mute').innerHTML=icon(v?'sound':'mute')
  $('#mute').title=v?'Mute':'Unmute'
  $('#mute').setAttribute('aria-label',$('#mute').title)
}
volume(data.volume)
$('#volume').oninput=e=>{volume(+e.target.value);save()}
$('#mute').onclick=()=>{volume(data.volume?0:data.previous||65);save()}

let mode='pure', adaptive, limit, stairs, items, current, choice, phase, streak, complete, playing, light
const isTest=()=>mode==='test'
const countRight=rounds=>rounds.filter(r=>r.correct).length
const lastThreshold=()=>data.sessions.find(s=>s.estimate)?.estimate
const keys=Array.from({length:4},(_,i)=>{
  const button=document.createElement('button')
  button.className='key'
  button.setAttribute('aria-label','Tone '+(i+1))
  button.onclick=()=>answer(i)
  $('#keys').append(button)
  return button
})

// A schematic, equal for all slots. No audio samples or frequencies leak into the display.
function draw(){
  const c=$('canvas'), ctx=c.getContext('2d')
  const w=c.clientWidth,h=c.clientHeight,dpr=window.devicePixelRatio||1
  if(!w)return
  c.width=w*dpr;c.height=h*dpr;ctx.scale(dpr,dpr)
  ctx.fillStyle='#151614';ctx.fillRect(0,0,w,h)
  const gap=parseFloat(getComputedStyle($('#keys')).columnGap)
  const pitch=(w+gap)/4
  const mid=h/2
  for(let i=0;i<4;i++){
    const center=(i+.5)*pitch-gap/2
    if(light===i){
      const g=ctx.createRadialGradient(center,mid,1,center,mid,pitch*.58)
      g.addColorStop(0,'#ff672633');g.addColorStop(1,'#ff672600')
      ctx.fillStyle=g;ctx.fillRect(center-pitch/2,0,pitch,h)
    }
    for(let col=-6;col<6;col++){
      ctx.fillStyle=col===-6?'#ffffff18':'#ffffff09'
      ctx.fillRect(Math.round(center+col*pitch/12),0,1,h)
    }
    for(const y of phase==='feedback'?[16]:[16,h-16]){
      ctx.fillStyle='#ffffff48'
      ctx.fillRect(center-4,y,9,1);ctx.fillRect(center,y-4,1,9)
    }
  }
  for(let y=-5;y<=5;y++){
    ctx.fillStyle='#ffffff0b';ctx.fillRect(0,Math.round(mid+y*h/10),w,1)
  }
  ctx.beginPath()
  for(let x=0;x<=w;x+=.24){
    const i=Math.min(3,Math.floor((x+gap/2)/pitch))
    const t=(x+gap/2)/pitch-i-.5
    const env=Math.exp(-34*t*t)
    const wave=Math.sin(t*Math.PI*2*(w<580?12:21))
    const amp=(light===i?.406:.328)*(phase==='feedback'?.8:1)
    ctx.lineTo(x,mid+h*amp*env*wave)
  }
  ctx.lineJoin='round'
  ctx.shadowColor='#ff5400';ctx.shadowBlur=10
  ctx.lineWidth=3;ctx.strokeStyle='#ff540052';ctx.stroke()
  ctx.lineWidth=w<580?1.55:2.05;ctx.shadowBlur=5;ctx.strokeStyle='#ff7639';ctx.stroke()
  ctx.shadowBlur=0;ctx.strokeStyle='#000b';ctx.lineWidth=4;ctx.strokeRect(0,0,w,h)
}
new ResizeObserver(draw).observe($('canvas'))

function reset(next=mode){
  player.stop()
  mode=next
  const config=data.config
  adaptive=isTest()||config.adaptive
  limit=isTest()?testLimit:config.length
  const prior=data.sessions.find(s=>s.mode===mode&&s.adaptive)
  stairs=staircase(isTest()?50:adaptive?prior?.nextGap??50:config.gap)
  items=[];current=null;choice=null;phase='ready';streak=0;complete=false;playing=false;light=-1
  $('#name').textContent=modes[mode][0]
  $('#instructions').textContent=isTest()?'Find the different tone. One listen per round, up to 8 reversals.':
    mode==='pure'?'Listen to four tones. Pick the one that sounds different.':modes[mode][1]
  render()
}
function illuminate(i){
  light=i
  keys.forEach((k,n)=>k.classList.toggle('lit',n===i))
  draw()
}
function render(){
  const feedback=phase==='feedback', waiting=phase==='answer'
  const n=items.length, right=countRight(items)
  const round=n+(feedback?0:1)
  const correct=feedback&&current.index===choice
  const status=playing?'Listening':feedback?(correct?'Correct':'Incorrect'):waiting?'Choose a tone':'Ready'
  $('#state').textContent=status
  $('#count').textContent=String(round).padStart(2,'0')+' / '+limit
  $('#segments').innerHTML=Array.from({length:isTest()?8:limit},(_,i)=>`<i class="${i<(isTest()?stairs.turns.length:round)?'on':''}"></i>`).join('')
  if(isTest()) $('#count').textContent=round+' · '+stairs.turns.length+'/8 turns'
  keys.forEach((key,i)=>{
    key.disabled=!waiting||playing
    const hit=feedback&&current.index===i
    const miss=feedback&&choice===i&&!hit
    key.className='key'+(hit?' good':miss?' bad':'')
    key.innerHTML=String(i+1)+(hit?icon('check'):miss?icon('x'):'')
  })
  $('#labels').innerHTML=feedback?keys.map((_,i)=>`<span>${(i===current.index?current.odd:current.note).toFixed(1)} Hz</span>`).join(''):''
  const info=feedback?`Tone ${current.index+1} was ${fmt(Math.abs(current.delta))}¢ ${current.delta>0?'sharp':'flat'}.`:isTest()?'One listen per round':'Headphones recommended'
  $('.hint').classList.toggle('feedback',feedback)
  $('.hint').innerHTML=(feedback?'':icon('phones'))+info
  $('#live').textContent=status+'. '+(feedback?info:'')
  const label=playing?'Playing…':feedback?(complete?'Results':'Next round'):waiting?'Pick a tone':'Play tones'
  $('#play').disabled=playing||waiting
  $('#play').innerHTML=icon(playing||waiting?'wave':feedback?'next':'play')+label+($('#play').disabled?'':'<kbd>Space</kbd>')
  $('#replay').disabled=playing||!current||isTest()
  $('#replay span').textContent=feedback?'Compare':'Replay'
  $('#replay').title=feedback?'Hear the reference, then the shifted tone':'Replay the same sequence'
  $('#gap').textContent=fmt(current?Math.abs(current.delta):stairs.gap)
  $('#adaptive').textContent=isTest()?'Test':adaptive?'Adaptive':'Fixed'
  $('#accuracy').textContent=percent(right,n)
  $('#score').textContent=right+' / '+n
  $('#streak').textContent=streak
  $('#estimate').textContent=fmt(lastThreshold())
  illuminate(-1)
}
function listen(replay=false){
  if(playing)return
  if(!data.volume){
    show('Sound is muted','<p>Set a comfortable volume before playing.</p><div class="actions"><button class="primary" id="enable">Unmute and play</button></div>')
    $('#enable').onclick=()=>{modal.close();volume(data.previous||65);save();listen(replay)}
    return
  }
  if(!replay){phase='ready';current=null}
  const comparing=phase==='feedback'
  if(!current) current={...trial(mode,stairs.gap),replays:0}
  else if(!comparing) current.replays++
  playing=true
  render()
  const order=comparing?[(current.index+1)%4,current.index]:[0,1,2,3]
  player.play(current,order,illuminate,()=>{
    playing=false
    if(!comparing) phase='answer'
    render()
  }).catch(()=>{
    interrupt()
    show('Audio unavailable','<p>Enable audio in your browser, then try again.</p>')
  })
}
function proceed(){
  if(playing||phase==='answer')return
  if(complete)return results()
  listen()
}
function answer(i){
  if(playing||phase!=='answer')return
  choice=i;phase='feedback'
  const correct=i===current.index
  streak=correct?streak+1:0
  items.push({correct,gap:stairs.gap,replays:current.replays,delta:current.delta,note:current.note,index:current.index,choice})
  if(adaptive) advance(stairs,correct)
  complete=items.length>=limit||(isTest()&&stairs.turns.length>=8)
  if(complete){
    data.sessions.unshift({mode,adaptive,rounds:items,nextGap:stairs.gap,date:Date.now(),
      estimate:isTest()?threshold(stairs):null,turns:stairs.turns})
    save()
  }
  render()
}
$('#play').onclick=proceed
$('#replay').onclick=()=>listen(true)
document.addEventListener('keydown',e=>{
  if(modal.open||$('#training').hidden||e.altKey||e.metaKey||e.ctrlKey||e.repeat)return
  if(e.code==='Space'){
    if(e.target.matches('button:focus-visible,a:focus-visible'))return
    e.preventDefault();proceed()
  }
  if(/^[1-4]$/.test(e.key))answer(+e.key-1)
  if(e.key.toLowerCase()==='r'&&!$('#replay').disabled)listen(true)
})
reset()

function show(title,content){
  $('#modal').innerHTML=`<h2>${title}</h2>${content}`
  modal.showModal()
  modal.scrollTop=0
}
$('#close').onclick=()=>modal.close()
modal.onclick=e=>{
  if(e.target===modal){
    const r=modal.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()
  }
}
const warning=()=>!complete&&(items.length||current)?'<p class="warning">Starting over will discard this unfinished session.</p>':''
function start(id){
  modal.close()
  reset(id)
  location.hash='training'
  window.scrollTo(0,0)
}
function requestMode(id){
  if(!warning())return start(id)
  show('Switch exercise?',warning()+'<div class="actions"><button class="outline" id="resume">Resume session</button><button class="primary" id="switch">Start over</button></div>')
  $('#resume').onclick=()=>{modal.close();location.hash='training'}
  $('#switch').onclick=()=>start(id)
}
const method=`<p>Find the different pure tone without replaying. Two consecutive correct answers shrink the gap. One miss widens it. This targets about 71% correct, with a 25% chance level.</p>
<p>A reversal is a change in step direction. After two reversals, steps shrink from half to a quarter of an octave on the gap scale. The estimate is the geometric mean of the next six reversal gaps.</p>
<p>The test stops at eight reversals or 48 rounds. Too few reversals or a blocked step at 1 or 200 cents means no estimate. Use the same headphones and volume in a quiet place for repeat tests.</p>`
function explain(){
  show('Pitch threshold',`<p>Your latest estimate is ${lastThreshold()?fmt(lastThreshold())+' cents':'not available yet'}. Lower values mean finer discrimination. This is a task-specific estimate, not a clinical hearing test.</p>${method}${warning()}<div class="actions"><button class="primary" id="measure">Start threshold test</button></div>`)
  $('#measure').onclick=()=>start('test')
}
$('#threshold').onclick=explain
$('#help').onclick=()=>{
  show('How to play',`<p>Set a comfortable volume. Press <b>Play tones</b> and listen for the one sound that’s higher or lower than the other three. Wait for all four, then choose its number.</p>
  <p>In practice, press <b>Replay</b> to listen again. After answering, use <b>Compare</b> to hear the original followed by the shifted sound. Try humming the first pitch to notice the change.</p>
  <h3>What’s a cent?</h3><p>A semitone is 100 cents. At 440 Hz, going up 10 cents means moving to about 442.55 Hz. The pitch gap shows the size of the shift in either direction.</p>
  <h3>Building sensitivity</h3><p>Adaptive practice gets harder after two hits and easier after a miss. Finish a session to save your progress. For a repeatable benchmark, choose the threshold test in Exercises.</p>
  <div class="actions"><button class="primary" id="done">Got it</button></div>`)
  $('#done').onclick=()=>modal.close()
}
$('#settings').onclick=()=>{
  const c=data.config
  show('Session settings',`
  ${isTest()?'<p>Threshold tests use a fixed protocol. These settings start a new practice session.</p>':''}
  <label for="difficulty">Difficulty</label>
  <select id="difficulty"><option value="adaptive">Adaptive</option><option value="fixed">Fixed pitch gap</option></select>
  <p id="rule">Two hits narrow the gap, one miss widens it. Resume from your last completed adaptive session, or start at 50 cents.</p>
  <div id="manual"><label for="amount">Pitch gap <output id="value"></output></label>
  <input type="range" id="amount" min="1" max="200" value="${c.gap}">
  <div class="presets">${[1,5,10,25,50,100,200].map(g=>`<button>${g}¢</button>`).join('')}</div></div>
  <label for="length">Rounds per session</label>
  <select id="length">${[10,20,40].map(n=>`<option>${n}</option>`).join('')}</select>
  ${warning()}<div class="actions"><button id="apply" class="primary">${warning()?'Restart session':'Apply settings'}</button></div>`)
  $('#length').value=c.length
  const diff=$('#difficulty'), amount=$('#amount')
  diff.value=c.adaptive?'adaptive':'fixed'
  diff.onchange=()=>{
    $('#manual').hidden=diff.value==='adaptive'
    $('#rule').hidden=!$('#manual').hidden
  }
  diff.onchange()
  amount.oninput=()=>$('#value').textContent=amount.value+' cents'
  amount.oninput()
  document.querySelectorAll('.presets button').forEach(b=>b.onclick=()=>{
    amount.value=parseInt(b.textContent);amount.oninput()
  })
  $('#apply').onclick=()=>{
    data.config={adaptive:diff.value==='adaptive',length:+$('#length').value,gap:+amount.value}
    save()
    start(isTest()?'pure':mode)
  }
}
function results(){
  const right=countRight(items)
  const testResult=stairs.boundary?'The staircase reached a measurement limit.':'Fewer than eight reversals in 48 rounds.'
  const next={pure:'rich',rich:'pair',pair:'chord',chord:'test',test:'pure'}[mode]
  const suggestion=isTest()?'pure':right/items.length>=.7?next:mode
  const recap=isTest()?threshold(stairs)?'<b>'+fmt(threshold(stairs))+' cents</b> · Estimated threshold':testResult+' No estimate.':
    adaptive?'Next starting gap: <b>'+fmt(stairs.gap)+' cents</b>':'Fixed gap: <b>'+fmt(stairs.gap)+' cents</b>'
  show('Session complete',`<p>${modes[mode][0]} · ${right} of ${items.length} correct (${percent(right,items.length)})</p>
    <div class="panel"><div class="eyebrow">Pitch gap by round · cents</div>${plot(items.map(r=>r.gap),items.map(r=>r.correct))}
    <p>${recap}</p></div>
    <p>${suggestion===mode?'Try another set. Use Compare to focus on the direction of each change.':'Try next · '+modes[suggestion][0]}</p>
    <div class="actions"><button class="outline" id="details">Progress</button><button class="primary" id="again">New session</button>
    ${suggestion!==mode?'<button class="primary" id="nextMode">Try next</button>':''}</div>`)
  $('#again').onclick=()=>start(mode)
  $('#details').onclick=()=>{modal.close();location.hash='progress'}
  if($('#nextMode')) $('#nextMode').onclick=()=>start(suggestion)
}

$('#modes').innerHTML=Object.entries(modes).map(([id,[title,desc,symbol]],i)=>`
  <button class="card" data-mode="${id}"><span class="eyebrow">${icon(symbol)} ${i<4?'Practice 0'+(i+1):'Assessment'} ${icon('next')}</span>
  <span class="title">${title}</span><span>${desc}</span></button>`).join('')+`
  <a class="card" href="singing.html"><span class="eyebrow">${icon('wave')} Vocal studio ${icon('next')}</span>
  <span class="title">Singing &amp; tuner</span><span>Match notes with your voice, sing intervals or check your tuning live.</span></a>`
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>b.dataset.mode==='test'?explain():requestMode(b.dataset.mode))

function plot(values,hits){
  const min=Math.min(...values), max=Math.max(...values)
  const points=values.map((v,i)=>[values.length===1?230:14+432*i/(values.length-1),max===min?58:14+88*(max-v)/(max-min)])
  return `<svg class="plot" role="img" aria-label="Cents: ${values.map(fmt).join(', ')}" viewBox="0 0 460 116">
    <path stroke="#ddd" stroke-dasharray="3 6" d="M0 14h460M0 58h460M0 102h460"/>
    <polyline points="${points.join(' ')}" stroke="#ff6326" stroke-width="3"/>
    ${points.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="5" stroke="#fffefa" fill="${hits?(hits[i]?'#258455':'#cc4837'):'#242420'}"><title>${fmt(values[i])}¢</title></circle>`).join('')}</svg>
    <div class="ends"><span>Start ${fmt(values[0])}¢</span><span>Range ${fmt(min)}–${fmt(max)}¢</span><span>End ${fmt(values.at(-1))}¢</span></div>`
}
function progress(){
  const sessions=data.sessions
  const tests=sessions.filter(s=>s.estimate).slice(0,12).reverse()
  const diff=tests.length>1?tests.at(-1).estimate-tests[0].estimate:null
  $('#progress').innerHTML=`<h1>Progress</h1><p>Completed sessions are stored on this device.</p>
    <div class="cards">
    <div class="panel"><h2>Pitch threshold</h2>
    ${tests.length?`<p><strong>${fmt(lastThreshold())}¢</strong> latest · lower is better</p>
      ${tests.length>1?plot(tests.map(s=>s.estimate)):''}
      <p>${diff===0?'Unchanged since the first test shown.':diff===null?'Repeat the test to track change.':fmt(Math.abs(diff))+'¢ '+(diff<0?'lower':'higher')+' across '+tests.length+' tests.'}</p>`:'<p>Measure the smallest pitch gap you can reliably distinguish. Only single-listen tests count toward your trend.</p>'}
    <button class="outline" id="baseline">Threshold test ${icon('next')}</button></div>
    <div class="panel"><h2>Practice by gap</h2>
    <select aria-label="Exercise" id="filter">${Object.entries(modes).filter(([id])=>id!=='test').map(([id,[title]])=>`<option value="${id}">${title}</option>`).join('')}</select>
    <div id="bins"></div></div></div>
    <div class="panel"><h2>Session history</h2>
    ${sessions.length?sessions.map(s=>`<details><summary>${modes[s.mode][0]} <span>${new Date(s.date).toLocaleDateString()}</span> <b>${percent(countRight(s.rounds),s.rounds.length)}</b></summary>
    <p>${s.mode==='test'?(s.estimate?fmt(s.estimate)+'¢ threshold':'No estimate'):(s.adaptive?'Adaptive':'Fixed')} · ${countRight(s.rounds)} of ${s.rounds.length} correct · ${s.rounds.reduce((a,r)=>a+r.replays,0)} replays</p>
    ${plot(s.rounds.map(r=>r.gap),s.rounds.map(r=>r.correct))}</details>`).join(''):'<p>Finish a session to see your accuracy and pitch gaps by round.</p>'}</div>`
  $('#baseline').onclick=explain
  if(sessions.length){
    const download=document.createElement('button')
    download.textContent='Export trials (.csv)'
    download.className='outline'
    download.onclick=exportTrials
    $('#progress>.panel').append(download)
  }
  const filter=$('#filter')
  filter.value=sessions.find(s=>s.mode!=='test')?.mode||'pure'
  filter.onchange=()=>{
    const rounds=sessions.filter(s=>s.mode===filter.value).flatMap(s=>s.rounds)
    $('#bins').innerHTML=rounds.length?[1,5,10,25,50].map((lo,i)=>{
      const hi=[5,10,25,50,Infinity][i]
      const group=rounds.filter(r=>r.gap>=lo&&r.gap<hi)
      const hits=countRight(group)
      return `<div class="bin">${['1–<5','5–<10','10–<25','25–<50','50+'][i]}¢ <progress value="${hits}" max="${group.length||1}"></progress>${percent(hits,group.length)} · ${group.length} trials</div>`
    }).join('')+'<p>Includes replay-assisted answers. Chance accuracy is 25%.</p>':'<p>Complete this exercise to compare your accuracy at different pitch gaps.</p>'
  }
  filter.onchange()
}
function navigate(){
  const page=['#progress','#exercises'].includes(location.hash)?location.hash:'#training'
  if(modal.open)modal.close()
  document.querySelectorAll('section').forEach(s=>s.hidden='#'+s.id!==page)
  document.querySelectorAll('nav a').forEach(a=>a.hash===page?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))
  if(page==='#progress')progress()
  if(page!=='#training') interrupt()
  window.scrollTo(0,0)
}
function interrupt(){
  if(playing){
    player.stop()
    playing=false
    if(phase!=='feedback'){phase='ready';current=null}
    render()
  }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()})
window.onhashchange=navigate
navigate()
if('serviceWorker' in navigator && location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(console.warn)

function exportTrials(){
  const rows=['session_utc,mode,adaptive,threshold_cents,trial,reference_hz,change_cents,odd_position,answer,correct,replays']
  for(const session of data.sessions.slice().reverse()){
    const {date,mode,adaptive,estimate,rounds}=session
    rounds.forEach((r,i)=>rows.push([new Date(date).toISOString(),mode,adaptive,estimate,i+1,
      r.note,r.delta,r.index+1,r.choice+1,r.correct,r.replays].join(',')))
  }
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([rows.join('\r\n')],{type:'text/csv'}))
  a.download='pitch-lock-trials.csv'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
