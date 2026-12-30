import test from 'node:test'
import assert from 'node:assert/strict'
import {validGenome,parseProposal,autonomous,Memory} from '../agents.mjs'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
test('model proposals are bounded and lineage cannot reference nonexistent parents',()=>{
  assert.equal(validGenome([1,8,1,0]),true)
  assert.throws(()=>parseProposal('{"genome":[9,8,1,0]}',[],0,1))
  const r=parseProposal('{"genome":[1,2,0,0],"parents":["1-0","fake"]}',[{id:'1-0'}],2,2)
  assert.deepEqual(r.parents,['1-0'])
})
test('missing LLM connector is explicitly labeled heuristic',async()=>{
  const r=await autonomous({agent:0,gen:1,seed:1,kind:'clusters',archive:[]},{source:'local',rows:[]},{gateway:''})
  assert.equal(r.proposal,'heuristic-fallback')
})
test('episodic memory persists across process instances',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'mv-'))
  try{
    const a=new Memory(dir,'')
    await a.remember('clusters',[{id:'1-0',g:[1,1,0,0],ratio:2,agent:0,start:10,dataSeed:2}])
    const b=new Memory(dir,'')
    await b.load()
    assert.equal((await b.recall('clusters',[])).rows[0].ratio,2)
    assert.equal((await b.recall('uniform',[])).rows.length,0)
  }finally{await rm(dir,{recursive:true,force:true})}
})
test('memory-guided policy reuses only an unseen exact candidate and keeps founders',async()=>{
  const {memoryGuided}=await import('../agents.mjs')
  const job={agent:0,gen:2,seed:121,kind:'clusters',archive:[]}
  const retrieved={source:'local',rows:[{id:'prior',g:[2,8,1,0],ratio:7},{id:'lossy',g:[1,1,0,1],ratio:99}]}
  const row=memoryGuided(job,retrieved)
  assert.equal(row.proposal,'memory-guided')
  assert.equal(row.episode,'prior')
  assert.deepEqual(row.g,[2,8,1,0])
  assert.notEqual(memoryGuided({...job,gen:1},retrieved).proposal,'memory-guided')
  assert.notEqual(memoryGuided({...job,archive:[{id:'1-1',g:[2,8,1,0],ratio:3,agent:1}]},retrieved).proposal,'memory-guided')
})
