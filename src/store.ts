import { create } from 'zustand'

export type BunnyMood = 'idle' | 'spotted' | 'sucked' | 'caught'

type GameState = {
  score: number
  captures: number
  combo: number
  timeLeft: number
  power: number
  started: boolean
  ended: boolean
  upgrade: boolean
  suction: boolean
  toast: string
  toastId: number
  start: () => void
  tick: () => void
  capture: (bonus: number) => void
  setSuction: (active: boolean) => void
  upgradeVacuum: () => void
  finish: () => void
  notify: (message: string) => void
  reset: () => void
}

const initial = {
  score: 0,
  captures: 0,
  combo: 0,
  timeLeft: 90,
  power: 1,
  started: false,
  ended: false,
  upgrade: false,
  suction: false,
  toast: '',
  toastId: 0,
}

export const useGame = create<GameState>((set, get) => ({
  ...initial,
  start: () => set({ started: true, ended: false }),
  tick: () => {
    const { timeLeft, started, ended } = get()
    if (!started || ended) return
    if (timeLeft <= 1) set({ timeLeft: 0, ended: true, suction: false })
    else set({ timeLeft: timeLeft - 1 })
  },
  capture: (bonus) => {
    const { combo, captures } = get()
    const nextCombo = combo + 1
    const chainBonus = Math.min(nextCombo - 1, 5) * 25
    set({
      captures: captures + 1,
      combo: nextCombo,
      score: get().score + 100 + chainBonus + bonus,
    })
  },
  setSuction: (suction) => set({ suction }),
  upgradeVacuum: () => {
    if (get().score < 500 || get().upgrade) return
    set({ score: get().score - 500, upgrade: true, power: 1.65 })
  },
  finish: () => set({ ended: true, suction: false }),
  notify: (toast) => set({ toast, toastId: get().toastId + 1 }),
  reset: () => set({ ...initial }),
}))