export const areas = ['Básicos','Complementares','Específicos']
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
  const target=days?Math.ceil((remaining+todayDone)/days):0
  return {end,days,done,remaining,target,left:Math.max(0,target-todayDone),
    tomorrow:days>1?Math.ceil(remaining/(days-1)):0}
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
