
import React, { useRef, useState } from 'react';
import { 
  Book, FolderPlus, FileText, Upload, Trash2, Library, Pencil, 
  Check, X, ClipboardType, PlusCircle, RotateCcw, Trash, 
  Link, Link2Off, Pin, BookmarkCheck, Database, Boxes, ChevronRight, Archive,
  FileInput, ClipboardPaste, FileUp, Eye
} from 'lucide-react';
import { BookFile, ExplanationProject } from '../types';

interface SidebarProps {
  projects: ExplanationProject[];
  currentProjectId: string | null;
  onSelectProject: (id: string) => void;
  onCreateProject: () => void;
  onUpdateProject: (id: string, updates: Partial<ExplanationProject>) => void;
  onDeleteProject: (id: string) => void;
  onRestoreProject: (id: string) => void;
  onPermanentDelete: (id: string) => void;
  files: BookFile[];
  onUploadFile: (file: File) => void;
  onDeleteFile: (id: string) => void;
  onAddManualFile: (name: string, content: string) => void;
  onToggleFileLink: (fileId: string) => void;
  linkedFileIds: string[];
  onImportSourceFile: (projectId: string, file: File) => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  projects,
  currentProjectId,
  onSelectProject,
  onCreateProject,
  onUpdateProject,
  onDeleteProject,
  onRestoreProject,
  onPermanentDelete,
  files,
  onUploadFile,
  onDeleteFile,
  onAddManualFile,
  onToggleFileLink,
  linkedFileIds,
  onImportSourceFile
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const projectSourceInputRef = useRef<HTMLInputElement>(null);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [activeImportProjectId, setActiveImportProjectId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [showTrash, setShowTrash] = useState(false);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pasteName, setPasteName] = useState('');
  const [pasteContent, setPasteContent] = useState('');
  
  const [showProjectPasteModal, setShowProjectPasteModal] = useState<string | null>(null);
  const [projectPasteContent, setProjectPasteContent] = useState('');
  
  // حالة لعرض المتن الخاص بالمشروع
  const [viewMatnProjectId, setViewMatnProjectId] = useState<string | null>(null);

  const activeProjects = projects.filter(p => !p.isDeleted);
  const deletedProjects = projects.filter(p => p.isDeleted);

  const projectFiles = files.filter(f => linkedFileIds.includes(f.id));
  const otherFiles = files.filter(f => !linkedFileIds.includes(f.id));

  const handleManualSave = () => {
    if (pasteName.trim() && pasteContent.trim()) {
      onAddManualFile(pasteName, pasteContent);
      setPasteName(''); setPasteContent('');
      setShowPasteModal(false);
    }
  };

  const handleProjectPasteSave = () => {
    if (showProjectPasteModal && projectPasteContent.trim()) {
      onUpdateProject(showProjectPasteModal, { originalText: projectPasteContent });
      setProjectPasteContent('');
      setShowProjectPasteModal(null);
      onSelectProject(showProjectPasteModal);
    }
  };

  const startEditing = (p: ExplanationProject) => {
    setEditingProjectId(p.id);
    setEditValue(p.title);
  };

  const saveEdit = (id: string) => {
    onUpdateProject(id, { title: editValue.trim() || 'مشروع بدون عنوان' });
    setEditingProjectId(null);
  };

  const handleImportIconClick = (e: React.MouseEvent, projectId: string) => {
    e.stopPropagation();
    setActiveImportProjectId(projectId);
    projectSourceInputRef.current?.click();
  };

  const currentViewingMatnProject = projects.find(p => p.id === viewMatnProjectId);

  return (
    <aside className="w-80 bg-[#1b4332] text-[#f4f1ea] h-screen flex flex-col border-l border-[#d4af37] z-20 shadow-2xl">
      <div className="p-6 border-b border-[#2d6a4f] bg-[#143326]">
        <h1 className="text-xl font-bold font-amiri flex items-center gap-2 text-[#d4af37]">
          <Library className="w-7 h-7 shrink-0" />
          <span className="whitespace-nowrap">شارح الكتب الشرعية</span>
        </h1>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
        <div>
          <div className="flex items-center justify-between mb-3 px-1">
            <h2 className="text-xs font-bold uppercase tracking-widest text-[#d4af37]/70">مشاريع الشرح</h2>
            <button onClick={onCreateProject} title="إنشاء مشروع شرح جديد" className="p-1.5 hover:bg-[#2d6a4f] rounded-lg text-[#d4af37] transition-colors"><FolderPlus size={18} /></button>
          </div>
          <div className="space-y-1">
            {activeProjects.map(p => (
              <div
                key={p.id}
                onClick={() => !editingProjectId && onSelectProject(p.id)}
                className={`group relative p-3 rounded-xl text-sm transition-all flex flex-col gap-2 cursor-pointer border ${currentProjectId === p.id ? 'bg-[#d4af37] text-[#1b4332] font-bold border-white shadow-lg translate-x-1' : 'hover:bg-[#2d6a4f] text-[#f4f1ea] border-transparent'}`}
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-2 overflow-hidden flex-1">
                    <Boxes size={16} className={`shrink-0 ${currentProjectId === p.id ? 'text-[#1b4332]' : 'text-[#d4af37]/60'}`} />
                    {editingProjectId === p.id ? (
                      <input
                        autoFocus
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={() => saveEdit(p.id)}
                        onKeyDown={(e) => e.key === 'Enter' && saveEdit(p.id)}
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white text-[#1b4332] px-2 py-1 rounded w-full outline-none text-xs font-bold"
                      />
                    ) : (
                      <span className="truncate">{p.title}</span>
                    )}
                  </div>
                  <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity gap-1">
                    <button onClick={(e) => { e.stopPropagation(); startEditing(p); }} title="تعديل اسم المشروع" className="p-1 hover:bg-black/10 rounded"><Pencil size={12} /></button>
                    <button onClick={(e) => { e.stopPropagation(); onDeleteProject(p.id); }} title="نقل المشروع لسلة المهملات" className="p-1 hover:bg-red-900/20 rounded text-red-300"><Trash2 size={12} /></button>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 mt-1 pt-1 border-t border-black/5 opacity-0 group-hover:opacity-100 transition-opacity">
                   <button 
                     onClick={(e) => handleImportIconClick(e, p.id)} 
                     title="استيراد متن من ملف" 
                     className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] transition-all ${currentProjectId === p.id ? 'bg-[#1b4332]/10 hover:bg-[#1b4332]/20' : 'bg-white/10 hover:bg-white/20'}`}
                   >
                     <FileUp size={12} /> استيراد
                   </button>
                   <button 
                     onClick={(e) => { e.stopPropagation(); setShowProjectPasteModal(p.id); }} 
                     title="لصق متن يدوياً" 
                     className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] transition-all ${currentProjectId === p.id ? 'bg-[#1b4332]/10 hover:bg-[#1b4332]/20' : 'bg-white/10 hover:bg-white/20'}`}
                   >
                     <ClipboardPaste size={12} /> لصق
                   </button>
                   <button 
                     onClick={(e) => { e.stopPropagation(); setViewMatnProjectId(p.id); }} 
                     title="عرض المتن الحالي للمشروع" 
                     className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] transition-all ${currentProjectId === p.id ? 'bg-[#1b4332]/10 hover:bg-[#1b4332]/20' : 'bg-white/10 hover:bg-white/20'}`}
                   >
                     <Eye size={12} /> عرض المتن
                   </button>
                </div>
              </div>
            ))}
            <input 
              type="file" 
              ref={projectSourceInputRef} 
              className="hidden" 
              accept=".txt,.pdf,.epub" 
              onChange={(e) => {
                if (e.target.files && activeImportProjectId) {
                  onImportSourceFile(activeImportProjectId, e.target.files[0]);
                  setActiveImportProjectId(null);
                }
              }} 
            />
          </div>
        </div>

        {currentProjectId && (
          <div className="bg-[#143326]/50 rounded-2xl p-4 border border-[#d4af37]/20 animate-in fade-in slide-in-from-right-2 duration-300">
            <div className="flex items-center justify-between mb-4 px-1">
              <h2 className="text-xs font-bold uppercase tracking-widest text-[#d4af37] flex items-center gap-2">
                <BookmarkCheck size={14} />
                خزانة المراجع ({projectFiles.length})
              </h2>
              <div className="flex gap-1">
                <button onClick={() => setShowPasteModal(true)} title="لصق نص مرجع جديد" className="p-1.5 hover:bg-[#2d6a4f] rounded text-[#d4af37]"><ClipboardType size={16} /></button>
                <button onClick={() => fileInputRef.current?.click()} title="رفع كتاب مرجع جديد" className="p-1.5 hover:bg-[#2d6a4f] rounded text-[#d4af37]"><Upload size={16} /></button>
              </div>
            </div>

            <div className="space-y-1.5">
              {projectFiles.length === 0 ? (
                <div className="text-[10px] text-center text-[#d4af37]/40 py-6 italic border border-dashed border-[#d4af37]/20 rounded-xl">
                  هذه الخزانة فارغة.
                </div>
              ) : projectFiles.map(f => (
                <div key={f.id} className="group flex items-center justify-between p-2.5 rounded-lg bg-[#d4af37]/10 border border-[#d4af37]/10 hover:bg-[#d4af37]/20 transition-all text-xs">
                  <div className="flex items-center gap-2 truncate flex-1">
                    <button 
                      onClick={() => onToggleFileLink(f.id)} 
                      className="text-[#d4af37] hover:text-red-400 shrink-0 transition-colors"
                      title="إخراج من الخزانة"
                    >
                      <Link2Off size={14} />
                    </button>
                    <span className="truncate text-emerald-50 font-medium">{f.name}</span>
                  </div>
                  <button onClick={() => onDeleteFile(f.id)} title="حذف الملف نهائياً" className="opacity-0 group-hover:opacity-100 text-red-400 p-1 hover:bg-red-900/20 rounded transition-all"><Trash2 size={12} /></button>
                </div>
              ))}
            </div>
            <input type="file" ref={fileInputRef} className="hidden" accept=".txt,.docx,.pdf,.epub,.bok" onChange={(e) => e.target.files && onUploadFile(e.target.files[0])} />
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-3 px-1">
            <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400 flex items-center gap-2">
              <Archive size={14} />
              المكتبة العامة ({otherFiles.length})
            </h2>
          </div>

          <div className="space-y-1 opacity-80">
            {otherFiles.length === 0 ? (
              <div className="text-[10px] text-center text-gray-600 py-4 italic">لا توجد كتب أخرى.</div>
            ) : otherFiles.map(f => (
              <div key={f.id} className="group flex items-center justify-between p-2 rounded-lg hover:bg-[#2d6a4f]/50 transition-colors text-xs border border-transparent hover:border-emerald-700/30">
                <div className="flex items-center gap-2 truncate flex-1">
                  {currentProjectId && (
                    <button 
                      onClick={() => onToggleFileLink(f.id)} 
                      className="text-gray-500 hover:text-[#d4af37] shrink-0 transition-colors"
                      title="إضافة للخزانة"
                    >
                      <PlusCircle size={14} />
                    </button>
                  )}
                  {!currentProjectId && <Database size={12} className="text-gray-600" />}
                  <span className="truncate text-gray-400 group-hover:text-gray-200">{f.name}</span>
                </div>
                <button onClick={() => onDeleteFile(f.id)} title="حذف الملف" className="opacity-0 group-hover:opacity-100 text-red-400 p-1 hover:bg-red-900/20 rounded transition-all"><Trash2 size={12} /></button>
              </div>
            ))}
          </div>
        </div>

        {deletedProjects.length > 0 && (
          <div className="pt-4 border-t border-[#2d6a4f]">
            <button onClick={() => setShowTrash(!showTrash)} className="w-full flex items-center justify-between px-1 mb-2 text-xs font-bold text-gray-500 hover:text-white transition-colors">
              <span>سلة المهملات ({deletedProjects.length})</span>
              <RotateCcw size={14} className={`transition-transform duration-300 ${showTrash ? 'rotate-180' : ''}`} />
            </button>
            {showTrash && (
              <div className="space-y-1 mt-2 bg-black/20 p-2 rounded-xl border border-red-900/20">
                {deletedProjects.map(p => (
                  <div key={p.id} className="flex items-center justify-between p-2 text-xs text-gray-500 group">
                    <span className="truncate flex-1">{p.title}</span>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100">
                      <button onClick={() => onRestoreProject(p.id)} className="p-1 hover:text-green-400" title="استرجاع"><RotateCcw size={12} /></button>
                      <button onClick={() => onPermanentDelete(p.id)} className="p-1 hover:text-red-500" title="حذف نهائي"><Trash size={12} /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* نافذة عرض المتن */}
      {viewMatnProjectId && currentViewingMatnProject && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 backdrop-blur-md p-6 text-[#2d2d2d] animate-in fade-in duration-300">
          <div className="bg-[#f4f1ea] w-full max-w-4xl max-h-[85vh] rounded-[2.5rem] shadow-[0_50px_100px_rgba(0,0,0,0.6)] border-t-[10px] border-[#d4af37] overflow-hidden flex flex-col animate-in zoom-in-95 duration-500">
            <div className="bg-[#1b4332] p-6 text-[#d4af37] flex justify-between items-center border-b border-[#d4af37]/20 shadow-lg shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-2 bg-white/10 rounded-xl"><Eye size={24} /></div>
                <div>
                  <h3 className="font-amiri text-2xl font-bold">متن المشروع: {currentViewingMatnProject.title}</h3>
                  <p className="text-[10px] opacity-60 font-tajawal uppercase tracking-widest mt-0.5">النص الأصلي المستهدف بالبيان والشرح</p>
                </div>
              </div>
              <button onClick={() => setViewMatnProjectId(null)} className="hover:bg-white/10 p-2 rounded-full transition-all duration-300"><X size={28} /></button>
            </div>
            <div className="p-10 overflow-y-auto font-amiri text-2xl leading-[2.2] text-justify custom-scrollbar whitespace-pre-wrap bg-[url('https://www.transparenttextures.com/patterns/papyros.png')]">
              {currentViewingMatnProject.originalText ? (
                 <div className="bg-white/50 p-8 rounded-3xl border border-[#d4af37]/10 shadow-inner">
                    {currentViewingMatnProject.originalText}
                 </div>
              ) : (
                <div className="text-center py-20 opacity-40 italic">لا يوجد متن مسجل لهذا المشروع حالياً.</div>
              )}
            </div>
            <div className="p-6 bg-white border-t border-gray-100 flex justify-end shrink-0">
               <button onClick={() => setViewMatnProjectId(null)} className="px-12 py-3 bg-[#1b4332] text-[#f4f1ea] rounded-xl font-bold shadow-xl hover:bg-[#2d6a4f] transition-all">إغلاق المعاينة</button>
            </div>
          </div>
        </div>
      )}

      {/* مودال لصق مرجع */}
      {showPasteModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 text-[#2d2d2d]">
          <div className="bg-[#f4f1ea] w-full max-w-2xl rounded-3xl shadow-2xl border-t-8 border-[#d4af37] overflow-hidden flex flex-col animate-in zoom-in duration-300">
            <div className="bg-[#1b4332] p-5 text-[#d4af37] flex justify-between items-center border-b border-[#d4af37]/20">
              <h3 className="font-amiri text-xl font-bold flex items-center gap-2"><ClipboardType /> لصق مرجع للخزانة</h3>
              <button onClick={() => setShowPasteModal(false)} className="hover:bg-white/10 p-1 rounded-full"><X /></button>
            </div>
            <div className="p-8 space-y-6">
              <div>
                <label className="block text-xs font-bold text-[#1b4332] mb-2 uppercase opacity-60">اسم المرجع:</label>
                <input type="text" value={pasteName} onChange={(e) => setPasteName(e.target.value)} placeholder="اسم الكتاب..." className="w-full px-4 py-3 border-2 border-[#d4af37]/20 rounded-xl outline-none focus:border-[#d4af37] transition-all" />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1b4332] mb-2 uppercase opacity-60">نص المرجع:</label>
                <textarea value={pasteContent} onChange={(e) => setPasteContent(e.target.value)} placeholder="الصق النص هنا..." className="w-full h-72 px-4 py-3 border-2 border-[#d4af37]/20 rounded-xl font-amiri text-lg resize-none outline-none focus:border-[#d4af37] transition-all" />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t">
                <button onClick={() => setShowPasteModal(false)} className="px-6 py-2 text-gray-500 font-bold">إلغاء</button>
                <button onClick={handleManualSave} className="px-10 py-3 bg-[#1b4332] text-white rounded-xl font-bold shadow-lg hover:bg-[#2d6a4f] transition-all">حفظ في الخزانة</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* مودال لصق متن مشروع */}
      {showProjectPasteModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 text-[#2d2d2d]">
          <div className="bg-[#f4f1ea] w-full max-w-2xl rounded-3xl shadow-2xl border-t-8 border-[#d4af37] overflow-hidden flex flex-col animate-in zoom-in duration-300">
            <div className="bg-[#1b4332] p-5 text-[#d4af37] flex justify-between items-center border-b border-[#d4af37]/20">
              <h3 className="font-amiri text-xl font-bold flex items-center gap-2"><ClipboardPaste /> لصق متن للشرح</h3>
              <button onClick={() => setShowProjectPasteModal(null)} className="hover:bg-white/10 p-1 rounded-full"><X /></button>
            </div>
            <div className="p-8 space-y-6">
              <p className="text-xs text-gray-500 leading-relaxed italic">سيتم وضع هذا النص مباشرة في محرر المشروع المختار ليتم شرحه.</p>
              <div>
                <label className="block text-xs font-bold text-[#1b4332] mb-2 uppercase opacity-60">النص الشرعي:</label>
                <textarea value={projectPasteContent} onChange={(e) => setProjectPasteContent(e.target.value)} placeholder="الصق المتن هنا..." className="w-full h-72 px-4 py-3 border-2 border-[#d4af37]/20 rounded-xl font-amiri text-lg resize-none outline-none focus:border-[#d4af37] transition-all" />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t">
                <button onClick={() => setShowProjectPasteModal(null)} className="px-6 py-2 text-gray-500 font-bold">إلغاء</button>
                <button onClick={handleProjectPasteSave} className="px-10 py-3 bg-[#1b4332] text-white rounded-xl font-bold shadow-lg hover:bg-[#2d6a4f] transition-all">تحديث المشروع</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;
