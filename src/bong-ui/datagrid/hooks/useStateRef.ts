import { useCallback, useRef, useState } from 'react'

/** State + ref luôn mới nhất: nhiều thao tác liên tiếp trong cùng 1 sự kiện vẫn đọc đúng giá trị */
export function useStateRef<V>(init: V | (() => V)) {
  const [state, setState] = useState(init)
  const ref = useRef(state)
  const set = useCallback((next: V | ((prev: V) => V)) => {
    const v = typeof next === 'function' ? (next as (p: V) => V)(ref.current) : next
    ref.current = v
    setState(v)
  }, [])
  return [state, set, ref] as const
}
