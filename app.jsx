import React, {useState, useEffect, useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {ChevronLeft, ChevronRight, Plus, X, Check, Trash2, Heart, CalendarDays, Sparkles, Pencil, CalendarPlus, Settings, Info} from 'lucide-react'
import '@fontsource/nunito/latin-600.css'
import '@fontsource/nunito/latin-800.css'
import './style.css'
import {Sidebar,Tasks,pages,BookList} from './sections'
import ServiceStatus from './ServiceStatus'
import Study from './Study'
import ExamDay from './ExamDay'
import {Reaction} from './Mascot'
import {latestResult} from './study.mjs'

const Compare=React.lazy(()=>import('./Compare'))
const categories = ['Pessoal','Trabalho','Estudos','Saúde','Concurso']
const isExam = item => item?.category==='Concurso'

function countdown(day,today){
  // ISO date-only strings represent UTC midnights, even across DST changes.
  const days = (Date.parse(day)-Date.parse(today))/86400000
  if(days<0) return 'Data passada'
  if(days===0) return 'É hoje!'
  if(days===1) return 'Falta 1 dia'
  const weeks = Math.floor(days/7), rest = days%7
  const detail = weeks+' semana'+(weeks===1?'':'s')+
    (rest?' e '+rest+' dia'+(rest===1?'':'s'):'')
  return 'Faltam '+days+' dias'+(weeks?' · '+detail:'')
}

const reactions=['Muito ruim · Reprovada','Mais ou menos','Tá indo bem','Muito bom','Arrasando!']
const number=n=>n.toLocaleString('pt-BR',{maximumFractionDigits:2})

function LatestMock({result}){
  const {day,points,max,percent,mood,failed,near}=result
  const info=['Último simulado · '+day.split('-').reverse().join('/'),reactions[mood],
    failed.length?'Abaixo do mínimo em '+failed.join(', '):'',
    near.length?'No mínimo ou na margem de atenção em '+near.join(', '):''].filter(Boolean).join(' · ')
  return <span className="latestMock" title={info} role="img" aria-label={info+' · '+number(points)+' de '+number(max)+' pontos · '+number(percent)+'%'}>
    <b>{number(points)}/{number(max)} · {number(percent)}%</b>
  </span>
}

const moodRules=[
  'Abaixo do mínimo em alguma área',
  'No mínimo ou na margem de atenção em alguma área, ou abaixo de 60%',
  'De 60% até menos de 80%',
  'De 80% a 90%',
  'Acima de 90%'
]

function MoodLegend({theme}){
  return <ol className="moodLegend" aria-label="Legenda das reações">
    {reactions.map((label,mood)=><li key={mood}>
      <Reaction theme={theme} mood={mood}/>
      <span><b>{label}</b><small>{moodRules[mood]}</small></span>
    </li>)}
  </ol>
}

function Exams({events,today,edit,day,expanded,setEvents,theme}){
  const [legend,setLegend]=useState(false)
  const exams = events.filter(isExam)
  const past = exams.filter(item=>item.day<today).reverse()
  const upcoming = exams.filter(item=>item.day>=today).sort((a,b)=>Number(b.focus&&b.day>today)-Number(a.focus&&a.day>today))
  const row = item=>{
    const result=expanded?latestResult(item.study):null
    return <div key={item.id} className="examBox">
    <button className={'exam'+(result?' hasMock':'')} onClick={()=>edit(item)}>
    <span><span className="examName"><b><time dateTime={item.day}>{item.day.split('-').reverse().join('/')}</time>{item.title}</b>
      {result&&<span className="examMascot"><Reaction theme={theme} mood={result.mood}/></span>}
      {result&&<LatestMock result={result}/>}
      {result&&<small>{item.notes||'Adicionar observações'}</small>}
    </span>
      {expanded&&!result&&<small>{item.notes||'Adicionar observações'}</small>}
    </span>
    <strong>{countdown(item.day,today)}</strong><Pencil size={15}/>
    </button>
    <ExamDay exam={item} today={today} setEvents={setEvents}/>
  </div>}
  return <section className="card exams">
    <nav><h2>{expanded?'Minhas provas':'Concursos'}</h2>
      <div className="examActions">
        {expanded&&<button className="iconButton" aria-expanded={legend} aria-label="Ver significado das reações" title="Ver significado das reações" onClick={()=>setLegend(!legend)}><Info size={18}/></button>}
        <button className="today" onClick={()=>edit({title:'',day,category:'Concurso',time:'00:00'})}><Plus size={18}/>Novo concurso</button>
      </div>
    </nav>
    {expanded&&legend&&<MoodLegend theme={theme}/>}
    {!exams.length && <p>Adicione a data da prova para acompanhar quantos dias e semanas faltam.</p>}
    {upcoming.map(row)}
    {!!past.length && <details><summary>Provas anteriores ({past.length})</summary>{past.map(row)}</details>}
  </section>
}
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
  const [route,setRoute] = useState(location.hash.slice(1))
  const settings = route==='configuracoes'
  const page = Object.hasOwn(pages,route)?route:null
  const [theme,setTheme] = useState('jaguar')
  const [themeError,setThemeError] = useState('')
  const [saving,setSaving] = useState(true)
  useEffect(()=>{
    const navigate = ()=>{
      setRoute(location.hash.slice(1))
      edit(null)
      window.scrollTo(0,0)
    }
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
  const [today,setToday] = useState(()=>key(new Date()))
  useEffect(()=>{
    let timer
    function update(){
      clearTimeout(timer)
      const now = new Date()
      setToday(key(now))
      const midnight = new Date(now).setHours(24,0,0,0)
      timer = setTimeout(update,midnight-now)
    }
    update()
    document.addEventListener('visibilitychange',update)
    return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',update)}
  },[])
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
      const {study,...event} = item
      const response = await fetch('/api/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(event)})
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
    <header><a className="brand" href="#agenda" title="Ir para a agenda"><img width="42" src="/icon.svg" alt=""/>MyPlanner</a>
      <ServiceStatus/>
      {settings||page ? <a href="#agenda"><ChevronLeft/>Voltar à agenda</a> : <>
        <a href="#configuracoes" title="Configurações" aria-label="Configurações"><Settings/></a>
        <button className="primary" onClick={add}><Plus/> Novo compromisso</button>
      </>}
    </header>
    <div className="workspace">
    <Sidebar page={page} theme={theme}/>
    <div className="content">
    {themeError && <p role="alert">{themeError}</p>}
    <section className="banner">
      <div><h1>{page?pages[page][0]:settings?'Configurações':'Minha agenda'} <Heart fill="currentColor"/></h1>
      {page?pages[page][1]:settings?'Deixe a agenda com a sua cara.':'Um dia de cada vez, no seu ritmo.'}</div>
      <img src={'/'+theme+'.svg'} alt={themes[theme][1]}/>
    </section>
    {page==='livros' && <BookList/>}
    {page && page!=='concursos' ? <Tasks key={page} topic={page}/> : settings ? <section className="card preferences">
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
    <Exams events={events} day={day} today={today} edit={edit} expanded={page==='concursos'} setEvents={setEvents} theme={theme}/>
    {page==='concursos' && <Study exams={events.filter(isExam)} today={today} setEvents={setEvents}/>}
    {page==='concursos' && <React.Suspense fallback={<p>Carregando diagrama…</p>}>
      <Compare exams={events.filter(isExam)} setEvents={setEvents}/>
    </React.Suspense>}
    {!page && <div className="layout">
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
              <div><small>{isExam(item)?'Concurso · '+countdown(item.day,today):item.time+' · '+item.category}</small>
              <div style={{textDecoration:item.done?'line-through':''}}>{item.title}</div></div><Pencil size={16}/>
            </button>
          </article>)}
        </> : <div className="empty">
          <div className="art"><Sparkles/><img src="/icon.svg" alt=""/><Heart size={18} fill="currentColor"/></div>
          <h3>Dia livre!</h3>Nenhum compromisso por aqui.
        </div>}
        <button className="outline" onClick={add}><CalendarPlus/> Adicionar compromisso</button>
      </section>
    </div>}
    {draft && <dialog ref={dialog} onCancel={()=>edit(null)}>
      <form onSubmit={e=>{e.preventDefault();save(draft)}}>
        <nav><h2>{draft.id?'Editar':'Novo'} {isExam(draft)?'concurso':'compromisso'}</h2><button type="button" aria-label="Fechar" onClick={()=>edit(null)}><X/></button></nav>
        <label>{isExam(draft)?'Nome do concurso':'Título'}<input autoFocus required pattern=".*\S.*" maxLength="120" placeholder={isExam(draft)?'Ex.: TJSP – Escrevente':'O que você vai fazer?'} {...field('title')}/></label>
        <div className="pair"><label>{isExam(draft)?'Data da prova':'Data'}<input required type="date" min="0100-01-01" max="9999-12-31" {...field('day')}/></label>
        {!isExam(draft) && <label>Horário<input required type="time" {...field('time')}/></label>}</div>
        {!isExam(draft) && <label>Categoria<select {...field('category')}>{categories.slice(0,4).map(c=><option key={c}>{c}</option>)}</select></label>}
        {isExam(draft) && <label>Observações<textarea maxLength={1000} rows={4} placeholder="Local, inscrição, edital…" value={draft.notes||''} onChange={e=>edit({...draft,notes:e.target.value})}/></label>}
        {error && <p role="alert">{error}</p>}
        <nav>{draft.id && <button type="button" disabled={busy} onClick={()=>confirm(isExam(draft)?'Excluir este concurso, seus simulados e registros de tarefas?':'Excluir este compromisso?') && save({...draft,delete:true})}><Trash2/>Excluir</button>}
        <button className="primary" disabled={busy}>Salvar</button></nav>
      </form>
    </dialog>}
    </>}
    </div>
    </div>
  </main>
}
createRoot(document.getElementById('root')).render(<App/>)
