using System.Globalization;
using System.Text;
using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Spreadsheet;

namespace Bong.Server.Export;

public enum ExcelFormat { Text, Integer, Number, Currency, Percent, Date, DateTime }

/// <summary>Cột xuất: tiêu đề, cách lấy giá trị, định dạng, độ rộng (ký tự).</summary>
public sealed record ExcelColumn<T>(string Header, Func<T, object?> Value, ExcelFormat Format = ExcelFormat.Text, double Width = 18);

/// <summary>
/// Xuất Excel kiểu streaming (OpenXmlWriter / SAX): RAM không tăng theo số dòng — xuất được hàng trăm nghìn dòng.
/// Ghi ra file tạm (gói ZIP cần stream seek được) rồi chép sang <paramref name="output"/> (vd. Response.Body).
/// Ô chữ là inline string, KHÔNG bao giờ là công thức → không dính “CSV/formula injection” khi mở bằng Excel.
/// </summary>
public static class ExcelExporter
{
    public const int MaxRows = 1_048_575;

    public static async Task<int> WriteAsync<T>(Stream output, IAsyncEnumerable<T> rows, IReadOnlyList<ExcelColumn<T>> columns,
        string sheetName = "Dữ liệu", string? title = null, CancellationToken ct = default)
    {
        var tmp = Path.GetTempFileName();
        var count = 0;
        try
        {
            await using (var fs = new FileStream(tmp, FileMode.Create, FileAccess.ReadWrite, FileShare.None, 1 << 16, FileOptions.Asynchronous))
            {
                using var doc = SpreadsheetDocument.Create(fs, SpreadsheetDocumentType.Workbook);
                var wb = doc.AddWorkbookPart();
                wb.Workbook = new Workbook();
                var styles = wb.AddNewPart<WorkbookStylesPart>();
                styles.Stylesheet = BuildStylesheet();
                styles.Stylesheet.Save();
                var ws = wb.AddNewPart<WorksheetPart>();
                var headerRow = title is null ? 1u : 3u;
                var lastCol = ColName(columns.Count);

                using (var w = OpenXmlWriter.Create(ws))
                {
                    w.WriteStartElement(new Worksheet());
                    // Cố định dòng tiêu đề khi cuộn
                    w.WriteStartElement(new SheetViews());
                    w.WriteStartElement(new SheetView { WorkbookViewId = 0 });
                    w.WriteElement(new Pane { VerticalSplit = headerRow, TopLeftCell = $"A{headerRow + 1}", ActivePane = PaneValues.BottomLeft, State = PaneStateValues.Frozen });
                    w.WriteEndElement();
                    w.WriteEndElement();
                    w.WriteStartElement(new Columns());
                    for (var i = 0; i < columns.Count; i++)
                        w.WriteElement(new Column { Min = (uint)i + 1, Max = (uint)i + 1, Width = columns[i].Width, CustomWidth = true });
                    w.WriteEndElement();

                    w.WriteStartElement(new SheetData());
                    if (title is not null)
                    {
                        w.WriteStartElement(new Row { RowIndex = 1 });
                        w.WriteElement(TextCell($"A1", title, Style.Title));
                        w.WriteEndElement();
                    }
                    w.WriteStartElement(new Row { RowIndex = headerRow });
                    for (var i = 0; i < columns.Count; i++) w.WriteElement(TextCell($"{ColName(i + 1)}{headerRow}", columns[i].Header, Style.Header));
                    w.WriteEndElement();

                    var r = headerRow;
                    await foreach (var item in rows.WithCancellation(ct))
                    {
                        if (count >= MaxRows - headerRow) throw new InvalidOperationException($"Vượt giới hạn {MaxRows:N0} dòng của Excel — hãy lọc bớt.");
                        r++;
                        count++;
                        w.WriteStartElement(new Row { RowIndex = r });
                        for (var i = 0; i < columns.Count; i++)
                        {
                            var cell = ValueCell($"{ColName(i + 1)}{r}", columns[i].Value(item), columns[i].Format);
                            if (cell is not null) w.WriteElement(cell);
                        }
                        w.WriteEndElement();
                    }
                    w.WriteEndElement(); // SheetData
                    w.WriteElement(new AutoFilter { Reference = $"A{headerRow}:{lastCol}{Math.Max(r, headerRow)}" });
                    w.WriteEndElement(); // Worksheet
                }

                var sheetNameSafe = SafeSheetName(sheetName);
                wb.Workbook.AppendChild(new Sheets(new Sheet { Id = wb.GetIdOfPart(ws), SheetId = 1, Name = sheetNameSafe }));
                // AutoFilter cần defined name ẩn để Excel nhận đúng
                wb.Workbook.AppendChild(new DefinedNames(new DefinedName($"'{sheetNameSafe.Replace("'", "''")}'!$A${headerRow}:${lastCol}${Math.Max(headerRow + (uint)count, headerRow)}")
                {
                    Name = "_xlnm._FilterDatabase", LocalSheetId = 0, Hidden = true,
                }));
                wb.Workbook.Save();
            }
            await using var read = new FileStream(tmp, FileMode.Open, FileAccess.Read, FileShare.Read, 1 << 16, FileOptions.Asynchronous);
            await read.CopyToAsync(output, ct);
            return count;
        }
        finally
        {
            try { File.Delete(tmp); } catch { /* tệp tạm — bỏ qua */ }
        }
    }

    /// <summary>Bản đồng bộ cho IEnumerable (dữ liệu đã có trong bộ nhớ).</summary>
    public static Task<int> WriteAsync<T>(Stream output, IEnumerable<T> rows, IReadOnlyList<ExcelColumn<T>> columns, string sheetName = "Dữ liệu", string? title = null, CancellationToken ct = default) =>
        WriteAsync(output, ToAsync(rows), columns, sheetName, title, ct);

    private static async IAsyncEnumerable<T> ToAsync<T>(IEnumerable<T> src)
    {
        foreach (var x in src) yield return x;
        await Task.CompletedTask;
    }

    private enum Style : uint { Default = 0, Header = 1, Integer = 2, Number = 3, Currency = 4, Percent = 5, Date = 6, DateTime = 7, Title = 8 }

    private static Cell TextCell(string reference, string text, Style style = Style.Default) =>
        new(new InlineString(new Text(CleanXml(text)) { Space = SpaceProcessingModeValues.Preserve }))
        {
            CellReference = reference, DataType = CellValues.InlineString, StyleIndex = (uint)style,
        };

    private static Cell? ValueCell(string reference, object? v, ExcelFormat fmt)
    {
        if (v is null || v is string { Length: 0 }) return null;
        switch (v)
        {
            case DateOnly d: return DateCell(reference, d.ToDateTime(TimeOnly.MinValue), fmt == ExcelFormat.DateTime ? Style.DateTime : Style.Date);
            case DateTime dt: return DateCell(reference, dt, fmt == ExcelFormat.DateTime ? Style.DateTime : Style.Date);
            case DateTimeOffset dto: return DateCell(reference, dto.LocalDateTime, fmt == ExcelFormat.DateTime ? Style.DateTime : Style.Date);
            case bool b: return TextCell(reference, b ? "✓" : "");
            case sbyte or byte or short or ushort or int or uint or long or ulong or float or double or decimal:
                var n = Convert.ToDecimal(v, CultureInfo.InvariantCulture);
                var style = fmt switch
                {
                    ExcelFormat.Currency => Style.Currency,
                    ExcelFormat.Percent => Style.Percent,
                    ExcelFormat.Integer => Style.Integer,
                    ExcelFormat.Number => Style.Number,
                    _ => n == decimal.Truncate(n) ? Style.Integer : Style.Number,
                };
                return new Cell { CellReference = reference, DataType = CellValues.Number, StyleIndex = (uint)style, CellValue = new CellValue(n) };
            default:
                return TextCell(reference, Convert.ToString(v, CultureInfo.CurrentCulture) ?? "");
        }
    }

    private static Cell DateCell(string reference, DateTime d, Style style) =>
        new() { CellReference = reference, StyleIndex = (uint)style, CellValue = new CellValue(d.ToOADate().ToString(CultureInfo.InvariantCulture)) };

    private static Stylesheet BuildStylesheet() => new(
        new NumberingFormats(
            new NumberingFormat { NumberFormatId = 164, FormatCode = "#,##0 \"₫\"" },
            new NumberingFormat { NumberFormatId = 165, FormatCode = "dd/mm/yyyy" },
            new NumberingFormat { NumberFormatId = 166, FormatCode = "dd/mm/yyyy hh:mm" }) { Count = 3 },
        new Fonts(
            new Font(new FontSize { Val = 11 }, new FontName { Val = "Calibri" }),
            new Font(new Bold(), new FontSize { Val = 11 }, new FontName { Val = "Calibri" }),
            new Font(new Bold(), new FontSize { Val = 14 }, new FontName { Val = "Calibri" })) { Count = 3 },
        new Fills(
            new Fill(new PatternFill { PatternType = PatternValues.None }),
            new Fill(new PatternFill { PatternType = PatternValues.Gray125 }),
            new Fill(new PatternFill(new ForegroundColor { Rgb = "FFEBF3FC" }) { PatternType = PatternValues.Solid })) { Count = 3 },
        new Borders(
            new Border(),
            new Border(new LeftBorder(), new RightBorder(), new TopBorder(), new BottomBorder(new Color { Rgb = "FF0F6CBD" }) { Style = BorderStyleValues.Thin }, new DiagonalBorder())) { Count = 2 },
        new CellFormats(
            new CellFormat(),                                                                                                  // 0 Default
            new CellFormat { FontId = 1, FillId = 2, BorderId = 1, ApplyFont = true, ApplyFill = true, ApplyBorder = true },   // 1 Header
            new CellFormat { NumberFormatId = 3, ApplyNumberFormat = true },                                                   // 2 #,##0
            new CellFormat { NumberFormatId = 4, ApplyNumberFormat = true },                                                   // 3 #,##0.00
            new CellFormat { NumberFormatId = 164, ApplyNumberFormat = true },                                                 // 4 ₫
            new CellFormat { NumberFormatId = 10, ApplyNumberFormat = true },                                                  // 5 0.00%
            new CellFormat { NumberFormatId = 165, ApplyNumberFormat = true },                                                 // 6 ngày
            new CellFormat { NumberFormatId = 166, ApplyNumberFormat = true },                                                 // 7 ngày giờ
            new CellFormat { FontId = 2, ApplyFont = true }) { Count = 9 });                                                    // 8 Title

    public static string ColName(int n)
    {
        var sb = new StringBuilder();
        while (n > 0) { var m = (n - 1) % 26; sb.Insert(0, (char)('A' + m)); n = (n - 1) / 26; }
        return sb.ToString();
    }

    private static string SafeSheetName(string s)
    {
        var clean = new string(s.Where(c => c is not ('\\' or '/' or '?' or '*' or '[' or ']' or ':')).ToArray()).Trim('\'');
        return string.IsNullOrWhiteSpace(clean) ? "Sheet1" : clean[..Math.Min(31, clean.Length)];
    }

    /// <summary>Bỏ ký tự điều khiển XML không hợp lệ (dữ liệu dán từ nơi khác hay có).</summary>
    private static string CleanXml(string s)
    {
        if (s.All(XmlOk)) return s;
        return new string(s.Where(XmlOk).ToArray());
        static bool XmlOk(char c) => c is '\t' or '\n' or '\r' || c >= 0x20 && c != 0xFFFE && c != 0xFFFF;
    }
}
