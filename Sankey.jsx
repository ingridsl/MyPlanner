import React,{useState} from 'react'
import {areas} from './study.mjs'
import {diagram} from './similarity.mjs'

const color=e=>e.missing?'#aca3b7':e.items?'var(--main)':e.past?'#608adc':e.percent<40?'#df7494':e.percent<75?'#d89b28':'#30a988'
const badge=e=>e.items?e.items.length:e.past?(e.confidence==null?'Já vi':e.confidence+'%'):e.percent+'%'
const linkLabel=e=>describe(e.a)+' ↔ '+describe(e.b)+' · '+badge(e)+
  (e.items?(e.items.length===1?' conexão':' conexões'):e.past&&e.confidence!=null?' de confiança':'')
const describe=n=>n.exam.past||n.exam.unmatched?n.exam.title:[n.exam.title,areas[n.index],n.topic].filter(Boolean).join(' · ')
const lines=(text,limit=30)=>text.match(new RegExp('.{1,'+limit+'}(?:\\s|$)|.{1,'+limit+'}','gu'))||[text]

function layout(exams,overview,showPast,direction,showMissing){
  const {groups,links}=diagram(exams,overview,showPast,direction,showMissing)
  const coverage=new Map(direction?.sections.flatMap(section=>section.topics.map(topic=>[topic.name,topic]))||[])
  const measure=document.createElement('canvas').getContext('2d')
  measure.font='600 13px Nunito, sans-serif'
  if(overview){
    const linked=g=>g.sections.some(section=>section.get('')?.edges.length)
    groups.sort((a,b)=>Number(linked(b))-Number(linked(a)))
  }
  const heights=[4,4]
  const placed=new Map()
  for(const g of groups){
    const neighbors=[0,0]
    g.nodes=g.sections.flatMap(section=>[...section.values()])
    for(const n of g.nodes){
      if(overview) n.edges.sort((a,b)=>(a.a===n?a.b:a.a).index-(b.a===n?b.b:b.a).index)
      for(const edge of n.edges){
        const other=placed.get((edge.a===n?edge.b:edge.a).exam.id)
        if(other!=null) neighbors[other]++
      }
    }
    // Prefer placing linked contests across from each other, then balance column heights.
    g.side=neighbors[0]===neighbors[1]?Number(heights[0]>heights[1]):Number(neighbors[0]>neighbors[1])
    if(direction&&!g.exam.past) g.side=g.exam===direction.left?0:1
    placed.set(g.exam.id,g.side)
    g.top=heights[g.side]
    g.title=g.exam.past||g.exam.unmatched?[]:lines(g.exam.title)
    let y=g.top+(!g.title.length?6:36+g.title.length*17)
    for(const n of g.nodes){
      n.side=g.side
      const topic=!overview&&g.exam===direction?.left&&n.topic?coverage.get(n.topic):undefined
      n.coverage=topic?.coverage
      n.excluded=topic?.excluded
      n.lines=lines(g.exam.unmatched?'Sem equivalência':g.exam.past?'✓ Aprendizado passado':n.topic||areas[n.index],n.coverage!=null?22:30)
      n.fitLines=n.coverage!=null?n.lines.map(line=>measure.measureText(line).width>185):[]
      const size=n.edges.reduce((sum,e)=>sum+e.width+3,0)
      n.height=Math.max((n.lines.length+Number(!!n.excluded))*16+10,size+6,n.topic?28:32)
      n.y=y+n.height/2
      let offset=n.y-size/2
      for(const edge of n.edges){
        edge[edge.a===n?'start':'end']=offset+edge.width/2+1.5
        offset+=edge.width+3
      }
      y+=n.height+2
    }
    g.height=y+6-g.top
    heights[g.side]=y+20
  }
  const height=Math.max(...heights,links.length*32+12)
  const positions=[0,0,0]
  links.sort((a,b)=>a.start+a.end-b.start-b.end)
  links.forEach((edge,i)=>{
    const lane=edge.a.side!==edge.b.side?1:edge.a.side*2
    edge.x=[373,500,627][lane]
    edge.y=Math.max(positions[lane]+30,Math.min((edge.start+edge.end)/2,height-20-(links.length-i-1)*30))
    positions[lane]=edge.y
  })
  return {groups,links,height}
}

function arm(node,y,edge){
  const x=node.side?720:280
  const dir=node.side?-1:1
  return 'M'+x+' '+y+' C'+(x+dir*68)+' '+y+' '+(edge.x-dir*70)+' '+edge.y+' '+edge.x+' '+edge.y
}

function action(label,click){
  return {role:'button',tabIndex:0,'aria-label':label,onClick:click,
    onKeyDown:e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();click()}}}
}

export default function Sankey({exams,overview,showPast,showMissing,first,pick,edit,direction}){
  const [hover,setHover]=useState('')
  const {groups,links,height}=layout(exams,overview,showPast,direction,showMissing)
  const focus=hover||first?.key
  const lit=e=>[e.key,e.a.key,e.b.key].includes(focus)
  function highlight(key){
    return {onMouseEnter:()=>setHover(key),onMouseLeave:()=>setHover(''),
      onFocus:()=>setHover(key),onBlur:()=>setHover('')}
  }
  return <div className="flowScroll">
    <svg className="sankey" viewBox={'0 0 1000 '+height} role="group" aria-label="Equivalências manuais">
      {links.map(e=>{
        const description=linkLabel(e)
        const d=arm(e.a,e.start,e)+' '+arm(e.b,e.end,e)
        return <g key={e.key} {...action(description,()=>edit(e))} {...highlight(e.key)}>
          <title>{description}</title>
          <path d={d} stroke="transparent" strokeWidth="18" fill="none"/>
          <path d={d} stroke={color(e)} strokeWidth={e.width} strokeDasharray={e.percent===0?'4 4':undefined}
            fill="none" opacity={!focus||lit(e)?0.82:0.14}/>
        </g>
      })}
      {links.map(e=><g key={e.key} transform={'translate('+e.x+' '+e.y+')'} className="flowPercent"
        onClick={()=>edit(e)} {...highlight(e.key)}>
        <title>{linkLabel(e)}</title>
        <rect x="-28" y="-12" width="56" height="24" rx="12" fill="white" stroke={color(e)} strokeWidth={lit(e)?3:1.6}/>
        <text y="5" textAnchor="middle" fill={e.past?'#315fa8':'var(--ink)'}>{badge(e)}</text>
      </g>)}
      {groups.map(g=><g key={g.exam.id} transform={'translate('+(g.side?720:0)+' 0)'}>
        <rect y={g.top} width="280" height={g.height} rx="14" fill="var(--paper)"/>
        {g.title.map((line,i)=><text key={i} x="14" y={g.top+21+i*17} fill="var(--deep)">{line}</text>)}
        {!!g.title.length&&<text className="flowDate" x="14" y={g.top+20+g.title.length*17}>
          {g.exam.day?g.exam.day.split('-').reverse().join('/'):'Concurso externo'}
        </text>}
        {g.nodes.map(n=>{
          const active=first?.key===n.key||hover===n.key||n.edges.some(lit)
          const label=describe(n)+(n.coverage!=null?' · '+n.coverage+'% de cobertura':'')+(n.excluded?' · Fora do cálculo':'')
          const lineCount=n.lines.length+Number(!!n.excluded)
          return <g key={n.key} transform={'translate(0 '+n.y+')'} className="flowNode"
            {...(g.exam.unmatched?{}:action(label,()=>pick(n)))} aria-pressed={first?.key===n.key} {...highlight(n.key)}>
            <rect x="5" y={-n.height/2} width="270" height={n.height} rx="8"
              fill={active?'var(--wash)':g.exam.past?'#dceaff':n.topic?'white':'var(--light)'}/>
            {n.edges.some(e=>e.past)&&!g.exam.past&&<text x="8" y="5" fill="#315fa8">✓</text>}
            <rect x={g.side?0:273} y={-n.height/2+2} width="7" height={n.height-4} rx="3"
              fill={active?'var(--deep)':n.edges.length?'var(--line)':'var(--edge)'}/>
            {n.lines.map((line,i)=><text key={i} x={n.topic?25:14} y={5+16*(i-(lineCount-1)/2)}
              fontWeight={n.topic?600:800} fontSize={n.topic?13:14}
              textLength={n.fitLines[i]?185:undefined} lengthAdjust={n.fitLines[i]?'spacingAndGlyphs':undefined}>{line}</text>)}
            {n.excluded&&<text x="25" y={5+16*(n.lines.length-(lineCount-1)/2)} className="flowExcluded">Fora do cálculo</text>}
            {n.coverage!=null&&<g className={'flowCoverage '+(n.coverage<40?'low':n.coverage<75?'near':'high')} transform="translate(246 0)">
              <rect x="-25" y="-11" width="50" height="22" rx="11" fill="currentColor" opacity=".16"/>
              <text y="4" textAnchor="middle" fill="currentColor">{n.coverage}%</text>
            </g>}
          </g>
        })}
      </g>)}
    </svg>
  </div>
}
