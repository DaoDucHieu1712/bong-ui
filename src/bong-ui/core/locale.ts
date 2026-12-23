/** Chuỗi giao diện của mọi component (DataGrid có bộ riêng trong i18n.ts). Chèn tham số bằng {0}, {1}… */
const vi = {
  close: 'Đóng',
  actions: 'Thao tác',
  barcode: 'Mã vạch {0}',
  selectRowN: 'Chọn dòng {0}',
  clear: 'Xoá',
  clearSelection: 'Xoá lựa chọn',
  remove: 'Gỡ',
  removeItem: 'Xoá {0}',
  loading: 'Đang tải…',
  loadingShort: 'Đang tải',
  noData: 'Không có dữ liệu',
  noResults: 'Không có kết quả',
  notFound: 'Không tìm thấy',
  selectPlaceholder: 'Chọn…',
  search: 'Tìm kiếm',
  searchEllipsis: 'Tìm kiếm…',
  searchTree: 'Tìm trong cây',
  selectAll: 'Chọn tất cả',
  selectRow: 'Chọn dòng',
  selectedCount: 'Đã chọn {0}',
  selectedOfMax: 'Đã chọn {0}/{1}',
  expandAll: 'Mở tất cả',
  collapseAll: 'Thu gọn',
  expand: 'Mở rộng',
  collapse: 'Thu gọn',
  increase: 'Tăng',
  decrease: 'Giảm',
  showPassword: 'Hiện mật khẩu',
  hidePassword: 'Ẩn mật khẩu',
  dismissMessage: 'Đóng thông báo',
  pagination: 'Phân trang',
  prevPage: 'Trang trước',
  nextPage: 'Trang sau',
  retry: 'Thử lại',
  back: 'Quay lại',
  createOption: 'Thêm “{0}”',
  from: 'Từ',
  to: 'Đến',
  // Avatar
  presence_available: 'Có mặt', presence_busy: 'Bận', presence_away: 'Vắng mặt', presence_dnd: 'Không làm phiền', presence_offline: 'Ngoại tuyến', 'presence_out-of-office': 'Nghỉ phép',
  // Sortable
  sortableEmpty: 'Kéo thả vào đây', sortableRole: 'mục có thể sắp xếp', sortableMoved: 'Đã chuyển tới vị trí {0} / {1}', sortableHelp: 'Kéo thả để sắp xếp, hoặc nhấn Alt + mũi tên.',
  // OTP
  otpLabel: 'Mã xác thực', otpChar: '{0}: ký tự {1} trên {2}',
  // Rating
  ratingLabel: 'Đánh giá', ratingValue: '{0} trên {1} sao',
  // TimePicker
  timeInvalid: 'Giờ không hợp lệ', timeRange: ' (trong khoảng {0}–{1})', timeOpen: 'Mở danh sách giờ', am: 'SA', pm: 'CH',
  // TagInput
  tagMax: 'Tối đa {0} mục', tagDuplicate: 'Đã có trong danh sách', tagEntered: 'Đã nhập', tagFull: 'Đã đủ {0} mục',
  // Password
  pwWeak: 'Yếu', pwFair: 'Trung bình', pwGood: 'Khá', pwStrong: 'Mạnh', capsLock: 'Caps Lock đang bật', pwStrength: 'Độ mạnh mật khẩu: ', pwPass: ' — đạt', pwFail: ' — chưa đạt',
  pwRuleLength: 'Tối thiểu {0} ký tự', pwRuleCase: 'Có chữ hoa và chữ thường', pwRuleDigit: 'Có chữ số', pwRuleSymbol: 'Có ký tự đặc biệt',
  // ColorPicker
  colorPick: 'Chọn màu', colorNone: 'chưa chọn', colorArea: 'Độ bão hoà và độ sáng', colorAreaValue: 'Bão hoà {0}%, sáng {1}%', colorHue: 'Sắc độ (hue)', colorSwatches: 'Bảng màu',
  colorHex: 'Mã màu hex', colorEyedropper: 'Lấy màu trên màn hình', colorOnWhite: 'Chữ trắng', colorOnBlack: 'Chữ đen', contrastLarge: 'AA chữ lớn', contrastFail: 'Không đạt',
  // FileUpload
  uploadMax: 'tối đa {0}', uploadFiles: '{0} tệp', uploadFailed: 'Tải lên thất bại', uploadBadType: 'Định dạng không được hỗ trợ', uploadTooBig: 'Vượt quá {0}', uploadTooMany: 'Vượt quá số lượng tệp cho phép',
  uploadDrop: 'Kéo thả tệp vào đây hoặc', uploadPick: 'chọn tệp', uploadAttach: 'Đính kèm tệp', uploading: 'Đang tải lên {0}%', uploaded: 'Đã tải lên',
  // DateRangePicker
  dateRangePlaceholder: 'Chọn khoảng thời gian', datePlaceholder: 'Chọn ngày', apply: 'Đồng ý', cancel: 'Hủy', dateEmpty: 'Chưa chọn ngày', custom: 'Tùy chọn',
  navPrevFast: 'Lùi nhanh', navPrev: 'Lùi', navNext: 'Tiến', navNextFast: 'Tiến nhanh', monthShort: 'Thg {0}',
  yearThis: 'Năm nay', yearPrev: 'Năm trước', yearsAgo: '{0} năm trước', yearNext: 'Năm sau', yearsLater: '{0} năm sau',
  weekdays: 'T2,T3,T4,T5,T6,T7,CN',
  preset_today: 'Hôm nay', preset_last3: '3 ngày gần nhất', preset_thisWeek: 'Tuần này', preset_thisMonth: 'Tháng này', preset_lastMonth: 'Tháng trước', preset_thisQuarter: 'Quý này', preset_thisYear: 'Năm nay',
  // Tour
  tourNext: 'Tiếp theo', tourPrev: 'Quay lại', tourSkip: 'Bỏ qua', tourFinish: 'Hoàn tất', tourStart: 'Bắt đầu', tourClose: 'Đóng hướng dẫn', tourSteps: 'Các bước', tourStep: 'Bước {0}',
  // Layout
  mainNav: 'Điều hướng chính', asideLabel: 'Thông tin bổ sung', navToggle: 'Ẩn / hiện điều hướng', resizeRegion: 'Đổi kích thước vùng',
  // Form
  required: '{0} là bắt buộc', fieldFallback: 'Trường này', errorsToFix: 'Có {0} lỗi cần sửa', save: 'Lưu', resetChanges: 'Huỷ thay đổi', unsaved: 'Có thay đổi chưa lưu', saved: 'Đã lưu',
  validating: 'Đang kiểm tra…', submitFailed: 'Không gửi được dữ liệu. Vui lòng thử lại.', addItem: 'Thêm {0}', moveUp: 'Đưa {0} lên', moveDown: 'Đưa {0} xuống', removeEntry: 'Xoá {0}',
  draftRestored: 'Đã khôi phục bản nháp lúc {0}', draftDiscard: 'Bỏ nháp', draftSaved: 'Đã lưu nháp {0}', stepOf: 'Bước {0}/{1}', moreOptions: 'Tuỳ chọn khác', perPage: '{0} / trang', rowsPerPage: 'Số dòng mỗi trang', stepDone: 'đã xong', stepError: 'có lỗi', stepCurrent: 'bước hiện tại', optional: 'Không bắt buộc', draftDiscarded: 'Đã bỏ bản nháp', next: 'Tiếp tục', prev: 'Quay lại', finish: 'Hoàn tất',
  // Số đọc được
  unitBillion: 'tỷ', unitMillion: 'triệu', unitThousand: 'nghìn',
  // Đa phương tiện
  play: 'Phát', pause: 'Tạm dừng', mute: 'Tắt tiếng', unmute: 'Bật tiếng', volume: 'Âm lượng', fullscreen: 'Toàn màn hình', exitFullscreen: 'Thoát toàn màn hình',
  pip: 'Hình trong hình', captions: 'Phụ đề', captionsOff: 'Tắt phụ đề', speed: 'Tốc độ phát', speedNormal: 'Bình thường', seek: 'Tua video', videoPlayer: 'Trình phát video',
  videoError: 'Không phát được video', timeOf: '{0} / {1}',
  zoomIn: 'Phóng to', zoomOut: 'Thu nhỏ', zoomReset: 'Vừa khung', rotateLeft: 'Xoay trái', rotateRight: 'Xoay phải', flip: 'Lật ngang', download: 'Tải xuống',
  prevImage: 'Ảnh trước', nextImage: 'Ảnh sau', imageOf: 'Ảnh {0}/{1}', imageError: 'Không tải được ảnh', imageViewer: 'Xem ảnh', moreImages: 'Xem thêm {0} ảnh', openImage: 'Phóng to: {0}',
  cropArea: 'Vùng cắt — kéo hoặc dùng phím mũi tên để di chuyển ảnh, +/− để phóng to', cropZoom: 'Thu phóng', cropRotate: 'Góc xoay',
  map: 'Bản đồ', mapRole: 'bản đồ', mapHelp: 'Kéo để di chuyển, cuộn chuột hoặc +/− để phóng to, mũi tên để di chuyển', myLocation: 'Vị trí của tôi', resetView: 'Về vị trí ban đầu',
  clusterN: '{0} điểm — bấm để phóng to', locationError: 'Không lấy được vị trí',
}
export type UiMessages = { [K in keyof typeof vi]: string }

const en: UiMessages = {
  close: 'Close', actions: 'Actions', barcode: 'Barcode {0}', selectRowN: 'Select row {0}', clear: 'Clear', clearSelection: 'Clear selection', remove: 'Remove', removeItem: 'Remove {0}',
  loading: 'Loading…', loadingShort: 'Loading', noData: 'No data', noResults: 'No results', notFound: 'Nothing found',
  selectPlaceholder: 'Select…', search: 'Search', searchEllipsis: 'Search…', searchTree: 'Search the tree',
  selectAll: 'Select all', selectRow: 'Select row', selectedCount: '{0} selected', selectedOfMax: '{0}/{1} selected',
  expandAll: 'Expand all', collapseAll: 'Collapse all', expand: 'Expand', collapse: 'Collapse', increase: 'Increase', decrease: 'Decrease',
  showPassword: 'Show password', hidePassword: 'Hide password', dismissMessage: 'Dismiss message', pagination: 'Pagination',
  prevPage: 'Previous page', nextPage: 'Next page', retry: 'Retry', back: 'Back', createOption: 'Add “{0}”', from: 'From', to: 'To',
  presence_available: 'Available', presence_busy: 'Busy', presence_away: 'Away', presence_dnd: 'Do not disturb', presence_offline: 'Offline', 'presence_out-of-office': 'Out of office',
  sortableEmpty: 'Drop items here', sortableRole: 'sortable item', sortableMoved: 'Moved to position {0} of {1}', sortableHelp: 'Drag to reorder, or press Alt + arrow keys.',
  otpLabel: 'Verification code', otpChar: '{0}: character {1} of {2}',
  ratingLabel: 'Rating', ratingValue: '{0} of {1} stars',
  timeInvalid: 'Invalid time', timeRange: ' (between {0} and {1})', timeOpen: 'Open time list', am: 'AM', pm: 'PM',
  tagMax: 'At most {0} items', tagDuplicate: 'Already in the list', tagEntered: 'Entered', tagFull: '{0} items reached',
  pwWeak: 'Weak', pwFair: 'Fair', pwGood: 'Good', pwStrong: 'Strong', capsLock: 'Caps Lock is on', pwStrength: 'Password strength: ', pwPass: ' — met', pwFail: ' — not met',
  pwRuleLength: 'At least {0} characters', pwRuleCase: 'Upper and lower case letters', pwRuleDigit: 'A number', pwRuleSymbol: 'A special character',
  colorPick: 'Pick a color', colorNone: 'none', colorArea: 'Saturation and brightness', colorAreaValue: 'Saturation {0}%, brightness {1}%', colorHue: 'Hue', colorSwatches: 'Swatches',
  colorHex: 'Hex color', colorEyedropper: 'Pick a color from the screen', colorOnWhite: 'White text', colorOnBlack: 'Black text', contrastLarge: 'AA large text', contrastFail: 'Fails',
  uploadMax: 'up to {0}', uploadFiles: '{0} files', uploadFailed: 'Upload failed', uploadBadType: 'File type not supported', uploadTooBig: 'Larger than {0}', uploadTooMany: 'Too many files',
  uploadDrop: 'Drag files here or', uploadPick: 'browse', uploadAttach: 'Attach files', uploading: 'Uploading {0}%', uploaded: 'Uploaded',
  dateRangePlaceholder: 'Select a date range', datePlaceholder: 'Select a date', apply: 'Apply', cancel: 'Cancel', dateEmpty: 'No date selected', custom: 'Custom',
  navPrevFast: 'Back faster', navPrev: 'Back', navNext: 'Forward', navNextFast: 'Forward faster', monthShort: 'M{0}',
  yearThis: 'This year', yearPrev: 'Last year', yearsAgo: '{0} years ago', yearNext: 'Next year', yearsLater: 'In {0} years',
  weekdays: 'Mo,Tu,We,Th,Fr,Sa,Su',
  preset_today: 'Today', preset_last3: 'Last 3 days', preset_thisWeek: 'This week', preset_thisMonth: 'This month', preset_lastMonth: 'Last month', preset_thisQuarter: 'This quarter', preset_thisYear: 'This year',
  tourNext: 'Next', tourPrev: 'Back', tourSkip: 'Skip', tourFinish: 'Done', tourStart: 'Start', tourClose: 'Close tour', tourSteps: 'Steps', tourStep: 'Step {0}',
  mainNav: 'Main navigation', asideLabel: 'Additional information', navToggle: 'Toggle navigation', resizeRegion: 'Resize region',
  required: '{0} is required', fieldFallback: 'This field', errorsToFix: 'Please fix {0} error(s)', save: 'Save', resetChanges: 'Discard changes', unsaved: 'Unsaved changes', saved: 'Saved',
  validating: 'Checking…', submitFailed: 'Could not submit. Please try again.', addItem: 'Add {0}', moveUp: 'Move {0} up', moveDown: 'Move {0} down', removeEntry: 'Remove {0}',
  draftRestored: 'Draft from {0} restored', draftDiscard: 'Discard draft', draftSaved: 'Draft saved {0}', stepOf: 'Step {0} of {1}', moreOptions: 'More options', perPage: '{0} / page', rowsPerPage: 'Rows per page', stepDone: 'completed', stepError: 'has errors', stepCurrent: 'current step', optional: 'Optional', draftDiscarded: 'Draft discarded', next: 'Continue', prev: 'Back', finish: 'Finish',
  unitBillion: 'B', unitMillion: 'M', unitThousand: 'K',
  play: 'Play', pause: 'Pause', mute: 'Mute', unmute: 'Unmute', volume: 'Volume', fullscreen: 'Full screen', exitFullscreen: 'Exit full screen',
  pip: 'Picture in picture', captions: 'Captions', captionsOff: 'Captions off', speed: 'Playback speed', speedNormal: 'Normal', seek: 'Seek', videoPlayer: 'Video player',
  videoError: 'This video cannot be played', timeOf: '{0} / {1}',
  zoomIn: 'Zoom in', zoomOut: 'Zoom out', zoomReset: 'Fit', rotateLeft: 'Rotate left', rotateRight: 'Rotate right', flip: 'Flip horizontally', download: 'Download',
  prevImage: 'Previous image', nextImage: 'Next image', imageOf: 'Image {0} of {1}', imageError: 'Image failed to load', imageViewer: 'Image viewer', moreImages: 'View {0} more images', openImage: 'Enlarge: {0}',
  cropArea: 'Crop area — drag or use arrow keys to move the image, +/− to zoom', cropZoom: 'Zoom', cropRotate: 'Rotation',
  map: 'Map', mapRole: 'map', mapHelp: 'Drag to pan, scroll or +/− to zoom, arrow keys to move', myLocation: 'My location', resetView: 'Reset view',
  clusterN: '{0} places — click to zoom in', locationError: 'Could not get your location',
}

export const UI_MESSAGES: Record<string, UiMessages> = { 'vi-VN': vi, 'en-US': en }

/** Thay {0}, {1}… */
export const fill = (s: string, ...args: (string | number)[]) => s.replace(/\{(\d+)\}/g, (_, i) => String(args[+i] ?? ''))
