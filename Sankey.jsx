import React,{useState} from 'react'

const color=p=>p===null?'#b8afbc':p<40?'#e788a4':p<75?'#e4ae41':'#50b89c'
const label=e=>e.title+' · '+(e.day?e.day.split('-').reverse().join('/'):'Externo')
const short=s=>s.length>23?s.slice(0,22)+'…':s

// Separate columns let a contest participate on either side without circular links.
function column(rows,side,height){
  const nodes=new Map()
  for(const row of rows){
    const exam=row[side]
    if(!nodes.has(exam.id)) nodes.set(exam.id,{exam,links:[],size:0})
    const node=nodes.get(exam.id)
    node.links.push(row)
    node.size+=row.width+3
  }
  const group=[...nodes.values()]
  const gap=(height-group.reduce((sum,n)=>sum+Math.max(n.size,40),0))/group.length
  let top=0
  for(const node of group){
    const space=Math.max(node.size,40)+gap
    node.center=top+space/2
    let y=node.center-node.size/2
    for(const link of node.links){
      link[side+'Y']=y+link.width/2+1.5
      y+=link.width+3
    }
    top+=space
  }
  return group
}

export default function Sankey({pairs,active,select}){
  const [hover,setHover]=useState(null)
  if(!pairs.length) return null
  const height=pairs.length*59+20
  const rows=pairs.map((p,i)=>({...p,y:40+i*59,width:p.percent?Math.max(1,p.percent*.32):2}))
  const left=column(rows,'left',height),right=column(rows,'right',height)
  const focus=hover||active
  function labels(nodes,x,dir){
    return nodes.map(({exam,center,size,links})=><g key={exam.id} transform={'translate('+x+' '+center+')'}>
      <title>{label(exam)}</title>
      <rect x="-5" y={-Math.max(32,size)/2} width="10" height={Math.max(32,size)} rx="5"
        fill={links.some(l=>l.key===focus)?'var(--deep)':'var(--line)'}/>
      <g textAnchor={dir<0?'end':'start'}>
        <text x={dir*14} y="-3">{short(exam.title)}</text>
        <text className="flowDate" x={dir*14} y="14">{exam.day?exam.day.split('-').reverse().join('/'):'Externo'}</text>
      </g>
    </g>)
  }
  return <div className="flowScroll">
    <svg className="sankey" viewBox={'0 0 940 '+height} aria-label="Semelhança entre concursos" role="group">
      {rows.map(r=>{
        const text=r.percent===null?'Sem dados':r.percent+'%'
        const description=label(r.left)+' ↔ '+label(r.right)+' · '+text
        const path='M220 '+r.leftY+' C330 '+r.leftY+' 336 '+r.y+' 430 '+r.y+
          ' H510 C604 '+r.y+' 610 '+r.rightY+' 720 '+r.rightY
        return <g key={r.key} role="button" tabIndex="0" aria-label={description}
          aria-pressed={active===r.key} onClick={()=>select(r.key)}
          onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(r.key)}}}
          onMouseEnter={()=>setHover(r.key)} onMouseLeave={()=>setHover(null)}
          onFocus={()=>setHover(r.key)} onBlur={()=>setHover(null)}>
          <title>{description}</title>
          <path d={path} stroke="transparent" strokeWidth="32" fill="none"/>
          <path d={path} fill="none" stroke={color(r.percent)} strokeWidth={r.width}
            strokeDasharray={r.percent?undefined:'5 4'} opacity={!focus||r.key===focus?0.88:0.28}/>
          <rect x="426" y={r.y-15} width="88" height="30" rx="14" fill="white"
            stroke={color(r.percent)} strokeWidth={focus===r.key?3:1.5}/>
          <text x="470" y={r.y+5} textAnchor="middle">{text}</text>
        </g>
      })}
      {labels(left,215,-1)}{labels(right,725,1)}
    </svg>
  </div>
}
