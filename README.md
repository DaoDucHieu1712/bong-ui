# BongUI — React 19 + Tailwind CSS v4 trên nền shadcn/ui (Base UI)

Bộ control phong cách **Outlook / Microsoft Fluent 2** cho ứng dụng nghiệp vụ nhiều form và báo cáo.
Hơn 100 component, 99 icon: bộ nhập liệu đầy đủ + BongForm (schema, kiểm tra hợp lệ, wizard, tự lưu nháp), hệ layout, `BongDataGrid` (134 chức năng), biểu đồ, component nghiệp vụ (ma trận rủi ro, KPI, pivot, Gantt, Kanban, bình luận @nhắc tên, lịch sử thay đổi), đa phương tiện (ảnh, cắt / nén ảnh, video, bản đồ). Theme sáng / tối / tương phản cao, tiếng Việt / tiếng Anh, RTL, mật độ gọn. Phần nền là **shadcn/ui bản Base UI** với style “fluent” (`src/components/ui`), phân phối qua **shadcn registry `@bong`**. Có thư viện .NET đi kèm (`server/`).

```
npm install
npm run dev          # trang tài liệu  http://localhost:5173
npm run build        # type-check + build docs thành 1 file dist/index.html
npm test             # Vitest (core + component)
npm run test:e2e     # Playwright: tương tác, a11y (axe), so ảnh (cần build trước)
npm run ui:sync      # sinh lại src/components/ui từ shadcn (vendor/) + registry/style-fluent.css
npm run registry:build # dựng registry shadcn @bong → public/r/*.json
npm run build:lib    # (tuỳ chọn) gói npm @bong/ui vào dist-lib/
npm run size         # kiểm tra ngân sách kích thước bundle (sau build:lib)
```

## Nền shadcn/ui

```
vendor/shadcn/            mã nguồn shadcn (Base UI) + style-nova + CSS dùng chung — bản gốc, ghi commit trong COMMIT
registry/style-fluent.css giao diện Fluent: ghi đè lớp cn-* của shadcn (nút, ô nhập, checkbox, tab, dialog…)
scripts/shadcn-sync.mjs   ghép 2 thứ trên → src/components/ui/*.tsx (class đã giải sẵn, như CLI shadcn làm)
src/components/ui/        47 component shadcn style Fluent — dùng trực tiếp được: import { Button } from '@/components/ui/button'
src/bong-ui/              BongUI: Button, Dialog, Tabs, Menu… là lớp API mỏng trên ui/*; DataGrid, Form, biểu đồ… dùng chung nền
```

- **Đổi giao diện control:** sửa `registry/style-fluent.css` rồi `npm run ui:sync`. Không sửa tay file trong `src/components/ui` của repo này.
- **Cập nhật shadcn:** chép bản mới vào `vendor/shadcn`, chạy `ui:sync`, xem `git diff src/components/ui`.
- **Biến chuẩn shadcn** (`--background`, `--primary`, `--border`, `--ring`…) trỏ về token `--bong-*` (`src/bong-ui/styles/shadcn.css`), nên component shadcn bất kỳ (kể cả từ registry khác) tự theo theme sáng / tối / tương phản cao và mật độ của `BongProvider`.
- Bản vá nhỏ so với shadcn gốc (đều nằm trong `shadcn-sync.mjs`): icon lucide → icon Fluent của BongUI; Portal gắn vào vùng của `BongProvider scope="local"`; z-index theo thang lớp BongUI; focus ring 2px, bo góc 4px, menu nền đặc, chữ tab đạt tương phản AA.
- Chưa đưa vào: calendar, chart, command, input-otp, resizable, sonner, carousel, sidebar (cần thêm thư viện ngoài hoặc provider riêng).

## Dùng trong dự án khác

**Cách 1 — shadcn registry `@bong` (khuyên dùng):** registry được GitHub Pages host tự động mỗi lần push vào `main` (`.github/workflows/pages.yml`). Trong dự án:

```jsonc
// components.json
"registries": { "@bong": "https://daoduchieu1712.github.io/bong-ui/r/{name}.json" }
```

Muốn host nội bộ thì đặt thư mục `public/r` (sinh bởi `npm run registry:build`) lên máy chủ tĩnh bất kỳ và đổi URL tương ứng. Trang docs: https://daoduchieu1712.github.io/bong-ui/

```bash
npx shadcn@latest add @bong/fluent-theme        # token + biến shadcn + CSS dùng chung
npx shadcn@latest add @bong/button @bong/dialog # từng control
npx shadcn@latest add @bong/bong-ui             # cả bộ BongUI (tự kéo các control nền cần dùng)
```

```css
@import 'tailwindcss';
@import './bong-ui/styles/tailwind.css';
```

Mã được chép vào dự án — sửa trực tiếp như mọi component shadcn. Đã thử ở môi trường dựng: dự án Vite mới + `components.json` → `shadcn add @bong/dialog @bong/select @bong/tabs @bong/bong-ui` → `tsc` sạch, build và chạy đúng (theme sáng / tối, DataGrid, dialog).

**Cách 2 — gói npm** (`npm run build:lib && cd dist-lib && npm pack`): như trước, nay gói thêm `src/components/ui` và phụ thuộc `@base-ui/react`.

## Provider: theme, ngôn ngữ, mật độ, RTL

```tsx
<BongProvider theme="system" locale="vi-VN" density="comfortable" dir="ltr">
  <App />
</BongProvider>
```

- `theme`: `light` · `dark` · `high-contrast` · `system`. Màu tối là bảng màu riêng (không đảo màu tự động), đã kiểm tra tương phản WCAG AA bằng axe trên mọi trang docs.
- `locale`: `vi-VN` · `en-US`; ghi đè / thêm câu chữ bằng `messages`. Thông báo kiểm tra hợp lệ và DataGrid cũng theo locale.
- `density="compact"`: chiều cao control 28px thay 32px. `dir="rtl"`: bố cục và phím mũi tên đảo chiều.
- `scope="local"` để áp dụng cho một vùng (popup cũng nằm trong vùng đó). Không có Provider thì mặc định tiếng Việt, theme sáng.
- Trang docs có nút ⚙ để thử cả 4 tuỳ chọn.

## Biểu đồ

`BongBarChart` (nhóm, xếp chồng, ngang, đường tham chiếu), `BongLineChart` (vùng, crosshair, nhãn cuối đường), `BongDonutChart` (gộp “Khác” từ lát thứ 9), `BongHeatmap`. Bảng 8 màu cố định đã kiểm tra cho người mù màu (sáng + tối), màu theo thực thể chứ không theo thứ hạng. Mỗi biểu đồ có nút “Bảng” để xem dữ liệu dạng bảng, duyệt bằng phím ← →, chú giải bấm để ẩn chuỗi. Định dạng tiền: `axisFormat={readableVND}`.

## Nghiệp vụ & cộng tác

| Component | Điểm chính |
|---|---|
| `BongRiskMatrix` | Ma trận 5×5, bấm ô để lọc; lưới ARIA, phím mũi tên; mức rủi ro dùng token theo theme |
| `BongKpiCard` | Biết chiều “tốt” (nợ xấu giảm là tốt), sparkline, tiến độ mục tiêu, trạng thái có icon + chữ |
| `BongPivotTable` | Người dùng tự đổi hàng / cột / giá trị / phép tổng hợp; tổng phụ tính lại từ dữ liệu gốc |
| `BongGantt` | Ngày / tuần / tháng, mốc, phụ thuộc, vạch hôm nay, việc trễ có nhãn “trễ hạn” |
| `BongKanban` | Kéo thả + đầy đủ bàn phím (Space nhấc, mũi tên, Space thả), giới hạn WIP |
| `BongCommentThread` | @nhắc tên (tìm không dấu / tìm server), trả lời, sửa / xoá; trả về id người được nhắc |
| `BongAuditLog` | Lịch sử theo ngày, trường cũ → mới, văn bản dài so từng từ; `diffObjects()` |

## Component bổ sung

`BongStepper` · `BongPopover` · `BongCommandPalette` (Ctrl + K) · `BongPeoplePicker` · `BongEmptyState` · `BongNotificationCenter` · `BongFilePreview` (ảnh / PDF / CSV) · `BongRichText` (đầu ra qua `sanitizeHtml` allowlist) · `BongSplitButton` · `BongToggleButton`. BongForm thêm `steps` (wizard, kiểm tra theo bước) và `draftKey` (tự lưu nháp, không lưu mật khẩu / OTP / file).

## Bổ sung

Tất cả không dùng thêm thư viện ngoài.

- `BongCalendar`: lịch tháng / tuần / ngày / lịch trình kiểu Outlook. Kéo để tạo, kéo thả để dời, kéo cạnh dưới để đổi giờ.
- `BongDateTimePicker`: chọn ngày và giờ trong một ô.
- `BongPersona`, `BongHoverCard`, `BongPersonCard`: hiển thị người và thẻ thông tin khi rê chuột.
- `BongDescriptions`: danh sách nhãn – giá trị cho màn chi tiết.
- `BongTimeline`: dòng thời gian dọc.
- `BongInlineEdit`: sửa tại chỗ.
- `BongContextMenu`: menu chuột phải, có menu con.
- `BongTransfer`: hai danh sách chuyển qua lại.
- `BongCarousel`: băng chuyền trang.
- `BongAnchor`: mục lục bám theo vị trí cuộn.
- `BongLineChart stacked`, `BongGauge`, `BongSparkline`: biểu đồ vùng xếp chồng, đồng hồ chỉ số, biểu đồ mini.
- `BongCodeBlock`, `BongCopyButton`: khối mã tô màu và nút sao chép.
- `BongLink`, `BongInfoTip`, `BongKbd`: liên kết, ⓘ giải thích, phím tắt.
- `BongQRCode` + `encodeQr`: bộ mã hoá QR viết sẵn, đối chiếu khớp từng ô với thư viện `qrcode` của Python.
- `BongSignaturePad`: ô ký tay, có chế độ gõ tên.
- `BongWatermark`: hình mờ tên người xem.
- `BongBackTop`: nút lên đầu trang.
- `BongVirtualList`: danh sách ảo, chạy mượt với 100.000 dòng.

## Đa phương tiện

Không thêm thư viện ngoài.

- `BongImage`: giữ chỗ theo `ratio`, tải lười, khung chờ / nền mờ, ảnh lỗi (Thử lại hoặc `fallback`), `caption`, `preview` mở trình xem toàn màn hình (phóng, kéo, xoay, lật, tải xuống). `BongImageGroup` xem chung nhiều ảnh, `BongImageGallery` lưới ảnh có “+n”, `BongImageViewer` dùng riêng.
- `BongImageCropper` (khung chữ nhật / tròn, xoay 90° và ±45°, lật) + `compressImage`, `cropImage`, `readImageInfo`: xử lý bằng canvas ngay trên trình duyệt trước khi tải lên.
- `BongVideo`: thanh điều khiển Fluent, phụ đề WebVTT, chương, tốc độ, hình trong hình, toàn màn hình, `resumeKey` nhớ vị trí; link YouTube / Vimeo nhúng kiểu bấm mới tải (youtube-nocookie).
- `BongMap`: bản đồ tile (mặc định OpenStreetMap, đổi bằng `tileUrl` để tự host trong mạng nội bộ), ghim màu + popup, gom cụm, vòng tròn / vùng / tuyến, vị trí của tôi, thước tỷ lệ; theme tối đảo màu tile.

## Phía server (.NET)

Thư mục `server/` — xem `server/README.md`. Gồm: dịch bộ lọc DataGrid sang EF Core (whitelist trường, tham số SQL, so khớp không dấu bằng collation), xuất Excel streaming, và **tệp quy tắc dùng chung** client ↔ server (`ruleContract()` + `ContractValidator<T>` FluentValidation) với bộ ca kiểm thử đối chiếu chạy ở cả hai phía. `fromProblemDetails()` đổi lỗi ASP.NET sang lỗi form.

## Quy ước API (giống React chuẩn)

| Việc | Cách viết |
|---|---|
| Giá trị điều khiển | `value` + `onChange(next)`; Checkbox/Switch dùng `checked` + `onChange` |
| Mở / đóng | `open` + `onOpenChange` (Dialog, Drawer, Tour) |
| Trạng thái phụ | `x` + `onXChange` (vd. Tree `checked/onCheckedChange`, `expanded/onExpandedChange`) |
| Không điều khiển | `defaultValue`, `defaultOpen`… |
| Phương thức | `ref` (prop thường ở React 19) → handle: `DataGridHandle`, `TreeHandle`, `SelectHandle`, Tour `start/next/goTo`… |
| Nội dung tuỳ biến | `ReactNode` hoặc render prop: `renderOption`, `renderLabel`, `columns[].render`, `renderDetail`, `footer={(close) => …}` |
| Ghi đè style | `className` — được merge bằng `tailwind-merge`, nên class truyền vào thắng class gốc |

## Styling: Tailwind có hệ thống

- **Token**: `styles/tokens.css` định nghĩa biến `--bong-*` (màu, bo góc, đổ bóng, type ramp). `styles/tailwind.css` map chúng thành utility qua `@theme inline`: `bg-brand`, `text-fg-2`, `border-stroke-2`, `bg-hover`, `rounded-md`, `shadow-16`, `text-300`, `ease-decel`, `animate-pop-in`, `ring-fluent`… Muốn đổi theme thì chỉ cần đổi biến `--bong-*`.
- **Biến thể**: component nhiều trạng thái dùng `tv()` (tailwind-variants) gom trong `components/styles.ts`: `controlStyles` (Input/Select/SpinButton/TreeSelect dùng chung), `buttonStyles`, `badgeStyles`, `optionStyles`… Nên tìm ở đây trước khi sửa style.
- **Quan trọng**: luôn import `tv` / `cn` từ `components/tv.ts`. Bản này đã khai báo token tuỳ biến cho tailwind-merge; nếu dùng `tv` gốc thì `text-300` sẽ bị coi là màu và mất khi merge với `text-fg`.

## Nhập liệu & Form

**Control mới:** `BongCombobox` (gợi ý tĩnh hoặc tải server, debounce, huỷ request cũ, thêm mục mới) · `BongTagInput` · `BongSlider` (1 giá trị hoặc khoảng) · `BongTimePicker` (gõ 930 / 9h30 / 3pm) · `BongPasswordInput` (độ mạnh, tiêu chí, Caps Lock) · `BongSearchBox` · `BongCheckboxGroup` · `BongSegmented` · `BongNumberInput` (VND / %, tự chèn dấu nghìn và giữ con trỏ, gõ tắt 500k · 5tr · 1,5tỷ) · `BongMaskedInput` (SĐT, CCCD, MST, biển số, mặt nạ tự định nghĩa) · `BongOtpInput` · `BongRating` · `BongColorPicker` (hue / SV, bảng màu, hex, hút màu, độ tương phản WCAG).

Logic định dạng nằm riêng trong `core/inputFormat.ts`, không phụ thuộc UI và đã có unit test.

**BongForm** dựng form từ schema:
- 29 kiểu trường nhập, cộng `array`, `section`, `custom`; bố cục lưới responsive.
- Quy tắc kiểm tra (`form/rules.ts`, dùng lại được ở Node): bắt buộc, độ dài, khoảng giá trị, email, `phoneVN`, `cccd`, `taxCode`, `match`, `custom`, và `async` (debounce, tự huỷ lần trước, hiện “Đang kiểm tra…”).
- Kiểm tra chéo nhiều trường qua `validate`.
- Trường hiện theo điều kiện (`visibleWhen`); trường đang ẩn thì không kiểm tra.
- Mảng trường: thêm / xoá / đổi thứ tự, lỗi tự dời theo phần tử.
- Khi gửi: hiện khối tổng hợp lỗi (bấm từng lỗi để nhảy tới ô) và focus vào ô lỗi đầu tiên.
- Lỗi trả về từ server: `onSubmit` trả `{ errors, message }`.
- Cảnh báo khi rời trang mà chưa lưu.

Cần tự bố cục thì dùng `useBongForm` + `bind(name)`.

```tsx
<BongForm
  schema={[
    { name: 'code', type: 'masked', label: 'Mã rủi ro', required: true, props: { mask: 'aa-0000' },
      rules: [{ type: 'async', validate: (v, _, signal) => api.checkCode(v, signal) }] },
    { name: 'loss', type: 'currency', label: 'Tổn thất ước tính', rules: [{ type: 'min', value: 0 }] },
    { name: 'vendor', type: 'text', label: 'Đối tác', required: true, visibleWhen: (v) => v.external },
  ]}
  initialValues={init}
  onSubmit={async (v) => { const r = await api.save(v); if (r.conflict) return { errors: { code: 'Đã tồn tại' } } }}
/>
```

## Hệ layout

| Thành phần | Dùng cho |
|---|---|
| `SPACE`, `BREAKPOINTS`, `Responsive<T>` | Thang khoảng cách Fluent 2 (`xxs` 2 … `xxxl` 32px) và mốc `sm 640 · md 1024 · lg 1366 · xl 1920`. Giá trị responsive viết mobile-first: `{ base: 1, md: 2, lg: 4 }` |
| `useBreakpoint`, `useBreakpointUp`, `useResponsive` | Đọc breakpoint của cửa sổ. Dùng chung một listener và chỉ render lại khi vượt qua mốc |
| `BongStack` / `BongInline` / `BongSpacer` | Xếp một chiều, `gap` theo token, có `divider`, `direction` responsive |
| `BongGrid` / `BongGridItem` | Lưới 12 cột, `columns` responsive, hoặc `minItemWidth` để tự chia cột (auto-fill) |
| `BongContainer` | Giới hạn bề rộng đọc `sm…xl` và tự tạo lề hai bên |
| `BongAppShell` + `BongNavItem` + `BongAppShellNavToggle` | Khung kiểu Outlook: header, nav thu gọn, main, aside, footer. **Đo bề rộng của chính khung** (ResizeObserver): khung nhỏ hơn `compactBelow` thì nav thành drawer có khoá focus và đóng bằng Esc |
| `BongSplitPane` | Hai vùng có thanh kéo (`role=separator`): kéo bằng chuột hoặc cảm ứng, phím ← → / Shift / Home / End, Enter hoặc bấm đúp để thu gọn, có `storageKey`. Vùng cố định tự co bằng CSS khi khung hẹp; kích thước người dùng đã chọn không bị ghi đè |
| `BongPageHeader` | Đầu trang: breadcrumb, nút quay lại, tiêu đề + badge, nút thao tác, mô tả, tabs |
| `BongToolbar` (+ `Group`, `Divider`) | Thanh lệnh `role=toolbar`, roving tabindex: một điểm dừng Tab, ← → Home End giữa các nút, tự bỏ qua nút đang disabled |

Quy ước: bố cục chỉ dùng token khoảng cách (`gap="m"`), không dùng số px tuỳ ý.

## DataGrid: kiến trúc hook

`BongDataGrid` chỉ là layout. Logic chia thành các hook nhỏ, ghép lại trong `useDataGrid`:

```
datagrid/
  useDataGrid.ts          controller: ghép hook, xử lý bàn phím/chuột, popup, ref handle
  hooks/
    useGridColumns        cây cột → cột lá, header nhiều tầng, ghim, ẩn, độ rộng, auto-columns
    useRowModel           rows ⇄ key, kiểu lọc theo cột
    useGridPipeline       tìm → lọc → sort → nhóm/cây → phân trang; useServerData (huỷ request, infinite)
    useGridVirtual        ảo hoá dòng + cột
    useGridSelection      chọn dòng, vùng ô, ô đang focus
    useGridEditing        sửa ô/dòng, kiểm tra, undo/redo, dirty, flash, applyTransaction
    useGridFormat         định dạng có điều kiện, tổng hợp
    useGridClipboard      copy/paste TSV với Excel
    useGridIO             xuất CSV/XLSX/PDF, nhập có xem trước + nhận diện header
    useGridPersist        lưu thứ tự/độ rộng/ghim/sort theo stateKey
  parts/                  Toolbar, GridHeader, GridBody, GridFooter, CardList, GridDialogs
```

Mỗi `part` nhận controller `g`, nên để sửa một tính năng thì chỉ cần mở đúng hook đó.
Ô tuỳ biến: `registerCell('ten', Component)` hoặc `columns[].render`.
Dữ liệu từ server: `dataSource={async ({ page, pageSize, sort, filter, search, signal }) => ({ rows, total })}`.

## Kiểm thử

| Bộ | Nội dung |
|---|---|
| `tests/unit/core.test.ts` | Biểu thức công thức, bộ lọc, parse số/ngày, lọc HTML an toàn, định dạng, i18n |
| `tests/unit/components.test.tsx` | Testing Library: Input, Checkbox, Switch, Tabs (bàn phím), Pagination, toast store, merge class |
| `tests/e2e/datagrid.py` | 24 kịch bản: sửa + kiểm tra, undo/redo, dán 2×2 từ Excel, công thức, thống kê vùng chọn, xuất XLSX, 100.000 dòng, server-side + huỷ request, realtime, sửa theo dòng, lazy tree, locale/RTL/responsive |
| `tests/e2e/components.py` | 30 kịch bản: tìm nhanh, Select (tìm không dấu), TreeSelect, DateRange, Dialog (focus trap, trả focus, alertdialog), Drawer, Toast, Tour (vị trí popover), kéo thả, nhập lại file đã xuất |
| `tests/unit/layout.test.tsx` | Token, Stack/Grid (style, span), SplitPane bằng bàn phím, Toolbar |
| `tests/e2e/layout.py` | 33 kịch bản: AppShell (thu gọn, drawer, Esc trả focus, điện thoại 2 màn), SplitPane (kéo, giới hạn, thu gọn), Toolbar (roving), Grid auto-fill, breakpoint ở 800px |
| `tests/unit/inputFormat.test.ts`, `form.test.tsx` | Định dạng số / mặt nạ / giờ / mật khẩu / màu; quy tắc kiểm tra, useBongForm (bất đồng bộ với đồng hồ giả lập, mảng, lỗi server), BongForm |
| `tests/e2e/forms.py` | 70 kịch bản: từng control (gõ tắt tiền, giữ con trỏ, mặt nạ + dán, OTP dán mã, combobox async + debounce, thẻ bị từ chối, slider / segmented bằng phím…) và luồng BongForm (tổng hợp lỗi, nhảy tới ô, kiểm tra trùng mã, trường điều kiện, mảng trường, khớp mật khẩu, bấm Gửi ngay sau khi gõ) |
| `tests/unit/theme.test.tsx`, `domain.test.ts`, `sanitize.test.ts`, `contract.test.ts` | Provider (theme / locale / scope), logic nghiệp vụ (mức rủi ro, pivot, gantt, kanban), lọc HTML, mention, diff, khớp lệnh; đối chiếu quy tắc với server |
| `tests/e2e/advanced.py` | 37 kịch bản: đổi theme / ngôn ngữ / mật độ / RTL và nhớ lựa chọn, biểu đồ (bảng, chú giải, phím), ma trận, pivot, gantt, kanban bằng phím, wizard + nháp, @nhắc tên, lịch sử, Ctrl + K, PeoplePicker, RichText chặn mã độc khi dán, Popover, thông báo |
| `tests/e2e/a11y.py` | axe-core (WCAG 2.1 A / AA) trên 85 trang × 2 theme: không còn lỗi serious / critical |
| `tests/e2e/visual.py` | Chụp 85 trang docs và so với `tests/e2e/baseline/`. Đổi giao diện có chủ đích thì chạy `--update` |
| `scripts/size-budget.mjs` | Gzip theo điểm dùng (Button, Form, DataGrid, biểu đồ, nghiệp vụ, cả thư viện, CSS) so với `scripts/size-budget.json` |

Yêu cầu cho e2e: `pip install playwright pillow && playwright install chromium`. Chạy trình duyệt khác: `python3 tests/e2e/run.py --browser firefox` (hoặc `webkit`; baseline ảnh riêng cho từng trình duyệt). `Dockerfile.ci` và `.github/workflows/ci.yml` dựng sẵn môi trường đủ 3 trình duyệt + .NET.

## Giới hạn hiện tại

- **Chưa chạy được ở môi trường dựng:** mã .NET (`server/`) chưa biên dịch / chạy test (không có .NET SDK); e2e trên Firefox / WebKit, `Dockerfile.ci` và workflow CI chưa chạy thử (chỉ có Chromium, không có Docker). Lần đầu hãy chạy `dotnet test server/Bong.Server.Tests` và `run.py --browser firefox`.
- Gói npm chưa được đưa lên registry; tên `@bong/ui` là tạm.
- Base UI làm bundle lớn hơn: dùng cả DataGrid ~207 KB gzip (trước ~131 KB), cả thư viện ~296 KB gzip; CSS dựng sẵn ~32 KB gzip vì chứa class của cả 47 component shadcn. Ngân sách trong `scripts/size-budget.json` đã cập nhật theo số mới.
- `Slider` của shadcn chưa nhận nhãn cho nút kéo — bọc trong `<Label>` để có tên cho trình đọc màn hình (BongSlider không bị).
- Base UI chuyển focus từ "focus guard" về đầu hộp thoại sau một nhịp — test e2e Tab vòng trong dialog có chờ 60 ms giữa các phím.
- `BongRichText` dựa trên `document.execCommand` (cũ nhưng mọi trình duyệt còn hỗ trợ) — đủ định dạng cơ bản; cần bảng / ảnh thì thay bằng Tiptap / Lexical, giữ `sanitizeHtml`. Server vẫn phải lọc lại HTML.
- `BongFilePreview` xem PDF bằng trình xem có sẵn của trình duyệt (Chrome headless không hiển thị được nên chưa kiểm tra tự động); Word / Excel cần chuyển PDF ở server.
- Lịch trong DatePicker / DateRangePicker chưa di chuyển được bằng phím mũi tên giữa các ngày (nhập ngày bằng bàn phím vẫn được).
- Xuất PDF từ DataGrid dùng hộp thoại in của trình duyệt.
- `virtualColumns` chỉ áp dụng cho header một tầng.
- Toolbar chưa tự gom nút thừa vào menu “Khác” khi thiếu chỗ.
- ColorPicker chưa chọn được độ trong suốt (alpha).
- Ảnh baseline phụ thuộc font và hệ điều hành. Nên tạo baseline trong `Dockerfile.ci` để máy dev và CI giống nhau.
