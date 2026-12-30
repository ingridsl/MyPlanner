import React, {useState} from 'react'
import {areas,score,results,topicsFor,topicLimit} from './study.mjs'
import Minimum from './Minimum'
import {Plus,X} from 'lucide-react'

const emptyRow = topic=>({topic,right:0,wrong:0,blank:0})
const change = (items,i,value)=>items.map((item,j)=>j===i?value:item)

function createMock(rules,today){
  return {day:today,name:'',penalty:rules.penalty,board:rules.board,kind:rules.kind,
    parts:rules.areas.map((area,index)=>({index,weight:area.weight,rows:[emptyRow('')]}))
      .filter(p=>p.index!==1||rules.extra)}
}

export default function Mock({data,today,save,editing,cancel,grade}){
  const {rules}=data
  const [mock,set]=useState(()=>data.mocks[editing]||createMock(rules,today))
  const [error,warn]=useState('')
  const totals=results(mock)
  function submit(e){
    e.preventDefault()
    const parts=[]
    for(const part of mock.parts){
      const rows=part.rows.filter(r=>r.right+r.wrong+r.blank>0).map(r=>({...r,topic:r.topic.trim()}))
      if(!rows.length) return warn('Informe as questões de conhecimentos '+areas[part.index].toLowerCase()+'.')
      if(rows.length>1 && (rows.some(r=>!r.topic)||new Set(rows.map(r=>r.topic.toLowerCase())).size!==rows.length))
        return warn('Use um nome diferente para cada conteúdo da área.')
      parts.push({...part,rows})
    }
    const result={...mock,parts}
    save({mocks:editing===null?[...data.mocks,result]:change(data.mocks,editing,result)},0)
  }
  return <form onSubmit={submit}>
    <h3>{editing===null?'Novo simulado':'Editar simulado'}</h3>
    <p>{mock.board||'Banca não definida'} · {mock.kind} · {mock.penalty?'(Acertos − erros)':'Acertos'} × peso. Questões em branco valem zero.</p>
    <div className="studyFields">
      <label>Nome do simulado<input maxLength={120} placeholder="Ex.: Simulado 01" value={mock.name} onChange={e=>set({...mock,name:e.target.value})}/></label>
      <label>Data do simulado<input type="date" required max={today} value={mock.day} onChange={e=>set({...mock,day:e.target.value})}/></label>
    </div>
    {editing===null && data.mocks.some(m=>m.parts.some(p=>p.rows.some(r=>r.topic))) &&
      <label>Reaproveitar conteúdos de um simulado
        <select value="" onChange={e=>{
          const source=data.mocks[Number(e.target.value)]
          if(mock.parts.some(p=>p.rows.some(r=>r.topic||r.right||r.wrong||r.blank)) &&
            !confirm('Substituir os conteúdos e zerar os resultados deste formulário?')) return
          set({...mock,parts:mock.parts.map(p=>{
            const rows=source.parts.find(a=>a.index===p.index)?.rows
            return {...p,rows:rows?.map(r=>emptyRow(r.topic))||[emptyRow('')]}
          })})
        }}>
          <option value="" disabled>Escolha a lista para copiar sem as notas</option>
          {data.mocks.map((m,i)=>m.parts.some(p=>p.rows.some(r=>r.topic))&&
            <option key={i} value={i}>{m.name||'Simulado '+(i+1)} · {m.day.split('-').reverse().join('/')}</option>)}
        </select>
      </label>}
    <p>Use uma linha para o total da área ou uma por conteúdo. Preencha também as questões em branco para calcular o percentual.</p>
    {mock.parts.map((part,i)=>{
      const topics=topicsFor(data,part.index)
      const update=rows=>set({...mock,parts:change(mock.parts,i,{...part,rows})})
      return <section className="mockArea" key={part.index}>
        <div className="studyHeading"><strong>Conhecimentos {areas[part.index].toLowerCase()} · peso {part.weight}</strong>
          <b>{grade(totals.parts[i])}</b></div>
        <Minimum rules={rules} part={totals.parts[i]}/>
        <datalist id={'topics'+i}>{topics.map(t=><option key={t} value={t}/>)}</datalist>
        {part.rows.map((r,j)=>{
          const patch=values=>update(change(part.rows,j,{...r,...values}))
          return <div className="mockRow" key={j}>
            <label>Conteúdo<input list={'topics'+i} maxLength={topicLimit} placeholder={part.rows.length===1?'Área inteira':'Escolha ou digite'} value={r.topic} onChange={e=>patch({topic:e.target.value})}/></label>
            {Object.entries({right:'Acertos',wrong:'Erros',blank:'Em branco'}).map(([key,label])=>
              <label key={key}>{label}<input type="number" min="0" max="10000000" placeholder="0"
                value={r[key]||''} onChange={e=>patch({[key]:Number(e.target.value)})}/></label>)}
            <small>{grade(score([r],part.weight,mock.penalty))}</small>
            {part.rows.length>1&&<button aria-label="Remover conteúdo" type="button" onClick={()=>update(part.rows.filter((_,k)=>k!==j))}><X size={16}/></button>}
          </div>
        })}
        <div className="studyActions">
          <button type="button" onClick={()=>update([...part.rows,emptyRow('')])}><Plus size={16}/>Adicionar conteúdo</button>
          {!!topics.length&&part.rows.length===1&&!part.rows[0].topic&&!totals.parts[i].max&&
            <button type="button" className="today" onClick={()=>update(topics.map(emptyRow))}>Usar conteúdos cadastrados</button>}
        </div>
      </section>
    })}
    <h3>Nota geral · {grade(totals)}</h3>
    {error&&<p role="alert">{error}</p>}
    <div className="studyActions"><button type="button" onClick={cancel}>Cancelar</button>
      <button className="primary">Salvar simulado</button></div>
  </form>
}
