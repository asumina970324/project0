import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Edit3,
  ExternalLink,
  GitBranch,
  ImagePlus,
  Info,
  Minus,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import atlasBackdropImg from '../assets/images/atlas_celestial_backdrop_1797669842046.jpg';
import { CharacterProfile, PlotArc, PlotChapterNode, PlotNodeKind } from '../types';
import {
  extractImageFromClipboard,
  extractImageFromDrop,
  readFileAsOptimizedDataUrl,
} from '../utils/imageInput';
import {
  ATLAS_NODE_HEIGHT,
  buildPlotArcId,
  buildAtlasLayout,
  buildPlotNodeId,
  PLOT_NODE_KIND_META,
  PositionedPlotNode,
  sortPlotArcs,
  sortPlotNodes,
  VALID_PLOT_KINDS,
} from '../utils/plotAtlas';

interface PlotAtlasViewProps {
  arcs: PlotArc[];
  nodes: PlotChapterNode[];
  characters: CharacterProfile[];
  onSaveArc: (arc: PlotArc) => void;
  onDeleteArc: (arcId: string) => void;
  onSaveNode: (node: PlotChapterNode) => void;
  onDeleteNode: (nodeId: string) => void;
  onViewCharacter?: (charName: string) => void;
}

const KindGlyph: React.FC<{ kind: PlotNodeKind; className?: string }> = ({
  kind,
  className = 'w-3.5 h-3.5',
}) => {
  if (kind === 'landmark') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M12 2L14.5 9L22 12L14.5 15L12 22L9.5 15L2 12L9.5 9L12 2Z" />
        <circle cx="12" cy="12" r="2" fill="currentColor" />
      </svg>
    );
  }
  if (kind === 'side') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor">
        <path d="M12 3L21 19H3L12 3ZM12 8.2L7.3 16.5H16.7L12 8.2Z" />
        <circle cx="12" cy="14" r="1.4" />
      </svg>
    );
  }
  if (kind === 'character') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor">
        <path d="M12 2.5L15.2 9.1L22 10.1L17 15L18.2 21.8L12 18.4L5.8 21.8L7 15L2 10.1L8.8 9.1L12 2.5Z" />
      </svg>
    );
  }
  if (kind === 'event') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor">
        <path d="M12 2L19 12L12 22L5 12L12 2ZM12 6.8L8.4 12L12 17.2L15.6 12L12 6.8Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
    </svg>
  );
};

export const PlotAtlasView: React.FC<PlotAtlasViewProps> = ({
  arcs,
  nodes,
  characters,
  onSaveArc,
  onDeleteArc,
  onSaveNode,
  onDeleteNode,
  onViewCharacter,
}) => {
  const sortedArcs = useMemo(() => sortPlotArcs(arcs), [arcs]);
  const [selectedArcId, setSelectedArcId] = useState<string>(sortedArcs[0]?.id || '');
  const activeArc =
    sortedArcs.find((a) => a.id === selectedArcId) || sortedArcs[0] || null;
  const activeArcIndex = activeArc
    ? sortedArcs.findIndex((a) => a.id === activeArc.id)
    : -1;

  const arcNodes = useMemo(
    () =>
      activeArc
        ? sortPlotNodes(nodes.filter((n) => n.arcId === activeArc.id))
        : [],
    [nodes, activeArc]
  );

  const layout = useMemo(() => buildAtlasLayout(arcNodes), [arcNodes]);
  const spineCandidates = useMemo(
    () => arcNodes.filter((n) => n.kind === 'main' || n.kind === 'landmark'),
    [arcNodes]
  );

  const [zoom, setZoom] = useState<number>(1);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [showRulesModal, setShowRulesModal] = useState(false);

  // Node Editor Modal State
  const [editingNodeModal, setEditingNodeModal] = useState(false);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [nodeTitle, setNodeTitle] = useState('');
  const [nodeSubtitle, setNodeSubtitle] = useState('');
  const [nodeArcId, setNodeArcId] = useState('');
  const [nodeKind, setNodeKind] = useState<PlotNodeKind>('main');
  const [nodeParentId, setNodeParentId] = useState('');
  const [nodeBranchSide, setNodeBranchSide] = useState<'below' | 'above'>('below');
  const [nodeVersion, setNodeVersion] = useState('1.0');
  const [nodeSummary, setNodeSummary] = useState('');
  const [nodeBeatsText, setNodeBeatsText] = useState('');
  const [nodeChars, setNodeChars] = useState<string[]>([]);
  const [customCharInput, setCustomCharInput] = useState('');
  const [nodeImageUrl, setNodeImageUrl] = useState('');
  const [nodeOrder, setNodeOrder] = useState('1');
  const [nodeHighlight, setNodeHighlight] = useState(false);
  const [nodeDragOver, setNodeDragOver] = useState(false);
  const [nodeError, setNodeError] = useState('');

  // Arc Editor Modal State
  const [arcModalOpen, setArcModalOpen] = useState(false);
  const [editingArcId, setEditingArcId] = useState<string | null>(null);
  const [arcTitle, setArcTitle] = useState('');
  const [arcSubtitle, setArcSubtitle] = useState('');
  const [arcVersionRange, setArcVersionRange] = useState('');
  const [arcDescription, setArcDescription] = useState('');
  const [arcOrder, setArcOrder] = useState('1');

  // Drag-to-pan canvas ref
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const panStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
    moved: boolean;
  }>({ active: false, startX: 0, startY: 0, scrollLeft: 0, scrollTop: 0, moved: false });

  const selectedNode = useMemo(
    () => (selectedNodeId ? nodes.find((n) => n.id === selectedNodeId) || null : null),
    [selectedNodeId, nodes]
  );

  const selectedParentNode = useMemo(
    () =>
      selectedNode?.parentId
        ? nodes.find((n) => n.id === selectedNode.parentId) || null
        : null,
    [selectedNode, nodes]
  );

  const openCreateNodeModal = (opts?: {
    kind?: PlotNodeKind;
    parentId?: string;
    branchSide?: 'below' | 'above';
  }) => {
    const targetArcId = activeArc?.id || sortedArcs[0]?.id || '';
    const existingSameArc = nodes.filter((n) => n.arcId === targetArcId);
    const kind = opts?.kind || 'main';
    const nextOrder =
      kind === 'main' || kind === 'landmark'
        ? existingSameArc.filter((n) => n.kind === 'main' || n.kind === 'landmark').length + 1
        : existingSameArc.filter((n) => n.kind !== 'main' && n.kind !== 'landmark').length + 1;

    setEditingNodeId(null);
    setNodeTitle('');
    setNodeSubtitle('');
    setNodeArcId(targetArcId);
    setNodeKind(kind);
    setNodeParentId(opts?.parentId || spineCandidates[0]?.id || '');
    setNodeBranchSide(opts?.branchSide || 'below');
    setNodeVersion('1.1');
    setNodeSummary('');
    setNodeBeatsText('');
    setNodeChars([]);
    setCustomCharInput('');
    setNodeImageUrl('');
    setNodeOrder(String(nextOrder));
    setNodeHighlight(false);
    setNodeError('');
    setEditingNodeModal(true);
  };

  const openEditNodeModal = (node: PlotChapterNode) => {
    setEditingNodeId(node.id);
    setNodeTitle(node.title);
    setNodeSubtitle(node.subtitle || '');
    setNodeArcId(node.arcId);
    setNodeKind(node.kind);
    setNodeParentId(node.parentId || spineCandidates[0]?.id || '');
    setNodeBranchSide(node.branchSide === 'above' ? 'above' : 'below');
    setNodeVersion(node.versionLabel || '');
    setNodeSummary(node.summary || '');
    setNodeBeatsText((node.keyBeats || []).join('\n'));
    setNodeChars(node.featuredCharacters || []);
    setCustomCharInput('');
    setNodeImageUrl(node.imageUrl || '');
    setNodeOrder(String(node.order || 1));
    setNodeHighlight(Boolean(node.isHighlight));
    setNodeError('');
    setEditingNodeModal(true);
  };

  const handleSaveNodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = nodeTitle.trim();
    if (!cleanTitle) {
      setNodeError('Vui lòng nhập tên chương / biến cố.');
      return;
    }
    const targetArcId = nodeArcId || activeArc?.id || sortedArcs[0]?.id || '';
    if (!targetArcId) {
      setNodeError('Hãy tạo ít nhất 1 Vùng / Arc trước.');
      return;
    }
    const isBranch = nodeKind !== 'main' && nodeKind !== 'landmark';
    const keyBeats = nodeBeatsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const saved: PlotChapterNode = {
      id: editingNodeId || buildPlotNodeId(cleanTitle),
      arcId: targetArcId,
      kind: nodeKind,
      ...(isBranch && nodeParentId ? { parentId: nodeParentId } : {}),
      ...(isBranch ? { branchSide: nodeBranchSide } : {}),
      title: cleanTitle,
      ...(nodeSubtitle.trim() ? { subtitle: nodeSubtitle.trim() } : {}),
      ...(nodeVersion.trim() ? { versionLabel: nodeVersion.trim() } : {}),
      summary: nodeSummary.trim(),
      ...(keyBeats.length > 0 ? { keyBeats } : {}),
      ...(nodeChars.length > 0 ? { featuredCharacters: nodeChars } : {}),
      ...(nodeImageUrl.trim() ? { imageUrl: nodeImageUrl.trim() } : {}),
      order: Math.max(1, Math.round(Number(nodeOrder) || 1)),
      ...(nodeHighlight ? { isHighlight: true } : {}),
      updatedAt: Date.now(),
    };

    onSaveNode(saved);
    setSelectedArcId(targetArcId);
    setSelectedNodeId(saved.id);
    setEditingNodeModal(false);
  };

  const openCreateArcModal = () => {
    setEditingArcId(null);
    setArcTitle('');
    setArcSubtitle('');
    setArcVersionRange('1.x');
    setArcDescription('');
    setArcOrder(String(sortedArcs.length + 1));
    setArcModalOpen(true);
  };

  const openEditArcModal = (arc: PlotArc) => {
    setEditingArcId(arc.id);
    setArcTitle(arc.title);
    setArcSubtitle(arc.subtitle || '');
    setArcVersionRange(arc.versionRange || '');
    setArcDescription(arc.description || '');
    setArcOrder(String(arc.order || 1));
    setArcModalOpen(true);
  };

  const handleSaveArcSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = arcTitle.trim();
    if (!cleanTitle) return;
    const saved: PlotArc = {
      id: editingArcId || buildPlotArcId(cleanTitle),
      title: cleanTitle,
      ...(arcSubtitle.trim() ? { subtitle: arcSubtitle.trim() } : {}),
      ...(arcVersionRange.trim() ? { versionRange: arcVersionRange.trim() } : {}),
      ...(arcDescription.trim() ? { description: arcDescription.trim() } : {}),
      order: Math.max(1, Math.round(Number(arcOrder) || 1)),
      updatedAt: Date.now(),
    };
    onSaveArc(saved);
    setSelectedArcId(saved.id);
    setArcModalOpen(false);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a, input, textarea, select')) return;
    const el = scrollContainerRef.current;
    if (!el) return;
    panStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      scrollLeft: el.scrollLeft,
      scrollTop: el.scrollTop,
      moved: false,
    };
    el.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const pan = panStateRef.current;
    const el = scrollContainerRef.current;
    if (!pan.active || !el) return;
    const dx = e.clientX - pan.startX;
    const dy = e.clientY - pan.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      pan.moved = true;
    }
    el.scrollLeft = pan.scrollLeft - dx;
    el.scrollTop = pan.scrollTop - dy;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = scrollContainerRef.current;
    if (panStateRef.current.active && el) {
      try {
        el.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
    panStateRef.current.active = false;
  };

  const handleNodeDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setNodeDragOver(false);
    const extracted = await extractImageFromDrop(e.dataTransfer, 1120, 0.84, 'image/webp');
    if (extracted) setNodeImageUrl(extracted);
  };

  const handleNodeFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const dataUrl = await readFileAsOptimizedDataUrl(file, 1120, 0.84, 'image/webp');
    setNodeImageUrl(dataUrl);
  };

  const toggleFeaturedChar = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setNodeChars((prev) =>
      prev.some((c) => c.toLowerCase() === clean.toLowerCase())
        ? prev.filter((c) => c.toLowerCase() !== clean.toLowerCase())
        : [...prev, clean]
    );
  };

  const renderNodeCard = (placed: PositionedPlotNode) => {
    const { node, x, y, width } = placed;
    const style = PLOT_NODE_KIND_META[node.kind];
    const isSelected = selectedNodeId === node.id;

    if (node.kind === 'landmark') {
      return (
        <button
          key={node.id}
          type="button"
          data-testid={`atlas-node-${node.id}`}
          onClick={() => setSelectedNodeId(node.id)}
          style={{
            position: 'absolute',
            left: `${x - width / 2}px`,
            top: `${y - 28}px`,
            width: `${width}px`,
          }}
          className={`group flex items-center justify-center gap-2.5 px-3 py-2 rounded-lg transition-transform duration-150 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4c98f] ${
            isSelected ? 'bg-[#e4c98f]/15 ring-1 ring-[#e4c98f]/70' : 'bg-[#080d22]/85'
          }`}
        >
          <span className="text-[#f4ebd4] group-hover:text-amber-300 transition-colors shrink-0">
            <KindGlyph kind="landmark" className="w-7 h-7" />
          </span>
          <span className="text-left min-w-0">
            <span className="block font-display text-base font-bold text-[#f7f2e4] tracking-wide whitespace-nowrap">
              {node.title}
            </span>
            {node.subtitle && (
              <span className="block text-[10px] font-mono text-[#c9bc9a] truncate">
                {node.subtitle}
              </span>
            )}
          </span>
        </button>
      );
    }

    return (
      <button
        key={node.id}
        type="button"
        data-testid={`atlas-node-${node.id}`}
        onClick={() => setSelectedNodeId(node.id)}
        style={{
          position: 'absolute',
          left: `${x - width / 2}px`,
          top: `${y}px`,
          width: `${width}px`,
        }}
        className="group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f4d898] rounded-md transition-transform duration-150 hover:-translate-y-1"
      >
        {/* Subtle version micro-label & highlight diamond */}
        <div className="flex items-center justify-between mb-1 px-0.5 min-h-[16px]">
          <span className="font-mono text-[10px] font-semibold tracking-wider text-[#d9cba6]/85">
            {node.versionLabel ? `v${node.versionLabel.replace(/^v/i, '')}` : ''}
          </span>
          {node.isHighlight && (
            <span
              title="Chương trọng tâm"
              className="inline-flex items-center gap-1 rounded-sm bg-rose-600/90 px-1.5 py-0.5 text-[9px] font-bold text-white tracking-wide"
            >
              Trọng tâm
            </span>
          )}
        </div>

        {/* Iconic Double-Border Framed Artwork */}
        <div
          className={`relative p-[3px] rounded-[4px] border transition-colors ${
            isSelected
              ? 'border-[#ffe4a0] bg-[#e4c98f]/25 shadow-[0_0_24px_rgba(228,201,143,0.42)]'
              : 'border-[#e4c98f]/55 bg-[#0c142c]/70 group-hover:border-[#f4d898]'
          }`}
        >
          {/* Delicate top-right & bottom-left frame accent brackets */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-1 -left-1 w-4 h-4 border-t border-l border-[#f4d898]/90"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-1 -right-1 w-4 h-4 border-t border-r border-[#f4d898]/90"
          />

          <div className="relative h-[126px] w-full overflow-hidden bg-gradient-to-br from-[#131d3b] via-[#0d142a] to-[#1e2647]">
            {node.imageUrl ? (
              <img
                src={node.imageUrl}
                alt={node.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-[center_18%] transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 px-4 text-center text-[#d8c9a3]/75">
                <KindGlyph kind={node.kind} className="w-7 h-7" />
                <span className="text-[11px] font-medium line-clamp-2">
                  {node.subtitle || style.label}
                </span>
              </div>
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#080d22]/80 to-transparent"
            />
          </div>

          {/* Iconic Colored Title Plate */}
          <div
            className={`relative -mt-[1px] flex items-center gap-2 px-2.5 py-2 border-t ${style.plateBg} ${style.plateBorder} ${style.plateText}`}
          >
            <span className={`shrink-0 ${style.glyphColor}`}>
              <KindGlyph kind={node.kind} className="w-3.5 h-3.5" />
            </span>
            <span className="text-xs font-bold leading-tight truncate flex-1">
              {node.title}
            </span>
          </div>
        </div>
      </button>
    );
  };

  return (
    <section
      data-testid="plot-atlas-view"
      className="relative w-full h-[calc(100vh-132px)] min-h-[620px] max-h-[820px] rounded-2xl overflow-hidden border border-[#e4c98f]/30 bg-[#070b1e] text-[#f7f2e4] shadow-2xl flex flex-col"
    >
      {/* Celestial Backdrop Image + Calibrated Dark Scrim */}
      <img
        src={atlasBackdropImg}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-80 select-none"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060919]/82 via-[#091128]/35 to-[#060919]/88"
      />

      {/* Signature Outer Golden Orbital Arcs */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 760"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-45"
      >
        <ellipse
          cx="600"
          cy="380"
          rx="575"
          ry="520"
          fill="none"
          stroke="#e4c98f"
          strokeWidth="1.2"
        />
        <ellipse
          cx="600"
          cy="380"
          rx="558"
          ry="505"
          fill="none"
          stroke="#e4c98f"
          strokeWidth="0.6"
          strokeDasharray="6 6"
        />
      </svg>

      {/* Top Atlas Bar (matches Fate's Atlas structure) */}
      <header className="relative z-20 flex flex-wrap items-center justify-between gap-4 px-5 sm:px-7 py-4 border-b border-[#e4c98f]/20 bg-[#070c21]/75 backdrop-blur-sm">
        {/* Left Title */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-full border border-[#e4c98f]/60 bg-[#e4c98f]/12 flex items-center justify-center text-[#f4d898]">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold tracking-wide text-[#f7f2e4] leading-none">
              Biên Niên Cốt Truyện
            </h2>
            <p className="text-[11px] font-mono text-[#c9bc9a] mt-0.5">
              Plot Atlas · {nodes.length} chương · {sortedArcs.length} hồi
            </p>
          </div>
        </div>

        {/* Center Interactive Arc Scrubber Ruler */}
        <div className="flex-1 min-w-[260px] max-w-xl mx-auto">
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              disabled={activeArcIndex <= 0}
              onClick={() =>
                activeArcIndex > 0 && setSelectedArcId(sortedArcs[activeArcIndex - 1].id)
              }
              aria-label="Hồi trước"
              className="p-1 text-[#d9cba6] hover:text-white disabled:opacity-30 shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex-1 flex flex-col items-center gap-1 min-w-0">
              <div className="flex items-center justify-center gap-4 sm:gap-6 max-w-full overflow-x-auto no-scrollbar">
                {sortedArcs.map((arc) => {
                  const isActive = activeArc?.id === arc.id;
                  return (
                    <button
                      key={arc.id}
                      type="button"
                      data-testid={`atlas-arc-tab-${arc.id}`}
                      onClick={() => {
                        setSelectedArcId(arc.id);
                        setSelectedNodeId(null);
                      }}
                      className={`text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors pb-0.5 ${
                        isActive
                          ? 'text-white border-b-2 border-[#f4d898]'
                          : 'text-[#b6bed4]/70 hover:text-[#f7f2e4]'
                      }`}
                    >
                      {arc.title}
                    </button>
                  );
                })}
              </div>
              {/* Fine dotted celestial ruler line */}
              <div className="relative w-full h-2 flex items-center">
                <div className="w-full border-b border-dotted border-[#e4c98f]/45" />
                <div className="absolute left-1/2 -translate-x-1/2 -bottom-0.5 w-0 h-0 border-l-[4px] border-r-[4px] border-b-[5px] border-l-transparent border-r-transparent border-b-[#f4d898]" />
              </div>
            </div>

            <button
              type="button"
              disabled={activeArcIndex >= sortedArcs.length - 1}
              onClick={() =>
                activeArcIndex >= 0 &&
                activeArcIndex < sortedArcs.length - 1 &&
                setSelectedArcId(sortedArcs[activeArcIndex + 1].id)
              }
              aria-label="Hồi tiếp theo"
              className="p-1 text-[#d9cba6] hover:text-white disabled:opacity-30 shrink-0"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowRulesModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/12 px-2.5 py-1.5 text-xs font-medium text-[#e9edf7] whitespace-nowrap"
          >
            <Info className="w-3.5 h-3.5 text-[#f4d898]" />
            Hướng dẫn
          </button>
          <button
            type="button"
            data-testid="atlas-add-arc-btn"
            onClick={openCreateArcModal}
            className="inline-flex items-center gap-1 rounded-lg border border-[#e4c98f]/40 bg-[#0f1730]/80 hover:bg-[#19254c] px-2.5 py-1.5 text-xs font-semibold text-[#f4d898] whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Thêm Hồi
          </button>
          <button
            type="button"
            data-testid="atlas-add-chapter-btn"
            onClick={() => openCreateNodeModal({ kind: 'main' })}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#e4b65c] hover:bg-[#f0c570] px-3 py-1.5 text-xs font-bold text-[#14110b] whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Thêm Chương
          </button>
        </div>
      </header>

      {/* Subtle Active Arc Strip */}
      {activeArc && (
        <div className="relative z-10 flex items-center justify-between gap-4 px-5 sm:px-7 py-2 text-xs text-[#cfd6ea] border-b border-white/8 bg-[#080d22]/45 overflow-hidden">
          <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
            <span className="font-semibold text-[#f4d898] whitespace-nowrap shrink-0">
              {activeArc.title}
            </span>
            {activeArc.subtitle && (
              <>
                <span aria-hidden="true" className="text-[#e4c98f]/40 shrink-0">·</span>
                <span className="whitespace-nowrap shrink-0">{activeArc.subtitle}</span>
              </>
            )}
            {activeArc.versionRange && (
              <>
                <span aria-hidden="true" className="text-[#e4c98f]/40 shrink-0">·</span>
                <span className="font-mono text-[#e4c98f] whitespace-nowrap shrink-0">
                  v{activeArc.versionRange}
                </span>
              </>
            )}
            {activeArc.description && (
              <span className="hidden lg:inline text-[#aeb8d2] truncate">
                — {activeArc.description}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 shrink-0 whitespace-nowrap">
            <button
              type="button"
              onClick={() => openEditArcModal(activeArc)}
              className="text-[11px] font-medium text-[#d9cba6] hover:text-white inline-flex items-center gap-1"
            >
              <Edit3 className="w-3 h-3" />
              Sửa Hồi
            </button>
            <span className="text-[11px] text-[#9aa7c7] hidden md:inline">
              Kéo chuột để di chuyển · Chạm chương để đọc
            </span>
          </div>
        </div>
      )}

      {/* Main Panning & Zooming Timeline Canvas */}
      <div
        ref={scrollContainerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative z-10 flex-1 overflow-auto cursor-grab active:cursor-grabbing select-none"
      >
        {arcNodes.length === 0 ? (
          <div className="h-[540px] flex flex-col items-center justify-center gap-3 px-6 text-center">
            <KindGlyph kind="main" className="w-10 h-10 text-[#e4c98f]/70" />
            <h3 className="font-display text-xl font-bold text-[#f7f2e4]">
              Hồi này chưa có chương cốt truyện nào
            </h3>
            <p className="text-xs text-[#b7c0d8] max-w-md">
              Thêm chương chính tuyến đầu tiên hoặc nhánh ngoại truyện để bắt đầu vẽ trục tóm tắt plot cho khu vực này.
            </p>
            <button
              type="button"
              onClick={() => openCreateNodeModal({ kind: 'main' })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#e4b65c] hover:bg-[#f0c570] px-4 py-2 text-xs font-bold text-[#14110b]"
            >
              <Plus className="w-4 h-4" />
              Thêm Chương Đầu Tiên
            </button>
          </div>
        ) : (
          <div
            style={{
              width: `${layout.canvasWidth * zoom}px`,
              height: `${layout.canvasHeight * zoom}px`,
              position: 'relative',
            }}
            className="mx-auto"
          >
            <div
              style={{
                width: `${layout.canvasWidth}px`,
                height: `${layout.canvasHeight}px`,
                transform: `scale(${zoom})`,
                transformOrigin: 'top left',
                position: 'relative',
              }}
            >
              {/* Crisp SVG Golden Spine & Branch Connectors */}
              <svg
                width={layout.canvasWidth}
                height={layout.canvasHeight}
                className="pointer-events-none absolute inset-0"
              >
                {/* Main horizontal timeline spine */}
                <line
                  x1={layout.spineStartX}
                  y1={layout.spineY}
                  x2={layout.spineEndX}
                  y2={layout.spineY}
                  stroke="#e4c98f"
                  strokeOpacity="0.65"
                  strokeWidth="1.6"
                />
                {/* Tiny terminal diamonds */}
                <polygon
                  points={`${layout.spineStartX},${layout.spineY - 4} ${layout.spineStartX + 4},${layout.spineY} ${layout.spineStartX},${layout.spineY + 4} ${layout.spineStartX - 4},${layout.spineY}`}
                  fill="#f4d898"
                />
                <polygon
                  points={`${layout.spineEndX},${layout.spineY - 4} ${layout.spineEndX + 4},${layout.spineY} ${layout.spineEndX},${layout.spineY + 4} ${layout.spineEndX - 4},${layout.spineY}`}
                  fill="#f4d898"
                />

                {/* Branch orthogonal L-connectors */}
                {layout.branchNodes.map((branch) => {
                  const style = PLOT_NODE_KIND_META[branch.node.kind];
                  const targetY = branch.y + ATLAS_NODE_HEIGHT - 20;
                  const targetX = branch.x - branch.width / 2;
                  const d = `M ${branch.anchorX} ${layout.spineY} L ${branch.anchorX} ${targetY} L ${targetX} ${targetY}`;
                  return (
                    <g key={`conn-${branch.node.id}`}>
                      <path
                        d={d}
                        fill="none"
                        stroke={style.lineColor}
                        strokeOpacity="0.78"
                        strokeWidth="1.4"
                      />
                      {/* Fork junction dot on spine */}
                      <circle
                        cx={branch.anchorX}
                        cy={layout.spineY}
                        r="3.2"
                        fill="#091026"
                        stroke={style.lineColor}
                        strokeWidth="1.4"
                      />
                      {/* Arrival dot at branch plate */}
                      <circle
                        cx={targetX}
                        cy={targetY}
                        r="2.6"
                        fill={style.lineColor}
                      />
                    </g>
                  );
                })}

                {/* Spine anchor junction diamonds on main nodes */}
                {layout.spineNodes
                  .filter((n) => n.node.kind !== 'landmark')
                  .map((sp) => (
                    <g key={`dot-${sp.node.id}`}>
                      <circle
                        cx={sp.x - sp.width / 2}
                        cy={layout.spineY}
                        r="2.6"
                        fill="#f4d898"
                      />
                      <circle
                        cx={sp.x + sp.width / 2}
                        cy={layout.spineY}
                        r="2.6"
                        fill="#f4d898"
                      />
                    </g>
                  ))}
              </svg>

              {/* Positioned Spine & Branch Nodes */}
              {layout.spineNodes.map(renderNodeCard)}
              {layout.branchNodes.map(renderNodeCard)}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Zoom Slider Bar (matches Fate's Atlas bottom slider) */}
      <footer className="relative z-20 flex flex-wrap items-center justify-between gap-3 px-5 sm:px-7 py-3 border-t border-[#e4c98f]/20 bg-[#070c21]/78 backdrop-blur-sm">
        {/* Clean unboxed legend */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#c4cce2]">
          {(['main', 'side', 'character', 'event', 'landmark'] as PlotNodeKind[]).map(
            (kind) => (
              <span key={kind} className="inline-flex items-center gap-1.5">
                <span style={{ color: PLOT_NODE_KIND_META[kind].lineColor }}>
                  <KindGlyph kind={kind} className="w-3 h-3" />
                </span>
                <span>{PLOT_NODE_KIND_META[kind].label}</span>
              </span>
            )
          )}
        </div>

        {/* Centered Zoom Control */}
        <div className="flex items-center gap-2.5 mx-auto sm:mx-0">
          <button
            type="button"
            aria-label="Thu nhỏ trục thời gian"
            onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.1).toFixed(2))))}
            className="w-7 h-7 rounded-full border border-white/25 bg-white/5 hover:bg-white/15 flex items-center justify-center text-[#f7f2e4]"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <input
            type="range"
            min="0.65"
            max="1.35"
            step="0.05"
            aria-label="Tỉ lệ thu phóng"
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="w-36 sm:w-44 accent-[#e4c98f] cursor-pointer"
          />
          <button
            type="button"
            aria-label="Phóng to trục thời gian"
            onClick={() => setZoom((z) => Math.min(1.35, Number((z + 0.1).toFixed(2))))}
            className="w-7 h-7 rounded-full border border-white/25 bg-white/5 hover:bg-white/15 flex items-center justify-center text-[#f7f2e4]"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono text-[11px] tabular-nums text-[#d9cba6] w-10 text-right">
            {Math.round(zoom * 100)}%
          </span>
        </div>
      </footer>

      {/* Right Plot Summary Reader Drawer */}
      {selectedNode && (
        <aside
          data-testid="atlas-reader-drawer"
          className="fixed inset-y-0 right-0 z-50 w-full max-w-md border-l border-[#e4c98f]/35 bg-[#0a1026]/96 backdrop-blur-md text-[#f7f2e4] shadow-2xl flex flex-col"
        >
          {/* Drawer Hero Image */}
          <div className="relative h-52 w-full bg-gradient-to-br from-[#162146] to-[#080d22] shrink-0 overflow-hidden">
            {selectedNode.imageUrl ? (
              <img
                src={selectedNode.imageUrl}
                alt={selectedNode.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-[center_16%]"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[#e4c98f]/60">
                <KindGlyph kind={selectedNode.kind} className="w-14 h-14" />
              </div>
            )}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0a1026] via-[#0a1026]/35 to-transparent"
            />
            <button
              type="button"
              onClick={() => setSelectedNodeId(null)}
              aria-label="Đóng khung tóm tắt"
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="absolute inset-x-5 bottom-3">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-[#e4c98f]">
                <span className="inline-flex items-center gap-1">
                  <KindGlyph kind={selectedNode.kind} className="w-3 h-3" />
                  {PLOT_NODE_KIND_META[selectedNode.kind].label}
                </span>
                {selectedNode.versionLabel && (
                  <>
                    <span aria-hidden="true" className="text-white/35">·</span>
                    <span className="font-mono">v{selectedNode.versionLabel.replace(/^v/i, '')}</span>
                  </>
                )}
                {selectedParentNode && (
                  <>
                    <span aria-hidden="true" className="text-white/35">·</span>
                    <span className="truncate max-w-[180px]">
                      Nhánh từ: {selectedParentNode.title}
                    </span>
                  </>
                )}
              </div>
              <h3 className="font-display text-xl font-bold text-white leading-snug mt-0.5">
                {selectedNode.title}
              </h3>
            </div>
          </div>

          {/* Drawer Scroll Content */}
          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
            {selectedNode.subtitle && (
              <p className="text-xs font-medium text-[#d9cba6]">
                {selectedNode.subtitle}
              </p>
            )}

            <div className="space-y-2">
              <h4 className="text-xs font-bold tracking-wide text-[#e4c98f]">
                Tóm tắt cốt truyện
              </h4>
              <p className="text-sm leading-relaxed text-[#e4e9f6] whitespace-pre-line">
                {selectedNode.summary || 'Chưa có nội dung tóm tắt. Bấm "Chỉnh sửa" để thêm diễn biến.'}
              </p>
            </div>

            {selectedNode.keyBeats && selectedNode.keyBeats.length > 0 && (
              <div className="space-y-2 pt-3 border-t border-white/10">
                <h4 className="text-xs font-bold tracking-wide text-[#e4c98f]">
                  Diễn biến chính
                </h4>
                <ol className="space-y-2">
                  {selectedNode.keyBeats.map((beat, idx) => (
                    <li
                      key={`${idx}-${beat.slice(0, 12)}`}
                      className="flex items-start gap-2.5 text-xs leading-relaxed text-[#d9e0f2]"
                    >
                      <span className="font-mono text-[10px] font-bold text-[#f4d898] mt-0.5 shrink-0 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span>{beat}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {selectedNode.featuredCharacters && selectedNode.featuredCharacters.length > 0 && (
              <div className="space-y-2 pt-3 border-t border-white/10">
                <h4 className="text-xs font-bold tracking-wide text-[#e4c98f]">
                  Nhân vật liên quan
                </h4>
                <div className="flex flex-wrap gap-2">
                  {selectedNode.featuredCharacters.map((charName) => {
                    const matched = characters.find(
                      (c) => c.name.toLowerCase() === charName.toLowerCase()
                    );
                    return (
                      <button
                        key={charName}
                        type="button"
                        onClick={() => {
                          if (onViewCharacter && matched) {
                            setSelectedNodeId(null);
                            onViewCharacter(matched.name);
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                          matched && onViewCharacter
                            ? 'border-[#e4c98f]/40 bg-white/8 hover:bg-[#e4c98f]/20 text-white'
                            : 'border-white/15 bg-white/5 text-[#cfd6ea] cursor-default'
                        }`}
                      >
                        <span>{charName}</span>
                        {matched && onViewCharacter && (
                          <ExternalLink className="w-3 h-3 text-[#f4d898]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Drawer Footer Actions */}
          <div className="px-5 py-3.5 border-t border-white/12 bg-[#070b1e]/90 flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="atlas-edit-node-btn"
              onClick={() => openEditNodeModal(selectedNode)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#e4b65c] hover:bg-[#f0c570] px-3.5 py-2 text-xs font-bold text-[#14110b]"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Chỉnh sửa
            </button>
            {(selectedNode.kind === 'main' || selectedNode.kind === 'landmark') && (
              <button
                type="button"
                onClick={() =>
                  openCreateNodeModal({
                    kind: 'side',
                    parentId: selectedNode.id,
                    branchSide: 'below',
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/8 hover:bg-white/15 px-3 py-2 text-xs font-semibold text-white"
              >
                <GitBranch className="w-3.5 h-3.5 text-[#f4d898]" />
                Thêm nhánh phụ
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onDeleteNode(selectedNode.id);
                setSelectedNodeId(null);
              }}
              className="ml-auto inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/25 px-2.5 py-2 text-xs font-semibold text-rose-200"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Xóa
            </button>
          </div>
        </aside>
      )}

      {/* Chapter Create / Edit Modal */}
      {editingNodeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveNodeSubmit}
            className="w-full max-w-2xl rounded-2xl border border-[#e4c98f]/35 bg-[#0c132b] text-[#f7f2e4] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
          >
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">
                {editingNodeId ? 'Chỉnh sửa chương cốt truyện' : 'Thêm chương / nhánh cốt truyện'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingNodeModal(false)}
                className="p-1.5 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="space-y-1 sm:col-span-2">
                  <span className="font-semibold text-[#e4c98f]">Tên chương / sự kiện *</span>
                  <input
                    type="text"
                    value={nodeTitle}
                    onChange={(e) => setNodeTitle(e.target.value)}
                    placeholder="Ví dụ: Khúc Hát Cuối Ở Nhà Hát Vàng"
                    className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white focus:border-[#e4c98f] focus:outline-none"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-[#d9cba6]">Phụ đề ngắn</span>
                  <input
                    type="text"
                    value={nodeSubtitle}
                    onChange={(e) => setNodeSubtitle(e.target.value)}
                    placeholder="Ví dụ: Cao trào Hồi I"
                    className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-white focus:border-[#e4c98f] focus:outline-none"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-[#d9cba6]">Phiên bản (Version)</span>
                  <input
                    type="text"
                    value={nodeVersion}
                    onChange={(e) => setNodeVersion(e.target.value)}
                    placeholder="Ví dụ: 1.0, 1.1, 1.x"
                    className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-white focus:border-[#e4c98f] focus:outline-none font-mono"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-[#d9cba6]">Thuộc Hồi / Vùng</span>
                  <select
                    value={nodeArcId}
                    onChange={(e) => setNodeArcId(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#121c3d] px-3 py-2 text-white focus:border-[#e4c98f] focus:outline-none"
                  >
                    {sortedArcs.map((arc) => (
                      <option key={arc.id} value={arc.id}>
                        {arc.title}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-[#d9cba6]">Thứ tự trên trục</span>
                  <input
                    type="number"
                    min="1"
                    value={nodeOrder}
                    onChange={(e) => setNodeOrder(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-white focus:border-[#e4c98f] focus:outline-none font-mono"
                  />
                </label>
              </div>

              {/* Node Kind Selector */}
              <div className="space-y-1.5">
                <span className="font-semibold text-[#d9cba6] block">Loại mục trên Atlas</span>
                <div className="flex flex-wrap gap-2">
                  {VALID_PLOT_KINDS.map((kind) => {
                    const active = nodeKind === kind;
                    return (
                      <button
                        key={kind}
                        type="button"
                        onClick={() => setNodeKind(kind)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold transition-colors ${
                          active
                            ? `${PLOT_NODE_KIND_META[kind].plateBg} ${PLOT_NODE_KIND_META[kind].plateBorder} ${PLOT_NODE_KIND_META[kind].plateText}`
                            : 'border-white/15 bg-white/5 text-[#cfd6ea] hover:bg-white/10'
                        }`}
                      >
                        <KindGlyph kind={kind} className="w-3.5 h-3.5" />
                        {PLOT_NODE_KIND_META[kind].label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Branch Attachment (only for side/character/event) */}
              {nodeKind !== 'main' && nodeKind !== 'landmark' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 rounded-xl border border-white/10 bg-white/5 p-3">
                  <label className="space-y-1">
                    <span className="font-semibold text-[#d9cba6]">Rẽ nhánh từ chương chính</span>
                    <select
                      value={nodeParentId}
                      onChange={(e) => setNodeParentId(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-[#121c3d] px-3 py-2 text-white"
                    >
                      {spineCandidates.map((sp) => (
                        <option key={sp.id} value={sp.id}>
                          {sp.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-[#d9cba6]">Vị trí nhánh</span>
                    <select
                      value={nodeBranchSide}
                      onChange={(e) =>
                        setNodeBranchSide(e.target.value === 'above' ? 'above' : 'below')
                      }
                      className="w-full rounded-lg border border-white/15 bg-[#121c3d] px-3 py-2 text-white"
                    >
                      <option value="below">Phía dưới trục chính</option>
                      <option value="above">Phía trên trục chính</option>
                    </select>
                  </label>
                </div>
              )}

              {/* Artwork Drag-drop / Paste / File / URL */}
              <div className="space-y-1.5">
                <span className="font-semibold text-[#d9cba6] block">Ảnh minh họa chương (tỉ lệ 16:9)</span>
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setNodeDragOver(true);
                  }}
                  onDragLeave={() => setNodeDragOver(false)}
                  onDrop={(e) => void handleNodeDrop(e)}
                  onPaste={(e) =>
                    void extractImageFromClipboard(e, true, 1120, 0.84, 'image/webp').then(
                      (url) => url && setNodeImageUrl(url)
                    )
                  }
                  className={`rounded-xl border border-dashed p-3 flex flex-wrap items-center gap-3 transition-colors ${
                    nodeDragOver
                      ? 'border-[#f4d898] bg-[#e4c98f]/15'
                      : 'border-white/20 bg-white/5'
                  }`}
                >
                  {nodeImageUrl ? (
                    <img
                      src={nodeImageUrl}
                      alt=""
                      className="w-28 h-16 rounded-md object-cover border border-white/20 shrink-0"
                    />
                  ) : (
                    <div className="w-28 h-16 rounded-md border border-white/15 bg-[#121c3d] flex items-center justify-center text-[#9aa7c7] shrink-0">
                      <ImagePlus className="w-5 h-5" />
                    </div>
                  )}
                  <div className="flex-1 min-w-[200px] space-y-1.5">
                    <input
                      type="text"
                      value={nodeImageUrl}
                      onChange={(e) => setNodeImageUrl(e.target.value)}
                      placeholder="Kéo thả ảnh vào đây, Ctrl+V hoặc dán URL ảnh..."
                      className="w-full rounded-lg border border-white/15 bg-black/25 px-2.5 py-1.5 text-white text-xs"
                    />
                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer rounded-md border border-white/20 bg-white/10 hover:bg-white/20 px-2.5 py-1 font-semibold text-white">
                        Chọn ảnh từ máy
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => void handleNodeFileChange(e)}
                          className="sr-only"
                        />
                      </label>
                      {nodeImageUrl && (
                        <button
                          type="button"
                          onClick={() => setNodeImageUrl('')}
                          className="text-rose-300 hover:text-rose-200 font-semibold"
                        >
                          Xóa ảnh
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <label className="space-y-1 block">
                <span className="font-semibold text-[#e4c98f]">Tóm tắt cốt truyện (Plot Summary)</span>
                <textarea
                  rows={4}
                  value={nodeSummary}
                  onChange={(e) => setNodeSummary(e.target.value)}
                  placeholder="Viết tóm tắt ngắn gọn bối cảnh, xung đột và kết thúc của chương này..."
                  className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white focus:border-[#e4c98f] focus:outline-none"
                />
              </label>

              <label className="space-y-1 block">
                <span className="font-semibold text-[#d9cba6]">
                  Diễn biến chính (mỗi dòng 1 ý)
                </span>
                <textarea
                  rows={3}
                  value={nodeBeatsText}
                  onChange={(e) => setNodeBeatsText(e.target.value)}
                  placeholder={'Gặp nhân vật mới tại quảng trường.\nHé lộ bí mật phía sau chiếc gương.\nKết thúc bằng dấu mốc sang chương kế.'}
                  className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs text-white focus:border-[#e4c98f] focus:outline-none"
                />
              </label>

              {/* Featured Characters Picker */}
              <div className="space-y-2">
                <span className="font-semibold text-[#d9cba6] block">Nhân vật liên quan</span>
                <div className="flex flex-wrap gap-1.5">
                  {nodeChars.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => toggleFeaturedChar(name)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#e4c98f]/50 bg-[#e4c98f]/20 px-2 py-1 text-[11px] font-semibold text-[#ffe8ae]"
                    >
                      {name}
                      <X className="w-3 h-3" />
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value) toggleFeaturedChar(e.target.value);
                    }}
                    className="rounded-lg border border-white/15 bg-[#121c3d] px-2.5 py-1.5 text-white"
                  >
                    <option value="">+ Chọn từ danh sách nhân vật</option>
                    {characters.map((ch) => (
                      <option key={ch.name} value={ch.name}>
                        {ch.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={customCharInput}
                    onChange={(e) => setCustomCharInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        toggleFeaturedChar(customCharInput);
                        setCustomCharInput('');
                      }
                    }}
                    placeholder="Hoặc gõ tên rồi Enter..."
                    className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-white min-w-[160px]"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={nodeHighlight}
                  onChange={(e) => setNodeHighlight(e.target.checked)}
                  className="accent-[#e4b65c]"
                />
                <span className="font-semibold text-[#f4d898]">
                  Đánh dấu đây là chương trọng tâm
                </span>
              </label>

              {nodeError && <p className="text-rose-300 font-semibold">{nodeError}</p>}
            </div>

            <div className="px-6 py-4 border-t border-white/10 bg-[#070b1e]/90 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingNodeModal(false)}
                className="rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2 text-xs font-semibold text-white"
              >
                Hủy
              </button>
              <button
                type="submit"
                data-testid="atlas-save-node-btn"
                className="rounded-lg bg-[#e4b65c] hover:bg-[#f0c570] px-4 py-2 text-xs font-bold text-[#14110b]"
              >
                Lưu Chương
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Arc Create / Edit Modal */}
      {arcModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveArcSubmit}
            className="w-full max-w-md rounded-2xl border border-[#e4c98f]/35 bg-[#0c132b] text-[#f7f2e4] shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">
                {editingArcId ? 'Chỉnh sửa Hồi / Khu vực' : 'Thêm Hồi / Khu vực mới'}
              </h3>
              <button
                type="button"
                onClick={() => setArcModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3.5 text-xs">
              <label className="space-y-1 block">
                <span className="font-semibold text-[#e4c98f]">Tên Hồi / Khu vực *</span>
                <input
                  type="text"
                  required
                  value={arcTitle}
                  onChange={(e) => setArcTitle(e.target.value)}
                  placeholder="Ví dụ: Đế Đô Tinh Vân"
                  className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="space-y-1 block">
                <span className="font-semibold text-[#d9cba6]">Phụ đề</span>
                <input
                  type="text"
                  value={arcSubtitle}
                  onChange={(e) => setArcSubtitle(e.target.value)}
                  placeholder="Ví dụ: Hồi III · Giao Hưởng Ánh Trăng"
                  className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-white"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#d9cba6]">Phiên bản</span>
                  <input
                    type="text"
                    value={arcVersionRange}
                    onChange={(e) => setArcVersionRange(e.target.value)}
                    placeholder="2.0 – 2.x"
                    className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-white font-mono"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#d9cba6]">Thứ tự</span>
                  <input
                    type="number"
                    min="1"
                    value={arcOrder}
                    onChange={(e) => setArcOrder(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-white font-mono"
                  />
                </label>
              </div>
              <label className="space-y-1 block">
                <span className="font-semibold text-[#d9cba6]">Mô tả ngắn</span>
                <textarea
                  rows={3}
                  value={arcDescription}
                  onChange={(e) => setArcDescription(e.target.value)}
                  placeholder="Tóm tắt bối cảnh tổng quát của hồi này..."
                  className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-white"
                />
              </label>
            </div>
            <div className="px-5 py-3.5 border-t border-white/10 bg-[#070b1e]/90 flex items-center justify-between gap-2">
              {editingArcId && sortedArcs.length > 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteArc(editingArcId);
                    setArcModalOpen(false);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/25 px-3 py-2 text-xs font-semibold text-rose-200"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Xóa Hồi
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setArcModalOpen(false)}
                  className="rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#e4b65c] hover:bg-[#f0c570] px-4 py-2 text-xs font-bold text-[#14110b]"
                >
                  Lưu Hồi
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Rules / Guide Modal */}
      {showRulesModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#e4c98f]/35 bg-[#0c132b] text-[#f7f2e4] shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">
                Cách dùng Biên Niên Cốt Truyện
              </h3>
              <button
                type="button"
                onClick={() => setShowRulesModal(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs leading-relaxed text-[#d9e0f2]">
              <p>
                <strong className="text-[#f4d898]">Chính tuyến & Địa danh:</strong> nằm nối tiếp nhau trên trục vàng trung tâm.
              </p>
              <p>
                <strong className="text-[#e2a273]">Ngoại truyện, Đồng hành & Sự kiện:</strong> tự động rẽ nhánh phía dưới hoặc phía trên chương chính mà bạn chọn.
              </p>
              <p>
                <strong className="text-white">Điều hướng:</strong> kéo chuột để trượt ngang trục thời gian, dùng thanh <span className="font-mono">- / +</span> phía dưới để thu phóng, và bấm vào từng chương để đọc tóm tắt hoặc mở hồ sơ nhân vật liên quan.
              </p>
              <p>
                <strong className="text-white">Đồng bộ bạn bè:</strong> toàn bộ Hồi và Chương cốt truyện được lưu tự động trên máy và đi kèm khi bạn <strong>Xuất / Nhập tệp (.json)</strong> trong mục <strong>Chia sẻ</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowRulesModal(false)}
              className="w-full rounded-lg bg-[#e4b65c] hover:bg-[#f0c570] py-2 text-xs font-bold text-[#14110b]"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
