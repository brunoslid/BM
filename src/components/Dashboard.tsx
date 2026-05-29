/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Book, Note, SpacedReview } from "../types";
import { 
  BookOpen, Sparkles, TrendingUp, History, Lightbulb, Play, ArrowRight, 
  BookMarked, CheckCircle, Award, Target, Flame, Check, HelpCircle, PencilLine, Plus, Star, Cloud
} from "lucide-react";

interface DashboardProps {
  books: Book[];
  notes: Note[];
  reviews: SpacedReview[];
  onNavigate: (screen: string, entityId?: string) => void;
  userName?: string;
}

interface ReflectionLog {
  id: string;
  type: "learn" | "apply" | "change";
  text: string;
  date: string;
}

export default function Dashboard({ books, notes, reviews, onNavigate, userName }: DashboardProps) {
  // Compute Stats
  const booksReading = books.filter((b) => b.status === "Lendo");
  const booksCompleted = books.filter((b) => b.status === "Finalizado");
  const totalNotes = notes.length;
  
  // Reviews counts
  const today = new Date();
  const reviewsPending = reviews.filter((r) => {
    const nextDate = new Date(r.nextReviewDate);
    return nextDate <= today;
  }).length;

  const activeBook = booksReading[0] || books[0];

  // Pick random quote from existing notes
  const featuredNote = notes.length > 0 
    ? notes[Math.floor(Math.random() * notes.length)] 
    : {
        id: "default",
        quoteOriginal: "O conhecimento ganha valor quando transforma outras pessoas e vira ato.",
        aiExplanation: "Aprender não é acumular; é lapidar o caráter para servir com integridade intelectual e virtuoso de hábitos no dia a dia.",
        idBook: "1"
      };

  const currentBookTitle = books.find((b) => b.id === featuredNote.idBook)?.title || "Livro Vivo";
  const displayName = userName ? userName.split(" ")[0].replace("Dr.", "").replace("Dra.", "").trim() : "Leitor";

  // Metas States (Persisted in localStorage)
  const [dailyPagesRead, setDailyPagesRead] = useState<number>(() => {
    return Number(localStorage.getItem("goal_daily_pages_read") || "0");
  });
  const [dailyPagesTarget, setDailyPagesTarget] = useState<number>(() => {
    return Number(localStorage.getItem("goal_daily_pages_target") || "15");
  });
  const [weeklyNotesTarget] = useState<number>(5);
  const [yearlyBooksTarget, setYearlyBooksTarget] = useState<number>(() => {
    return Number(localStorage.getItem("goal_yearly_books_target") || "12");
  });

  // Gamificação States
  const [streakDays, setStreakDays] = useState<number>(() => {
    return Number(localStorage.getItem("streak_reading_days") || "5");
  });
  const [streakClaimedToday, setStreakClaimedToday] = useState<boolean>(() => {
    return localStorage.getItem("streak_claimed_date") === new Date().toISOString().split("T")[0];
  });

  // Memória Pessoal States
  const [reflectionType, setReflectionType] = useState<"learn" | "apply" | "change">("learn");
  const [reflectionText, setReflectionText] = useState("");
  const [reflections, setReflections] = useState<ReflectionLog[]>(() => {
    const saved = localStorage.getItem("user_reflection_logs");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [];
      }
    }
    return [
      {
        id: "ref-1",
        type: "learn",
        text: "Aprendi que micro-ações consistentes moldam nosso sistema invisível de identidade.",
        date: "2026-05-28"
      },
      {
        id: "ref-2",
        type: "apply",
        text: "Apliquei o método de desengatar gatilhos de distração durante meu bloco focado matinal.",
        date: "2026-05-28"
      }
    ];
  });

  // Save targets & streaks
  useEffect(() => {
    localStorage.setItem("goal_daily_pages_read", dailyPagesRead.toString());
  }, [dailyPagesRead]);

  useEffect(() => {
    localStorage.setItem("goal_daily_pages_target", dailyPagesTarget.toString());
  }, [dailyPagesTarget]);

  useEffect(() => {
    localStorage.setItem("goal_yearly_books_target", yearlyBooksTarget.toString());
  }, [yearlyBooksTarget]);

  const handleIncrementPages = () => {
    setDailyPagesRead(prev => prev + 5);
  };

  const handleResetPages = () => {
    setDailyPagesRead(0);
  };

  const handleClaimStreak = () => {
    if (streakClaimedToday) return;
    const newStreak = streakDays + 1;
    setStreakDays(newStreak);
    setStreakClaimedToday(true);
    localStorage.setItem("streak_reading_days", newStreak.toString());
    localStorage.setItem("streak_claimed_date", new Date().toISOString().split("T")[0]);
  };

  // Add Reflection to Memória Pessoal
  const handleAddReflection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reflectionText.trim()) return;

    const newRef: ReflectionLog = {
      id: "ref-" + Date.now(),
      type: reflectionType,
      text: reflectionText.trim(),
      date: new Date().toISOString().split("T")[0]
    };

    const updated = [newRef, ...reflections];
    setReflections(updated);
    localStorage.setItem("user_reflection_logs", JSON.stringify(updated));
    setReflectionText("");
  };

  // Gamification algorithms
  const countReviewsHistory = reviews.reduce((acc, r) => acc + (r.reviewsCount || 0), 0);
  const totalXP = (totalNotes * 150) + (booksCompleted.length * 1000) + (countReviewsHistory * 50) + (dailyPagesRead * 10);
  
  // Levels definition
  let level = 1;
  let levelTitle = "Recruta Socrático";
  let xpNeededForNext = 1000;
  let currentLevelProgress = totalXP;

  if (totalXP >= 5000) {
    level = 4;
    levelTitle = "Mestre Socrático Absoluto";
    xpNeededForNext = 10000;
    currentLevelProgress = totalXP - 5000;
  } else if (totalXP >= 250000) {
    level = 5;
    levelTitle = "Gênio Arquivista Pleno";
    xpNeededForNext = 25000;
  } else if (totalXP >= 2500) {
    level = 3;
    levelTitle = "Filósofo de Hábitos Práticos";
    xpNeededForNext = 5000;
    currentLevelProgress = totalXP - 2500;
  } else if (totalXP >= 1000) {
    level = 2;
    levelTitle = "Praticante de Foco Fino";
    xpNeededForNext = 2500;
    currentLevelProgress = totalXP - 1000;
  }
  const currentXPPercent = Math.min(100, Math.floor((currentLevelProgress / (xpNeededForNext - (level === 1 ? 0 : level === 2 ? 1000 : level === 3 ? 2500 : 5000))) * 100));

  // Auto detect active categories for insights
  const categoriesList = books.map(b => b.category);
  const popularCategory = categoriesList.reduce((acc, curr) => {
    acc[curr] = (acc[curr] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const sortedCategories = Object.entries(popularCategory).sort((a,b) => b[1] - a[1]);
  const primaryInterests = sortedCategories[0]?.[0] || "Estudos Práticos";

  // Conquistas List
  const achievements = [
    { id: "ach-1", title: "Fagulha Inicial", desc: "Registrou sua primeira nota inteligente.", completed: totalNotes >= 1 },
    { id: "ach-2", title: "Cérebro Expandido", desc: "Cadastrou 3 ou mais livros ativos.", completed: books.length >= 3 },
    { id: "ach-3", title: "Consagração Completa", desc: "Concluiu inteiramente sua primeira leitura.", completed: booksCompleted.length >= 1 },
    { id: "ach-4", title: "Foco Revivido", desc: "Realizou revisões em ciclos de repetição.", completed: countReviewsHistory >= 1 },
    { id: "ach-5", title: "Hábito de Ferro", desc: "Sua frequência de leitura no painel está firme.", completed: streakDays >= 5 },
  ];

  return (
    <div className="space-y-8 animate-fade-in p-1 text-left">
      {/* Prime Header Card styled super vivid */}
      <div className="clay-card bg-charcoal-900 border-amber-gold border-2 text-white p-8 relative overflow-hidden shadow-xl rounded-2xl">
        <div className="absolute right-0 top-0 h-full w-1/3 opacity-15 pointer-events-none bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-amber-gold via-transparent to-transparent"></div>
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 bg-neutral-800 text-yellow-400 text-xs px-3 py-1 rounded-full border border-neutral-700 font-mono font-bold tracking-wider">
            <Sparkles className="h-3 w-3 text-yellow-400 animate-spin" />
            VIVA SUA MEMÓRIA INTELECTUAL
          </div>
          <h1 className="serif-title text-3xl md:text-4xl tracking-tight leading-tight font-bold">
            Aprender não é acumular páginas. <br/>É lapidar o caráter e agir com virtude.
          </h1>
          <p className="text-neutral-200 text-sm leading-relaxed max-w-lg">
            Olá, <strong>{displayName}</strong>! Bem-vindo ao seu atelier literário. Capture trechos, execute revisões espaçadas Anki, desenhe quote cards com citações autorais e compile ideias de projetos.
          </p>
          <div className="flex flex-wrap gap-4 pt-2">
            <button
              id="dash-btn-capture"
              onClick={() => onNavigate("capture")}
              className="btn-vivid-accent text-xs font-bold px-5 py-3 rounded-xl flex items-center gap-2 cursor-pointer shadow-lg"
            >
              <PencilLine className="h-4.5 w-4.5" /> Registrar Novo Trecho (OCR)
            </button>
            <button
              id="dash-btn-spaced"
              onClick={() => onNavigate("spaced-repetition")}
              className="btn-vivid-outline text-xs font-bold px-5 py-3 rounded-xl flex items-center gap-2 cursor-pointer"
            >
              <History className="h-4.5 w-4.5" /> Executar Revisões ({reviewsPending} pendentes)
            </button>
          </div>
        </div>
      </div>

      {/* Google Drive Integration Info Banner */}
      <div className="clay-card p-5 bg-blue-50/70 border border-blue-200/80 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-100 rounded-xl text-blue-600 border border-blue-200 shadow-xs shrink-0">
            <Cloud className="h-5 w-5 animate-pulse" />
          </div>
          <div className="leading-tight">
            <span className="text-[10px] uppercase font-mono tracking-wider font-extrabold text-blue-500 block">Sincronização Ativa do Google Drive</span>
            <span className="text-xs font-bold text-neutral-850 block mt-0.5">Salve seus estudos e arquivos na Nuvem!</span>
            <p className="text-[11px] text-neutral-500 mt-1 max-w-2xl leading-normal text-justify">
              Todas as pessoas que entrarem no sistema com suas contas Google podem gerar automaticamente uma pasta chamada <strong className="text-neutral-750 font-bold">LIVRO VIVO</strong> no Google Drive para manter todos os backups e relatórios salvos com segurança.
            </p>
          </div>
        </div>
        <button
          onClick={() => onNavigate("google-drive")}
          className="px-4 py-2 border border-blue-300 bg-white hover:bg-neutral-50 text-blue-700 font-bold text-xs rounded-xl shadow-xs shrink-0 cursor-pointer transition-colors"
        >
          Ir para Google Drive Sync
        </button>
      </div>

      {/* Stats Bento Grid with Vivid Background icons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="clay-card p-5 flex items-center gap-4 bg-white hover:-translate-y-1 transition-transform">
          <div className="p-3.5 bg-yellow-100 rounded-xl text-yellow-600 border border-yellow-200 shadow-xs shrink-0">
            <BookOpen className="h-6 w-6" />
          </div>
          <div>
            <div className="text-[10px] text-neutral-400 font-mono font-bold uppercase tracking-wider">STATUS LENDO</div>
            <div className="text-2xl font-bold text-neutral-900">{booksReading.length} Livros</div>
          </div>
        </div>

        <div className="clay-card p-5 flex items-center gap-4 bg-white hover:-translate-y-1 transition-transform">
          <div className="p-3.5 bg-green-100 rounded-xl text-green-700 border border-green-200 shadow-xs shrink-0">
            <CheckCircle className="h-6 w-6" />
          </div>
          <div>
            <div className="text-[10px] text-neutral-400 font-mono font-bold uppercase tracking-wider">LIVROS CONCLUÍDOS</div>
            <div className="text-2xl font-bold text-neutral-900">{booksCompleted.length} Finalizados</div>
          </div>
        </div>

        <div className="clay-card p-5 flex items-center gap-4 bg-white hover:-translate-y-1 transition-transform">
          <div className="p-3.5 bg-blue-100 rounded-xl text-blue-600 border border-blue-200 shadow-xs shrink-0">
            <BookMarked className="h-6 w-6" />
          </div>
          <div>
            <div className="text-[10px] text-neutral-400 font-mono font-bold uppercase tracking-wider">TRECHOS CAPTURADOS</div>
            <div className="text-2xl font-bold text-neutral-900">{totalNotes} Anotações</div>
          </div>
        </div>

        <div className="clay-card p-5 flex items-center gap-4 bg-white hover:-translate-y-1 transition-transform">
          <div className="p-3.5 bg-red-100 rounded-xl text-red-500 border border-red-200 shadow-xs shrink-0">
            <History className="h-6 w-6" />
          </div>
          <div>
            <div className="text-[10px] text-neutral-400 font-mono font-bold uppercase tracking-wider">REVISÃO ATIVA</div>
            <div className="text-2xl font-bold text-neutral-900">{reviewsPending} Fichas</div>
          </div>
        </div>
      </div>

      {/* METAS & GAMIFICAÇÃO ROW (Modules 18 & 19) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Metas Widget */}
        <div className="clay-card p-6 bg-white space-y-5">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-amber-gold" />
              <h3 className="serif-title text-lg font-bold text-neutral-900">Sua Metas de Estudo (Módulo 18)</h3>
            </div>
            <span className="text-[9px] font-mono bg-amber-50 text-amber-gold uppercase font-bold px-2 py-0.5 rounded border border-amber-200">
              foco & ritmo
            </span>
          </div>

          <div className="space-y-4">
            {/* Meta Diária de Páginas */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <div>
                  <span className="font-bold text-neutral-800">Meta Diária de Leitura</span>
                  <span className="text-[10px] text-neutral-400 block">Soma do ritmo ativo diário</span>
                </div>
                <div className="flex items-center gap-1.5 font-mono">
                  <span className="font-bold text-neutral-900">{dailyPagesRead}</span>
                  <span className="text-neutral-400">/</span>
                  <input 
                    type="number" 
                    value={dailyPagesTarget}
                    onChange={(e) => setDailyPagesTarget(Math.max(1, Number(e.target.value)))}
                    className="w-10 text-center border-b border-neutral-300 font-bold text-amber-gold focus:border-amber-gold outline-none"
                  />
                  <span className="text-neutral-500">págs</span>
                </div>
              </div>
              <div className="w-full bg-neutral-100 h-2.5 rounded-full overflow-hidden flex">
                <div 
                  className="bg-amber-gold h-full transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.floor((dailyPagesRead / dailyPagesTarget) * 100))}%` }}
                ></div>
              </div>
              <div className="flex justify-between items-center pt-0.5">
                <span className="text-[10px] text-neutral-400 font-mono uppercase">
                  {Math.round((dailyPagesRead / dailyPagesTarget) * 100)}% concluido
                </span>
                <div className="flex gap-2">
                  <button 
                    onClick={handleIncrementPages}
                    className="text-[10px] bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-bold px-2 py-1 rounded border border-neutral-200 transition-colors cursor-pointer"
                  >
                    +5 Páginas lidas
                  </button>
                  <button 
                    onClick={handleResetPages}
                    className="text-[10px] text-neutral-400 hover:text-rose-600 font-bold transition-colors cursor-pointer"
                  >
                    Resetar
                  </button>
                </div>
              </div>
            </div>

            {/* Meta Semanal de Anotações */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <div>
                  <span className="font-bold text-neutral-800">Meta Semanal de Anotações</span>
                  <span className="text-[10px] text-neutral-400 block">Novas fichas com aplicação de IA</span>
                </div>
                <div className="font-mono text-neutral-600 font-bold text-xs">
                  {Math.min(weeklyNotesTarget, totalNotes)} / {weeklyNotesTarget} fichas
                </div>
              </div>
              <div className="w-full bg-neutral-100 h-2.5 rounded-full overflow-hidden">
                <div 
                  className="bg-emerald-600 h-full transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.floor((totalNotes / weeklyNotesTarget) * 100))}%` }}
                ></div>
              </div>
            </div>

            {/* Meta Anual de Livros */}
            <div className="space-y-2 col-span-1">
              <div className="flex justify-between items-center text-xs">
                <div>
                  <span className="font-bold text-neutral-800">Meta Anual de Livros</span>
                  <span className="text-[10px] text-neutral-400 block">Volumes concluídos</span>
                </div>
                <div className="flex items-center gap-1.5 font-mono">
                  <span className="font-bold text-neutral-900">{booksCompleted.length}</span>
                  <span className="text-neutral-400">/</span>
                  <input 
                    type="number" 
                    value={yearlyBooksTarget}
                    onChange={(e) => setYearlyBooksTarget(Math.max(1, Number(e.target.value)))}
                    className="w-10 text-center border-b border-neutral-300 font-bold text-amber-gold focus:border-amber-gold outline-none"
                  />
                  <span className="text-neutral-500">livros</span>
                </div>
              </div>
              <div className="w-full bg-neutral-100 h-2.5 rounded-full overflow-hidden">
                <div 
                  className="bg-blue-600 h-full transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.floor((booksCompleted.length / yearlyBooksTarget) * 100))}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Gamificação Tracker Widget */}
        <div className="clay-card p-6 bg-white space-y-5">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-amber-gold" />
              <h3 className="serif-title text-lg font-bold text-neutral-900">Rank Literário & Streak (Módulo 19)</h3>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono font-bold bg-amber-50 text-amber-700 px-2 py-0.5 rounded border border-amber-200">
              <Star className="h-3.5 w-3.5 fill-amber-400 stroke-amber-500 animate-pulse" /> {totalXP} XP
            </div>
          </div>

          <div className="space-y-4">
            {/* Level Rank Badge */}
            <div className="bg-neutral-50 p-4 rounded-xl border border-neutral-200/60 flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-[9px] font-mono tracking-wider text-neutral-400 uppercase font-bold">Nível do Leitor</span>
                <h4 className="serif-title text-md font-bold text-amber-gold">{levelTitle} (Lvl {level})</h4>
                <p className="text-[11px] text-neutral-500">XP calculado com base em nota capturada, resumos e revisões praticadas.</p>
              </div>
              <div className="text-right shrink-0">
                <span className="text-xs font-mono font-bold text-neutral-600 block">{currentLevelProgress} / {xpNeededForNext} XP</span>
              </div>
            </div>

            {/* Daily Streak Consistency Box */}
            <div className="flex items-center gap-4 justify-between bg-orange-50/75 border border-orange-200 p-4 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-orange-500 text-white flex items-center justify-center shadow-md shadow-orange-300 shrink-0">
                  <Flame className="h-6 w-6 animate-bounce" />
                </div>
                <div>
                  <span className="text-xs font-bold text-orange-950 block">Sequência de Consistência</span>
                  <p className="text-[11px] text-orange-850">Você lê e acumula insights há <strong className="text-orange-950">{streakDays} dias</strong> seguidos!</p>
                </div>
              </div>

              <button
                type="button"
                disabled={streakClaimedToday}
                onClick={handleClaimStreak}
                className={`text-xs font-bold px-3 py-2 rounded-lg border transition-all shrink-0 cursor-pointer ${
                  streakClaimedToday 
                    ? "bg-emerald-100 border-emerald-300 text-emerald-800" 
                    : "bg-orange-500 hover:bg-orange-600 text-white border-orange-600 shadow-sm"
                }`}
              >
                {streakClaimedToday ? "✓ Praticado!" : "Confirmar Dia"}
              </button>
            </div>

            {/* Speed achievements list */}
            <div>
              <span className="text-[10px] font-mono text-neutral-400 tracking-wider uppercase font-bold block mb-2">Conquistas Literárias Destravadas</span>
              <div className="flex flex-wrap gap-2">
                {achievements.map(ach => (
                  <span 
                    key={ach.id}
                    title={ach.desc}
                    className={`text-[10px] font-semibold px-2.5 py-1.5 rounded-lg border flex items-center gap-1 cursor-help transition-all ${
                      ach.completed 
                        ? "bg-amber-100 border-amber-300 text-amber-800 font-bold" 
                        : "bg-neutral-50 border-neutral-200 text-neutral-300 opacity-60"
                    }`}
                  >
                    <Award className={`h-3 w-3 ${ach.completed ? "text-amber-gold animate-pulse" : "text-neutral-200"}`} /> {ach.title}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CORE WORKSPACE DETAILS & WISDOM TIMELINE */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column: Core Active Book Workspace */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="serif-title text-xl text-neutral-900 font-bold">Leitura em Andamento</h2>
            <button 
              id="dash-btn-library"
              onClick={() => onNavigate("library")} 
              className="text-xs text-amber-gold hover:text-brown-700 flex items-center gap-1 font-bold transition-all cursor-pointer"
            >
              Ver Biblioteca Completa <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {activeBook ? (
            <div className="clay-card overflow-hidden bg-white hover:shadow-lg transition-all duration-300 rounded-2xl border border-neutral-200/90 shadow-sm">
              <div className="p-6 flex flex-col sm:flex-row gap-6">
                {/* Simulated Book cover */}
                <div className="h-44 w-32 shrink-0 rounded-lg bg-linear-to-br from-[#EADFC9] to-amber-200 border border-amber-300 shadow-md p-3.5 relative flex flex-col justify-between">
                  <div className="font-serif text-[11px] font-bold text-neutral-600 tracking-wider">LIVRO VIVO</div>
                  <div className="serif-title text-sm font-bold text-neutral-950 leading-tight line-clamp-3">{activeBook.title}</div>
                  <div className="text-[10px] text-neutral-500 font-mono truncate font-bold">{activeBook.author}</div>
                </div>

                <div className="flex-1 space-y-4">
                  <div>
                    <span className="bg-amber-100 text-amber-900 text-[10px] font-mono font-extrabold px-2.5 py-0.5 rounded-full uppercase border border-amber-200">
                      {activeBook.category}
                    </span>
                    <h3 className="serif-title text-xl text-neutral-900 mt-2 font-bold">
                      {activeBook.title}
                    </h3>
                    <p className="text-xs text-neutral-500 font-semibold font-mono">Por {activeBook.author}</p>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-neutral-500">
                      <span className="font-semibold text-neutral-700">Progresso da Leitura</span>
                      <strong className="text-amber-gold font-mono">{activeBook.progressPct}% ({activeBook.progressCurrent}/{activeBook.progressTotal} págs)</strong>
                    </div>
                    <div className="w-full bg-neutral-100 h-2.5 rounded-full overflow-hidden border border-neutral-200">
                      <div 
                        className="bg-amber-gold h-full transition-all duration-500" 
                        style={{ width: `${activeBook.progressPct}%` }}
                      ></div>
                    </div>
                  </div>

                  {activeBook.intentionExpectation && (
                    <div className="bg-amber-50/60 rounded-xl p-3 border border-amber-200/80 text-xs">
                      <span className="font-bold text-amber-gold block">Objetivo Prático de Leitura:</span>
                      <p className="text-neutral-700 mt-1 line-clamp-2 italic font-serif">“{activeBook.intentionExpectation}”</p>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      id={`dash-active-workspace-${activeBook.id}`}
                      onClick={() => onNavigate("book-details", activeBook.id)}
                      className="btn-vivid-primary text-xs px-4 py-2 rounded-lg transition-all cursor-pointer font-bold"
                    >
                      Acessar Workspace de Estudos
                    </button>
                    {activeBook.type === "PDF" && (
                      <button
                        id={`dash-active-reader-${activeBook.id}`}
                        onClick={() => onNavigate("pdf-viewer", activeBook.id)}
                        className="btn-vivid-accent text-xs px-4 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1"
                      >
                        <Play className="h-3 w-3 fill-white" /> Abrir Leitor PDF Integrado
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="clay-card p-10 text-center text-neutral-500 space-y-4">
              <BookOpen className="h-12 w-12 mx-auto text-neutral-200" />
              <div>
                <h3 className="font-medium text-lg">Nenhum livro cadastrado como ativo.</h3>
                <p className="text-sm text-neutral-400 mt-1">Abra a biblioteca e adote sua próxima leitura!</p>
              </div>
              <button
                id="dash-btn-lib-empty"
                onClick={() => onNavigate("library")}
                className="btn-vivid-accent text-xs font-semibold px-4 py-2.5 rounded-lg cursor-pointer"
              >
                Cadastrar Primeiro Livro
              </button>
            </div>
          )}

          {/* MEMÓRIA PESSOAL (Módulo 20): Registro diário de sabedoria e transformação */}
          <div className="clay-card p-6 bg-white space-y-5 border border-neutral-200 rounded-2xl">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <div className="flex items-center gap-2">
                <PencilLine className="h-5 w-5 text-amber-gold" />
                <h3 className="serif-title text-lg font-bold text-neutral-900">Diário de Sabedoria & Memória Pessoal (Módulo 20)</h3>
              </div>
              <span className="text-[10px] font-mono bg-green-50 text-green-700 uppercase font-bold px-2 py-0.5 rounded border border-green-200">
                Ação Prática
              </span>
            </div>

            <form onSubmit={handleAddReflection} className="space-y-4">
              <div className="flex gap-2">
                {[
                  { id: "learn", label: "O que Aprendi", color: "border-blue-300 text-blue-800" },
                  { id: "apply", label: "O que Apliquei", color: "border-emerald-300 text-emerald-800" },
                  { id: "change", label: "O que Mudou", color: "border-purple-300 text-purple-800" }
                ].map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setReflectionType(type.id as any)}
                    className={`flex-1 text-[11px] font-bold py-1.5 px-2 rounded-lg border cursor-pointer text-center transition-all ${
                      reflectionType === type.id 
                        ? "bg-amber-gold border-amber-gold text-white shadow-xs" 
                        : "bg-neutral-50 border-neutral-200 text-neutral-500 hover:bg-neutral-100"
                    }`}
                  >
                    {type.label}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                <textarea
                  required
                  rows={2}
                  maxLength={180}
                  value={reflectionText}
                  onChange={(e) => setReflectionText(e.target.value)}
                  placeholder={
                    reflectionType === "learn" ? "Ex: Descobri o conceito de 'voto de identidade' defendido por James Clear nas micro-ações socráticas." :
                    reflectionType === "apply" ? "Ex: Apliquei foco concentrado de 30 minutos sem notificações de mensagens no meu trabalho." :
                    "Ex: Parei de ignorar leituras e incorporei 10 minutos de estudo logo após o café."
                  }
                  className="w-full text-xs font-serif leading-relaxed clay-input resize-none"
                />
              </div>

              <div className="flex justify-between items-center">
                <span className="text-[10px] text-neutral-400 font-mono">
                  {180 - reflectionText.length} caracteres restantes
                </span>
                <button
                  type="submit"
                  className="btn-vivid-outline text-[11px] font-bold px-4 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="h-3 w-3" /> Registrar na Memória
                </button>
              </div>
            </form>

            <div className="space-y-3 pt-2">
              <span className="text-[10px] font-mono text-neutral-400 tracking-wider uppercase font-bold block">Histórico de Sabedoria Incorporada</span>
              
              {reflections.length > 0 ? (
                <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                  {reflections.map((ref) => (
                    <div 
                      key={ref.id}
                      className={`text-xs p-3 rounded-lg border text-left flex gap-2.5 items-start ${
                        ref.type === "learn" ? "bg-blue-50/50 border-blue-200/65" :
                        ref.type === "apply" ? "bg-emerald-50/50 border-emerald-200/65" :
                        "bg-purple-50/50 border-purple-200/65"
                      }`}
                    >
                      <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded uppercase shrink-0 ${
                        ref.type === "learn" ? "bg-blue-100 text-blue-800" :
                        ref.type === "apply" ? "bg-emerald-100 text-emerald-800" :
                        "bg-purple-100 text-purple-800"
                      }`}>
                        {ref.type === "learn" ? "aprendi" : ref.type === "apply" ? "apliquei" : "mudou"}
                      </span>
                      <div className="space-y-1">
                        <p className="text-neutral-800 font-serif leading-relaxed font-semibold">“{ref.text}”</p>
                        <span className="text-[9px] text-neutral-400 font-mono font-semibold block">{ref.date}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-neutral-400 italic">Nenhum registro no diário ainda. Comece anotando o que você aprendeu ou colocou em prática hoje!</p>
              )}
            </div>
          </div>
        </div>

        {/* Right column: Highlights and Motor de Insights */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="serif-title text-xl text-neutral-900 font-bold">Lembrete Aleatório</h2>
            <button 
              id="dash-btn-reviews"
              onClick={() => onNavigate("spaced-repetition")} 
              className="text-xs text-amber-gold hover:text-brown-700 flex items-center gap-1 font-bold transition-all cursor-pointer"
            >
              Revisar Tudo <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="clay-card bg-neutral-50 border-dashed p-6 relative flex flex-col justify-between h-80 overflow-hidden shadow-sm hover:border-amber-gold transition-colors rounded-2xl">
            <div className="space-y-4 text-left">
              <div className="flex items-center gap-1.5 text-xs text-amber-gold font-mono uppercase bg-white border border-neutral-200 w-fit px-2 py-0.5 rounded font-bold">
                <Lightbulb className="h-3 w-3 text-amber-gold" /> Sabedoria Recorrente
              </div>
              <p className="serif-title text-base text-neutral-900 italic font-bold leading-relaxed">
                “{featuredNote.quoteOriginal}”
              </p>
              {featuredNote.aiExplanation && (
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-mono tracking-wider font-extrabold text-neutral-400 block">Sábia Explicação por IA</span>
                  <p className="text-xs text-neutral-700 line-clamp-4 leading-relaxed font-serif">
                    {featuredNote.aiExplanation}
                  </p>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-neutral-200/60 flex justify-between items-center mt-auto">
              <span className="text-[10px] font-mono text-neutral-500 font-semibold truncate max-w-[60%]">
                Origem: <strong>{currentBookTitle}</strong>
              </span>
              <button
                id={`dash-btn-designer-${featuredNote.id}`}
                onClick={() => onNavigate("quote-designer", featuredNote.id !== "default" ? featuredNote.id : undefined)}
                className="text-[10px] text-amber-gold hover:underline font-extrabold cursor-pointer uppercase bg-white border border-neutral-300 px-2 py-1 rounded"
              >
                Configurar Imagem
              </button>
            </div>
          </div>

          {/* MOTOR DE INSIGHTS (Módulo 21): Detecta padrões do usuário */}
          <div className="clay-card p-6 bg-linear-to-b from-yellow-50 to-amber-100/50 border border-yellow-200 space-y-4 rounded-2xl">
            <div className="flex items-center gap-2 text-neutral-900">
              <Sparkles className="h-5 w-5 text-amber-500 animate-pulse" />
              <h3 className="serif-title text-base font-bold">Motor de Insights IA (Módulo 21)</h3>
            </div>
            
            <div className="space-y-2.5 text-xs">
              <p className="text-neutral-800 font-semibold leading-relaxed">
                Analisando sua biblioteca e anotações:
              </p>
              <div className="bg-white p-3.5 rounded-xl border border-yellow-200 shadow-xs space-y-2 text-justify">
                <span className="text-[9px] font-mono bg-yellow-100 text-yellow-800 uppercase px-2 py-0.5 rounded font-bold">Padrão Semântico Detectado</span>
                <p className="text-neutral-700 leading-relaxed font-serif">
                  Você mantém preferência por conceitos do campo <strong className="text-amber-gold uppercase">{primaryInterests}</strong>. Seu diário revela forte inclinação para disciplina operacional socrática.
                </p>
                <p className="text-[11px] text-amber-900 italic font-semibold pt-1">
                  Recomendação de Estudo: Seus trechos salvos possuem intersecções. Que tal ir ao "Modo Projeto (Binder)" para consolidar um Guia Acadêmico autoral com IA a partir deles?
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
