
import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, Loader2, Bookmark, Pencil, Save, FileStack, PlusCircle, 
  ChevronDown, History, X, Copy, Printer, FileDown, 
  FileText, Check, ShieldCheck, BookOpen, Search, MousePointer2,
  FilePlus, UploadCloud, Trash2, Library, Quote, Sparkles, RotateCcw,
  Download, Share2, FileType, Info, Tag, HardDrive
} from 'lucide-react';
import { ExplanationMethod, ExplanationProject, BookFile } from '../types';
import ReactMarkdown from 'react-markdown';

interface MainViewProps {
  project: ExplanationProject | null;
  projects: ExplanationProject[];
  files: BookFile[];
  onUpdateProject: (updates: Partial<ExplanationProject>) => void;
  onExplain: () => void;
  isGenerating: boolean;
  generationProgress: { current: number, total: number } | null;
  tempResult: { text: string, sources: string[] } | null;
  onSaveSection: (id: string, title: string) => void;
  onDeleteSection: (sectionId: string) => void;
  onCreateAndSave: (projectTitle: string, sectionTitle: string) => void;
  onDiscardTemp: () => void;
  onUploadFile: (file: File) => void;
  onDeleteFile: (id: string) => void; 
}

const HighlightedEditor: React.FC<{
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}> = ({ value, onChange, placeholder }) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);

  const handleScroll = () => {
    if (textareaRef.current && backdropRef.current) {
      backdropRef.current.scrollTop = textareaRef.current.scrollTop;
      backdropRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  };

  const highlightText = (text: string) => {
    if (!text) return "";
    let highlighted = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    highlighted = highlighted.replace(/(\*\*[^*]+\*\*)/g, '<span class="text-red-700 font-bold">$1</span>');
    highlighted = highlighted.replace(/(﴿[^﴾]*﴾|\((?!\*)[^\)]*\))/g, '<span class="text-[#b8952e] font-bold">$1</span>');
    highlighted = highlighted.replace(/(\[[^\]]*\])/g, '<span class="text-[#2d6a4f] opacity-80 italic text-xl"> $1 </span>');
    highlighted = highlighted.replace(/("[^"]*")/g, '<span class="text-[#1b4332] bg-[#1b4332]/5 rounded"> $1 </span>');
    return highlighted + (text.endsWith('\n') ? '\n ' : '');
  };

  return (
    <div className="relative w-full h-[350px] font-amiri text-2xl leading-relaxed">
      <div
        ref={backdropRef}
        aria-hidden="true"
        className="absolute inset-0 p-0 pointer-events-none whitespace-pre-wrap break-words overflow-hidden text-transparent"
        style={{ font: 'inherit', lineHeight: 'inherit' }}
        dangerouslySetInnerHTML={{ __html: highlightText(value) }}
      />
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onScroll={handleScroll}
        className="absolute inset-0 w-full h-full bg-transparent border-none resize-none focus:ring-0 p-0 m-0 overflow-auto caret-[#1b4332] text-[#2d2d2d]"
        style={{ font: 'inherit', lineHeight: 'inherit' }}
        placeholder={placeholder}
        dir="rtl"
      />
    </div>
  );
};

const MainView: React.FC<MainViewProps> = ({
  project,
  projects,
  files,
  onUpdateProject,
  onExplain,
  isGenerating,
  generationProgress,
  tempResult,
  onSaveSection,
  onDeleteSection,
  onCreateAndSave,
  onDiscardTemp,
  onUploadFile,
  onDeleteFile
}) => {
  const [activeTab, setActiveTab] = useState<'editor' | 'viewer' | 'reader'>('editor');
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [sectionTitle, setSectionTitle] = useState('');
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editorCopied, setEditorCopied] = useState(false);
  const [backupText, setBackupText] = useState<string | null>(null);
  const [selectedReaderFileId, setSelectedReaderFileId] = useState<string | null>(null);
  const [selectionBox, setSelectionBox] = useState<{ x: number, y: number, text: string } | null>(null);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const linkedFiles = files.filter(f => project?.linkedFileIds.includes(f.id));

  useEffect(() => {
    if (tempResult) {
      const generatedTitle = project?.title || "شرح جديد";
      setSectionTitle(`شرح: ${generatedTitle} - ${new Date().toLocaleTimeString('ar-SA')}`);
      setShowSaveModal(true);
    }
  }, [tempResult]);

  useEffect(() => {
    if (linkedFiles.length > 0 && (!selectedReaderFileId || !linkedFiles.find(f => f.id === selectedReaderFileId))) {
      setSelectedReaderFileId(linkedFiles[0].id);
    } else if (linkedFiles.length === 0) {
      setSelectedReaderFileId(null);
    }
  }, [linkedFiles, selectedReaderFileId]);

  if (!project) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12 text-center opacity-60">
        <div className="w-24 h-24 bg-[#d4af37]/10 rounded-full flex items-center justify-center mb-6 border-2 border-[#d4af37]/30">
          <History size={48} className="text-[#d4af37]" />
        </div>
        <h2 className="text-2xl font-bold font-amiri text-[#1b4332]">اختر مشروعاً للبدء</h2>
        <p className="mt-2 text-gray-500 max-w-sm">مشاريعك الشرعية تظهر هنا، يمكنك إنشاء مشروع جديد أو اختيار مشروع سابق لتعديله.</p>
      </div>
    );
  }

  const toggleSection = (id: string) => {
    setExpandedSections(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleEditorCopy = () => {
    if (!project.originalText) return;
    navigator.clipboard.writeText(project.originalText);
    setEditorCopied(true);
    setTimeout(() => setEditorCopied(false), 2000);
  };

  const handleEditorDelete = () => {
    if (!project.originalText) return;
    setBackupText(project.originalText);
    onUpdateProject({ originalText: '' });
  };

  const handleEditorRestore = () => {
    if (backupText !== null) {
      onUpdateProject({ originalText: backupText });
      setBackupText(null);
    }
  };

  const handleExportSection = (title: string, content: string) => {
    const blob = new Blob(['\ufeff', `
      <html dir="rtl">
        <head><meta charset="utf-8"><title>${title}</title></head>
        <body style="font-family: serif; direction: rtl; line-height: 1.8;">
          <h1 style="text-align: center; color: #1b4332;">${title}</h1>
          <div style="white-space: pre-wrap;">${content.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>')}</div>
        </body>
      </html>
    `], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title}.doc`;
    link.click();
  };

  const handleExportAllPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    
    let fullContent = '';
    project.sections.sort((a,b) => a.timestamp - b.timestamp).forEach((s, idx) => {
      fullContent += `
        <div class="section-page">
          <h2>الفصل ${idx + 1}: ${s.title}</h2>
          <div class="section-content">${s.content.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')}</div>
        </div>
        <hr style="page-break-after: always; visibility: hidden;"/>
      `;
    });

    printWindow.document.write(`
      <html dir="rtl">
        <head>
          <title>${project.title} - الكتاب كاملاً</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&display=swap');
            body { font-family: 'Amiri', serif; padding: 40px; line-height: 1.8; color: #2d2d2d; }
            .cover { text-align: center; height: 100vh; display: flex; flex-direction: column; justify-content: center; border: 15px double #d4af37; padding: 20px; box-sizing: border-box; }
            .cover h1 { font-size: 50px; color: #1b4332; margin-bottom: 30px; }
            .cover .author { font-size: 24px; color: #d4af37; }
            .section-page { margin-top: 50px; }
            h2 { color: #1b4332; border-bottom: 2px solid #d4af37; padding-bottom: 10px; margin-top: 40px; }
            .section-content { font-size: 20px; text-align: justify; white-space: pre-wrap; }
            strong { color: #b91c1c; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="cover">
            <h1>${project.title}</h1>
            <div class="author">بواسطة شارح الكتب الشرعية</div>
            <div style="margin-top: 50px; font-size: 16px;">تم التحرير في: ${new Date().toLocaleDateString('ar-SA')}</div>
          </div>
          ${fullContent}
        </body>
      </html>
    `);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 500);
    setShowExportMenu(false);
  };

  const handleExportAllWord = () => {
    let fullContent = '';
    project.sections.sort((a,b) => a.timestamp - b.timestamp).forEach((s, idx) => {
      fullContent += `
        <h2>الفصل ${idx + 1}: ${s.title}</h2>
        <div style="white-space: pre-wrap; margin-bottom: 40px;">${s.content.replace(/\*\*(.*?)\*\*/g, '<b style="color: #b91c1c;">$1</b>')}</div>
      `;
    });

    const htmlContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <title>${project.title}</title>
        <style>
          body { font-family: 'Amiri', serif; direction: rtl; }
          h2 { color: #1b4332; border-bottom: 1px solid #d4af37; }
        </style>
      </head>
      <body>
        <h1 style="text-align: center; color: #1b4332;">${project.title}</h1>
        ${fullContent}
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff', htmlContent], {
      type: 'application/msword'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${project.title}.doc`;
    link.click();
    setShowExportMenu(false);
  };

  const selectedFile = linkedFiles.find(f => f.id === selectedReaderFileId);

  return (
    <main className="flex-1 flex flex-col h-screen bg-[#f4f1ea] overflow-hidden relative">
      <header className="h-16 bg-white border-b border-gray-200 px-8 flex items-center justify-between shadow-sm z-10 shrink-0">
        <div className="flex items-center gap-4">
          <h2 className="text-lg font-bold font-amiri text-[#1b4332] truncate max-w-md">{project.title}</h2>
          <div className="bg-[#1b4332] text-white px-3 py-1 rounded-full text-[10px] font-bold border border-[#d4af37]/30 flex items-center gap-2 shadow-sm">
            <ShieldCheck size={12} className="text-[#d4af37]" /> محرك الاستنباط الاحترافي
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-gray-100 p-1 rounded-xl shadow-inner">
            <button onClick={() => setActiveTab('reader')} title="إدارة المراجع المرفقة" className={`px-5 py-1.5 text-xs rounded-lg font-bold transition-all ${activeTab === 'reader' ? 'bg-white shadow-sm text-[#1b4332]' : 'text-gray-400'}`}>الخزانة</button>
            <button onClick={() => setActiveTab('editor')} title="إدخال النص وتوليد الشرح" className={`px-5 py-1.5 text-xs rounded-lg font-bold transition-all ${activeTab === 'editor' ? 'bg-white shadow-sm text-[#1b4332]' : 'text-gray-400'}`}>المحرر</button>
            <button onClick={() => setActiveTab('viewer')} title="عرض الفصول المشروحة سابقاً" className={`px-5 py-1.5 text-xs rounded-lg font-bold transition-all ${activeTab === 'viewer' ? 'bg-white shadow-sm text-[#1b4332]' : 'text-gray-400'}`}>الفهرس ({project.sections.length})</button>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto bg-[url('https://www.transparenttextures.com/patterns/papyros.png')] custom-scrollbar relative">
        {activeTab === 'reader' ? (
          <div className="max-w-5xl mx-auto p-8 flex flex-col h-full animate-in fade-in zoom-in-95 duration-300">
             <div className="mb-6 flex items-center justify-between bg-white/90 p-5 rounded-2xl border border-[#d4af37]/30 backdrop-blur-md shadow-xl">
                <div className="flex items-center gap-4 flex-1">
                   <div className="p-2 bg-[#1b4332] rounded-lg text-[#d4af37] shadow-md"><Library size={20}/></div>
                   <div className="flex flex-col flex-1 max-w-md">
                      <span className="text-[10px] text-gray-500 font-bold uppercase mb-1">الخزانة الخاصة</span>
                      <select 
                          value={selectedReaderFileId || ''} 
                          onChange={(e) => setSelectedReaderFileId(e.target.value)}
                          className="bg-transparent border-none outline-none font-bold text-[#1b4332] py-1 text-sm truncate cursor-pointer hover:text-[#d4af37] transition-colors"
                      >
                          {linkedFiles.length === 0 && <option value="">الخزانة خالية من المراجع</option>}
                          {linkedFiles.map(f => (
                            <option key={f.id} value={f.id}>{f.name}</option>
                          ))}
                      </select>
                   </div>
                   <div className="h-10 w-px bg-gray-200 mx-2"></div>
                   <button onClick={() => fileInputRef.current?.click()} title="رفع كتاب جديد للمشروع" className="flex items-center gap-2 px-6 py-2 bg-[#1b4332] text-white rounded-xl text-xs font-bold hover:bg-[#2d6a4f] transition-all shadow-lg active:scale-95"><FilePlus size={16} />استيراد مرجع</button>
                   <input type="file" ref={fileInputRef} className="hidden" accept=".txt,.docx,.pdf,.epub,.bok" onChange={(e) => e.target.files && onUploadFile(e.target.files[0])} />
                </div>
             </div>
             
             <div className="flex-1 bg-white/40 shadow-inner border border-[#d4af37]/15 rounded-3xl p-16 flex flex-col items-center justify-center text-center space-y-8 animate-in fade-in duration-700">
                {selectedFile ? (
                   <div className="space-y-6">
                      <div className="w-24 h-24 bg-[#1b4332] rounded-3xl flex items-center justify-center mx-auto shadow-2xl border-4 border-[#d4af37]/30">
                        <FileType size={40} className="text-[#d4af37]" />
                      </div>
                      <div className="space-y-2">
                        <h3 className="text-3xl font-bold text-[#1b4332] font-amiri">{selectedFile.name}</h3>
                        <p className="text-sm text-gray-500 font-bold uppercase tracking-widest flex items-center justify-center gap-2">
                          <HardDrive size={14} /> الحجم: {(selectedFile.size / 1024).toFixed(1)} ك.ب
                        </p>
                      </div>
                      <div className="max-w-md mx-auto p-6 bg-[#1b4332]/5 rounded-2xl border border-[#1b4332]/10 italic text-[#1b4332]/60 text-sm leading-relaxed">
                        تم ربط هذا الكتاب بنجاح كمرجع لمشروع الشرح. تم إخفاء عرض المحتوى الكامل لتوفير مساحة العمل. يمكن للمحرك الآن الاستناد إليه في توليد الشروح.
                      </div>
                   </div>
                ) : (
                  <div className="space-y-8">
                    <div className="relative">
                       <div className="w-32 h-32 bg-[#f4f1ea] rounded-full flex items-center justify-center border-4 border-[#d4af37]/20 shadow-inner"><BookOpen size={64} className="text-[#d4af37]" /></div>
                       <div className="absolute -bottom-2 -right-2 bg-[#1b4332] text-[#d4af37] p-2 rounded-xl shadow-lg border border-white/20"><PlusCircle size={24} /></div>
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold text-[#1b4332] font-amiri">الخزانة بانتظار مراجعك</h3>
                      <p className="text-sm text-gray-500 mt-3 max-w-sm mx-auto leading-relaxed">ارفع الكتب والمراجع التي تريد من المحرك العلمي الاستناد إليها أثناء الشرح.</p>
                    </div>
                    <button onClick={() => fileInputRef.current?.click()} className="px-10 py-4 bg-[#1b4332] text-[#f4f1ea] rounded-2xl font-bold shadow-2xl hover:bg-[#2d6a4f] hover:-translate-y-1 transition-all active:scale-95 flex items-center gap-3 border border-[#d4af37]/20"><UploadCloud size={24} />ارفع مراجع الشرح</button>
                  </div>
                )}
             </div>
          </div>
        ) : activeTab === 'editor' ? (
          <div className="max-w-4xl mx-auto p-8 space-y-8 animate-in fade-in duration-500">
            <div className="bg-white p-10 shadow-xl border border-[#d4af37]/30 rounded-3xl min-h-[480px] relative overflow-hidden flex flex-col group">
              <div className="absolute top-6 left-6 z-10 opacity-20 group-hover:opacity-40 transition-opacity"><Quote size={32} className="text-[#1b4332]" /></div>
              <div className="flex items-center justify-between mb-6 relative z-10">
                <label className="text-[11px] font-extrabold text-[#1b4332] uppercase tracking-widest opacity-70 flex items-center gap-2"><Pencil size={14} /> النص المراد شرحه وبيانه:</label>
                <div className="flex items-center gap-2">
                  <button onClick={handleEditorCopy} title="نسخ النص بالكامل" className={`p-2 rounded-lg transition-all ${editorCopied ? 'bg-green-100 text-green-700' : 'bg-gray-50 text-gray-500 hover:bg-[#1b4332] hover:text-[#d4af37]'}`}>{editorCopied ? <Check size={16} /> : <Copy size={16} />}</button>
                  <button onClick={handleEditorRestore} disabled={backupText === null} title="استعادة النص المحذوف" className={`p-2 rounded-lg transition-all ${backupText === null ? 'opacity-30' : 'bg-gray-50 text-gray-500 hover:bg-[#1b4332] hover:text-[#d4af37]'}`}><RotateCcw size={16} /></button>
                  <button onClick={handleEditorDelete} title="مسح المحرر" className="p-2 rounded-lg bg-gray-50 text-gray-500 hover:bg-red-600 hover:text-white transition-all"><Trash2 size={16} /></button>
                </div>
              </div>
              <HighlightedEditor value={project.originalText} onChange={(val) => onUpdateProject({ originalText: val })} placeholder="الصق هنا النص الشرعي..." />
            </div>
            <div className="flex flex-col items-center gap-8">
              <div className="flex items-center gap-6 bg-white px-10 py-4 rounded-3xl border border-[#d4af37]/40 shadow-2xl backdrop-blur-sm">
                 <div className="flex flex-col">
                    <label className="text-[10px] font-bold text-gray-400 uppercase mb-1">منهجية الشرح</label>
                    <select value={project.method} onChange={(e) => onUpdateProject({ method: e.target.value as ExplanationMethod })} className="bg-transparent text-sm text-[#1b4332] font-bold outline-none cursor-pointer">
                      {Object.values(ExplanationMethod).map(m => (<option key={m} value={m}>{m}</option>))}
                    </select>
                 </div>
                 <div className="h-10 w-px bg-gray-100"></div>
                 <div className="text-[10px] text-gray-400 font-medium">المحرك: <span className="text-[#2d6a4f]">Gemini 3 Pro</span></div>
              </div>
              <button onClick={onExplain} disabled={isGenerating || !project.originalText.trim()} title="بدء توليد الشرح العلمي" className="group relative flex flex-col items-center gap-4 px-20 py-6 bg-[#1b4332] text-[#f4f1ea] rounded-[2rem] font-bold shadow-2xl hover:bg-[#2d6a4f] transition-all disabled:opacity-50 min-w-[320px]">
                {isGenerating ? (
                  <div className="flex flex-col items-center gap-3"><div className="flex items-center gap-4"><Loader2 className="animate-spin" size={24} /><span className="text-xl font-amiri">جاري استنطاق المراجع...</span></div></div>
                ) : (
                  <div className="flex items-center gap-4"><Send size={24} /><span className="text-xl font-amiri">توليد الشرح العلمي</span></div>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto p-8 space-y-8 pb-32">
            {project.sections.length === 0 ? (
              <div className="text-center py-40 opacity-20"><div className="w-32 h-32 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-8"><Bookmark size={48} /></div><p className="font-amiri text-3xl">سجل الشروح فارغ حالياً</p></div>
            ) : (
              <>
                <div className="flex justify-end relative z-30">
                  <div className="relative">
                    <button onClick={() => setShowExportMenu(!showExportMenu)} title="تصدير جميع الفصول كملف واحد" className="flex items-center gap-3 px-6 py-3 bg-[#1b4332] text-[#d4af37] rounded-2xl font-bold shadow-xl border border-[#d4af37]/30"><Download size={20} /> تصدير الكتاب كاملاً</button>
                    {showExportMenu && (
                      <div className="absolute top-full left-0 mt-2 w-48 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden">
                        <button onClick={handleExportAllPDF} className="w-full px-4 py-3 flex items-center gap-3 text-sm text-[#1b4332] hover:bg-gray-50 font-bold border-b border-gray-50"><FileType size={18} className="text-red-600" /> ملف PDF</button>
                        <button onClick={handleExportAllWord} className="w-full px-4 py-3 flex items-center gap-3 text-sm text-[#1b4332] hover:bg-gray-50 font-bold"><FileText size={18} className="text-blue-600" /> ملف Word</button>
                      </div>
                    )}
                  </div>
                </div>
                <div className="grid gap-10">
                  {project.sections.sort((a,b) => b.timestamp - a.timestamp).map((section, idx) => (
                    <div key={section.id} className="bg-white rounded-[2.5rem] shadow-2xl border border-[#d4af37]/20 overflow-hidden transition-all hover:border-[#d4af37]/50 group">
                      <div className="w-full p-8 flex flex-col bg-white border-b border-gray-50 cursor-pointer hover:bg-emerald-50/30 transition-colors" onClick={() => toggleSection(section.id)}>
                        <div className="flex items-center justify-between w-full">
                          <div className="flex items-center gap-6">
                            <div className="w-16 h-16 rounded-[1.5rem] bg-[#1b4332] text-[#d4af37] flex flex-col items-center justify-center font-bold font-amiri shadow-xl border border-white/20"><span className="text-xs opacity-60">فصل</span><span className="text-2xl -mt-1">{project.sections.length - idx}</span></div>
                            <div className="flex flex-col">
                               <h3 className="font-bold text-[#1b4332] font-amiri text-2xl">{section.title}</h3>
                               <div className="flex items-center gap-3 mt-1.5">
                                  <span className="text-[10px] text-gray-400 font-mono" title="تاريخ التوليد">{new Date(section.timestamp).toLocaleString('ar-SA')}</span>
                                  {section.method && (
                                    <span className="flex items-center gap-1.5 px-2.5 py-0.5 bg-[#1b4332]/5 text-[#1b4332] rounded-full text-[10px] font-bold border border-[#1b4332]/10" title="منهجية الشرح المستخدمة">
                                      <Tag size={10} />
                                      {section.method}
                                    </span>
                                  )}
                               </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <button onClick={(e) => { e.stopPropagation(); handleCopy(section.content, section.id); }} title="نسخ محتوى الشرح" className="p-2.5 bg-gray-50 hover:bg-[#1b4332] hover:text-[#d4af37] text-gray-500 rounded-xl transition-all">{copiedId === section.id ? <Check size={18} className="text-green-600" /> : <Copy size={18} />}</button>
                            <button onClick={(e) => { e.stopPropagation(); onUpdateProject({ originalText: section.originalSnippet || section.title + "\n" + section.content }); setActiveTab('editor'); }} title="إرجاع النص للمحرر لمتابعته" className="p-2.5 bg-gray-50 hover:bg-amber-600 hover:text-white text-gray-500 rounded-xl transition-all"><RotateCcw size={18} /></button>
                            <button onClick={(e) => { e.stopPropagation(); handleExportSection(section.title, section.content); }} title="تصدير هذا الفصل فقط كملف Word" className="p-2.5 bg-gray-50 hover:bg-blue-600 hover:text-white text-gray-500 rounded-xl transition-all"><Download size={18} /></button>
                            <button onClick={(e) => { e.stopPropagation(); onDeleteSection(section.id); }} title="حذف هذا الفصل نهائياً" className="p-2.5 bg-gray-50 hover:bg-red-600 hover:text-white text-gray-500 rounded-xl transition-all"><Trash2 size={18} /></button>
                            <div className="text-[#d4af37] transition-transform duration-500 ml-2" style={{ transform: expandedSections[section.id] ? 'rotate(180deg)' : 'rotate(0deg)' }}><ChevronDown size={32} /></div>
                          </div>
                        </div>
                        
                        {section.originalSnippet && (
                          <div className="mt-4 mr-[88px] text-[11px] text-[#1b4332]/60 font-amiri italic border-r-2 border-[#d4af37]/30 pr-3 line-clamp-2" title="جزء من النص الأصلي المختار للشرح">
                             <span className="font-bold opacity-80 not-italic">المتن المشروح:</span> {section.originalSnippet}
                          </div>
                        )}
                      </div>
                      
                      {expandedSections[section.id] && (
                        <div className="p-16 lg:px-24 prose prose-lg max-w-none font-amiri text-2xl leading-relaxed text-[#2d2d2d] bg-white animate-in slide-in-from-top-6 duration-700">
                          <div className="relative pl-8">
                             <div className="absolute right-0 top-0 bottom-0 w-2 bg-[#d4af37]/20 rounded-full"></div>
                             <ReactMarkdown 
                               className="sharia-content selection:bg-[#d4af37]/20"
                               components={{
                                 blockquote: ({node, ...props}) => <blockquote className="border-r-8 border-[#d4af37] bg-amber-50/30 p-8 rounded-2xl my-8 italic text-[#1b4332] shadow-inner" {...props} />,
                                 strong: ({node, ...props}) => <strong className="text-red-700 font-bold" {...props} />,
                                 p: ({node, children, ...props}) => {
                                   if (typeof children === 'string') {
                                      const parts = children.split(/(\*\*\([^\)]*\)\*\*)|(\([^\)]*\))/g);
                                      return (<p {...props}>{parts.map((part, i) => {
                                            if (!part) return null;
                                            if (part.startsWith('**(') && part.endsWith(')**')) { return <strong key={i} className="text-red-700 font-bold">{part.slice(2, -2)}</strong>; } 
                                            else if (part.startsWith('(') && part.endsWith(')')) { return <span key={i} className="text-[#b8952e] font-bold">{part}</span>; }
                                            return part;
                                          })}</p>);
                                   }
                                   return <p {...props}>{children}</p>;
                                 }
                               }}
                             >
                               {section.content}
                             </ReactMarkdown>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {showSaveModal && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#1b4332]/90 backdrop-blur-xl p-6 animate-in fade-in duration-500">
          <div className="bg-[#f4f1ea] w-full max-w-xl rounded-[3rem] shadow-[0_40px_100px_rgba(0,0,0,0.5)] border-t-[12px] border-[#d4af37] overflow-hidden flex flex-col animate-in zoom-in-95 duration-500">
            <div className="bg-[#1b4332] p-8 text-[#d4af37] flex justify-between items-center border-b border-[#d4af37]/20 shadow-lg">
              <h3 className="font-amiri text-3xl font-bold flex items-center gap-4"><Sparkles size={32} className="animate-pulse" />شرح جديد جاهز</h3>
              <button onClick={() => { setShowSaveModal(false); onDiscardTemp(); }} className="hover:rotate-180 transition-all duration-500 p-2 hover:bg-white/10 rounded-full"><X size={32} /></button>
            </div>
            <div className="p-12 space-y-10">
              <div className="bg-white/80 p-8 rounded-3xl border-2 border-[#d4af37]/20 shadow-inner">
                <label className="block text-[10px] font-extrabold text-[#1b4332] mb-4 uppercase tracking-tighter opacity-50">عنوان المقطع في الفهرس:</label>
                <input type="text" autoFocus value={sectionTitle} onChange={(e) => setSectionTitle(e.target.value)} className="w-full px-6 py-5 border-none bg-transparent outline-none font-bold text-2xl text-[#1b4332] placeholder:text-gray-300" placeholder="عنوان الشرح..." />
              </div>
              <div className="grid grid-cols-2 gap-8">
                <button onClick={() => { onSaveSection(project.id, sectionTitle); setShowSaveModal(false); setActiveTab('viewer'); }} className="py-6 bg-[#1b4332] text-[#f4f1ea] rounded-[1.5rem] font-bold shadow-2xl hover:bg-[#2d6a4f] transition-all flex items-center justify-center gap-4 border border-[#d4af37]/20"><Save size={24} /> حفظ في الفهرس</button>
                <button onClick={() => { const newProjTitle = prompt("أدخل اسم مشروع جديد:"); if (newProjTitle) { onCreateAndSave(newProjTitle, sectionTitle); setShowSaveModal(false); } }} className="py-6 bg-white text-[#1b4332] rounded-[1.5rem] font-bold shadow-xl hover:bg-gray-50 transition-all flex items-center justify-center gap-4 border-2 border-[#1b4332]/10"><PlusCircle size={24} /> مشروع مستقل</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default MainView;
