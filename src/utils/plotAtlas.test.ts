import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ATLAS_NODE_HEIGHT,
  buildAtlasLayout,
  buildPlotArcId,
  buildPlotNodeId,
  DEFAULT_PLOT_ARCS,
  DEFAULT_PLOT_NODES,
  isPlotAtlasMissingRealData,
  mergeCloudPlotAtlasState,
  mergePlotAtlasData,
  sanitizePlotArcs,
  sanitizePlotNodes,
} from './plotAtlas';
import {
  buildPlotArcCloudPayload,
  buildPlotNodeCloudPayload,
} from './cloudPayload';
import {
  buildWorkspaceTransferBundle,
  parseWorkspaceTransferBundle,
} from './cloudMerge';
import { PlotArc, PlotChapterNode } from '../types';

test('default plot arcs and nodes sanitize cleanly with local paths', () => {
  const arcs = sanitizePlotArcs(DEFAULT_PLOT_ARCS);
  const nodes = sanitizePlotNodes(DEFAULT_PLOT_NODES, arcs);

  assert.equal(arcs.length, DEFAULT_PLOT_ARCS.length);
  assert.equal(nodes.length, DEFAULT_PLOT_NODES.length);
  const arcIds = new Set(arcs.map((a) => a.id));
  for (const node of nodes) {
    assert.ok(arcIds.has(node.arcId), `node ${node.id} should belong to valid arc`);
    if (node.imageUrl) {
      assert.ok(node.imageUrl.startsWith('/assets/aistudio/'));
    }
  }
});

test('sanitizePlotArcs and sanitizePlotNodes drop invalid items and assign fallback arc', () => {
  const arcs = sanitizePlotArcs([
    null,
    { id: '', title: 'Missing ID' },
    { id: 'arc-valid', title: 'Valid Arc', order: 2 },
  ]);
  assert.equal(arcs.length, 1);
  assert.equal(arcs[0].id, 'arc-valid');

  const nodes = sanitizePlotNodes(
    [
      { id: 'bad-no-title', arcId: 'arc-valid' },
      {
        id: 'n1',
        arcId: 'arc-missing',
        kind: 'unknown-kind',
        title: 'Fallback Chapter',
        keyBeats: ['Beat 1', '', '   '],
        featuredCharacters: ['Main', 'Main', 'Cyndi'],
        order: 1,
      },
      { id: 'n1', arcId: 'arc-valid', title: 'Duplicate ID ignored' },
    ],
    arcs
  );
  assert.equal(nodes.length, 1);
  assert.equal(nodes[0].arcId, 'arc-valid');
  assert.equal(nodes[0].kind, 'main');
  assert.deepEqual(nodes[0].keyBeats, ['Beat 1']);
  assert.deepEqual(nodes[0].featuredCharacters, ['Main', 'Cyndi']);
});

test('buildAtlasLayout places spine nodes left-to-right and stacks branches without collision', () => {
  const sampleNodes: PlotChapterNode[] = [
    {
      id: 'm1',
      arcId: 'arc-1',
      kind: 'main',
      title: 'Main 1',
      summary: '',
      order: 1,
      updatedAt: 1,
    },
    {
      id: 'l1',
      arcId: 'arc-1',
      kind: 'landmark',
      title: 'Landmark 1',
      summary: '',
      order: 2,
      updatedAt: 1,
    },
    {
      id: 'm2',
      arcId: 'arc-1',
      kind: 'main',
      title: 'Main 2',
      summary: '',
      order: 3,
      updatedAt: 1,
    },
    {
      id: 'b-below-1',
      arcId: 'arc-1',
      parentId: 'm1',
      kind: 'side',
      branchSide: 'below',
      title: 'Side 1',
      summary: '',
      order: 1,
      updatedAt: 1,
    },
    {
      id: 'b-below-2',
      arcId: 'arc-1',
      parentId: 'm1',
      kind: 'character',
      branchSide: 'below',
      title: 'Char 1',
      summary: '',
      order: 2,
      updatedAt: 1,
    },
    {
      id: 'b-above',
      arcId: 'arc-1',
      parentId: 'm2',
      kind: 'event',
      branchSide: 'above',
      title: 'Event Above',
      summary: '',
      order: 1,
      updatedAt: 1,
    },
  ];

  const layout = buildAtlasLayout(sampleNodes);
  assert.equal(layout.spineNodes.length, 3);
  assert.equal(layout.branchNodes.length, 3);
  assert.ok(layout.spineNodes[0].x < layout.spineNodes[1].x);
  assert.ok(layout.spineNodes[1].x < layout.spineNodes[2].x);

  const below1 = layout.branchNodes.find((b) => b.node.id === 'b-below-1')!;
  const below2 = layout.branchNodes.find((b) => b.node.id === 'b-below-2')!;
  const above = layout.branchNodes.find((b) => b.node.id === 'b-above')!;

  assert.ok(below1.y > layout.spineY, 'below branch must sit beneath the spine');
  assert.ok(below2.y >= below1.y + ATLAS_NODE_HEIGHT, 'stacked below branches must not overlap');
  assert.ok(above.y >= 40, 'above branch must shift down to avoid clipping top edge');
  assert.ok(above.y + ATLAS_NODE_HEIGHT <= layout.spineY, 'above branch must stay above spine');
  assert.ok(layout.canvasHeight >= below2.y + ATLAS_NODE_HEIGHT);
});

test('mergePlotAtlasData performs union merge preferring newer updatedAt and preserving imageUrl', () => {
  const localArcs: PlotArc[] = [
    { id: 'a1', title: 'Old Arc', order: 1, updatedAt: 10 },
  ];
  const importedArcs: PlotArc[] = [
    { id: 'a1', title: 'New Arc', order: 1, updatedAt: 20 },
    { id: 'a2', title: 'Added Arc', order: 2, updatedAt: 5 },
  ];
  const localNodes: PlotChapterNode[] = [
    {
      id: 'n1',
      arcId: 'a1',
      kind: 'main',
      title: 'Old Title',
      summary: 'Old',
      imageUrl: '/assets/keep.jpg',
      order: 1,
      updatedAt: 10,
    },
  ];
  const importedNodes: PlotChapterNode[] = [
    {
      id: 'n1',
      arcId: 'a1',
      kind: 'main',
      title: 'New Title',
      summary: 'Updated summary',
      order: 1,
      updatedAt: 25,
    },
    {
      id: 'n2',
      arcId: 'a2',
      kind: 'side',
      title: 'New Branch',
      summary: 'Side',
      order: 1,
      updatedAt: 5,
    },
  ];

  const merged = mergePlotAtlasData(localArcs, localNodes, importedArcs, importedNodes);
  assert.equal(merged.changedCount, 4);
  assert.equal(merged.arcs.length, 2);
  assert.equal(merged.arcs.find((a) => a.id === 'a1')?.title, 'New Arc');
  assert.equal(merged.nodes.find((n) => n.id === 'n1')?.title, 'New Title');
  assert.equal(merged.nodes.find((n) => n.id === 'n1')?.imageUrl, '/assets/keep.jpg');
});

test('workspace transfer bundle round-trips plotArcs and plotNodes', () => {
  const bundle = buildWorkspaceTransferBundle({
    skins: [],
    characters: [],
    weapons: [],
    combos: [],
    banners: [],
    newsSlides: [],
    plotArcs: DEFAULT_PLOT_ARCS,
    plotNodes: DEFAULT_PLOT_NODES,
  });
  const parsed = parseWorkspaceTransferBundle(JSON.stringify(bundle));
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.bundle.plotArcs?.length, DEFAULT_PLOT_ARCS.length);
    assert.equal(parsed.bundle.plotNodes?.length, DEFAULT_PLOT_NODES.length);
  }
});

test('ID builders normalize Vietnamese diacritics cleanly', () => {
  const arcId = buildPlotArcId('Đại Lộ Pha Lê Aurelle');
  const nodeId = buildPlotNodeId('Mê Cung Gương & Tiếng Còi Đêm');
  assert.match(arcId, /^arc-dai-lo-pha-le-aurelle-[a-z0-9]+$/);
  assert.match(nodeId, /^plot-me-cung-guong-tieng-coi-dem-[a-z0-9]+$/);
});

test('mergeCloudPlotAtlasState preserves defaults when cloud is empty and syncs cloud when populated', () => {
  const emptyCloud = mergeCloudPlotAtlasState(DEFAULT_PLOT_ARCS, DEFAULT_PLOT_NODES, [], []);
  assert.equal(emptyCloud.arcs.length, DEFAULT_PLOT_ARCS.length);
  assert.equal(emptyCloud.nodes.length, DEFAULT_PLOT_NODES.length);

  const cloudArc: PlotArc = { id: 'arc-cloud', title: 'Hồi Cloud', order: 1, updatedAt: 99 };
  const cloudNode: PlotChapterNode = {
    id: 'plot-prologue-aurelle',
    arcId: 'arc-cloud',
    kind: 'main',
    title: 'Bản Cloud',
    summary: 'Đã đồng bộ',
    order: 1,
    updatedAt: 99,
  };
  const populated = mergeCloudPlotAtlasState(
    DEFAULT_PLOT_ARCS,
    DEFAULT_PLOT_NODES,
    [cloudArc],
    [cloudNode]
  );
  assert.equal(populated.arcs.length, 1);
  assert.equal(populated.arcs[0].title, 'Hồi Cloud');
  assert.equal(populated.nodes.length, 1);
  assert.equal(populated.nodes[0].title, 'Bản Cloud');
  assert.equal(
    populated.nodes[0].imageUrl,
    DEFAULT_PLOT_NODES.find((n) => n.id === 'plot-prologue-aurelle')?.imageUrl
  );
});

test('Firestore Plot Arc & Node payloads omit undefined fields and pass strict schema keys', () => {
  const arcPayload = buildPlotArcCloudPayload(
    { id: 'arc-1', title: 'Hồi Một', order: 1, updatedAt: 1000 },
    'main-studio',
    'uid-123'
  );
  assert.equal(arcPayload.workspaceId, 'main-studio');
  assert.equal(arcPayload.updatedByUid, 'uid-123');
  assert.equal(arcPayload.updatedAtMs, 1000);
  assert.equal('subtitle' in arcPayload, false);

  const nodePayload = buildPlotNodeCloudPayload(
    {
      id: 'plot-1',
      arcId: 'arc-1',
      kind: 'side',
      branchSide: 'above',
      title: 'Ngoại truyện',
      summary: 'Tóm tắt ngắn',
      keyBeats: ['A', '  '],
      featuredCharacters: ['Main', 'Main', 'Cyndi'],
      order: 2,
      isHighlight: true,
      updatedAt: 2000,
    },
    'main-studio',
    'uid-123'
  );
  assert.equal(nodePayload.kind, 'side');
  assert.equal(nodePayload.branchSide, 'above');
  assert.deepEqual(nodePayload.keyBeats, ['A']);
  assert.deepEqual(nodePayload.featuredCharacters, ['Main', 'Cyndi']);
  assert.equal(nodePayload.isHighlight, true);
  assert.equal('parentId' in nodePayload, false);
});

test('long chapters with 22 to 60 keyBeats are preserved without clipping at 12', () => {
  const arcs: PlotArc[] = [{ id: 'arc-sea', title: 'Estgear', order: 1, updatedAt: 1 }];
  const twentyTwoBeats = Array.from({ length: 22 }, (_, i) => `Diễn biến ${i + 1}`);
  const sixtyFiveBeats = Array.from({ length: 65 }, (_, i) => `Mốc ${i + 1}`);

  const sanitized = sanitizePlotNodes(
    [
      {
        id: 'plot-when-the-sea-calls-our-names-mxy5i1oq',
        arcId: 'arc-sea',
        kind: 'main',
        title: 'When the Sea Calls Our Names',
        summary: 'Chương dài có 22 mốc cốt truyện.',
        keyBeats: twentyTwoBeats,
        order: 1,
        updatedAt: 100,
      },
      {
        id: 'plot-capped-at-60',
        arcId: 'arc-sea',
        kind: 'main',
        title: 'Chương vượt trần',
        summary: 'Kiểm tra trần 60 mốc.',
        keyBeats: sixtyFiveBeats,
        order: 2,
        updatedAt: 101,
      },
    ],
    arcs
  );

  assert.equal(sanitized[0].keyBeats?.length, 22);
  assert.deepEqual(sanitized[0].keyBeats, twentyTwoBeats);
  assert.equal(sanitized[1].keyBeats?.length, 60);

  const cloud22 = buildPlotNodeCloudPayload(sanitized[0], 'main-studio', 'uid-owner');
  const cloud60 = buildPlotNodeCloudPayload(sanitized[1], 'main-studio', 'uid-owner');
  assert.equal((cloud22.keyBeats as string[]).length, 22);
  assert.equal((cloud60.keyBeats as string[]).length, 60);
});

test('mergeCloudPlotAtlasState preserves unsynced local arcs and chapters on refresh', () => {
  const localArcs: PlotArc[] = [
    { id: 'arc-aurelle-gala', title: 'Estgear', order: 1, updatedAt: 5000 },
    { id: 'arc-vesdinagg-mxybik9q', title: 'Vesdinagg', order: 2, updatedAt: 6000 },
  ];
  const cloudArcs: PlotArc[] = [
    { id: 'arc-aurelle-gala', title: 'Estgear - The Nation of Order', order: 1, updatedAt: 2000 },
  ];
  const localNodes: PlotChapterNode[] = [
    {
      id: 'plot-shared',
      arcId: 'arc-aurelle-gala',
      kind: 'main',
      title: 'Shared (Local Newer)',
      summary: 'Newer local summary',
      order: 1,
      updatedAt: 5000,
    },
    {
      id: 'plot-when-the-sea-calls-our-names-mxy5i1oq',
      arcId: 'arc-vesdinagg-mxybik9q',
      kind: 'main',
      title: 'When the Sea Calls Our Names',
      summary: 'Full 22-beat chapter',
      keyBeats: Array.from({ length: 22 }, (_, i) => `Beat ${i + 1}`),
      order: 1,
      updatedAt: 6000,
    },
  ];
  const cloudNodes: PlotChapterNode[] = [
    {
      id: 'plot-shared',
      arcId: 'arc-aurelle-gala',
      kind: 'main',
      title: 'Shared (Cloud Older)',
      summary: 'Older cloud summary',
      order: 1,
      updatedAt: 2000,
    },
    {
      id: 'plot-cloud-only',
      arcId: 'arc-aurelle-gala',
      kind: 'side',
      title: 'Cloud Only Chapter',
      summary: 'Present on Firestore',
      order: 2,
      updatedAt: 3000,
    },
  ];

  const merged = mergeCloudPlotAtlasState(localArcs, localNodes, cloudArcs, cloudNodes);
  assert.equal(merged.arcs.length, 2);
  assert.equal(merged.arcs.find((a) => a.id === 'arc-aurelle-gala')?.title, 'Estgear');
  assert.equal(merged.arcs.find((a) => a.id === 'arc-vesdinagg-mxybik9q')?.title, 'Vesdinagg');

  assert.equal(merged.nodes.length, 3);
  assert.equal(merged.nodes.find((n) => n.id === 'plot-shared')?.title, 'Shared (Local Newer)');
  assert.equal(
    merged.nodes.find((n) => n.id === 'plot-when-the-sea-calls-our-names-mxy5i1oq')?.keyBeats?.length,
    22
  );
  assert.equal(merged.nodes.find((n) => n.id === 'plot-cloud-only')?.title, 'Cloud Only Chapter');
});

test('isPlotAtlasMissingRealData flags untouched defaults or empty lists so stale clients auto-heal', () => {
  assert.equal(isPlotAtlasMissingRealData([], []), true);
  assert.equal(isPlotAtlasMissingRealData(DEFAULT_PLOT_ARCS, DEFAULT_PLOT_NODES), true);

  const realArc: PlotArc = { id: 'arc-estgear', title: 'Estgear', order: 1, updatedAt: 5000 };
  const realNode: PlotChapterNode = {
    id: 'plot-real-1',
    arcId: 'arc-estgear',
    kind: 'main',
    title: 'Chương 1',
    summary: 'Nội dung thật',
    order: 1,
    updatedAt: 5000,
  };
  assert.equal(isPlotAtlasMissingRealData([realArc], DEFAULT_PLOT_NODES), true);
  assert.equal(isPlotAtlasMissingRealData(DEFAULT_PLOT_ARCS, [realNode]), true);
  assert.equal(isPlotAtlasMissingRealData([realArc], [realNode]), false);
});
