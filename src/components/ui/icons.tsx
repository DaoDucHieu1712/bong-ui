// Sinh bởi scripts/shadcn-sync.mjs — icon nét mảnh kiểu Fluent (viewBox 24) thay cho lucide trong component shadcn.
import type { SVGProps } from "react"

function make(name: string, body: string) {
  // children bị bỏ: Base UI (render=) có thể truyền children vào icon, trùng với dangerouslySetInnerHTML
  function Icon({ className, children: _children, ...props }: SVGProps<SVGSVGElement>) {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className} dangerouslySetInnerHTML={{ __html: body }} {...props} />
    )
  }
  Icon.displayName = name
  return Icon
}

export const ArrowDownIcon = make("ArrowDownIcon", "<path d=\"M12 5v14M6 13l6 6 6-6\"/>")
export const CheckIcon = make("CheckIcon", "<path d=\"M5 12.5l4.5 4.5L19 7\"/>")
export const ChevronDownIcon = make("ChevronDownIcon", "<path d=\"M6 9l6 6 6-6\"/>")
export const ChevronLeftIcon = make("ChevronLeftIcon", "<path d=\"M15 18l-6-6 6-6\"/>")
export const ChevronRightIcon = make("ChevronRightIcon", "<path d=\"M9 18l6-6-6-6\"/>")
export const ChevronUpIcon = make("ChevronUpIcon", "<path d=\"M6 15l6-6 6 6\"/>")
export const CircleCheckIcon = make("CircleCheckIcon", "<path d=\"M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM8.5 12.5l2.5 2.5 4.5-5\"/>")
export const CopyIcon = make("CopyIcon", "<path d=\"M8 8h11v12H8zM5 16V4h11\"/>")
export const InfoIcon = make("InfoIcon", "<path d=\"M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 11v5.5\"/><circle cx=\"12\" cy=\"7.75\" r=\"1\" fill=\"currentColor\" stroke=\"none\"/>")
export const Loader2Icon = make("Loader2Icon", "<path d=\"M21 12a9 9 0 1 1-6.22-8.56\"/>")
export const MinusIcon = make("MinusIcon", "<path d=\"M5 12h14\"/>")
export const MoreHorizontalIcon = make("MoreHorizontalIcon", "<circle cx=\"6\" cy=\"12\" r=\"1.5\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"12\" cy=\"12\" r=\"1.5\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"18\" cy=\"12\" r=\"1.5\" fill=\"currentColor\" stroke=\"none\"/>")
export const OctagonXIcon = make("OctagonXIcon", "<path d=\"M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM9 9l6 6M15 9l-6 6\"/>")
export const PanelLeftIcon = make("PanelLeftIcon", "<rect x=\"3.5\" y=\"4.5\" width=\"17\" height=\"15\" rx=\"2\"/><path d=\"M9 4.5v15\"/>")
export const SearchIcon = make("SearchIcon", "<path d=\"M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM15.5 15.5L20 20\"/>")
export const TriangleAlertIcon = make("TriangleAlertIcon", "<path d=\"M10.3 4.3a2 2 0 0 1 3.4 0l7.2 12.5A2 2 0 0 1 19.2 20H4.8a2 2 0 0 1-1.7-3.2zM12 9.5v4\"/><circle cx=\"12\" cy=\"16.75\" r=\"1\" fill=\"currentColor\" stroke=\"none\"/>")
export const XIcon = make("XIcon", "<path d=\"M6 6l12 12M18 6L6 18\"/>")
