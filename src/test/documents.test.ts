import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import { applyDocxEdits, docxParagraphs } from '@/lib/docx-engine';
import { validateDocumentFile, sessionName, canTailorOriginal } from '@/lib/documents';

const xml = '<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:tbl><w:tr><w:tc><w:p><w:pPr><w:spacing w:after="240"/><w:jc w:val="center"/><w:numPr><w:numId w:val="1"/></w:numPr></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Georgia"/><w:b/><w:color w:val="008080"/><w:sz w:val="28"/></w:rPr><w:t>Built KPI </w:t></w:r><w:r><w:rPr><w:i/></w:rPr><w:t>dashboards.</w:t></w:r></w:p></w:tc></w:tr></w:tbl><w:sectPr><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="720" w:bottom="720"/><w:cols w:num="2"/></w:sectPr></w:body></w:document>';
async function original() {
  const zip = new JSZip(); zip.file('word/document.xml',xml); zip.file('word/header1.xml','header unchanged'); zip.file('word/footer1.xml','footer unchanged'); zip.file('word/styles.xml','styles unchanged'); zip.file('word/numbering.xml','numbering unchanged');
  return zip.generateAsync({type:'uint8array'});
}
describe('Document rules',()=>{
  it('requires explicit conversion consent for PDFs while Word edits preserve the original structure',()=>{
    expect(canTailorOriginal('pdf',false)).toBe(false);
    expect(canTailorOriginal('pdf',true)).toBe(true);
    expect(canTailorOriginal('docx',false)).toBe(true);
  });
  it('accepts PDF and DOCX resume/job files and rejects other formats',()=>{
    expect(validateDocumentFile({name:'resume.PDF',size:100})).toBe('pdf');
    expect(validateDocumentFile({name:'job.docx',size:100})).toBe('docx');
    expect(()=>validateDocumentFile({name:'resume.doc',size:100})).toThrow();
  });
  it('names sessions company-job role when available and uses a relevant verified fallback',()=>{
    expect(sessionName('Northstar','Product Manager','Product Manager','Northstar seeks a Product Manager')).toBe('Northstar - Product Manager');
    expect(sessionName('','Product Manager','Product Manager','Product Manager vacancy')).toBe('Product Manager');
    expect(sessionName('Invented','Invented role','Sales coordinator','Sales coordinator needed')).toBe('Sales coordinator');
  });
  it('retains fonts, sizes, colours and bold/italic text-run properties during edits',async()=>{
    const bytes=await original(); const edited=await applyDocxEdits(bytes,[{paragraph:0,before:'KPI dashboards',after:'Looker KPI dashboards'}]);
    const result=await JSZip.loadAsync(edited); const text=await result.file('word/document.xml')?.async('string');
    for(const property of ['w:ascii="Georgia"','<w:b/>','<w:i/>','w:val="008080"','w:val="28"'])expect(text).toContain(property);
    expect((await docxParagraphs(edited))[0]?.text).toBe('Built Looker KPI dashboards.');
  });
  it('retains paragraph spacing/alignment, margins/orientation, tables, columns and numbering',async()=>{
    const result=await JSZip.loadAsync(await applyDocxEdits(await original(),[{paragraph:0,before:'Built',after:'Created'}]));
    const text=await result.file('word/document.xml')?.async('string');
    for(const property of ['w:after="240"','w:val="center"','<w:tbl>','w:orient="landscape"','w:top="720"','w:num="2"','<w:numId w:val="1"/>'])expect(text).toContain(property);
  });
  it('preserves headers, footers, style and numbering parts byte-for-byte and never changes the original',async()=>{
    const bytes=await original(); const source=await JSZip.loadAsync(bytes);const result=await JSZip.loadAsync(await applyDocxEdits(bytes,[{paragraph:0,before:'Built',after:'Created'}]));
    for(const part of ['word/header1.xml','word/footer1.xml','word/styles.xml','word/numbering.xml'])expect(await result.file(part)?.async('string')).toBe(await source.file(part)?.async('string'));
    expect(await source.file('word/document.xml')?.async('string')).toBe(xml);
  });
  it('rejects unverified replacements rather than replacing the original layout',async()=>{
    await expect(applyDocxEdits(await original(),[{paragraph:0,before:'Invented experience',after:'Changed'}])).rejects.toThrow();
  });
});