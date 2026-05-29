/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Book, BookStatus, BookType } from "../types";
import { Plus, Search, Tag, BookOpen, Layers, X, FolderPlus, Upload, ShieldCheck, Heart, Trash } from "lucide-react";

interface LibraryViewProps {
  books: Book[];
  onAddBook: (book: Omit<Book, "id" | "progressPct">) => void;
  onNavigate: (screen: string, entityId?: string) => void;
  onDeleteBook?: (id: string) => void;
}

const CATEGORY_SUGGESTIONS = [
  "Espiritualidade",
  "Medicina",
  "Desenvolvimento Pessoal",
  "Finanças",
  "Liderança",
  "Fé",
  "Cirurgia / Ginecologia",
  "Disciplina"
];

export default function LibraryView({ books, onAddBook, onNavigate, onDeleteBook }: LibraryViewProps) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("Todos");
  const [statusFilter, setStatusFilter] = useState("Todos");
  const [showAddModal, setShowAddModal] = useState(false);

  // Add book Form state
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [publisher, setPublisher] = useState("");
  const [year, setYear] = useState("");
  const [language, setLanguage] = useState("Português");
  const [category, setCategory] = useState("Desenvolvimento Pessoal");
  const [status, setStatus] = useState<BookStatus>("Lendo");
  const [type, setType] = useState<BookType>("Físico");
  const [progressCurrent, setProgressCurrent] = useState(0);
  const [progressTotal, setProgressTotal] = useState(300);
  
  // Reading Intent domains
  const [intentionPrimary, setIntentionPrimary] = useState("");
  const [intentionReason, setIntentionReason] = useState("");
  const [intentionExpectation, setIntentionExpectation] = useState("");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !author) {
      alert("Por favor preencha Título e Autor.");
      return;
    }
    onAddBook({
      title,
      author,
      publisher,
      year,
      language,
      category,
      status,
      type,
      progressCurrent: Number(progressCurrent),
      progressTotal: Number(progressTotal),
      tags: [category.toLowerCase()],
      intentionPrimary,
      intentionReason,
      intentionExpectation
    });
    
    // Reset Form
    setTitle("");
    setAuthor("");
    setPublisher("");
    setYear("");
    setLanguage("Português");
    setCategory("Desenvolvimento Pessoal");
    setStatus("Lendo");
    setType("Físico");
    setProgressCurrent(0);
    setProgressTotal(300);
    setIntentionPrimary("");
    setIntentionReason("");
    setIntentionExpectation("");
    
    setShowAddModal(false);
  };

  const filteredBooks = books.filter((b) => {
    const matchesSearch = 
      b.title.toLowerCase().includes(search.toLowerCase()) ||
      b.author.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === "Todos" || b.category === categoryFilter;
    const matchesStatus = statusFilter === "Todos" || b.status === statusFilter;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="serif-title text-2xl md:text-3xl font-semibold text-charcoal-900">Biblioteca Pessoal</h1>
          <p className="text-sm text-neutral-500 mt-1">Sua prateleira ativa de conhecimento e transformação.</p>
        </div>
        <button
          id="lib-btn-add-trigger"
          onClick={() => setShowAddModal(true)}
          className="bg-charcoal-900 hover:bg-neutral-800 text-white text-xs font-semibold px-4 py-2.5 rounded-lg flex items-center gap-2 cursor-pointer shadow-sm shrink-0"
        >
          <Plus className="h-4 w-4" /> Adicionar Livro
        </button>
      </div>

      {/* Grid Filter Bar */}
      <div className="clay-card p-4 bg-white flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
          <input
            id="lib-search-input"
            type="text"
            placeholder="Buscar por título ou autor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-sm clay-input font-medium"
          />
        </div>

        <div className="flex flex-wrap gap-2 w-full md:w-auto justify-end">
          <select
            id="lib-filter-category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-neutral-50 border border-neutral-200 rounded-lg text-neutral-700 outline-none focus:border-gold"
          >
            <option value="Todos">Todas Categorias</option>
            {CATEGORY_SUGGESTIONS.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <select
            id="lib-filter-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-neutral-50 border border-neutral-200 rounded-lg text-neutral-700 outline-none focus:border-gold"
          >
            <option value="Todos">Todos Status</option>
            <option value="Quero ler">Quero ler</option>
            <option value="Lendo">Lendo</option>
            <option value="Pausado">Pausado</option>
            <option value="Finalizado">Finalizado</option>
          </select>
        </div>
      </div>

      {/* Book Grid Layout */}
      {filteredBooks.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredBooks.map((b) => (
            <div 
              key={b.id}
              className="clay-card group overflow-hidden bg-white hover:shadow-lg hover:border-amber-300 transition-all duration-300 flex flex-col justify-between"
            >
              <div className="p-5 space-y-4">
                {/* Visual Header / Simulated Book Cover */}
                <div 
                  onClick={() => onNavigate("book-details", b.id)}
                  className="h-40 bg-linear-to-b from-alabaster-100 to-alabaster-200 rounded-lg border border-neutral-200 relative p-4 flex flex-col justify-between overflow-hidden shadow-inner cursor-pointer"
                >
                  <div className="flex justify-between items-start">
                    <span className="bg-white border border-neutral-200 text-[9px] font-mono font-bold tracking-wider px-2 py-0.5 rounded text-neutral-600 uppercase">
                      {b.type}
                    </span>
                    <span className={`text-[9px] font-mono px-2 py-0.5 rounded uppercase font-bold select-none ${
                      b.status === "Finalizado" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
                      b.status === "Lendo" ? "bg-blue-50 text-blue-700 border border-blue-200" :
                      b.status === "Pausado" ? "bg-amber-50 text-amber-700 border border-amber-200" :
                      "bg-neutral-50 text-neutral-600 border border-neutral-200"
                    }`}>
                      {b.status}
                    </span>
                  </div>
                  
                  <div>
                    <h3 className="serif-title text-base font-semibold text-charcoal-900 leading-tight group-hover:text-gold transition-colors line-clamp-3">
                      {b.title}
                    </h3>
                    <p className="text-xs text-neutral-500 font-medium mt-1">{b.author}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs text-neutral-500">
                    <Layers className="h-3.5 w-3.5 text-neutral-400" />
                    <span className="font-medium">{b.category}</span>
                  </div>
                  
                  {b.progressTotal > 0 && b.status !== "Quero ler" && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] text-neutral-400 font-mono">
                        <span>LIDO</span>
                        <span className="font-semibold">{b.progressPct}%</span>
                      </div>
                      <div className="w-full bg-neutral-100 h-1.5 rounded-full overflow-hidden">
                        <div 
                          className="bg-gold h-full transition-all duration-300" 
                          style={{ width: `${b.progressPct}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Card CTA Actions footer */}
              <div className="px-5 py-3 bg-neutral-50 border-t border-neutral-100 flex items-center justify-between gap-1.5">
                <button
                  id={`lib-btn-details-${b.id}`}
                  onClick={() => onNavigate("book-details", b.id)}
                  className="text-xs text-charcoal-900 hover:text-gold font-semibold transition-all cursor-pointer"
                >
                  Entrar no Livro
                </button>
                <div className="flex items-center gap-2">
                  {b.type === "PDF" && (
                    <button
                      id={`lib-btn-reader-${b.id}`}
                      onClick={() => onNavigate("pdf-viewer", b.id)}
                      className="text-[11px] bg-white hover:bg-neutral-150 border border-neutral-200 text-emerald-600 font-mono font-bold px-2 py-1 rounded cursor-pointer transition-colors"
                    >
                      PDF
                    </button>
                  )}
                  {onDeleteBook && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm(`Tem certeza de que deseja excluir o livro "${b.title}" e todas as suas anotações?`)) {
                          onDeleteBook(b.id);
                        }
                      }}
                      className="text-neutral-400 hover:text-rose-600 hover:bg-rose-50 p-1 rounded-lg border border-transparent hover:border-rose-100/70 transition-colors cursor-pointer"
                      title="Excluir Livro"
                    >
                      <Trash className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="clay-card p-16 text-center text-neutral-500 space-y-4 max-w-lg mx-auto bg-white">
          <BookOpen className="h-16 w-16 mx-auto text-neutral-200" />
          <div>
            <h3 className="font-serif text-lg font-semibold text-charcoal-900">Nenhum livro condizente com os filtros</h3>
            <p className="text-sm text-neutral-400 mt-1">Refine seus filtros de busca ou crie uma nova entrada literária.</p>
          </div>
          <button
            id="lib-btn-add-empty"
            onClick={() => setShowAddModal(true)}
            className="bg-gold hover:bg-amber-600 text-charcoal-900 text-xs font-semibold px-4 py-2.5 rounded-lg cursor-pointer"
          >
            Cadastrar Livro Agora
          </button>
        </div>
      )}

      {/* Dynamic Add Book Wizard Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-2xl w-full border border-neutral-200 overflow-hidden shadow-2xl animate-fade-in my-8 max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 bg-charcoal-900 text-white flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                <FolderPlus className="h-5 w-5 text-gold" />
                <h2 className="serif-title text-lg font-semibold">Novo Livro na Memória</h2>
              </div>
              <button 
                id="lib-modal-close"
                onClick={() => setShowAddModal(false)}
                className="text-neutral-400 hover:text-white transition-all cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-6 overflow-y-auto space-y-6 flex-1 text-left">
              {/* Core Bibliographic Attributes */}
              <div className="space-y-4">
                <h3 className="text-xs font-mono font-bold text-neutral-400 uppercase tracking-wider pb-1 border-b border-neutral-100">Ficha Catalográfica</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-neutral-700">Título do Livro *</label>
                    <input
                      id="form-book-title"
                      type="text"
                      required
                      placeholder="Ex: Hábitos Atômicos"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full clay-input text-xs font-medium"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-neutral-700">Autor / Escritor *</label>
                    <input
                      id="form-book-author"
                      type="text"
                      required
                      placeholder="Ex: James Clear"
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      className="w-full clay-input text-xs font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-neutral-700">Editora</label>
                    <input
                      id="form-book-pub"
                      type="text"
                      placeholder="Ex: Sextante"
                      value={publisher}
                      onChange={(e) => setPublisher(e.target.value)}
                      className="w-full clay-input text-xs font-medium"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-neutral-700">Ano</label>
                    <input
                      id="form-book-year"
                      type="text"
                      placeholder="Ex: 2019"
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                      className="w-full clay-input text-xs font-medium"
                    />
                  </div>
                  <div className="grid-cols-1 space-y-1 col-span-2">
                    <label className="text-xs font-semibold text-neutral-700">Idioma</label>
                    <input
                      id="form-book-lang"
                      type="text"
                      placeholder="Português"
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="w-full clay-input text-xs font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-neutral-700">Categoria Principal</label>
                    <select
                      id="form-book-cat"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full clay-input text-xs font-medium outline-none"
                    >
                      {CATEGORY_SUGGESTIONS.map((cat2) => (
                        <option key={cat2} value={cat2}>{cat2}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-neutral-700">Status Atual</label>
                    <select
                      id="form-book-status"
                      value={status}
                      onChange={(e) => setStatus(e.target.value as BookStatus)}
                      className="w-full clay-input text-xs font-medium outline-none"
                    >
                      <option value="Quero ler">Quero ler</option>
                      <option value="Lendo">Lendo</option>
                      <option value="Pausado">Pausado</option>
                      <option value="Finalizado">Finalizado</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-neutral-700">Formato / Tipo</label>
                    <select
                      id="form-book-type"
                      value={type}
                      onChange={(e) => setType(e.target.value as BookType)}
                      className="w-full clay-input text-xs font-medium outline-none"
                    >
                      <option value="Físico">Físico</option>
                      <option value="PDF">Arquivo PDF</option>
                      <option value="Audiobook">Audiobook</option>
                      <option value="Print/Imagem">Print / Imagem</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-neutral-700">Página Atual</label>
                    <input
                      id="form-book-current-page"
                      type="number"
                      min="0"
                      value={progressCurrent}
                      onChange={(e) => setProgressCurrent(Number(e.target.value))}
                      className="w-full clay-input text-xs font-medium"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-neutral-700">Total de Páginas</label>
                    <input
                      id="form-book-total-page"
                      type="number"
                      min="1"
                      value={progressTotal}
                      onChange={(e) => setProgressTotal(Number(e.target.value))}
                      className="w-full clay-input text-xs font-medium"
                    />
                  </div>
                </div>
              </div>

              {/* Intellectual & Spiritual Intention before Reading */}
              <div className="space-y-4">
                <div className="flex items-center gap-1.5 pb-1 border-b border-neutral-100">
                  <Heart className="h-4 w-4 text-rose-500 fill-rose-500" />
                  <h3 className="text-xs font-mono font-bold text-neutral-400 uppercase tracking-wider">Intenção & Compromisso (Obrigatório / IA Grounding)</h3>
                </div>
                
                <p className="text-[11px] text-neutral-500 italic">O Livro Vivo necessita do seu propósito para guiar a IA na geração de analogias de aplicação prática voltadas às suas metas pessoais.</p>

                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-neutral-700">Tema Principal que este livro aborda</label>
                    <input
                      id="form-book-intent-theme"
                      type="text"
                      placeholder="Ex: Teoria de Sistemas, Filosofia Estoica, Design Gráfico ou Liderança de Equipes"
                      value={intentionPrimary}
                      onChange={(e) => setIntentionPrimary(e.target.value)}
                      className="w-full clay-input text-xs font-medium"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-neutral-700">Motivo principal pelo qual você está lendo isso</label>
                    <textarea
                      id="form-book-intent-reason"
                      rows={2}
                      placeholder="Ex: Integrar princípios práticos de produtividade e consistência na minha rotina de trabalho diária."
                      value={intentionReason}
                      onChange={(e) => setIntentionReason(e.target.value)}
                      className="w-full resize-none clay-input text-xs font-medium"
                    ></textarea>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-neutral-700">O que você espera aprender / colocar em prática ao final?</label>
                    <textarea
                      id="form-book-intent-exp"
                      rows={2}
                      placeholder="Ex: Aplicar frameworks de foco profundo para concluir novos projetos estruturados com consistência socrática."
                      value={intentionExpectation}
                      onChange={(e) => setIntentionExpectation(e.target.value)}
                      className="w-full resize-none clay-input text-xs font-medium"
                    ></textarea>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-neutral-100 shrink-0">
                <button
                  id="form-book-cancel"
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-neutral-200 hover:bg-neutral-50 rounded-lg text-xs font-semibold cursor-pointer text-neutral-600"
                >
                  Cancelar
                </button>
                <button
                  id="form-book-submit"
                  type="submit"
                  className="px-4 py-2 bg-charcoal-900 hover:bg-neutral-800 rounded-lg text-xs font-semibold text-white cursor-pointer"
                >
                  Salvar Livro
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
