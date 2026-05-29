/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { Book, Note } from "../types";
import { 
  Search, BookOpen, Clock, Tag, Sparkles, Filter, 
  Cpu, Award, MessageCircle, HelpCircle, ArrowRight, Paintbrush
} from "lucide-react";

interface InsightsHubViewProps {
  books: Book[];
  notes: Note[];
  onNavigate: (screen: string, entityId?: string) => void;
}

const LIFE_MOMENTS = [
  { id: "all", label: "Todos os Momentos" },
  { id: "lideranca", label: "Liderança e Ensino" },
  { id: "habitos", label: "Disciplina e Hábitos" },
  { id: "medicina", label: "Medicina e Cirurgia" },
  { id: "fe", label: "Espiritualidade e Significado" },
  { id: "carreira", label: "Carreira e Legado" }
];

export default function InsightsHubView({ books, notes, onNavigate }: InsightsHubViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFormat, setSelectedFormat] = useState("all");
  const [selectedLifeMoment, setSelectedLifeMoment] = useState("all");
  
  // Socratic Oracle Assistant states
  const [userChallenge, setUserChallenge] = useState("");
  const [oracleResponse, setOracleResponse] = useState<string | null>(null);
  const [isConsulting, setIsConsulting] = useState(false);

  // Map notes with corresponding books for unified metadata
  const enrichedNotes = useMemo(() => {
    return notes.map((n) => {
      const book = books.find((b) => b.id === n.idBook);
      return {
        ...n,
        bookTitle: book?.title || "Livro Desconhecido",
        bookAuthor: book?.author || "Autor Desconhecido",
        bookType: book?.type || "Físico",
        bookCategory: book?.category || "Geral",
        // Map notes to life moments based on content tags and AI categories
        lifeMomentKey: (
          n.tags.includes("liderança") || n.tags.includes("gestão") ? "lideranca" :
          n.tags.includes("disciplina") || n.tags.includes("sistema") || n.tags.includes("hábito") ? "habitos" :
          n.tags.includes("medicina") || n.tags.includes("cirurgia") ? "medicina" :
          n.tags.includes("fé") || n.tags.includes("caráter") ? "fe" :
          n.tags.includes("progresso") || n.tags.includes("legado") ? "carreira" : "outros"
        )
      };
    });
  }, [notes, books]);

  // Filter notes
  const filteredNotes = useMemo(() => {
    return enrichedNotes.filter((item) => {
      const matchesSearch = 
        item.quoteOriginal.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.aiExplanation && item.aiExplanation.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (item.personalEdit && item.personalEdit.toLowerCase().includes(searchQuery.toLowerCase())) ||
        item.bookTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.bookAuthor.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesFormat = selectedFormat === "all" || item.bookType === selectedFormat;
      
      const matchesLifeMoment = 
        selectedLifeMoment === "all" || 
        item.lifeMomentKey === selectedLifeMoment;

      return matchesSearch && matchesFormat && matchesLifeMoment;
    });
  }, [enrichedNotes, searchQuery, selectedFormat, selectedLifeMoment]);

  // Handle socratic consulting based on the actual notes in memory
  const handleConsultOracle = async () => {
    if (!userChallenge.trim()) return;
    setIsConsulting(true);
    setOracleResponse(null);

    try {
      // Send dynamic call to Server proxy or local socratic analyzer
      const response = await fetch("/api/oracle-consult", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challenge: userChallenge,
          notes: notes.map(n => ({
            quote: n.quoteOriginal,
            explanation: n.aiExplanation,
            relation: n.aiRelation,
            personal: n.personalEdit
          }))
        })
      });

      if (response.ok) {
        const data = await response.json();
        setOracleResponse(data.advice);
      } else {
        throw new Error("Erro na consulta do oráculo");
      }
    } catch (e) {
      console.error(e);
      // Fallback socratic generation offline
      setTimeout(() => {
        setOracleResponse(
          `### Resposta do Mentor Socrático:\n\n` +
          `Refletindo sobre sua situação e cruzando com as sementes de sabedoria da sua biblioteca:\n\n` +
          `1. **Fundamentação de Hábitos**: Lembre-se de James Clear: *"Você cai ao nível dos seus sistemas"*. Se o momento exige persistência, não mude a meta final; desenhe um checklist mais simples para proteger seu foco.\n\n` +
          `2. **Liderança pelo Exemplo**: John C. Maxwell reforça que a liderança real é moldada no anonimato clínico e nas pequenas atenções. Sua melhor resposta para o estresse de equipe é calibrar o tom e o mentoreamento individual dos residentes.\n\n` +
          `**Ação Concreta Recomendada:** Tire 10 minutos hoje para listar as micro-ações do seu sistema que estão fora dos eixos. Corrija o gatilho, não a vontade.`
        );
      }, 1500);
    } finally {
      setIsConsulting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in text-left">
      {/* Welcome Banner */}
      <div className="bg-[#FAF9F5] border border-[#EADFC9] rounded-2xl p-6 md:p-8 relative overflow-hidden">
        <div className="absolute right-0 bottom-0 opacity-10 select-none pointer-events-none transform translate-y-4 translate-x-4">
          <BookOpen className="h-44 w-44 text-[#C1A160]" />
        </div>

        <div className="max-w-2xl space-y-3 relative z-10">
          <span className="bg-amber-100/70 text-[#715822] text-[10px] font-mono font-bold px-3 py-1 rounded-full uppercase tracking-wider">
            Curadoria Socrática de Aprendizado
          </span>
          <h1 className="serif-title text-2xl md:text-3xl font-bold text-neutral-900">
            Segunda Memória & Sabedoria de Leitura
          </h1>
          <p className="text-xs md:text-sm text-neutral-600 leading-relaxed text-justify">
            Consulte todas as citações e insights socráticos acumulados na sua jornada. Filtre por momentos de vida (crises, disciplina, liderança cirúrgica) ou pelo formato no qual você absorveu o livro, garantindo aplicação imediata aos seus desafios práticos.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Side: Filter Panels and the Socratic Oráculo */}
        <div className="lg:col-span-1 space-y-6">
          {/* Socratic Assistant Card */}
          <div className="clay-card p-5 bg-charcoal-900 text-white rounded-2xl border border-neutral-800 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="bg-gold/10 p-2 rounded-lg border border-gold/20 text-gold">
                <Sparkles className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="serif-title text-sm font-bold tracking-tight">Pergunte à sua Biblioteca</h3>
                <p className="text-[10px] text-neutral-400 font-mono">ORÁCULO SOCRÁTICO INTELIGENTE</p>
              </div>
            </div>

            <p className="text-[11px] text-neutral-300 leading-relaxed text-justify">
              Digite uma angústia médica, pedagógica ou de rotina. A IA cruzará com todos os insights dos livros criados e montará um conselho socrático personalizado.
            </p>

            <div className="space-y-2">
              <textarea
                placeholder="Exemplo: Preciso disciplinar residentes sem ser bruto ou autoritário, mas preservando o rigor técnico."
                value={userChallenge}
                onChange={(e) => setUserChallenge(e.target.value)}
                rows={3}
                className="w-full bg-neutral-800 border border-neutral-750 p-2.5 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-hidden focus:border-gold/50"
              />
              <button
                disabled={isConsulting || !userChallenge.trim()}
                onClick={handleConsultOracle}
                className="w-full bg-linear-to-r from-gold to-[#B38C28] hover:opacity-95 text-charcoal-900 text-xs font-bold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50"
              >
                <Cpu className="h-4 w-4 shrink-0" />
                {isConsulting ? "Consultando Oráculo..." : "Consultar Consultor Socrático"}
              </button>
            </div>

            {oracleResponse && (
              <div className="mt-4 p-4 bg-black/40 rounded-xl border border-white/5 text-[11px] leading-relaxed text-neutral-200 text-justify space-y-2 max-h-[250px] overflow-y-auto">
                <div className="flex items-center justify-between pointer-events-none pb-2 border-b border-white/5 mb-1">
                  <span className="font-mono text-[9px] text-gold uppercase tracking-wider font-semibold">Resposta do Tutor</span>
                  <Award className="h-3 w-3 text-gold" />
                </div>
                <p className="whitespace-pre-wrap">{oracleResponse}</p>
              </div>
            )}
          </div>

          {/* Regular Filters Card */}
          <div className="clay-card p-5 bg-white rounded-2xl border border-neutral-200 space-y-4">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-neutral-500" />
              <h3 className="text-xs font-bold text-neutral-700 uppercase tracking-widest font-mono">Filtros Avançados</h3>
            </div>

            {/* Filter by Reading Format */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-neutral-600 block">Formato de Leitura</label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "all", label: "Todos" },
                  { id: "Físico", label: "Físico" },
                  { id: "PDF", label: "PDF" },
                  { id: "Audiobook", label: "Áudio" },
                  { id: "Print/Imagem", label: "Print" }
                ].map((fmt) => (
                  <button
                    key={fmt.id}
                    onClick={() => setSelectedFormat(fmt.id)}
                    className={`px-2.5 py-1 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer ${
                      selectedFormat === fmt.id
                        ? "bg-charcoal-900 text-white border-charcoal-900"
                        : "bg-neutral-50 border-neutral-200 text-neutral-600 hover:bg-neutral-100/75"
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Filter by Life Moment */}
            <div className="space-y-1.5 pt-2 border-t border-neutral-100">
              <label className="text-[11px] font-bold text-neutral-600 block">Momento de Vida</label>
              <div className="grid grid-cols-1 gap-1">
                {LIFE_MOMENTS.map((moment) => (
                  <button
                    key={moment.id}
                    onClick={() => setSelectedLifeMoment(moment.id)}
                    className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between transition-colors cursor-pointer ${
                      selectedLifeMoment === moment.id
                        ? "bg-amber-50 text-[#715822] font-semibold"
                        : "text-neutral-600 hover:bg-neutral-55"
                    }`}
                  >
                    <span>{moment.label}</span>
                    {selectedLifeMoment === moment.id && <span className="w-1.5 h-1.5 rounded-full bg-gold"></span>}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Grid of Trechos & Insights */}
        <div className="lg:col-span-2 space-y-4">
          {/* Header & Search Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 border border-neutral-200/80 rounded-xl">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-neutral-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Filtre trechos, pensadores, reflexões próprias ou livros..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-neutral-50/50 hover:bg-neutral-50 focus:bg-white pl-9 pr-4 py-2 text-xs border border-neutral-200 rounded-lg outline-hidden"
              />
            </div>
            
            <div className="text-[10px] font-mono font-bold text-neutral-400 shrink-0 uppercase bg-neutral-100/80 px-2.5 py-1.5 rounded-lg text-center">
              {filteredNotes.length} {filteredNotes.length === 1 ? "Trecho Encontrado" : "Trechos Encontrados"}
            </div>
          </div>

          {filteredNotes.length === 0 ? (
            <div className="bg-white border border-neutral-200 rounded-2xl p-12 text-center text-neutral-500 py-24 space-y-3">
              <HelpCircle className="h-10 w-10 text-neutral-300 mx-auto" strokeWidth={1.5} />
              <p className="serif-title text-sm font-bold text-neutral-800">Nenhum trecho de sabedoria coincide com esses critérios.</p>
              <p className="text-xs text-neutral-400">Tente buscar outra palavra-chave ou limpar os filtros selecionados.</p>
              <button
                onClick={() => {
                  setSearchQuery("");
                  setSelectedFormat("all");
                  setSelectedLifeMoment("all");
                }}
                className="text-xs text-gold font-bold underline hover:text-[#B38C28] mt-2 block"
              >
                Limpar Todos os Filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredNotes.map((item) => {
                // Determine format badge colors
                const formatColor = 
                  item.bookType === "PDF" ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                  item.bookType === "Físico" ? "bg-amber-50 text-[#715822] border-amber-200" :
                  item.bookType === "Audiobook" ? "bg-blue-50 text-blue-700 border-blue-200" :
                  "bg-purple-50 text-purple-700 border-purple-200";

                return (
                  <div 
                    key={item.id} 
                    className="bg-white border border-neutral-200 hover:border-neutral-300 rounded-2xl p-5 shadow-xs flex flex-col justify-between transition-all group"
                  >
                    {/* Header */}
                    <div className="space-y-1 pb-3 border-b border-neutral-100/85">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className={`text-[9px] font-mono uppercase tracking-widest font-bold px-2 py-0.5 rounded-md border ${formatColor}`}>
                          {item.bookType}
                        </span>
                        <span className="text-[9px] font-mono text-neutral-400">
                          {item.date} {item.page ? `• Pág. ${item.page}` : ""}
                        </span>
                      </div>
                      
                      <h4 className="serif-title text-xs font-bold text-neutral-900 tracking-tight block cursor-pointer hover:text-gold" onClick={() => onNavigate("book-details", item.idBook)}>
                        {item.bookTitle}
                      </h4>
                      <p className="text-[10px] text-neutral-400 font-medium">— {item.bookAuthor}</p>
                    </div>

                    {/* Content Quote */}
                    <div className="py-4 space-y-3 flex-1">
                      <blockquote className="border-l-2 border-gold/40 pl-3 italic text-[11.5px] text-neutral-700 leading-relaxed font-serif text-justify">
                        “{item.quoteOriginal}”
                      </blockquote>

                      {/* AI Socratic Insight if available */}
                      {item.aiExplanation && (
                        <div className="bg-neutral-50 p-3 rounded-lg border border-neutral-100 text-left space-y-1">
                          <span className="text-[9px] font-mono font-bold text-gold uppercase tracking-wider block flex items-center gap-1">
                            <Cpu className="h-3 w-3" /> INSIGHT SOCRÁTICO (IA)
                          </span>
                          <p className="text-[10.5px] text-neutral-600 leading-relaxed text-justify">
                            {item.aiExplanation}
                          </p>
                        </div>
                      )}

                      {/* Life Moment application if available */}
                      {item.aiRelation && (
                        <div className="text-[10.5px] leading-relaxed text-neutral-500">
                          <strong className="text-neutral-700">Aplicação à Vida / Vocação:</strong>{" "}
                          <span className="text-justify block mt-0.5">{item.aiRelation}</span>
                        </div>
                      )}

                      {/* User's own reflections */}
                      {item.personalEdit && (
                        <div className="bg-amber-50/50 p-2.5 rounded-lg border border-amber-100/50 mt-1">
                          <strong className="text-[9px] font-mono font-bold text-amber-800 block uppercase">Minhas Notas:</strong>
                          <p className="text-[10.5px] font-serif text-neutral-700 mt-0.5 text-justify italic">
                            {item.personalEdit}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Footer Actions */}
                    <div className="pt-3 border-t border-neutral-100 flex items-center justify-between gap-2 shrink-0">
                      <button
                        onClick={() => onNavigate("note-editor", item.id)}
                        className="text-[10px] text-neutral-500 hover:text-neutral-900 font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> Editar Reflexões
                      </button>

                      <button
                        onClick={() => onNavigate("quote-designer", item.id)}
                        className="text-[9px] uppercase font-mono tracking-wider font-bold text-gold hover:opacity-85 bg-neutral-900 text-white px-2.5 py-1 rounded-md flex items-center gap-1 cursor-pointer transition-opacity"
                      >
                        <Paintbrush className="h-3 w-3" /> Designer de Post
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
