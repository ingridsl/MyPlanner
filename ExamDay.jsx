import React,{useState} from 'react'
import {Star,Minus,Plus} from 'lucide-react'
import {useStudySave} from './Study'
import {plan} from './study.mjs'

export default function ExamDay({exam,today,setEvents}){
  const {data,persist,busy,message,notify}=useStudySave(exam,setEvents)
  const [pending,lock]=useState(false)
  const total=data.log[today]||0
  const tasks=data.daily?.[today]||[]
  const checked=tasks.filter(t=>t.done).length
  const daily=plan(data,exam.day,today)
  const target=data.goal ? (daily.days?daily.target:null) : (tasks.length||null)
  const focusLabel=(exam.focus?'Remover foco de ':'Definir foco em ')+exam.title
  function adjust(delta){
    const log={...data.log,[today]:total+delta}
    if(!log[today]) delete log[today]
    persist({log})
  }
  async function focus(){
    const id=exam.focus?null:exam.id
    lock(true)
    notify('')
    try{
      const response=await fetch('/api/focus',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id})})
      if(!response.ok) throw Error()
      setEvents(all=>all.map(e=>({...e,focus:e.id===id})))
    }catch{notify('Não foi possível atualizar o foco. Confira se a prova é futura.')}
    finally{lock(false)}
  }
  return <>
    {exam.day>today&&<button className="focusExam" aria-pressed={!!exam.focus} disabled={pending}
      title={focusLabel} aria-label={focusLabel} onClick={focus}>
      <Star fill={exam.focus?'#ffcd56':'none'} size={22}/>
    </button>}
    {exam.day>=today&&<div className="dayCounter" role="group" aria-label={'Tarefas de '+exam.title}>
      <time dateTime={today}>Tarefas · {today.split('-').reverse().join('/')}</time>
      <button aria-label="Diminuir tarefas" title={checked&&total===checked?'Desmarque a tarefa na aba Tarefas':'Diminuir tarefas'}
        disabled={busy||total<=checked} onClick={()=>adjust(-1)}><Minus size={16}/></button>
      <output aria-live="polite" aria-label="Tarefas feitas e meta de hoje">
        {total}{target!==null&&<> de {target}</>}
      </output>
      <button aria-label="Aumentar tarefas" disabled={busy||total>=10000000} onClick={()=>adjust(1)}><Plus size={16}/></button>
      {target===null&&<small>{data.goal?'Prazo encerrado':'Sem meta definida'}</small>}
    </div>}
    {message&&<p role="alert">{message}</p>}
  </>
}
