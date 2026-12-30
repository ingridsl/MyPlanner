import React,{useState} from 'react'
import {areas,initial,topicsFor,topicLimit} from './study.mjs'

import {useStudySave} from './Study'
import {manualLinks,directionsFor} from './similarity.mjs'
import Chord,{pct} from './Chord'
import Sankey from './Sankey'
import CsvReference from './CsvReference'

const label=e=>e.title+' · '+e.day.split('-').reverse().join('/')
const blank={source:0,target:0,external:'',fromTopic:'',toTopic:'',percent:''}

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
    </select></label>:<label>Conteúdo externo<input maxLength={topicLimit} placeholder="Área inteira" value={topic} onChange={e=>onTopic(e.target.value)}/></label>}
    <div className="chips">{topics.map(t=><button key={t} type="button" aria-pressed={t===topic}
      onClick={()=>onTopic(t===topic?'':t)}>{t}</button>)}</div>
    {exam&&!topics.length&&<small>Sem conteúdos cadastrados nesta área.</small>}
  </div>
}

function Similarity({value}){
  return <span className={'badge '+(value<40?'low':value<75?'near':'high')}>{value}% de semelhança</span>
}

function Editor({exam,target,index,setEvents,close,seed}){
  const {data,persist,message,busy}=useStudySave(exam,setEvents)
  const links=data.links||[]
  const [draft,set]=useState(()=>({...blank,...seed,...links[index],id:target?.id??null}))
  const dialog=React.useRef(null)
  React.useEffect(()=>{dialog.current.showModal()},[])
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
  return <dialog ref={dialog} className="linkDialog" onCancel={close}><form className="linkEditor" onSubmit={submit}>
    <fieldset disabled={busy}>
      <div className="studyHeading"><h3>{index==null?'Nova conexão':'Editar conexão'}</h3><button type="button" onClick={close} aria-label="Fechar conexão">✕</button></div>
      {draft.reason&&<p>Justificativa original do CSV · {draft.reason}</p>}
      {!target&&<label>Nome do concurso externo<input required pattern=".*\S.*" maxLength={120} value={draft.external} onChange={e=>patch({external:e.target.value})}/></label>}
      <div className="comparison">
        <Side exam={exam} index={draft.source} topic={draft.fromTopic} onIndex={source=>patch({source,fromTopic:''})} onTopic={fromTopic=>patch({fromTopic})}/>
        <Side exam={target} index={draft.target} topic={draft.toTopic} external={draft.external} onIndex={target=>patch({target,toTopic:''})} onTopic={toTopic=>patch({toTopic})}/>
      </div>
      <div className="studyActions">
        <label>Semelhança (%)<input required type="number" min="0" max="100" value={draft.percent}
          onChange={e=>patch({percent:e.target.value===''?'':Number(e.target.value)})}/></label>
        {draft.percent!==''&&<Similarity value={draft.percent}/>}
        {index!=null&&<button type="button" onClick={remove}>Excluir conexão</button>}
        <button type="button" onClick={close}>Cancelar</button>
        <button className="primary">Salvar conexão</button>
      </div>
      {message&&<p role="alert">{message}</p>}
    </fieldset>
  </form></dialog>
}

const endpoint=n=>n.exam.past?n.exam.title:[n.exam.title,areas[n.index],n.topic].filter(Boolean).join(' · ')
function PastEditor({exam,item,setEvents,close}){
  const {data,persist,busy,message}=useStudySave(exam,setEvents)
  const dialog=React.useRef(null)
  React.useEffect(()=>{dialog.current.showModal()},[])
  const entries=data.pastTopics||[]
  const matchesItem=t=>t.area===item.index&&t.topic===item.topic
  const marked=entries.find(matchesItem)
  const [confidence,setConfidence]=useState(marked?.confidence??'')
  async function submit(remove=false){
    const pastTopics=entries.filter(t=>!matchesItem(t))
    if(!remove){
      const entry={area:item.index,topic:item.topic}
      if(confidence!=='') entry.confidence=Number(confidence)
      pastTopics.push(entry)
    }
    if(await persist({pastTopics})) close()
  }
  return <dialog ref={dialog} onCancel={close}>
    <h2>Aprendizado passado</h2>
    <p>{endpoint(item)}</p>
    <form onSubmit={e=>{e.preventDefault();submit()}}>
      <label>Confiança no conteúdo (%)
        <input type="number" min="0" max="100" step="1" placeholder="De 0 a 100" value={confidence}
          onChange={e=>setConfidence(e.target.value)}/>
      </label>
      <small>Deixe em branco para mostrar apenas “Já vi”.</small>
      <div className="studyActions">
        {marked&&<button type="button" disabled={busy} onClick={()=>submit(true)}>Remover marcação</button>}
        <button type="button" disabled={busy} onClick={close}>Cancelar</button>
        <button disabled={busy} className="primary">{marked?'Salvar confiança':'Já estudei este conteúdo'}</button>
      </div>
    </form>
    {message&&<p role="alert">{message}</p>}
  </dialog>
}
const matches=(exam,area,topic,n)=>exam.id===n.exam.id&&area===n.index&&topic===n.topic

function Breakdown({bundle,open,close}){
  const dialog=React.useRef(null)
  React.useEffect(()=>{dialog.current.showModal()},[])
  return <dialog className="linkDialog" ref={dialog} onCancel={close}>
    <div className="studyHeading"><h2>Conexões entre áreas</h2>
      <button onClick={close} aria-label="Fechar detalhes">✕</button>
    </div>
    <p>{endpoint(bundle.a)} ↔ {endpoint(bundle.b)}</p>
    {bundle.items.map(p=><div className="allocation" key={p.key}>
      <span className={'badge '+(p.percent<40?'low':p.percent<75?'near':'high')}>{p.percent}%</span>
      <div>{p.left.title} · {p.link.fromTopic||'Área inteira'} → {p.right.title} · {p.link.toTopic||'Área inteira'}</div>
      <button onClick={()=>open(p)}>Editar</button>
    </div>)}
  </dialog>
}

function CoverageSelection({direction,onToggle}){
  const topics=direction.sections.flatMap(section=>section.topics)
  const included=topics.filter(topic=>!topic.excluded).length
  return <details className="coverageSelection">
    <summary>Escolher conteúdos do cálculo ({included} de {topics.length} incluídos)</summary>
    <p>Desmarque os conteúdos que deseja ignorar neste sentido. A seleção é temporária e não altera as conexões.</p>
    {direction.sections.map(section=><fieldset key={section.index}>
      <legend>{section.name}</legend>
      {section.topics.map(topic=><label className="toggle" key={topic.name}>
        <input type="checkbox" checked={!topic.excluded} onChange={e=>onToggle(direction.key,topic.name,e.target.checked)}/>
        {topic.name}
      </label>)}
    </fieldset>)}
  </details>
}

function Coverage({directions,direction,setRoute,onToggle}){
  if(!directions.length) return <p>Não há comparações com catálogo de conteúdos para mostrar.</p>
  const selected=direction||directions[0]
  const reverse=directions.find(d=>d.left===selected.right&&d.right===selected.left)
  return <div className="coverageView">
    <div className="studyHeading routePicker">
      <select aria-label="Sentido da cobertura" value={selected.key} onChange={e=>setRoute(e.target.value)}>
        {directions.map(d=><option key={d.key} value={d.key}>{d.left.title} → {d.right.title}</option>)}
      </select>
      {reverse&&<button className="today" onClick={()=>setRoute(reverse.key)}>⇄ Inverter sentido</button>}
      <b>{pct(selected.coverage)} de cobertura geral</b>
    </div>
    <CoverageSelection direction={selected} onToggle={onToggle}/>
    {selected.coverage==null&&<p role="status">Selecione ao menos um conteúdo para calcular a cobertura.</p>}
    <p>Quanto dos conteúdos de {selected.left.title} está associado a conteúdos de {selected.right.title}.</p>
    <p>Cada conteúdo incluído tem o mesmo peso. A cobertura de cada área é a média dos seus conteúdos incluídos; a geral é a média de todos eles, não das áreas. Clique nas áreas e nos conteúdos para ver os detalhes.</p>
    {selected.sections.map(section=><details className="coverageArea" key={section.index} open>
      <summary><b>{section.name}</b>{section.coverage==null?<span className="coverageEmpty">Sem conteúdos incluídos</span>:<progress max="100" value={section.coverage} aria-label={'Cobertura de '+section.name}/>}<strong>{pct(section.coverage)}</strong></summary>
      <small>{section.topics.filter(topic=>!topic.excluded).length} de {section.topics.length} conteúdos incluídos · média da área</small>
      {section.topics.map(topic=><details className="coverageTopic" key={topic.name}>
        <summary><span>{topic.name}{topic.excluded&&<small> · Fora do cálculo</small>}</span><progress max="100" value={topic.coverage} aria-label={'Cobertura de '+topic.name}/><strong>{pct(topic.coverage)}</strong></summary>
        <div className="coverageDetails">
          {topic.links.map((link,index)=><div className="allocation" key={index}>
            <b>{pct(link.percent)}</b><div>{link.toTopic}{link.reason&&<small>{link.reason}</small>}</div>
          </div>)}
          <div className="allocation"><b>{pct(100-topic.coverage)}</b><div>Sem cobertura por conexões registradas</div></div>
          {topic.total>100&&<small>A soma das conexões é {pct(topic.total)}; a cobertura é limitada a 100%.</small>}
        </div>
      </details>)}
    </details>)}
    <small>As parcelas são somadas supondo que não se sobrepõem, até o limite de 100% por conteúdo. Aprendizado passado e conexões de área inteira não entram no cálculo.</small>
  </div>
}

export default function Compare({exams,setEvents}){
  const [mode,toggle]=useState(0)
  const overview=mode===1
  const [bundle,show]=useState(null)
  const [showPast,setShowPast]=useState(()=>localStorage.getItem('planner.showPast')!=='false')
  const [showUnmatched,setShowUnmatched]=useState(()=>localStorage.getItem('planner.showMissing')!=='false')
  const [first,select]=useState(null)
  const [editing,edit]=useState(null)
  const [hint,inform]=useState('')
  const [excluded,setExcluded]=useState({})
  const directions=directionsFor(exams,excluded)
  const [route,setRoute]=useState('2-1')
  const direction=directions.find(d=>d.key===route)||(route==='other'?null:directions[0])
  const all=manualLinks(exams)
  const manual=all.filter(p=>direction?p.left===direction.left&&p.right===direction.right:!p.link.imported)
  const [missing,showMissing]=useState(null)
  function go(key){
    clear()
    setRoute(key)
    toggle(0)
  }
  const source=exams.find(e=>e.id===editing?.left.id)
  const target=exams.find(e=>e.id===editing?.right?.id)
  function clear(){
    select(null)
    inform('')
  }
  function toggleTopic(key,topic,included){
    setExcluded(previous=>{
      const items=previous[key]||[]
      return {...previous,[key]:included?items.filter(name=>name!==topic):[...items,topic]}
    })
  }
  function open(pair){
    clear()
    if(pair.missing) return showMissing(pair)
    if(pair.items) return show(pair)
    show(null)
    edit(pair.past?{left:pair.a.exam,pastItem:pair.a}:pair)
  }
  function pick(n){
    if(first?.key===n.key) return clear()
    if(!first){select(n);return}
    if(first.exam.past||n.exam.past){
      const item=first.exam.past?n:first
      if(!item.exam.day||!item.topic){
        select(first.exam.past?first:n)
        inform('Escolha um conteúdo específico de uma prova cadastrada.')
        return
      }
      open({left:item.exam,pastItem:item})
      return
    }
    if(first.exam.id===n.exam.id||(!first.exam.day&&!n.exam.day)){
      inform('Escolha um item de outra prova. Pelo menos uma das provas deve estar cadastrada.')
      return
    }
    const [a,b]=direction?(first.exam.id===direction.left.id?[first,n]:[n,first]):first.exam.day?[first,n]:[n,first]
    function same(p,x,y){
      return matches(p.left,p.link.source,p.link.fromTopic,x)&&matches(p.right,p.link.target,p.link.toTopic,y)
    }
    const existing=manual.find(p=>same(p,a,b)||same(p,b,a))
    open(existing||{left:a.exam,right:b.exam,seed:{source:a.index,fromTopic:a.topic,
      target:b.index,toTopic:b.topic,external:b.exam.title}})
  }
  return <section className="study card similarity" aria-label="Semelhança entre concursos">
    <div className="studyHeading"><h2>Semelhança entre concursos</h2>
      <div className="flowModes">{['Sankey','Por área','Referência CSV','Cordas','Cobertura'].map((name,i)=>
        <button key={name} aria-pressed={mode===i} onClick={()=>{toggle(i);clear()}}>{name}</button>)}</div>
    </div>
    {mode===2?<CsvReference manual={all}/>:mode===3?<Chord directions={directions} go={go}/>:mode===4?<Coverage directions={directions} direction={direction} setRoute={setRoute} onToggle={toggleTopic}/>:!exams.length?<p>Cadastre uma prova para começar a conectar conteúdos.</p>:<>
      {!!directions.length&&<div className="studyHeading routePicker">
        <select aria-label="Sentido da comparação" value={direction?.key||'other'} onChange={e=>{setRoute(e.target.value);clear()}}>
          {directions.map(d=><option key={d.key} value={d.key}>{d.left.title} → {d.right.title}</option>)}
          <option value="other">Outras conexões e conteúdos do planner</option>
        </select>
        {direction&&<>
          <button className="today" onClick={()=>{setRoute(direction.right.id+'-'+direction.left.id);clear()}}>⇄ Inverter sentido</button>
          <b>{pct(direction.coverage)} de cobertura</b>
        </>}
      </div>}
      {direction&&<CoverageSelection direction={direction} onToggle={toggleTopic}/>}
      {direction&&direction.coverage==null&&<p role="status">Selecione ao menos um conteúdo para calcular a cobertura.</p>}
      {overview?<p>Os números indicam quantas conexões você salvou entre cada par de áreas, incluindo as de conteúdos. Clique em uma faixa para ver os percentuais individuais. Para criar uma conexão, clique em duas áreas.</p>:
        <p>Clique em dois itens de provas diferentes e informe a semelhança. Para editar uma conexão, clique na faixa ou no percentual.</p>}
      {!overview&&<div className="flowLegend">
        <span className="badge low">0 a 39%</span><span className="badge near">40 a 74%</span>
        <span className="badge high">75 a 100%</span>
        {!overview&&<label className="badge pastBadge toggle pastToggle">
          <input type="checkbox" checked={showPast} onChange={e=>{
            clear()
            setShowPast(e.target.checked)
            localStorage.setItem('planner.showPast',String(e.target.checked))
          }}/>
          Mostrar aprendizado passado
        </label>}
        {direction&&<label className="badge missingBadge toggle pastToggle">
          <input type="checkbox" checked={showUnmatched} onChange={e=>{
            clear()
            setShowUnmatched(e.target.checked)
            localStorage.setItem('planner.showMissing',String(e.target.checked))
          }}/>
          Mostrar sem equivalência
        </label>}
        <small>{direction?(showUnmatched?'Cinza · Sem equivalência':'Sem equivalência oculta'):'Sem faixa = sem avaliação'}</small>
      </div>}
      {!overview&&direction&&<p>No conteúdo de origem, o percentual indica a soma das equivalências registradas, limitada a 100%.</p>}
      {!overview&&showPast&&<p>Já estudou um conteúdo? Clique nele e escolha <b>Aprendizado passado</b>. O percentual na faixa azul indica sua confiança nesse conteúdo.</p>}
      {bundle&&<Breakdown bundle={bundle} open={open} close={()=>show(null)}/>}
      {missing&&<dialog className="linkDialog" ref={d=>{if(d&&!d.open)d.showModal()}} onCancel={()=>showMissing(null)}>
        <h3>Sem equivalência · {missing.percent}%</h3>
        <b>{missing.a.topic}</b><p>{missing.missing.reason}</p>
        <button className="today" onClick={()=>showMissing(null)}>Fechar</button>
      </dialog>}
      {first&&<div className="flowChoice" role="status">
        <strong>{endpoint(first)}</strong>
        <span>{hint||(first.exam.past?'Escolha um conteúdo que já estudou.':'Escolha o outro item.')}</span>
        {showPast&&first.exam.day&&first.topic&&<button className="pastBadge" onClick={()=>open({left:first.exam,pastItem:first})}>
          {first.edges.some(e=>e.past)?'Rever aprendizado passado':'Aprendizado passado'}
        </button>}
        {first.exam.day&&!direction&&<button className="today" onClick={()=>open({left:first.exam,seed:{source:first.index,fromTopic:first.topic}})}>+ Concurso externo</button>}
        <button onClick={clear}>Cancelar</button>
      </div>}
      <Sankey key={direction?.key} exams={exams} overview={overview} showPast={showPast} showMissing={showUnmatched} first={first} pick={pick} edit={open} direction={direction}/>
      <small>{direction?'Cada conteúdo incluído tem o mesmo peso. As parcelas sem equivalência não entram na cobertura.':'Para vincular uma prova não cadastrada, clique em um item e depois em “+ Concurso externo”.'}</small>
      {!!manual.length&&<details>
        <summary>Conexões registradas ({manual.length})</summary>
        {manual.map(p=><div key={p.key} className="connection">
          <Similarity value={p.percent}/>
          <div>{label(p.left)} · {areas[p.link.source]} {p.link.fromTopic} → {p.right.day?label(p.right):p.right.title+' (externo)'} · {areas[p.link.target]} {p.link.toTopic}</div>
          <button onClick={()=>open(p)}>Editar conexão</button>
        </div>)}
      </details>}
      {source&&editing.pastItem&&<PastEditor exam={source} item={editing.pastItem} setEvents={setEvents} close={()=>edit(null)}/>}
      {source&&!editing.pastItem&&<Editor exam={source} target={target} index={editing.index} seed={editing.seed}
        setEvents={setEvents} close={()=>edit(null)}/>}
    </>}
  </section>
}
