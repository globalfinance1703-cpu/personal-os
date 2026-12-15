import { useSyncExternalStore } from 'react'
import { getData, subscribe } from './lib/store'

export function useAppData() {
  return useSyncExternalStore(subscribe, getData, getData)
}
