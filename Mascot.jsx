import React from 'react'

const fur = {jaguar:'#ffc575',bunny:'#fffdf8',capybara:'#cb926c'}

function Face({theme,mood}){
  const bunny = theme==='bunny'
  const jaguar = theme==='jaguar'
  return <g fill={fur[theme]}>
    {bunny ? <>
      <path d="M30 37C4 -2 33 -9 42 30H54C63 -9 92 -2 66 37"/>
      <path stroke="#ffb4c8" strokeWidth="6" d="M27 13l6 14m36-14-6 14"/>
    </> : jaguar ? <>
      {[24,72].map(x=><g key={x}><circle cx={x} cy="30" r="12"/><circle cx={x} cy="30" r="6" fill="#ffaaa5"/></g>)}
    </> : <>
      <path d="M24 36Q11 19 23 19Q30 19 32 29M72 36Q85 19 73 19Q66 19 64 29"/>
    </>}
    <path d="M15 54Q15 25 48 25T81 54C81 83 15 83 15 54Z"/>
    {jaguar && <g fill="#905039" strokeWidth="2">
      <path d="M31 34q-6 1-4 6t8-2M65 34q6 1 4 6t-8-2M18 47q8-4 6 4l-5 2M78 47q-8-4-6 4l5 2"/>
      <circle cx="48" cy="34" r="3"/><circle cx="41" cy="39" r="1"/><circle cx="55" cy="39" r="1"/>
      <ellipse cx="48" cy="61" rx="15" ry="10" stroke="none" fill="#fff4d8"/>
      <path d="M45 55h6l-3 3Z"/>
    </g>}
    {theme==='capybara' ? <>
      <ellipse cx="48" cy="59" rx="14" ry="11" stroke="none" fill="#a66b51"/>
      <path fill="none" strokeWidth="2.5" d="M43 53l2 2m8-2-2 2"/>
      {mood==null&&<path fill="none" strokeWidth="2.5" d="M48 59v5m-5-1q5 3 10 0"/>}
      <ellipse cx="48" cy="20" rx="11" ry="8" fill="#ffad54"/>
      <path d="M48 12Q51 2 63 6Q59 14 48 12Z" fill="#94cf94" strokeWidth="2"/>
    </> : mood==null&&<path fill="none" strokeWidth="2.5" d="M41 59q3 6 7 0q4 6 7 0"/>}
    {mood==null&&<path strokeWidth="5" d="M34 49v2m28-2v2"/>}
    <path stroke="#f690a3" strokeWidth="5" d="M25 56h4m38 0h4"/>
    {mood!=null&&<Expression mood={mood}/>}
  </g>
}

function Expression({mood}){
  const mouths=['M41 66Q48 58 55 66','M43 63h10','M41 61Q48 68 55 61',
    'M40 60Q48 63 56 60Q48 76 40 60Z','M39 60H57Q48 79 39 60Z']
  return <g fill="none" strokeWidth="3">
    <path d={mouths[mood]} fill={mood>=3?'#ff92a6':'none'}/>
    {mood===0&&<>
      <path d="M28 47l10 5-10 2m40-7-10 5 10 2"/>
      <path fill="#82d4ff" stroke="#5989bf" strokeWidth="1.5" d="M30 55q-8 10 0 10t0-10M66 55q-8 10 0 10t0-10"/>
    </>}
    {mood===1&&<path d="M29 45l7-2m24 0 7 2M33 51v2m30-2v2" strokeWidth="4"/>}
    {mood===2&&<path d="M33 49v2m24 1q5-7 11 0" strokeWidth="4"/>}
    {mood===3&&<path d="M27 51q6-10 12 0m18 0q6-10 12 0" strokeWidth="4"/>}
    {mood===4&&[33,63].map(x=><path key={x} transform={'translate('+x+' 49)'}
      fill="#ffda52" strokeWidth="2" d="M0-8L3-3L9-2L5 2L6 8L0 5L-6 8L-5 2L-9-2L-3-3Z"/>)}
    {mood>=3&&<path d="M11 25v12m-6-6h12m68 4v12m-6-6h12" stroke="#e59628"/>}
  </g>
}

export function Reaction({theme,mood}){
  return <svg aria-hidden="true" viewBox="0 0 96 80" width="78" stroke="#664253"
    strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
    <Face theme={theme} mood={mood}/>
  </svg>
}

function Activity({topic,coat}){
  const paw=(x,y)=><ellipse cx={x} cy={y} rx="7" ry="6" fill={coat}/>
  switch(topic){
    case 'concursos':
      return <>
        <path fill="#fffaf0" d="M16 69h53l10 21H22Z"/>
        <path stroke="#73bda7" d="M28 78l4 4 7-9"/>
        <path stroke="#b6a5d2" d="M44 77h11M45 83h9"/>
        <g transform="rotate(34 70 65)">
          <path fill="#ffcc63" d="M65 42h11v35l-5 10-6-10Z"/>
          <rect x="65" y="39" width="11" height="10" rx="3" fill="#ff98b5"/>
          <path d="M65 76h11"/>
        </g>
        {paw(21,72)}{paw(72,70)}
      </>
    case 'viagens':
      return <>
        <path d="M36 71V60h24v11" fill="none"/>
        <path strokeWidth="5" d="M26 88v4m44-4v4"/>
        <rect x="17" y="67" width="62" height="22" rx="6" fill="#9adad8"/>
        <path d="M31 68v19m34-19v19"/>
        <path stroke="none" fill="#fff" d="M37 79l8-2-5-6 4-1 8 5 7-2q6 1 1 4l-7 2-4 7-4 1 2-7-8 3Z"/>
        {paw(23,68)}{paw(73,68)}
      </>
    case 'dinheiro':
      return <>
        <circle cx="48" cy="74" r="18" fill="#ffcf5e"/>
        <circle cx="48" cy="74" r="14" stroke="#fff0a8" fill="none"/>
        <path d="M54 68c-13-6-16 5-6 6s7 11-6 6m6-16v20" fill="none"/>
        {paw(29,76)}{paw(67,76)}
      </>
    case 'livros':
      return <>
        <path d="M12 59q19-3 36 6 17-9 36-6v26q-20-1-36 7-16-8-36-7Z" fill="#bb9ae7"/>
        <path d="M15 60q14-6 33 5 19-11 33-5M48 65v26" fill="none"/>
        <path d="M30 80Q16 69 26 67l4 3 4-3q10 2-4 13" fill="#fff4fa" stroke="none"/>
        <path d="M68 59v13l-5-3-4 5V61" fill="#ff9fb8" strokeWidth="2"/>
        {paw(14,75)}{paw(82,75)}
      </>
  }
}

export default function Mascot({theme,topic}){
  const tilt={concursos:-7,viagens:5,dinheiro:-4,livros:0}[topic]
  return <svg viewBox="0 0 96 96" aria-hidden="true" stroke="#664253" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
    <ellipse cx="48" cy="90" rx="34" ry="4" fill="#654058" opacity=".13" stroke="none"/>
    <path d="M20 83Q19 49 48 49T76 83Z" fill={fur[theme]}/>
    <g transform={'rotate('+tilt+' 48 50)'}><Face theme={theme}/></g>
    <Activity topic={topic} coat={fur[theme]}/>
  </svg>
}
