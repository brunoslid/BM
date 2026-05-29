/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { Note, ImportanceLevel } from "../types";
import { ArrowLeft, Save, Sparkles, X, Plus, Calendar, Tag, ShieldCheck } from "lucide-react";

interface NoteEditorProps {
  note: Note;
  bookTitle: string;
  onUpdateNote: (id: string, updates: Partial<Note>) => void;
  onNavigate: (screen: string, entityId?: string) => void;
}

export default function NoteEditor({ note, bookTitle, onUpdateNote, onNavigate }: NoteEditorProps) {
  const [quoteOriginal, setQuoteOriginal] = useState(note.quoteOriginal);
  const [personalEdit, setPersonalEdit] = useState(note.personalEdit);
  const [page, setPage] = useState<number>(note.page || 0);
  const [chapter, setChapter] = useState(note.chapter || "");
  const [color, setColor] = useState(note.color || "Amarelo");
  const [importance, setImportance] = useState<ImportanceLevel>(note.importance);
  const [tags, setTags] = useState<string[]>(note.tags || []);
  const [tagInput, setTagInput] = useState("");

  const handleUpdate = () => {
    onUpdateNote(note.id, {
      quoteOriginal,
      personalEdit,
      page: Number(page),
      chapter,
      color,
      importance,
      tags
    });
    onNavigate("book-details", note.idBook);
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim().toLowerCase())) {
      setTags([...tags, tagInput.trim().toLowerCase()]);
      setTagInput("");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in text-left max-w-3xl mx-auto">
      <div className="flex justify-between items-center bg-white p-3 border border-neutral-200 rounded-lg shrink-0">
        <button
          id="editor-back-btn"
          onClick={() => onNavigate("book-details", note.idBook)}
          className="text-xs text-neutral-600 hover:text-charcoal-900 font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" /> Cancelar Edição
        </button>
        <span className="text-xs text-neutral-400 font-mono">
          Livro: <strong>{bookTitle}</strong>
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Settings block Column */}
        <div className="clay-card p-6 bg-white space-y-6">
          <h3 className="serif-title text-base font-bold text-neutral-800 pb-2 border-b">Ficha da Anotação</h3>
          
          <div className="space-y-1">
            <label className="text-xs font-semibold text-neutral-700 block">Página</label>
            <input
              id="edit-note-page"
              type="number"
              value={page}
              onChange={(e) => setPage(Number(e.target.value))}
              className="w-full clay-input text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-neutral-700 block">Capítulo</label>
            <input
              id="edit-note-chapter"
              type="text"
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
              className="w-full clay-input text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-neutral-700 block">Importância</label>
            <select
              id="edit-note-importance"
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

          <div className="space-y-2">
            <span className="text-xs font-semibold text-neutral-700 block">Cor da Marcação</span>
            <div className="grid grid-cols-3 gap-1">
              {["Amarelo", "Verde", "Azul", "Vermelho", "Roxo", "Cinza"].map((col) => (
                <button
                  key={col}
                  id={`edit-color-btn-${col}`}
                  onClick={() => setColor(col)}
                  className={`p-1 text-[9px] font-mono border rounded ${
                    color === col ? "bg-charcoal-900 border-charcoal-900 text-white" : "bg-neutral-50 hover:bg-neutral-100"
                  }`}
                >
                  {col}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Content Details Column */}
        <div className="md:col-span-2 clay-card p-6 bg-white space-y-5">
          <h3 className="serif-title text-base font-bold text-neutral-850 pb-2 border-b">Texto & Notas do Fichamento</h3>

          <div className="space-y-1 text-xs">
            <label className="text-xs font-semibold text-neutral-700 block">Frase Fiel do Livro (Quote Central)</label>
            <textarea
              id="edit-note-quote"
              rows={3}
              value={quoteOriginal}
              onChange={(e) => setQuoteOriginal(e.target.value)}
              className="w-full clay-input text-xs font-serif leading-relaxed italic pr-2"
            />
          </div>

          <div className="space-y-1 text-xs">
            <label className="text-xs font-semibold text-neutral-700 block">Minha Reflexão / Diário de Aplicação</label>
            <textarea
              id="edit-note-personal"
              rows={5}
              value={personalEdit}
              onChange={(e) => setPersonalEdit(e.target.value)}
              className="w-full clay-input text-xs leading-relaxed font-sans"
              placeholder="Descreva como aplicar essa citação no cotidiano..."
            />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-neutral-700 block">Tags</span>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((t) => (
                <span key={t} className="text-[10px] font-mono text-neutral-600 bg-neutral-100 px-2 py-0.5 rounded flex items-center gap-1">
                  #{t}
                  <button onClick={() => setTags(tags.filter(tg => tg !== t))}>
                    <X className="h-2.5 w-2.5 hover:text-rose-600" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-1.5 w-48">
              <input
                id="edit-note-tag-input"
                type="text"
                placeholder="Adicionar tag..."
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                className="w-full clay-input text-xs"
              />
              <button
                id="edit-note-tag-add-btn"
                onClick={handleAddTag}
                className="bg-neutral-100 border px-3 text-xs font-bold rounded"
              >
                +
              </button>
            </div>
          </div>

          {note.aiContext && (
            <div className="bg-neutral-50 p-4 rounded-xl border space-y-1 mt-4">
              <span className="font-mono text-[9px] text-neutral-400 font-bold uppercase tracking-wider block">Contexto original consolidado pela IA</span>
              <p className="text-xs text-neutral-600 text-justify leading-relaxed italic">“{note.aiContext}”</p>
            </div>
          )}

          <div className="pt-4 border-t flex justify-end">
            <button
              id="edit-note-save-btn"
              onClick={handleUpdate}
              className="bg-charcoal-900 hover:bg-neutral-800 text-white font-semibold text-xs px-5 py-2.5 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-md"
            >
              <Save className="h-4 w-4" /> Salvar Fichamento Atualizado
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
