import React,{useState} from 'react'
import {areas,initial,topicsFor} from './study.mjs'

const label=e=>e.title+' · '+e.day.split('-').reverse().join('/')
const blank={source:0,target:0,external:'',fromTopic:'',toTopic:'',percent:50}

function Side({exam,index,topic,onIndex,onTopic,external}){
  const data=exam?.study||initial
  const topics=topicsFor(data,index)
  return <div className="compareSide">
    <strong>{exam?label(exam):external||'Concurso externo'}</strong>
    <label>Área<select value={index} onChange={e=>onIndex(Number(e.target.value))}>
      {areas.map((name,i)=>(i!==1||!exam||data.rules.extra||i===index||topicsFor(data,i).length>0)&&
        <option key={i} value={i}>{name}</option>)}
    </select></label>
    {exam?<label>Conteúdo<select value={topic} onChange={e=>onTopic(e.target.value)}>
      <option value="">Área inteira</option>
      {[...new Set([...topics,topic])].filter(Boolean).map(t=><option key={t}>{t}</option>)}
    </select></label>:<label>Conteúdo externo<input maxLength={120} placeholder="Área inteira" value={topic} onChange={e=>onTopic(e.target.value)}/></label>}
    <div className="chips">{topics.map(t=><button key={t} type="button" aria-pressed={t===topic}
      onClick={()=>onTopic(t===topic?'':t)}>{t}</button>)}</div>
    {exam&&!topics.length&&<small>Sem conteúdos cadastrados nesta área.</small>}
  </div>
}

function Similarity({value}){
  return <span className={'badge '+(value<40?'low':value<75?'near':'high')}>{value}% de semelhança</span>
}

export default function Compare({data,exam,exams,save}){
  const others=exams.filter(e=>e.id!==exam.id)
  const fresh={...blank,id:others[0]?.id??null}
  const [draft,set]=useState(fresh)
  const [editing,edit]=useState(-1)
  const patch=p=>set({...draft,...p})
  const links=data.links||[]
  const target=others.find(e=>e.id===draft.id)
  const reset=()=>{set(fresh);edit(-1)}
  const incoming=others.flatMap(e=>(e.study?.links||[]).filter(l=>l.id===exam.id)
    .map(l=>({...l,id:e.id,source:l.target,target:l.source,fromTopic:l.toTopic,toTopic:l.fromTopic,incoming:true})))
  function submit(e){
    e.preventDefault()
    const link={...draft,external:target?.title||draft.external.trim(),toTopic:draft.toTopic.trim()}
    const updated=links.slice()
    if(editing===-1) updated.push(link)
    else updated[editing]=link
    save({links:updated}).then(ok=>{if(ok)reset()})
  }
  return <>
    <h3>Comparar concursos</h3>
    <p>Compare áreas inteiras ou escolha um conteúdo de cada lado. Informe sua estimativa de semelhança.</p>
    <form onSubmit={submit}>
      <div className="studyFields">
        <label>Comparar com<select value={target?.id??''} onChange={e=>patch({id:Number(e.target.value)||null,external:'',target:0,toTopic:''})}>
          {others.map(e=><option key={e.id} value={e.id}>{label(e)}</option>)}
          <option value="">Concurso não cadastrado</option>
        </select></label>
        {!target&&<label>Nome do concurso externo<input required pattern=".*\S.*" maxLength={120} value={draft.external} onChange={e=>patch({external:e.target.value})}/></label>}
      </div>
      <div className="comparison">
        <Side exam={exam} index={draft.source} topic={draft.fromTopic} onIndex={source=>patch({source,fromTopic:''})} onTopic={fromTopic=>patch({fromTopic})}/>
        <Side exam={target} index={draft.target} topic={draft.toTopic} external={draft.external} onIndex={target=>patch({target,toTopic:''})} onTopic={toTopic=>patch({toTopic})}/>
      </div>
      <div className="studyActions">
        <label>Semelhança (%)<input required type="number" min="0" max="100" value={draft.percent}
          onChange={e=>patch({percent:e.target.value===''?'':Number(e.target.value)})}/></label>
        <Similarity value={draft.percent}/>
        {editing!==-1&&<button type="button" onClick={reset}>Cancelar</button>}
        <button className="primary">Salvar conexão</button>
      </div>
      <small>Rosa até 39% · amarelo de 40% a 74% · verde a partir de 75%</small>
    </form>
    <h3>Conexões salvas</h3>
    {!links.length&&!incoming.length&&<p>Nenhuma conexão para esta prova.</p>}
    {[...links,...incoming].map((l,i)=>{
      const other=others.find(e=>e.id===l.id)
      return <div className="connection" key={i}>
        <Similarity value={l.percent}/>
        <div>{areas[l.source]} {l.fromTopic} ↔ {other?label(other):l.external+' (externo)'} · {areas[l.target]} {l.toTopic}</div>
        {l.incoming?<small>Para editar, selecione {other.title} no plano de estudos.</small>:
          <div className="studyActions">
            <button onClick={()=>{edit(i);set({...l,id:other?.id??null})}}>Editar conexão</button>
            <button onClick={()=>{if(confirm('Excluir esta conexão?')) save({links:links.filter((_,k)=>k!==i)}).then(ok=>{if(ok)reset()})}}>Excluir conexão</button>
          </div>}
      </div>
    })}
  </>
}
