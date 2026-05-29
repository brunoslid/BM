/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type BookStatus = 'Quero ler' | 'Lendo' | 'Pausado' | 'Finalizado';
export type BookType = 'Físico' | 'PDF' | 'Audiobook' | 'Print/Imagem';
export type ImportanceLevel = 'Baixa' | 'Média' | 'Alta' | 'Essencial';

export interface Book {
  id: string;
  title: string;
  author: string;
  publisher?: string;
  year?: string;
  language?: string;
  category: string;
  status: BookStatus;
  type: BookType;
  progressCurrent: number;
  progressTotal: number;
  progressPct: number;
  rating?: number;
  tags: string[];
  intentionPrimary?: string; // Tema principal
  intentionReason?: string;  // Motivo de leitura
  intentionExpectation?: string; // O que espera aprender
  dateStart?: string;
  dateEnd?: string;
  coverUrl?: string; // base64 or placeholder
  pdfFileName?: string; // if uploaded PDF
}

export interface Note {
  id: string;
  idBook: string;
  page?: number;
  chapter?: string;
  date: string;
  quoteOriginal: string; // Frase selecionada
  ocrRaw?: string;       // OCR bruto
  aiContext?: string;    // Contexto gerado por IA
  aiExplanation?: string; // Explicação simples
  aiRelation?: string;   // Relação com a vida / medicina / liderança
  aiPracticalApp?: string; // Aplicação prática
  personalEdit: string;  // Reflexões do usuário
  color?: string;        // 'Amarelo' | 'Azul' | 'Verde' | 'Vermelho' | 'Roxo' | 'Cinza'
  tags: string[];
  importance: ImportanceLevel;
  imagePageUrl?: string; // scan do print
  cardConfig?: {
    background: string; // 'minimalist' | 'open_book' | 'nature' | 'elegant_black' | 'raw_paper' | 'instagram'
    font: string; // 'Sans' | 'Serif' | 'Mono'
    size: number;
    showLogo: boolean;
    format: 'Story' | 'Feed' | 'Wallpaper' | 'Square' | 'A4';
  };
}

export interface ProjectOutlineItem {
  idNote: string;
  sectionNotes?: string;
}

export interface Project {
  id: string;
  title: string;
  type: 'Palestra' | 'Aula' | 'Post' | 'Sermão' | 'Roteiro' | 'Livro' | 'Outro';
  outlineList: ProjectOutlineItem[];
  compiledText?: string;
  dateCreated: string;
  targetExpectations?: string;
}

export interface SpacedReview {
  id: string;
  noteId: string;
  reviewsCount: number; // 0, 1(1 dia), 2(7 dias), 3(30 dias), 4(90 dias)
  nextReviewDate: string; // ISO date
  history: {
    date: string;
    level: number;
    diaryResponse?: string;
  }[];
}

export interface GlobalSearchMatch {
  note: Note;
  bookTitle: string;
  matchScore: number;
  aiExplanationOfRelation?: string;
}
