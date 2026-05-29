/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Book } from "../types";
import { 
  ArrowLeft, Search, Bookmark, ChevronLeft, ChevronRight, Highlighter, 
  Sparkles, MessageSquare, ListMusic, CheckCircle, Lightbulb, Share2
} from "lucide-react";

interface PDFReaderViewProps {
  book: Book;
  onNavigate: (screen: string, entityId?: string) => void;
  onSendHighlightToAI: (text: string, page: number, chapter: string, color: string) => void;
}

interface Highlight {
  id: string;
  text: string;
  page: number;
  color: string;
  comment?: string;
  chapter: string;
}

// Preloaded mock PDF chapters and content matching books
const PDF_CONTENT_SERIES: Record<string, { page: number; chapter: string; text: string }[]> = {
  "1": [
    {
      page: 1,
      chapter: "Prefácio: A Grande Arquitetura das Decisões",
      text: "A excelência em tomada de decisão e liderança não depende do acaso. Pessoas de alto desempenho criam métodos invisíveis que regulam seu tempo de trabalho, foco contínuo e desenvolvimento intelectual de forma equilibrada. Suas grandes escolhas e discernimentos sob pressão não derivam de meras inspirações momentâneas, mas sim da estrutura reflexiva de hábitos adquiridos na disciplina dos seus estudos diários."
    },
    {
      page: 2,
      chapter: "Capítulo 1: O Poder transformador dos Detalhes",
      text: "Se você puder melhorar exatamente um por cento nos seus hábitos diários, nas suas metodologias de focar ou na clareza didática com as pessoas ao seu redor toda semana, ao final de doze meses você terá mudado completamente o seu impacto pessoal. O segredo cardinal reside nos sistemas de treino: as micro-ações estruturadas dão suporte à excelência técnica, enquanto a dispersão sem meta aniquila até a mente mais virtuosa."
    },
    {
      page: 3,
      chapter: "Capítulo 2: Votos de Identidade e Integridade",
      text: "Cada micro-ação é um voto no tipo de pensador e profissional que você deseja consolidar. Quando o dia amanhece e você se recusa a ignorar o cansaço para reler o material de alta complexidade ou focar no seu propósito, você está votando no seu caráter e no seu legado de serviço público. É um sacrifício compassivo secreto em que o palco acadêmico e a consagração profissional se encontram."
    }
  ],
  "2": [
    {
      page: 150,
      chapter: "Capítulo 7: O Motor Invisível da Excelência de Liderança",
      text: "Líderes inspiradores não sustentam seu impacto através de aparências ou palanques efêmeros. A rotina invisível, a fidelidade monástica de ensinar e mentorar pessoas em ambientes de alto estresse e a humildade de debater soluções inovadoras com a equipe são os motores eternos do legado sustentável. O líder real serve ao seu propósito com integridade e dedicação silenciosa."
    },
    {
      page: 151,
      chapter: "Capítulo 7: Mentorando com Sabedoria e Valores",
      text: "O ato de estudar e mentorar é uma consagração de dedicação vocacional e paciência intelectual. Treinar novas competências críticas não é apenas transferir instruções operacionais ou conceituais; é cultivar a prudência e a resiliência no momento de surpresas intelectuais inesperadas. Aqueles que são forjados nesse rigor compassivo e técnico perpetuam um legado eterno de excelência dedicada."
    }
  ]
};

const COLOR_MAP: Record<string, { label: string; bg: string; border: string; text: string; lightbg: string }> = {
  "Amarelo": { label: "Ideia Importante", bg: "bg-amber-400", border: "border-amber-400", text: "text-amber-900", lightbg: "bg-amber-100" },
  "Verde": { label: "Aplicação Prática", bg: "bg-emerald-500", border: "border-emerald-500", text: "text-emerald-900", lightbg: "bg-emerald-100" },
  "Azul": { label: "Conceito Técnico", bg: "bg-blue-500", border: "border-blue-500", text: "text-blue-900", lightbg: "bg-blue-100" },
  "Vermelho": { label: "Alerta / Frase Forte", bg: "bg-rose-500", border: "border-rose-500", text: "text-rose-900", lightbg: "bg-rose-100" },
  "Roxo": { label: "Frase para Imagem", bg: "bg-purple-500", border: "border-purple-500", text: "text-purple-900", lightbg: "bg-purple-100" },
  "Cinza": { label: "Dúvida / Revisar", bg: "bg-neutral-400", border: "border-neutral-400", text: "text-neutral-900", lightbg: "bg-neutral-100" }
};

export default function PDFReaderView({ book, onNavigate, onSendHighlightToAI }: PDFReaderViewProps) {
  // Take preloaded book content or use generic content matching the book name
  const docPages = PDF_CONTENT_SERIES[book.id] || [
    {
      page: 1,
      chapter: "Manual e Diretrizes Gerais",
      text: `Bem-vindo ao material de PDF interativo do livro '${book.title}'. Esta seção simula o leitor interno inteligente do Livro Vivo. Você pode clicar e arrastar com seu mouse para selecionar trechos profundos do texto aqui exposto. Faça marcações usando as 6 cores personalizadas da metodologia do appleta e clique em 'Enviar para IA' para processar a nota em instantes!`
    }
  ];

  const [searchQuery, setSearchQuery] = useState("");
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [selectedText, setSelectedText] = useState("");
  const [selectionRange, setSelectionRange] = useState<{ start: number; end: number } | null>(null);
  const [showHighlightMenu, setShowHighlightMenu] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [commentInput, setCommentInput] = useState("");
  const [activeHighlightId, setActiveHighlightId] = useState<string | null>(null);

  const currentPageData = docPages[activePageIndex] || docPages[0];

  // Mouse capture selection
  const handleTextSelection = (e: React.MouseEvent<HTMLDivElement>) => {
    const sel = window.getSelection();
    if (sel && sel.toString().trim().length > 3) {
      const text = sel.toString().trim();
      setSelectedText(text);

      // Determine cursor position to popup highlight menu
      const rect = e.currentTarget.getBoundingClientRect();
      const relativeTop = e.clientY - rect.top;
      const relativeLeft = e.clientX - rect.left;
      
      setMenuPosition({
        top: Math.max(10, relativeTop - 50),
        left: Math.max(10, Math.min(rect.width - 250, relativeLeft - 100))
      });
      setShowHighlightMenu(true);
    } else {
      setShowHighlightMenu(false);
    }
  };

  const handleApplyHighlight = (color: string) => {
    if (!selectedText) return;
    const newHL: Highlight = {
      id: "hl_" + Date.now(),
      text: selectedText,
      page: currentPageData.page,
      color: color,
      chapter: currentPageData.chapter
    };
    
    setHighlights([newHL, ...highlights]);
    setShowHighlightMenu(false);
    
    // Clear browser selection
    const sel = window.getSelection();
    if (sel) sel.removeAllRanges();
    setSelectedText("");
  };

  const handleAddComment = (id: string) => {
    setHighlights(highlights.map(hl => {
      if (hl.id === id) {
        return { ...hl, comment: commentInput };
      }
      return hl;
    }));
    setCommentInput("");
    setActiveHighlightId(null);
  };

  const handleSendToAIHandler = (hl: Highlight) => {
    onSendHighlightToAI(hl.text, hl.page, hl.chapter, hl.color);
  };

  return (
    <div className="space-y-6 animate-fade-in text-left">
      {/* Top action header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 border border-neutral-200 rounded-lg">
        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate("book-details", book.id)}
            className="p-1.5 hover:bg-neutral-100 rounded-md text-neutral-600 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="serif-title text-xl font-bold text-charcoal-900 leading-tight">Leitor de Mídia PDF</h1>
            <p className="text-xs text-neutral-400 mt-0.5">Livro: <strong>{book.title}</strong></p>
          </div>
        </div>

        <div className="flex gap-2 items-center">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-neutral-400" />
            <input
              type="text"
              placeholder="Buscar termo no livro..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 text-xs clay-input font-medium w-48"
            />
          </div>
          <span className="text-xs bg-neutral-100 text-neutral-500 px-3 py-1.5 rounded-lg font-mono font-semibold">
            Pág. {currentPageData.page}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side: Mock Interactive PDF canvas viewport */}
        <div className="lg:col-span-2 space-y-4">
          <div className="clay-card bg-neutral-800 text-neutral-200 p-8 min-h-[500px] relative rounded-xl flex flex-col justify-between shadow-inner">
            {/* Header watermarks */}
            <div className="flex justify-between items-center text-[10px] font-mono opacity-50 border-b border-neutral-700/50 pb-3">
              <span>ESTÚDIO CIENTÍFICO: {book.title.toUpperCase()}</span>
              <span>ANÁLISE E ESTUDO COM IA</span>
            </div>

            {/* Simulated Page Content */}
            <div className="relative flex-1 py-8 flex items-center justify-center">
              {/* Highlight selection floating overlay */}
              {showHighlightMenu && (
                <div 
                  className="absolute bg-white text-charcoal-900 border border-neutral-200 shadow-xl rounded-lg p-3 z-30 flex flex-col gap-2 font-sans w-56 animate-fade-in"
                  style={{ top: menuPosition.top, left: menuPosition.left }}
                >
                  <span className="text-[9px] font-mono text-neutral-400 uppercase font-bold">Marcar Destaque por Cor:</span>
                  <div className="grid grid-cols-6 gap-1 w-full">
                    {Object.keys(COLOR_MAP).map((colName) => {
                      const colMap = COLOR_MAP[colName];
                      return (
                        <button
                          key={colName}
                          onClick={() => handleApplyHighlight(colName)}
                          className={`w-6 h-6 rounded-full ${colMap.bg} hover:scale-110 active:scale-95 transition-all cursor-pointer`}
                          title={`${colName}: ${colMap.label}`}
                        ></button>
                      );
                    })}
                  </div>
                  <div className="border-t border-neutral-100 pt-2 flex items-center justify-between">
                    <span className="text-[10px] font-mono text-neutral-400">Metodologia Livro Vivo</span>
                  </div>
                </div>
              )}

              {/* Text Page viewport */}
              <div 
                className="max-w-xl text-neutral-200 text-base leading-relaxed tracking-wide select-text cursor-text text-justify font-serif"
                onMouseUp={handleTextSelection}
              >
                <div className="text-sm font-mono text-gold mb-3 antialiased">{currentPageData.chapter}</div>
                <p>
                  {currentPageData.text}
                </p>
                <p className="mt-4 text-neutral-400 text-sm">
                  {book.title} — Página {currentPageData.page}. Documento autorizado para arquivamento intelectual sob a ótica da inteligência de estudo secundária.
                </p>
              </div>
            </div>

            {/* Bottom control arrows */}
            <div className="flex justify-between items-center pt-4 border-t border-neutral-700/50 text-xs text-neutral-400 mt-auto">
              <button
                disabled={activePageIndex === 0}
                onClick={() => setActivePageIndex(activePageIndex - 1)}
                className="flex items-center gap-1 hover:text-white disabled:opacity-30 transition-all cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" /> Anterior
              </button>
              <span className="font-mono">Página {activePageIndex + 1} de {docPages.length}</span>
              <button
                disabled={activePageIndex === docPages.length - 1}
                onClick={() => setActivePageIndex(activePageIndex + 1)}
                className="flex items-center gap-1 hover:text-white disabled:opacity-30 transition-all cursor-pointer"
              >
                Próxima <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Color Meaning Guide Bar */}
          <div className="clay-card p-4 bg-white grid grid-cols-3 sm:grid-cols-6 gap-2 shrink-0">
            {Object.keys(COLOR_MAP).map((cKey) => {
              const cM = COLOR_MAP[cKey];
              return (
                <div key={cKey} className="flex flex-col items-center p-2 rounded-lg bg-neutral-50 border border-neutral-100/70">
                  <span className={`w-3.5 h-3.5 rounded-full ${cM.bg} mb-1 border`}></span>
                  <span className="text-[9px] font-mono text-neutral-500 text-center font-bold">{cKey}</span>
                  <span className="text-[8px] text-neutral-400 text-center font-medium leading-none mt-0.5">{cM.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Side Pane: Book Highlights and Send to OCR Trigger */}
        <div className="space-y-4">
          <div className="clay-card p-5 bg-white space-y-4">
            <h3 className="serif-title text-base font-bold text-neutral-800">Destaques Criados ({highlights.length})</h3>
            <p className="text-[10px] text-neutral-400 italic">Clique e selecione frases no PDF para popularem este painel de recortes acadêmicos.</p>

            {highlights.length > 0 ? (
              <div className="space-y-4 max-h-[400px] overflow-y-auto pr-1">
                {highlights.map((hl) => {
                  const colorDetails = COLOR_MAP[hl.color] || COLOR_MAP["Amarelo"];
                  return (
                    <div 
                      key={hl.id} 
                      className={`p-4 rounded-xl border border-neutral-200/50 ${colorDetails.lightbg} space-y-2 text-xs text-left relative group`}
                    >
                      <div className="flex justify-between items-center text-[9px] font-mono text-neutral-500">
                        <span className="font-bold">CORDÃO {hl.color.toUpperCase()} - Pag {hl.page}</span>
                        <div className="flex gap-1">
                          <button
                            onClick={() => handleSendToAIHandler(hl)}
                            title="Enviar destaque para Inteligência explicar o contexto"
                            className="text-emerald-700 hover:text-emerald-900 font-bold bg-white/70 px-1.5 py-0.5 rounded flex items-center gap-0.5"
                          >
                            <Sparkles className="h-2.5 w-2.5" /> Enviar para IA
                          </button>
                        </div>
                      </div>

                      <p className="text-neutral-800 font-serif italic text-[11px] leading-relaxed">
                        “{hl.text}”
                      </p>

                      {hl.comment ? (
                        <div className="bg-white/80 p-2.5 rounded border border-neutral-200/60 text-[10px]">
                          <strong className="text-charcoal-900 block font-mono">Minha Nota:</strong>
                          <span className="text-neutral-700">{hl.comment}</span>
                        </div>
                      ) : (
                        activeHighlightId === hl.id ? (
                          <div className="space-y-1 pt-1">
                            <input
                              type="text"
                              placeholder="Adicionar nota pessoal..."
                              value={commentInput}
                              onChange={(e) => setCommentInput(e.target.value)}
                              className="w-full p-1 text-[10px] clay-input"
                            />
                            <div className="flex gap-2 justify-end">
                              <button
                                onClick={() => setActiveHighlightId(null)}
                                className="text-[8px] text-neutral-500 hover:underline"
                              >
                                Cancelar
                              </button>
                              <button
                                onClick={() => handleAddComment(hl.id)}
                                className="text-[8px] text-charcoal-950 font-semibold hover:underline"
                              >
                                Confirmar
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setActiveHighlightId(hl.id);
                              setCommentInput("");
                            }}
                            className="text-[9px] text-neutral-500 hover:text-neutral-700 underline font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <MessageSquare className="h-3 w-3" /> Fazer Comentário de Margem
                          </button>
                        )
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-10 text-center text-neutral-400 space-y-2 border border-dashed border-neutral-200 rounded-lg">
                <Highlighter className="h-8 w-8 mx-auto text-neutral-300" />
                <p className="text-xs">Nenhum destaque destacado nesta sessão.</p>
              </div>
            )}
          </div>

          <div className="clay-card p-5 bg-charcoal-900 text-neutral-100 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4.5 w-4.5 text-gold animate-pulse" />
              <h4 className="serif-title text-sm font-bold text-white">Conselho de Estudo</h4>
            </div>
            <p className="text-[11px] text-neutral-300 leading-relaxed text-justify">
              O leitor do PDF permite arquivar o conhecimento em canais. Ao destacar algo com a cor <strong className="text-purple-400">Roxa</strong>, a IA entende automaticamente que seu objetivo principal com aquele trecho é virar um card visual de frases inspiradoras para compartilhar no Instagram ou de wallpaper científico.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
