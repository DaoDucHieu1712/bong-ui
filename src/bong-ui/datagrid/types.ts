import type { ComponentType, CSSProperties, ReactNode } from 'react'
import type { MenuItem } from '../components/Menu'
import type { SelectOption } from '../components/Select'
import type { FilterGroup, FilterKind } from '../core/filtering'

/** Props mà một editor tuỳ biến nhận */
export interface GridEditorProps {
  value: any
  row: any
  column: GridColumn<any>
  onChange: (value: any) => void
  /** Ghi giá trị; dir = ô tiếp theo cần focus */
  onCommit: (value?: any, dir?: 'down' | 'right' | 'left' | 'up' | 'none') => void
  onCancel: () => void
}

export type RowKey = string | number
export type Row = Record<string, any>

/** Các kiểu ô có sẵn */
export type CellType =
  | 'text' | 'number' | 'currency' | 'percent' | 'date' | 'datetime' | 'time'
  | 'badge' | 'status' | 'tag' | 'tags' | 'user' | 'link'
  | 'progress' | 'boolean' | 'checkbox' | 'switch' | 'rating' | 'icon'
  | 'heat' | 'trend' | 'sparkline' | 'image' | 'barcode' | 'html' | 'actions'

export type EditorType = 'text' | 'number' | 'currency' | 'percent' | 'select' | 'combobox' | 'date' | 'time' | 'checkbox' | 'switch'

export type AggregateFn = 'sum' | 'avg' | 'count' | 'min' | 'max'
export type Aggregate = AggregateFn | ((rows: Row[], key: string) => any)

export interface CellContext<T extends Row = Row> {
  row: T
  value: any
  column: GridColumn<T>
  rowKey: RowKey
  depth: number
}

/** Map giá trị → hiển thị cho badge / status / tag */
export interface ValueStyle {
  label?: string
  color?: string
  appearance?: 'filled' | 'tint' | 'outline' | 'ghost'
  icon?: string
}

export interface CellOptions {
  precision?: number
  currency?: string
  /** percent: giá trị là tỷ lệ 0..1 (mặc định true) */
  ratio?: boolean
  prefix?: string
  suffix?: string
  negativeRed?: boolean
  /** Viết gọn: 1,2 tỷ / 350 tr */
  compact?: boolean
  map?: Record<string, ValueStyle>
  max?: number
  min?: number
  showName?: boolean
  avatarSize?: 16 | 20 | 24 | 28 | 32
  href?: (row: any) => string
  target?: string
  /** heat: [ngưỡng, màu nền, màu chữ][] */
  scale?: [number, string, string?][]
  deltaKey?: string
  invert?: boolean
  items?: MenuItem[] | ((row: any) => MenuItem[])
  inline?: { key: string; icon: string; label: string; danger?: boolean }[]
  /** image / barcode */
  width?: number
  height?: number
  rounded?: boolean
  showText?: boolean
}

/** Quy tắc kiểm tra dữ liệu */
export type ValidationRule =
  | { type: 'required'; message?: string }
  | { type: 'min' | 'max' | 'minLength' | 'maxLength'; value: number; message?: string }
  | { type: 'pattern'; value: RegExp; message?: string }
  | { type: 'custom'; validator: (value: any, row: any) => boolean | string; message?: string }

export interface GridColumn<T extends Row = Row> {
  key: string
  title: string
  /** Mô tả hiện tooltip trên header */
  description?: string
  /** Cột nhóm (header nhiều tầng) */
  children?: GridColumn<T>[]
  width?: number
  minWidth?: number
  maxWidth?: number
  align?: 'left' | 'center' | 'right'
  /** Ghim cột (frozen) — chỉ cột cấp 1 */
  fixed?: 'left' | 'right'
  hidden?: boolean
  sortable?: boolean
  sortValue?: (row: T) => any
  /** Kiểu ô có sẵn hoặc tên đã registerCell */
  cell?: CellType | (string & {})
  cellOptions?: CellOptions
  /** Cột tính toán bằng hàm */
  value?: (row: T) => any
  /** Cột tính toán bằng công thức, vd 'likelihood * impact' */
  expression?: string
  format?: (value: any, row: T) => string
  render?: (ctx: CellContext<T>) => ReactNode
  component?: ComponentType<CellContext<T>>
  ellipsis?: boolean
  wrap?: boolean
  // ── tương tác
  resizable?: boolean
  reorderable?: boolean
  /** false để tắt; hoặc ép kiểu lọc */
  filter?: false | FilterKind
  groupable?: boolean
  hideable?: boolean
  // ── gộp ô
  /** Gộp dọc các ô liên tiếp cùng giá trị */
  merge?: boolean
  /** Gộp ngang: ô chiếm n cột */
  colSpan?: (row: T) => number
  // ── chỉnh sửa
  editable?: boolean | ((row: T) => boolean)
  editor?: EditorType | ComponentType<GridEditorProps> | ((row: T) => EditorType)
  editorOptions?: {
    options?: SelectOption[]
    leafOnly?: boolean
    showPath?: boolean
    min?: number
    max?: number
    step?: number
    precision?: number
    placeholder?: string
  }
  validate?: (value: any, row: T) => string | undefined | null | false
  required?: boolean
  rules?: ValidationRule[]
  // ── tổng hợp
  aggregate?: Aggregate
  /** Công thức tổng hợp, vd 'SUM(actual) / SUM(plan)' */
  aggregateExpression?: string
  summaryFormat?: (value: any, fn: string) => string
  // ── style
  cellClass?: (row: T) => string | Record<string, boolean> | undefined
  cellStyle?: (row: T, value: any) => CSSProperties | undefined
  headerClass?: string
  // ── xuất
  exportValue?: (row: T) => any
  /** Định dạng số Excel riêng, vd '#,##0.00' */
  exportFormat?: string
}

export type ConditionalFormat<T extends Row = Row> =
  | { type: 'rule'; columns?: string[]; scope?: 'cell' | 'row'; when: (value: any, row: T) => boolean; style?: CSSProperties; class?: string }
  | { type: 'expression'; columns?: string[]; scope?: 'cell' | 'row'; expression: string; style?: CSSProperties; class?: string }
  | { type: 'dataBar'; column: string; color?: string; min?: number; max?: number }
  | { type: 'colorScale'; column: string; colors: [string, string] | [string, string, string]; min?: number; max?: number }
  | { type: 'iconSet'; column: string; thresholds: [number, number]; icons?: [string, string, string]; colors?: [string, string, string] }

export interface ToolbarConfig {
  search?: boolean
  filter?: boolean
  group?: boolean
  columns?: boolean
  density?: boolean
  export?: boolean | ('xlsx' | 'csv' | 'pdf' | 'clipboard')[]
  import?: boolean
  undo?: boolean
  bulkEdit?: boolean
  computed?: boolean
}

export interface GridSchema<T extends Row = Row> {
  columns: GridColumn<T>[]
  /** Tự sinh cột từ dữ liệu khi columns rỗng */
  autoColumns?: boolean
  rowKey?: string | ((row: T) => RowKey)
  title?: string
  /** flat | tree (row.children) | group (gom nhóm theo groupBy) */
  mode?: 'flat' | 'tree' | 'group'
  childrenKey?: string
  treeColumn?: string
  /** Lazy load con khi mở nhánh */
  loadChildren?: (row: T) => Promise<T[]>
  hasChildren?: (row: T) => boolean
  groupBy?: string | string[]
  groupLabel?: (field: string, value: any, rows: T[]) => string
  /** Thanh kéo cột để nhóm động */
  groupPanel?: boolean
  /** Dòng cộng cuối mỗi nhóm (subtotal) */
  groupFooter?: boolean
  defaultExpandAll?: boolean
  defaultExpandDepth?: number
  defaultSort?: { key: string; order: 'asc' | 'desc' }[]
  selection?: 'none' | 'single' | 'multiple'
  /** Chọn ô / vùng ô (mặc định true) */
  cellSelection?: boolean
  editable?: boolean
  editMode?: 'cell' | 'row'
  rowValidate?: (row: T) => Record<string, string> | string | null | undefined
  summary?: boolean | { label?: string }
  density?: 'compact' | 'normal' | 'comfortable'
  rowHeight?: number
  bordered?: boolean
  striped?: boolean
  rowClass?: (row: T) => string | Record<string, boolean> | undefined
  rowStyle?: (row: T) => CSSProperties | undefined
  conditionalFormats?: ConditionalFormat<T>[]
  /** Số dòng đầu cố định khi cuộn */
  frozenRows?: number
  /** Cột số thứ tự + trạng thái dòng */
  rowNumbers?: boolean
  detail?: { render?: (row: T) => ReactNode; component?: ComponentType<{ row: T }>; height?: number }
  contextMenu?: boolean | ((ctx: { row?: T; column?: GridColumn<T>; value?: any }) => MenuItem[])
  pagination?: boolean | { pageSize?: number; pageSizes?: number[]; mode?: 'pages' | 'infinite' }
  toolbar?: boolean | ToolbarConfig
  statusBar?: boolean
  /** true | 'auto' (> 300 dòng) */
  virtual?: boolean | 'auto'
  virtualColumns?: boolean
  overscan?: number
  flashChanges?: boolean
  /** true hoặc breakpoint px (mặc định 640) → dạng thẻ trên màn hẹp */
  responsive?: boolean | number
  /** Lưu trạng thái cột / sort / mật độ vào localStorage */
  stateKey?: string
  exportFilename?: string
  emptyText?: string
}

export interface CellChange<T extends Row = Row> {
  rowKey: RowKey
  key: string
  value: any
  oldValue: any
  row: T
}

export interface SortState {
  key: string
  order: 'asc' | 'desc'
}

export interface DataSourceParams {
  page: number
  pageSize: number
  offset: number
  sort: SortState[]
  filter: FilterGroup | null
  search: string
  signal: AbortSignal
}
export type DataSource<T extends Row = Row> = (p: DataSourceParams) => Promise<{ rows: T[]; total: number }>

export type { FilterGroup, FilterCondition, FilterOp, FilterKind } from '../core/filtering'
