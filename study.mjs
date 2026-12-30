export const areas = ['Básicos','Complementares','Específicos']
export const topicLimit = 1000
export function topicsFor(data,index){
  const topics=new Map()
  const add=name=>{
    const key=name.trim().toLocaleLowerCase('pt-BR')
    if(key&&!topics.has(key)) topics.set(key,name.trim())
  }
  data.rules.areas[index].topics.forEach(add)
  for(const m of data.mocks) m.parts.find(p=>p.index===index)?.rows.forEach(r=>add(r.topic))
  return [...topics.values()]
}

export function standing(points,minimum,margin=10){
  if(minimum==null) return null
  const value=Math.round(points*100)/100
  if(value<minimum) return ['low','Abaixo do mínimo']
  if(value===minimum) return ['near','No mínimo']
  if(value<=minimum*(1+margin/100)+1e-8) return ['near','Pouco acima']
  return ['high','Acima da margem']
}
export const initial = {
  rules:{board:'',kind:'ABCDE',penalty:false,extra:false,
    areas:areas.map(()=>({weight:1,topics:[]}))},
  goal:0, deadline:'', log:{}, mocks:[]
}

export function plan(data,examDay,today){
  const end=data.deadline && data.deadline<examDay ? data.deadline : examDay
  const days=Math.max(0,1+(Date.parse(end)-Date.parse(today))/86400000)
  const done=Object.values(data.log).reduce((a,b)=>a+b,0)
  const remaining=Math.max(0,data.goal-done)
  const todayDone=data.log[today]||0
  const target=days?Math.ceil(Math.max(0,data.goal-(done-todayDone))/days):0
  return {end,days,done,remaining,target,left:Math.max(0,target-todayDone),
    tomorrow:days>1?Math.ceil(remaining/(days-1)):0}
}

// Distribute the remaining workload assuming today's target is completed.
export function forecast(p,today,offset=0){
  const days=p.days-1
  const remaining=Math.max(0,p.remaining-p.left)
  const base=days>0?Math.floor(remaining/days):0
  return Array.from({length:Math.max(0,Math.min(7,p.days-offset))},(_,i)=>{
    const n=offset+i
    return {
      day:new Date(Date.parse(today)+n*86400000).toISOString().slice(0,10),
      target:n===0?p.target:base+Number(n<=remaining%days)
    }
  })
}

export function score(rows,weight,penalty){
  let points=0,max=0
  for(const {right,wrong,blank} of rows){
    points+=(right-(penalty?wrong:0))*weight
    max+=(right+wrong+blank)*weight
  }
  return {points,max,percent:max?100*points/max:null}
}

export function results(mock){
  const parts=mock.parts.map(p=>({...p,...score(p.rows,p.weight,mock.penalty)}))
  const points=parts.reduce((n,p)=>n+p.points,0)
  const max=parts.reduce((n,p)=>n+p.max,0)
  return {parts,points,max,percent:max?100*points/max:null}
}

export function latestResult(data){
  const mock=data?.mocks.reduce((last,m)=>!last||m.day>=last.day?m:last,null)
  if(!mock) return null
  const result=results(mock)
  const failed=[],near=[]
  for(const part of result.parts){
    const status=standing(part.points,data.rules.areas[part.index].minimum,data.rules.margin)?.[0]
    if(status==='low') failed.push(areas[part.index])
    if(status==='near') near.push(areas[part.index])
  }
  const percent=Math.round(result.percent*100)/100
  const mood=failed.length?0:(near.length||percent<60)?1:percent<80?2:percent<=90?3:4
  return {...result,percent,mood,failed,near,day:mock.day}
}
