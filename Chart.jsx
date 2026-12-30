import React,{useState} from 'react'
import {areas} from './study.mjs'

export default function Chart({records}){
  const [series,set]=useState(-1)
  const points=records.map((m,i)=>({
    value:series===-1?m.percent:m.parts.find(p=>p.index===series)?.percent,
    label:m.day.slice(5).split('-').reverse().join('/'),
    name:m.name||'Simulado '+(i+1),i
  })).filter(p=>p.value!=null)
  const low=points.some(p=>p.value<0)?-100:0
  const width=Math.max(420,records.length*90+50)
  const x=i=>records.length===1?width/2:65+i*(width-110)/(records.length-1)
  const y=v=>34+(100-v)*150/(100-low)
  return <div className="chart">
    <label>Percentual de pontos<select value={series} onChange={e=>set(Number(e.target.value))}>
      <option value="-1">Nota geral</option>
      {areas.map((a,i)=>records.some(m=>m.parts.some(p=>p.index===i))&&<option key={a} value={i}>{a}</option>)}
    </select></label>
    <div className="plot">
      <svg role="img" aria-label="Evolução da nota em porcentagem por simulado" viewBox={'0 0 '+width+' 225'} style={{minWidth:width}}>
        {[100,75,50,25,0,-25,-50,-75,-100].filter(v=>v>=low&&(low===0||v%50===0)).map(v=>
          <g key={v}><text x="42" y={y(v)+4} textAnchor="end">{v}%</text>
            <line x1="49" x2={width-15} y1={y(v)} y2={y(v)} stroke={v?'var(--edge)':'var(--line)'}/></g>)}
        <polyline points={points.map(p=>x(p.i)+','+y(p.value)).join(' ')} stroke="var(--main)" strokeWidth="3" fill="none"/>
        {points.map(p=><g key={p.i} textAnchor="middle">
          <title>{p.name} · {p.label}</title>
          <circle cx={x(p.i)} cy={y(p.value)} r="6" fill="var(--main)" stroke="white" strokeWidth="2"/>
          <text x={x(p.i)} y={y(p.value)-12}>{p.value.toLocaleString('pt-BR',{maximumFractionDigits:1})}%</text>
          <text x={x(p.i)} y="209">{p.label}</text>
        </g>)}
      </svg>
    </div>
  </div>
}
