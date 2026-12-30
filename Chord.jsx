import React,{useState} from 'react'
import {chordPairs} from './similarity.mjs'

export const pct=n=>n==null?'—':n.toLocaleString('pt-BR',{maximumFractionDigits:1})+'%'
const palette=['#c75788','#397fba','#248977']
const point=(angle,r)=>[220+r*Math.cos(angle),220+r*Math.sin(angle)].join(' ')
function arc(start,end,r){
  return 'A'+r+' '+r+' 0 '+Number(end-start>Math.PI)+' 1 '+point(end,r)
}

// Each unordered pair gets one ribbon with equal width at both ends.
function geometry(pairs){
  const exams=[...new Set(pairs.flatMap(p=>[p.a.left,p.a.right]))]
  const gap=.12
  const total=pairs.reduce((sum,p)=>sum+2*p.value,0)
  const unit=(2*Math.PI-exams.length*gap)/(total||1)
  let angle=-Math.PI/2+gap/2
  return exams.map((exam,i)=>{
    const start=angle
    for(let offset=1;offset<exams.length;offset++){
      const other=exams[(i+offset)%exams.length]
      const pair=pairs.find(p=>(p.a.left===exam&&p.a.right===other)||(p.a.left===other&&p.a.right===exam))
      if(!pair) continue
      const end=angle+pair.value*unit
      pair.ends.push([angle,end])
      angle=end
    }
    const end=angle
    angle+=gap
    return {exam,start,end,color:palette[i%palette.length]}
  })
}

export default function Chord({directions,go}){
  const [active,select]=useState(null)
  const pairs=chordPairs(directions).map(p=>({...p,ends:[]}))
  const nodes=geometry(pairs)
  if(!pairs.length) return <p>São necessários dados nos dois sentidos e ao menos um conteúdo incluído em cada um para comparar as provas.</p>
  const current=pairs.find(p=>p.a.key===active)
  return <>
    <p>Cada fita une duas provas. A largura representa a média dos dois sentidos. Escolha uma fita para destacá-la ou uma direção para abrir o Sankey.</p>
    <div className="chordLayout">
      <svg viewBox="0 0 440 440" role="group" aria-label="Diagrama de cordas">
        {pairs.map(({a,value,ends:[[s,t],[u,v]]},i)=>{
          const label=a.left.title+' ↔ '+a.right.title+' · '+pct(value)
          const path='M'+point(s,150)+arc(s,t,150)+' Q220 220 '+point(u,150)+arc(u,v,150)+' Q220 220 '+point(s,150)+'Z'
          const choose=()=>select(active===a.key?null:a.key)
          return <path key={a.key} role="button" tabIndex="0" aria-label={label} aria-pressed={active===a.key}
            d={path} fill={palette[i%3]} opacity={current?(active===a.key ? 0.86:0.16):0.58}
            stroke="white" strokeWidth="2" onClick={choose}
            onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose()}}}><title>{label}</title></path>
        })}
        {nodes.map(({exam,start,end,color})=>{
          const middle=(start+end)/2
          return <g key={exam.id}><path d={'M'+point(start,162)+arc(start,end,162)} stroke={color} fill="none" strokeWidth="16"/>
            <text x={220+188*Math.cos(middle)} y={225+188*Math.sin(middle)}
              fontWeight="800" textAnchor="middle" fill="var(--ink)">{exam.title}</text>
          </g>
        })}
      </svg>
      <div>{pairs.map(({a,b,value},i)=><div className="chordPair" key={a.key} style={{borderColor:palette[i%3]}}>
        <button aria-pressed={active===a.key} onClick={()=>select(active===a.key?null:a.key)}>
          {a.left.title} ↔ {a.right.title}<strong>{pct(value)}</strong>
        </button>
        {[a,b].map(d=><button key={d.key} onClick={()=>go(d.key)}>{d.left.title} → {d.right.title}<span>{pct(d.coverage)} ↗</span></button>)}
      </div>)}</div>
    </div>
    <small>Para cada sentido, somamos as parcelas com equivalência de cada conteúdo incluído e tiramos a média, com pesos iguais. A fita usa a média simples dos dois sentidos. O aprendizado passado fica fora do cálculo.</small>
  </>
}
