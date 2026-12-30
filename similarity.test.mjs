import assert from 'node:assert/strict'
import {diagram} from './similarity.mjs'
import {initial} from './study.mjs'

function exam(id,topics){
  const areas=initial.rules.areas.map((a,i)=>i===2?{...a,topics}:a)
  return {id,study:{...initial,rules:{...initial.rules,areas}}}
}
const exams=[exam(1,['IA','BD']),exam(2,['IA','Banco de dados']),exam(3,['Redes']),{id:4}]
exams[1].study.mocks=[{parts:[{index:0,rows:[{topic:'Lógica'}]}]}]
const graph=diagram(exams)
assert.equal(graph.groups.filter(g=>!g.exam.past).length,4)
assert.equal(graph.groups.filter(g=>g.exam.past).length,1)
assert.equal(graph.links.length,0)
assert.ok(graph.groups[1].sections[0].has('Lógica'))
assert.notEqual(graph.groups[0].sections[2].get('IA').key,graph.groups[1].sections[2].get('IA').key)
exams[0].study.links=[
  {id:2,source:2,target:2,fromTopic:'BD',toTopic:'Banco de dados',percent:88},
  {id:null,external:'Outra prova',source:2,target:0,fromTopic:'',toTopic:'',percent:15},
  {id:3,source:2,target:2,fromTopic:'IA',toTopic:'Redes',percent:0}
]
assert.deepEqual(diagram(exams).links.map(l=>l.percent),[88,15,0])
const overview=diagram(exams,true)
assert.deepEqual(overview.links.flatMap(l=>l.items.map(p=>p.percent)),[88,15,0])
assert.equal(overview.links[0].a.topic,'')
assert.equal(overview.links[0].b.topic,'')
exams[1].study.links=[{id:1,source:2,target:2,fromTopic:'IA',toTopic:'BD',percent:37}]
assert.equal(diagram(exams,true).links[0].items.length,2)
assert.equal(diagram(exams,true).links.length,3)
exams[0].study.pastTopics=[{area:2,topic:'IA'}]
const past=diagram(exams).links.filter(l=>l.past)
assert.equal(past.length,1)
assert.equal(past[0].a.exam.id,1)
assert.equal(past[0].b.exam.title,'Aprendizado passado')
assert.equal(past[0].percent,undefined)
console.log('Comparações OK')
