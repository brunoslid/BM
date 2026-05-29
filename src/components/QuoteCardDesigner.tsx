/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Note, Book } from "../types";
import { 
  ArrowLeft, Palette, Type, Sliders, Image as ImageIcon, Download, 
  Check, ToggleLeft, ToggleRight, Sparkles, Layout, Eye, Camera 
} from "lucide-react";
import confetti from "canvas-confetti";
import html2canvas from "html2canvas";

interface QuoteCardDesignerProps {
  notes: Note[];
  books: Book[];
  preselectedNoteId?: string;
  onNavigate: (screen: string, entityId?: string) => void;
  userName?: string;
}

const BG_PRESETS: Record<string, { label: string; class: string; textClass: string; borderClass: string }> = {
  "minimalist": { 
    label: "Minimalista", 
    class: "bg-[#FAFAF9] border-neutral-200", 
    textClass: "text-[#1C1917]", 
    borderClass: "border-neutral-300" 
  },
  "open_book": { 
    label: "Livro Aberto", 
    class: "bg-linear-to-b from-[#FDFBF7] to-[#F5ECE1] border-[#EADFC9]", 
    textClass: "text-[#5C4D3C]", 
    borderClass: "border-[#DFD2B7]" 
  },
  "nature": { 
    label: "Sopro da Natureza", 
    class: "bg-linear-to-tr from-[#E6F4EA] via-[#F4F9F4] to-[#FFF9E6] border-emerald-100", 
    textClass: "text-[#1E4620]", 
    borderClass: "border-emerald-200" 
  },
  "elegant_black": { 
    label: "Preto Elegante", 
    class: "bg-[#1C1C1A] border-[#3F3F3A]", 
    textClass: "text-[#F5F5F0]", 
    borderClass: "border-amber-500/30" 
  },
  "raw_paper": { 
    label: "Papel Envelhecido", 
    class: "bg-[#F3EFE0] border-[#D4CBB3] relative before:absolute before:inset-0 before:opacity-5 before:bg-[radial-gradient(#000_10%,transparent_11%)] before:[background-size:10px_10px]", 
    textClass: "text-[#2B2A20]", 
    borderClass: "border-[#C5BBA1]" 
  },
  "instagram": { 
    label: "Instagram Bold", 
    class: "bg-[#4C1D95] border-[#6D28D9]", 
    textClass: "text-[#EDE9FE]", 
    borderClass: "border-[#7C3AED]" 
  }
};

const FORMATS: Record<string, { label: string; ratio: string; style: React.CSSProperties }> = {
  "Square": { label: "Feed / Quadrado (1:1)", ratio: "aspect-square", style: { width: "100%", maxWidth: "340px" } },
  "Story": { label: "Stories (9:16)", ratio: "aspect-9/16", style: { width: "100%", maxWidth: "270px" } },
  "Wallpaper": { label: "Wallpaper Celular", ratio: "aspect-9/16", style: { width: "100%", maxWidth: "270px" } },
  "A4": { label: "Folha A4", ratio: "aspect-1/1.4", style: { width: "100%", maxWidth: "290px" } }
};

export default function QuoteCardDesigner({ notes, books, preselectedNoteId, onNavigate, userName }: QuoteCardDesignerProps) {
  // Select active note
  const [activeNoteId, setActiveNoteId] = useState(preselectedNoteId || notes[0]?.id || "");
  const [bgPreset, setBgPreset] = useState("open_book");
  const [fontFamily, setFontFamily] = useState("Serif");
  const [fontSize, setFontSize] = useState(16);
  const [showWatermark, setShowWatermark] = useState(true);
  const [selectedFormat, setSelectedFormat] = useState("Square");
  const [userCustomPhrase, setUserCustomPhrase] = useState("");
  const [isExporting, setIsExporting] = useState(false);

  // New states for complete custom branding/identity
  const [watermarkTitle, setWatermarkTitle] = useState("LIVRO VIVO — MEMÓRIA");
  const [instagramHandle, setInstagramHandle] = useState(() => {
    return "@" + (userName?.toLowerCase().replace(/\s+/g, "") || "brunomesousa");
  });

  const activeNote = notes.find((n) => n.id === activeNoteId);
  const activeBook = activeNote ? books.find((b) => b.id === activeNote.idBook) : undefined;
  const textToDisplay = userCustomPhrase || activeNote?.quoteOriginal || "Escolha uma frase ou digite uma reflexão para criar seu card literário.";

  const handleApplyPreset = (pKey: string) => {
    setBgPreset(pKey);
  };

  const handleExportCard = async () => {
    setIsExporting(true);
    try {
      const element = document.getElementById("designer-canvas-preview");
      if (!element) throw new Error("Preview element not found");

      // Set scale = 3 for extremely sharp high-density pixel rendering (Instagram-ready)
      const canvas = await html2canvas(element, {
        useCORS: true,
        scale: 3, 
        backgroundColor: null,
        logging: false,
        onclone: (clonedDoc) => {
          // Ensure cloned card is fully visible during capture
          const clonedEl = clonedDoc.getElementById("designer-canvas-preview");
          if (clonedEl) {
            clonedEl.style.transform = "none";
          }
        }
      });

      const imgData = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = imgData;

      const cleanTitle = (activeBook?.title || "Citacao")
        .replace(/[^a-z0-9]/gi, "_")
        .toLowerCase()
        .slice(0, 15);

      link.download = `LivroVivo_${cleanTitle}_${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      confetti({
        particleCount: 65,
        spread: 80,
        origin: { y: 0.8 }
      });
    } catch (e) {
      console.error("Erro ao renderizar e baixar o card:", e);
      alert("Ocorreu um erro ao exportar o card. Por favor, tente novamente.");
    } finally {
      setIsExporting(false);
    }
  };

  const activePreset = BG_PRESETS[bgPreset] || BG_PRESETS["open_book"];
  const selectFormatDetails = FORMATS[selectedFormat] || FORMATS["Square"];

  return (
    <div className="space-y-6 animate-fade-in text-left">
      <div className="flex justify-between items-center bg-white p-3 border border-neutral-200 rounded-lg">
        <button
          onClick={() => {
            if (activeNote) {
              onNavigate("book-details", activeNote.idBook);
            } else {
              onNavigate("dashboard");
            }
          }}
          className="text-xs text-neutral-600 hover:text-charcoal-900 font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar ao Livro
        </button>
        <span className="text-xs block text-neutral-400 font-mono">
          ATELIER VISUAL LITERÁRIO
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        {/* Left column: Visual Controls and Presets */}
        <div className="space-y-6">
          <div className="clay-card p-6 bg-white space-y-6">
            <div>
              <h2 className="serif-title text-lg font-bold text-charcoal-900 leading-tight">Mesa de Design de Cards</h2>
              <p className="text-xs text-neutral-400 mt-0.5">Crie belas peças visuais para seus posts, wallpapers ou relatórios.</p>
            </div>

            {/* Note Selector */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-neutral-700 block">Escolher Citação Histórica</label>
              <select
                id="designer-note-select"
                value={activeNoteId}
                onChange={(e) => {
                  setActiveNoteId(e.target.value);
                  setUserCustomPhrase("");
                }}
                className="w-full clay-input text-xs font-semibold overflow-ellipsis"
              >
                {notes.map((n) => (
                  <option key={n.id} value={n.id}>“{n.quoteOriginal.substring(0, 50)}...”</option>
                ))}
              </select>
            </div>

            {/* Free form editor */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-neutral-700 block">Personalizar Texto do Card (Opcional)</label>
              <textarea
                id="designer-text-custom"
                rows={3}
                placeholder="Insira sua citação manualmente..."
                value={userCustomPhrase}
                onChange={(e) => setUserCustomPhrase(e.target.value)}
                className="w-full clay-input text-xs font-serif leading-relaxed"
              ></textarea>
            </div>

            {/* Background Presets */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-neutral-700 block flex items-center gap-1">
                <Palette className="h-3.5 w-3.5 text-gold" /> Estilo de Fundo
              </span>
              <div className="grid grid-cols-3 gap-2">
                {Object.keys(BG_PRESETS).map((pKey) => (
                  <button
                    key={pKey}
                    id={`preset-btn-${pKey}`}
                    onClick={() => handleApplyPreset(pKey)}
                    className={`px-2.5 py-1.5 rounded-lg text-[10px] font-medium border text-center transition-all cursor-pointer ${
                      bgPreset === pKey 
                        ? "bg-charcoal-900 text-white border-charcoal-900 shadow-xs" 
                        : "bg-neutral-50 border-neutral-200 text-neutral-600 hover:bg-neutral-100/50"
                    }`}
                  >
                    {BG_PRESETS[pKey].label}
                  </button>
                ))}
              </div>
            </div>

            {/* Typography adjustments */}
            <div className="space-y-4 pt-4 border-t border-neutral-150">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-neutral-750 block flex items-center gap-1">
                    <Type className="h-3.5 w-3.5 text-neutral-500" /> Fonte
                  </label>
                  <select
                    id="designer-font-select"
                    value={fontFamily}
                    onChange={(e) => setFontFamily(e.target.value)}
                    className="w-full clay-input text-xs"
                  >
                    <option value="Sans">Inter Sans</option>
                    <option value="Serif">Playfair Serif</option>
                    <option value="Mono">JetBrains Mono</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <span className="text-xs font-semibold text-neutral-750 block flex items-center gap-1">
                    <Sliders className="h-3.5 w-3.5 text-neutral-400" /> Tamanho ({fontSize}px)
                  </span>
                  <input
                    id="designer-size-range"
                    type="range"
                    min="11"
                    max="28"
                    value={fontSize}
                    onChange={(e) => setFontSize(Number(e.target.value))}
                    className="w-full h-1 bg-neutral-200 rounded-lg appearance-none cursor-pointer accent-gold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-neutral-750 block">Formato / Proporção</label>
                  <select
                    id="designer-format-select"
                    value={selectedFormat}
                    onChange={(e) => setSelectedFormat(e.target.value)}
                    className="w-full clay-input text-xs outline-none"
                  >
                    {Object.keys(FORMATS).map((fKey) => (
                      <option key={fKey} value={fKey}>{FORMATS[fKey].label}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-neutral-700 block">Mostrar Nome/Logo</label>
                  <button
                    id="designer-watermark-toggle"
                    type="button"
                    onClick={() => setShowWatermark(!showWatermark)}
                    className="flex items-center gap-1 px-3 py-1.5 bg-neutral-50 hover:bg-neutral-100 border text-neutral-600 rounded-lg text-xs font-semibold cursor-pointer w-full text-center justify-center transition-colors"
                  >
                    {showWatermark ? "Sim (Ativo)" : "Não (Desativo)"}
                  </button>
                </div>
              </div>

              {/* Custom branding fields */}
              {showWatermark && (
                <div className="space-y-3 pt-3 border-t border-neutral-150 animate-fade-in">
                  <span className="text-[11px] font-bold text-neutral-750 uppercase tracking-wider font-mono block">Assinatura do Instagram</span>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] text-neutral-400 font-mono block">Texto do Logo</label>
                      <input 
                        type="text" 
                        value={watermarkTitle}
                        onChange={(e) => setWatermarkTitle(e.target.value)}
                        className="w-full clay-input text-xs py-1.5 px-2.5 font-bold"
                        placeholder="LIVRO VIVO — MEMÓRIA"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-neutral-400 font-mono block">Arroba @</label>
                      <input 
                        type="text" 
                        value={instagramHandle}
                        onChange={(e) => setInstagramHandle(e.target.value)}
                        className="w-full clay-input text-xs py-1.5 px-2.5"
                        placeholder="@brunomesousa"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right column: High Fidelity Preview Canvas Render */}
        <div className="space-y-4 flex flex-col items-center">
          <span className="text-xs font-mono font-bold text-neutral-400 uppercase tracking-widest block self-start">
            live preview do card
          </span>

          {/* Interactive Card Canvas Container */}
          <div 
            id="designer-canvas-preview"
            className={`clay-card rounded-2xl p-8 border-2 shadow-2xl flex flex-col justify-between overflow-hidden relative transition-all duration-300 ${activePreset.class} ${selectFormatDetails.ratio}`}
            style={{ ...selectFormatDetails.style }}
          >
            {/* Elegant Quotation marks icon */}
            <span className={`text-5xl font-serif leading-none absolute top-4 left-6 opacity-15 select-none ${activePreset.textClass}`}>
              “
            </span>

            {/* Inner quote text and citation */}
            <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-4 space-y-4">
              <p 
                className={`text-center font-medium leading-relaxed tracking-wide text-justify italic ${activePreset.textClass} ${
                  fontFamily === "Sans" ? "font-sans" :
                  fontFamily === "Mono" ? "font-mono" :
                  "font-serif"
                }`}
                style={{ fontSize: `${fontSize}px` }}
              >
                “{textToDisplay}”
              </p>

              {/* Explicit Citation containing Author & Book title below the quote at all times */}
              <div className="text-center mt-2 animate-fade-in w-full">
                <p className={`text-[12.5px] font-sans tracking-wider font-bold opacity-90 ${activePreset.textClass}`}>
                  — {activeBook ? activeBook.author : "Leitor Consciente"}
                </p>
                <p className={`text-[10.5px] italic font-serif opacity-75 mt-0.5 ${activePreset.textClass}`}>
                  {activeBook ? activeBook.title : "Reflexão Própria"} {activeNote?.page ? `• Pág. ${activeNote.page}` : ""}
                </p>
              </div>
            </div>

            {/* Bottom branding panel if enabled */}
            {showWatermark && (
              <div className={`relative z-10 flex flex-col justify-end items-center pt-3 border-t ${activePreset.borderClass} text-center`}>
                <span className={`font-mono text-[9px] font-bold tracking-widest uppercase opacity-75 ${activePreset.textClass}`}>
                  {watermarkTitle}
                </span>
                <span className={`text-[9px] font-sans opacity-60 mt-0.5 ${activePreset.textClass}`}>
                  {instagramHandle}
                </span>
              </div>
            )}
          </div>

          <div className="pt-2 w-full max-w-sm flex flex-col gap-2">
            <button
              id="designer-btn-export"
              disabled={isExporting}
              onClick={handleExportCard}
              className="w-full bg-linear-to-r from-charcoal-900 to-amber-gold hover:from-neutral-800 hover:to-gold disabled:opacity-50 text-white text-xs font-bold py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-lg"
            >
              <Download className="h-4 w-4 text-gold" /> {isExporting ? "Exportando Resolução..." : "Salvar Card como Imagem"}
            </button>
            <p className="text-[10px] text-neutral-400 block text-center italic">Formulação de pixel calibrada para arquivamento no Stories do Instagram ou Wallpaper de alta densidade.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
