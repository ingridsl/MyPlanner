import React,{useState} from 'react'
import {Trash2} from 'lucide-react'
import {plan,forecast} from './study.mjs'

const dateLabel=d=>d.split('-').reverse().join('/')

export default function TaskList({data,exam,today,save,day,choose}){
  const [offset,move]=useState(0)
  const [name,setName]=useState('')
  const daily=data.daily||{}
  const tasks=daily[day]||[]
  const p=plan(data,exam.day,today)
  const start=offset>=p.days?0:offset
  const days=[...new Set([...Object.keys(daily),...Object.keys(data.log)])].sort()
  function update(list){
    const next={...daily,[day]:list}
    if(!list.length) delete next[day]
    const log={...data.log}
    const checked=rows=>rows.filter(t=>t.done).length
    const count=(log[day]||0)+checked(list)-checked(tasks)
    if(count) log[day]=count
    else delete log[day]
    return save({daily:next,log})
  }
  return <div className="examPlan">
  {data.goal>0&&p.days>0&&<>
    <p>Previsão se cumprir a meta de hoje</p>
    <div className="chips">
      {start>0&&<button onClick={()=>move(start-7)}>Semana anterior</button>}
      {forecast(p,today,start).map(entry=><button key={entry.day} aria-pressed={day===entry.day}
        onClick={()=>choose(entry.day)}>{dateLabel(entry.day).slice(0,5)} · {entry.target} {entry.target===1?'tarefa':'tarefas'}</button>)}
      {start+7<p.days&&<button onClick={()=>move(start+7)}>Próxima semana</button>}
    </div>
  </>}
  <div className="chips">
    <button onClick={()=>choose(today)}>Hoje</button>
    {days.map(d=><button key={d} aria-pressed={d===day} onClick={()=>choose(d)}>
      {dateLabel(d)} · {data.log[d]||0} {data.log[d]===1?'feita':'feitas'}{daily[d]?.length?' · '+daily[d].filter(t=>!t.done).length+' pendentes':''}
    </button>)}
  </div>
  {tasks.map((t,i)=><div key={i} className="taskLine">
    <label><input type="checkbox" checked={t.done} disabled={day>today}
      onChange={()=>update(tasks.map((a,j)=>j===i?{...a,done:!a.done}:a))}/>{t.done?<s>{t.name}</s>:t.name}</label>
    <button aria-label={'Excluir tarefa '+t.name} onClick={()=>confirm('Excluir a tarefa e descontar sua conclusão, se marcada?')&&update(tasks.filter((_,j)=>i!==j))}><Trash2 size={16}/></button>
  </div>)}
  {day<=p.end ? <form className="studyActions" onSubmit={async e=>{
    e.preventDefault()
    if(name.trim()&&await update([...tasks,{name:name.trim(),done:false}])) setName('')
  }}>
    <label>Nova tarefa<input maxLength={120} required placeholder="Ex.: Revisar banco de dados" value={name} onChange={e=>setName(e.target.value)}/></label>
    <button className="today" disabled={!name.trim()}>Adicionar tarefa</button>
  </form>:<p>Escolha uma data até {dateLabel(p.end)} para adicionar tarefas.</p>}
  <small>Marcar uma tarefa soma 1 ao total do dia. Se já registrou o total manualmente, ajuste-o em Tarefas.</small>
  </div>
}
