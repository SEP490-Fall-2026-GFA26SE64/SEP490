package com.adaptlearngraph.services;

import com.adaptlearngraph.entities.domain.QuestionBank.Choice;
import com.adaptlearngraph.entities.domain.QuestionBank.KnowledgeChoice;
import java.io.ByteArrayInputStream;
import java.util.List;
import org.apache.poi.ss.usermodel.DataValidationConstraint;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

/** Question Bank Excel template: linked Skill Code / Skill Name, visible dropdowns and Excel-safe rules. */
class QuestionImportTemplateTest {
    static final List<Choice> SKILLS = List.of(new Choice("s1", "Exploratory testing", "MS-QA08"), new Choice("s2", "API contract testing", "MS-QA09"));
    static final List<KnowledgeChoice> KNOWLEDGE = List.of(new KnowledgeChoice("s1", "FOUNDATION", List.of()), new KnowledgeChoice("s2", "ADVANCED", List.of()));

    @Test void skillCodeIsAStrictDropdownAndSkillNameAReadOnlyLookup() throws Exception {
        for (String lang : List.of("vi", "en")) {
            byte[] bytes = QuestionImportTemplate.build(SKILLS, KNOWLEDGE, lang);
            try (var book = new XSSFWorkbook(new ByteArrayInputStream(bytes))) {
                var q = book.getSheet("Questions");
                var headers = "en".equals(lang) ? QuestionImportTemplate.HEADERS_EN : QuestionImportTemplate.HEADERS_VI;
                for (int c = 0; c < headers.size(); c++) assertEquals(headers.get(c), q.getRow(0).getCell(c).getStringCellValue());
                assertEquals(2, book.getSheet("Skills").getLastRowNum());
                var name = q.getRow(1).getCell(7);
                assertTrue(ImportTemplateWorkbook.LOOKUP_FORMULA.matcher(name.getCellFormula()).matches(), name.getCellFormula());
                assertEquals("Exploratory testing", name.getStringCellValue(), "lookup value is cached for viewers that do not recalculate");
                assertTrue(name.getCellStyle().getLocked()); assertFalse(q.getRow(1).getCell(6).getCellStyle().getLocked()); assertTrue(q.getProtect());
                var lists = q.getDataValidations().stream().filter(v -> v.getValidationConstraint().getValidationType() == DataValidationConstraint.ValidationType.LIST)
                        .map(v -> v.getRegions().getCellRangeAddress(0).getFirstColumn()).sorted().toList();
                assertEquals(List.of(5, 6, 8, 9), lists, "Correct Answer, Skill Code, Knowledge Level, Mandatory");
                for (int i = 0; i < book.getNumberOfSheets(); i++)
                    assertEquals(i == 1, book.getSheetAt(i).isSelected(), "only Questions is selected, otherwise Excel opens a [Group] without dropdowns");
            }
            String xml = SingleSkillImportTest.worksheetXml(bytes);
            assertFalse(xml.contains("showDropDown=\"true\"") || xml.contains("showDropDown=\"1\""), "dropdown button hidden");
            // Excel refuses array constants in conditional formatting and repairs the file, dropping rules.
            assertFalse(xml.matches("(?s).*<formula>[^<]*\\{[^<]*</formula>.*"), "array constant in a conditional format");
        }
    }
}
