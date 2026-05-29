/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Project, Book, Note } from "../types";
import { 
  Sparkles, FolderPlus, FileText, ArrowLeft, Trash, 
  HelpCircle, Settings, Send, Calendar, CheckCircle, Download, X, Layers
} from "lucide-react";
import confetti from "canvas-confetti";

interface ProjectCompilerViewProps {
  projects: Project[];
  books: Book[];
  notes: Note[];
  onCreateProject: (title: string, type: 'Palestra' | 'Aula' | 'Post' | 'Sermão' | 'Roteiro' | 'Livro' | 'Outro', targetExpectations: string, noteIds: string[]) => void;
  onCompileProject: (projectId: string) => Promise<any>;
  onDeleteProject: (projectId: string) => void;
  onNavigate: (screen: string, entityId?: string) => void;
}

export default function ProjectCompilerView({
  projects, books, notes, onCreateProject, onCompileProject, onDeleteProject, onNavigate
}: ProjectCompilerViewProps) {
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [loadingCompile, setLoadingCompile] = useState(false);

  // Form parameters matching database model
  const [title, setTitle] = useState("");
  const [type, setType] = useState<'Palestra' | 'Aula' | 'Post' | 'Sermão' | 'Roteiro' | 'Livro' | 'Outro'>("Palestra");
  const [targetExpectations, setTargetExpectations] = useState("");
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || selectedNoteIds.length === 0) {
      alert("Por favor adicione um Título de Projeto e selecione ao menos 1 Anotação.");
      return;
    }
    onCreateProject(title, type, targetExpectations, selectedNoteIds);
    setTitle("");
    setType("Palestra");
    setTargetExpectations("");
    setSelectedNoteIds([]);
    setShowAddModal(false);
  };

  const toggleNoteSelection = (idNote: string) => {
    if (selectedNoteIds.includes(idNote)) {
      setSelectedNoteIds(selectedNoteIds.filter(id => id !== idNote));
    } else {
      setSelectedNoteIds([...selectedNoteIds, idNote]);
    }
  };

  const handleCompile = async (projId: string) => {
    setLoadingCompile(true);
    try {
      await onCompileProject(projId);
      confetti({
        particleCount: 60,
        spread: 50,
        origin: { y: 0.6 }
      });
    } catch (e) {
      console.error(e);
      alert("Falha ao compilar guia conceitual integrado.");
    } finally {
      setLoadingCompile(false);
    }
  };

  const handleSelectProject = (proj: Project) => {
    setActiveProjectId(proj.id);
  };

  const handleDeleteSelf = (pjId: string, pjName: string) => {
    if (confirm(`Deseja realmente deletar o projeto "${pjName}"?`)) {
      onDeleteProject(pjId);
      setActiveProjectId(null);
    }
  };

  const activeProject = projects.find(p => p.id === activeProjectId);
  
  // Find books and notes in active project outline
  const activeProjectNotesIds = activeProject ? activeProject.outlineList.map(item => item.idNote) : [];
  const activeProjectNotes = notes.filter(n => activeProjectNotesIds.includes(n.id));
  const activeProjectBookIds = Array.from(new Set(activeProjectNotes.map(n => n.idBook)));
  const activeProjectBooks = books.filter(b => activeProjectBookIds.includes(b.id));

  return (
    <div className="space-y-6 animate-fade-in text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="serif-title text-2xl md:text-3xl font-semibold text-charcoal-900">Compilação Temática de Estudos</h1>
          <p className="text-sm text-neutral-500 mt-1">Integre notas importantes de livros distintos sob um mesmo assunto para organizar seu conhecimento ao longo do tempo.</p>
        </div>

        <button
          id="project-btn-add-trigger"
          onClick={() => setShowAddModal(true)}
          className="bg-charcoal-900 hover:bg-neutral-800 text-white text-xs font-semibold px-4 py-2.5 rounded-lg flex items-center gap-2 cursor-pointer shadow-sm shrink-0"
        >
          <FolderPlus className="h-4.5 w-4.5" /> Criar Projeto de Compilação
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Side: Projects sidebar selection list */}
        <div className="md:col-span-1 space-y-4">
          <div className="clay-card p-5 bg-white space-y-4">
            <h3 className="serif-title text-base font-bold text-neutral-850 pb-1.5 border-b">Seus Projetos Ativos ({projects.length})</h3>

            {projects.length > 0 ? (
              <div className="space-y-2">
                {projects.map((proj) => {
                  const isCurrent = activeProjectId === proj.id;
                  return (
                    <div
                      key={proj.id}
                      id={`project-sideitem-${proj.id}`}
                      onClick={() => handleSelectProject(proj)}
                      className={`p-4 rounded-xl border text-left cursor-pointer transition-all ${
                        isCurrent 
                          ? "bg-neutral-50 border-amber-gold shadow-xs" 
                          : "bg-white border-neutral-150 hover:bg-neutral-50"
                      }`}
                    >
                      <span className="text-[8px] font-mono tracking-widest text-[#A67C00] font-bold block uppercase bg-amber-50 rounded px-1.5 py-0.5 w-fit mb-1">{proj.type}</span>
                      <h4 className="serif-title text-sm font-semibold text-charcoal-900 truncate">
                        {proj.title}
                      </h4>
                      <p className="text-[11px] text-neutral-400 mt-0.5 line-clamp-2 leading-relaxed">
                        {proj.targetExpectations || "Sem expectativas metas definidas."}
                      </p>
                      
                      <div className="flex items-center justify-between mt-3 text-[10px] text-neutral-400 font-mono">
                        <span>{proj.outlineList.length} Anotações Semeadas</span>
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                          proj.compiledText ? "bg-emerald-50 text-emerald-700" : "bg-neutral-100 text-neutral-600"
                        }`}>
                          {proj.compiledText ? "COMPILADO" : "PENDENTE"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 border border-dashed text-center text-neutral-400 space-y-2 rounded-lg">
                <FileText className="h-8 w-8 mx-auto text-neutral-200" />
                <p className="text-xs">Clique no botão superior para criar seu plano temático.</p>
              </div>
            )}
          </div>

          <div className="clay-card p-5 bg-neutral-900 text-neutral-200 space-y-2">
            <h4 className="serif-title text-xs font-bold text-gold uppercase tracking-wider font-mono">Compilador de Conhecimento</h4>
            <p className="text-[11px] leading-relaxed text-neutral-300 text-justify">
              Esta aba compila informações importantes que você colheu ao longo do tempo. Una anotações de livros de assuntos diferentes para que a Inteligência Artificial socrática crie um roteiro de síntese personalizado de alto valor prático para sua vida diária.
            </p>
          </div>
        </div>

        {/* Right Side: Detailed Project content and compiled manuals */}
        <div className="md:col-span-2">
          {activeProject ? (
            <div className="space-y-6">
              {/* Active Project Header bar */}
              <div className="clay-card p-6 bg-white flex flex-col sm:flex-row justify-between items-start gap-4">
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[8px] font-mono bg-charcoal-900 text-white rounded px-2 py-0.5 uppercase font-bold">{activeProject.type}</span>
                    <span className="text-neutral-300">|</span>
                    <button
                      onClick={() => handleDeleteSelf(activeProject.id, activeProject.title)}
                      className="text-rose-600 hover:text-rose-800 text-[10px] uppercase font-mono font-bold cursor-pointer"
                    >
                      Excluir Projeto
                    </button>
                  </div>
                  <h2 className="serif-title text-xl font-bold text-charcoal-900 leading-tight">
                    {activeProject.title}
                  </h2>
                  <p className="text-xs text-neutral-600 leading-relaxed font-sans text-justify">
                    <strong>Objetivos: </strong>{activeProject.targetExpectations || "Sem ambições registradas."}
                  </p>
                </div>

                <button
                  id="project-btn-compile"
                  disabled={loadingCompile}
                  onClick={() => handleCompile(activeProject.id)}
                  className="bg-charcoal-900 hover:bg-neutral-800 disabled:bg-neutral-400 text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-2 cursor-pointer shadow-md shrink-0 self-end sm:self-auto"
                >
                  <Sparkles className="h-4.5 w-4.5 text-gold animate-bounce" /> {loadingCompile ? "Compilando com IA..." : "Compilar com IA"}
                </button>
              </div>

              {/* Books & Notes list incorporated */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="clay-card p-5 bg-white space-y-3">
                  <h3 className="font-semibold text-neutral-750 pb-1.5 border-b uppercase font-mono text-[10px] tracking-wider">Livros Incorporados ({activeProjectBooks.length})</h3>
                  <div className="space-y-2 max-h-[160px] overflow-y-auto">
                    {activeProjectBooks.map(b => (
                      <div key={b.id} className="flex justify-between items-center p-2 rounded bg-neutral-50/70 text-[11px]">
                        <span className="font-serif font-bold text-neutral-800 truncate pr-2">{b.title}</span>
                        <span className="text-[9px] bg-neutral-200 text-neutral-600 px-1.5 py-0.5 rounded uppercase font-mono shrink-0">{b.category}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="clay-card p-5 bg-white space-y-3">
                  <h3 className="font-semibold text-neutral-750 pb-1.5 border-b uppercase font-mono text-[10px] tracking-wider">Anotações Semeadoras selecionadas ({activeProjectNotes.length})</h3>
                  <div className="space-y-2 max-h-[160px] overflow-y-auto">
                    {activeProjectNotes.map(n => (
                      <div key={n.id} className="p-2 border border-neutral-100 rounded text-[11px] truncate italic text-neutral-500 bg-neutral-50/20">
                        “{n.quoteOriginal}”
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Majestic Compiled markdown text display box if compiled */}
              {activeProject.compiledText ? (
                <div className="clay-card p-8 bg-white space-y-6 border border-amber-gold/30">
                  <div className="text-center space-y-2 border-b border-neutral-200 pb-5">
                    <span className="font-mono text-[9px] uppercase text-neutral-400 tracking-wider">ENTREGA DE PRODUTO FINAL DE IA</span>
                    <h3 className="serif-title text-2xl font-bold text-charcoal-900">Manuscrito de Estudo Compilado</h3>
                    <p className="text-xs text-neutral-500 italic max-w-md mx-auto">Este documento une as notas selecionadas em um só roteiro analítico poético e prático para sua vida prática e de estudos.</p>
                  </div>

                  {/* Render Compiled text as beautiful stylized paragraphs instead of importing large react-markdown library */}
                  <div className="space-y-4 text-justify select-text pl-1">
                    {activeProject.compiledText.split("\n\n").map((para, i) => {
                      if (para.startsWith("## ")) {
                        return <h3 key={i} className="serif-title text-xl font-bold text-charcoal-900 h-8 mt-6 border-b pb-1 first:mt-0">{para.replace("## ", "")}</h3>;
                      } else if (para.startsWith("### ")) {
                        return <h4 key={i} className="serif-title text-base font-bold text-gold mt-4">{para.replace("### ", "")}</h4>;
                      } else {
                        return <p key={i} className="text-xs md:text-sm text-neutral-700 leading-relaxed font-serif">{para}</p>;
                      }
                    })}
                  </div>

                  <div className="pt-6 border-t border-neutral-150 flex justify-between gap-4">
                    <button
                      id="project-print-btn"
                      onClick={() => window.print()}
                      className="px-4 py-2 bg-neutral-50 hover:bg-neutral-100 border text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer text-neutral-600"
                    >
                      <Download className="h-4 w-4" /> Imprimir Documento PDF
                    </button>
                    <span className="text-[10px] text-neutral-400 font-mono tracking-wider">CÉLULA DE COMPILAÇÃO REAL</span>
                  </div>
                </div>
              ) : (
                <div className="clay-card p-16 text-center text-neutral-500 bg-white space-y-4">
                  <Sparkles className="h-12 w-12 mx-auto text-neutral-300 animate-pulse" />
                  <div>
                    <h3 className="serif-title text-base font-bold text-charcoal-900">Guia Integrado disponível</h3>
                    <p className="text-xs text-neutral-400 mt-1 max-w-xs mx-auto">Clique no botão superior "Compilar com IA" para fundir os conceitos desses fichamentos em uma diretriz executiva socrática única baseada nos seus estudos.</p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="clay-card p-16 text-center text-neutral-500 bg-white space-y-4">
              <Layers className="h-14 w-14 mx-auto text-neutral-200" />
              <div>
                <h3 className="serif-title text-lg font-bold text-charcoal-900">Nenhum projeto selecionado</h3>
                <p className="text-xs text-neutral-400 mt-1">Selecione ou adicione um projeto temático na barra lateral esquerda para começar a compilar material de estudo multidisciplinar.</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Dynamic Add Project Modal overlay */}
      {showAddModal && (
        <div className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-xl w-full border border-neutral-200 overflow-hidden shadow-2xl animate-fade-in my-8 flex flex-col">
            <div className="px-6 py-4 bg-charcoal-900 text-white flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                <FolderPlus className="h-5 w-5 text-gold" />
                <h2 className="serif-title text-base font-bold">Novo Projeto de Integração</h2>
              </div>
              <button 
                id="pj-modal-close"
                onClick={() => setShowAddModal(false)}
                className="text-neutral-400 hover:text-white transition-all cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-6 space-y-5 text-left overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-neutral-700">Nome do Projeto Metódico *</label>
                  <input
                    id="form-pj-name"
                    type="text"
                    required
                    placeholder="Ex: Roteiro de Mentoria de Obstetras"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full clay-input text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-neutral-700">Canal / Formato de Saída</label>
                  <select
                    id="form-pj-type"
                    value={type}
                    onChange={(e) => setType(e.target.value as any)}
                    className="w-full clay-input text-xs outline-none"
                  >
                    <option value="Palestra">Palestra</option>
                    <option value="Aula">Aula Universitária</option>
                    <option value="Post">Rede Social / Post</option>
                    <option value="Sermão">Sermão / Discurso Religioso</option>
                    <option value="Roteiro">Roteiro / Guia</option>
                    <option value="Livro">Livro Secundário</option>
                    <option value="Outro">Outro Canal</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-neutral-700">Ambições / Expectativa de Impacto</label>
                <textarea
                  id="form-pj-desc"
                  rows={3}
                  placeholder="Ex: Unificar conceitos de consistência estóica às leis de sistemas práticos para fundamentar novos projetos acadêmicos..."
                  value={targetExpectations}
                  onChange={(e) => setTargetExpectations(e.target.value)}
                  className="w-full resize-none clay-input text-xs leading-relaxed font-serif"
                ></textarea>
              </div>

              {/* Checklists selecting Notes directly */}
              <div className="space-y-2 pt-2 border-t">
                <span className="text-xs font-semibold text-neutral-700 block">Semeie Anotações a Incorporar *</span>
                <p className="text-[10px] text-neutral-400 italic">Selecione as reflexões individuais de livros cujos ensinamentos farão parte deste projeto.</p>
                
                <div className="space-y-2 max-h-[160px] overflow-y-auto border p-3.5 rounded bg-neutral-50/50">
                  {notes.map((n) => {
                    const isChecked = selectedNoteIds.includes(n.id);
                    const noteBook = books.find(b => b.id === n.idBook);
                    return (
                      <div 
                        key={n.id} 
                        onClick={() => toggleNoteSelection(n.id)}
                        className="flex items-start gap-2.5 p-1 text-xs cursor-pointer select-none hover:text-black"
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}} // Done via wrapper onClick
                          className="rounded h-3.5 w-3.5 accent-gold border-neutral-300 cursor-pointer mt-0.5"
                        />
                        <div className="text-left leading-tight">
                          <span className="text-[9px] font-mono text-neutral-400 block uppercase font-bold">{noteBook?.title || "Fichamento"} - Pag {n.page}</span>
                          <span className="font-serif italic text-neutral-600 text-[11px]">“{n.quoteOriginal.substring(0, 50)}...”</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-neutral-100 shrink-0">
                <button
                  id="form-pj-cancel"
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border hover:bg-neutral-50 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  id="form-pj-submit"
                  type="submit"
                  className="px-4 py-2 bg-charcoal-900 hover:bg-neutral-800 text-gold font-bold text-xs rounded-lg cursor-pointer"
                >
                  Criar Projeto Temático
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Multi-Book compile fullscreen loader overlay */}
      {loadingCompile && (
        <div className="fixed inset-0 bg-charcoal-900/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-white text-center z-50">
          <div className="space-y-6 max-w-md">
            <div className="relative w-16 h-16 mx-auto">
              <div className="absolute inset-0 rounded-full border-4 border-neutral-700"></div>
              <div className="absolute inset-0 rounded-full border-4 border-t-transparent border-gold animate-spin"></div>
            </div>

            <div className="space-y-2 animate-pulse">
              <h3 className="serif-title text-xl text-gold font-bold flex items-center justify-center gap-2">
                <Sparkles className="h-5 w-5 animate-bounce" /> Gemini Multi-Book Synthesis
              </h3>
              <p className="text-xs text-neutral-400 font-mono tracking-wider text-center">Cruzando preceitos de hábitos, liderança e medicina...</p>
            </div>

            <div className="bg-charcoal-800 p-4 rounded-xl border border-neutral-750 text-xs italic text-neutral-300">
              Estamos consolidando dezenas de ficheamentos e alinhando checksheets de aplicação cirúrgica imediatas. Isto pode levar alguns segundos adicionais.
            </div>
            
            <p className="text-[10px] text-neutral-500">Alimentado pelo gemini-3.5-flash para raciocínios socráticos avançados.</p>
          </div>
        </div>
      )}
    </div>
  );
}
