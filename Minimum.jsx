import React from 'react'
import {areas,standing} from './study.mjs'

export default function Minimum({rules,part,latest}){
  const min=rules.areas[part.index].minimum
  const status=standing(part.points,min,rules.margin)
  if(!status||!part.max) return null
  return <span className={'badge '+status[0]}>
    {latest&&areas[part.index]+' · último simulado · '}
    {status[1]} · {Number(part.points.toFixed(2)).toLocaleString('pt-BR')} pts (mín. {min.toLocaleString('pt-BR')})
  </span>
}
