
export enum ExplanationMethod {
  GLOSSARY = 'بيان مفردات وتوضيح غريب',
  EVIDENCE = 'الربط بين المسألة والدليل الشرعي',
  INTEGRATED = 'طريقة الشرح المزجي',
  FOOTNOTES = 'طريقة الحواشي',
  CRITICAL = 'طريقة النقد وعرض الإشكاليات',
  FANQALA = 'طريقة الفنقلة (فإن قيل... قلنا)',
  DECLARATIVE = 'الشرح التقريري',
  QA = 'شرح بطريقة السؤال والجواب',
  COMPREHENSIVE = 'الشرح الشامل',
  INDEXING = 'فهرسة النص ورؤوس المواضيع'
}

export interface BookFile {
  id: string;
  name: string;
  type: string;
  size: number;
  content?: string;
}

export interface ProjectSection {
  id: string;
  title: string;
  content: string;
  timestamp: number;
  originalSnippet?: string; // النص الأصلي الذي تم شرحه
  method?: ExplanationMethod; // المنهجية المستخدمة
}

export interface ExplanationProject {
  id: string;
  title: string;
  originalText: string;
  method: ExplanationMethod;
  sections: ProjectSection[];
  linkedFileIds: string[]; // معرفات الملفات المرتبطة بهذا المشروع حصراً
  createdAt: number;
  isDeleted?: boolean;
}
