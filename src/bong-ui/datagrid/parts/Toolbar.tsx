import { useRef } from 'react'
import { BongBadge } from '../../components/Badge'
import { BongButton } from '../../components/Button'
import { BongIcon } from '../../components/Icon'
import { BongInput } from '../../components/Input'
import { BongMenu } from '../../components/Menu'
import { BongSortable } from '../../components/Sortable'
import { BongTag } from '../../components/Tag'
import { BongTooltip } from '../../components/Tooltip'
import { countConditions } from '../../core/filtering'
import { fmtMsg } from '../../core/i18n'
import { cx } from '../../hooks'
import type { Row } from '../types'
import type { GridCtl } from '../useDataGrid'

const EXPORT_ICON: Record<string, string> = { xlsx: 'data-bar', csv: 'document', pdf: 'print', clipboard: 'copy' }

/** Thanh công cụ: tìm kiếm · bộ lọc · nhóm · cột · mật độ · hoàn tác · sửa hàng loạt · cột tính toán · nhập / xuất */
export function GridToolbar<T extends Row>({ g }: { g: GridCtl<T> }) {
  const { tb, t, q, ed, props, S } = g
  const file = useRef<HTMLInputElement>(null)
  if (!tb && !props.toolbarStart && !props.toolbarEnd) return null
  const adv = countConditions(q.advFilter)
  const exportLabel: Record<string, string> = { xlsx: t.exportExcel, csv: t.exportCsv, pdf: t.exportPdf, clipboard: t.exportClipboard }
  return (
    <div role="toolbar" className="flex flex-wrap items-center gap-1 border-b border-stroke-2 bg-surface-2 px-2 py-1.5">
      {props.toolbarStart}
      {S.title && <div className="ms-1 me-2 text-400 font-semibold">{S.title}</div>}
      {tb?.search && <BongInput value={q.searchText} onChange={q.setSearchText} size="small" icon="search" clearable placeholder={t.search} aria-label={t.search} className="w-56" />}
      {tb?.filter && (
        <BongButton size="small" appearance="subtle" icon="filter" className={adv ? 'text-brand-fg' : ''} onClick={g.openBuilder}>
          {t.filters}
          {adv > 0 && <BongBadge size="small" className="ms-1">{adv}</BongBadge>}
        </BongButton>
      )}
      {tb?.group && g.m.mode !== 'tree' && (
        <BongButton size="small" appearance="subtle" icon="folder" aria-pressed={q.groupPanelOpen} className={q.groupPanelOpen ? 'bg-pressed' : ''} onClick={() => q.setGroupPanelOpen(!q.groupPanelOpen)}>
          {t.groupBy.split(' ')[0]}
        </BongButton>
      )}
      {tb?.columns && (
        <span ref={g.chooserBtn} className="inline-flex">
          <BongButton size="small" appearance="subtle" icon="settings" onClick={() => g.openChooser()}>{t.columns}</BongButton>
        </span>
      )}
      {tb?.density && (
        <BongMenu items={(['compact', 'normal', 'comfortable'] as const).map((k) => ({ key: k, label: t[k], checked: g.density === k }))} onSelect={(k) => g.setDensity(k as any)}>
          {({ toggle, aria }) => <BongButton size="small" appearance="subtle" icon="navigation" {...aria} onClick={toggle}>{t.density}</BongButton>}
        </BongMenu>
      )}
      {ed.editable && tb?.undo && (
        <>
          <span className="mx-1 h-5 w-px bg-stroke-2" />
          <BongTooltip content={`${t.undo} (Ctrl+Z)`}>
            <BongButton size="small" appearance="subtle" icon="arrow-down" className="[&_svg]:rotate-90" aria-label={t.undo} disabled={!ed.undoStack.length} onClick={ed.undo} />
          </BongTooltip>
          <BongTooltip content={`${t.redo} (Ctrl+Y)`}>
            <BongButton size="small" appearance="subtle" icon="arrow-up" className="[&_svg]:rotate-90" aria-label={t.redo} disabled={!ed.redoStack.length} onClick={ed.redo} />
          </BongTooltip>
        </>
      )}
      {ed.editable && tb?.bulkEdit && (
        <BongButton size="small" appearance="subtle" icon="edit" disabled={!g.bulkTargets.length} onClick={() => g.setBulk({ col: g.bulkCols[0]?.value ?? null, value: null })}>{t.bulkEdit}</BongButton>
      )}
      {tb?.computed && <BongButton size="small" appearance="subtle" icon="add" onClick={() => g.setCalc((c) => ({ ...c, open: true }))}>{t.addComputed}</BongButton>}
      <span className="flex-1" />
      {props.toolbarEnd}
      {tb?.import && ed.editable && (
        <>
          <input
            ref={file}
            type="file"
            accept=".xlsx,.csv,.tsv,.txt"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f) g.io.importFile(f)
            }}
          />
          <BongButton size="small" appearance="subtle" icon="upload" onClick={() => file.current?.click()}>{t.import}</BongButton>
        </>
      )}
      {tb?.export && g.exportKinds.length > 0 && (
        <BongMenu placement="bottom-end" items={g.exportKinds.map((k) => ({ key: k, label: exportLabel[k], icon: EXPORT_ICON[k] }))} onSelect={g.io.doExport}>
          {({ toggle, aria }) => <BongButton size="small" icon="download" {...aria} onClick={toggle}>{t.export}</BongButton>}
        </BongMenu>
      )}
    </div>
  )
}

/** Thanh nhóm: thả tiêu đề cột vào để nhóm; kéo chip đổi thứ tự; bấm chip đổi chiều sort */
export function GridGroupPanel<T extends Row>({ g }: { g: GridCtl<T> }) {
  const { q, t, p, cols } = g
  const over = useRef(false)
  if (!q.groupPanelOpen || g.m.mode === 'tree') return null
  const chips = q.groupBy.map((k) => ({ key: k, title: cols.colByKey.get(k)?.title ?? k }))
  return (
    <div
      className="flex min-h-10 items-center gap-2 border-b border-stroke-2 bg-surface px-3 py-1.5 transition-colors data-[over=true]:bg-brand-subtle"
      onDragOver={(e) => {
        e.preventDefault()
        if (!over.current) (over.current = true), e.currentTarget.setAttribute('data-over', 'true')
      }}
      onDragLeave={(e) => ((over.current = false), e.currentTarget.removeAttribute('data-over'))}
      onDrop={(e) => {
        over.current = false
        e.currentTarget.removeAttribute('data-over')
        g.onGroupDrop(e)
      }}
    >
      <BongIcon name="folder" size={16} className="shrink-0 text-fg-3" />
      {!chips.length ? (
        <span className="text-200 text-fg-3 italic">{t.groupPanel}</span>
      ) : (
        <BongSortable
          items={chips}
          direction="horizontal"
          itemKey="key"
          gap={6}
          onChange={(v) => q.setGroupBy(v.map((x) => x.key))}
          renderItem={(item, index) => {
            const s = q.sorts.find((x) => x.key === item.key)
            return (
              <span className="inline-flex items-center gap-1">
                {index > 0 && <BongIcon name="chevron-right" size={12} className="text-fg-4" />}
                <BongTag
                  size="small"
                  appearance="brand"
                  dismissible
                  clickable
                  icon={s?.order === 'desc' ? 'arrow-down' : 'arrow-up'}
                  onClick={() => p.toggleSort(cols.colByKey.get(item.key)!, false, s?.order === 'asc' ? 'desc' : 'asc')}
                  onDismiss={() => p.removeGroup(item.key)}
                >
                  {item.title}
                </BongTag>
              </span>
            )
          }}
        />
      )}
    </div>
  )
}

/** Các bộ lọc đang áp dụng (bấm × để gỡ từng cái) */
export function GridFilterChips<T extends Row>({ g }: { g: GridCtl<T> }) {
  const { t, filterChips, p } = g
  if (!filterChips.length) return null
  const nf = new Intl.NumberFormat(g.locale)
  return (
    <div className="flex flex-wrap items-center gap-1.5 border-b border-stroke-2 bg-surface px-3 py-1.5 text-200">
      <BongIcon name="filter" size={14} className="text-brand-fg" />
      {filterChips.map((ch) => (
        <BongTag key={ch.key} size="small" appearance="brand" dismissible title={ch.text} className="max-w-105 [&>span:nth-child(1)]:truncate" onDismiss={() => g.removeChip(ch.key)}>
          <span className="block max-w-90 truncate">{ch.text}</span>
        </BongTag>
      ))}
      <button type="button" className="bong-link ms-1 text-200" onClick={g.q.clearAllFilters}>{t.clearAllFilters}</button>
      <span className="ms-auto text-fg-3 tabular-nums">{fmtMsg(t.showing, nf.format(p.filteredCount), nf.format(p.totalCount))}</span>
    </div>
  )
}

export { cx }
