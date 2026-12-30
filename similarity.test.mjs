import assert from 'node:assert/strict'
import {comparisons,manualLinks} from './similarity.mjs'
import {initial} from './study.mjs'

function exam(id,topics){
  const areas=initial.rules.areas.map((a,i)=>i===2?{...a,topics}:a)
  return {id,study:{...initial,rules:{...initial.rules,areas}}}
}
const exams=[exam(1,['IA','Lógica','LOGICA']),exam(2,['ia','BD']),exam(3,['Redes']),{id:4}]
exams[1].study.mocks=[{parts:[{index:0,rows:[{topic:'  lógica '}]}]}]
const rows=comparisons(exams)
assert.equal(rows.length,6)
assert.deepEqual(rows.map(p=>p.percent),[67,0,null,0,null,null])
assert.equal(comparisons(exams,2)[0].percent,33)
assert.equal(comparisons(exams,0)[0].percent,null)
exams[0].study.links=[{id:2,percent:80},{id:null,external:'Outra prova',percent:15}]
assert.deepEqual(manualLinks(exams).map(l=>l.percent),[80,15])
assert.equal(comparisons(exams)[0].percent,67)
console.log('Comparações OK')
