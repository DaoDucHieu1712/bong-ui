import { BongBadge } from '../../components/Badge'
import { BongButton } from '../../components/Button'
import { BongDialog } from '../../components/Dialog'
import { BongField } from '../../components/Field'
import { BongInput } from '../../components/Input'
import { BongRadioGroup } from '../../components/RadioGroup'
import { BongSelect } from '../../components/Select'
import { BongTag } from '../../components/Tag'
import { BongDataGrid } from '../BongDataGrid'
import { GridColumnChooser } from '../GridColumnChooser'
import { GridEditor } from '../GridEditor'
import { GridFilterBuilder } from '../GridFilterBuilder'
import { GridFilterMenu } from '../GridFilterMenu'
import { GridPopupMenu } from '../GridPopupMenu'
import { filterKindOf } from '../hooks/useRowModel'
import type { GridSchema, Row } from '../types'
import type { GridCtl } from '../useDataGrid'

/** Popup + hộp thoại: menu, lọc cột, chọn cột, bộ lọc nâng cao, sửa hàng loạt, cột tính toán, xem trước nhập */
export function GridDialogs<T extends Row>({ g }: { g: GridCtl<T> }) {
  const { t, q, cols } = g
  const bulkCol = g.bulk?.col ? cols.colByKey.get(g.bulk.col) : null
  return (
    <>
      {g.popup && <GridPopupMenu x={g.popup.x} y={g.popup.y} items={g.popup.items} onSelect={g.onPopupSelect} onClose={() => g.setPopup(null)} />}
      {g.filterPop && (
        <GridFilterMenu
          key={g.filterPop.col.key}
          x={g.filterPop.x}
          y={g.filterPop.y}
          field={g.filterPop.col.key}
          title={g.filterPop.col.title}
          kind={filterKindOf(g.filterPop.col)}
          model={q.colFilters[g.filterPop.col.key] ?? null}
          distinct={g.distinctFor}
          t={t}
          onApply={g.applyColFilter}
          onClose={() => g.setFilterPop(null)}
        />
      )}
      {g.chooser && (
        <GridColumnChooser
          x={g.chooser.x}
          y={g.chooser.y}
          columns={g.chooserCols}
          t={t}
          onToggle={g.toggleCol}
          onReorder={cols.setColOrder}
          onPin={(k, side) => cols.setPinned({ ...cols.pinned, [k]: side })}
          onShowAll={() => cols.setHidden(new Set())}
          onReset={cols.resetColumns}
          onClose={() => g.setChooser(null)}
        />
      )}

      <BongDialog
        open={!!g.builder}
        onOpenChange={(o) => !o && g.setBuilder(null)}
        title={t.advancedFilter}
        size="large"
        footer={(close) => (
          <>
            <BongButton appearance="subtle" className="me-auto" onClick={() => g.setBuilder({ logic: 'and', conditions: [] })}>{t.clearAllFilters}</BongButton>
            <BongButton onClick={close}>{t.cancel}</BongButton>
            <BongButton appearance="primary" onClick={() => (q.setAdvFilter(g.builder!), g.setBuilder(null))}>{t.apply}</BongButton>
          </>
        )}
      >
        {g.builder && (
          <GridFilterBuilder
            value={g.builder}
            onChange={g.setBuilder}
            fields={g.builderFields}
            t={t}
            summary={g.builderPreview && <span aria-live="polite" className="rounded-full bg-brand-subtle px-2.5 py-0.5 text-200 font-semibold text-brand-fg tabular-nums">{t.matchPreview.replace('{0}', g.builderPreview.hit.toLocaleString(g.locale)).replace('{1}', g.builderPreview.total.toLocaleString(g.locale))}</span>}
          />
        )}
      </BongDialog>

      <BongDialog
        open={!!g.bulk}
        onOpenChange={(o) => !o && g.setBulk(null)}
        title={t.bulkEditTitle}
        size="small"
        footer={(close) => (
          <>
            <BongButton onClick={close}>{t.cancel}</BongButton>
            <BongButton appearance="primary" disabled={!bulkCol || !g.bulkTargets.length} onClick={g.applyBulk}>{t.apply}</BongButton>
          </>
        )}
      >
        <div className="flex flex-col gap-3">
          <BongField label={t.field}><BongSelect value={g.bulk?.col} options={g.bulkCols} onChange={(col) => g.setBulk({ col, value: null })} /></BongField>
          {bulkCol && (
            <BongField key={bulkCol.key} label={t.value}>
              <GridEditor ref={g.bulkEditor} mode="row" autoFocus={false} column={bulkCol} row={(g.bulkTargets[0] ?? {}) as T} value={null} onDraft={(val) => g.setBulk((b) => b && { ...b, value: val })} onCommit={(val) => g.setBulk((b) => b && { ...b, value: val })} onCancel={() => g.setBulk(null)} />
            </BongField>
          )}
          <p className="m-0 text-200 text-fg-3">{t.bulkEditApply} <b className="text-fg">{g.bulkTargets.length}</b> {t.rows}</p>
        </div>
      </BongDialog>

      <BongDialog
        open={g.calc.open}
        onOpenChange={(o) => g.setCalc((c) => ({ ...c, open: o }))}
        title={t.addComputed}
        footer={(close) => (
          <>
            <BongButton onClick={close}>{t.cancel}</BongButton>
            <BongButton appearance="primary" disabled={!g.calc.title || !g.calc.expr || !!g.calcCheck.error} onClick={g.addComputed}>{t.addComputed}</BongButton>
          </>
        )}
      >
        <div className="flex flex-col gap-3">
          <BongField label={t.computedTitle} required><BongInput value={g.calc.title} onChange={(title) => g.setCalc((c) => ({ ...c, title }))} placeholder="Điểm rủi ro" data-autofocus /></BongField>
          <BongField label={t.computedExpr} required error={g.calcCheck.error || undefined} hint={g.calcCheck.preview ? `= ${g.calcCheck.preview} (dòng đầu)` : 'Hàm: IF ROUND ABS MIN MAX SUM AVG COUNT LEN CONCAT TODAY YEAR MONTH DAYS'}>
            <BongInput value={g.calc.expr} onChange={(expr) => g.setCalc((c) => ({ ...c, expr }))} placeholder="likelihood * impact" className="font-mono" />
          </BongField>
          <div className="flex flex-wrap gap-1">
            {g.exprHint.map((h) => (
              <BongTag key={h} size="extra-small" clickable onClick={() => g.setCalc((c) => ({ ...c, expr: `${c.expr}${c.expr && !c.expr.endsWith(' ') ? ' ' : ''}${h}` }))}>{h}</BongTag>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <BongField label={t.computedCell}>
              <BongSelect value={g.calc.cell} onChange={(cell) => g.setCalc((c) => ({ ...c, cell }))} options={[{ label: t.cellNumber, value: 'number' }, { label: t.cellCurrency, value: 'currency' }, { label: t.cellPercent, value: 'percent' }, { label: t.cellText, value: 'text' }, { label: t.cellHeat, value: 'heat' }]} />
            </BongField>
            <BongField label={t.computedAgg}>
              <BongSelect value={g.calc.agg} onChange={(agg) => g.setCalc((c) => ({ ...c, agg }))} options={[{ label: t.sum, value: 'sum' }, { label: t.avg, value: 'avg' }, { label: t.min, value: 'min' }, { label: t.max, value: 'max' }, { label: t.none, value: 'none' }]} />
            </BongField>
          </div>
        </div>
      </BongDialog>

      <ImportPreview g={g} />
    </>
  )
}

function ImportPreview<T extends Row>({ g }: { g: GridCtl<T> }) {
  const { t, io, cols } = g
  const imp = io.imp
  const schema: GridSchema<T> = {
    ...g.S,
    columns: cols.leafCols.filter((c) => !c.value && !c.expression && c.cell !== 'actions').map((c) => ({ ...c, editable: false, fixed: undefined })),
    toolbar: false, editable: false, selection: 'none', summary: false, pagination: false, statusBar: false, virtual: true, rowNumbers: true,
    stateKey: undefined, detail: undefined, mode: 'flat', groupBy: undefined, frozenRows: 0, conditionalFormats: [], density: 'compact', groupPanel: false, title: undefined,
  }
  return (
    <BongDialog
      open={imp.open}
      onOpenChange={(o) => io.setImp((s) => ({ ...s, open: o }))}
      title={`${t.importPreview} — ${imp.fileName}`}
      size="large"
      footer={(close) => (
        <>
          <BongButton onClick={close}>{t.cancel}</BongButton>
          <BongButton appearance="primary" disabled={!imp.rows.length} onClick={io.applyImport}>{t.import} {imp.rows.length} {t.rows}</BongButton>
        </>
      )}
    >
      {imp.open && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2 text-300">
            <BongBadge appearance="tint" color="brand" shape="rounded">{imp.rows.length} {t.importRows}</BongBadge>
            {imp.errors > 0 && <BongBadge appearance="tint" color="danger" shape="rounded">{imp.errors} {t.importErrors}</BongBadge>}
            {imp.unmatched.length > 0 && <BongBadge appearance="tint" color="warning" shape="rounded" title={imp.unmatched.join(', ')}>{t.importSkipped}: {imp.unmatched.join(', ')}</BongBadge>}
          </div>
          <BongDataGrid schema={schema} rows={imp.rows} maxHeight={340} locale={g.locale} />
          <BongRadioGroup value={imp.mode} onChange={(mode) => io.setImp((s) => ({ ...s, mode }))} layout="horizontal" options={[{ label: t.importAppend, value: 'append' }, { label: t.importReplace, value: 'replace' }]} />
        </div>
      )}
    </BongDialog>
  )
}
