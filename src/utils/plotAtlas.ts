import { PlotArc, PlotChapterNode, PlotNodeKind } from '../types';

export interface PlotNodeKindStyle {
  label: string;
  shortLabel: string;
  plateBg: string;
  plateBorder: string;
  plateText: string;
  glyphColor: string;
  lineColor: string;
  description: string;
}

export const PLOT_NODE_KIND_META: Record<PlotNodeKind, PlotNodeKindStyle> = {
  main: {
    label: 'Chính tuyến',
    shortLabel: 'Chính tuyến',
    plateBg: 'bg-gradient-to-r from-[#d49a3a] to-[#b87f24]',
    plateBorder: 'border-[#f4d898]/80',
    plateText: 'text-[#14110b]',
    glyphColor: 'text-[#1e1608]',
    lineColor: '#e4c98f',
    description: 'Mạch truyện chính nằm trên trục biên niên trung tâm.',
  },
  side: {
    label: 'Ngoại truyện',
    shortLabel: 'Ngoại truyện',
    plateBg: 'bg-gradient-to-r from-[#c86a2f] to-[#9f4f20]',
    plateBorder: 'border-[#f1b483]/80',
    plateText: 'text-[#fff7ef]',
    glyphColor: 'text-[#ffe6cc]',
    lineColor: '#e2a273',
    description: 'Nhánh truyện phụ tách ra từ một chương chính.',
  },
  character: {
    label: 'Đồng hành',
    shortLabel: 'Nhân vật',
    plateBg: 'bg-gradient-to-r from-[#38548a] to-[#273d68]',
    plateBorder: 'border-[#96b6ee]/80',
    plateText: 'text-[#f2f6ff]',
    glyphColor: 'text-[#cfe0ff]',
    lineColor: '#8eb1ea',
    description: 'Nhiệm vụ cốt truyện riêng xoay quanh một nhân vật.',
  },
  event: {
    label: 'Sự kiện',
    shortLabel: 'Sự kiện',
    plateBg: 'bg-gradient-to-r from-[#8d4a6e] to-[#683351]',
    plateBorder: 'border-[#e4a6c6]/80',
    plateText: 'text-[#fff4fa]',
    glyphColor: 'text-[#f6d0e4]',
    lineColor: '#d99cbe',
    description: 'Biến cố lễ hội hoặc phiên bản giới hạn.',
  },
  landmark: {
    label: 'Địa danh',
    shortLabel: 'Cột mốc',
    plateBg: 'bg-slate-900/90',
    plateBorder: 'border-[#e4c98f]/60',
    plateText: 'text-[#f6edd7]',
    glyphColor: 'text-[#e4c98f]',
    lineColor: '#e4c98f',
    description: 'Cột mốc phân vùng địa lý hoặc bước ngoặt ngay trên trục.',
  },
};

export const VALID_PLOT_KINDS: readonly PlotNodeKind[] = [
  'main',
  'side',
  'character',
  'event',
  'landmark',
] as const;

export const DEFAULT_PLOT_ARCS: PlotArc[] = [
  {
    id: 'arc-aurelle-gala',
    title: 'Đại Lộ Pha Lê Aurelle',
    subtitle: 'Hồi I · Khởi Nguyên Ánh Sao',
    versionRange: '1.0 – 1.1',
    order: 1,
    description:
      'Hành trình mở đầu tại Đế Quốc Pha Lê Aurelle — nơi lễ hội ánh sao, những chiếc gương phản chiếu và âm mưu phía sau sân khấu Gala dần hé lộ.',
    updatedAt: 1,
  },
  {
    id: 'arc-star-theater',
    title: 'Nhà Hát Tinh Tú',
    subtitle: 'Hồi II · Hồi Âm Đêm Dài',
    versionRange: '1.2 – 1.x',
    order: 2,
    description:
      'Khu vực tiếp nối dành cho bạn và bạn bè tự ghi chép diễn biến chương mới, nhánh ngoại truyện và bước ngoặt nhân vật.',
    updatedAt: 1,
  },
];

export const DEFAULT_PLOT_NODES: PlotChapterNode[] = [
  {
    id: 'plot-prologue-aurelle',
    arcId: 'arc-aurelle-gala',
    kind: 'main',
    title: 'Khúc Dạo Đầu Dưới Mái Vòm Sao',
    subtitle: 'Mở màn lễ hội ánh sáng',
    versionLabel: '1.0',
    summary:
      'Giữa đêm khai mạc Vũ Hội Aurelle, Main đặt chân tới quảng trường pha lê đúng lúc ánh đèn trên vòng ngựa sao bỗng tắt lịm. Genevieve đứng ra giữ nhịp sân khấu và mời nhân vật chính điều tra vết nứt ký ức ẩn dưới đại lộ.',
    keyBeats: [
      'Gặp Genevieve tại quảng trường pha lê trong đêm khai mạc Gala.',
      'Phát hiện dấu ấn tinh tú lạ làm méo mó ánh sáng trên vòng ngựa sao.',
      'Thiết lập giao ước đồng hành để truy tìm mảnh gương thất lạc.',
    ],
    featuredCharacters: ['Main', 'Genevieve'],
    imageUrl: '/assets/aistudio/genevieve_ref2_mounted_1795395500037_fcf225cb.jpg',
    order: 1,
    updatedAt: 1,
  },
  {
    id: 'plot-branch-ciel',
    arcId: 'arc-aurelle-gala',
    parentId: 'plot-prologue-aurelle',
    kind: 'side',
    branchSide: 'below',
    title: 'Bức Thư Trên Lâu Đài Khí Cầu',
    subtitle: 'Ngoại truyện · Nhánh phụ',
    versionLabel: '1.0',
    summary:
      'Một phong thư không đề tên được thả từ tầng mây dẫn tới lâu đài bóng bay của Ciel. Phía sau bầu không khí lễ hội tươi vui là lời hẹn cũ chưa kịp thực hiện của đoàn nghệ sĩ bay.',
    keyBeats: [
      'Theo dấu quả khí cầu mang ấn ký màu vàng kim.',
      'Ciel tiết lộ ký ức về mùa lễ hội đầu tiên của Aurelle.',
      'Tìm thấy chìa khóa mở lối lên ban công nhà hát.',
    ],
    featuredCharacters: ['Ciel', 'Genevieve'],
    imageUrl: '/assets/aistudio/ciel_castle_balloons_exact_1795403148440_1065afad.jpg',
    order: 1,
    updatedAt: 1,
  },
  {
    id: 'plot-mirror-house',
    arcId: 'arc-aurelle-gala',
    kind: 'main',
    title: 'Mê Cung Gương & Tiếng Còi Đêm',
    subtitle: 'Đối mặt phản chiếu',
    versionLabel: '1.0',
    summary:
      'Bên trong Nhà Gương Đỏ Thẫm, mọi lời nói đều dội lại thành hình ảnh quá khứ. Cyndi dẫn đường xuyên qua hành lang vô tận nhưng cũng buộc phải đối diện với phiên bản mình luôn che giấu.',
    keyBeats: [
      'Cyndi mở cánh cửa dẫn vào mê cung phản chiếu phía sau hậu trường.',
      'Cả nhóm giải mã mảnh gương đầu tiên và phá vỡ ảo ảnh lặp vô hạn.',
      'Âm thanh tiếng còi vàng từ sân khấu chính vang lên báo hiệu cao trào.',
    ],
    featuredCharacters: ['Main', 'Cyndi', 'Genevieve'],
    imageUrl: '/assets/aistudio/cyndi_mirror_house_clean_1795399788423_0012d088.jpg',
    order: 2,
    isHighlight: true,
    updatedAt: 1,
  },
  {
    id: 'plot-landmark-spire',
    arcId: 'arc-aurelle-gala',
    kind: 'landmark',
    title: 'Quảng Trường Pha Lê',
    subtitle: 'Điểm giao chuyển hồi',
    versionLabel: '1.1',
    summary:
      'Cột mốc đánh dấu khoảnh khắc bức màn lễ hội khép lại và cánh cổng dẫn tới khu vực sâu hơn của thành phố Aurelle chính thức mở ra.',
    featuredCharacters: ['Main', 'Milan'],
    order: 3,
    updatedAt: 1,
  },
  {
    id: 'plot-theater-finale',
    arcId: 'arc-aurelle-gala',
    kind: 'main',
    title: 'Khúc Hát Cuối Ở Nhà Hát Vàng',
    subtitle: 'Cao trào Hồi I',
    versionLabel: '1.1',
    summary:
      'Milan tấu lên bản giao hưởng pha lê giữa đêm mưa sao băng. Toàn bộ bí mật đằng sau nguồn năng lượng của Aurelle được phơi bày, mở ra con đường mới về phía Tinh Tú xa xăm.',
    keyBeats: [
      'Milan hợp tấu cùng Genevieve để ổn định kết giới pha lê.',
      'Bức màn về nguồn gốc thực sự của ánh sao trong thành phố được hé lộ.',
      'Mở ra tuyến đường sang Nhà Hát Tinh Tú cho phiên bản kế tiếp.',
    ],
    featuredCharacters: ['Main', 'Milan', 'Genevieve', 'Cyndi'],
    imageUrl: '/assets/aistudio/milan_exact_hair_theater_1795400812195_ebcd21af.jpg',
    order: 4,
    isHighlight: true,
    updatedAt: 1,
  },
  {
    id: 'plot-duo-interlude',
    arcId: 'arc-aurelle-gala',
    parentId: 'plot-theater-finale',
    kind: 'character',
    branchSide: 'below',
    title: 'Lonny & Manday: Bản Song Hành Băng Lôi',
    subtitle: 'Câu chuyện đồng hành',
    versionLabel: '1.1',
    summary:
      'Tuyến truyện ngắn về cặp đôi cộng sinh Lonny & Manday — hai người, hai hệ nguyên tố đối lập nhưng luôn đồng điệu trong từng nhịp triệu hồi.',
    keyBeats: [
      'Gặp gỡ Lonny & Manday ở tầng hầm cơ khí sau sân khấu.',
      'Khám phá cách hai nguyên tố Băng và Lôi cộng hưởng cùng một giao ước.',
    ],
    featuredCharacters: ['Lonny & Manday'],
    imageUrl: '/assets/aistudio/aurelle_vesdinagg_swapped_hd_1796441025491_6e91fd3d.jpg',
    order: 1,
    updatedAt: 1,
  },
  {
    id: 'plot-arc2-opening',
    arcId: 'arc-star-theater',
    kind: 'main',
    title: 'Chương Mở Đầu · Khu Vực Mới',
    subtitle: 'Sẵn sàng để bạn viết tiếp',
    versionLabel: '1.2',
    summary:
      'Chạm nút Chỉnh sửa để viết tóm tắt cốt truyện mới, gắn ảnh bìa 16:9, thêm nhánh ngoại truyện hoặc liên kết các nhân vật xuất hiện trong chương này.',
    keyBeats: [
      'Nhấn "+ Thêm Chương" để nối tiếp trục thời gian.',
      'Chọn "Ngoại truyện" hoặc "Đồng hành" để rẽ nhánh phía dưới chương chính.',
    ],
    featuredCharacters: ['Main'],
    imageUrl: '/assets/aistudio/aurelle_vesdinagg_swapped_hd_1796441025491_6e91fd3d.jpg',
    order: 1,
    updatedAt: 1,
  },
];

export function isValidPlotNodeKind(value: unknown): value is PlotNodeKind {
  return typeof value === 'string' && (VALID_PLOT_KINDS as readonly string[]).includes(value);
}

export function sanitizePlotArc(raw: unknown, fallbackOrder = 1): PlotArc | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const title = typeof r.title === 'string' ? r.title.trim() : '';
  const id = typeof r.id === 'string' ? r.id.trim() : '';
  if (!id || !title) return null;
  return {
    id,
    title: title.slice(0, 120),
    ...(typeof r.subtitle === 'string' && r.subtitle.trim()
      ? { subtitle: r.subtitle.trim().slice(0, 160) }
      : {}),
    ...(typeof r.versionRange === 'string' && r.versionRange.trim()
      ? { versionRange: r.versionRange.trim().slice(0, 60) }
      : {}),
    order: Number.isFinite(Number(r.order)) ? Number(r.order) : fallbackOrder,
    ...(typeof r.description === 'string' && r.description.trim()
      ? { description: r.description.trim().slice(0, 1000) }
      : {}),
    updatedAt: Number.isFinite(Number(r.updatedAt)) ? Number(r.updatedAt) : 1,
  };
}

export function sanitizePlotArcs(rawList: unknown): PlotArc[] {
  if (!Array.isArray(rawList)) return DEFAULT_PLOT_ARCS;
  const seen = new Set<string>();
  const out: PlotArc[] = [];
  rawList.forEach((item, idx) => {
    const clean = sanitizePlotArc(item, idx + 1);
    if (!clean || seen.has(clean.id)) return;
    seen.add(clean.id);
    out.push(clean);
  });
  return out.length > 0 ? sortPlotArcs(out) : DEFAULT_PLOT_ARCS;
}

export function sanitizePlotNode(
  raw: unknown,
  validArcIds: Set<string>,
  fallbackArcId: string,
  fallbackOrder = 1
): PlotChapterNode | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const id = typeof r.id === 'string' ? r.id.trim() : '';
  const title = typeof r.title === 'string' ? r.title.trim() : '';
  if (!id || !title) return null;
  const rawArcId = typeof r.arcId === 'string' ? r.arcId.trim() : '';
  const arcId = validArcIds.has(rawArcId) ? rawArcId : fallbackArcId;
  const kind: PlotNodeKind = isValidPlotNodeKind(r.kind) ? r.kind : 'main';
  const branchSide: 'below' | 'above' = r.branchSide === 'above' ? 'above' : 'below';
  const keyBeats = Array.isArray(r.keyBeats)
    ? r.keyBeats
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .map((x) => x.trim().slice(0, 300))
        .slice(0, 60)
    : undefined;
  const featuredCharacters = Array.isArray(r.featuredCharacters)
    ? Array.from(
        new Set(
          r.featuredCharacters
            .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
            .map((x) => x.trim().slice(0, 80))
        )
      ).slice(0, 16)
    : undefined;

  return {
    id,
    arcId,
    ...(typeof r.parentId === 'string' && r.parentId.trim()
      ? { parentId: r.parentId.trim() }
      : {}),
    kind,
    ...(kind !== 'main' && kind !== 'landmark' ? { branchSide } : {}),
    title: title.slice(0, 140),
    ...(typeof r.versionLabel === 'string' && r.versionLabel.trim()
      ? { versionLabel: r.versionLabel.trim().slice(0, 40) }
      : {}),
    ...(typeof r.subtitle === 'string' && r.subtitle.trim()
      ? { subtitle: r.subtitle.trim().slice(0, 160) }
      : {}),
    summary: typeof r.summary === 'string' ? r.summary.trim().slice(0, 6000) : '',
    ...(keyBeats && keyBeats.length > 0 ? { keyBeats } : {}),
    ...(featuredCharacters && featuredCharacters.length > 0 ? { featuredCharacters } : {}),
    ...(typeof r.imageUrl === 'string' && r.imageUrl.trim()
      ? { imageUrl: r.imageUrl.trim() }
      : {}),
    order: Number.isFinite(Number(r.order)) ? Number(r.order) : fallbackOrder,
    ...(r.isHighlight ? { isHighlight: true } : {}),
    updatedAt: Number.isFinite(Number(r.updatedAt)) ? Number(r.updatedAt) : 1,
  };
}

export function sanitizePlotNodes(rawList: unknown, arcs: PlotArc[]): PlotChapterNode[] {
  if (!Array.isArray(rawList)) return DEFAULT_PLOT_NODES;
  const validArcIds = new Set(arcs.map((a) => a.id));
  const fallbackArcId = arcs[0]?.id || DEFAULT_PLOT_ARCS[0].id;
  const seen = new Set<string>();
  const out: PlotChapterNode[] = [];
  rawList.forEach((item, idx) => {
    const clean = sanitizePlotNode(item, validArcIds, fallbackArcId, idx + 1);
    if (!clean || seen.has(clean.id)) return;
    seen.add(clean.id);
    out.push(clean);
  });
  return out;
}

export function sortPlotArcs(arcs: PlotArc[]): PlotArc[] {
  return [...arcs].sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order;
    return a.id.localeCompare(b.id);
  });
}

export function sortPlotNodes(nodes: PlotChapterNode[]): PlotChapterNode[] {
  return [...nodes].sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order;
    return a.id.localeCompare(b.id);
  });
}

export const ATLAS_NODE_WIDTH = 264;
export const ATLAS_NODE_HEIGHT = 178; // 140 image + 38 title plate
export const ATLAS_LANDMARK_WIDTH = 248;
export const ATLAS_COLUMN_GAP = 104;
export const ATLAS_CANVAS_PADDING_X = 112;
export const ATLAS_SPINE_Y = 330;
export const ATLAS_BRANCH_OFFSET_Y = 236;
export const ATLAS_BRANCH_STEP_Y = 212;
export const ATLAS_CANVAS_MIN_HEIGHT = 680;

export interface PositionedPlotNode {
  node: PlotChapterNode;
  colIndex: number;
  /** Center X of the anchor/card on the canvas */
  x: number;
  /** Anchor X on the golden spine where this node attaches */
  anchorX: number;
  /** Top Y of the node card (or center Y for landmarks) */
  y: number;
  width: number;
  isBranch: boolean;
  branchSide?: 'below' | 'above';
}

export interface AtlasLayoutResult {
  spineNodes: PositionedPlotNode[];
  branchNodes: PositionedPlotNode[];
  canvasWidth: number;
  canvasHeight: number;
  spineY: number;
  spineStartX: number;
  spineEndX: number;
}

export function buildAtlasLayout(arcNodes: PlotChapterNode[]): AtlasLayoutResult {
  const spineRaw = sortPlotNodes(
    arcNodes.filter((n) => n.kind === 'main' || n.kind === 'landmark')
  );
  const branchesRaw = sortPlotNodes(
    arcNodes.filter((n) => n.kind !== 'main' && n.kind !== 'landmark')
  );

  // Build spine columns left-to-right with crisp spacing matching Fate's Atlas
  let cursorX = ATLAS_CANVAS_PADDING_X;
  const spineNodes: PositionedPlotNode[] = [];
  const spineById = new Map<string, PositionedPlotNode>();

  spineRaw.forEach((node, idx) => {
    const width = node.kind === 'landmark' ? ATLAS_LANDMARK_WIDTH : ATLAS_NODE_WIDTH;
    const centerX = cursorX + width / 2;
    const placed: PositionedPlotNode = {
      node,
      colIndex: idx,
      x: centerX,
      anchorX: centerX,
      y:
        node.kind === 'landmark'
          ? ATLAS_SPINE_Y
          : ATLAS_SPINE_Y - ATLAS_NODE_HEIGHT + 20, // card plate rests directly on spine
      width,
      isBranch: false,
    };
    spineNodes.push(placed);
    spineById.set(node.id, placed);
    cursorX += width + ATLAS_COLUMN_GAP;
  });

  // Track branch depth per parent column + side so multiple branches never collide
  const slotCounter = new Map<string, number>();
  const branchNodes: PositionedPlotNode[] = [];
  let maxBelowY = ATLAS_SPINE_Y + 260;
  let minAboveY = ATLAS_SPINE_Y - ATLAS_NODE_HEIGHT - 80;

  for (const branch of branchesRaw) {
    const side: 'below' | 'above' = branch.branchSide === 'above' ? 'above' : 'below';
    const parent =
      (branch.parentId ? spineById.get(branch.parentId) : undefined) ||
      spineNodes[0];

    let anchorX = ATLAS_CANVAS_PADDING_X + ATLAS_NODE_WIDTH / 2;
    let cardX = anchorX;
    let colIndex = 0;

    if (parent) {
      // Shift branch card slightly right of the junction dot just like Fate's Atlas L-connector
      anchorX = parent.x - parent.width * 0.28;
      cardX = parent.x + 28;
      colIndex = parent.colIndex;
    }

    const slotKey = `${colIndex}:${side}`;
    const depth = slotCounter.get(slotKey) || 0;
    slotCounter.set(slotKey, depth + 1);

    const cardY =
      side === 'below'
        ? ATLAS_SPINE_Y + 62 + depth * ATLAS_BRANCH_STEP_Y
        : ATLAS_SPINE_Y - ATLAS_NODE_HEIGHT - 196 - depth * ATLAS_BRANCH_STEP_Y;

    if (side === 'below') {
      maxBelowY = Math.max(maxBelowY, cardY + ATLAS_NODE_HEIGHT + 72);
    } else {
      minAboveY = Math.min(minAboveY, cardY - 64);
    }

    branchNodes.push({
      node: branch,
      colIndex,
      x: cardX,
      anchorX,
      y: cardY,
      width: ATLAS_NODE_WIDTH,
      isBranch: true,
      branchSide: side,
    });
  }

  // If above branches exist, shift everything down so nothing clips at Y < 56
  const shiftDown = minAboveY < 56 ? 56 - minAboveY : 0;
  const adjustedSpineY = ATLAS_SPINE_Y + shiftDown;
  const adjustedSpine = spineNodes.map((n) => ({ ...n, y: n.y + shiftDown }));
  const adjustedBranches = branchNodes.map((n) => ({ ...n, y: n.y + shiftDown }));

  const rightmostCard = [...adjustedSpine, ...adjustedBranches].reduce(
    (max, item) => Math.max(max, item.x + item.width / 2),
    cursorX
  );
  const canvasWidth = Math.max(1080, Math.round(rightmostCard + ATLAS_CANVAS_PADDING_X));
  const canvasHeight = Math.max(
    ATLAS_CANVAS_MIN_HEIGHT,
    Math.round(maxBelowY + shiftDown)
  );
  const spineStartX =
    adjustedSpine.length > 0 ? Math.max(40, adjustedSpine[0].x - adjustedSpine[0].width / 2 - 48) : 80;
  const spineEndX =
    adjustedSpine.length > 0
      ? Math.min(
          canvasWidth - 40,
          adjustedSpine[adjustedSpine.length - 1].x +
            adjustedSpine[adjustedSpine.length - 1].width / 2 +
            64
        )
      : canvasWidth - 80;

  return {
    spineNodes: adjustedSpine,
    branchNodes: adjustedBranches,
    canvasWidth,
    canvasHeight,
    spineY: adjustedSpineY,
    spineStartX,
    spineEndX,
  };
}

export function mergePlotAtlasData(
  localArcs: PlotArc[],
  localNodes: PlotChapterNode[],
  importedArcs: PlotArc[] = [],
  importedNodes: PlotChapterNode[] = []
): {
  arcs: PlotArc[];
  nodes: PlotChapterNode[];
  changedCount: number;
} {
  let changedCount = 0;

  const arcMap = new Map<string, PlotArc>();
  for (const arc of localArcs) {
    arcMap.set(arc.id, arc);
  }
  for (const imp of importedArcs) {
    const existing = arcMap.get(imp.id);
    if (!existing) {
      arcMap.set(imp.id, imp);
      changedCount += 1;
    } else if ((imp.updatedAt || 0) > (existing.updatedAt || 0)) {
      arcMap.set(imp.id, imp);
      changedCount += 1;
    }
  }
  const arcs = sortPlotArcs(Array.from(arcMap.values()));

  const nodeMap = new Map<string, PlotChapterNode>();
  for (const node of localNodes) {
    nodeMap.set(node.id, node);
  }
  for (const imp of importedNodes) {
    const existing = nodeMap.get(imp.id);
    if (!existing) {
      nodeMap.set(imp.id, imp);
      changedCount += 1;
    } else if ((imp.updatedAt || 0) > (existing.updatedAt || 0)) {
      nodeMap.set(imp.id, {
        ...existing,
        ...imp,
        imageUrl: imp.imageUrl || existing.imageUrl,
      });
      changedCount += 1;
    }
  }
  const nodes = sortPlotNodes(Array.from(nodeMap.values()));

  return { arcs, nodes, changedCount };
}

const DEFAULT_PLOT_ARC_IDS = new Set(DEFAULT_PLOT_ARCS.map((a) => a.id));
const DEFAULT_PLOT_NODE_IDS = new Set(DEFAULT_PLOT_NODES.map((n) => n.id));

export function isPlotAtlasMissingRealData(
  arcs: PlotArc[],
  nodes: PlotChapterNode[]
): boolean {
  const arcsMissing =
    arcs.length === 0 ||
    arcs.every((a) => DEFAULT_PLOT_ARC_IDS.has(a.id) && (a.updatedAt || 0) <= 1);
  const nodesMissing =
    nodes.length === 0 ||
    nodes.every((n) => DEFAULT_PLOT_NODE_IDS.has(n.id) && (n.updatedAt || 0) <= 1);
  return arcsMissing || nodesMissing;
}

/**
 * Safely merges incoming Firestore Plot Atlas collections with local state:
 * - If Firestore has not yet been seeded with plotArcs/plotNodes (empty array),
 *   preserve local arcs/nodes so friends never see a wiped timeline before the owner pushes.
 * - Once Firestore contains arcs/nodes, drop untouched default demo seeds while preserving
 *   any user-created or imported local arcs/nodes (and keeping whichever copy has a newer
 *   updatedAt timestamp, plus preserving imageUrl if missing on remote docs).
 *   This ensures refreshing the page while signed in never wipes local/JSON chapters that
 *   have not yet been pushed to Firestore.
 */
export function mergeCloudPlotAtlasState(
  localArcs: PlotArc[],
  localNodes: PlotChapterNode[],
  cloudArcs?: PlotArc[],
  cloudNodes?: PlotChapterNode[]
): { arcs: PlotArc[]; nodes: PlotChapterNode[] } {
  let nextArcs: PlotArc[];
  if (cloudArcs && cloudArcs.length > 0) {
    const arcMap = new Map<string, PlotArc>();
    for (const ca of cloudArcs) {
      arcMap.set(ca.id, ca);
    }
    for (const la of localArcs) {
      const existing = arcMap.get(la.id);
      if (existing) {
        if ((la.updatedAt || 0) > (existing.updatedAt || 0)) {
          arcMap.set(la.id, la);
        }
      } else {
        const isUntouchedSeed =
          DEFAULT_PLOT_ARC_IDS.has(la.id) && (la.updatedAt || 0) <= 1;
        if (!isUntouchedSeed) {
          arcMap.set(la.id, la);
        }
      }
    }
    nextArcs = sortPlotArcs(Array.from(arcMap.values()));
  } else {
    nextArcs = sortPlotArcs(localArcs);
  }

  let nextNodes: PlotChapterNode[];
  if (cloudNodes && cloudNodes.length > 0) {
    const nodeMap = new Map<string, PlotChapterNode>();
    for (const cn of cloudNodes) {
      nodeMap.set(cn.id, cn);
    }
    for (const ln of localNodes) {
      const existing = nodeMap.get(ln.id);
      if (existing) {
        if ((ln.updatedAt || 0) > (existing.updatedAt || 0)) {
          nodeMap.set(ln.id, {
            ...existing,
            ...ln,
            imageUrl: ln.imageUrl || existing.imageUrl,
          });
        } else if (!existing.imageUrl && ln.imageUrl) {
          nodeMap.set(ln.id, { ...existing, imageUrl: ln.imageUrl });
        }
      } else {
        const isUntouchedSeed =
          DEFAULT_PLOT_NODE_IDS.has(ln.id) && (ln.updatedAt || 0) <= 1;
        if (!isUntouchedSeed) {
          nodeMap.set(ln.id, ln);
        }
      }
    }
    nextNodes = sortPlotNodes(Array.from(nodeMap.values()));
  } else {
    nextNodes = sortPlotNodes(localNodes);
  }

  return { arcs: nextArcs, nodes: nextNodes };
}

function slugifyPlotTitle(title: string): string {
  return title
    .replace(/[đĐ]/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
}

export function buildPlotNodeId(title: string): string {
  const slug = slugifyPlotTitle(title);
  return `plot-${slug || 'chapter'}-${Date.now().toString(36)}`;
}

export function buildPlotArcId(title: string): string {
  const slug = slugifyPlotTitle(title);
  return `arc-${slug || 'region'}-${Date.now().toString(36)}`;
}
