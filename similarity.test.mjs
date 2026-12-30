import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {diagram,directionsFor,chordPairs} from './similarity.mjs'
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

const source=exam(10,[])
const destination=exam(11,[])
source.study.csvTopics={Basico:0,A:2,B:2,C:2}
destination.study.csvTopics={X:0,Y:2}
source.study.csvDirections=[{id:11,missing:[
  {topic:'A',percent:45},{topic:'C',percent:100}
]}]
source.study.links=[
  {id:11,fromTopic:'Basico',toTopic:'X',percent:100},
  {id:11,fromTopic:'A',toTopic:'X',percent:45},
  {id:11,fromTopic:'A',toTopic:'Y',percent:10},
  {id:11,fromTopic:'B',toTopic:'X',percent:80},
  {id:11,fromTopic:'B',toTopic:'Y',percent:50},
  {id:11,fromTopic:'C',toTopic:'',percent:90},
  {id:12,fromTopic:'C',toTopic:'X',percent:90}
]
source.study.links=source.study.links.map(link=>({source:source.study.csvTopics[link.fromTopic],target:0,...link}))
const [direction]=directionsFor([source,destination])
assert.equal(direction.coverage,63.75)
assert.equal(direction.sections[0].coverage,100)
assert.equal(direction.sections[1].coverage,(55+100+0)/3)
assert.deepEqual(direction.sections[1].topics.map(t=>[t.name,t.coverage,t.total]),
  [['A',55,55],['B',100,130],['C',0,0]])
assert.equal(direction.sections[1].topics[0].links.length,2)
const shown=diagram([source,destination],false,false,direction)
const hidden=diagram([source,destination],false,false,direction,false)
assert.equal(shown.links.filter(link=>link.missing).length,2)
assert.equal(hidden.links.filter(link=>link.missing).length,0)
assert.equal(hidden.links.length,shown.links.length-2)
assert.ok(shown.groups.some(group=>group.exam.unmatched))
assert.ok(!hidden.groups.some(group=>group.exam.unmatched))
assert.equal(hidden.groups.find(group=>group.exam===source).sections[2].get('C').topic,'C')
const [withoutC]=directionsFor([source,destination],{'10-11':['C']})
assert.equal(withoutC.coverage,85)
assert.equal(withoutC.sections[1].coverage,77.5)
assert.equal(withoutC.sections[1].topics[2].excluded,true)
assert.equal(withoutC.sections[1].topics[2].coverage,0)
const [withoutSpecific]=directionsFor([source,destination],{'10-11':['A','B','C']})
assert.equal(withoutSpecific.coverage,100)
assert.equal(withoutSpecific.sections[1].coverage,null)
const [withoutAll]=directionsFor([source,destination],{'10-11':['Basico','A','B','C']})
assert.equal(withoutAll.coverage,null)
assert.equal(withoutAll.sections.length,2)
destination.study.csvDirections=[{id:10,missing:[]}]
destination.study.links=[]
const both=directionsFor([source,destination],{'10-11':['Basico','A','B','C']})
assert.equal(both[1].coverage,0)
assert.deepEqual(chordPairs(both),[])
destination.study.csvDirections=[]
source.study.links[1].percent=25
assert.equal(directionsFor([source,destination])[0].sections[1].topics[0].coverage,35)
source.study.csvTopics={}
assert.deepEqual(directionsFor([source,destination]),[])

const reference=JSON.parse(readFileSync(new URL('./public/equivalencias.json',import.meta.url)))
  .find(group=>group.source==='BACEN'&&group.target==='ANPD')
source.study.csvTopics=Object.fromEntries(reference.topics.map(([name],index)=>[name,index<4?0:2]))
source.study.links=reference.topics.flatMap(([fromTopic,rows])=>rows
  .filter(([toTopic])=>toTopic).map(([toTopic,percent])=>({id:11,fromTopic,toTopic,percent})))
const [bacen]=directionsFor([source,destination])
assert.equal(bacen.sections[1].topics[0].coverage,55)
assert.equal(bacen.sections[1].coverage,57.5)
assert.equal(bacen.coverage,160/3)
const [withoutEnglish]=directionsFor([source,destination],{'10-11':['Língua Inglesa']})
assert.equal(withoutEnglish.coverage,640/11)
assert.equal(withoutEnglish.sections[1].coverage,57.5)
console.log('Comparações OK')
