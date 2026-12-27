import { useState } from 'react'

const STORAGE = 'pega-eu'
type Records = Record<number, number>   // fase -> melhor tempo, em quadros

function load(): Records {
  try { return JSON.parse(localStorage.getItem(STORAGE) ?? '{}') ?? {} } catch { return {} }
}
export function useRecords() {
  const [records, setRecords] = useState(load)
  const submit = (level: number, time: number) => {
    if (records[level] && records[level] <= time) return false
    const next = { ...records, [level]: time }
    setRecords(next)
    try { localStorage.setItem(STORAGE, JSON.stringify(next)) } catch { /* modo privado: só não salva */ }
    return true
  }
  return { records, submit }
}
