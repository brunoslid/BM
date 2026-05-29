/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from "react";
import { Book, Note, ImportanceLevel } from "../types";
import { 
  Camera, Upload, Sparkles, Wand2, ArrowRight, X, Image as ImageIcon, 
  HelpCircle, Eye, CheckCircle, Tag, Settings, Sliders 
} from "lucide-react";

interface CaptureViewProps {
  books: Book[];
  preselectedBookId?: string;
  pdfTextQuoteSelection?: string;
  pdfPage?: number;
  pdfChapter?: string;
  onSaveNote: (note: Omit<Note, "id" | "date">) => void;
  onNavigate: (screen: string, entityId?: string) => void;
}

const REASSURANCE_PHRASES = [
  "Ajustando as lentes e corrigindo ruídos de OCR...",
  "Lendo as entrelinhas intelectuais da página...",
  "Analisando pensamentos sob o escopo de liderança, fé e constância...",
  "Sintetizando analogias e ações práticas microscópicas...",
  "Cruzando o saber com a sua intenção de estudo original...",
  "Quase pronto! Organizando o rascunho em canais estruturados..."
];

export default function CaptureView({
  books, preselectedBookId, pdfTextQuoteSelection, pdfPage, pdfChapter, onSaveNote, onNavigate
}: CaptureViewProps) {
  const [selectedBookId, setSelectedBookId] = useState(preselectedBookId || books[0]?.id || "");
  const [method, setMethod] = useState<"camera" | "upload" | "text">(pdfTextQuoteSelection ? "text" : "upload");
  
  // Media capture variables
  const [imagePayload, setImagePayload] = useState<string | null>(null);
  const [manualText, setManualText] = useState(pdfTextQuoteSelection || "");
  const [isCapturingCam, setIsCapturingCam] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // IA Loading states
  const [loadingAI, setLoadingAI] = useState(false);
  const [activePhraseIndex, setActivePhraseIndex] = useState(0);
  const [iaResult, setIaResult] = useState<any | null>(null);

  // Form final state properties
  const [page, setPage] = useState<number>(pdfPage || 1);
  const [chapter, setChapter] = useState(pdfChapter || "Capítulo 1");
  const [personalEdit, setPersonalEdit] = useState("");
  const [color, setColor] = useState("Amarelo");
  const [importance, setImportance] = useState<ImportanceLevel>("Média");
  const [customTags, setCustomTags] = useState<string[]>([]);
  const [newTagInput, setNewTagInput] = useState("");

  const selectedBook = books.find((b) => b.id === selectedBookId);

  // Start webcam simulation
  const startCamera = async () => {
    setIsCapturingCam(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (e) {
      console.warn("Camera failed to start, using mock screenshot instead.", e);
      // Simulate snapshot in 1s
      setTimeout(() => {
        captureMockSnapshot();
      }, 1000);
    }
  };

  const captureMockSnapshot = () => {
    // Generate a beautiful solid background placeholder
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 480;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#2c2c2a";
      ctx.fillRect(0, 0, 640, 480);
      ctx.fillStyle = "#b29055";
      ctx.font = "bold 20px serif";
      ctx.fillText("LIVRO VIVO — FOTO DA PÁGINA DOCENTE", 50, 100);
      ctx.fillStyle = "#ffffff";
      ctx.font = "italic 16px sans-serif";
      ctx.fillText("Câmera Simulativa de Estudo Científico", 50, 150);
      ctx.fillText(`Livro Selecionado: ${selectedBook?.title || "Ginecologia"}`, 50, 200);
      ctx.fillText("Texto capturado com integridade.", 50, 250);
    }
    setImagePayload(canvas.toDataURL("image/png"));
    setIsCapturingCam(false);
  };

  const handleStopCam = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
    }
    setIsCapturingCam(false);
  };

  const handleCaptureSnapshot = () => {
    if (videoRef.current) {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      }
      setImagePayload(canvas.toDataURL("image/png"));
      handleStopCam();
    } else {
      captureMockSnapshot();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setImagePayload(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleProcessWithAI = async () => {
    setLoadingAI(true);
    setIaResult(null);

    // Rotate phrases to keep user reassured
    let phraseIdx = 0;
    const interval = setInterval(() => {
      phraseIdx = (phraseIdx + 1) % REASSURANCE_PHRASES.length;
      setActivePhraseIndex(phraseIdx);
    }, 2000);

    try {
      const bodyPayload = method === "text" 
        ? { sampleTextSelection: manualText }
        : { imageBase64: imagePayload };

      const resp = await fetch("/api/gemini/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyPayload)
      });
      const data = await resp.json();
      setIaResult(data);
      setCustomTags(data.tags || []);
    } catch (e) {
      console.error(e);
      alert("Falha ao comunicar com os serviços da IA.");
    } finally {
      clearInterval(interval);
      setLoadingAI(false);
    }
  };

  const handleSaveNoteAction = () => {
    if (!iaResult) return;
    onSaveNote({
      idBook: selectedBookId,
      page: Number(page),
      chapter,
      quoteOriginal: iaResult.quoteOriginal,
      ocrRaw: iaResult.ocrRaw,
      aiContext: iaResult.aiContext,
      aiExplanation: iaResult.aiExplanation,
      aiRelation: iaResult.aiRelation,
      aiPracticalApp: iaResult.aiPracticalApp,
      personalEdit,
      color,
      importance,
      tags: customTags,
      imagePageUrl: imagePayload || ""
    });
    
    // Clean states and redirect to book detals
    setIaResult(null);
    setImagePayload(null);
    setManualText("");
    setPersonalEdit("");
    onNavigate("book-details", selectedBookId);
  };

  const handleAddTag = () => {
    if (newTagInput.trim() && !customTags.includes(newTagInput.trim().toLowerCase())) {
      setCustomTags([...customTags, newTagInput.trim().toLowerCase()]);
      setNewTagInput("");
    }
  };

  const handleRemoveTag = (tag: string) => {
    setCustomTags(customTags.filter(t => t !== tag));
  };

  return (
    <div className="space-y-6 animate-fade-in text-left max-w-4xl mx-auto">
      <div>
        <h1 className="serif-title text-2xl md:text-3xl font-semibold text-charcoal-900">Capturar Novo Trecho</h1>
        <p className="text-sm text-neutral-500 mt-1">Sincronize páginas reais para transformar em fichamento e lições de vida.</p>
      </div>

      {!iaResult ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Method and Book Selector list */}
          <div className="clay-card p-6 bg-white space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-neutral-600 block">Estudar Qual Livro?</label>
              <select
                id="capture-book-select"
                value={selectedBookId}
                onChange={(e) => setSelectedBookId(e.target.value)}
                className="w-full clay-input text-xs font-medium outline-none"
              >
                {books.map((b) => (
                  <option key={b.id} value={b.id}>{b.title} ({b.author})</option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold text-neutral-600 block">Formato de Entrada</span>
              <div className="flex flex-col gap-2">
                {[
                  { id: "upload", label: "Subir Print / Imagem", desc: "Arraste fotos ou prints das páginas" },
                  { id: "camera", label: "Tirar Foto no Bloco", desc: "Ativar webcam ou câmera do celular" },
                  { id: "text", label: "Digitar ou Colar Trecho", desc: "Entrar com citação manual de teclado" }
                ].map((m) => (
                  <button
                    key={m.id}
                    id={`method-btn-${m.id}`}
                    type="button"
                    onClick={() => setMethod(m.id as any)}
                    className={`p-3 text-left rounded-lg border transition-all cursor-pointer ${
                      method === m.id 
                        ? "bg-charcoal-900 text-white border-charcoal-900 shadow-xs" 
                        : "bg-neutral-50 border-neutral-200 hover:bg-neutral-100/50"
                    }`}
                  >
                    <span className="text-xs font-bold block">{m.label}</span>
                    <span className={`text-[10px] leading-tight block mt-0.5 ${method === m.id ? "text-neutral-300" : "text-neutral-400"}`}>{m.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {selectedBook && (
              <div className="bg-amber-50/40 p-3 rounded-lg border border-amber-100/60 text-xs text-neutral-600 space-y-1">
                <strong className="text-gold uppercase font-mono text-[9px] block">Intenção de estudo ativa</strong>
                <p className="font-medium">Esperando aprender:</p>
                <p className="italic text-[11px]">“{selectedBook.intentionExpectation || "Sem metas previamente declaradas."}”</p>
              </div>
            )}
          </div>

          {/* Core Interactive Capture Box */}
          <div className="clay-card p-6 bg-white md:col-span-2 flex flex-col justify-between min-h-[400px]">
            {/* Input viewports based on method */}
            <div className="flex-1 flex flex-col justify-center">
              {method === "upload" && (
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-neutral-300 rounded-xl p-8 text-center hover:border-gold hover:bg-neutral-50 transition-all cursor-pointer space-y-4 my-2 flex-1 flex flex-col justify-center"
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    className="hidden"
                    accept="image/*"
                  />
                  {imagePayload ? (
                    <div className="relative max-w-xs mx-auto">
                      <img src={imagePayload} className="h-44 object-contain rounded border shadow-sm mx-auto" />
                      <button 
                        onClick={(e) => { e.stopPropagation(); setImagePayload(null); }}
                        className="absolute -top-2 -right-2 bg-charcoal-900 text-white rounded-full p-1"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Upload className="h-10 w-10 mx-auto text-neutral-300" />
                      <div>
                        <span className="text-xs font-bold block text-neutral-700">Arraste a captura da página</span>
                        <span className="text-[10px] text-neutral-400 block mt-0.5">Formatos suportados: PNG, JPG</span>
                      </div>
                      <button className="bg-neutral-100 border border-neutral-200 text-neutral-600 text-[10px] font-bold px-3 py-1.5 rounded uppercase pointer-events-none mt-2">Escolher Arquivo</button>
                    </div>
                  )}
                </div>
              )}

              {method === "camera" && (
                <div className="space-y-4 my-2 text-center flex-1 flex flex-col justify-center items-center">
                  {isCapturingCam ? (
                    <div className="space-y-3 w-full max-w-md">
                      <div className="relative rounded-lg overflow-hidden border border-neutral-300 bg-black aspect-video">
                        <video ref={videoRef} className="w-full h-full object-cover"></video>
                      </div>
                      <div className="flex gap-2 justify-center">
                        <button
                          onClick={handleStopCam}
                          className="bg-neutral-100 border text-neutral-600 text-xs px-3 py-1.5 rounded-lg cursor-pointer"
                        >
                          Cancelar
                        </button>
                        <button
                          onClick={handleCaptureSnapshot}
                          className="bg-charcoal-900 border text-white text-xs px-3 py-1.5 rounded-lg cursor-pointer"
                        >
                          Tirar Foto
                        </button>
                      </div>
                    </div>
                  ) : imagePayload ? (
                    <div className="relative max-w-xs">
                      <img src={imagePayload} className="h-44 object-contain rounded border shadow-sm mx-auto" />
                      <button 
                        onClick={() => setImagePayload(null)}
                        className="absolute -top-2 -right-2 bg-charcoal-900 text-white rounded-full p-1"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <button
                        onClick={startCamera}
                        className="bg-neutral-100 border border-neutral-200 hover:bg-neutral-200/50 p-6 rounded-xl flex flex-col items-center gap-2 cursor-pointer transition-all"
                      >
                        <Camera className="h-8 w-8 text-neutral-500" />
                        <span className="text-xs font-bold block text-neutral-700">Ativar Webcam / Câmera Integrada</span>
                      </button>
                      <p className="text-[10px] text-neutral-400 italic">Dispositivo físico emCloud Run sandbox: caso rejeitado, uma captura fotográfica simulada do livro será criada para testes.</p>
                    </div>
                  )}
                </div>
              )}

              {method === "text" && (
                <div className="space-y-2 my-2 flex-1 flex flex-col justify-center">
                  <label className="text-xs font-semibold text-neutral-700 block">Escreva ou cole a citação do livro *</label>
                  <textarea
                    id="capture-manual-text"
                    rows={6}
                    required
                    placeholder="Reflexão de ouro... Ex: Conhecimento bom é aquele que é compartilhado."
                    value={manualText}
                    onChange={(e) => setManualText(e.target.value)}
                    className="w-full clay-input text-xs font-serif leading-relaxed"
                  ></textarea>
                </div>
              )}
            </div>

            {/* Bottom Processing Control Button block */}
            <div className="border-t border-neutral-150 pt-4 flex justify-between items-center bg-white mt-auto">
              <span className="text-[10px] text-neutral-400 font-mono">ENERGIA DA ENGINE: GEMINI-3.5-FLASH</span>
              <button
                id="capture-btn-process"
                disabled={loadingAI || (method === "text" ? !manualText : !imagePayload)}
                onClick={handleProcessWithAI}
                className="bg-linear-to-r from-charcoal-900 to-amber-gold hover:from-neutral-800 hover:to-gold disabled:from-neutral-300 disabled:to-neutral-300 text-white text-xs font-semibold px-5 py-2.5 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <Sparkles className="h-4 w-4 text-gold" /> {loadingAI ? "Esmiuçando Página..." : "Processar com Gemini AI"}
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* IA Captured & OCR structural Note Editor workspace side */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Note Form Settings & Custom selections */}
          <div className="clay-card p-6 bg-white space-y-6">
            <h3 className="serif-title text-base font-bold text-neutral-800 pb-2 border-b border-neutral-100 flex items-center gap-1.5">
              <Sliders className="h-4.5 w-4.5 text-gold" /> Ajustes Básicos
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-neutral-700">Página</label>
                <input
                  id="form-note-page"
                  type="number"
                  value={page}
                  onChange={(e) => setPage(Number(e.target.value))}
                  className="w-full clay-input text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-neutral-700">Nível Crítico</label>
                <select
                  id="form-note-importance"
                  value={importance}
                  onChange={(e) => setImportance(e.target.value as ImportanceLevel)}
                  className="w-full clay-input text-xs outline-none"
                >
                  <option value="Baixa">Baixa</option>
                  <option value="Média">Média</option>
                  <option value="Alta">Alta</option>
                  <option value="Essencial">Essencial</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-neutral-700">Capítulo / Tópico</label>
              <input
                id="form-note-chapter"
                type="text"
                placeholder="Ex: Capítulo 4"
                value={chapter}
                onChange={(e) => setChapter(e.target.value)}
                className="w-full clay-input text-xs font-medium"
              />
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold text-neutral-600 block">Sinalizador de Cor</span>
              <div className="grid grid-cols-3 gap-1">
                {["Amarelo", "Verde", "Azul", "Vermelho", "Roxo", "Cinza"].map((cName) => (
                  <button
                    key={cName}
                    id={`color-sel-btn-${cName}`}
                    type="button"
                    onClick={() => setColor(cName)}
                    className={`p-1.5 rounded-lg text-[9px] font-mono border transition-all truncate text-center font-bold cursor-pointer ${
                      color === cName 
                        ? "bg-charcoal-900 border-charcoal-900 text-white shadow-xs" 
                        : "bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-50"
                    }`}
                  >
                    {cName}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-neutral-700 block">Tags Atribuídas</label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {customTags.map((t) => (
                  <span key={t} className="text-[10px] font-mono text-neutral-600 uppercase bg-neutral-100 px-2 py-0.5 rounded flex items-center gap-1">
                    #{t}
                    <button type="button" onClick={() => handleRemoveTag(t)}>
                      <X className="h-2.5 w-2.5 hover:text-rose-600 cursor-pointer" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-1.5">
                <input
                  id="form-note-add-tag-input"
                  type="text"
                  placeholder="Nova tag..."
                  value={newTagInput}
                  onChange={(e) => setNewTagInput(e.target.value)}
                  className="w-full clay-input text-xs"
                />
                <button
                  id="form-note-add-tag-btn"
                  type="button"
                  onClick={handleAddTag}
                  className="bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs px-2.5 rounded border"
                >
                  +
                </button>
              </div>
            </div>

            <div className="space-y-1 pt-4 border-t">
              <label className="text-xs font-semibold text-neutral-750 block">Suas Palavras / Atitude Diária</label>
              <textarea
                id="form-note-personal-edit"
                rows={4}
                required
                placeholder="Como isso se aplica à sua vida prática ou cirúrgica hoje? O Diário de Aplicação transforma o estudo em mudança real."
                value={personalEdit}
                onChange={(e) => setPersonalEdit(e.target.value)}
                className="w-full resize-none clay-input text-xs font-serif leading-relaxed"
              ></textarea>
            </div>
          </div>

          {/* AI Result Cards Preview */}
          <div className="md:col-span-2 space-y-6">
            <div className="clay-card p-6 bg-white space-y-5">
              <div className="flex justify-between items-center pb-3 border-b border-neutral-100">
                <div className="flex items-center gap-1 text-xs font-bold text-gold uppercase font-mono">
                  <Sparkles className="h-4 w-4 text-gold animate-pulse" /> IA inteligência analítica gerada
                </div>
                <span className="text-[9px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded font-mono font-bold">LIVRO VIVO OCR</span>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-mono tracking-wider text-neutral-400 block font-bold">Fichamento Elegante sugerido</span>
                  <input
                    id="form-note-ai-title"
                    type="text"
                    value={iaResult.title}
                    onChange={(e) => setIaResult({ ...iaResult, title: e.target.value })}
                    className="serif-title text-xl font-bold clay-input w-full"
                  />
                </div>

                <div className="space-y-1 text-xs">
                  <span className="text-[10px] uppercase font-mono tracking-wider text-neutral-400 block font-bold">Frase Selecionada (Frase de Ouro)</span>
                  <textarea
                    id="form-note-ai-quote"
                    rows={2}
                    value={iaResult.quoteOriginal}
                    onChange={(e) => setIaResult({ ...iaResult, quoteOriginal: e.target.value })}
                    className="w-full clay-input text-xs font-serif leading-relaxed italic bg-amber-50/20 border-amber-200 font-bold"
                  />
                </div>

                {iaResult.ocrRaw && (
                  <details className="text-xs text-neutral-500 bg-neutral-50 p-2.5 rounded-lg border border-neutral-100">
                    <summary className="cursor-pointer font-semibold uppercase font-mono text-[9px] tracking-wider outline-none select-none">Mostrar OCR Bruto corrigido</summary>
                    <p className="mt-2 text-justify select-text leading-relaxed p-1">{iaResult.ocrRaw}</p>
                  </details>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
                  <div className="p-4 bg-neutral-50 border rounded-lg space-y-1.5">
                    <strong className="text-gold uppercase font-mono text-[9px] block">Contexto Literário / Filosófico</strong>
                    <p className="text-neutral-600 leading-relaxed text-justify">{iaResult.aiContext}</p>
                  </div>

                  <div className="p-4 bg-emerald-50/30 border border-emerald-100 rounded-lg space-y-1.5">
                    <strong className="text-emerald-700 uppercase font-mono text-[9px] block">Relação Clínica e Legado de Ensino</strong>
                    <p className="text-neutral-600 leading-relaxed text-justify">{iaResult.aiRelation}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 bg-blue-50/20 border border-blue-100 rounded-lg space-y-1.5">
                    <strong className="text-blue-700 uppercase font-mono text-[9px] block">Analogia Simples de Fixação</strong>
                    <p className="text-neutral-600 leading-relaxed text-justify">{iaResult.aiExplanation}</p>
                  </div>

                  <div className="p-4 bg-rose-50/20 border border-rose-100 rounded-lg space-y-1.5">
                    <strong className="text-rose-700 uppercase font-mono text-[9px] block">Micro-Plano de Ação Hoje</strong>
                    <p className="text-neutral-700 leading-relaxed font-bold">{iaResult.aiPracticalApp}</p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-neutral-150 flex justify-between items-center text-xs">
                <button
                  id="final-note-close"
                  onClick={() => setIaResult(null)}
                  className="px-4 py-2 border hover:bg-neutral-50 text-neutral-600 rounded-lg cursor-pointer"
                >
                  Voltar
                </button>
                <button
                  id="final-note-save"
                  onClick={handleSaveNoteAction}
                  className="bg-charcoal-900 hover:bg-neutral-800 text-white font-semibold px-4 py-2 rounded-lg cursor-pointer flex items-center gap-1.5"
                >
                  Salvar Fichamento na Memory <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dynamic Fullscreen IA loading Screen indicator */}
      {loadingAI && (
        <div className="fixed inset-0 bg-charcoal-900/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-white text-center z-50">
          <div className="space-y-6 max-w-md">
            <div className="relative w-16 h-16 mx-auto">
              <div className="absolute inset-0 rounded-full border-4 border-neutral-700"></div>
              <div className="absolute inset-0 rounded-full border-4 border-t-transparent border-gold animate-spin"></div>
            </div>
            
            <div className="space-y-2 animate-pulse">
              <h3 className="serif-title text-xl text-gold font-bold flex items-center justify-center gap-2">
                <Sparkles className="h-5 w-5 animate-bounce" /> Gemini AI Consultando
              </h3>
              <p className="text-xs text-neutral-400 font-mono tracking-wider">Métrica de Fichamento Científico Ativa</p>
            </div>

            <div className="bg-charcoal-800/80 p-4 rounded-xl border border-neutral-750 text-xs italic text-neutral-300">
              “{REASSURANCE_PHRASES[activePhraseIndex]}”
            </div>
            
            <p className="text-[10px] text-neutral-500">Estamos utilizando modelos avançados do gemini-3.5-flash.</p>
          </div>
        </div>
      )}
    </div>
  );
}
