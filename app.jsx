import React, {useState, useEffect, useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {ChevronLeft, ChevronRight, Plus, X, Check, Trash2, Heart, CalendarDays, Sparkles, Pencil, CalendarPlus, Settings} from 'lucide-react'
import '@fontsource/nunito/latin-600.css'
import '@fontsource/nunito/latin-800.css'
import './style.css'

const categories = ['Pessoal','Trabalho','Estudos','Saúde']
const pad = n => String(n).padStart(2,'0')
const key = d => [String(d.getFullYear()).padStart(4,'0'),pad(d.getMonth()+1),pad(d.getDate())].join('-')
const format = (d,opts) => d.toLocaleDateString('pt-BR',opts)
const color = item => 'c'+categories.indexOf(item.category)
const themes = {
  jaguar: ['Rosa', 'Onça-pintada'],
  bunny: ['Laranja', 'Coelhinho'],
  capybara: ['Azul', 'Capivara']
}

function App(){
  const [settings,showSettings] = useState(location.hash==='#configuracoes')
  const [theme,setTheme] = useState('jaguar')
  const [themeError,setThemeError] = useState('')
  const [saving,setSaving] = useState(true)
  useEffect(()=>{
    const navigate = ()=>showSettings(location.hash==='#configuracoes')
    window.addEventListener('hashchange',navigate)
    loadTheme()
    return ()=>window.removeEventListener('hashchange',navigate)
  },[])
  async function loadTheme(choice){
    setSaving(true)
    try{
      const res = await fetch('/api/theme',choice ? {
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({theme:choice})
      } : {})
      if(!res.ok) throw Error()
      const value = choice || await res.json()
      if(!Object.hasOwn(themes,value)) throw Error()
      setTheme(value)
      setThemeError('')
    }catch{
      setThemeError(choice?'Não foi possível salvar o tema. Tente novamente.':'Não foi possível carregar o tema.')
    }finally{setSaving(false)}
  }
  useEffect(()=>{document.body.dataset.theme=theme},[theme])
  const [date,select] = useState(new Date())
  const [events,setEvents] = useState([])
  const [draft,edit] = useState(null)
  const [error,warn] = useState('')
  const [busy,lock] = useState(false)
  const dialog = useRef()
  const month = date.getMonth(), year = date.getFullYear()
  const day = key(date)
  const today = key(new Date())
  const start = new Date(year,month,1).getDay()
  const length = Math.ceil((start+new Date(year,month+1,0).getDate())/7)*7
  const byDay = new Map()
  for(const event of events){
    if(!byDay.has(event.day)) byDay.set(event.day,[])
    byDay.get(event.day).push(event)
  }
  const list = byDay.get(day)||[]
  const done = list.filter(e=>e.done).length
  async function refresh(){
    try{
      const response = await fetch('/api/events')
      if(!response.ok) throw Error()
      setEvents(await response.json())
      warn('')
    }catch{warn('Erro ao carregar a agenda. Atualize a página.')}
  }
  useEffect(()=>{refresh()},[])
  useEffect(()=>{if(draft && !dialog.current.open) dialog.current.showModal()},[draft])
  async function save(item){
    lock(true)
    try{
      const response = await fetch('/api/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(item)})
      if(!response.ok) throw Error()
      if(!item.delete) select(new Date(item.day+'T12:00'))
      edit(null)
      await refresh()
    }catch{warn('Não foi possível salvar. Confira os dados e tente novamente.')}
    finally{lock(false)}
  }
  const add = ()=>edit({day,time:'09:00',title:'',category:categories[0]})
  const field = name => ({value:draft[name],onChange:e=>edit({...draft,[name]:e.target.value})})
  return <main>
    <header><img width="42" src="/icon.svg" alt=""/>MyPlanner
      {settings ? <a href="#agenda"><ChevronLeft/>Voltar à agenda</a> : <>
        <a href="#configuracoes" title="Configurações" aria-label="Configurações"><Settings/></a>
        <button className="primary" onClick={add}><Plus/> Novo compromisso</button>
      </>}
    </header>
    {themeError && <p role="alert">{themeError}</p>}
    <section className="banner">
      <div><h1>{settings?'Configurações':'Minha agenda'} <Heart fill="currentColor"/></h1>
      {settings?'Deixe a agenda com a sua cara.':'Um dia de cada vez, no seu ritmo.'}</div>
      <img src={'/'+theme+'.svg'} alt={themes[theme][1]}/>
    </section>
    {settings ? <section className="card preferences">
      <h2>Tema e mascote</h2>
      <p>Escolha uma combinação. A agenda salva sua preferência automaticamente.</p>
      <div className="choices">
        {Object.entries(themes).map(([id,[name,animal]])=>
          <button key={id} data-theme={id} disabled={saving} aria-pressed={theme===id} onClick={()=>loadTheme(id)}>
            <img src={'/'+id+'.svg'} alt=""/>
            <span>{animal} · {name}</span>
            <span className="samples"><i/><i/><i/><i/></span>
            {theme===id && <Check/>}
          </button>)}
      </div>
    </section> : <>
    {error && !draft && <p role="alert">{error}</p>}
    <div className="layout">
      <section className="calendar card">
        <nav><h2>{format(date,{month:'long'})} {year}</h2>
          <button className="today" onClick={()=>select(new Date())}>Hoje</button>
          {[-1,1].map(n=><button key={n} aria-label={n<0?'Mês anterior':'Próximo mês'} onClick={()=>select(new Date(year,month+n,1))}>{n<0?<ChevronLeft/>:<ChevronRight/>}</button>)}
        </nav>
        <div className="grid">
          {'Dom Seg Ter Qua Qui Sex Sáb'.split(' ').map(w=><strong key={w}>{w}</strong>)}
          {Array.from({length},(_,i)=>{
            const d = new Date(year,month,i-start+1)
            const id = key(d)
            const items = byDay.get(id)||[]
            return <button key={id} aria-label={format(d,{dateStyle:'full'})+', '+items.length+' compromissos'} aria-pressed={day===id}
              className={month!==d.getMonth()?'out':id===today?'now':''} onClick={()=>select(d)}>
              <span>{d.getDate()}</span>
              <div className="dots">{[...new Set(items.map(color))].map(c=><i key={c} className={c}/>)}</div>
            </button>
          })}
        </div>
        <footer>{categories.map((c,i)=><span key={c}><i className={'c'+i}/>{c}</span>)}</footer>
      </section>
      <section className="card agenda">
        <h2><CalendarDays/>Agenda do dia</h2>
        <div className="subtitle">{format(date,{weekday:'long',day:'numeric',month:'long'})}</div>
        {list.length ? <>
          <div className="progress"><Sparkles size={17}/>{done} de {list.length} concluídos<progress max={list.length} value={done}/></div>
          {list.map(item=><article className={color(item)} key={item.id}>
            <button disabled={busy} aria-label={item.done?'Reabrir':'Concluir'} className="check" onClick={()=>save({...item,done:!item.done})}>{!!item.done && <Check size={16}/>}</button>
            <button className="details" onClick={()=>edit(item)}>
              <div><small>{item.time} · {item.category}</small>
              <div style={{textDecoration:item.done?'line-through':''}}>{item.title}</div></div><Pencil size={16}/>
            </button>
          </article>)}
        </> : <div className="empty">
          <div className="art"><Sparkles/><img src="/icon.svg" alt=""/><Heart size={18} fill="currentColor"/></div>
          <h3>Dia livre!</h3>Nenhum compromisso por aqui.
        </div>}
        <button className="outline" onClick={add}><CalendarPlus/> Adicionar compromisso</button>
      </section>
    </div>
    {draft && <dialog ref={dialog} onCancel={()=>edit(null)}>
      <form onSubmit={e=>{e.preventDefault();save(draft)}}>
        <nav><h2>{draft.id?'Editar':'Novo'} compromisso</h2><button type="button" aria-label="Fechar" onClick={()=>edit(null)}><X/></button></nav>
        <label>Título<input autoFocus required pattern=".*\S.*" maxLength="120" placeholder="O que você vai fazer?" {...field('title')}/></label>
        <div className="pair"><label>Data<input required type="date" min="0100-01-01" max="9999-12-31" {...field('day')}/></label>
        <label>Horário<input required type="time" {...field('time')}/></label></div>
        <label>Categoria<select {...field('category')}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
        {error && <p role="alert">{error}</p>}
        <nav>{draft.id && <button type="button" disabled={busy} onClick={()=>confirm('Excluir este compromisso?') && save({...draft,delete:true})}><Trash2/>Excluir</button>}
        <button className="primary" disabled={busy}>Salvar</button></nav>
      </form>
    </dialog>}
    </>}
  </main>
}
createRoot(document.getElementById('root')).render(<App/>)
