/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { Book, Note, BookStatus } from "../types";
import { 
  ArrowLeft, Edit, Trash, Sparkles, Captions, Lightbulb, Heart, Eye, 
  Calendar, Layers, Star, Plus, Check, Play, BookOpen, Clock, Settings, Download, X
} from "lucide-react";
import confetti from "canvas-confetti";

interface BookDetailsViewProps {
  book: Book;
  notes: Note[];
  onUpdateBook: (id: string, updates: Partial<Book>) => void;
  onDeleteBook: (id: string) => void;
  onDeleteNote: (id: string) => void;
  onNavigate: (screen: string, entityId?: string) => void;
}

export default function BookDetailsView({ 
  book, notes, onUpdateBook, onDeleteBook, onDeleteNote, onNavigate 
}: BookDetailsViewProps) {
  const [currentPageInput, setCurrentPageInput] = useState(book.progressCurrent);
  const [isEditingProgress, setIsEditingProgress] = useState(false);
  const [ratingInput, setRatingInput] = useState(book.rating || 5);
  const [statusVal, setStatusVal] = useState<BookStatus>(book.status);
  
  // Final summary state
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [summaryReport, setSummaryReport] = useState<any | null>(null);

  const bookNotes = notes.filter((n) => n.idBook === book.id);

  const handleProgressSave = () => {
    const freshCurrent = Math.min(book.progressTotal, Math.max(0, Number(currentPageInput)));
    const updates: Partial<Book> = { progressCurrent: freshCurrent };
    
    if (freshCurrent === book.progressTotal) {
      updates.status = "Finalizado";
      updates.dateEnd = new Date().toISOString().split("T")[0];
      setStatusVal("Finalizado");
      // Throw confetti!
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    } else {
      updates.status = statusVal;
    }
    onUpdateBook(book.id, updates);
    setIsEditingProgress(false);
  };

  const handleStatusChange = (newStatus: BookStatus) => {
    setStatusVal(newStatus);
    const updates: Partial<Book> = { status: newStatus };
    if (newStatus === "Finalizado") {
      updates.progressCurrent = book.progressTotal;
      setCurrentPageInput(book.progressTotal);
      updates.dateEnd = new Date().toISOString().split("T")[0];
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    } else if (newStatus === "Quero ler") {
      updates.progressCurrent = 0;
      setCurrentPageInput(0);
    }
    onUpdateBook(book.id, updates);
  };

  const handleRatingChange = (stars: number) => {
    setRatingInput(stars);
    onUpdateBook(book.id, { rating: stars });
  };

  const handleDeleteSelf = () => {
    if (confirm(`Tem certeza de que deseja excluir o livro "${book.title}" e todas as suas anotações associadas? isso é irreversível.`)) {
      onDeleteBook(book.id);
    }
  };

  const handleGenerateSummary = async () => {
    setLoadingSummary(true);
    try {
      const resp = await fetch("/api/gemini/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idBook: book.id })
      });
      const data = await resp.json();
      setSummaryReport(data);
    } catch (e) {
      console.error(e);
      alert("Falha ao gerar resumo da IA.");
    } finally {
      setLoadingSummary(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in text-left">
      {/* Back button and Meta operations bar */}
      <div className="flex justify-between items-center bg-white p-3 border border-neutral-200 rounded-lg">
        <button
          id="detail-back-btn"
          onClick={() => onNavigate("library")}
          className="text-xs text-neutral-600 hover:text-charcoal-900 font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar à Biblioteca
        </button>
        <button
          id="detail-delete-btn"
          onClick={handleDeleteSelf}
          className="text-xs text-rose-600 hover:text-rose-800 font-medium flex items-center gap-1.5 cursor-pointer"
        >
          <Trash className="h-3.5 w-3.5" /> Excluir Livro
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Book Details Sheet, Progress, and Intention before Reading */}
        <div className="space-y-6 lg:col-span-1">
          <div className="clay-card p-6 bg-white space-y-6">
            <div className="aspect-3/4 w-full bg-linear-to-b from-alabaster-100 to-alabaster-200 border border-neutral-200 rounded-xl relative p-6 flex flex-col justify-between shadow-xs">
              <span className="bg-charcoal-900 text-white border border-neutral-750 text-[10px] font-mono px-2.5 py-0.5 rounded-full uppercase w-fit font-bold">
                {book.type}
              </span>
              <div className="space-y-2">
                <h1 className="serif-title text-2xl font-bold text-charcoal-900 leading-tight">
                  {book.title}
                </h1>
                <p className="text-sm text-neutral-500 font-medium">{book.author}</p>
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-neutral-200/50">
                <span className="text-[10px] font-mono text-neutral-400">VALORAÇÃO</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      onClick={() => handleRatingChange(s)}
                      className={`h-4 w-4 cursor-pointer transition-all ${
                        s <= ratingInput ? "text-amber-gold fill-amber-gold" : "text-neutral-300"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Status Selector */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-neutral-600 block">Status de Leitura</span>
              <div className="grid grid-cols-2 gap-2">
                {(["Quero ler", "Lendo", "Pausado", "Finalizado"] as BookStatus[]).map((st) => (
                  <button
                    key={st}
                    id={`status-btn-${st.replace(/\s+/g, '-')}`}
                    onClick={() => handleStatusChange(st)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-all cursor-pointer ${
                      book.status === st 
                        ? "bg-charcoal-900 text-white border-charcoal-900 shadow-xs" 
                        : "bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-50"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Reading progress controls */}
            <div className="space-y-2.5 pt-4 border-t border-neutral-150">
              <div className="flex justify-between items-center text-xs text-neutral-600">
                <span className="font-semibold">Progresso</span>
                {isEditingProgress ? (
                  <div className="flex gap-1.5 items-center">
                    <input
                      id="progress-page-input"
                      type="number"
                      value={currentPageInput}
                      onChange={(e) => setCurrentPageInput(Number(e.target.value))}
                      className="w-16 p-1 border border-neutral-300 rounded text-center text-xs outline-none focus:border-gold"
                    />
                    <span className="text-neutral-400">/ {book.progressTotal}</span>
                    <button
                      id="progress-save-btn"
                      onClick={handleProgressSave}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white p-1 rounded cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    id="progress-edit-trigger"
                    onClick={() => setIsEditingProgress(true)}
                    className="text-gold hover:underline text-[11px] font-bold cursor-pointer"
                  >
                    Atualizar Página ({book.progressCurrent}/{book.progressTotal})
                  </button>
                )}
              </div>
              
              <div className="w-full bg-neutral-100 h-2.5 rounded-full overflow-hidden">
                <div 
                  className="bg-gold h-full transition-all duration-300" 
                  style={{ width: `${book.progressPct}%` }}
                ></div>
              </div>
            </div>

            {/* Dates info */}
            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-neutral-150 text-[11px] font-mono text-neutral-500">
              <div className="space-y-1">
                <span className="text-neutral-400 block uppercase">INÍCIO</span>
                <div className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" /> {book.dateStart || "-"}
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-neutral-400 block uppercase">CONCLUSÃO</span>
                <div className="flex items-center gap-1">
                  <Check className="h-3 w-3 text-emerald-600" /> {book.dateEnd || "-"}
                </div>
              </div>
            </div>
          </div>

          {/* Core Intentionality Card */}
          <div className="clay-card p-6 bg-white space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-neutral-100">
              <Heart className="h-4.5 w-4.5 text-rose-500 fill-rose-500" />
              <h3 className="serif-title text-base font-semibold text-charcoal-900">Intenção de Leitura</h3>
            </div>
            
            <div className="space-y-4 text-xs">
              {book.intentionPrimary && (
                <div className="space-y-1">
                  <span className="text-[10px] font-mono font-bold text-neutral-400 uppercase tracking-wide">Tema Definido</span>
                  <p className="text-neutral-800 bg-neutral-50 px-3 py-2 rounded-md">{book.intentionPrimary}</p>
                </div>
              )}
              {book.intentionReason && (
                <div className="space-y-1">
                  <span className="text-[10px] font-mono font-bold text-neutral-400 uppercase tracking-wide">Motivo pelo qual está lendo</span>
                  <p className="text-neutral-600 bg-neutral-50 px-3 py-2 rounded-md italic">“{book.intentionReason}”</p>
                </div>
              )}
              {book.intentionExpectation && (
                <div className="space-y-1">
                  <span className="text-[10px] font-mono font-bold text-neutral-400 uppercase tracking-wide">Espectativas Práticas</span>
                  <p className="text-neutral-600 bg-neutral-50 px-3 py-2 rounded-md italic">“{book.intentionExpectation}”</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Book Workspace Notes & IA Summary Report */}
        <div className="space-y-6 lg:col-span-2">
          {/* Quick Operations Bar */}
          <div className="clay-card p-5 bg-white flex flex-col sm:flex-row gap-4 justify-between items-center">
            <div className="text-center sm:text-left">
              <span className="text-[10px] font-mono text-neutral-400 uppercase font-bold"> workspace do livro</span>
              <h2 className="serif-title text-lg font-bold text-charcoal-900">Estudar e Capturar Notas</h2>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                id="workspace-btn-capture"
                onClick={() => onNavigate("capture", book.id)}
                className="bg-amber-gold hover:bg-amber-600 text-charcoal-900 text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Captions className="h-4 w-4" /> Capturar Trecho
              </button>

              {book.type === "PDF" && (
                <button
                  id="workspace-btn-pdf"
                  onClick={() => onNavigate("pdf-viewer", book.id)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-4 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="h-4 w-4" /> Abrir PDF
                </button>
              )}

              <button
                id="workspace-btn-summary"
                disabled={loadingSummary}
                onClick={handleGenerateSummary}
                className="bg-charcoal-900 hover:bg-neutral-800 disabled:bg-neutral-400 text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="h-4 w-4 text-gold animate-bounce" /> {loadingSummary ? "Gerando..." : "Resumo Final"}
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="serif-title text-lg text-charcoal-900 font-medium">Suas Anotações Inteligentes ({bookNotes.length})</h3>

            {bookNotes.length > 0 ? (
              <div className="space-y-4">
                {bookNotes.map((note) => {
                  const noteColorClass = 
                    note.color === "Amarelo" ? "bg-sem-amarelo-light" :
                    note.color === "Verde" ? "bg-sem-verde-light" :
                    note.color === "Azul" ? "bg-sem-azul-light" :
                    note.color === "Vermelho" ? "bg-sem-vermelho-light" :
                    note.color === "Roxo" ? "bg-sem-roxo-light" :
                    note.color === "Laranja" ? "bg-sem-laranja-light" :
                    note.color === "Cinza" ? "bg-sem-cinza-light" :
                    "bg-white";

                  return (
                    <div 
                      key={note.id}
                      className={`clay-card p-5 ${noteColorClass} transition-all space-y-4 flex flex-col justify-between`}
                    >
                      <div className="space-y-3">
                        <div className="flex flex-wrap justify-between items-center gap-2">
                          <div className="flex items-center gap-2">
                            <span className={`w-3.5 h-3.5 rounded-full border border-neutral-350 shadow-xs ${
                              note.color === "Verde" ? "bg-emerald-500" :
                              note.color === "Vermelho" ? "bg-rose-500" :
                              note.color === "Azul" ? "bg-blue-500" :
                              note.color === "Roxo" ? "bg-purple-500" :
                              note.color === "Laranja" ? "bg-orange-500" :
                              note.color === "Cinza" ? "bg-neutral-500" :
                              "bg-yellow-400"
                            }`}></span>
                            
                            <span className="text-[10px] font-mono font-bold text-neutral-600 bg-white/75 px-2.5 py-0.5 rounded border border-neutral-200 uppercase">
                              Pág. {note.page || "?"} {note.chapter ? `- ${note.chapter}` : ""}
                            </span>
                          </div>
                          
                          <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded border ${
                            note.importance === "Essencial" ? "bg-rose-50 text-rose-700 border-rose-200 animate-pulse" :
                            note.importance === "Alta" ? "bg-amber-100 text-amber-800 border-amber-300" :
                            note.importance === "Média" ? "bg-blue-50 text-blue-700 border-blue-200" :
                            "bg-neutral-50 text-neutral-600 border-neutral-300"
                          }`}>
                            RELEVÂNCIA: {note.importance}
                          </span>
                        </div>

                        <div className="border-l-3 border-neutral-300 pl-4 py-1">
                          <p className="serif-title text-base leading-relaxed text-neutral-900 font-medium">
                            “{note.quoteOriginal}”
                          </p>
                        </div>

                        {note.personalEdit && (
                          <div className="bg-white/80 p-3.5 rounded-xl border border-neutral-200/80 shadow-xs">
                            <span className="text-[10px] font-mono font-bold text-amber-gold uppercase tracking-wider block">Minha Reflexão</span>
                            <p className="text-xs text-neutral-800 mt-1 leading-relaxed font-sans font-medium">{note.personalEdit}</p>
                          </div>
                        )}

                        <div className="flex flex-wrap gap-1">
                          {note.tags.map((tg) => (
                            <span key={tg} className="text-[10px] font-mono text-neutral-600 bg-white/90 border border-neutral-200 hover:bg-neutral-100 px-2 py-0.5 rounded uppercase cursor-default">
                              #{tg}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="pt-4 border-t border-neutral-250/50 flex justify-end items-center gap-4">
                        <button
                          id={`note-delete-btn-${note.id}`}
                          onClick={() => {
                            if (confirm("Deseja realmente excluir esta anotação inteligente?")) {
                              onDeleteNote(note.id);
                            }
                          }}
                          className="text-[11px] text-neutral-400 hover:text-rose-600 transition-colors uppercase font-mono font-bold cursor-pointer"
                        >
                          Excluir
                        </button>
                        
                        <button
                          id={`note-card-btn-${note.id}`}
                          onClick={() => onNavigate("quote-designer", note.id)}
                          className="text-[11px] text-emerald-700 hover:text-emerald-800 font-extrabold transition-colors uppercase font-mono cursor-pointer bg-white border border-emerald-300 hover:bg-emerald-50 px-2.5 py-1 rounded-md"
                        >
                          Criar Card Imagem
                        </button>

                        <button
                          id={`note-edit-btn-${note.id}`}
                          onClick={() => onNavigate("note-editor", note.id)}
                          className="text-[11px] text-amber-gold hover:text-amber-800 font-extrabold transition-colors uppercase font-mono cursor-pointer bg-white border border-neutral-300 hover:bg-neutral-50 px-2.5 py-1 rounded-md"
                        >
                          Editar Anotação
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="clay-card p-12 text-center text-neutral-500 bg-white space-y-3">
                <BookOpen className="h-10 w-10 mx-auto text-neutral-200" />
                <h4 className="font-semibold text-charcoal-900 font-serif">Nenhuma nota cadastrada ainda</h4>
                <p className="text-xs text-neutral-400 max-w-xs mx-auto">Tire uma foto das páginas ou digite anotações para forjar seu material de estudo.</p>
                <button
                  id="workspace-btn-capture-empty"
                  onClick={() => onNavigate("capture", book.id)}
                  className="bg-gold text-charcoal-900 border border-amber-500 text-xs px-3 py-1.5 rounded-lg cursor-pointer"
                >
                  Capturar Primeiro Trecho
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Structured Final Summary Report Overlay Modal */}
      {summaryReport && (
        <div className="fixed inset-0 bg-neutral-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-4xl w-full border border-neutral-200 overflow-hidden shadow-2xl animate-fade-in my-8 max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 bg-charcoal-900 text-white flex justify-between items-center shrink-0 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-gold animate-pulse" />
                <h2 className="serif-title text-base md:text-lg font-bold">Relatório de Conhecimento e Mudança Real (Fim de Leitura)</h2>
              </div>
              <button 
                id="summary-modal-close"
                onClick={() => setSummaryReport(null)}
                className="text-neutral-400 hover:text-white transition-all cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-8 overflow-y-auto space-y-8 flex-1 text-left bg-linear-to-b from-alabaster-50 to-white print:p-0">
              {/* Header Letter */}
              <div className="text-center space-y-2 border-b border-neutral-200 pb-6">
                <span className="font-mono text-[10px] uppercase text-neutral-400 tracking-wider">RESUMO INTEGRAL DOS APRENDIZADOS</span>
                <h3 className="serif-title text-3xl font-bold text-charcoal-900">{book.title}</h3>
                <p className="text-sm text-neutral-500 font-medium font-mono">Por {book.author} | Arquivado por {book.language}</p>
                <div className="flex items-center justify-center gap-4 text-xs font-mono text-neutral-400 pt-1">
                  <span>Início: <strong>{book.dateStart}</strong></span>
                  <span>|</span>
                  <span>Conclusão: <strong>{book.dateEnd || new Date().toISOString().split("T")[0]}</strong></span>
                </div>
              </div>

              {/* Central Theme */}
              <div className="space-y-3">
                <h4 className="serif-title text-lg font-bold text-charcoal-900 border-b border-neutral-100 pb-1.5 flex items-center gap-2">
                  <Heart className="h-4.5 w-4.5 text-rose-500 fill-rose-500" /> Tema Unificador e Significado Prático
                </h4>
                <p className="text-sm text-neutral-700 leading-relaxed font-serif italic text-justify">
                  “{summaryReport.centralTheme}”
                </p>
              </div>

              {/* Key Ideas */}
              <div className="space-y-3">
                <h4 className="serif-title text-lg font-bold text-charcoal-900 border-b border-neutral-100 pb-1.5">
                  Pilares Conceituais do Livro
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {summaryReport.keyIdeas.map((idea: string, idx: number) => (
                    <div key={idx} className="bg-white border border-neutral-200 p-4 rounded-xl flex gap-3 shadow-xs">
                      <span className="font-serif text-2xl font-bold text-gold shrink-0">0{idx+1}</span>
                      <p className="text-xs text-neutral-600 leading-relaxed text-justify">{idea}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quote & Reflexion Cards */}
              <div className="space-y-3">
                <h4 className="serif-title text-lg font-bold text-charcoal-900 border-b border-neutral-100 pb-1.5">
                  Citações Fundamentais & Reflexão de Ouro
                </h4>
                <div className="space-y-4">
                  {summaryReport.quotesList.map((card: any, idx: number) => (
                    <div key={idx} className="bg-neutral-50/55 border border-dashed border-neutral-300 p-4 rounded-xl space-y-2">
                      <p className="serif-title text-sm italic font-medium leading-relaxed text-charcoal-800">
                        “{card.quote}”
                      </p>
                      <p className="text-xs text-neutral-600 font-sans border-t border-neutral-200/40 pt-2 font-medium">
                        <strong className="text-gold">Semente Filosófica: </strong>{card.reflection}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 10 Lessons & 5 Action Items */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
                <div className="space-y-4">
                  <h4 className="serif-title text-base font-bold text-charcoal-900 pb-1.5 border-b border-neutral-150">
                    10 Lições Principais para Mentoria e Liderança
                  </h4>
                  <ul className="space-y-2.5 text-xs">
                    {summaryReport.tenLessons.map((les: string, i: number) => (
                      <li key={i} className="flex gap-2.5 items-start">
                        <span className="bg-charcoal-900 text-white rounded-full w-4.5 h-4.5 flex items-center justify-center font-mono text-[9px] font-bold shrink-0">{i+1}</span>
                        <span className="text-neutral-700 leading-relaxed">{les}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-4">
                  <h4 className="serif-title text-base font-bold text-emerald-800 pb-1.5 border-b border-emerald-150">
                    5 Ações para Aplicação Imediata
                  </h4>
                  <ul className="space-y-3 text-xs">
                    {summaryReport.fiveActionItems.map((act: string, i: number) => (
                      <li key={i} className="flex gap-2.5 items-start">
                        <span className="bg-emerald-600 text-white rounded-md w-5 h-5 flex items-center justify-center font-mono font-bold text-[10px] shrink-0 mt-0.5">✓</span>
                        <span className="text-neutral-800 leading-relaxed font-semibold">{act}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Spaced Review Questions */}
              <div className="space-y-3 pt-4 border-t border-neutral-150">
                <h4 className="serif-title text-lg font-bold text-charcoal-900 border-b border-neutral-100 pb-1.5">
                  Diálogo Socrático para Análise Espaçada
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {summaryReport.reviewQuestions.map((q: string, idx: number) => (
                    <div key={idx} className="bg-amber-50/20 border border-amber-100 p-4 rounded-lg text-xs">
                      <strong className="text-gold block font-mono text-[10px] tracking-wider mb-1">PERGUNTA {idx+1}</strong>
                      <p className="text-neutral-700 italic font-semibold font-serif">“{q}”</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Personal Legacy summary */}
              <div className="bg-charcoal-900 text-neutral-100 p-6 rounded-xl space-y-3">
                <h4 className="serif-title text-lg font-bold text-gold">Consagração Vocacional do Conhecimento</h4>
                <p className="text-xs leading-relaxed italic text-neutral-300 text-justify font-serif">
                  {summaryReport.personalLegacy || "O estudo deste material capacita o leitor a implementar checklists inflexíveis de segurança e incentiva a empatia cotidiana."}
                </p>
              </div>
            </div>

            <div className="px-6 py-4 bg-neutral-100 border-t border-neutral-200 flex justify-between gap-4 shrink-0">
              <button
                id="sum-print-btn"
                onClick={() => window.print()}
                className="px-4 py-2 bg-white hover:bg-neutral-50 border border-neutral-300 text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer text-neutral-600"
              >
                <Download className="h-4 w-4" /> Imprimir Relatório PDF
              </button>
              <button
                id="sum-cancel-modal"
                onClick={() => setSummaryReport(null)}
                className="px-4 py-2 bg-charcoal-900 hover:bg-neutral-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Concluir Estudo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
