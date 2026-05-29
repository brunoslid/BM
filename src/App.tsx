/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Book, Note, Project, SpacedReview } from "./types";
import Dashboard from "./components/Dashboard";
import LibraryView from "./components/LibraryView";
import BookDetailsView from "./components/BookDetailsView";
import PDFReaderView from "./components/PDFReaderView";
import CaptureView from "./components/CaptureView";
import NoteEditor from "./components/NoteEditor";
import QuoteCardDesigner from "./components/QuoteCardDesigner";
import SpacedRepetitionView from "./components/SpacedRepetitionView";
import ConnectionsGraphView from "./components/ConnectionsGraphView";
import ProjectCompilerView from "./components/ProjectCompilerView";
import GoogleDriveSyncView from "./components/GoogleDriveSyncView";
import InsightsHubView from "./components/InsightsHubView";
import { 
  BookOpen, Layers, Captions, Sparkles, HelpCircle, 
  RotateCw, Plus, LayoutDashboard, Settings, UserCheck, ShieldCheck, Cloud, Lightbulb 
} from "lucide-react";
import { initAuth, googleSignIn, logoutGoogle } from "./lib/googleDriveService";

export default function App() {
  const [activeScreen, setActiveScreen] = useState<string>("dashboard");
  const [activeEntityId, setActiveEntityId] = useState<string | undefined>(undefined);

  // Authenticated User States
  const [googleUser, setGoogleUser] = useState<any>(null);
  const [googleAuthCheckComplete, setGoogleAuthCheckComplete] = useState<boolean>(false);
  const [userName, setUserName] = useState<string>(() => localStorage.getItem("user_profile_name") || "Bruno Sousa");
  const [userRole, setUserRole] = useState<string>(() => localStorage.getItem("user_profile_role") || "Leitor Ativo");
  const [userPhotoURL, setUserPhotoURL] = useState<string>("");
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [editNameInput, setEditNameInput] = useState(userName);
  const [editRoleInput, setEditRoleInput] = useState(userRole);

  useEffect(() => {
    // Listen to Google Auth State globally
    const unsub = initAuth(
      (user, token) => {
        setGoogleUser(user);
        setUserName(user.displayName || "Bruno Sousa");
        setUserPhotoURL(user.photoURL || "");
        
        // Customize role based on target inputs
        if (user.email === "brunomesousa@gmail.com") {
          setUserRole("Arquiteto de Legado (Sênior)");
        } else {
          setUserRole("Leitor Conectado");
        }
        setGoogleAuthCheckComplete(true);
      },
      () => {
        setGoogleUser(null);
        setGoogleAuthCheckComplete(true);
      }
    );
    return () => {
      if (typeof unsub === "function") unsub();
    };
  }, []);

  const handleGoogleSignIn = async () => {
    try {
      const result = await googleSignIn();
      if (result) {
        setGoogleUser(result.user);
        setUserName(result.user.displayName || "Bruno Sousa");
        setUserPhotoURL(result.user.photoURL || "");
        if (result.user.email === "brunomesousa@gmail.com") {
          setUserRole("Arquiteto de Legado (Sênior)");
        } else {
          setUserRole("Leitor Conectado");
        }
      }
    } catch (e) {
      console.error("Login com o Google falhou:", e);
    }
  };

  const handleGoogleSignOut = async () => {
    if (confirm("Deseja realmente desconectar de sua Conta Google?")) {
      await logoutGoogle();
      setGoogleUser(null);
      setUserName("Bruno Sousa");
      setUserPhotoURL("");
      setUserRole("Leitor Ativo");
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editNameInput.trim()) return;
    setUserName(editNameInput);
    setUserRole(editRoleInput);
    localStorage.setItem("user_profile_name", editNameInput);
    localStorage.setItem("user_profile_role", editRoleInput);
    setShowProfileModal(false);
  };

  // Core Data models states
  const [books, setBooks] = useState<Book[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [reviews, setReviews] = useState<SpacedReview[]>([]);

  // Intercepting parameters from PDF reader highlight clicks
  const [pdfHighlightText, setPdfHighlightText] = useState("");
  const [pdfPage, setPdfPage] = useState(1);
  const [pdfChapter, setPdfChapter] = useState("");

  const loadAllData = async () => {
    try {
      const [bRes, nRes, pRes, rRes] = await Promise.all([
        fetch("/api/books").then(r => r.json()),
        fetch("/api/notes").then(r => r.json()),
        fetch("/api/projects").then(r => r.json()),
        fetch("/api/spaced-reviews").then(r => r.json())
      ]);
      setBooks(bRes || []);
      setNotes(nRes || []);
      setProjects(pRes || []);
      setReviews(rRes || []);
    } catch (e) {
      console.error("Failed to fetch full persistent database endpoints:", e);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // Handler Book Functions
  const handleAddBook = async (newBook: Omit<Book, "id" | "progressPct">) => {
    try {
      const bResp = await fetch("/api/books", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newBook)
      });
      if (bResp.ok) {
        await loadAllData();
        setActiveScreen("library");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateBook = async (id: string, updates: Partial<Book>) => {
    try {
      const bResp = await fetch(`/api/books/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates)
      });
      if (bResp.ok) {
        await loadAllData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteBook = async (id: string) => {
    try {
      const bResp = await fetch(`/api/books/${id}`, {
        method: "DELETE"
      });
      if (bResp.ok) {
        await loadAllData();
        setActiveScreen("library");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Handler Note Functions
  const handleSaveNote = async (newNote: Omit<Note, "id" | "date">) => {
    try {
      const nResp = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newNote)
      });
      if (nResp.ok) {
        await loadAllData();
        // Reset intermediate highlight parameters
        setPdfHighlightText("");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateNote = async (id: string, updates: Partial<Note>) => {
    try {
      const nResp = await fetch(`/api/notes/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates)
      });
      if (nResp.ok) {
        await loadAllData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteNote = async (id: string) => {
    try {
      const nResp = await fetch(`/api/notes/${id}`, {
        method: "DELETE"
      });
      if (nResp.ok) {
        await loadAllData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Handler Project Functions
  const handleCreateProject = async (
    title: string, 
    type: 'Palestra' | 'Aula' | 'Post' | 'Sermão' | 'Roteiro' | 'Livro' | 'Outro', 
    targetExpectations: string, 
    noteIds: string[]
  ) => {
    try {
      const outlineList = noteIds.map(id => ({ idNote: id, sectionNotes: "" }));
      const pResp = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, type, targetExpectations, outlineList })
      });
      if (pResp.ok) {
        await loadAllData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCompileProject = async (projectId: string) => {
    // Triggers compilation API with correct idProject request attribute
    const pResp = await fetch(`/api/gemini/compile-project`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idProject: projectId })
    });
    const cData = await pResp.json();
    await loadAllData();
    return cData;
  };

  const handleDeleteProject = async (projectId: string) => {
    try {
      const pResp = await fetch(`/api/projects/${projectId}`, {
        method: "DELETE"
      });
      if (pResp.ok) {
        await loadAllData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Handler SpacedRepetition logging
  const handleLogReview = async (reviewId: string, diaryResponse: string, difficultyLevel: number) => {
    try {
      const rResp = await fetch(`/api/spaced-reviews/${reviewId}/log`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ diaryResponse, difficultyLevel })
      });
      if (rResp.ok) {
        await loadAllData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Handler clipping highlighted text redirect
  const handleSendHighlightToAI = (text: string, page: number, chapter: string, color: string) => {
    setPdfHighlightText(text);
    setPdfPage(page);
    setPdfChapter(chapter);
    setActiveEntityId(activeEntityId); // Book stay selected
    setActiveScreen("capture");
  };

  const navigateTo = (screen: string, entityId?: string) => {
    setActiveScreen(screen);
    setActiveEntityId(entityId);
  };

  if (!googleAuthCheckComplete) {
    return (
      <div className="min-h-screen bg-[#FBFBFA] flex flex-col items-center justify-center p-6 text-center select-none antialiased">
        <div className="space-y-4 animate-pulse">
          <div className="bg-charcoal-900 text-white p-4 rounded-2xl inline-flex items-center justify-center shadow-md">
            <BookOpen className="h-8 w-8 text-gold animate-spin" />
          </div>
          <h1 className="serif-title text-xl font-bold text-neutral-800">Preparando Segunda Memória Literária...</h1>
          <p className="text-xs text-neutral-400 font-mono">Verificando Credenciais do Google Drive</p>
        </div>
      </div>
    );
  }

  if (!googleUser) {
    return (
      <div className="min-h-screen bg-[#F5F5F3] flex flex-col md:flex-row antialiased select-none">
        {/* Left Descriptive Column */}
        <div className="flex-1 bg-charcoal-900 text-neutral-100 p-8 md:p-16 flex flex-col justify-between border-r border-[#2A2A2A] relative overflow-hidden">
          <div className="absolute inset-0 bg-radial-to-br from-charcoal-800 to-charcoal-950 opacity-50 z-0 animate-fade-in"></div>
          
          <div className="z-10 space-y-4">
            <div className="bg-white/10 p-2 rounded-xl inline-flex items-center justify-center border border-white/20">
              <BookOpen className="h-6 w-6 text-gold" />
            </div>
            <div>
              <h2 className="serif-title text-3xl font-extrabold text-white tracking-tight">Livro Vivo AI</h2>
              <p className="text-xs font-mono text-gold uppercase tracking-widest mt-1">Segunda Memória Crítica & Socrática</p>
            </div>
          </div>

          <div className="z-10 space-y-8 my-12">
            <blockquote className="space-y-2">
              <p className="text-lg md:text-xl font-serif italic text-neutral-200 leading-relaxed">
                "A excelência literária e a disciplina de mentoria consistem em cruzar as lições das mentes mais brilhantes e transformá-las em ações práticas diárias."
              </p>
              <cite className="text-xs font-mono text-gold block tracking-wider">— Biblioteca Socrática Livro Vivo</cite>
            </blockquote>

            <div className="space-y-4 pt-4 border-t border-white/10 text-xs text-neutral-400">
              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-gold/10 text-gold flex items-center justify-center shrink-0 mt-0.5 border border-gold/20">✓</div>
                <div>
                  <strong className="text-white block font-semibold">Memória Persistente por Usuário</strong>
                  Todas as pessoas que entrarem com sua conta Google têm acesso personalizado.
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-gold/10 text-gold flex items-center justify-center shrink-0 mt-0.5 border border-gold/20">✓</div>
                <div>
                  <strong className="text-white block font-semibold">Sincronização com o Google Drive</strong>
                  Uma pasta chamada <strong className="text-gold font-bold">LIVRO VIVO</strong> será mantida de forma privada e segura em seu Drive para todos os manuscritos e backups.
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-gold/10 text-gold flex items-center justify-center shrink-0 mt-0.5 border border-gold/20">✓</div>
                <div>
                  <strong className="text-white block font-semibold">Compilador e Conexões por IA</strong>
                  Gere resumos, faça buscas conceituais profundas e monte manuscritos finais usando o Gemini.
                </div>
              </div>
            </div>
          </div>

          <div className="z-10 text-[10px] text-neutral-500 font-mono">
            Ambiente Seguro • Google Workspace Integration Enabled
          </div>
        </div>

        {/* Right Authentication Action Column */}
        <div className="flex-1 bg-[#FCFCFA] p-8 md:p-16 flex flex-col justify-center items-center text-center">
          <div className="max-w-md w-full space-y-8 bg-white p-8 md:p-10 rounded-3xl border border-neutral-200/80 shadow-xs/10">
            <div className="space-y-3">
              <span className="bg-amber-100/70 text-[#715822] text-[10px] font-mono font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                Acesso Unificado com o Google
              </span>
              <h2 className="serif-title text-2xl font-bold text-neutral-900">Iniciar Sessão Intelectual</h2>
              <p className="text-xs text-neutral-500 leading-relaxed text-justify">
                Gerencie sua biblioteca crítica, revise fichamentos com inteligência e exporte manuscritos socráticos diretamente para a sua nuvem Google Drive.
              </p>
            </div>

            <div className="space-y-4 pt-4">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="w-full py-3.5 px-4 border border-neutral-300 hover:border-neutral-400 bg-white hover:bg-neutral-50 shadow-xs rounded-xl flex items-center justify-center gap-3 transition-colors cursor-pointer"
              >
                <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="h-5 w-5 shrink-0">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                </svg>
                <span className="text-xs font-bold text-neutral-800">Entrar com sua Conta Google</span>
              </button>
            </div>

            <div className="pt-6 border-t border-neutral-150 text-[11px] text-neutral-400 space-y-2 leading-relaxed text-justify">
              <p>
                Ao fazer login, o sistema recupera seus dados e estabelece um canal privado com o Google Drive para salvaguardar seus backups. Nenhuma informação é compartilhada com terceiros.
              </p>
              <p className="font-semibold text-center mt-1 text-gold">
                Parceria Estrutural • Google Drive Sync Habilitado
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBFBFA] flex flex-col font-sans select-none antialiased">
      {/* Top Academic Navigation Shell Hub */}
      <header className="sticky top-0 z-40 bg-white border-b border-neutral-200/85 backdrop-blur-md px-6 py-3 shrink-0">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Logo Brand Title */}
          <div className="flex items-center gap-3.5">
            <div className="bg-charcoal-900 text-white p-2 rounded-xl flex items-center justify-center">
              <BookOpen className="h-5 w-5 text-gold" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="serif-title text-lg font-bold text-charcoal-900">Livro Vivo</span>
                <span className="text-[9px] font-mono tracking-widest bg-gold text-charcoal-900 uppercase px-2 py-0.5 rounded font-bold">MEMÓRIA</span>
              </div>
              <p className="text-[10px] text-neutral-400 font-medium">Fichamento e Aplicação de Estudos Críticos</p>
            </div>
          </div>

          {/* User Profile Info Badge element (interactive!) */}
          <button 
            type="button"
            onClick={() => {
              setEditNameInput(userName);
              setEditRoleInput(userRole);
              setShowProfileModal(true);
            }}
            className="flex items-center gap-3 self-end md:self-auto bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 px-3 py-1.5 rounded-xl cursor-pointer transition-colors max-w-full text-left"
            title="Editar Perfil"
          >
            {userPhotoURL ? (
              <img 
                referrerPolicy="no-referrer"
                src={userPhotoURL} 
                alt={userName} 
                className="w-7 h-7 rounded-full border border-neutral-300 shrink-0 object-cover shadow-xs" 
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-linear-to-tr from-[#EADFC9] to-gold flex items-center justify-center font-mono font-bold text-[11px] text-white uppercase shrink-0">
                {userName.trim().charAt(0) || "U"}
              </div>
            )}
            <div className="text-left leading-tight overflow-hidden">
              <span className="text-[11px] font-bold text-charcoal-950 tracking-tight block truncate">{userName}</span>
              <span className="text-[9px] text-amber-gold font-mono font-bold block mt-0.5 uppercase tracking-wider">{userRole}</span>
            </div>
          </button>
        </div>

        {/* Dynamic Category Navigation tabs */}
        <div className="max-w-7xl mx-auto flex gap-1 mt-4 border-t border-neutral-100 pt-3 overflow-x-auto scroller-hidden">
          {[
            { id: "dashboard", label: "Painel Principal", icon: LayoutDashboard },
            { id: "library", label: "Minha Biblioteca", icon: BookOpen },
            { id: "insights-hub", label: "Insights & Sabedoria", icon: Lightbulb },
            { id: "capture", label: "Capturar Trecho", icon: Captions },
            { id: "spaced-repetition", label: "Revisão Espaçada", icon: RotateCw },
            { id: "connections-graph", label: "Constelação", icon: Layers },
            { id: "projects", label: "Compilar Informações", icon: Sparkles },
            { id: "google-drive", label: "Google Drive Sync", icon: Cloud }
          ].map((tab) => {
            const Icon = tab.icon;
            const isTabActive = activeScreen === tab.id || (tab.id === "library" && ["book-details", "pdf-viewer", "note-editor"].includes(activeScreen));
            return (
              <button
                key={tab.id}
                id={`nav-tab-${tab.id}`}
                onClick={() => navigateTo(tab.id)}
                className={`flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                  isTabActive 
                    ? "bg-charcoal-900 text-white shadow-xs" 
                    : "text-neutral-500 hover:text-black hover:bg-neutral-50"
                }`}
              >
                <Icon className="h-4 w-4" /> {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main viewport area */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-6 py-8">
        {activeScreen === "dashboard" && (
          <Dashboard 
            books={books} 
            notes={notes} 
            reviews={reviews} 
            onNavigate={navigateTo}
            userName={userName}
          />
        )}

        {activeScreen === "library" && (
          <LibraryView 
            books={books} 
            onAddBook={handleAddBook} 
            onNavigate={navigateTo} 
            onDeleteBook={handleDeleteBook}
          />
        )}

        {activeScreen === "insights-hub" && (
          <InsightsHubView 
            books={books} 
            notes={notes} 
            onNavigate={navigateTo}
          />
        )}

        {activeScreen === "book-details" && activeEntityId && (
          (() => {
            const selectBook = books.find(b => b.id === activeEntityId);
            if (!selectBook) return <div className="text-neutral-500 text-xs">Aguarde, buscando dados do volume...</div>;
            return (
              <BookDetailsView
                book={selectBook}
                notes={notes}
                onUpdateBook={handleUpdateBook}
                onDeleteBook={handleDeleteBook}
                onDeleteNote={handleDeleteNote}
                onNavigate={navigateTo}
              />
            );
          })()
        )}

        {activeScreen === "capture" && (
          <CaptureView
            books={books}
            preselectedBookId={activeEntityId}
            pdfTextQuoteSelection={pdfHighlightText}
            pdfPage={pdfPage}
            pdfChapter={pdfChapter}
            onSaveNote={handleSaveNote}
            onNavigate={navigateTo}
          />
        )}

        {activeScreen === "pdf-viewer" && activeEntityId && (
          (() => {
            const selectBook = books.find(b => b.id === activeEntityId);
            if (!selectBook) return <div className="text-neutral-500 text-xs">Buscando PDF associado...</div>;
            return (
              <PDFReaderView
                book={selectBook}
                onSendHighlightToAI={handleSendHighlightToAI}
                onNavigate={navigateTo}
              />
            );
          })()
        )}

        {activeScreen === "note-editor" && activeEntityId && (
          (() => {
            const selectNote = notes.find(n => n.id === activeEntityId);
            if (!selectNote) return <div className="text-neutral-500 text-xs text-center">Buscando nota correspondente...</div>;
            const selectBook = books.find(b => b.id === selectNote.idBook);
            return (
              <NoteEditor
                note={selectNote}
                bookTitle={selectBook ? selectBook.title : "Desconhecido"}
                onUpdateNote={handleUpdateNote}
                onNavigate={navigateTo}
              />
            );
          })()
        )}

        {activeScreen === "quote-designer" && (
          <QuoteCardDesigner
            notes={notes}
            books={books}
            preselectedNoteId={activeEntityId}
            onNavigate={navigateTo}
            userName={userName}
          />
        )}

        {activeScreen === "spaced-repetition" && (
          <SpacedRepetitionView
            reviews={reviews}
            notes={notes}
            books={books}
            onLogReview={handleLogReview}
            onNavigate={navigateTo}
          />
        )}

        {activeScreen === "connections-graph" && (
          <ConnectionsGraphView
            books={books}
            notes={notes}
            onNavigate={navigateTo}
          />
        )}

        {activeScreen === "projects" && (
          <ProjectCompilerView
            projects={projects}
            books={books}
            notes={notes}
            onCreateProject={handleCreateProject}
            onCompileProject={handleCompileProject}
            onDeleteProject={handleDeleteProject}
            onNavigate={navigateTo}
          />
        )}

        {activeScreen === "google-drive" && (
          <GoogleDriveSyncView
            books={books}
            notes={notes}
            projects={projects}
            onNavigate={navigateTo}
          />
        )}
      </main>

      {/* Scholarly Humble Footer bar element */}
      <footer className="bg-white border-t border-neutral-200 py-6 text-center text-xs text-neutral-400 mt-auto select-none shrink-0 font-serif">
        <p>MEMÓRIA DE LEITURA “LIVRO VIVO” — CONTRATO DE CONSAGRAÇÃO LITERÁRIA</p>
        <p className="text-[10px] font-mono mt-1 opacity-80 text-center">
          {userName} © 2026 | Arquitetura Intelectual & Organização Socrática Privada
        </p>
      </footer>

      {showProfileModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in text-left">
          <div className="bg-white max-w-sm w-full rounded-2xl p-6 border border-neutral-200 shadow-2xl space-y-4">
            <div>
              <h3 className="serif-title text-xl font-bold text-charcoal-900">Editar Perfil de Leitor</h3>
              <p className="text-xs text-neutral-400">Configure seu nome e área de interesse literário para personalizar o sistema.</p>
            </div>
            
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-neutral-750 block">Nome do Usuário</label>
                <input
                  type="text"
                  required
                  value={editNameInput}
                  onChange={(e) => setEditNameInput(e.target.value)}
                  className="w-full clay-input text-xs font-semibold"
                  placeholder="Ex: Bruno Sousa"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-neutral-750 block">Sua Ocupação / Perfil</label>
                <input
                  type="text"
                  value={editRoleInput}
                  onChange={(e) => setEditRoleInput(e.target.value)}
                  className="w-full clay-input text-xs font-semibold"
                  placeholder="Ex: Leitor Crítico, Estudante, Engenheiro..."
                />
              </div>

              <div className="flex justify-between items-center gap-2 pt-2 border-t border-neutral-100/70">
                <button
                  type="button"
                  onClick={() => {
                    handleGoogleSignOut();
                    setShowProfileModal(false);
                  }}
                  className="text-[10px] uppercase font-mono tracking-wider text-rose-600 hover:text-rose-800 font-bold bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-lg border border-rose-200 transition-colors cursor-pointer"
                >
                  Sair do Google
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowProfileModal(false)}
                    className="px-3 py-1.5 border border-neutral-200 text-neutral-500 rounded-lg text-xs font-semibold hover:bg-neutral-50 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-charcoal-900 border border-charcoal-900 text-white rounded-lg text-xs font-semibold hover:opacity-95 cursor-pointer"
                  >
                    Salvar Perfil
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
