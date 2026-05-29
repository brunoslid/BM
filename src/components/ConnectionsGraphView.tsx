/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { Book, Note } from "../types";
import { 
  Sparkles, Layers, RefreshCw, ZoomIn, Info, BookOpen, ExternalLink, Activity, ArrowRight 
} from "lucide-react";

interface ConnectionsGraphViewProps {
  books: Book[];
  notes: Note[];
  onNavigate: (screen: string, entityId?: string) => void;
}

interface GraphData {
  nodes: { id: string; name: string; type: "book" | "tag"; count?: number }[];
  links: { source: string; target: string; weight: number }[];
}

export default function ConnectionsGraphView({ books, notes, onNavigate }: ConnectionsGraphViewProps) {
  const [loading, setLoading] = useState(false);
  const [graph, setGraph] = useState<GraphData | null>(null);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);

  const fetchConnections = async () => {
    setLoading(true);
    try {
      const resp = await fetch("/api/gemini/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" }
      });
      const data = await resp.json();
      
      // Translate backend fields ("label" -> "name", "concept"/"tag" -> "tag", "value"/"weight" -> "weight")
      const normalizedNodes = (data.nodes || []).map((n: any) => ({
        id: n.id,
        name: n.name || n.label || "",
        type: (n.type === "concept" || n.type === "tag") ? ("tag" as const) : ("book" as const),
        count: n.count || (n.radius ? Math.round(n.radius / 5) : 1)
      }));
      
      const normalizedLinks = (data.links || []).map((l: any) => ({
        source: l.source,
        target: l.target,
        weight: l.weight || l.value || 1,
        explanation: l.explanation || ""
      }));
      
      setGraph({ nodes: normalizedNodes, links: normalizedLinks });
    } catch (e) {
      console.error(e);
      // Fallback static connection generation logic
      generateStaticConnections();
    } finally {
      setLoading(false);
    }
  };

  const generateStaticConnections = () => {
    // Generate nodes
    const bookNodes = books.map(b => ({ id: b.id, name: b.title, type: "book" as const, count: notes.filter(n => n.idBook === b.id).length }));
    
    // Extract unique tags/concepts
    const uniqueTags = Array.from(new Set(notes.flatMap(n => n.tags)));
    const tagNodes = uniqueTags.map(t => ({ id: t, name: `#${t}`, type: "tag" as const, count: notes.filter(n => n.tags.includes(t)).length }));

    const nodes = [...bookNodes, ...tagNodes];

    // Compute links between books and tags based on note memberships
    const links: { source: string; target: string; weight: number }[] = [];
    notes.forEach(note => {
      note.tags.forEach(t => {
        const existingLink = links.find(l => l.source === note.idBook && l.target === t);
        if (existingLink) {
          existingLink.weight += 1;
        } else {
          links.push({ source: note.idBook, target: t, weight: 1 });
        }
      });
    });

    setGraph({ nodes, links });
  };

  useEffect(() => {
    fetchConnections();
  }, [books, notes]);

  // Layout node coordinates cleanly to avoid forced-directed math browser crashes in iframes.
  // We place Books in Left Column and tags/concepts in Right Column.
  // Draw elegant smooth bezier links between them.
  const bookNodes = graph?.nodes.filter(n => n.type === "book") || [];
  const tagNodes = graph?.nodes.filter(n => n.type === "tag") || [];

  const leftX = 80;
  const rightX = 420;
  
  const heightMultiplier = 75;
  const layoutHeight = Math.max(400, Math.max(bookNodes.length, tagNodes.length) * heightMultiplier);

  const getBookY = (idx: number) => {
    const total = bookNodes.length;
    if (total <= 1) return layoutHeight / 2;
    return 40 + (idx * (layoutHeight - 80)) / (total - 1);
  };

  const getTagY = (idx: number) => {
    const total = tagNodes.length;
    if (total <= 1) return layoutHeight / 2;
    return 40 + (idx * (layoutHeight - 80)) / (total - 1);
  };

  // Find connections for selected or hovered item to highlight its strands
  const highlightedLinks = graph?.links.filter(l => {
    const filterTerm = hoveredNode || selectedNode;
    if (!filterTerm) return false;
    return l.source === filterTerm || l.target === filterTerm;
  }) || [];

  const activeNodeDetails = graph?.nodes.find(n => n.id === (selectedNode || hoveredNode));
  const activeNodeNotes = activeNoteList();

  function activeNoteList() {
    if (!activeNodeDetails) return [];
    if (activeNodeDetails.type === "book") {
      return notes.filter(n => n.idBook === activeNodeDetails.id);
    } else {
      return notes.filter(n => n.tags.includes(activeNodeDetails.id));
    }
  }

  return (
    <div className="space-y-6 animate-fade-in text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="serif-title text-2xl md:text-3xl font-semibold text-charcoal-900">Mapa de Constelação de Conceitos</h1>
          <p className="text-sm text-neutral-500 mt-1">Veja conexões invisíveis mapeadas instantaneamente pela inteligência de cruzamentos.</p>
        </div>

        <button
          id="graph-btn-refresh"
          disabled={loading}
          onClick={fetchConnections}
          className="bg-white hover:bg-neutral-50 border border-neutral-200 text-neutral-700 text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs shrink-0"
        >
          <RefreshCw className={`h-4.5 w-4.5 text-gold ${loading ? "animate-spin" : ""}`} /> Sincronizar Mapa de IA
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left SVG mapping Graph Visualizer canvas column */}
        <div className="lg:col-span-2 space-y-4">
          <div className="clay-card p-6 bg-white overflow-x-auto select-none relative">
            <div className="absolute top-4 left-4 bg-neutral-900 text-white border border-neutral-750 text-[9px] font-mono tracking-widest px-2.5 py-1 rounded shadow-xs uppercase font-bold select-none">
              audit estrutural literário
            </div>

            <svg 
              id="connections-svg-canvas"
              className="w-full min-w-[500px]" 
              height={layoutHeight}
              viewBox={`0 0 500 ${layoutHeight}`}
            >
              {/* Draw Connections links */}
              {graph?.links.map((link, idx) => {
                const bIdx = bookNodes.findIndex(n => n.id === link.source);
                const tIdx = tagNodes.findIndex(n => n.id === link.target);
                if (bIdx === -1 || tIdx === -1) return null;

                const y1 = getBookY(bIdx);
                const y2 = getTagY(tIdx);

                const hoverOrSelectedFilter = hoveredNode || selectedNode;
                const isMyLink = hoverOrSelectedFilter && (link.source === hoverOrSelectedFilter || link.target === hoverOrSelectedFilter);
                const strokeColor = isMyLink ? "#b29055" : "#e5e5e0";
                const strokeWidth = isMyLink ? 2.5 : 1 + link.weight * 0.4;
                const strokeOpacity = hoverOrSelectedFilter ? (isMyLink ? 0.95 : 0.1) : 0.55;

                return (
                  <path
                    key={idx}
                    d={`M ${leftX} ${y1} C ${(leftX + rightX) / 2} ${y1}, ${(leftX + rightX) / 2} ${y2}, ${rightX} ${y2}`}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={strokeWidth}
                    strokeOpacity={strokeOpacity}
                    className="transition-all duration-300"
                  />
                );
              })}

              {/* Draw Left nodes: Books */}
              {bookNodes.map((n, idx) => {
                const y = getBookY(idx);
                const isHovered = hoveredNode === n.id;
                const isSelected = selectedNode === n.id;
                const circleRadius = isHovered || isSelected ? 8 : 5.5;

                return (
                  <g 
                    key={n.id}
                    onMouseEnter={() => setHoveredNode(n.id)}
                    onMouseLeave={() => setHoveredNode(null)}
                    onClick={() => setSelectedNode(isSelected ? null : n.id)}
                    className="cursor-pointer group"
                  >
                    <circle
                      cx={leftX}
                      cy={y}
                      r={circleRadius}
                      fill={isHovered || isSelected ? "#b29055" : "#1c1c1a"}
                      className="transition-all duration-200"
                    />
                    <text
                      x={leftX - 14}
                      y={y + 4}
                      textAnchor="end"
                      className={`text-[10px] select-none pointer-events-none transition-all ${
                        isHovered || isSelected ? "fill-gold font-bold" : "fill-neutral-600 font-medium"
                      }`}
                    >
                      {n.name.length > 25 ? `${n.name.substring(0, 23)}...` : n.name}
                    </text>
                  </g>
                );
              })}

              {/* Draw Right nodes: Concepts/Tags */}
              {tagNodes.map((n, idx) => {
                const y = getTagY(idx);
                const isHovered = hoveredNode === n.id;
                const isSelected = selectedNode === n.id;
                const circleRadius = isHovered || isSelected ? 8 : 5.5;

                return (
                  <g 
                    key={n.id}
                    onMouseEnter={() => setHoveredNode(n.id)}
                    onMouseLeave={() => setHoveredNode(null)}
                    onClick={() => setSelectedNode(isSelected ? null : n.id)}
                    className="cursor-pointer group"
                  >
                    <circle
                      cx={rightX}
                      cy={y}
                      r={circleRadius}
                      fill={isHovered || isSelected ? "#b29055" : "#b29055"}
                      className="transition-all duration-200"
                    />
                    <text
                      x={rightX + 14}
                      y={y + 4}
                      textAnchor="start"
                      className={`text-[10px] font-mono tracking-wider select-none pointer-events-none transition-all uppercase ${
                        isHovered || isSelected ? "fill-neutral-900 font-bold" : "fill-neutral-500 font-medium"
                      }`}
                    >
                      {n.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="flex gap-1.5 items-center text-[11px] text-neutral-400 font-mono pl-3">
            <Info className="h-3.5 w-3.5 text-neutral-400" />
            <span>Guia: Clique nos títulos de livros à esquerda ou nos conceitos organizados à direita para filtrar notas cruzantes no painel lateral.</span>
          </div>
        </div>

        {/* Right Sidebar: Dynamic Notes list belonging to selected link/category/item */}
        <div className="space-y-4">
          <div className="clay-card p-5 bg-white space-y-4 min-h-[300px]">
            {activeNodeDetails ? (
              <div className="space-y-4">
                <div className="border-b border-neutral-100 pb-3">
                  <span className="text-[10px] font-mono text-neutral-400 block uppercase font-bold">foco selecionado</span>
                  <h3 className="serif-title text-base font-bold text-charcoal-900 mt-1 uppercase">
                    {activeNodeDetails.name}
                  </h3>
                  <p className="text-[10px] text-neutral-500 font-semibold font-mono mt-0.5">{activeNodeDetails.type === "book" ? "Livro na Prateleira" : "Conceito de Aplicação"}</p>
                </div>

                <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1">
                  {activeNodeNotes.length > 0 ? (
                    activeNodeNotes.map((note) => (
                      <div 
                        key={note.id}
                        onClick={() => onNavigate("book-details", note.idBook)}
                        className="p-3 bg-neutral-50/75 hover:bg-neutral-50 border border-neutral-200/50 rounded-lg text-xs space-y-1.5 cursor-pointer text-left transition-all"
                      >
                        <div className="flex justify-between items-center text-[9px] font-mono text-neutral-400">
                          <span>Pag {note.page}</span>
                          <span className="text-gold font-bold">EXAMINAR →</span>
                        </div>
                        <p className="serif-title font-medium text-neutral-800 line-clamp-3 italic">
                          “{note.quoteOriginal}”
                        </p>
                        {note.personalEdit && (
                          <p className="text-[10px] text-neutral-500 line-clamp-2 mt-1 border-t border-neutral-200/40 pt-1">
                            {note.personalEdit}
                          </p>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-neutral-400">Nenhuma anotação vinculada a este ponto.</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-12 text-center text-neutral-400 space-y-3">
                <Layers className="h-10 w-10 mx-auto text-neutral-200" />
                <h4 className="font-semibold text-charcoal-900 font-serif">Mapeador de Conceitos</h4>
                <p className="text-xs">Passe o mouse ou selecione nós na constelação para ler as conexões de ideias e categorias em tempo de execução de IA.</p>
              </div>
            )}
          </div>

          <div className="clay-card p-5 bg-charcoal-900 text-neutral-100 space-y-2.5">
            <h4 className="serif-title text-sm font-bold text-white flex items-center gap-1.5">
              <Sparkles className="h-4.5 w-4.5 text-gold animate-bounce" /> Visão Multidisciplinar
            </h4>
            <p className="text-[11px] text-neutral-300 leading-relaxed text-justify">
              O Mapa de IA traça pontos em que diferentes conceitos e insights de suas leituras se cruzam. Isso gera conexões socráticas mais ricas, mostrando como ideias de diferentes livros se complementam, gerando novas visões e sabedorias integradoras.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
