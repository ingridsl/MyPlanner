import assert from 'node:assert/strict'
import {initial,plan,score,results,forecast,standing,topicsFor,latestResult} from './study.mjs'
const row={right:2,wrong:5,blank:3}
assert.deepEqual(score([row],2,true),{points:-6,max:20,percent:-30})
assert.deepEqual(score([row],2,false),{points:4,max:20,percent:20})
const mock={penalty:true,parts:[1,1,2].map((weight,index)=>({weight,index,rows:[row]}))}
assert.equal(results(mock).points,-12)
assert.equal(results(mock).percent,-30)
const data={...initial,goal:17,deadline:'2027-01-01',log:{'2026-12-29':2,'2026-12-30':3}}
const today=plan(data,'2027-02-10','2026-12-30')
assert.equal(today.days,3)
assert.equal(today.left,2)
assert.equal(today.tomorrow,6)
assert.equal(plan(data,'2027-02-10','2026-12-31').target,6)
assert.equal(plan(data,'2027-02-10','2027-01-01').left,12)
assert.equal(plan(data,'2027-02-10','2027-01-02').days,0)
assert.equal(plan({...data,goal:4},'2027-02-10','2026-12-30').remaining,0)
assert.equal(plan({...data,goal:4,log:{'2026-12-30':15}},'2027-02-10','2026-12-30').target,2)
assert.equal(plan({...data,deadline:''},'2028-03-01','2028-02-28').days,3)
assert.deepEqual(forecast(today,'2026-12-30').map(d=>d.target),[5,5,5])
assert.deepEqual(forecast({...today,remaining:11},'2026-12-30').map(d=>d.target),[5,5,4])
assert.equal(standing(9.99,10)[0],'low')
assert.equal(standing(10,10)[0],'near')
assert.equal(standing(11,10)[0],'near')
assert.equal(standing(11.01,10)[0],'high')
assert.equal(standing(11,10,5)[0],'high')
assert.equal(standing(11,null),null)
assert.deepEqual(topicsFor({...initial,mocks:[{parts:[{index:2,rows:[{topic:'BD'},{topic:'bd'},{topic:'IA'}]}]}]},2),['BD','IA'])
const attempt=(right,day='2026-12-01')=>({day,parts:[{index:0,weight:1,rows:[{right,wrong:0,blank:100-right}]}]})
assert.equal(latestResult(initial),null)
for(const [points,margin,mood] of [[79,10,0],[80,0,1],[81,0,3],[88,10,1],[89,10,3],[95,20,1]]){
  const rules={areas:[{minimum:80}],margin}
  assert.equal(latestResult({rules,mocks:[attempt(points)]}).mood,mood)
}
for(const [points,mood] of [[59,1],[60,2],[79,2],[80,3],[90,3],[91,4]]){
  assert.equal(latestResult({...initial,mocks:[attempt(points)]}).mood,mood)
}
const failed=latestResult({rules:{areas:[{minimum:95}]},mocks:[attempt(98),attempt(92),attempt(97,'2026-11-30')]})
assert.equal(failed.mood,0)
assert.deepEqual(failed.failed,['Básicos'])
console.log('Cálculos OK')
