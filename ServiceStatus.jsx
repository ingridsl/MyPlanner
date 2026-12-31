import React, {useEffect,useRef,useState} from 'react'
import {Activity,ChevronDown,RefreshCw} from 'lucide-react'

export default function ServiceStatus(){
  const root=useRef(null)
  const trigger=useRef(null)
  const [open,setOpen]=useState(false)
  const [busy,setBusy]=useState(true)
  const [services,setServices]=useState(null)
  const [time,setTime]=useState('')
  const [revision,refresh]=useState(0)

  useEffect(()=>{
    const controller=new AbortController()
    const limit=setTimeout(()=>controller.abort(),8000)
    let active=true
    async function check(){
      setBusy(true)
      try{
        const response=await fetch('/api/services',{signal:controller.signal})
        if(!response.ok) throw Error()
        const items=await response.json()
        if(active) setServices(items)
      }catch{if(active) setServices(null)}
      finally{
        clearTimeout(limit)
        if(active){
          setTime(new Date().toLocaleTimeString('pt-BR'))
          setBusy(false)
        }
      }
    }
    check()
    return ()=>{active=false;clearTimeout(limit);controller.abort()}
  },[revision])

  useEffect(()=>{
    const timer=setInterval(()=>{if(!document.hidden) refresh(v=>v+1)},60000)
    if(!open) return ()=>clearInterval(timer)
    function outside(e){if(!root.current.contains(e.target)) setOpen(false)}
    function escape(e){
      if(e.key==='Escape'){setOpen(false);trigger.current.focus()}
    }
    document.addEventListener('pointerdown',outside)
    document.addEventListener('focusin',outside)
    document.addEventListener('keydown',escape)
    return ()=>{
      clearInterval(timer)
      document.removeEventListener('pointerdown',outside)
      document.removeEventListener('focusin',outside)
      document.removeEventListener('keydown',escape)
    }
  },[open])

  const failed=services?.some(s=>!s.online)
  const status=!services?(busy?'Verificando':'Sem dados'):failed?'Serviços indisponíveis':'Tudo online'
  return <div className="services" ref={root}>
    <button ref={trigger} aria-expanded={open} aria-label={'Serviços · '+status} title={'Serviços · '+status}
      onClick={()=>{if(!open&&!busy) refresh(v=>v+1);setOpen(!open)}}>
      <Activity size={19}/><span>Serviços</span>
      <i className={!services?'':failed?'offline':'online'}/><ChevronDown size={15}/>
    </button>
    {open && <section className="servicePanel card" aria-label="Sistemas e APIs">
      <div><strong>Sistemas e APIs</strong>
        <button aria-label="Verificar agora" title="Verificar agora" disabled={busy} onClick={()=>refresh(v=>v+1)}>
          <RefreshCw size={16}/>
        </button>
      </div>
      {services?.map(({name,kind,online})=><div key={kind+name}>
        <span>{name} · {kind}</span>
        <span><i className={online?'online':'offline'}/>{online?'Online':'Indisponível'}</span>
      </div>)}
      <small role="status">{busy?'Verificando…':services?'Última verificação às '+time:'Não foi possível verificar os serviços.'}</small>
    </section>}
  </div>
}
