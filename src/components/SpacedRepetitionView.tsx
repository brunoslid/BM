/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { SpacedReview, Note, Book } from "../types";
import { 
  Sparkles, RotateCw, CheckCircle, Clock, Calendar, ArrowUpRight, 
  HelpCircle, MessageSquare, BookMarked, ArrowRight, ShieldCheck, Star 
} from "lucide-react";
import confetti from "canvas-confetti";

interface SpacedRepetitionViewProps {
  reviews: SpacedReview[];
  notes: Note[];
  books: Book[];
  onLogReview: (reviewId: string, diaryResponse: string, difficultyLevel: number) => void;
  onNavigate: (screen: string, entityId?: string) => void;
}

export default function SpacedRepetitionView({ 
  reviews, notes, books, onLogReview, onNavigate 
}: SpacedRepetitionViewProps) {
  const [activeReviewIndex, setActiveReviewIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [diaryResponse, setDiaryResponse] = useState("");
  const [difficultyLevel, setDifficultyLevel] = useState(3); // 1-5 scale default 3

  // Core filter of reviews pending today
  const today = new Date();
  const pendingReviews = reviews.filter((r) => {
    const nextDate = new Date(r.nextReviewDate);
    // Include if past or exact match
    return nextDate <= today || r.history.length === 0;
  });

  const activeReview = pendingReviews[activeReviewIndex];
  const activeNote = activeReview ? notes.find((n) => n.id === activeReview.noteId) : null;
  const activeBook = activeNote ? books.find((b) => b.id === activeNote.idBook) : null;

  const handleFlipCard = () => {
    setIsFlipped(!isFlipped);
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReview) return;
    
    onLogReview(activeReview.id, diaryResponse, difficultyLevel);
    
    setDiaryResponse("");
    setIsFlipped(false);
    setDifficultyLevel(3);
    
    // Throw confetti on checking card off
    confetti({
      particleCount: 20,
      spread: 50,
      origin: { y: 0.7 }
    });

    if (activeReviewIndex >= pendingReviews.length - 1) {
      setActiveReviewIndex(0);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in text-left max-w-3xl mx-auto">
      <div>
        <h1 className="serif-title text-2xl md:text-3xl font-semibold text-charcoal-900">Revisão Espaçada & Diário</h1>
        <p className="text-sm text-neutral-500 mt-1">Impeça a curva de esquecimento consolidando lições críticas.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Side: Pending counts and Intervals tutorial */}
        <div className="space-y-4 lg:col-span-1">
          <div className="clay-card p-5 bg-white space-y-4">
            <h3 className="serif-title text-base font-bold text-neutral-800 pb-1.5 border-b">Estatísticas</h3>
            <div className="flex justify-between text-xs text-neutral-500">
              <span>Agendados Hoje</span>
              <span className="font-bold text-rose-600">{pendingReviews.length} Cards</span>
            </div>
            <div className="flex justify-between text-xs text-neutral-500">
              <span>Anotações Totais</span>
              <span className="font-bold">{notes.length} Fichamentos</span>
            </div>
          </div>

          <div className="clay-card p-5 bg-charcoal-900 text-neutral-200 space-y-3">
            <div className="flex items-center gap-1.5 text-xs text-gold font-mono uppercase font-bold">
              <Clock className="h-4 w-4" /> Ciclo de Memorização
            </div>
            <p className="text-[11px] leading-relaxed text-neutral-300">
              O Livro Vivo programa alarmes nos seguintes ciclos intervalados automáticos:
            </p>
            <ul className="text-[10px] space-y-1 text-neutral-400 font-mono">
              <li>• 1º Ciclo: Revisar após 1 dia</li>
              <li>• 2º Ciclo: Revisar após 7 dias</li>
              <li>• 3º Ciclo: Revisar após 30 dias</li>
              <li>• 4º Ciclo: Revisar após 90 dias</li>
              <li>• 5º Ciclo: Revisar após 180 dias</li>
            </ul>
          </div>
        </div>

        {/* Right Side: Repetition interactive card viewport */}
        <div className="md:col-span-2 space-y-6">
          {activeReview && activeNote ? (
            <div className="space-y-4">
              <div className="flex justify-between items-center bg-white px-4 py-2 border rounded-lg text-xs font-mono">
                <span>CARD EM REVISÃO: {activeReviewIndex + 1} de {pendingReviews.length}</span>
                <span className="text-neutral-400">Origem: <strong>{activeBook?.title}</strong></span>
              </div>

              {/* Repetition Flip Card Box container */}
              <div 
                id="spaced-flashcard-box"
                onClick={handleFlipCard}
                className={`clay-card min-h-[300px] p-8 flex flex-col justify-between cursor-pointer transition-all duration-300 relative select-none ${
                  isFlipped 
                    ? "bg-linear-to-b from-alabaster-50 to-white border-gold/40 hover:shadow-lg" 
                    : "bg-charcoal-900 text-white border-neutral-850 hover:bg-neutral-850"
                }`}
              >
                {!isFlipped ? (
                  /* Front of Flashcard */
                  <div className="flex flex-col justify-between h-56">
                    <div className="space-y-4">
                      <div className="flex items-center gap-1 text-[9px] bg-neutral-800 text-white border border-neutral-700 w-fit px-2 py-0.5 rounded uppercase font-mono font-bold">
                        <RotateCw className="h-2.5 w-2.5" /> Frente do Flashcard
                      </div>
                      
                      <p className="serif-title text-lg italic text-center font-medium leading-relaxed font-semibold">
                        “{activeNote.quoteOriginal}”
                      </p>
                    </div>

                    <div className="pt-4 border-t border-neutral-800 text-center">
                      <span className="text-[10px] font-mono opacity-50 block">CLIQUE NO CARD PARA EMBOLAR DE COSTAS</span>
                    </div>
                  </div>
                ) : (
                  /* Back of Flashcard revealing AI explanations and relations */
                  <div className="flex flex-col justify-between h-auto space-y-4 text-left">
                    <div className="space-y-3">
                      <div className="flex justify-between items-center gap-2">
                        <span className="text-[9px] bg-gold text-charcoal-900 border border-amber-600 w-fit px-2.5 py-0.5 rounded uppercase font-mono font-bold">
                          Verso do Flashcard (Explicações)
                        </span>
                        
                        <span className="text-[9px] font-mono text-neutral-400">Pág. {activeNote.page}</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-1">
                        <div className="p-3.5 bg-neutral-100 border rounded-lg space-y-1">
                          <strong className="text-gold uppercase font-mono text-[9px] block">Contexto Filosófico</strong>
                          <p className="text-neutral-600 leading-relaxed text-justify">{activeNote.aiContext || "Explicação conceitual de profundidade."}</p>
                        </div>

                        <div className="p-3.5 bg-emerald-50 border border-emerald-100 rounded-lg space-y-1">
                          <strong className="text-emerald-700 uppercase font-mono text-[9px] block">Relação Prática & Legado</strong>
                          <p className="text-neutral-600 leading-relaxed text-justify">{activeNote.aiRelation || "Aplicação para medicina, estudos e rotina."}</p>
                        </div>
                      </div>

                      {activeNote.personalEdit && (
                        <div className="bg-amber-50/20 p-3 rounded border border-amber-100 text-xs">
                          <strong className="text-neutral-500 font-mono text-[9px] block">Minha Reflexão Original</strong>
                          <p className="text-neutral-700 italic mt-0.5">“{activeNote.personalEdit}”</p>
                        </div>
                      )}
                    </div>

                    <div className="pt-2 text-center text-[10px] font-mono text-neutral-400">
                      CLIQUE NOVAMENTE PARA DEVOLVER À FRENTE
                    </div>
                  </div>
                )}
              </div>

              {/* Spaced rep form and diary response */}
              <form onSubmit={handleSubmitReview} className="clay-card p-6 bg-white space-y-4 text-left">
                <div className="space-y-1">
                  <div className="flex items-center gap-1 font-semibold text-xs text-rose-700 uppercase font-mono">
                    <MessageSquare className="h-4 w-4" /> Diário de Aplicação Ativa (Diferencial)
                  </div>
                  <label className="text-xs font-semibold text-neutral-700 block">Como isso se aplica à sua vida hoje? O que mudou desde que leu?</label>
                  <textarea
                    id="spaced-diary-input"
                    rows={3}
                    required
                    placeholder="Ex: Hoje conversei com dois estudantes e usei o roteiro de Maxwell para consolá-los no laboratório de simulações."
                    value={diaryResponse}
                    onChange={(e) => setDiaryResponse(e.target.value)}
                    className="w-full clay-input text-xs font-serif leading-relaxed"
                  ></textarea>
                </div>

                <div className="flex flex-wrap justify-between items-center gap-4 pt-2">
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-neutral-600 block">Dificuldade de Retenção</span>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((stars) => (
                        <Star
                          key={stars}
                          onClick={() => setDifficultyLevel(stars)}
                          className={`h-4.5 w-4.5 cursor-pointer transition-colors ${
                            stars <= difficultyLevel ? "text-amber-gold fill-amber-gold" : "text-neutral-200"
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <button
                    id="spaced-btn-submit"
                    type="submit"
                    className="bg-charcoal-900 hover:bg-neutral-800 text-white font-bold text-xs px-5 py-2.5 rounded-lg flex items-center gap-1.5 cursor-pointer"
                  >
                    Confirmar Revisão <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="clay-card p-16 text-center text-neutral-500 bg-white space-y-4">
              <CheckCircle className="h-16 w-16 mx-auto text-emerald-500" />
              <div>
                <h3 className="serif-title text-xl font-bold text-charcoal-900">Mente Livre! Sem pendências de revisão hoje.</h3>
                <p className="text-xs text-neutral-400 mt-1 max-w-xs mx-auto">Sua semente de consistência já está operante no seu aprendizado diário e nos seus estudos. Retorne amanhã!</p>
              </div>
              <button
                id="spaced-btn-dashboard"
                onClick={() => onNavigate("dashboard")}
                className="bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-bold px-4 py-2 rounded-lg border cursor-pointer"
              >
                Voltar à Mesa Principal
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
