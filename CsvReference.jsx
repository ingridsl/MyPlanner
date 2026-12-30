import React,{useEffect,useState} from 'react'

function Direction({group,manual}){
  const {source,target,topics}=group
  const [query,search]=useState('')
  const recorded=manual.filter(p=>p.left.title===source&&p.right.title===target)
  const exact=(from,to,value)=>recorded.some(p=>p.link.fromTopic===from&&p.link.toTopic===to&&p.percent===value)
  const links=topics.flatMap(([from,rows])=>rows.filter(([to])=>to).map(([to,value])=>exact(from,to,value)))
  const visible=topics.filter(([from,rows])=>[from,...rows.map(([to])=>to||'Sem equivalência')]
    .some(t=>t.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())))
  return <details className="direction">
    <summary><b>{source} → {target}</b> · {topics.length} conteúdos de origem · {links.length} equivalências</summary>
    <div className="studyHeading">
      <span className="badge high">{links.filter(Boolean).length} de {links.length} coincidem com o cadastro</span>
      <input type="search" placeholder="Buscar conteúdo" aria-label={'Buscar em '+source+' para '+target}
        value={query} onChange={e=>search(e.target.value)}/>
    </div>
    {!visible.length&&<p>Nenhum conteúdo encontrado.</p>}
    {visible.map(([from,rows])=>{
      const coverage=rows.reduce((sum,[to,value])=>sum+(to?value:0),0)
      return <details key={from} className="coverage">
        <summary><span>{from}</span>
          <span className="bar"><span style={{width:coverage+'%'}}/></span>
          <strong>{coverage}%</strong>
        </summary>
        {rows.map(([to,value,why],i)=><div className="allocation" key={i}>
          <b>{value}%</b>
          <div><strong>{to||'Sem equivalência'}</strong>
            {to&&(exact(from,to,value)?<span className="badge high">Já registrada</span>:
              <span className="badge near">Sem registro idêntico</span>)}
            <div>{why}</div>
          </div>
        </div>)}
      </details>
    })}
  </details>
}

export default function CsvReference({manual}){
  const [groups,set]=useState(null)
  useEffect(()=>{
    fetch('/equivalencias.json').then(r=>r.json()).then(set).catch(()=>set([]))
  },[])
  return <div className="reference">
    <p>Estimativas do CSV da ANPD, BACEN e DPDF. Cada barra mostra quanto do conteúdo de origem foi associado ao destino. Abra a barra para ver a distribuição e as justificativas.</p>
    <p>O sentido importa. A marca “Já registrada” exige os mesmos nomes, sentido e percentual no planner. Consultar o arquivo não cria conexões.</p>
    {!groups?<p>Carregando…</p>:!groups.length?<p role="alert">Não foi possível abrir a referência.</p>:
      groups.map(g=><Direction group={g} manual={manual} key={g.source+g.target}/>)}
  </div>
}
