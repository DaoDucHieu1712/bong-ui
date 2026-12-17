import { useEffect, useMemo, useRef, useState } from 'react'
import { countConditions, norm, testGroup, type FilterGroup } from '../../core/filtering'
import { fmtMsg, type GridMessages } from '../../core/i18n'
import type { DataSource, GridSchema, Row, RowKey, SortState } from '../types'
import type { GridColumnsApi } from './useGridColumns'
import { setKey, type RowModelApi } from './useRowModel'

// ② (b) TRUY VẤN — tìm kiếm (debounce), lọc cột, lọc nâng cao, sort nhiều cột, nhóm, phân trang
export function useGridQuery<T extends Row>(S: GridSchema<T>) {
  const [searchText, setSearchText] = useState('')
  const [search, setSearch] = useState('')
  useEffect(() => {
    if (searchText === search) return
    const tm = setTimeout(() => setSearch(searchText), 250)
    return () => clearTimeout(tm)
  }, [searchText])
  const [colFilters, setColFilters] = useState<Record<string, FilterGroup>>({})
  const [advFilter, setAdvFilter] = useState<FilterGroup>({ logic: 'and', conditions: [] })
  const combinedFilter = useMemo<FilterGroup | null>(() => {
    const conds = [...Object.values(colFilters), ...(countConditions(advFilter) ? [advFilter] : [])]
    return conds.length ? { logic: 'and', conditions: conds } : null
  }, [colFilters, advFilter])
  const [sorts, setSorts] = useState<SortState[]>(() => (S.defaultSort ? [...S.defaultSort] : []))
  const [groupBy, setGroupBy] = useState<string[]>(() => (S.groupBy ? ([] as string[]).concat(S.groupBy) : []))
  const [groupPanelOpen, setGroupPanelOpen] = useState(!!S.groupPanel)
  const pagingCfg = S.pagination ? (typeof S.pagination === 'object' ? S.pagination : {}) : null
  const infinite = pagingCfg?.mode === 'infinite'
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(pagingCfg?.pageSize ?? 20)
  // đổi điều kiện → về trang 1
  const sig = JSON.stringify([search, combinedFilter, sorts, groupBy])
  const lastSig = useRef(sig)
  if (lastSig.current !== sig) {
    lastSig.current = sig
    if (page !== 1) setPage(1)
  }
  const activeFilterCount = Object.keys(colFilters).length + (countConditions(advFilter) ? 1 : 0) + (search ? 1 : 0)
  const clearAllFilters = () => {
    setColFilters({})
    setAdvFilter({ logic: 'and', conditions: [] })
    setSearchText('')
    setSearch('')
  }
  return {
    searchText, setSearchText, search, setSearch, colFilters, setColFilters, advFilter, setAdvFilter, combinedFilter, activeFilterCount, clearAllFilters,
    sorts, setSorts, groupBy, setGroupBy, groupPanelOpen, setGroupPanelOpen, pagingCfg, infinite, page, setPage, pageSize, setPageSize,
  }
}
export type GridQueryApi<T extends Row> = ReturnType<typeof useGridQuery<T>>

// ② (c) DỮ LIỆU PHÍA SERVER — huỷ request cũ (AbortController), nối trang khi cuộn vô hạn
export function useServerData<T extends Row>(dataSource: DataSource<T> | undefined, q: GridQueryApi<T>) {
  const [rows, setRows] = useState<T[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const ctrl = useRef<AbortController | null>(null)
  const rowsRef = useRef(rows)
  rowsRef.current = rows
  const fetchServer = async (append = false) => {
    if (!dataSource) return
    ctrl.current?.abort()
    const my = (ctrl.current = new AbortController())
    const nextPage = append ? Math.floor(rowsRef.current.length / q.pageSize) + 1 : q.infinite ? 1 : q.page
    setLoading(true)
    setLoadingMore(append)
    setError('')
    try {
      const res = await dataSource({ page: nextPage, pageSize: q.pageSize, offset: (nextPage - 1) * q.pageSize, sort: q.sorts, filter: q.combinedFilter, search: q.search, signal: my.signal })
      if (my.signal.aborted) return
      setRows((prev) => (append ? [...prev, ...res.rows] : res.rows))
      setTotal(res.total)
    } catch (err: any) {
      if (err?.name !== 'AbortError' && !my.signal.aborted) setError(err?.message ?? String(err))
    } finally {
      if (ctrl.current === my) {
        setLoading(false)
        setLoadingMore(false)
      }
    }
  }
  const pageDep = q.infinite ? 0 : q.page
  useEffect(() => {
    if (dataSource) fetchServer(false)
  }, [dataSource, pageDep, q.pageSize, JSON.stringify(q.sorts), JSON.stringify(q.combinedFilter), q.search])
  useEffect(() => () => ctrl.current?.abort(), [])
  return { on: !!dataSource, rows, setRows, total, loading, loadingMore, error, fetchServer }
}
export type ServerApi<T extends Row> = ReturnType<typeof useServerData<T>>

// ② (d) ĐƯỜNG ỐNG HIỂN THỊ — lọc → sort → nhóm / cây → trang → danh sách dòng vẽ
export type DRow<T extends Row> =
  | { t: 'row'; key: RowKey; row: T; depth: number; hasChildren: boolean; open: boolean; num: number; frozen?: boolean }
  | { t: 'group'; key: string; label: string; field: string; value: any; depth: number; rows: T[]; open: boolean }
  | { t: 'gfoot'; key: string; label: string; depth: number; rows: T[] }
  | { t: 'detail'; key: string; row: T; rowKey: RowKey }
  | { t: 'more'; key: string }
export type DataRow<T extends Row> = Extract<DRow<T>, { t: 'row' }>

export function useGridPipeline<T extends Row>(
  S: GridSchema<T>, source: T[], q: GridQueryApi<T>, server: ServerApi<T>, cols: GridColumnsApi<T>, m: RowModelApi<T>,
  ctx: { locale: string; t: GridMessages; hasDetail: boolean },
) {
  const { mode, keyOf, kids, cellValue, displayText } = m
  const collator = useMemo(() => new Intl.Collator(ctx.locale, { numeric: true, sensitivity: 'base' }), [ctx.locale])
  const cmp = (a: any, b: any) => {
    if (a == null && b == null) return 0
    if (a == null || a === '') return 1
    if (b == null || b === '') return -1
    if (a instanceof Date || b instanceof Date) return +new Date(a) - +new Date(b)
    if (typeof a === 'number' && typeof b === 'number') return a - b
    if (typeof a === 'boolean' || typeof b === 'boolean') return Number(a) - Number(b)
    return collator.compare(String(a), String(b))
  }
  // chuỗi tìm kiếm của mỗi dòng (cache theo object dòng; đổi cột / ngôn ngữ → làm mới)
  const textCache = useMemo(() => new WeakMap<object, string>(), [cols.leafCols, ctx.locale])
  const matchSearch = (r: T) => {
    const qq = norm(q.search)
    if (!qq) return true
    let txt = textCache.get(r)
    if (txt === undefined) {
      txt = norm(cols.leafCols.map((c) => displayText(c, r)).join(' '))
      textCache.set(r, txt)
    }
    return qq.split(/\s+/).every((tok) => txt!.includes(tok))
  }
  const passes = (r: T) => matchSearch(r) && (!q.combinedFilter || testGroup(q.combinedFilter, r, m.access))
  const sortList = (list: T[]): T[] => {
    if (!q.sorts.length || server.on) return list
    const specs = q.sorts
      .map((s) => ({ s, c: cols.colByKey.get(s.key) }))
      .filter((x) => x.c)
      .map(({ s, c }) => ({ dir: s.order === 'asc' ? 1 : -1, get: c!.sortValue ?? ((r: T) => cellValue(c!, r)) }))
    return list
      .map((r, i) => ({ r, i, k: specs.map((sp) => sp.get(r)) }))
      .sort((a, b) => {
        for (let j = 0; j < specs.length; j++) {
          const d = cmp(a.k[j], b.k[j])
          if (d) return d * specs[j].dir
        }
        return a.i - b.i
      })
      .map((x) => x.r)
  }
  const grouping = q.groupBy.length > 0 && mode !== 'tree'

  const treeKeep = useMemo(() => {
    if (mode !== 'tree' || (!q.search && !q.combinedFilter)) return null
    const keep = new Set<RowKey>()
    const walk = (list: T[]): boolean => {
      let any = false
      list.forEach((r) => {
        const kidHit = walk(kids(r))
        if (passes(r) || kidHit) {
          keep.add(keyOf(r))
          any = true
        }
      })
      return any
    }
    walk(source)
    return keep
  }, [mode, source, q.search, q.combinedFilter, m.access, m.lazyKids])

  const filteredRows = useMemo(
    () => (server.on || mode === 'tree' ? source : sortList(source.filter(passes))),
    [server.on, mode, source, q.search, q.combinedFilter, q.sorts, m.access, cols.leafCols],
  )
  const countTree = (list: T[]): number => list.reduce((n, r) => n + 1 + countTree(kids(r)), 0)
  const totalCount = server.on ? server.total : mode === 'tree' ? countTree(source) : source.length
  const filteredCount = server.on ? server.total : mode === 'tree' ? (treeKeep ? treeKeep.size : totalCount) : filteredRows.length
  const paged = !!q.pagingCfg && !server.on && mode !== 'tree'
  const pageRows = useMemo(() => {
    if (!paged) return filteredRows
    if (q.infinite) return filteredRows.slice(0, q.page * q.pageSize)
    return filteredRows.slice((q.page - 1) * q.pageSize, q.page * q.pageSize)
  }, [filteredRows, paged, q.infinite, q.page, q.pageSize])

  // mở / đóng (cây, nhóm, chi tiết)
  const [expandMode, setExpandMode] = useState<'default' | 'all' | 'none'>('default')
  const [toggled, setToggled] = useState(() => new Set<RowKey | string>())
  const defaultOpen = (depth: number) =>
    expandMode === 'all' ? true : expandMode === 'none' ? false : !!S.defaultExpandAll || depth < (S.defaultExpandDepth ?? (grouping ? 99 : 0))
  const isOpen = (k: RowKey | string, depth: number) => (treeKeep ? true : defaultOpen(depth) !== toggled.has(k))
  const toggleNode = async (k: RowKey | string, row?: T) => {
    setToggled((s) => {
      const n = new Set(s)
      n.has(k) ? n.delete(k) : n.add(k)
      return n
    })
    if (row && S.loadChildren && !kids(row).length && m.canHaveKids(row) && !m.loadingKids.has(k as RowKey)) {
      m.setLoadingKids((l) => new Set(l).add(k as RowKey))
      try {
        const res = await S.loadChildren(row)
        m.setLazyKids((lk) => new Map(lk).set(k as RowKey, res))
      } finally {
        m.setLoadingKids((l) => {
          const n = new Set(l)
          n.delete(k as RowKey)
          return n
        })
      }
    }
  }
  const expandAll = () => (setExpandMode('all'), setToggled(new Set()))
  const collapseAll = () => (setExpandMode('none'), setToggled(new Set()))
  const [detailOpen, setDetailOpen] = useState(() => new Set<RowKey>())
  const toggleDetail = (k: RowKey) =>
    setDetailOpen((s) => {
      const n = new Set(s)
      n.has(k) ? n.delete(k) : n.add(k)
      return n
    })

  // dòng ghim / dòng cố định đầu bảng
  const [pinnedRowKeys, setPinnedRowKeys] = useState<RowKey[]>([])
  const frozenEnabled = !grouping && mode !== 'tree'
  const frozenRows = useMemo<DataRow<T>[]>(() => {
    if (!frozenEnabled) return []
    const byKey = new Map(filteredRows.map((r) => [keyOf(r), r]))
    const pinnedList = pinnedRowKeys.map((k) => byKey.get(k)).filter(Boolean) as T[]
    const n = S.frozenRows ?? 0
    const firstN = n ? pageRows.filter((r) => !pinnedRowKeys.includes(keyOf(r))).slice(0, n) : []
    return [...pinnedList, ...firstN].map((row) => ({ t: 'row' as const, key: keyOf(row), row, depth: 0, hasChildren: false, open: false, num: filteredRows.indexOf(row) + 1, frozen: true }))
  }, [frozenEnabled, filteredRows, pageRows, pinnedRowKeys, S.frozenRows])

  const buildBody = (rowsForPage: T[], basePage: number): DRow<T>[] => {
    const out: DRow<T>[] = []
    const frozenKeys = new Set(frozenRows.map((d) => d.key))
    const pushDetail = (row: T, key: RowKey) => ctx.hasDetail && detailOpen.has(key) && out.push({ t: 'detail', key: `d:${key}`, row, rowKey: key })
    const base = basePage + 1
    if (grouping) {
      const fields = q.groupBy
      let n = base
      const walk = (list: T[], lv: number, prefix: string) => {
        if (lv >= fields.length) {
          list.forEach((row) => {
            const key = keyOf(row)
            out.push({ t: 'row', key, row, depth: lv, hasChildren: false, open: false, num: n++ })
            pushDetail(row, key)
          })
          return
        }
        const f = fields[lv]
        const col = cols.colByKey.get(f)
        const groups = new Map<string, T[]>()
        list.forEach((r) => {
          const g = setKey(col ? cellValue(col, r) : r[f])
          if (!groups.has(g)) groups.set(g, [])
          groups.get(g)!.push(r)
        })
        let entries = [...groups.entries()]
        const s = q.sorts.find((x) => x.key === f)
        if (s) entries = entries.sort((a, b) => cmp(col ? cellValue(col, a[1][0]) : a[1][0][f], col ? cellValue(col, b[1][0]) : b[1][0][f]) * (s.order === 'asc' ? 1 : -1))
        entries.forEach(([g, rows]) => {
          const key = `${prefix}${f}=${g}|`
          const open = isOpen(key, lv)
          const valueText = col ? displayText(col, rows[0]) : g
          const label = S.groupLabel ? S.groupLabel(f, col ? cellValue(col, rows[0]) : rows[0][f], rows) : `${col?.title ?? f}: ${valueText || ctx.t.empty}`
          out.push({ t: 'group', key, label, field: f, value: g, depth: lv, rows, open })
          if (open) {
            walk(rows, lv + 1, key)
            if (S.groupFooter) out.push({ t: 'gfoot', key: `f:${key}`, label: `${ctx.t.groupSubtotal} ${valueText}`, depth: lv, rows })
          }
        })
      }
      walk(rowsForPage, 0, '')
    } else if (mode === 'tree') {
      let n = 1
      const walk = (list: T[], depth: number) =>
        sortList(list).forEach((row) => {
          const key = keyOf(row)
          if (treeKeep && !treeKeep.has(key)) return
          const has = m.canHaveKids(row)
          const open = has && isOpen(key, depth)
          out.push({ t: 'row', key, row, depth, hasChildren: has, open, num: n++ })
          pushDetail(row, key)
          if (open) walk(kids(row), depth + 1)
        })
      walk(source, 0)
    } else {
      rowsForPage.forEach((row, i) => {
        const key = keyOf(row)
        if (frozenKeys.has(key)) return
        out.push({ t: 'row', key, row, depth: 0, hasChildren: false, open: false, num: base + i })
        pushDetail(row, key)
      })
    }
    return out
  }
  const bodyRows = useMemo(() => {
    const out = buildBody(pageRows, paged && !q.infinite ? (q.page - 1) * q.pageSize : 0)
    const more = q.infinite && (server.on ? server.rows.length < server.total : pageRows.length < filteredRows.length)
    if (more || server.loadingMore) out.push({ t: 'more', key: '__more' })
    return out
  }, [pageRows, filteredRows, frozenRows, grouping, q.groupBy, q.sorts, toggled, expandMode, detailOpen, treeKeep, source, m.lazyKids, m.loadingKids, server.total, server.loadingMore, S, ctx.t, ctx.hasDetail])
  /** Xuất toàn bộ dữ liệu đã lọc (không chỉ trang hiện tại) */
  const allBodyRows = () => (paged ? buildBody(filteredRows, 0) : bodyRows)

  const toggleSort = (c: { key: string; title: string; sortable?: boolean }, multi: boolean, order?: 'asc' | 'desc' | null, say?: (m: string) => void) => {
    if (c.sortable === false) return
    const cur = q.sorts.find((s) => s.key === c.key)
    const next: 'asc' | 'desc' | null = order !== undefined ? order : !cur ? 'asc' : cur.order === 'asc' ? 'desc' : null
    let list = multi ? q.sorts.filter((s) => s.key !== c.key) : []
    if (next) list = multi ? [...list, { key: c.key, order: next }] : [{ key: c.key, order: next }]
    q.setSorts(list)
    say?.(next ? fmtMsg(ctx.t.sortedBy, `${c.title} ${next === 'asc' ? '↑' : '↓'}`) : ctx.t.sortClear)
  }
  const addGroup = (key: string, at?: number) => {
    if (q.groupBy.includes(key) || mode === 'tree') return
    const list = q.groupBy.slice()
    list.splice(at ?? list.length, 0, key)
    q.setGroupBy(list)
    q.setGroupPanelOpen(true)
  }
  const removeGroup = (key: string) => q.setGroupBy(q.groupBy.filter((k) => k !== key))

  return {
    cmp, collator, matchSearch, passes, sortList, grouping, treeKeep, filteredRows, totalCount, filteredCount, pageRows,
    isOpen, toggleNode, expandAll, collapseAll, detailOpen, toggleDetail, pinnedRowKeys, setPinnedRowKeys, frozenEnabled, frozenRows,
    bodyRows, allBodyRows, toggleSort, addGroup, removeGroup,
  }
}
export type PipelineApi<T extends Row> = ReturnType<typeof useGridPipeline<T>>
