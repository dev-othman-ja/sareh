
import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import MainView from './components/MainView';
import { ExplanationProject, ExplanationMethod, BookFile, ProjectSection } from './types';
import { ShariaService } from './services/geminiService';
import * as pdfjsLib from 'pdfjs-dist';
import JSZip from 'jszip';

// تهيئة عامل المعالجة الخاص بـ PDF.js
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://esm.sh/pdfjs-dist@4.10.38/build/pdf.worker.mjs';

const App: React.FC = () => {
  const [projects, setProjects] = useState<ExplanationProject[]>([]);
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [files, setFiles] = useState<BookFile[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState<{current: number, total: number} | null>(null);
  const [tempResult, setTempResult] = useState<{ text: string, sources: string[] } | null>(null);
  
  useEffect(() => {
    const savedProjects = localStorage.getItem('sharia_projects_v4');
    const savedFiles = localStorage.getItem('sharia_files_v4');
    if (savedProjects) setProjects(JSON.parse(savedProjects));
    if (savedFiles) setFiles(JSON.parse(savedFiles));
  }, []);

  useEffect(() => {
    localStorage.setItem('sharia_projects_v4', JSON.stringify(projects));
  }, [projects]);

  useEffect(() => {
    localStorage.setItem('sharia_files_v4', JSON.stringify(files));
  }, [files]);

  const currentProject = projects.find(p => p.id === currentProjectId) || null;

  const createProject = (title?: string, sections?: ProjectSection[]) => {
    const newProject: ExplanationProject = {
      id: crypto.randomUUID(),
      title: title || 'مشروع شرح جديد ' + (projects.length + 1),
      originalText: '',
      method: ExplanationMethod.COMPREHENSIVE,
      sections: sections || [],
      linkedFileIds: [],
      createdAt: Date.now(),
      isDeleted: false
    };
    setProjects([newProject, ...projects]);
    setCurrentProjectId(newProject.id);
    return newProject.id;
  };

  const updateSpecificProject = (id: string, updates: Partial<ExplanationProject>) => {
    setProjects(prev => prev.map(p => 
      p.id === id ? { ...p, ...updates } : p
    ));
  };

  const toggleFileLink = (fileId: string) => {
    if (!currentProjectId) return;
    setProjects(prev => prev.map(p => {
      if (p.id === currentProjectId) {
        const isLinked = p.linkedFileIds.includes(fileId);
        return {
          ...p,
          linkedFileIds: isLinked 
            ? p.linkedFileIds.filter(id => id !== fileId)
            : [...p.linkedFileIds, fileId]
        };
      }
      return p;
    }));
  };

  const deleteFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
    setProjects(prevProjects => prevProjects.map(p => ({
      ...p,
      linkedFileIds: p.linkedFileIds.filter(fid => fid !== id)
    })));
  };

  const handleSoftDelete = (id: string) => {
    setProjects(prev => prev.map(p => p.id === id ? { ...p, isDeleted: true } : p));
    if (currentProjectId === id) setCurrentProjectId(null);
  };

  const handleRestore = (id: string) => {
    setProjects(prev => prev.map(p => p.id === id ? { ...p, isDeleted: false } : p));
  };

  const handlePermanentDelete = (id: string) => {
    setProjects(prev => prev.filter(p => p.id !== id));
  };

  const extractTextFromPDF = async (arrayBuffer: ArrayBuffer): Promise<string> => {
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item: any) => item.str)
        .join(' ');
      fullText += pageText + '\n\n';
    }
    return fullText;
  };

  const extractTextFromEPUB = async (file: File): Promise<string> => {
    const zip = new JSZip();
    const content = await zip.loadAsync(file);
    let fullText = '';
    
    const htmlFiles = Object.keys(content.files).filter(path => 
      path.endsWith('.html') || path.endsWith('.xhtml') || path.endsWith('.htm')
    );

    htmlFiles.sort();

    for (const path of htmlFiles) {
      const text = await content.files[path].async('string');
      const doc = new DOMParser().parseFromString(text, 'text/html');
      const scripts = doc.querySelectorAll('script, style');
      scripts.forEach(s => s.remove());
      fullText += (doc.body.textContent || '') + '\n\n';
    }

    return fullText.replace(/\s+/g, ' ').trim();
  };

  const uploadFile = async (file: File) => {
    const fileName = file.name.toLowerCase();
    try {
      let content = '';
      let type = file.type || 'text/plain';

      if (fileName.endsWith('.pdf')) {
        const arrayBuffer = await file.arrayBuffer();
        content = await extractTextFromPDF(arrayBuffer);
      } else if (fileName.endsWith('.epub')) {
        content = await extractTextFromEPUB(file);
        type = 'application/epub+zip';
      } else if (fileName.endsWith('.bok')) {
        content = await file.text();
        if (content.startsWith('Standard Jet DB')) {
          alert("ملف .bok هذا بتنسيق قديم. يرجى تحويله إلى نص أولاً.");
          return;
        }
        type = 'application/x-shameela-bok';
      } else {
        content = await file.text();
      }

      const newFile: BookFile = {
        id: crypto.randomUUID(),
        name: file.name,
        type: type,
        size: file.size,
        content: content
      };

      finalizeFileUpload(newFile);
    } catch (error) {
      console.error("File upload error:", error);
      alert("حدث خطأ أثناء معالجة الملف.");
    }
  };

  // وظيفة جديدة لاستيراد النص للمشروع مباشرة
  const handleImportSourceFile = async (projectId: string, file: File) => {
    const fileName = file.name.toLowerCase();
    try {
      let content = '';
      if (fileName.endsWith('.pdf')) {
        const arrayBuffer = await file.arrayBuffer();
        content = await extractTextFromPDF(arrayBuffer);
      } else if (fileName.endsWith('.epub')) {
        content = await extractTextFromEPUB(file);
      } else {
        content = await file.text();
      }
      
      if (content) {
        updateSpecificProject(projectId, { originalText: content });
        setCurrentProjectId(projectId);
      }
    } catch (error) {
      console.error("Source import error:", error);
      alert("حدث خطأ أثناء استيراد نص المشروع.");
    }
  };

  const finalizeFileUpload = (newFile: BookFile) => {
    setFiles(prev => [newFile, ...prev]);
    if (currentProjectId) {
      setProjects(prevProjects => prevProjects.map(p => {
        if (p.id === currentProjectId) {
          return {
            ...p,
            linkedFileIds: [...p.linkedFileIds, newFile.id]
          };
        }
        return p;
      }));
    }
  };

  const addManualFile = (name: string, content: string) => {
    const newFile: BookFile = {
      id: crypto.randomUUID(),
      name: name,
      type: 'manual/text',
      size: content.length,
      content: content
    };
    finalizeFileUpload(newFile);
  };

  const handleExplain = async () => {
    if (!currentProject || !currentProject.originalText.trim()) return;

    const linkedFiles = files.filter(f => currentProject.linkedFileIds.includes(f.id));
    if (linkedFiles.length === 0) {
      alert("يرجى إضافة مرجع واحد على الأقل إلى خزانة المشروع الحالية.");
      return;
    }

    const repositoryContent = linkedFiles
      .filter(f => f.content)
      .map(f => `[مرجع من خزانة المشروع: ${f.name}]\n${f.content}`)
      .join('\n\n');

    setIsGenerating(true);
    setTempResult(null);

    try {
      const service = new ShariaService();
      
      const text = currentProject.originalText;
      const CHUNK_LIMIT = 3000; 
      
      let chunks: string[] = [];
      if (text.length > CHUNK_LIMIT) {
        const lines = text.split(/\n\n+/);
        let currentChunk = "";
        
        for (const line of lines) {
          if ((currentChunk + line).length > CHUNK_LIMIT && currentChunk.length > 0) {
            chunks.push(currentChunk.trim());
            currentChunk = line;
          } else {
            currentChunk += (currentChunk ? "\n\n" : "") + line;
          }
        }
        if (currentChunk) chunks.push(currentChunk.trim());
      } else {
        chunks = [text.trim()];
      }

      setGenerationProgress({ current: 0, total: chunks.length });
      
      let fullExplanation = "";
      for (let i = 0; i < chunks.length; i++) {
        setGenerationProgress({ current: i + 1, total: chunks.length });
        const result = await service.generateExplanation(
          currentProject.title,
          chunks[i],
          currentProject.method,
          repositoryContent,
          chunks.length > 1 ? { current: i + 1, total: chunks.length } : undefined
        );
        fullExplanation += (fullExplanation ? "\n\n---\n\n" : "") + result.explanation;
      }
      
      setTempResult({ text: fullExplanation, sources: [] });
    } catch (error: any) {
      alert("خطأ: " + error.message);
    } finally {
      setIsGenerating(false);
      setGenerationProgress(null);
    }
  };

  const handleSaveSection = (targetProjectId: string, sectionTitle: string) => {
    if (!tempResult) return;
    const targetProject = projects.find(p => p.id === targetProjectId);
    if (!targetProject) return;

    const newSection: ProjectSection = {
      id: crypto.randomUUID(),
      title: sectionTitle || 'فصل مشروح',
      content: tempResult.text,
      timestamp: Date.now(),
      originalSnippet: targetProject.originalText, // تخزين النص الأصلي
      method: targetProject.method // تخزين المنهجية
    };

    setProjects(prev => prev.map(p => {
      if (p.id === targetProjectId) {
        return { ...p, sections: [...p.sections, newSection] };
      }
      return p;
    }));
    setTempResult(null);
    setCurrentProjectId(targetProjectId);
  };

  const handleDeleteSection = (projectId: string, sectionId: string) => {
    if (confirm("هل أنت متأكد من حذف هذا القسم نهائياً؟")) {
      setProjects(prev => prev.map(p => {
        if (p.id === projectId) {
          return { ...p, sections: p.sections.filter(s => s.id !== sectionId) };
        }
        return p;
      }));
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#f4f1ea]">
      <Sidebar 
        projects={projects}
        currentProjectId={currentProjectId}
        onSelectProject={setCurrentProjectId}
        onCreateProject={() => createProject()}
        onUpdateProject={updateSpecificProject}
        onDeleteProject={handleSoftDelete}
        onRestoreProject={handleRestore}
        onPermanentDelete={handlePermanentDelete}
        files={files}
        onUploadFile={uploadFile}
        onDeleteFile={deleteFile}
        onAddManualFile={addManualFile}
        onToggleFileLink={toggleFileLink}
        linkedFileIds={currentProject?.linkedFileIds || []}
        onImportSourceFile={handleImportSourceFile}
      />
      <MainView 
        project={currentProject}
        projects={projects.filter(p => !p.isDeleted)}
        files={files}
        onUpdateProject={(updates) => currentProjectId && updateSpecificProject(currentProjectId, updates)}
        onExplain={handleExplain}
        isGenerating={isGenerating}
        generationProgress={generationProgress}
        tempResult={tempResult}
        onSaveSection={handleSaveSection}
        onDeleteSection={(sectionId) => currentProjectId && handleDeleteSection(currentProjectId, sectionId)}
        onCreateAndSave={(title, sectionTitle) => {
          if (!tempResult || !currentProject) return;
          const newSection: ProjectSection = {
            id: crypto.randomUUID(),
            title: sectionTitle,
            content: tempResult.text,
            timestamp: Date.now(),
            originalSnippet: currentProject.originalText,
            method: currentProject.method
          };
          const newId = createProject(title, [newSection]);
          setTempResult(null);
          setCurrentProjectId(newId);
        }}
        onDiscardTemp={() => setTempResult(null)}
        onUploadFile={uploadFile}
        onDeleteFile={deleteFile}
      />
    </div>
  );
};

export default App;
