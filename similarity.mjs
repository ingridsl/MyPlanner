import {areas,initial,topicsFor} from './study.mjs'

const normalize=s=>s.normalize('NFD').replace(/\p{M}/gu,'').trim().replace(/\s+/g,' ').toLowerCase()

export function comparisons(exams,area=-1){
  const lists=exams.map(exam=>{
    const data=exam.study||initial
    const names=areas.flatMap((_,i)=>area===-1||area===i?topicsFor(data,i):[])
    return new Map(names.map(name=>[normalize(name),name]))
  })
  const pairs=[]
  exams.forEach((left,i)=>{
    for(let j=i+1;j<exams.length;j++){
      const a=lists[i],b=lists[j]
      const common=[...a.keys()].filter(k=>b.has(k)).map(k=>a.get(k))
      const union=a.size+b.size-common.length
      const percent=a.size&&b.size?Math.round(100*common.length/union):null
      pairs.push({left,right:exams[j],common,union,percent,key:left.id+'-'+exams[j].id})
    }
  })
  return pairs
}

export function manualLinks(exams){
  const byId=new Map(exams.map(e=>[e.id,e]))
  return exams.flatMap(left=>(left.study?.links||[]).map((link,index)=>({
    left,right:byId.get(link.id)||{id:'external-'+normalize(link.external),title:link.external},
    percent:link.percent,link,index,key:'manual-'+left.id+'-'+index
  })))
}
