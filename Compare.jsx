import React,{useState} from 'react'
import {areas,initial,topicsFor} from './study.mjs'

import {useStudySave} from './Study'
import {comparisons,manualLinks} from './similarity.mjs'
import Sankey from './Sankey'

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

function Editor({exam,target,index,setEvents,close}){
  const {data,persist,message,busy}=useStudySave(exam,setEvents)
  const links=data.links||[]
  const [draft,set]=useState(()=>({...blank,...links[index],id:target?.id??null}))
  const patch=p=>set({...draft,...p})
  async function submit(e){
    e.preventDefault()
    const link={...draft,external:target?.title||draft.external.trim(),toTopic:draft.toTopic.trim()}
    const updated=links.slice()
    if(index==null) updated.push(link)
    else updated[index]=link
    if(await persist({links:updated})) close()
  }
  async function remove(){
    if(confirm('Excluir esta conexão?')&&await persist({links:links.filter((_,i)=>i!==index)})) close()
  }
  return <form className="linkEditor" onSubmit={submit}>
    <fieldset disabled={busy}>
      <h3>{index==null?'Nova conexão':'Editar conexão'}</h3>
      {!target&&<label>Nome do concurso externo<input required pattern=".*\S.*" maxLength={120} value={draft.external} onChange={e=>patch({external:e.target.value})}/></label>}
      <div className="comparison">
        <Side exam={exam} index={draft.source} topic={draft.fromTopic} onIndex={source=>patch({source,fromTopic:''})} onTopic={fromTopic=>patch({fromTopic})}/>
        <Side exam={target} index={draft.target} topic={draft.toTopic} external={draft.external} onIndex={target=>patch({target,toTopic:''})} onTopic={toTopic=>patch({toTopic})}/>
      </div>
      <div className="studyActions">
        <label>Semelhança (%)<input required type="number" min="0" max="100" value={draft.percent}
          onChange={e=>patch({percent:e.target.value===''?'':Number(e.target.value)})}/></label>
        <Similarity value={draft.percent}/>
        {index!=null&&<button type="button" onClick={remove}>Excluir conexão</button>}
        <button type="button" onClick={close}>Cancelar</button>
        <button className="primary">Salvar conexão</button>
      </div>
      {message&&<p role="alert">{message}</p>}
    </fieldset>
  </form>
}

export default function Compare({exams,setEvents}){
  const [area,filter]=useState(-1)
  const [selected,select]=useState('')
  const [editing,edit]=useState(null)
  const pairs=comparisons(exams,area)
  const manual=manualLinks(exams)
  const active=pairs.find(p=>p.key===selected)||pairs[0]
  const source=exams.find(e=>e.id===editing?.left.id)
  const target=exams.find(e=>e.id===editing?.right?.id)
  const editor=source&&<Editor key={editing.key} exam={source} target={target} index={editing.index}
    setEvents={setEvents} close={()=>edit(null)}/>
  return <section className="study card similarity" aria-label="Semelhança entre concursos">
    <div className="studyHeading"><h2>Semelhança entre concursos</h2>
      <select aria-label="Área da comparação" value={area} onChange={e=>filter(Number(e.target.value))}>
        <option value="-1">Todas as áreas</option>
        {areas.map((name,i)=><option key={name} value={i}>{name}</option>)}
      </select>
    </div>
    {pairs.length ? <>
      <p>Cada faixa compara duas provas. Quanto mais larga, mais conteúdos em comum. Clique na faixa para ver os detalhes.</p>
      <div className="flowLegend">
        <span className="badge low">0 a 39%</span><span className="badge near">40 a 74%</span>
        <span className="badge high">75 a 100%</span><small>Sem dados quando falta uma lista</small>
      </div>
      <Sankey pairs={pairs} active={selected} select={select}/>
      <div className="pairInfo">
        <strong>{label(active.left)} ↔ {label(active.right)}</strong>
        {active.percent===null?<p>Adicione conteúdos às duas provas em Regras e conteúdos ou nos simulados.</p>:
          <p>{active.percent}% · {active.common.length} de {active.union} conteúdos distintos em comum{active.common.length?' — '+active.common.join(', '):''}</p>}
        <button className="today" onClick={()=>edit(active)}>Conectar áreas ou conteúdos</button>
      </div>
      {source&&editing.key===active.key&&editor}
      <small>O cálculo divide os conteúdos em comum pelo total de conteúdos distintos das duas provas. Nomes iguais contam uma vez, mesmo com diferenças de acentuação ou maiúsculas.</small>
    </> : <p>Cadastre pelo menos duas provas para comparar os conteúdos automaticamente.</p>}
    {exams.length>0&&<>
      <h3>Conexões manuais</h3>
      <p>As estimativas por área ou conteúdo ficam separadas do cálculo automático. Para registrar uma prova externa, use o botão do concurso relacionado.</p>
      <div className="chips">{exams.map(e=><button key={e.id} onClick={()=>edit({left:e,key:'ext-'+e.id})}>+ Externo · {label(e)}</button>)}</div>
      {source&&editing.key.startsWith('ext-')&&editor}
      <Sankey pairs={manual} active={manual.some(p=>p.key===selected)?selected:''} select={select}/>
      {manual.map(p=><div key={p.key} className={'connection'+(p.key===selected?' highlighted':'')}>
        <Similarity value={p.percent}/>
        <div>{label(p.left)} · {areas[p.link.source]} {p.link.fromTopic} ↔ {p.right.day?label(p.right):p.right.title+' (externo)'} · {areas[p.link.target]} {p.link.toTopic}</div>
        <button onClick={()=>edit(p)}>Editar conexão</button>
        {editing?.key===p.key&&editor}
      </div>)}
    </>}
  </section>
}
