import React, {useState} from 'react'
import {areas,initial,plan,score,results,topicLimit} from './study.mjs'
import './study.css'
import Mock from './Mock'
import Chart from './Chart'
import Minimum from './Minimum'
import TaskList from './TaskList'

const dateLabel = day=>day.split('-').reverse().join('/')
const fmt = n=>n.toLocaleString('pt-BR',{maximumFractionDigits:2})
const grade = s=>s.max?fmt(s.points)+' / '+fmt(s.max)+' · '+fmt(s.percent)+'%':'Sem questões'
const number = {type:'number',min:0,max:10000000,step:1,required:true}
const tabs=['Progresso','Regras e conteúdos','Simulados','Tarefas']

export default function Study({exams,today,setEvents}){
  const [selected,choose]=useState(null)
  const exam=exams.find(e=>e.id===selected)||exams.find(e=>e.focus&&e.day>today)||exams.find(e=>e.day>=today)||exams.at(-1)
  if(!exam) return null
  return <section className="study card">
    <div className="studyHeading"><h2>Plano de estudos</h2>
      <select aria-label="Concurso em acompanhamento" value={exam.id} onChange={e=>choose(Number(e.target.value))}>
        {exams.map(e=><option key={e.id} value={e.id}>{e.title} · {dateLabel(e.day)}</option>)}
      </select>
    </div>
    <Panel key={exam.id} exam={exam} today={today} setEvents={setEvents}/>
  </section>
}

export function useStudySave(exam,setEvents){
  const [busy,lock]=useState(false)
  const [message,notify]=useState('')
  const data=exam.study||initial
  async function persist(patch){
    const deadline=data.deadline>exam.day?exam.day:data.deadline
    const study={...data,deadline,...patch}
    lock(true)
    notify('')
    try{
      const response=await fetch('/api/study',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({id:exam.id,revision:exam.revision,study})})
      if(response.status===409) return notify('O concurso mudou em outra janela. Recarregue a página.')
      if(!response.ok) throw Error()
      setEvents(all=>all.map(e=>e.id===exam.id?{...e,study,revision:exam.revision+1}:e))
      return true
    }catch{notify('Não foi possível salvar. Confira os dados e tente novamente.')}
    finally{lock(false)}
  }
  return {persist,busy,message,notify,data}
}

function Panel({exam,today,setEvents}){
  const [tab,open]=useState(0)
  const {persist,busy,message,notify,data}=useStudySave(exam,setEvents)
  const [editing,setEditing]=useState(null)
  function navigate(index){
    setEditing(null)
    notify('')
    open(index)
  }
  async function save(patch,next=tab){
    if(await persist(patch)){
      navigate(next)
      notify('Alterações salvas.')
      return true
    }
  }
  const records=data.mocks.map((mock,index)=>({...mock,index,...results(mock)}))
    .sort((a,b)=>a.day.localeCompare(b.day))
  const props={data,exam,today,save}
  return <fieldset disabled={busy}>
    <nav className="studyTabs">{tabs.map((name,i)=><button key={name} aria-pressed={tab===i}
      onClick={()=>navigate(i)}>{name}</button>)}</nav>
    {message && <p role="status">{message}</p>}
    {tab===0 && <>
      <Daily {...props} key={today} setup={()=>navigate(3)}/>
      <div className="studyHeading"><h3>Evolução nos simulados</h3>
        <button className="today" onClick={()=>navigate(2)}>Novo simulado</button>
      </div>
      {records.length ? <>
        <div className="studyActions">{records.at(-1).parts.map(p=>
          <Minimum key={p.index} rules={data.rules} part={p} latest/>)}</div>
        <Chart records={records}/>
        <h3>Histórico</h3>
        {records.slice().reverse().map(m=><details key={m.index}>
          <summary>{dateLabel(m.day)} · {m.name||'Simulado'} · {grade(m)}</summary>
          <p>{m.penalty?'Uma errada anula uma certa':'Sem desconto por erro'}</p>
          {m.parts.map(p=><div key={p.index} className="areaSummary">
            <strong>{areas[p.index]} · peso {fmt(p.weight)} · {grade(p)}</strong>
            <Minimum rules={data.rules} part={p}/>
            {p.rows.map((r,i)=><div key={i}>{r.topic||'Área inteira'} · {r.right} certas, {r.wrong} erradas, {r.blank} em branco · {grade(score([r],p.weight,m.penalty))}</div>)}
          </div>)}
          <div className="studyActions">
            <button onClick={()=>{navigate(2);setEditing(m.index)}}>Editar simulado</button>
            <button onClick={()=>confirm('Excluir este simulado?')&&save({mocks:data.mocks.filter((_,i)=>i!==m.index)})}>Excluir simulado</button>
          </div>
        </details>)}
      </> : <p>Confira as regras e os pesos em <b>Regras e conteúdos</b>. O gráfico aparece ao salvar o primeiro simulado.</p>}
    </>}
    {tab===1 && <Rules {...props}/>}
    {tab===2 && <Mock {...props} grade={grade} editing={editing} cancel={()=>navigate(0)}/>}
    {tab===3 && <Goal {...props} key={today}/>}
  </fieldset>
}

function Rules({data,save}){
  const [rules,set]=useState(data.rules)
  const [topicError,warn]=useState('')
  const patch=values=>set({...rules,...values})
  function submit(e){
    e.preventDefault()
    const fields=new FormData(e.target)
    const updated=rules.areas.map((a,i)=>{
      if(i===1&&!rules.extra) return a
      const topics=fields.get('topics'+i).split(/[;\n]/).map(s=>s.trim().replace(/\\$/, '').trim()).filter(Boolean)
      const min=fields.get('minimum'+i)
      return {weight:Number(fields.get('weight'+i)),topics:[...new Set(topics)],minimum:min===''?null:Number(min)}
    })
    for(const [i,area] of updated.entries()){
      const long=area.topics.find(t=>t.length>topicLimit)
      if(long) return warn(areas[i]+' — “'+long.slice(0,50)+'…” excede o limite de '+topicLimit+' caracteres por conteúdo.')
    }
    warn('')
    save({rules:{...rules,areas:updated,margin:Number(fields.get('margin'))}},0)
  }
  return <form onSubmit={submit}>
    <div className="studyFields">
      <label>Banca<input list="boards" placeholder="Escolha ou digite a banca" maxLength={120}
        value={rules.board} onChange={e=>patch({board:e.target.value})}/></label>
      <datalist id="boards"><option value="FGV"/><option value="Cebraspe"/></datalist>
      <label>Tipo de prova<select value={rules.kind} onChange={e=>patch({kind:e.target.value})}>
        <option>ABCDE</option><option>Certo e errado</option>
      </select></label>
    </div>
    <div className="studyActions">
      <small>Bancas frequentes</small>
      {['FGV','Cebraspe'].map(board=><button type="button" className="today" key={board}
        onClick={()=>patch({board})}>{board}</button>)}
    </div>
    <label className="toggle"><input type="checkbox" checked={rules.penalty} onChange={e=>patch({penalty:e.target.checked})}/>Uma errada anula uma certa na mesma área</label>
    <label className="toggle"><input type="checkbox" checked={rules.extra} onChange={e=>patch({extra:e.target.checked})}/>Incluir conhecimentos complementares</label>
    <p>Separe os conteúdos por ponto e vírgula (;) ou use uma linha por conteúdo. Os pesos e a correção valem para os novos simulados.</p>
    <p>Informe os mínimos em pontos já ponderados. Deixe em branco para não avaliar a área. Os alertas usam os mínimos atuais, inclusive no histórico.</p>
    <label>Margem de atenção acima do mínimo (%)<input type="number" name="margin" required min="0" max="100" step="0.1" defaultValue={rules.margin??10}/></label>
    {areas.map((name,i)=><div className="ruleLine" key={name} hidden={i===1&&!rules.extra}>
      <label>Conhecimentos {name.toLowerCase()}<textarea rows={2} name={'topics'+i}
        placeholder={i===2?'Banco de dados; IA':'Conteúdos da área'} defaultValue={rules.areas[i].topics.join('; ')}/></label>
      <label>Peso<input type="number" name={'weight'+i} min="0.01" max="1000" step="0.01"
        disabled={i===1&&!rules.extra} required defaultValue={rules.areas[i].weight}/></label>
      <label>Mínimo<input type="number" name={'minimum'+i} min="0" max="10000000000" step="0.01"
        disabled={i===1&&!rules.extra} defaultValue={rules.areas[i].minimum??''}/></label>
    </div>)}
    {topicError&&<p role="alert">{topicError}</p>}
    <div className="studyActions"><button className="primary">Salvar regras</button></div>
  </form>
}

function Daily({data,exam,today,save,setup}){
  const p=plan(data,exam.day,today)
  if(!data.goal) return <div className="daily"><h3>Meta de tarefas</h3>
    <button className="today" onClick={setup}>Definir meta</button></div>
  const status=!p.remaining?'Meta atingida!':!p.days?'Prazo encerrado':!p.left?'Meta de hoje atingida!':
    'Falta'+(p.left===1?'':'m')+' '+p.left+' hoje'
  return <div className="daily">
    <div><h3>{status}</h3>
      <progress max={data.goal} value={p.done} aria-label="Tarefas do concurso"/>
      <div>{p.done} de {data.goal} feitas · até {dateLabel(p.end)}</div>
      {!!p.days && <small>Meta de hoje: {p.target}. {p.days>1?'Se encerrar agora, faça '+p.tomorrow+' por dia a partir de amanhã.':'Último dia.'}</small>}
    </div>
    <Log data={data} save={save} today={today} day={today}/>
  </div>
}

function Log({day,data,save,today}){
  return <form className="studyActions" onSubmit={e=>{
    e.preventDefault()
    const log={...data.log}
    const value=Number(e.target.elements.amount.value)
    if(value) log[day]=value
    else delete log[day]
    save({log})
  }}>
    <label>{day===today?'Total feito hoje':'Total do dia'}<input {...number} name="amount" key={data.log[day]||0}
      min={data.daily?.[day]?.filter(t=>t.done).length||0} defaultValue={data.log[day]||0}/></label>
    <button className="today">Registrar</button>
  </form>
}

function Goal({data,exam,today,save}){
  const [day,setDay]=useState(today)
  return <>
    <form onSubmit={e=>{
      e.preventDefault()
      const fields=new FormData(e.target)
      save({goal:Number(fields.get('goal')),deadline:fields.get('deadline')},0)
    }}>
      <div className="studyFields">
        <label>Total de tarefas<input {...number} name="goal" min="1" defaultValue={data.goal||''}/></label>
        <label>Prazo opcional<input type="date" name="deadline" max={exam.day} defaultValue={data.deadline>exam.day?exam.day:data.deadline}/></label>
      </div>
      <p>Sem outro prazo, a meta vai até {dateLabel(exam.day)}. O cálculo inclui hoje e o último dia.</p>
      <button className="primary">Salvar meta</button>
    </form>
    <h3>Registro diário</h3>
    <p>O total inclui as tarefas marcadas na lista. Um novo registro substitui o anterior. Desmarque as tarefas antes de zerar o dia.</p>
    <div className="studyActions">
      <label>Dia de estudo<input type="date" value={day} onChange={e=>setDay(e.target.value||today)}/></label>
      {day&&day<=today&&<Log key={day} day={day} today={today} data={data} save={save}/>}
    </div>
    <TaskList data={data} exam={exam} today={today} day={day} choose={setDay} save={save}/>
  </>
}
