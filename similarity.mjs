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
export function directionsFor(exams){
  const directions=[]
  for(const left of exams){
    for(const {id,missing} of left.study?.csvDirections||[]){
      const right=exams.find(e=>e.id===id)
      if(!right) continue
      const shares=new Map(Object.keys(left.study.csvTopics).map(t=>[t,0]))
      for(const l of left.study.links){
        if(l.id===id&&shares.has(l.fromTopic)&&l.toTopic){
          shares.set(l.fromTopic,shares.get(l.fromTopic)+l.percent)
        }
      }
      const coverage=[...shares.values()].reduce((s,n)=>s+Math.min(100,n),0)/shares.size
      directions.push({left,right,missing,coverage,key:left.id+'-'+right.id})
    }
  }
  return directions
}

export function chordPairs(directions){
  return directions.flatMap(a=>{
    const b=directions.find(d=>d.left===a.right&&d.right===a.left)
    return b&&a.left.id<a.right.id?[{a,b,value:(a.coverage+b.coverage)/2}]:[]
  })
}

export function diagram(exams,overview=false,showPast=true,direction=null){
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
  const shown=direction?[direction.left,direction.right]:exams
  for(const exam of shown){
    const data=exam.study||initial
    areas.forEach((_,index)=>{
      const topics=direction?Object.keys(data.csvTopics).filter(t=>data.csvTopics[t]===index):topicsFor(data,index)
      if(index===1&&!data.rules.extra&&!topics.length) return
      node(exam,index)
      if(!overview) topics.forEach(topic=>node(exam,index,topic))
    })
  }
  const bundles=new Map()
  for(const pair of manualLinks(exams)){
    if(direction?(pair.left!==direction.left||pair.right!==direction.right):pair.link.imported) continue
    const {source,target,fromTopic,toTopic}=pair.link
    node(pair.left,source)
    node(pair.right,target)
    const a=node(pair.left,source,overview?'':fromTopic)
    const b=node(pair.right,target,overview?'':toTopic)
    if(overview){
      const key=JSON.stringify([a.key,b.key].sort())
      if(!bundles.has(key)){
        const edge={key,a,b,items:[]}
        bundles.set(key,edge)
        a.edges.push(edge)
        b.edges.push(edge)
        links.push(edge)
      }
      bundles.get(key).items.push(pair)
      continue
    }
    const edge={...pair,a,b,width:Math.max(2,pair.percent*.16)}
    a.edges.push(edge)
    b.edges.push(edge)
    links.push(edge)
  }
  if(overview){
    const largest=Math.max(1,...links.map(e=>e.items.length))
    for(const edge of links) edge.width=Math.max(4,38*edge.items.length/largest)
  }
  if(direction&&!overview){
    const noMatch={id:'unmatched',title:'Sem equivalência',unmatched:true}
    for(const entry of direction.missing){
      const a=node(direction.left,direction.left.study.csvTopics[entry.topic],entry.topic)
      const b=node(noMatch,0)
      const edge={a,b,key:'missing-'+a.key,missing:entry,percent:entry.percent,width:Math.max(2,entry.percent*.16)}
      a.edges.push(edge)
      b.edges.push(edge)
      links.push(edge)
    }
  }
  if(!overview&&showPast){
    const b=node(pastLearning,0)
    for(const exam of shown){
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
