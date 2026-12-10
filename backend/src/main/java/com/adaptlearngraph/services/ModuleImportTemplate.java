package com.adaptlearngraph.services;

import com.adaptlearngraph.entities.domain.ModuleAuthoring.*;
import com.adaptlearngraph.repository.ModuleAuthoringPort;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.apache.poi.xwpf.usermodel.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.zip.*;

/** Builds the same self-contained, bilingual ZIP contract that the importer accepts. */
final class ModuleImportTemplate {
    /** Current layout: Skill Name and the Lessons' Module Title are read-only lookups the importer ignores. */
    static final List<String> MODULE_HEADERS = List.of("Mã liên kết module", "Tên module", "Mã Skill", "Tên Skill", "Mức kiến thức", "Loại module", "Thời lượng (phút)");
    static final List<String> LESSON_HEADERS = List.of("Mã liên kết module", "Tên module", "Thứ tự", "Tên bài học", "Loại bài học", "Tệp nội dung");
    static final List<String> MODULE_HEADERS_EN = List.of("Module Reference", "Module Title", "Skill Code", "Skill Name", "Knowledge Level", "Module Type", "Duration (minutes)");
    static final List<String> LESSON_HEADERS_EN = List.of("Module Reference", "Module Title", "Order", "Lesson Title", "Lesson Type", "Content File");
    static final List<String> MODULE_KEYS = List.of("moduleRef", "title", "skillCode", "skillName", "knowledgeLevel", "moduleType", "durationMinutes");
    static final List<String> LESSON_KEYS = List.of("moduleRef", "moduleTitle", "order", "title", "type", "contentPath");
    /** Layouts of templates downloaded before the Skill Name / Module Title lookups existed. */
    static final List<String> PREVIOUS_MODULE_KEYS = List.of("moduleRef", "title", "skillCode", "knowledgeLevel", "moduleType", "durationMinutes");
    static final List<String> PREVIOUS_LESSON_KEYS = List.of("moduleRef", "order", "title", "type", "contentPath");
    /** Lookup columns: filled by a template formula, never imported. */
    static final Set<String> LOOKUP_KEYS = Set.of("skillName", "moduleTitle");
    static final String SKILLS_SHEET = "Skills";
    private static final int PREPARED_ROWS = 300, RULE_ROWS = 5000;
    private static final List<String> LEVEL_ORDER = List.of("FOUNDATION", "INTERMEDIATE", "ADVANCED");
    static final Map<String, String> LEVELS = Map.of(
        "Nền tảng", "FOUNDATION", "Trung cấp", "INTERMEDIATE", "Nâng cao", "ADVANCED",
        "Foundation", "FOUNDATION", "Intermediate", "INTERMEDIATE", "Advanced", "ADVANCED"
    );
    static final Map<String, String> TYPES = Map.of(
        "Bài học và thực hành", "LESSON_AND_PRACTICE", "Thực hành theo tài liệu", "RESOURCE_GUIDED_PRACTICE",
        "Lesson and practice", "LESSON_AND_PRACTICE", "Resource-guided practice", "RESOURCE_GUIDED_PRACTICE"
    );
    static final Map<String, String> LESSON_TYPES = Map.of(
        "Bài đọc", "TEXT", "Reading", "TEXT",
        "Video", "VIDEO"
    );
    private record Scope(Choice skill, String level) {}
    /** A module-learnable Skill and the knowledge levels it allows for modules. */
    private record SkillLevels(Choice skill, List<String> levels) {}
    private static final String[] READINGS = {"lesson/module-1-reading.docx", "lesson/module-2-reading.docx"};
    private static final String[] VIDEOS = {"video/module-1-demo.mp4", "video/module-2-demo.mp4"};

    static String resolveLevel(String raw) {
        if (raw == null) return null;
        String clean = raw.strip();
        for (var e : LEVELS.entrySet()) {
            if (e.getKey().equalsIgnoreCase(clean)) return e.getValue();
        }
        return null;
    }

    static String resolveType(String raw) {
        if (raw == null) return null;
        String clean = raw.strip();
        for (var e : TYPES.entrySet()) {
            if (e.getKey().equalsIgnoreCase(clean)) return e.getValue();
        }
        return null;
    }

    static String resolveLessonType(String raw) {
        if (raw == null) return null;
        String clean = raw.strip();
        for (var e : LESSON_TYPES.entrySet()) {
            if (e.getKey().equalsIgnoreCase(clean)) return e.getValue();
        }
        return null;
    }

    static byte[] create(ModuleAuthoringPort port, Actor actor) {
        return create(port, actor, "vi");
    }

    static byte[] create(ModuleAuthoringPort port, Actor actor, String lang) {
        boolean isEn = "en".equalsIgnoreCase(lang);
        var skills = new ArrayList<SkillLevels>();
        for (var skill : port.catalog("ModuleSkill")) {
            var levels = new ArrayList<String>();
            for (String level : LEVEL_ORDER) {
                try {
                    if (port.requireKnowledge(actor.organizationId(), skill.id(), level, List.of()) != null) levels.add(level);
                } catch (ModuleAuthoringService.Failure unavailable) {
                    if (unavailable.status() != 400 && unavailable.status() != 409) throw unavailable;
                }
            }
            // Only Skills that can actually be imported are offered, so the Skill Code dropdown cannot pick a dead end.
            if (!levels.isEmpty()) skills.add(new SkillLevels(skill, List.copyOf(levels)));
        }
        var scopes = new ArrayList<Scope>();
        outer: for (var s : skills) for (String level : s.levels()) {
            scopes.add(new Scope(s.skill(), level));
            if (scopes.size() == 2) break outer;
        }
        if (scopes.isEmpty()) throw new ModuleAuthoringService.Failure(409,
                "Configure an active approved Skill for module learning before downloading the template / Cần có Skill đã duyệt cho phép học bằng module trước khi tải mẫu.");
        if (scopes.size() == 1) scopes.add(scopes.getFirst());
        try (var zipBytes = new ByteArrayOutputStream(); var zip = new ZipOutputStream(zipBytes, StandardCharsets.UTF_8)) {
            add(zip, "module.xlsx", workbook(skills, scopes, isEn));
            add(zip, "HUONG_DAN_VI.txt", vietnamese().getBytes(StandardCharsets.UTF_8));
            add(zip, "INSTRUCTIONS_EN.txt", english().getBytes(StandardCharsets.UTF_8));
            for (int i = 0; i < 2; i++) add(zip, READINGS[i], reading(scopes.get(i), i));
            try (var video = ModuleImportTemplate.class.getResourceAsStream("/learning-import/sample-video.mp4")) {
                if (video == null) throw new IOException("Sample video is unavailable");
                byte[] bytes = video.readAllBytes();
                for (String path : VIDEOS) add(zip, path, bytes);
            }
            zip.finish(); return zipBytes.toByteArray();
        } catch (IOException error) { throw new ModuleAuthoringService.Failure(500, "Cannot generate module ZIP template"); }
    }
    private static void add(ZipOutputStream zip, String path, byte[] bytes) throws IOException {
        zip.putNextEntry(new ZipEntry(path)); zip.write(bytes); zip.closeEntry();
    }

    private static byte[] workbook(List<SkillLevels> skills, List<Scope> scopes, boolean en) throws IOException {
        try (var book = new XSSFWorkbook(); var out = new ByteArrayOutputStream()) {
            var x = new ImportTemplateWorkbook(book, en);
            String[] levelChoices = LEVEL_ORDER.stream().map(l -> ImportTemplateWorkbook.levelLabel(l, en)).toArray(String[]::new);
            String[] typeChoices = en ? new String[]{"Lesson and practice", "Resource-guided practice"} : new String[]{"Bài học và thực hành", "Thực hành theo tài liệu"};
            String[] lessonTypes = en ? new String[]{"Reading", "Video"} : new String[]{"Bài đọc", "Video"};
            var mh = en ? MODULE_HEADERS_EN : MODULE_HEADERS;
            var lh = en ? LESSON_HEADERS_EN : LESSON_HEADERS;
            x.instructions(
                    x.t("Module and lesson import template", "Mẫu import module và bài học"),
                    x.t("Fill Modules and Lessons, then ZIP module.xlsx with the lesson/ and video/ folders. Orange columns are yours; grey columns fill themselves.",
                            "Điền Modules và Lessons, rồi nén module.xlsx cùng thư mục lesson/ và video/ thành ZIP. Cột cam do bạn nhập; cột xám tự điền."),
                    List.of(
                            new String[]{"Modules", x.t("One module", "Một module"), String.join("\n", mh)},
                            new String[]{"Lessons", x.t("One lesson of a module", "Một bài học của module"), String.join("\n", lh)},
                            new String[]{SKILLS_SHEET, x.t("One Skill you may teach with modules (reference, not imported)", "Một Skill được phép học bằng module (tham khảo, không import)"),
                                    x.t("Skill Code\nSkill Name\nModule levels", "Mã Skill\nTên Skill\nMức cho phép học bằng module")}),
                    en ? List.of(
                            "Module Reference (e.g. M1, M2) links lessons to their module inside this file only; the system generates the real IDs. Use letters, numbers, - or _ and never repeat a reference.",
                            "Skill Code accepts only a code listed in the Skills sheet (pick it from the dropdown). Skill Name is read-only and shows the name of the code you picked; \"Not found\" means the code is wrong.",
                            "Knowledge Level must be one of the Module levels shown for that Skill in the Skills sheet; a level the Skill does not allow is highlighted in red.",
                            "Lessons > Module Reference accepts only a reference already entered in Modules. Module Title is read-only and confirms which module the lesson belongs to.",
                            "Order is a whole number from 1 and must not repeat within the same module. Duration is a whole number of minutes (blank = total of the lessons).",
                            "Reading: Content File is a Word file in lesson/ (e.g. lesson/intro.docx). Video: an MP4 in video/ (e.g. video/demo.mp4) or a full https YouTube / Vimeo link, best for long videos.",
                            "Paths are relative and case-sensitive: use /, never C:\\ or ../. Word supports paragraphs, headings, bold/italic/underline, lists, simple tables and embedded PNG/JPEG/WebP images.",
                            "Keep sheet names and column headers unchanged and do not type formulas. Replace the sample rows and files with your real content.",
                            "ZIP module.xlsx, lesson/ and video/ directly (no extra outer folder). RAR, a standalone XLSX and password-protected files are rejected.",
                            "Each confirmed import creates new drafts owned by you; nothing existing is updated, submitted or published. A file with any error creates nothing. Limits: 5000 rows per sheet, 200 lessons per module, 2000 ZIP entries.")
                    : List.of(
                            "Mã liên kết module (vd. M1, M2) chỉ dùng để nối bài học với module trong tệp này; hệ thống tự tạo ID thật. Dùng chữ, số, - hoặc _ và không lặp lại.",
                            "Mã Skill chỉ nhận mã có trong sheet Skills (chọn từ danh sách thả xuống). Tên Skill là cột chỉ đọc, tự hiện tên theo mã đã chọn; \"Không tìm thấy\" nghĩa là mã sai.",
                            "Mức kiến thức phải nằm trong Mức cho phép của Skill đó ở sheet Skills; mức Skill không cho phép sẽ bị tô đỏ.",
                            "Lessons > Mã liên kết module chỉ nhận mã đã nhập ở sheet Modules. Tên module là cột chỉ đọc để xác nhận bài học thuộc module nào.",
                            "Thứ tự là số nguyên từ 1, không trùng trong cùng một module. Thời lượng là số phút nguyên dương (để trống = tổng thời lượng bài học).",
                            "Bài đọc: Tệp nội dung là tệp Word trong lesson/ (vd. lesson/gioi-thieu.docx). Video: tệp MP4 trong video/ (vd. video/minh-hoa.mp4) hoặc link https YouTube / Vimeo đầy đủ, phù hợp video dài.",
                            "Đường dẫn là tương đối và phân biệt hoa/thường: dùng /, không dùng C:\\ hay ../. Word hỗ trợ đoạn văn, tiêu đề, đậm/nghiêng/gạch chân, danh sách, bảng đơn giản và ảnh PNG/JPEG/WebP nhúng.",
                            "Giữ nguyên tên sheet và tiêu đề cột, không tự nhập công thức. Thay các dòng và tệp mẫu bằng nội dung thật.",
                            "Nén trực tiếp module.xlsx, lesson/ và video/ thành ZIP (không bọc thêm thư mục ngoài). Không nhận RAR, XLSX đơn lẻ hoặc tệp có mật khẩu.",
                            "Mỗi lần xác nhận tạo bản nháp mới do bạn phụ trách; không ghi đè, không tự gửi duyệt hay phát hành. Tệp còn lỗi sẽ không tạo gì. Giới hạn: 5000 dòng mỗi sheet, 200 bài mỗi module, 2000 mục trong ZIP."));

            var modules = x.data("Modules", List.of(
                    ImportTemplateWorkbook.Column.input(mh.get(0), 20, x.t("Unique short reference such as M1. Used only to link lessons.", "Mã ngắn, không trùng, ví dụ M1. Chỉ dùng để nối bài học.")),
                    ImportTemplateWorkbook.Column.input(mh.get(1), 44, x.t("Module title shown to learners (max 240 characters).", "Tên module hiển thị cho học viên (tối đa 240 ký tự).")),
                    ImportTemplateWorkbook.Column.input(mh.get(2), 18, x.t("Pick a code from the Skills sheet.", "Chọn mã trong sheet Skills.")),
                    ImportTemplateWorkbook.Column.lookup(mh.get(3), 34, x.t("Read-only. Filled from the Skills sheet.", "Chỉ đọc. Tự lấy từ sheet Skills.")),
                    ImportTemplateWorkbook.Column.input(mh.get(4), 18, x.t("Must be a Module level of the Skill (see Skills).", "Phải là mức cho phép của Skill (xem Skills).")),
                    ImportTemplateWorkbook.Column.input(mh.get(5), 28, null),
                    ImportTemplateWorkbook.Column.input(mh.get(6), 18, x.t("Whole minutes; blank = sum of lessons.", "Số phút nguyên; để trống = tổng bài học."))), PREPARED_ROWS);
            var lessons = x.data("Lessons", List.of(
                    ImportTemplateWorkbook.Column.input(lh.get(0), 20, x.t("Pick a reference already entered in Modules.", "Chọn mã đã nhập ở sheet Modules.")),
                    ImportTemplateWorkbook.Column.lookup(lh.get(1), 40, x.t("Read-only. Filled from the Modules sheet.", "Chỉ đọc. Tự lấy từ sheet Modules.")),
                    ImportTemplateWorkbook.Column.input(lh.get(2), 10, x.t("1, 2, 3… unique within the module.", "1, 2, 3… không trùng trong module.")),
                    ImportTemplateWorkbook.Column.input(lh.get(3), 44, null),
                    ImportTemplateWorkbook.Column.input(lh.get(4), 16, null),
                    ImportTemplateWorkbook.Column.input(lh.get(5), 44, x.t("lesson/<file>.docx, video/<file>.mp4 or an https YouTube/Vimeo link.", "lesson/<tệp>.docx, video/<tệp>.mp4 hoặc link https YouTube/Vimeo."))), PREPARED_ROWS);
            int skillLast = skills.size() + 1;
            x.reference(SKILLS_SHEET, en ? List.of("Skill Code", "Skill Name", "Module levels") : List.of("Mã Skill", "Tên Skill", "Mức cho phép học bằng module"),
                    skills.stream().map(s -> List.of(skillCode(s.skill()), s.skill().name(),
                            String.join(", ", s.levels().stream().map(l -> ImportTemplateWorkbook.levelLabel(l, en)).toList()))).toList(),
                    new int[]{20, 56, 34});

            for (int i = 0; i < 2; i++) {
                Scope scope = scopes.get(i);
                String title = en
                        ? (i == 0 ? "Introduction to " : "Hands-on ") + scope.skill().name()
                        : (i == 0 ? "Nhập môn " : "Thực hành ") + scope.skill().name();
                if (title.length() > 240) title = title.substring(0, 240);
                x.values(modules, i + 1, "M" + (i + 1), title, skillCode(scope.skill()), null,
                        ImportTemplateWorkbook.levelLabel(scope.level(), en), typeChoices[0], i == 0 ? 20 : 35);
                x.values(lessons, i * 2 + 1, "M" + (i + 1), null, 1,
                        en ? (i == 0 ? "Core concepts" : "Practice and results") : (i == 0 ? "Khái niệm nền tảng" : "Lập mục tiêu và ghi nhận kết quả"),
                        lessonTypes[0], READINGS[i]);
                x.values(lessons, i * 2 + 2, "M" + (i + 1), null, 2,
                        en ? "Sample playback test video" : "Video mẫu để kiểm tra phát nội dung", lessonTypes[1], VIDEOS[i]);
            }

            // Cross-sheet links: Skill Code -> Skills, Lessons.Module Reference -> Modules, names shown read-only.
            x.name("SkillCodes", "'" + SKILLS_SHEET + "'!$A$2:$A$" + skillLast);
            x.name("ModuleRefs", "OFFSET(Modules!$A$2,0,0,MAX(1,COUNTA(Modules!$A$2:$A$" + (RULE_ROWS + 1) + ")),1)");
            x.lookup(modules, 3, PREPARED_ROWS, 2, SKILLS_SHEET, 0, 1, skillLast);
            x.lookup(lessons, 1, PREPARED_ROWS, 0, "Modules", 0, 1, RULE_ROWS + 1);
            String invalid = x.t("Invalid value", "Giá trị không hợp lệ");
            x.custom(modules, 0, RULE_ROWS, "AND(LEN(A2)<=100,ISERROR(SEARCH(\" \",A2)),COUNTIF($A$2:$A$" + (RULE_ROWS + 1) + ",A2)=1)",
                    x.t("Module Reference", "Mã liên kết module"), x.t("Use a unique reference without spaces, for example M3.", "Dùng mã không trùng, không có khoảng trắng, ví dụ M3."));
            x.maxLength(modules, 1, RULE_ROWS, 240);
            x.list(modules, 2, RULE_ROWS, "SkillCodes", invalid, x.t("Pick a Skill Code listed in the Skills sheet.", "Chọn Mã Skill có trong sheet Skills."));
            x.list(modules, 4, RULE_ROWS, levelChoices, invalid, x.t("Pick a knowledge level from the list.", "Chọn mức kiến thức trong danh sách."));
            x.list(modules, 5, RULE_ROWS, typeChoices, invalid, x.t("Pick a module type from the list.", "Chọn loại module trong danh sách."));
            x.custom(modules, 6, RULE_ROWS, "AND(ISNUMBER(G2),G2=INT(G2),G2>0)", invalid, x.t("Enter a whole number of minutes greater than 0.", "Nhập số phút nguyên lớn hơn 0."));
            x.list(lessons, 0, RULE_ROWS, "ModuleRefs", invalid, x.t("Pick a Module Reference already entered in the Modules sheet.", "Chọn Mã liên kết module đã nhập ở sheet Modules."));
            x.custom(lessons, 2, RULE_ROWS, "AND(ISNUMBER(C2),C2=INT(C2),C2>0,COUNTIFS($A$2:$A$" + (RULE_ROWS + 1) + ",$A2,$C$2:$C$" + (RULE_ROWS + 1) + ",C2)=1)",
                    invalid, x.t("Order is a whole number from 1 and must not repeat within the module.", "Thứ tự là số nguyên từ 1, không trùng trong cùng module."));
            x.maxLength(lessons, 3, RULE_ROWS, 240);
            x.list(lessons, 4, RULE_ROWS, lessonTypes, invalid, x.t("Pick Reading or Video.", "Chọn Bài đọc hoặc Video."));
            String allowed = "IFERROR(INDEX('" + SKILLS_SHEET + "'!$C$2:$C$" + skillLast + ",MATCH($C2,'" + SKILLS_SHEET + "'!$A$2:$A$" + skillLast + ",0)),\"\")";
            x.highlight(modules, "E2:E" + (RULE_ROWS + 1), "AND($C2<>\"\",E2<>\"\",ISERROR(SEARCH(E2," + allowed + ")))");
            x.highlight(modules, "C2:C" + (RULE_ROWS + 1), "AND(C2<>\"\",COUNTIF(SkillCodes,C2)=0)");
            x.highlight(modules, "A2:A" + (RULE_ROWS + 1), "AND(A2<>\"\",COUNTIF($A$2:$A$" + (RULE_ROWS + 1) + ",A2)>1)");
            x.highlight(lessons, "A2:A" + (RULE_ROWS + 1), "AND(A2<>\"\",COUNTIF(Modules!$A$2:$A$" + (RULE_ROWS + 1) + ",A2)=0)");
            x.highlight(lessons, "C2:C" + (RULE_ROWS + 1), "AND($A2<>\"\",C2<>\"\",COUNTIFS($A$2:$A$" + (RULE_ROWS + 1) + ",$A2,$C$2:$C$" + (RULE_ROWS + 1) + ",C2)>1)");
            ImportTemplateWorkbook.protect(modules);
            ImportTemplateWorkbook.protect(lessons);
            x.finish(1);
            book.write(out); return out.toByteArray();
        }
    }
    private static byte[] reading(Scope scope, int index) throws IOException {
        try (var doc = new XWPFDocument(); var out = new ByteArrayOutputStream()) {
            var title = doc.createParagraph(); title.setStyle("Title"); var r = title.createRun(); r.setBold(true); r.setFontSize(22); r.setText(index == 0 ? "Bài đọc mẫu về khái niệm nền tảng" : "Bài đọc mẫu về thực hành");
            doc.createParagraph().createRun().setText("Skill: " + scope.skill().id() + " — " + scope.skill().name() + "; " + ImportTemplateWorkbook.levelLabel(scope.level(), false) + " / " + ImportTemplateWorkbook.levelLabel(scope.level(), true));
            var heading = doc.createParagraph(); heading.setStyle("Heading1"); heading.createRun().setText("Mục tiêu bài học / Learning objectives");
            doc.createParagraph().createRun().setText("Đây là nội dung mẫu để kiểm tra import. Hãy thay bằng kiến thức, hướng dẫn và ví dụ phù hợp với kỹ năng của bạn trước khi gửi duyệt.");
            var bold = doc.createParagraph(); bold.createRun().setText("This is sample learning content. "); var b = bold.createRun(); b.setBold(true); b.setText("Replace it with your actual lesson before review.");
            var table = doc.createTable(3, 2);
            table.getRow(0).getCell(0).setText("Bước / Step"); table.getRow(0).getCell(1).setText("Nội dung / Content");
            table.getRow(1).getCell(0).setText("1"); table.getRow(1).getCell(1).setText("Xác định mục tiêu / Define the objective");
            table.getRow(2).getCell(0).setText("2"); table.getRow(2).getCell(1).setText("Thực hành và ghi nhận kết quả / Practice and record results");
            doc.write(out); return out.toByteArray();
        }
    }
    static String vietnamese() { return """
            HƯỚNG DẪN IMPORT MODULE VÀ BÀI HỌC
            1. Giải nén mẫu. Giữ module.xlsx ở thư mục gốc, tệp Word trong lesson/ và MP4 trong video/. Hướng dẫn chi tiết nằm ở sheet đầu tiên của module.xlsx.
            2. Modules (7 cột): Mã liên kết module, Tên module, Mã Skill, Tên Skill, Mức kiến thức, Loại module, Thời lượng (phút). Mã liên kết module (M1, M2) chỉ dùng trong gói và không được trùng.
            3. Mã Skill chỉ nhận mã có trong sheet Skills (chọn từ danh sách). Tên Skill là cột xám chỉ đọc, tự hiện tên theo mã. Mức kiến thức phải nằm trong Mức cho phép của Skill đó; mức sai sẽ bị tô đỏ.
            4. Lessons (6 cột): Mã liên kết module, Tên module, Thứ tự, Tên bài học, Loại bài học, Tệp nội dung. Mã liên kết module chỉ nhận mã đã có ở sheet Modules; Tên module là cột xám chỉ đọc. Thứ tự là số nguyên từ 1, không trùng trong module.
            5. Bài đọc: Tệp nội dung trỏ tới tệp Word trong lesson/. Video: tệp MP4 trong video/ hoặc link https YouTube / Vimeo đầy đủ (phù hợp video dài).
            6. Đường dẫn là tương đối, phân biệt hoa/thường, dùng /; không dùng C:\\... hay ../.
            7. Word hỗ trợ đoạn văn, tiêu đề, chữ đậm/nghiêng/gạch chân, danh sách, bảng đơn giản và ảnh PNG/JPEG/WebP nhúng; không hỗ trợ phương trình, biểu đồ, hộp văn bản, đối tượng nhúng, thay đổi chưa chấp nhận và liên kết dữ liệu ngoài.
            8. Giữ nguyên tên sheet và tiêu đề cột, không tự nhập công thức. Thay dòng và tệp mẫu bằng nội dung thật; video mẫu chỉ để kiểm tra phát.
            9. Nén trực tiếp module.xlsx, lesson/ và video/ thành một ZIP, không bọc thêm thư mục ngoài. Không dùng RAR, XLSX đơn lẻ hoặc tệp có mật khẩu.
            10. Tải ZIP lên, xem lỗi theo dòng và xem trước nội dung. Gói còn lỗi sẽ không tạo module nào. Mỗi lần xác nhận tạo bản nháp mới do bạn phụ trách; không ghi đè, không tự gửi duyệt/phát hành.
            Giới hạn: theo dung lượng cấu hình của nền tảng; tối đa 5000 dòng mỗi sheet, 200 bài mỗi module và 2000 mục trong ZIP.
            Chỉ Modules và Lessons được import. Hướng dẫn và Skills là sheet hỗ trợ.
            """; }
    static String english() { return """
            MODULE AND LESSON IMPORT INSTRUCTIONS
            1. Extract the template. Keep module.xlsx at the ZIP root, Word files in lesson/ and MP4 files in video/. Detailed rules are on the first sheet of module.xlsx.
            2. Modules (7 columns): Module Reference, Module Title, Skill Code, Skill Name, Knowledge Level, Module Type, Duration (minutes). Module Reference (M1, M2) is batch-only and must be unique.
            3. Skill Code accepts only a code from the Skills sheet (dropdown). Skill Name is a grey read-only column showing the name of that code. Knowledge Level must be one of the Module levels of that Skill; a wrong level is highlighted in red.
            4. Lessons (6 columns): Module Reference, Module Title, Order, Lesson Title, Lesson Type, Content File. Module Reference accepts only a reference already in Modules; Module Title is grey and read-only. Order is a whole number from 1, unique within the module.
            5. Reading: Content File points to a Word file in lesson/. Video: an MP4 in video/ or a full https YouTube / Vimeo link (best for long videos).
            6. Paths are relative, case-sensitive and use /; never C:\\... or ../.
            7. Word supports paragraphs, headings, bold/italic/underline, lists, simple tables and embedded PNG/JPEG/WebP images; equations, charts, text boxes, embedded objects, pending tracked changes and external data links are not supported.
            8. Keep sheet names and column headers unchanged and do not type formulas. Replace sample rows and files with real content; the sample videos only test playback.
            9. ZIP module.xlsx, lesson/ and video/ directly, without an extra outer folder. RAR, a standalone XLSX and password-protected files are rejected.
            10. Upload the ZIP, review row errors and preview the content. A batch with any error creates nothing. Each confirmed import creates new drafts owned by you; nothing existing is updated, submitted or published.
            Limits: configured platform size limits; at most 5000 rows per sheet, 200 lessons per module and 2000 ZIP entries.
            Only Modules and Lessons are imported. Instructions and Skills are supporting sheets.
            """; }
    private static String skillCode(Choice skill) {
        return skill.code() != null && !skill.code().isBlank() ? skill.code() : skill.id();
    }
}
