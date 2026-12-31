import React, {useState,useEffect} from 'react'
import {Plus,Check,Trash2,Pencil,BookOpen,RefreshCw,Maximize} from 'lucide-react'
import Mascot from './Mascot'

export const pages = {
  concursos: ['Concursos','Acompanhe as provas e suas observações.'],
  viagens: ['Viagens','Prepare a próxima aventura.','Reservar hospedagem'],
  dinheiro: ['Dinheiro','Organize suas tarefas financeiras.','Revisar despesas do mês'],
  livros: ['Livros','Planeje suas próximas leituras.','Devolver o livro à biblioteca']
}

export function Sidebar({page,theme}){
  return <nav className="sidebar card" aria-label="Seções">
    {Object.entries(pages).map(([id,[label]],index)=>
      <a key={id} href={'#'+id} aria-current={id===page?'page':undefined}>
        <span className={'c'+index}><Mascot theme={theme} topic={id}/></span>{label}
      </a>)}
  </nav>
}

export function BookList(){
  const [version,reload]=useState(0)
  const frame=React.useRef(null)
  return <section className="card booklist">
    <div className="bookbar">
      <h2><BookOpen/>BookList</h2>
      <a href="http://localhost:4200/" target="_blank" rel="noopener noreferrer">Abrir em nova aba</a>
      <button onClick={()=>reload(v=>v+1)} aria-label="Recarregar BookList" title="Recarregar BookList"><RefreshCw size={18}/></button>
      {document.fullscreenEnabled && <button onClick={()=>frame.current.requestFullscreen()}
        aria-label="Tela cheia" title="Tela cheia"><Maximize size={18}/></button>}
    </div>
    <iframe ref={frame} key={version} title="BookList" src="http://localhost:4200/"/>
    <small>Se a janela não carregar, execute BookList.cmd na pasta BookList e clique em Recarregar BookList.</small>
  </section>
}

export function Tasks({topic}){
  const [tasks,setTasks]=useState([])
  const [title,setTitle]=useState('')
  const [editing,setEditing]=useState(null)
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(true)
  async function load(){
    try{
      const response=await fetch('/api/tasks')
      if(!response.ok) throw Error()
      setTasks((await response.json()).filter(t=>t.topic===topic))
      setError('')
    }catch{setError('Não foi possível carregar as tarefas. Atualize a página.')}
    finally{setBusy(false)}
  }
  useEffect(()=>{load()},[])
  function reset(){setTitle('');setEditing(null)}
  async function save(item){
    setBusy(true)
    try{
      const response=await fetch('/api/tasks',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({...item,topic})})
      if(!response.ok) throw Error()
      if(!item.id || editing?.id===item.id) reset()
      await load()
    }catch{setError('Não foi possível salvar a tarefa. Tente de novo.');setBusy(false)}
  }
  const done=tasks.filter(t=>t.done).length
  return <section className="card tasks">
    <nav><h2>Lista de tarefas</h2><span>{done} de {tasks.length} concluídas</span></nav>
    <progress aria-label="Tarefas concluídas" value={done} max={tasks.length||1}/>
    <form onSubmit={e=>{e.preventDefault();save({...editing,title})}}>
      <input aria-label="Tarefa" maxLength={150} placeholder={'Ex.: '+pages[topic][2]}
        value={title} disabled={busy} onChange={e=>setTitle(e.target.value)}/>
      {editing && <button type="button" onClick={reset}>Cancelar</button>}
      <button disabled={busy||!title.trim()} className="primary">{editing?'Salvar':<><Plus size={18}/>Adicionar</>}</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {!busy&&!error&&!tasks.length && <p>Adicione sua primeira tarefa de {pages[topic][0].toLowerCase()}.</p>}
    {tasks.map(task=><article key={task.id}>
      <button disabled={busy||!!editing} className="check" aria-label={task.done?'Reabrir':'Concluir'}
        onClick={()=>save({...task,done:!task.done})}>{task.done && <Check size={16}/>}</button>
      <span>{task.done?<s>{task.title}</s>:task.title}</span>
      <button disabled={busy||!!editing} aria-label="Editar tarefa" onClick={()=>{setEditing(task);setTitle(task.title)}}><Pencil size={17}/></button>
      <button disabled={busy||!!editing} aria-label="Excluir tarefa" onClick={()=>confirm('Excluir esta tarefa?')&&save({...task,delete:true})}><Trash2 size={17}/></button>
    </article>)}
  </section>
}
