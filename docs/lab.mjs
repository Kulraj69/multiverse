import {REPORT_SCHEMA,matchedPeer} from './report.mjs?v=8'
import {sequential} from './sequential.mjs?v=8'
import {review} from './review.mjs?v=8'
import {names,pick,source,experiment,reference,shortlist} from './engine.mjs?v=8'
const $=id=>document.getElementById(id), colors=['#76c6ff','#cd9cff','#54dfc7','#ffb063']
const kinds={digits:'UCI digits',clusters:'Clustered',uniform:'Uniform',asteroids:'NASA profiles'}
let rows=[],final=null,selected=null,running=false,stage='',log=[],tab='rank',report=null,opts={generations:3,kind:'digits'},place='',status=null
let history=[]
try{history=JSON.parse(localStorage.getItem('multiverse-v1')||'[]')}catch{}
const ratio=v=>v?v.toFixed(2)+'×':'—'
const ms=v=>v?v.toFixed(2)+' ms':'—'
const gene=g=>pick[g[0]]+' · '+g[1]+'× loop'+(g[2]?' · prune':'')+(g[3]?' · skip':'')
const leader=()=>rows.filter(x=>x.ratio).sort((a,b)=>b.ratio-a.ratio)[0]
const current=()=>rows.find(x=>x.id===selected)||leader()||rows[0]
function display(){
  const win=final||leader(),detail=current()
  const summary=[
    [final?'Holdout vs full sort':'Best search speedup',ratio(win?.ratio),final?.interval?'95% CI '+final.interval.map(ratio).join(' – '):'vs. full sort'],
    ['Batch latency',ms(win?.ms),win?.base?'Baseline '+ms(win.base):'Awaiting measurements'],
    ['Valid programs',rows.filter(x=>x.ratio).length+' / '+rows.length,rows.filter(x=>!x.ratio).length+' rejected by oracle'],
    ['Generation',Math.ceil(rows.length/4)+' / '+opts.generations,opts.execution==='forks'?'2 VM slots · 4 agents':opts.execution==='sequential'?'1 execution slot · 4 logical agents':'4 parallel agents']]
  $('stats').innerHTML=summary.map(([title,value,caption],i)=>`<div><label>${title}</label><strong class="${i===0?'lime':''}">${value}</strong><p>${caption}</p></div>`).join('')
  $('mode').textContent=stage
  const r=detail&&final?.id===detail.id?final:detail
  $('inspect').innerHTML='<div class="paneltop row"><h2>Program inspector</h2><span class="mono">'+(r?'G0'+r.gen+' / '+names[r.agent].toUpperCase():'WAITING')+'</span></div>'+(r?`<div class="info">
    <div class="row"><h3 style="color:${colors[r.agent]}">${names[r.agent]}</h3><span class="tag ${r.ratio&&(!r.audit||r.audit.pass===r.audit.total)?'lime':'red'}">${!r.ratio?'REJECTED':r===final?(r.audit&&r.audit.pass!==r.audit.total?'AUDIT FAILED':'HELD OUT'):'ELIGIBLE'}</span></div>
    <p>${!r.ratio?'Returned neighbors failed correctness checks. Excluded from selection.':['Scores all vectors, then sorts them by distance.','Maintains a sorted shortlist of the eight closest vectors.','Tracks the eight closest vectors in a max-heap.'][r.g[0]]+(r.g[2]&&r.g[0]?' Stops early on distant rows.':'')}</p>
    ${[['Operator',r.op],['Execution',r.sprite?r.sprite.endsWith('-a')?'Fly fork A':'Fly fork B':r.execution==='main-thread'?'Browser main thread':report?.compute==='Browser'||(!report&&place==='Browser')?'Browser worker':'Worker thread'],['Loop unrolling',r.g[1]+'×'],['Oracle checks',r.pass+' / '+r.total],['Median batch',ms(r.ms)],['Speedup',ratio(r.ratio)]].map(x=>'<div class="kv"><span>'+x[0]+'</span><b>'+x[1]+'</b></div>').join('')}
    <button class="outline" id="view">Inspect source &amp; timings ↗</button></div>`:'<div class="info">Starting four isolated workers…</div>')
  if(r)$('view').onclick=()=>inspect(r)
  graph(detail);table()
}
function graph(detail){
  const n=opts.generations,w=800,h=335
  const x=g=>142+(g-1)*(w-224)/(n-1),y=a=>76+a*72
  let grid='',links='',nodes=''
  for(let g=1;g<=n;g++){
    grid+=`<path d="M${x(g)} 41V310" stroke="#343c48" stroke-dasharray="3 6"/><text text-anchor="middle" x="${x(g)}" y="26">GEN 0${g}</text>`
    for(let a=0;a<4;a++)grid+=`<circle cx="${x(g)}" cy="${y(a)}" r="5" fill="#242d38" class="${running&&g===Math.floor(rows.length/4)+1?'pulse':''}"/>`
  }
  names.forEach((s,a)=>{
    grid+=`<circle cx="26" cy="${y(a)}" r="4" fill="${colors[a]}"/><text x="41" y="${y(a)+4}" style="fill:${colors[a]};font-size:14px">${s}</text>`
  })
  const focus=new Set()
  function trace(r){if(!r||focus.has(r.id))return;focus.add(r.id);r.parents.forEach(p=>trace(rows.find(a=>a.id===p)))}
  trace(detail)
  for(const r of rows){
    const cx=x(r.gen),cy=y(r.agent),color=r.ratio?colors[r.agent]:'#ff886f',sel=detail===r,champ=final?.id===r.id
    for(const p of r.parents){
      const parent=rows.find(a=>a.id===p)
      if(!parent)continue
      const a=x(parent.gen),b=y(parent.agent),mid=(a+cx)/2
      links+=`<path d="M${a} ${b} C${mid} ${b} ${mid} ${cy} ${cx} ${cy}" fill="none" stroke="${focus.has(r.id)?'#c1fc66':color}" opacity="${focus.has(r.id)?.92:.42}" stroke-width="${focus.has(r.id)?2.5:1.6}"/>`
    }
    nodes+=`<g role="button" tabindex="0" aria-label="${names[r.agent]} generation ${r.gen}, ${r.ratio?ratio(r.ratio):'rejected'}" data-id="${r.id}" transform="translate(${cx} ${cy})">
      <rect x="-31" y="-24" width="62" height="56" fill="transparent"/>
      <circle r="${sel?22:14}" fill="${champ?'#c1fc66':color}" opacity="${sel?.15:.08}"/>
      ${sel||champ?'<circle r="16" fill="none" stroke="'+(champ?'#c1fc66':color)+'"/>':''}
      <circle class="core" r="10" fill="#10151a" stroke="${color}" stroke-width="1.5"/>
      ${r.ratio?'<circle r="5.5" fill="'+(champ?'#c1fc66':color)+'"/>':'<path d="M-4-4L4 4M-4 4L4-4" stroke="'+color+'" stroke-width="2"/>'}
      <text y="31" text-anchor="middle" style="fill:${champ?'#c1fc66':r.ratio?'#dae1eb':color};paint-order:stroke;stroke:#0b0e13;stroke-width:5">${r.ratio?ratio(r.ratio):'FAIL'}</text></g>`
  }
  $('graph').innerHTML=`<svg viewBox="0 0 800 335" aria-label="Program ancestry. Labels show search speedups.">${grid+links+nodes}</svg>`
}
function table(){
  document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab))
  const t=(heads,body)=>'<table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table>'
  const cells=a=>a.map(v=>'<td>'+v+'</td>').join('')
  if(tab==='rank')$('table').innerHTML=t(['Agent','Generation','Strategy','Checks','Batch time','Search speedup'],rows.slice().sort((a,b)=>b.ratio-a.ratio).map(r=>`<tr data-id="${r.id}">${cells(['<span style="color:'+colors[r.agent]+'">'+names[r.agent]+'</span>','G0'+r.gen,gene(r.g),r.pass+'/'+r.total,ms(r.ms),r.ratio?'<span class="meter"><i style="background:'+colors[r.agent]+';width:'+100*r.ratio/leader().ratio+'%"></i></span>'+ratio(r.ratio):'<span class="red">Rejected</span>'])}</tr>`).join(''))
  if(tab==='log')$('table').innerHTML='<div class="log">'+log.slice().reverse().map(s=>'<div>'+s+'</div>').join('')+'</div>'
  if(tab==='runs')$('table').innerHTML=history.length?t(['Saved on this device','Workload','Policy','Seed','Holdout',''],history.map((r,i)=>`<tr data-history="${i}">${cells([new Date(r.at).toLocaleString(),kinds[r.opts.kind],r.opts.method,r.opts.seed,ratio(r.final?.ratio),'Open ↗'])}</tr>`).join('')):'<div class="log">Completed runs will appear here.</div>'
}
function modal(title,body){$('mt').textContent=title;$('content').innerHTML=body;$('modal').showModal()}
function inspect(r){
  modal(names[r.agent]+' / Generation '+r.gen,`<p>${opts.kind==='digits'?(r===final?'Held-out evaluation · 12 queries × 1,400 rows':'Search evaluation · 6 queries × 1,400 rows'):r===final?'Held-out evaluation · 12 queries × 3,072 rows':'Search evaluation · 6 queries × 2,048 rows'} · seed ${r.dataSeed}</p><h3>Generated JavaScript</h3><pre id="src"></pre>${r.ratio&&r===final&&!r.g[3]&&(!r.audit||r.audit.pass===r.audit.total)?'<button class="outline" id="download">Download validated candidate (review recommendation first) ↓</button>':'<p>Source is inspectable. Export requires a held-out candidate that passes correctness checks.</p>'}<h3>Paired measurements in milliseconds</h3><p>Batch repetitions per timing window: ${r.loops||1}. Times are normalized per batch.</p><pre>${r.pairs.length?'Full sort    Candidate\n'+r.pairs.map(p=>p.map(v=>v.toFixed(4).padEnd(13)).join('')).join('\n'):'Validation failed before timing.'}</pre>${r.audit?'<h3>Pruned shortlist comparison</h3><p>'+r.audit.decision+' · '+r.audit.pass+'/'+r.audit.total+' finalist checks</p><pre>'+(r.audit.control?.pairs?.length?'Pruned shortlist    Candidate\n'+r.audit.control.pairs.map(p=>p.map(v=>v.toFixed(4).padEnd(19)).join('')).join('\n'):'No valid timing pairs')+'</pre><details><summary>View pruned shortlist source</summary><pre id="shortlistCode"></pre></details>':''}<details><summary>View full-sort baseline code</summary><pre id="baseline"></pre></details>`)
  $('src').textContent=source(r.g);$('baseline').textContent=source(reference)
  if($('shortlistCode'))$('shortlistCode').textContent=source(shortlist)
  if($('download'))$('download').onclick=()=>save('nearest-candidate.mjs','export '+source(r.g))
}
function save(name,data){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/plain'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
$('close').onclick=()=>$('modal').close()
$('learn').onclick=()=>modal('How Agent Darwin works',`<h3>01 / The task</h3><p>Find the eight nearest rows by squared Euclidean distance, resolving ties by row ID. UCI digits compares 8 × 8 handwriting samples. Labels are shown only for interpretation. The main speedup uses full sort. The review panel retests against a four-way unrolled insertion shortlist with early stopping and recommends a trial only if all checks pass and the lower speedup bound exceeds 1.05×. Clustered and uniform tests use 48 dimensions. NASA mode uses 8 scaled asteroid features as centers for synthetic points and queries. These are retrieval benchmarks, not orbit predictions.</p>
<h3>02 / The population</h3><p>A genome specifies a selection algorithm, loop width, early exit and an optional lossy shortcut. Atlas mutates the global leader. Vega refines its own best program. Lyra can recombine two parents. Orion explores riskier changes. Lines show actual parents. Repeated genomes are possible.</p>
<h3>03 / The oracle</h3><p>An independent reference checks IDs and ordering, including ties and nonstandard dimensions. A failed check disqualifies the candidate before timing. Passing a finite test suite is evidence, not a proof.</p>
<h3>04 / Selection versus validation</h3><p>Node labels summarize seven paired search timings against a full sort. Only the best program advances to 21 fresh paired timings on a larger batch, with the other workers idle. Digit candidates are also checked on all 365 held-out queries. The headline uses this holdout. The percentile bootstrap interval resamples paired speedups 1,500 times and describes within-run variation only.</p>
<h3>05 / Try a control</h3><p>Keep the seed, hardware and workload fixed. Switch to Matched control for identical founders followed by random exact kernels. Random control draws unrestricted programs from the very first generation. Both policies get the same number of proposals, including failed ones. Compare holdouts across multiple seeds. This tests the whole search policy including initialization. It does not isolate crossover.</p>
<h3>06 / Reading the result</h3><p>A 5× speedup means the candidate took one fifth as long in the median pair. Saved reports stay in this browser. The exported file includes raw pairs, configurations, timestamps and parent links.</p>`)
function choose(e){
  const el=e.target.closest('[data-id],[data-tab],[data-history]')
  if(!el)return
  if(el.dataset.id){selected=el.dataset.id;display();if(el.tagName==='TR'){const row=current();inspect(final?.id===row.id?final:row)}}
  else if(el.dataset.tab){tab=el.dataset.tab;table()}
  else if(!running)restore(history[Number(el.dataset.history)],'Saved run')
}
document.addEventListener('click',choose)
$('graph').onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();choose(e)}}
function describe(r){return 'G0'+r.gen+' · '+names[r.agent]+' / '+gene(r.g)+' → '+(r.ratio?ratio(r.ratio):'rejected')+' · '+r.pass+'/'+r.total}
function restore(r,where){
  fabric(r.topology, r.memory, r.archive,r.compute||'Saved local sample')
  $('msg').textContent=where.startsWith('Saved')?'Viewing saved measurements. Run to measure again.':'';review(r.final);report=r;opts=r.opts;rows=r.archive;final=r.final;stage=where+' · '+kinds[opts.kind]+' / '+opts.seed+' · '+opts.method
  log=rows.map(describe);selected=null;tab='rank'
  if(final)log.push('Held-out speedup '+ratio(final.ratio))
  $('export').disabled=false;display()
  const peer=matchedPeer(r,history)
  $('compare').textContent=peer&&final?.ratio?'Matched history · '+r.compute+' / seed '+opts.seed+'   —   '+opts.method+' '+ratio(final.ratio)+'   vs   '+peer.opts.method+' '+ratio(peer.final.ratio)+'   ·   '+((final.ratio/peer.final.ratio-1)*100).toFixed(1)+'% change in speedup. Repeat across seeds.':''
}
function update(e){
  if(e.type==='topology')fabric(e.workers,null,[],place)
  if(e.type==='candidate'){rows.push(e.row);log.push(describe(e.row)+(e.row.sprite?' · '+(e.row.sprite.endsWith('-a')?'Fork A':'Fork B'):'')+(e.row.proposal==='llm'?' · LLM':e.row.proposal==='memory-guided'?' · episodic recall':e.row.proposal==='heuristic-fallback'?' · heuristic fallback':''))}
  if(e.type==='validate'){stage='Validating finalist';log.push('Selection frozen · testing on unseen queries')}
  if(e.type==='error')throw Error(e.message)
  display()
}
async function inBrowser(config){
  const workers=names.map(()=>new Worker(new URL('./worker.mjs?v=8',import.meta.url),{type:'module'}))
  try{
    await Promise.all(workers.map(w=>new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('Browser worker startup timed out.')),8000)
      w.onmessage=e=>{clearTimeout(timer);e.data?.ready?resolve():reject(Error('Unexpected worker response'))}
      w.onerror=()=>{clearTimeout(timer);reject(Error('Browser worker failed to initialize.'))}
    })))
    return await experiment(config,job=>new Promise((resolve,reject)=>{
    const w=workers[job.agent]
    const timer=setTimeout(()=>reject(Error('Browser worker timed out. Try fewer generations.')),30000)
    w.onmessage=e=>{clearTimeout(timer);resolve(e.data)};w.onerror=()=>{clearTimeout(timer);reject(Error('Worker stopped. Reload to retry.'))};w.postMessage(job)
  }),update)}finally{workers.forEach(w=>w.terminate())}
}
async function remote(config){
  const res=await fetch('./api/run?'+new URLSearchParams(config),{method:'POST',headers:{'X-Multiverse':'1'},signal:AbortSignal.timeout(180000)})
  if(!res.ok)throw Error(res.status===429?await res.text():'Server unavailable. Choose Browser sequential or retry.')
  const reader=res.body.pipeThrough(new TextDecoderStream()).getReader()
  let buf=''
  while(true){
    const {done,value}=await reader.read()
    if(done)break
    buf+=value
    const lines=buf.split('\n');buf=lines.pop()
    for(const s of lines.filter(Boolean)){
      const e=JSON.parse(s);if(e.type==='done')return e.report
      update(e)
    }
  }
  throw Error('Run interrupted before final validation.')
}
function fabric(workers,memory,archive,execution){
  const verified=Array.isArray(workers)&&workers.length===2
  const rows=Array.isArray(archive)?archive:[]
  const items=[['Controller',execution==='Fly forks'||execution==='Fly Sprite'?'Fly Sprite / coordinator':execution||'Live infrastructure'],['Fork A',verified?'Private VM · '+workers[0].checkpoint:'Not used / unverified'],['Fork B',verified?'Private VM · '+workers[1].checkpoint:'Not used / unverified'],['Proposal engine',rows.length?(rows.some(r=>r.proposal==='memory-guided')?rows.filter(r=>r.proposal==='memory-guided').length+' episodic recalls':rows.filter(r=>r.proposal==='llm').length+' LLM / '+rows.length+' proposals'):status?.llm?'Connector configured':'Heuristic'],['Episodic memory',memory==='pinecone'||memory==='connected'?'Pinecone':memory==='local'?'Local disk':memory||'Not used / unverified']]
  const el=$('fabric');el.replaceChildren()
  for(const [title,value] of items){const card=document.createElement('div'),l=document.createElement('label'),b=document.createElement('strong');l.textContent=title;b.textContent=value;card.append(l,b);el.append(card)}
  el.classList.toggle('verified',verified)
}
function lock(on){
  running=on;$('replay').disabled=on;$('start').disabled=on;$('start').querySelector('span').textContent=on?'Running…':'Run experiment'
  document.querySelectorAll('.controls input,.controls select').forEach(el=>el.disabled=on)
}
$('start').onclick=async()=>{
  if(!$('seed').value||!$('seed').reportValidity())return
  review(null);lock(true);$('compare').textContent='';$('msg').textContent='';$('export').disabled=true
  opts={kind:$('kind').value,method:$('method').value,generations:Number($('generations').value),seed:Number($('seed').value)}
  opts.execution=$('runtime').value==='forks'?'forks':$('runtime').value==='sequential'?'sequential':'threads'
  if(opts.method==='llm'){opts.generations=3;$('generations').value='3'}
  place=$('runtime').value==='forks'?'Fly forks':$('runtime').value==='server'?status.runtime:opts.execution==='sequential'?'Browser sequential':'Browser'
  selected=null;final=null;rows=[];log=[];report=null;stage=place+' · Searching';tab='log';fabric(null,null,[],place);display()
  try{
    let r,fallback=false
    if(place==='Browser'){
      try{r=await inBrowser(opts)}
      catch{
        // Discard incomplete timings before changing execution context.
        rows=[];log=[];final=null;selected=null;opts={...opts,execution:'sequential'};place='Browser sequential'
        stage=place+' · Searching';fabric(null,null,[],place);$('msg').textContent='Browser workers unavailable; restarting sequentially on this device.';display()
        fallback=true;r=await sequential(opts,update)
      }
    }else if(place==='Browser sequential')r=await sequential(opts,update)
    else r=await remote(opts)
    r.at=Date.now();r.compute=place;r.schema=REPORT_SCHEMA;r.release=place.startsWith('Browser')?'browser-v8':r.release||null

    history=[r,...history].slice(0,15)
    try{localStorage.setItem('multiverse-v1',JSON.stringify(history))}catch{}
    restore(r,place+' · Complete')
    if(fallback)$('msg').textContent='Browser worker startup failed; completed using one sequential browser execution slot.'
    if(!r.final)$('msg').textContent='All programs failed the oracle. Try a different seed.'
    else if(!r.final.ratio)$('msg').textContent='Finalist failed held-out correctness. No validated speedup.'
  }catch(err){$('msg').textContent=err.message;stage='Interrupted';display()}
  finally{lock(false);$('replay').disabled=!report?.archive?.length;$('runtime').onchange()}
}
$('export').onclick=()=>save('multiverse-'+opts.seed+'.json',JSON.stringify(report,null,2))
$('runtime').onchange=()=>{
  $('nasa').disabled=['browser','sequential'].includes($('runtime').value)||!status?.profiles
  $('mem').disabled=$('runtime').value!=='forks'
  if($('mem').disabled&&$('method').value==='memory')$('method').value='evolve'
  $('llm').disabled=$('runtime').value!=='forks'||!status?.llm
  if($('llm').disabled&&$('method').value==='llm')$('method').value='evolve'
  if($('nasa').disabled&&$('kind').value==='asteroids')$('kind').value='clusters'
}
lock(true)
try{
  const r=await fetch('./example.json?v=8').then(r=>r.json())
  restore(r,'Saved M4 sample')
  $('msg').textContent='Showing a saved '+kinds[r.opts.kind]+' sample. Run to measure your selected compute.'
}catch{$('msg').textContent='Run an experiment to start.'}
try{
  if(!location.hostname.endsWith('.github.io'))status=await fetch('./api/status',{signal:AbortSignal.timeout(4000)}).then(r=>r.json())
  if(status?.runtime){
    $('runtime').add(new Option(status.runtime+' · 4 threads','server',true,true))
    if(status.workers?.length===2){$('runtime').add(new Option('2 checkpoint forks · Fly','forks',true,true));$('llm').disabled=!status.llm}
    if(status.profiles){$('nasa').textContent='NASA · asteroid vectors';$('nasa').disabled=false}
  }
}catch{}
$('connector').textContent=status?.profiles?'NASA NeoWs · '+status.profiles+' profiles · '+status.source:'Browser mode available · no API key required'
$('runtime').onchange()
if(!report)fabric(null,null,[],'Ready to run')
lock(false)
$('runtime').onchange()

$('study').onclick=async()=>{
  modal('Does evolution beat random search?',`<h3>Real digit workload · six seeds per policy</h3><p>Median vs full sort: evolution 11.99×; matched 14.23×. Median vs pruned shortlist: 1.006× and 1.067×. Evolution recommended retaining the shortlist in five of six runs. <a href="https://github.com/Kulraj69/multiverse/blob/main/USE_CASE.md">Method and raw digit evidence ↗</a></p><h3>Earlier synthetic study</h3><p>Apple M4 · Node 26.3 · 24 paired trials · 768 proposed programs</p><h3>Result: 12 wins in 24 trials</h3>
  <p>Both policies found fast programs. In this small search space, neither policy won consistently. Each dot compares one seed on the same workload. The center line marks a tie.</p>
  <div id="chart"></div>
  <h3>What did we control?</h3>
  <p>Both policies start with the same four programs. After that, Darwin selects, mutates and recombines programs. The matched control draws random exact programs. Both receive 16 proposals, with repeats allowed. Order alternates across seeds. The final score comes from fresh queries.</p>
  <h3>Why is the speedup so large?</h3>
  <p>Sorting the full dataset spends work ranking thousands of rows that never enter the top eight. Keeping a shortlist avoids that cost. On clustered inputs, losing rows can also be discarded early. The baseline is deliberately simple. These results do not compare against a production vector database.</p>
  <h3>Try it yourself</h3>
  <p>Run Evolution, then Matched control with the same settings. A paired comparison appears under the graph. The leaderboard shows search scores, while the headline shows a fresh evaluation of one finalist.</p>
  <p style="margin-top:20px"><a class="lime" href="https://github.com/Kulraj69/multiverse/blob/main/results/matched.csv" target="_blank" rel="noreferrer">Raw paired timings ↗</a></p>`)
  const chart=$('chart')
  try{
    const sets=await fetch('./pairs.json').then(r=>r.json())
    chart.innerHTML=sets.map(({label,values,interval})=>{
      const pct=v=>(100*(v-1)).toFixed(1)+'%'
      const range=Math.max(.2,...values.map(v=>Math.abs(v.ratio-1)*1.1))
      const x=v=>260+v/range*235
      return `<h3>${label} · ${values.filter(v=>v.ratio>1).length}/12 wins</h3>
      <svg viewBox="0 0 520 96" width="100%" role="img" aria-label="Relative change by seed, positive favors Darwin">
      <path d="M25 41H495 M260 4V76" stroke="#515964"/>
      ${values.map(({seed,ratio:r},i)=>`<circle cx="${x(r-1)}" cy="${12+i*5.3}" r="4" fill="${r>1?'#c1fc66':'#cd9cff'}"><title>Seed ${seed} · ${pct(r)}</title></circle>`).join('')}
      <g fill="#b0bbcd" font-family="monospace" font-size="11"><text x="25" y="91">← Control</text><text x="260" y="91" text-anchor="middle">0%</text><text x="495" y="91" text-anchor="end">Evolution →</text></g></svg>
      <p>Median change ${pct(interval[0])} · 95% bootstrap interval ${pct(interval[1])} to ${pct(interval[2])}</p>`
    }).join('')
  }catch{chart.textContent='See the raw timings linked below.'}
}

$('replay').onclick=async()=>{
  if(running||!report||!report.archive?.length)return
  const oldStage=stage
  lock(true)
  $('start').querySelector('span').textContent='Replaying…'
  $('compare').hidden=true
  selected=null;rows=[];log=[];final=null;tab='log'
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
  for(let i=1;i<=report.opts.generations;i++){
    stage='Replay · generation '+i+' / '+report.opts.generations
    const group=report.archive.filter(r=>r.gen===i).sort((a,b)=>a.end-b.end)
    for(const row of group){update({type:'candidate',row});await delay(140)}
    await delay(380)
  }
  final=report.final;rows=report.archive;stage=oldStage;selected=null;tab='rank'
  if(final)log.push('Held-out speedup '+ratio(final.ratio))
  $('compare').hidden=false;lock(false);$('runtime').onchange();display()
}
