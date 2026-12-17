import { useState } from 'react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Kbd } from '@/components/ui/kbd'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from '@/components/ui/popover'
import { Progress } from '@/components/ui/progress'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { DocExample } from '../DocExample'

const DEPTS = [
  { label: 'Khối Tín dụng', value: 'credit' },
  { label: 'Khối Vận hành', value: 'ops' },
  { label: 'Khối Công nghệ', value: 'it' },
]

export function ShadcnDemo() {
  const [vol, setVol] = useState([40])
  return (
    <TooltipProvider>
      <DocExample
        id="shadcn-install"
        title="Cài vào dự án (shadcn registry @bong)"
        desc="Mã nguồn được chép vào dự án của bạn — sửa trực tiếp như mọi component shadcn."
        code={`// components.json
"registries": { "@bong": "https://daoduchieu1712.github.io/bong-ui/r/{name}.json" }

npx shadcn@latest add @bong/fluent-theme      # token Fluent + biến shadcn
npx shadcn@latest add @bong/button @bong/dialog # từng control shadcn style Fluent
npx shadcn@latest add @bong/bong-ui           # cả bộ: DataGrid, BongForm, biểu đồ, nghiệp vụ…

/* CSS gốc */
@import 'tailwindcss';
@import './bong-ui/styles/tailwind.css';`}
      >
        <div className="grid gap-3 text-300 md:grid-cols-2">
          <div className="rounded-md border border-stroke-2 p-3">
            <div className="mb-1 font-semibold">Dựng trên shadcn (Base UI)</div>
            <p className="m-0 text-fg-2">Button, Checkbox, Switch, RadioGroup, Tabs, Dialog, Drawer (Sheet), Popover, Tooltip, Menu (DropdownMenu), Accordion, ProgressBar — cùng 47 component trong src/components/ui.</p>
          </div>
          <div className="rounded-md border border-stroke-2 p-3">
            <div className="mb-1 font-semibold">Vẫn là component riêng của BongUI</div>
            <p className="m-0 text-fg-2">DataGrid, Select / Combobox có tìm không dấu và ảo hoá, DatePicker / DateRange, Slider (khoảng, vạch), BongForm, biểu đồ, component nghiệp vụ — shadcn không có sẵn; chúng dùng chung token, cn() và các control nền ở trên.</p>
          </div>
        </div>
      </DocExample>

      <DocExample
        id="shadcn-buttons"
        title="Button · Badge · Tooltip · Menu"
        desc="Component shadcn/ui chuẩn (Base UI) — chỉ khác style: “fluent”."
        code={'import { Button } from "@/components/ui/button"\n\n<Button>Lưu</Button>\n<Button variant="outline">Huỷ</Button>\n<Tooltip>\n  <TooltipTrigger render={<Button variant="ghost" size="icon" />}>…</TooltipTrigger>\n  <TooltipContent>Xuất Excel</TooltipContent>\n</Tooltip>'}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Button>Lưu</Button>
          <Button variant="outline">Huỷ</Button>
          <Button variant="secondary">Phụ</Button>
          <Button variant="ghost">Subtle</Button>
          <Button variant="destructive">Xoá</Button>
          <Button variant="link">Liên kết</Button>
          <Button size="sm" variant="outline">Nhỏ</Button>
          <Button disabled>Vô hiệu</Button>
          <Tooltip>
            <TooltipTrigger render={<Button variant="outline">Di chuột vào đây</Button>} />
            <TooltipContent>Xuất báo cáo ra Excel</TooltipContent>
          </Tooltip>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline">Thao tác</Button>} />
            <DropdownMenuContent className="w-52">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Rủi ro RR-1024</DropdownMenuLabel>
                <DropdownMenuItem>Sửa <DropdownMenuShortcut>Ctrl E</DropdownMenuShortcut></DropdownMenuItem>
                <DropdownMenuItem>Nhân bản</DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive">Xoá</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge>Mới</Badge>
          <Badge variant="secondary">Nháp</Badge>
          <Badge variant="outline">Q4/2026</Badge>
          <Badge variant="destructive">Quá hạn</Badge>
          <Kbd>Ctrl</Kbd>
          <Kbd>K</Kbd>
        </div>
      </DocExample>

      <DocExample id="shadcn-inputs" title="Nhập liệu" code={'<Field>\n  <FieldLabel htmlFor="title">Tên rủi ro</FieldLabel>\n  <Input id="title" />\n  <FieldDescription>…</FieldDescription>\n</Field>'}>
        <div className="grid max-w-xl gap-4">
          <Field>
            <FieldLabel htmlFor="sc-title">Tên rủi ro</FieldLabel>
            <Input id="sc-title" placeholder="VD: Gián đoạn core banking" />
            <FieldDescription>Ít nhất 10 ký tự.</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="sc-dept">Đơn vị</FieldLabel>
            <Select items={DEPTS} defaultValue="credit">
              <SelectTrigger id="sc-dept" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DEPTS.map((d) => (
                  <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel htmlFor="sc-note">Mô tả</FieldLabel>
            <Textarea id="sc-note" placeholder="Diễn biến, nguyên nhân…" />
          </Field>
          <Field>
            <FieldLabel htmlFor="sc-bad">Mã (lỗi)</FieldLabel>
            <Input id="sc-bad" aria-invalid defaultValue="td42" />
          </Field>
          <div className="flex flex-wrap items-center gap-6">
            <Label className="gap-2"><Checkbox defaultChecked /> Gửi email</Label>
            <Label className="gap-2"><Switch defaultChecked /> Tự động lưu</Label>
            <RadioGroup defaultValue="m" className="flex gap-4" aria-label="Mức">
              <Label className="gap-2"><RadioGroupItem value="l" /> Thấp</Label>
              <Label className="gap-2"><RadioGroupItem value="m" /> Trung bình</Label>
              <Label className="gap-2"><RadioGroupItem value="h" /> Cao</Label>
            </RadioGroup>
          </div>
          {/* Slider của shadcn chưa nhận aria-label cho nút kéo → bọc trong Label để có tên */}
          <Label className="grid max-w-80 gap-2">
            Ngưỡng cảnh báo: {vol[0]}%
            <Slider value={vol} onValueChange={(v) => setVol(v as number[])} max={100} />
          </Label>
          <Progress value={64} aria-label="Tiến độ" className="max-w-80" />
        </div>
      </DocExample>

      <DocExample id="shadcn-overlays" title="Dialog · Popover · Tabs · Accordion · Card · Alert" code={'<Dialog>\n  <DialogTrigger render={<Button />}>Mở</DialogTrigger>\n  <DialogContent>…</DialogContent>\n</Dialog>'}>
        <div className="flex flex-wrap items-center gap-2">
          <Dialog>
            <DialogTrigger render={<Button variant="outline">Mở hộp thoại</Button>} />
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Đóng rủi ro RR-1024?</DialogTitle>
                <DialogDescription>Rủi ro sẽ chuyển sang trạng thái “Đã đóng”. Có thể mở lại trong 30 ngày.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose render={<Button variant="outline">Huỷ</Button>} />
                <DialogClose render={<Button>Đóng rủi ro</Button>} />
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Popover>
            <PopoverTrigger render={<Button variant="outline">Popover</Button>} />
            <PopoverContent>
              <PopoverHeader>
                <PopoverTitle>Hạn mức</PopoverTitle>
                <PopoverDescription>Sửa nhanh hạn mức phê duyệt.</PopoverDescription>
              </PopoverHeader>
              <Input aria-label="Hạn mức" defaultValue="500.000.000" />
            </PopoverContent>
          </Popover>
        </div>
        <Tabs defaultValue="info" className="max-w-xl">
          <TabsList variant="line">
            <TabsTrigger value="info">Thông tin</TabsTrigger>
            <TabsTrigger value="plan">Kế hoạch</TabsTrigger>
            <TabsTrigger value="history">Lịch sử</TabsTrigger>
          </TabsList>
          <TabsContent value="info">Tab dạng gạch chân (Fluent).</TabsContent>
          <TabsContent value="plan">Kế hoạch xử lý…</TabsContent>
          <TabsContent value="history">Lịch sử thay đổi…</TabsContent>
        </Tabs>
        <Tabs defaultValue="a" className="max-w-xl">
          <TabsList>
            <TabsTrigger value="a">Tuần</TabsTrigger>
            <TabsTrigger value="b">Tháng</TabsTrigger>
            <TabsTrigger value="c">Quý</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Tổn thất Q4</CardTitle>
              <CardDescription>So với Q3: −12,3%</CardDescription>
            </CardHeader>
            <CardContent className="text-2xl font-semibold">6,1 tỷ</CardContent>
            <CardFooter><Button size="sm" variant="outline">Chi tiết</Button></CardFooter>
          </Card>
          <div className="flex flex-col gap-3">
            <Alert>
              <AlertTitle>Đã lưu nháp</AlertTitle>
              <AlertDescription>Bản nháp được lưu lúc 14:02.</AlertDescription>
            </Alert>
            <Alert variant="destructive">
              <AlertTitle>KRI vượt ngưỡng</AlertTitle>
              <AlertDescription>Tỷ lệ nợ xấu SME 3,6% (ngưỡng 3,5%).</AlertDescription>
            </Alert>
          </div>
        </div>
        <Accordion className="max-w-xl">
          <AccordionItem value="1">
            <AccordionTrigger>Nguyên nhân</AccordionTrigger>
            <AccordionContent>Phân quyền phê duyệt trên hệ thống LOS chưa chặn vượt hạn mức.</AccordionContent>
          </AccordionItem>
          <AccordionItem value="2">
            <AccordionTrigger>Ảnh hưởng</AccordionTrigger>
            <AccordionContent>3 khoản vay, tổng dư nợ 2,6 tỷ.</AccordionContent>
          </AccordionItem>
        </Accordion>
      </DocExample>
    </TooltipProvider>
  )
}
