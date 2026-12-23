import type { ComponentType } from 'react'
import { DataGridDemos } from './DataGridDemos'
import * as CH from './demos/charts'
import * as D from './demos/data'
import * as DM from './demos/domain'
import * as CO from './demos/collab'
import * as EX from './demos/extras'
import * as SH from './demos/shadcn'
import * as FM from './demos/forms'
import * as I from './demos/inputs'
import * as LY from './demos/layout'
import * as M from './demos/misc'
import * as MD from './demos/media'
import * as MO from './demos/more'
import * as S from './demos/start'

type Demo = ComponentType<{ go: (k: string) => void }>
/** key trang → component ví dụ */
const DEMOS: Record<string, Demo> = {
  intro: S.Intro, principles: S.Principles, shadcn: SH.ShadcnDemo, colors: S.Colors, typography: S.Typography, icons: S.Icons, elevation: S.Elevation,
  button: I.ButtonDemo, menu: I.MenuDemo, field: I.FieldDemo, input: I.InputDemo, textarea: I.TextareaDemo, spinbutton: I.SpinDemo,
  select: I.SelectDemo, checkbox: I.CheckboxDemo, radio: I.RadioDemo, switch: I.SwitchDemo, datepicker: I.DatePickerDemo,
  daterange: I.DateRangeDemo, treeselect: I.TreeSelectDemo, fileupload: I.UploadDemo,
  password: FM.PasswordDemo, searchbox: FM.SearchBoxDemo, numberinput: FM.NumberInputDemo, masked: FM.MaskedDemo, otp: FM.OtpDemo,
  combobox: FM.ComboboxDemo, taginput: FM.TagInputDemo, timepicker: FM.TimePickerDemo, checkboxgroup: FM.CheckboxGroupDemo,
  segmented: FM.SegmentedDemo, slider: FM.SliderDemo, rating: FM.RatingDemo, colorpicker: FM.ColorPickerDemo,
  form: FM.FormDemo, 'form-wizard': FM.WizardDemo, stepper: FM.StepperDemo, 'form-validation': FM.ValidationDemo, 'form-hook': FM.FormHookDemo,
  'chart-bar': CH.BarChartDemo, 'chart-line': CH.LineChartDemo, 'chart-donut': CH.DonutDemo, 'chart-heatmap': CH.HeatmapDemo,
  'risk-matrix': DM.RiskMatrixDemo, kpi: DM.KpiDemo, pivot: DM.PivotDemo, gantt: DM.GanttDemo, kanban: DM.KanbanDemo, comments: CO.CommentsDemo, 'split-button': EX.SplitButtonDemo, 'toggle-button': EX.ToggleButtonDemo, popover: EX.PopoverDemo, 'command-palette': EX.CommandPaletteDemo, 'people-picker': EX.PeoplePickerDemo, 'empty-state': EX.EmptyStateDemo, 'notification-center': EX.NotificationDemo, 'file-preview': EX.FilePreviewDemo, richtext: EX.RichTextDemo, 'audit-log': CO.AuditDemo,
  table: D.TableDemo, datagrid: DataGridDemos, 'datagrid-features': D.FeaturesDemo, pagination: D.PaginationDemo, badge: D.BadgeDemo,
  tag: D.TagDemo, avatar: D.AvatarDemo, tree: D.TreeDemo, sortable: D.SortableDemo,
  tabs: M.TabsDemo, breadcrumb: M.BreadcrumbDemo, accordion: M.AccordionDemo, messagebar: M.MessageBarDemo, toast: M.ToastDemo,
  progress: M.ProgressDemo, spinner: M.SpinnerDemo, skeleton: M.SkeletonDemo, dialog: M.DialogDemo, drawer: M.DrawerDemo,
  calendar: MO.CalendarDemo, datetimepicker: MO.DateTimePickerDemo, persona: MO.PersonaDemo, descriptions: MO.DescriptionsDemo, timeline: MO.TimelineDemo, 'inline-edit': MO.InlineEditDemo, 'context-menu': MO.ContextMenuDemo,
  transfer: MO.TransferDemo, carousel: MO.CarouselDemo, anchor: MO.AnchorDemo, gauge: MO.GaugeDemo, sparkline: MO.SparklineDemo, 'code-block': MO.CodeBlockDemo, link: MO.LinkDemo,
  qrcode: MO.QRCodeDemo, signature: MO.SignatureDemo, watermark: MO.WatermarkDemo, backtop: MO.BackTopDemo, 'virtual-list': MO.VirtualListDemo,
  image: MD.ImageDemo, 'image-cropper': MD.ImageCropperDemo, video: MD.VideoDemo, map: MD.MapDemo,
  tooltip: M.TooltipDemo, tour: M.TourDemo, card: M.CardDemo, divider: M.DividerDemo,
  'layout-system': LY.LayoutSystemDemo, stack: LY.StackDemo, grid: LY.GridDemo, container: LY.ContainerDemo,
  appshell: LY.AppShellDemo, splitpane: LY.SplitPaneDemo, pageheader: LY.PageHeaderDemo, toolbar: LY.ToolbarDemo,
}

export function Demos({ page, go }: { page: string; go: (k: string) => void }) {
  const C = DEMOS[page]
  return <div className="flex flex-col gap-7">{C ? <C go={go} /> : null}</div>
}
