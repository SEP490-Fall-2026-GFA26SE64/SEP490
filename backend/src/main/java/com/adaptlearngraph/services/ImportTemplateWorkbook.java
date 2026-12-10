package com.adaptlearngraph.services;

import java.util.List;
import java.util.regex.Pattern;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.ss.util.CellRangeAddressList;
import org.apache.poi.ss.util.CellReference;
import org.apache.poi.xssf.usermodel.*;

/**
 * Shared look and cross-sheet rules of the downloadable import templates (Question, Module, Certificate).
 * Mirrors the organization-structure template built in the frontend: Instructions first, orange input headers,
 * grey read-only lookup columns, reference sheets, strict dropdowns and stop-style error messages.
 * The palette mirrors frontend/src/shared/styles/tokens.css.
 */
final class ImportTemplateWorkbook {
    static final String PRIMARY = "EA580C", PRIMARY_DARK = "C2410C", TINT = "FFF5EB", CANVAS = "F8FAFC", MUTED = "F1F5F9",
            BORDER = "E2E8F0", TEXT = "0F172A", TEXT_MUTED = "64748B", SLATE = "334155", WHITE = "FFFFFF";
    private static final String FONT = "Calibri";

    /**
     * The only formula shape a template writes: a read-only name lookup such as
     * {@code IF($C2="","",IFERROR(INDEX('Skills'!$B$2:$B$40,MATCH($C2,'Skills'!$A$2:$A$40,0)),"Not found"))}.
     * Importers that otherwise reject formulas accept exactly this shape and never read its value.
     */
    static final Pattern LOOKUP_FORMULA = Pattern.compile(
            "IF\\(\\$?[A-Z]{1,2}\\$?[0-9]{1,5}=\"\",\"\",IFERROR\\(INDEX\\('?[A-Za-z ]{1,40}'?!\\$?[A-Z]{1,2}\\$?[0-9]{1,5}:\\$?[A-Z]{1,2}\\$?[0-9]{1,5},"
                    + "MATCH\\(\\$?[A-Z]{1,2}\\$?[0-9]{1,5},'?[A-Za-z ]{1,40}'?!\\$?[A-Z]{1,2}\\$?[0-9]{1,5}:\\$?[A-Z]{1,2}\\$?[0-9]{1,5},0\\)\\),\"[^\"<>=&]{0,40}\"\\)\\)");

    /** One column of a data sheet. {@code lookup} columns are grey, locked and filled by a formula. */
    record Column(String header, int width, boolean lookup, String note) {
        static Column input(String header, int width, String note) { return new Column(header, width, false, note); }
        static Column lookup(String header, int width, String note) { return new Column(header, width, true, note); }
    }

    private final XSSFWorkbook book;
    private final boolean en;
    private final XSSFCellStyle headerInput, headerLookup, headerReference, bodyInput, bodyInputAlt, bodyLookup, bodyReference, wrap;

    ImportTemplateWorkbook(XSSFWorkbook book, boolean en) {
        this.book = book;
        this.en = en;
        headerInput = header(PRIMARY, WHITE, PRIMARY_DARK, false);
        headerLookup = header(MUTED, SLATE, BORDER, true);
        headerReference = header(SLATE, WHITE, SLATE, false);
        bodyInput = body(WHITE, TEXT, false, false);
        bodyInputAlt = body(CANVAS, TEXT, false, false);
        bodyLookup = body(CANVAS, TEXT_MUTED, true, true);
        bodyReference = body(WHITE, TEXT, false, true);
        wrap = book.createCellStyle();
        wrap.setFont(font(11, false, false, TEXT));
        wrap.setWrapText(true);
        wrap.setVerticalAlignment(VerticalAlignment.TOP);
    }

    String t(String english, String vietnamese) { return en ? english : vietnamese; }

    static XSSFColor color(String hex) {
        int v = Integer.parseInt(hex, 16);
        return new XSSFColor(new byte[]{(byte) (v >> 16), (byte) (v >> 8), (byte) v}, null);
    }

    private XSSFFont font(int size, boolean bold, boolean italic, String hex) {
        var f = book.createFont();
        f.setFontName(FONT);
        f.setFontHeightInPoints((short) size);
        f.setBold(bold);
        f.setItalic(italic);
        f.setColor(color(hex));
        return f;
    }

    private void border(XSSFCellStyle style, String hex) {
        style.setBorderTop(BorderStyle.THIN); style.setBorderBottom(BorderStyle.THIN);
        style.setBorderLeft(BorderStyle.THIN); style.setBorderRight(BorderStyle.THIN);
        var c = color(hex);
        style.setTopBorderColor(c); style.setBottomBorderColor(c); style.setLeftBorderColor(c); style.setRightBorderColor(c);
    }

    private XSSFCellStyle header(String fill, String text, String line, boolean italic) {
        var s = book.createCellStyle();
        s.setFont(font(11, true, italic, text));
        s.setFillForegroundColor(color(fill));
        s.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        s.setVerticalAlignment(VerticalAlignment.CENTER);
        s.setIndention((short) 1);
        s.setWrapText(true);
        border(s, line);
        s.setLocked(true);
        return s;
    }

    private XSSFCellStyle body(String fill, String text, boolean italic, boolean locked) {
        var s = book.createCellStyle();
        s.setFont(font(11, false, italic, text));
        s.setFillForegroundColor(color(fill));
        s.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        s.setVerticalAlignment(VerticalAlignment.TOP);
        s.setWrapText(true);
        border(s, BORDER);
        s.setLocked(locked);
        return s;
    }

    /** Instructions sheet in the organization-structure layout: title, sheet table, numbered rules and legend. */
    XSSFSheet instructions(String title, String subtitle, List<String[]> sheets, List<String> rules) {
        var sheet = book.createSheet(t("Instructions", "Hướng dẫn"));
        sheet.setTabColor(color(SLATE));
        sheet.setDisplayGridlines(false);
        sheet.setColumnWidth(0, 3 * 256);
        sheet.setColumnWidth(1, 24 * 256);
        sheet.setColumnWidth(2, 46 * 256);
        sheet.setColumnWidth(3, 70 * 256);
        int r = 1;
        line(sheet, r, title, font(18, true, false, PRIMARY), null, 30);
        sheet.addMergedRegion(new CellRangeAddress(r, r, 1, 3));
        line(sheet, ++r, subtitle, font(11, false, false, TEXT_MUTED), null, -1);
        sheet.addMergedRegion(new CellRangeAddress(r, r, 1, 3));
        r += 2;
        var head = sheet.createRow(r++);
        head.setHeightInPoints(22);
        String[] labels = {t("Sheet", "Sheet"), t("One row means", "Mỗi dòng là"), t("Columns", "Các cột")};
        for (int i = 0; i < 3; i++) { var c = head.createCell(i + 1); c.setCellValue(labels[i]); c.setCellStyle(headerInput); }
        for (int i = 0; i < sheets.size(); i++) {
            var row = sheet.createRow(r++);
            var style = i % 2 == 0 ? bodyReference : bodyLookupPlain();
            for (int c = 0; c < 3; c++) { var cell = row.createCell(c + 1); cell.setCellValue(sheets.get(i)[c]); cell.setCellStyle(style); }
            row.setHeightInPoints(Math.max(20, 15 * sheets.get(i)[2].split("\n").length + 6));
        }
        r++;
        line(sheet, r++, t("Rules", "Quy tắc"), font(13, true, false, TEXT), null, 22);
        for (int i = 0; i < rules.size(); i++) {
            var row = line(sheet, r, (i + 1) + ".  " + rules.get(i), font(11, false, false, TEXT), null, -1);
            row.setHeightInPoints((float) Math.max(18, Math.ceil(rules.get(i).length() / 120.0) * 15 + 4));
            sheet.addMergedRegion(new CellRangeAddress(r, r, 1, 3));
            r++;
        }
        r++;
        line(sheet, r++, t("Legend", "Chú thích"), font(13, true, false, TEXT), null, 22);
        legend(sheet, r++, t("You fill", "Bạn nhập"), t("Orange header", "Tiêu đề màu cam"), TINT);
        legend(sheet, r++, t("Automatic", "Tự động"), t("Grey header, read-only: shows the name of the code you picked", "Tiêu đề xám, chỉ đọc: tự hiện tên theo mã đã chọn"), MUTED);
        legend(sheet, r, t("Reference", "Tham khảo"), t("Dark header: lists of valid values, not imported", "Tiêu đề đậm: danh sách giá trị hợp lệ, không được import"), CANVAS);
        return sheet;
    }

    private XSSFCellStyle plainLookup;
    private XSSFCellStyle bodyLookupPlain() {
        if (plainLookup == null) { plainLookup = body(CANVAS, TEXT, false, true); }
        return plainLookup;
    }

    private Row line(XSSFSheet sheet, int r, String text, XSSFFont font, String fill, float height) {
        var row = sheet.createRow(r);
        var style = book.createCellStyle();
        style.setFont(font);
        style.setWrapText(true);
        style.setVerticalAlignment(VerticalAlignment.TOP);
        if (fill != null) { style.setFillForegroundColor(color(fill)); style.setFillPattern(FillPatternType.SOLID_FOREGROUND); }
        var cell = row.createCell(1);
        cell.setCellValue(text);
        cell.setCellStyle(style);
        if (height > 0) row.setHeightInPoints(height);
        return row;
    }

    private void legend(XSSFSheet sheet, int r, String label, String meaning, String fill) {
        var row = sheet.createRow(r);
        var style = book.createCellStyle();
        style.setFont(font(11, false, false, TEXT));
        style.setFillForegroundColor(color(fill));
        style.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        border(style, BORDER);
        var a = row.createCell(1); a.setCellValue(label); a.setCellStyle(style);
        var b = row.createCell(2); b.setCellValue(meaning); b.setCellStyle(style);
    }

    /** Input sheet: styled header with notes, zebra body for {@code rows} data rows, lookup columns locked. */
    XSSFSheet data(String name, List<Column> columns, int rows) {
        var sheet = book.createSheet(name);
        sheet.setTabColor(color(PRIMARY));
        sheet.setDisplayGridlines(false);
        sheet.createFreezePane(0, 1);
        var header = sheet.createRow(0);
        header.setHeightInPoints(32);
        var drawing = sheet.createDrawingPatriarch();
        var factory = book.getCreationHelper();
        for (int i = 0; i < columns.size(); i++) {
            var column = columns.get(i);
            sheet.setColumnWidth(i, column.width() * 256);
            // Rows past the prepared block stay typeable (unlocked) under sheet protection; lookups stay locked.
            sheet.setDefaultColumnStyle(i, column.lookup() ? bodyLookup : bodyInput);
            var cell = header.createCell(i);
            cell.setCellValue(column.header());
            cell.setCellStyle(column.lookup() ? headerLookup : headerInput);
            if (column.note() != null && !column.note().isBlank()) {
                var anchor = factory.createClientAnchor();
                anchor.setCol1(i); anchor.setCol2(i + 3); anchor.setRow1(0); anchor.setRow2(4);
                var comment = drawing.createCellComment(anchor);
                comment.setString(factory.createRichTextString(column.note()));
                comment.setAuthor("Adapt Learn Graph");
                cell.setCellComment(comment);
            }
        }
        for (int r = 1; r <= rows; r++) {
            var row = sheet.createRow(r);
            for (int i = 0; i < columns.size(); i++)
                row.createCell(i).setCellStyle(columns.get(i).lookup() ? bodyLookup : r % 2 == 1 ? bodyInput : bodyInputAlt);
        }
        sheet.setAutoFilter(new CellRangeAddress(0, 0, 0, columns.size() - 1));
        return sheet;
    }

    /** Read-only reference sheet (Skills, Knowledge levels): dark header, locked cells, not imported. */
    XSSFSheet reference(String name, List<String> headers, List<List<String>> rows, int[] widths) {
        var sheet = book.createSheet(name);
        sheet.setTabColor(color(TEXT_MUTED));
        sheet.setDisplayGridlines(false);
        sheet.createFreezePane(0, 1);
        var header = sheet.createRow(0);
        header.setHeightInPoints(28);
        for (int i = 0; i < headers.size(); i++) {
            sheet.setColumnWidth(i, widths[i] * 256);
            var cell = header.createCell(i); cell.setCellValue(headers.get(i)); cell.setCellStyle(headerReference);
        }
        for (int r = 0; r < rows.size(); r++) {
            var row = sheet.createRow(r + 1);
            for (int i = 0; i < headers.size(); i++) { var cell = row.createCell(i); cell.setCellValue(rows.get(r).get(i)); cell.setCellStyle(bodyReference); }
        }
        protect(sheet);
        return sheet;
    }

    /** Values of example rows; {@code null} entries leave the cell (e.g. a lookup) untouched. */
    void values(Sheet sheet, int r, Object... values) {
        var row = sheet.getRow(r);
        for (int i = 0; i < values.length; i++) {
            if (values[i] == null) continue;
            var cell = row.getCell(i) == null ? row.createCell(i) : row.getCell(i);
            if (values[i] instanceof Number n) cell.setCellValue(n.doubleValue()); else cell.setCellValue(values[i].toString());
        }
    }

    /** Writes the read-only name lookup into {@code col} for every data row. */
    void lookup(Sheet sheet, int col, int rows, int keyCol, String refSheet, int refKeyCol, int refValueCol, int refLastRow) {
        String key = CellReference.convertNumToColString(keyCol), refKey = CellReference.convertNumToColString(refKeyCol),
                refValue = CellReference.convertNumToColString(refValueCol);
        String missing = t("Not found", "Không tìm thấy");
        for (int r = 1; r <= rows; r++) {
            int excelRow = r + 1;
            String formula = "IF($" + key + excelRow + "=\"\",\"\",IFERROR(INDEX('" + refSheet + "'!$" + refValue + "$2:$" + refValue + "$" + refLastRow
                    + ",MATCH($" + key + excelRow + ",'" + refSheet + "'!$" + refKey + "$2:$" + refKey + "$" + refLastRow + ",0)),\"" + missing + "\"))";
            sheet.getRow(r).getCell(col).setCellFormula(formula);
        }
    }

    void name(String name, String formula) {
        var n = book.createName();
        n.setNameName(name);
        n.setRefersToFormula(formula);
    }

    private void add(Sheet sheet, DataValidationConstraint constraint, int col, int rows, String title, String error, String prompt) {
        var helper = sheet.getDataValidationHelper();
        var validation = helper.createValidation(constraint, new CellRangeAddressList(1, rows, col, col));
        validation.setEmptyCellAllowed(true);
        validation.setShowErrorBox(true);
        validation.setErrorStyle(DataValidation.ErrorStyle.STOP);
        validation.createErrorBox(title, error);
        if (prompt != null) { validation.setShowPromptBox(true); validation.createPromptBox(title, prompt); }
        // OOXML showDropDown="1" HIDES the in-cell arrow and XSSF writes this flag inverted, so "suppress = true"
        // is what produces a visible dropdown button on list columns (see dropdownArrowIsVisible tests).
        if (validation instanceof XSSFDataValidation x && constraint.getValidationType() == DataValidationConstraint.ValidationType.LIST)
            x.setSuppressDropDownArrow(true);
        sheet.addValidationData(validation);
    }

    void list(Sheet sheet, int col, int rows, String formula, String title, String error) {
        add(sheet, sheet.getDataValidationHelper().createFormulaListConstraint(formula), col, rows, title, error, null);
    }

    void list(Sheet sheet, int col, int rows, String[] values, String title, String error) {
        add(sheet, sheet.getDataValidationHelper().createExplicitListConstraint(values), col, rows, title, error, null);
    }

    void custom(Sheet sheet, int col, int rows, String formula, String title, String error) {
        add(sheet, sheet.getDataValidationHelper().createCustomConstraint(formula), col, rows, title, error, null);
    }

    void maxLength(Sheet sheet, int col, int rows, int max) {
        add(sheet, sheet.getDataValidationHelper().createTextLengthConstraint(DataValidationConstraint.OperatorType.LESS_OR_EQUAL, Integer.toString(max), null),
                col, rows, t("Too long", "Quá dài"), t("Use at most " + max + " characters.", "Tối đa " + max + " ký tự."), null);
    }

    /** Rose highlight when {@code formula} (relative to the first cell of {@code area}) is true. */
    void highlight(Sheet sheet, String area, String formula) {
        var cf = sheet.getSheetConditionalFormatting();
        var rule = cf.createConditionalFormattingRule(formula);
        var fill = rule.createPatternFormatting();
        fill.setFillBackgroundColor(IndexedColors.ROSE.getIndex());
        fill.setFillPattern(PatternFormatting.SOLID_FOREGROUND);
        rule.createFontFormatting().setFontColorIndex(IndexedColors.DARK_RED.getIndex());
        cf.addConditionalFormatting(new CellRangeAddress[]{CellRangeAddress.valueOf(area)}, rule);
    }

    /** No password: protection only guards lookup and reference cells against accidental edits. */
    static void protect(XSSFSheet sheet) {
        sheet.enableLocking();
        sheet.lockSelectLockedCells(false);
        sheet.lockSelectUnlockedCells(false);
        sheet.lockFormatCells(false);
        sheet.lockFormatColumns(false);
        sheet.lockFormatRows(false);
        sheet.lockInsertRows(false);
        sheet.lockDeleteRows(false);
        sheet.lockSort(false);
        sheet.lockAutoFilter(false);
    }

    /** Recalculate lookups when the file is first opened and open on the first data sheet. */
    void finish(int activeSheet) {
        // Store computed lookup values so viewers that do not recalculate (previews, mobile) still show names.
        book.getCreationHelper().createFormulaEvaluator().evaluateAll();
        book.setForceFormulaRecalculation(true);
        book.setActiveSheet(activeSheet);
        // Only the active sheet may be selected: two selected tabs open as an Excel "[Group]", which disables
        // data-validation dropdowns until the user ungroups the sheets.
        for (int i = 0; i < book.getNumberOfSheets(); i++) book.getSheetAt(i).setSelected(i == activeSheet);
        book.setFirstVisibleTab(0);
    }

    static String levelLabel(String level, boolean en) {
        return switch (level) {
            case "FOUNDATION" -> en ? "Foundation" : "Nền tảng";
            case "INTERMEDIATE" -> en ? "Intermediate" : "Trung cấp";
            case "ADVANCED" -> en ? "Advanced" : "Nâng cao";
            default -> level;
        };
    }
}
