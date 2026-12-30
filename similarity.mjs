import {areas,initial,topicsFor} from './study.mjs'

export const pastLearning={id:'past',title:'Aprendizado passado',past:true}

export function manualLinks(exams){
  const byId=new Map(exams.map(e=>[e.id,e]))
  return exams.flatMap(left=>(left.study?.links||[]).map((link,index)=>({
    left,right:byId.get(link.id)||{id:'external-'+link.external,title:link.external},
    percent:link.percent,link,index,key:'manual-'+left.id+'-'+index
  })))
}

// A topic belongs to exactly one exam and area. Only saved links connect nodes.
export function diagram(exams,overview=false,showPast=true){
  const groups=new Map()
  const links=[]
  function group(exam){
    if(!groups.has(exam.id)) groups.set(exam.id,{exam,sections:areas.map(()=>new Map())})
    return groups.get(exam.id)
  }
  function node(exam,index,topic=''){
    const items=group(exam).sections[index]
    const key=JSON.stringify([exam.id,index,topic])
    if(!items.has(topic)) items.set(topic,{exam,index,topic,key,edges:[]})
    return items.get(topic)
  }
  for(const exam of exams){
    const data=exam.study||initial
    areas.forEach((_,index)=>{
      const topics=topicsFor(data,index)
      if(index===1&&!data.rules.extra&&!topics.length) return
      node(exam,index)
      if(!overview) topics.forEach(topic=>node(exam,index,topic))
    })
  }
  for(const pair of manualLinks(exams)){
    const {source,target,fromTopic,toTopic}=pair.link
    if(overview&&(fromTopic||toTopic)) continue
    node(pair.left,source)
    node(pair.right,target)
    const a=node(pair.left,source,fromTopic)
    const b=node(pair.right,target,toTopic)
    const edge={...pair,a,b,width:Math.max(2,pair.percent*.16)}
    a.edges.push(edge)
    b.edges.push(edge)
    links.push(edge)
  }
  if(!overview&&showPast){
    const b=node(pastLearning,0)
    for(const exam of exams){
      for(const {area,topic,confidence} of exam.study?.pastTopics||[]){
        node(exam,area)
        const a=node(exam,area,topic)
        const edge={a,b,past:true,confidence,key:'past-'+a.key,
          width:confidence==null?5:Math.max(2,confidence*.16)}
        a.edges.push(edge)
        b.edges.push(edge)
        links.push(edge)
      }
    }
  }
  return {groups:[...groups.values()],links}
}
