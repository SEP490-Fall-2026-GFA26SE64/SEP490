package com.adaptlearngraph.services;

import com.adaptlearngraph.repository.CertificateCatalogRepository;
import com.adaptlearngraph.entities.domain.CertificateCatalog.Definition;
import com.adaptlearngraph.repository.InitialPathwayPorts.Failure;
import com.adaptlearngraph.services.CertificateCatalogService.CreateInput;
import java.util.*;
import java.io.*;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.web.multipart.MultipartFile;

/**
 * Certificate import XLSX. The current template has six columns: Skill Code (limited to the Skills sheet), a read-only
 * Skill Name lookup, Knowledge Level, Certificate Name, Description and Reference URL. The earlier five-column English
 * layout without Skill Name is still accepted.
 */
public final class CertificateImportService {
 private static final String[] HEADERS={"Skill Code","Knowledge Level","Certificate Name","Description","Reference URL"};
 static final List<String> HEADERS_EN=List.of("Skill Code","Skill Name","Knowledge Level","Certificate Name","Description","Reference URL");
 static final List<String> HEADERS_VI=List.of("Mã Skill","Tên Skill","Mức kiến thức","Tên chứng chỉ","Mô tả","Link tham khảo");
 private static final int PREPARED_ROWS=300,RULE_ROWS=500;
 public record Row(int row,CreateInput input,String skillName,String error,Definition existing,com.adaptlearngraph.repository.CertificateAuthoringStore.Document openDraft,boolean alreadyExists) {}
 private final CertificateAuthoringService authoring;
 public CertificateImportService(CertificateAuthoringService authoring){this.authoring=authoring;}
 public byte[] template(){return template("vi");}
 public byte[] template(String lang){var data=authoring.directory();if(data.manager())throw new Failure(403,"EXPERT_REQUIRED");boolean en="en".equalsIgnoreCase(lang);
  try(var w=new XSSFWorkbook();var out=new ByteArrayOutputStream()){
   var x=new ImportTemplateWorkbook(w,en);var h=en?HEADERS_EN:HEADERS_VI;
   x.instructions(x.t("Certificate import template","Mẫu import chứng chỉ"),
    x.t("Fill the Certificates sheet only. Orange columns are yours; the grey Skill Name fills itself from the Skills sheet.","Chỉ điền sheet Certificates. Cột cam do bạn nhập; cột xám Tên Skill tự lấy từ sheet Skills."),
    List.of(new String[]{"Certificates",x.t("One certificate for a Skill at one knowledge level","Một chứng chỉ cho một Skill ở một mức kiến thức"),String.join("\n",h)},
     new String[]{"Skills",x.t("One Skill learned by certificate (reference, not imported)","Một Skill học bằng chứng chỉ (tham khảo, không import)"),x.t("Skill Code\nSkill Name\nCertificate levels","Mã Skill\nTên Skill\nMức học bằng chứng chỉ")}),
    en?List.of(
      "Keep the header row unchanged. Each row is one certificate for a Skill at one knowledge level; do not repeat the same Skill and level.",
      "Skill Code accepts only a code listed in the Skills sheet (dropdown). Skill Name is read-only and shows the name of that code; \"Not found\" means the code is wrong.",
      "Knowledge Level must be one of the Certificate levels of that Skill in the Skills sheet; a level the Skill does not allow is highlighted in red.",
      "Reference URL must be a full https:// link to the official certificate page.",
      "Up to 500 rows and 5 MB. Do not type formulas. Only the Certificates sheet is imported; Instructions and Skills are reference sheets.",
      "After upload you can review conflicts with published certificates before submitting them to L&D.")
    :List.of(
      "Giữ nguyên dòng tiêu đề. Mỗi dòng là một chứng chỉ cho một Skill ở một mức kiến thức; không lặp lại cùng Skill và mức.",
      "Mã Skill chỉ nhận mã có trong sheet Skills (chọn từ danh sách). Tên Skill là cột chỉ đọc, tự hiện tên theo mã; \"Không tìm thấy\" nghĩa là mã sai.",
      "Mức kiến thức phải thuộc Mức học bằng chứng chỉ của Skill đó ở sheet Skills; mức Skill không cho phép sẽ bị tô đỏ.",
      "Link tham khảo phải là đường dẫn https:// đầy đủ tới trang chứng chỉ chính thức.",
      "Tối đa 500 dòng và 5 MB. Không tự nhập công thức. Chỉ sheet Certificates được import; Hướng dẫn và Skills là sheet tham khảo.",
      "Sau khi tải lên, bạn có thể xem xung đột với chứng chỉ đã phát hành trước khi gửi L&D duyệt."));
   var cert=x.data("Certificates",List.of(
     ImportTemplateWorkbook.Column.input(h.get(0),18,x.t("Pick a code from the Skills sheet.","Chọn mã trong sheet Skills.")),
     ImportTemplateWorkbook.Column.lookup(h.get(1),34,x.t("Read-only. Filled from the Skills sheet.","Chỉ đọc. Tự lấy từ sheet Skills.")),
     ImportTemplateWorkbook.Column.input(h.get(2),18,x.t("Must be a Certificate level of the Skill.","Phải là mức học bằng chứng chỉ của Skill.")),
     ImportTemplateWorkbook.Column.input(h.get(3),36,null),
     ImportTemplateWorkbook.Column.input(h.get(4),56,null),
     ImportTemplateWorkbook.Column.input(h.get(5),48,x.t("Full https:// link.","Đường dẫn https:// đầy đủ."))),PREPARED_ROWS);
   int last=Math.max(2,data.skills().size()+1);
   x.reference("Skills",en?List.of("Skill Code","Skill Name","Certificate levels"):List.of("Mã Skill","Tên Skill","Mức học bằng chứng chỉ"),
    data.skills().stream().map(s->List.of(s.skillCode(),s.skillName(),String.join(", ",s.levels().stream().map(l->ImportTemplateWorkbook.levelLabel(l,en)).toList()))).toList(),new int[]{20,56,36});
   String[] levels={ImportTemplateWorkbook.levelLabel("FOUNDATION",en),ImportTemplateWorkbook.levelLabel("INTERMEDIATE",en),ImportTemplateWorkbook.levelLabel("ADVANCED",en)};
   String invalid=x.t("Invalid value","Giá trị không hợp lệ");
   x.name("SkillCodes","'Skills'!$A$2:$A$"+last);
   x.lookup(cert,1,PREPARED_ROWS,0,"Skills",0,1,last);
   x.list(cert,0,RULE_ROWS,"SkillCodes",invalid,x.t("Pick a Skill Code listed in the Skills sheet.","Chọn Mã Skill có trong sheet Skills."));
   x.list(cert,2,RULE_ROWS,levels,invalid,x.t("Pick a knowledge level from the list.","Chọn mức kiến thức trong danh sách."));
   x.custom(cert,5,RULE_ROWS,"LEFT(F2,8)=\"https://\"",invalid,x.t("Enter a full link that starts with https://","Nhập đường dẫn đầy đủ bắt đầu bằng https://"));
   String allowed="IFERROR(INDEX('Skills'!$C$2:$C$"+last+",MATCH($A2,'Skills'!$A$2:$A$"+last+",0)),\"\")";
   x.highlight(cert,"C2:C"+(RULE_ROWS+1),"AND($A2<>\"\",C2<>\"\",ISERROR(SEARCH(C2,"+allowed+")))");
   x.highlight(cert,"A2:A"+(RULE_ROWS+1),"AND(A2<>\"\",COUNTIF(SkillCodes,A2)=0)");
   x.highlight(cert,"C2:C"+(RULE_ROWS+1),"AND($A2<>\"\",C2<>\"\",COUNTIFS($A$2:$A$"+(RULE_ROWS+1)+",$A2,$C$2:$C$"+(RULE_ROWS+1)+",C2)>1)");
   ImportTemplateWorkbook.protect(cert);
   x.finish(1);
   w.write(out);return out.toByteArray();
  }catch(IOException e){throw new Failure(503,"TEMPLATE_UNAVAILABLE");}}
 /** Column of each imported field (skill, level, name, description, url) and the lookup column, or -1. */
 private record Layout(int[] fields,int lookup,int width){}
 private static Layout layout(org.apache.poi.ss.usermodel.Row head){
  int width=head.getLastCellNum();
  if(width==5){for(int c=0;c<5;c++)if(!HEADERS[c].equals(text(head.getCell(c))))throw new Failure(400,"CERTIFICATE_HEADERS_CHANGED");return new Layout(new int[]{0,1,2,3,4},-1,5);}
  if(width==6){for(var expected:List.of(HEADERS_EN,HEADERS_VI)){boolean match=true;for(int c=0;c<6;c++)if(!expected.get(c).equals(text(head.getCell(c))))match=false;if(match)return new Layout(new int[]{0,2,3,4,5},1,6);}throw new Failure(400,"CERTIFICATE_HEADERS_CHANGED");}
  throw new Failure(400,"CERTIFICATE_TEMPLATE_REQUIRED");
 }
 public List<Row> preview(MultipartFile file){
  var data=authoring.directory();if(data.manager())throw new Failure(403,"EXPERT_REQUIRED");
  if(file==null||file.isEmpty()||file.getSize()>5*1024*1024||file.getOriginalFilename()==null||!file.getOriginalFilename().toLowerCase(Locale.ROOT).endsWith(".xlsx"))throw new Failure(400,"XLSX_MAX_5MB_REQUIRED");
  try(var stream=file.getInputStream();var w=new XSSFWorkbook(stream)){
   var sheet=w.getSheet("Certificates");if(sheet==null||sheet.getLastRowNum()>500||sheet.getRow(0)==null)throw new Failure(400,"CERTIFICATE_TEMPLATE_REQUIRED");
   var layout=layout(sheet.getRow(0));
   var result=new ArrayList<Row>();
   for(int n=1;n<=sheet.getLastRowNum();n++){
    var r=sheet.getRow(n);if(r==null)continue;String[] v=new String[5];String error=null;CreateInput input=null;String name="";boolean alreadyExists=false;Definition existing=null;com.adaptlearngraph.repository.CertificateAuthoringStore.Document openDraft=null;
    try{
     for(int c=0;c<5;c++)v[c]=text(r.getCell(layout.fields()[c]));if(Arrays.stream(v).allMatch(String::isBlank))continue;
     if(layout.lookup()>=0)lookup(r.getCell(layout.lookup()));
     if(r.getLastCellNum()>layout.width())throw new IllegalArgumentException("Keep only the template columns / Chỉ giữ các cột của mẫu");
     var skill=data.skills().stream().filter(s->s.skillCode().equalsIgnoreCase(v[0])||s.skillId().equals(v[0])).findFirst().orElseThrow(()->new IllegalArgumentException("Unknown Certificate-mode Skill Code / Mã Skill không hợp lệ hoặc chưa có mode Certificate"));name=skill.skillName();
     String level=switch(v[1].toLowerCase(Locale.ROOT)){case "foundation","nền tảng"->"FOUNDATION";case "intermediate","trung cấp"->"INTERMEDIATE";case "advanced","nâng cao"->"ADVANCED";default->throw new IllegalArgumentException("Invalid Knowledge Level / Mức kiến thức không hợp lệ");};
     existing=data.published().stream().filter(d->d.skillId().equals(skill.skillId())&&d.knowledgeLevel().name().equals(level)).findFirst().orElse(null);
     input=new CreateInput(skill.skillId(),level,v[2],v[4],skill.version(),existing==null?null:existing.id(),v[3]);authoring.validate(input);

     openDraft=data.drafts().stream().filter(d->d.input().skillId().equals(skill.skillId())&&d.input().knowledgeLevel().equals(level)&&!d.state().equals("PUBLISHED")).findFirst().orElse(null);
     alreadyExists=openDraft!=null?same(input,openDraft.input().name(),openDraft.input().description(),openDraft.input().referenceUrl()):existing!=null&&same(input,existing.name(),existing.description(),existing.referenceUrl());
     if(!alreadyExists&&openDraft!=null&&!authoring.canEdit(openDraft))throw new IllegalArgumentException("Existing draft is under review or belongs to another Expert; keep it or wait for review / Bản hiện có đang chờ duyệt hoặc thuộc Expert khác; giữ bản này hoặc chờ xử lý");
    }catch(IllegalArgumentException|com.adaptlearngraph.exception.InitialPathwayFailure invalid){error=invalid.getMessage();}
    result.add(new Row(n+1,input,name,error,existing,openDraft,alreadyExists));
   }
   if(result.isEmpty())throw new Failure(400,"EMPTY_CERTIFICATE_IMPORT");return result;
  }catch(IOException e){throw new Failure(400,"INVALID_XLSX");}
 }
 private static String clean(String value){return value==null?"":value.strip();}
 private static boolean same(CreateInput input,String name,String description,String url){return clean(input.name()).equals(clean(name))&&clean(input.description()).equals(clean(description))&&clean(input.referenceUrl()).equals(clean(url));}
 /** The Skill Name column may hold only the template's own name lookup; its value is never imported. */
 private static void lookup(Cell c){if(c!=null&&c.getCellType()==CellType.FORMULA&&!ImportTemplateWorkbook.LOOKUP_FORMULA.matcher(c.getCellFormula()).matches())throw new IllegalArgumentException("Formulas are not supported / Không hỗ trợ công thức");}
 private static String text(Cell c){if(c==null)return "";if(c.getCellType()==CellType.FORMULA)throw new IllegalArgumentException("Formulas are not supported / Không hỗ trợ công thức");return new DataFormatter(Locale.ROOT).formatCellValue(c).strip();}
}
