import { useId } from 'react';

const INK = '#334155';
const MUTED = '#64748B';
const BLUE = '#2563EB';
const LINE = '#CBD5E1';

function clip(value, max) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function parseHead(card) {
  const text = String(card?.head || '').trim();
  const open = text.indexOf('(');
  const close = text.lastIndexOf(')');
  const name = (open > 0 ? text.slice(0, open) : text).trim();
  const inside = open > 0 && close > open ? text.slice(open + 1, close) : '';
  const columns = inside
    .split(',')
    .map((part) => {
      const tokens = part.trim().split(/\s+/).filter(Boolean);
      if (!tokens.length) return null;
      const upper = tokens.map((token) => token.toUpperCase());
      const key = upper.includes('PK') ? 'PK' : upper.includes('FK') ? 'FK' : '';
      return { name: tokens[0], ...(key ? { key } : {}) };
    })
    .filter(Boolean);
  if (!columns.some((col) => col.key === 'PK')) {
    const idColumn = columns.find((col) => col.name.toLowerCase() === 'id' && col.key !== 'FK');
    if (idColumn) idColumn.key = 'PK';
  }
  return { name, columns };
}

function entityScore(entityName, stem) {
  const name = String(entityName || '').toLowerCase();
  if (!stem) return 0;
  if (name === stem || name === `${stem}s` || name === `${stem}es`) return 3;
  if (name.endsWith(`_${stem}`) || name.endsWith(`_${stem}s`) || name.endsWith(`_${stem}es`)) return 2;
  return 0;
}

function inferRelations(entities) {
  const relations = [];
  const seen = new Set();
  for (const entity of entities) {
    for (const col of entity.columns || []) {
      const explicit = String(col.ref || '').trim();
      let target = null;
      if (explicit) {
        target = entities.find((item) => item.name.toLowerCase() === explicit.toLowerCase())?.name || null;
      } else if (col.key === 'FK' || /_id$/i.test(col.name || '')) {
        const stem = String(col.name || '').replace(/_id$/i, '').toLowerCase();
        let bestScore = 0;
        for (const item of entities) {
          if (item.name === entity.name) continue;
          const score = entityScore(item.name, stem);
          if (score > bestScore) {
            target = item.name;
            bestScore = score;
          }
        }
      }
      if (!target || target === entity.name) continue;
      const id = `${target}->${entity.name}:${col.name}`;
      if (seen.has(id)) continue;
      seen.add(id);
      relations.push({ from: target, to: entity.name, fromCard: '1', toCard: '*', label: col.name });
    }
  }
  return relations;
}

export function readErd(project) {
  const stored = project?.models?.erd;
  const storedEntities = Array.isArray(stored?.entities) ? stored.entities.filter((item) => item?.name) : [];
  if (storedEntities.length > 0) {
    const relations =
      Array.isArray(stored.relations) && stored.relations.length > 0
        ? stored.relations
        : inferRelations(storedEntities);
    return { entities: storedEntities, relations };
  }
  const entities = (Array.isArray(project?.erd) ? project.erd : []).map(parseHead).filter((item) => item.name);
  return { entities, relations: inferRelations(entities) };
}

function StepStrip({ steps, start = 1 }) {
  return (
    <ol className="mb-4 flex flex-wrap gap-1.5">
      {steps.map((step, index) => (
        <li
          key={step}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#FAFBFD] px-2.5 py-1 text-[11px] text-slate-600"
        >
          <span className="font-semibold text-sky-700">{start + index}</span>
          {step}
        </li>
      ))}
    </ol>
  );
}

function ModelCard({ title, purpose, zone, children }) {
  return (
    <section
      data-comment-zone={zone || title}
      className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
    >
      <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
      <p className="mb-4 mt-1 text-xs leading-relaxed text-slate-500">{purpose}</p>
      {children}
    </section>
  );
}

function EmptyNote({ children }) {
  return (
    <p className="rounded-xl border border-dashed border-slate-200 bg-[#FAFBFD] px-3 py-2.5 text-xs leading-relaxed text-slate-500">
      {children}
    </p>
  );
}

function SymbolChip({ caption, children }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-[#FAFBFD] px-2.5 py-1.5">
      <svg width="44" height="28" viewBox="0 0 44 28" aria-hidden="true">
        {children}
      </svg>
      <span className="max-w-[148px] text-[11px] leading-tight text-slate-600">{caption}</span>
    </div>
  );
}

function NotationLegend({ kind }) {
  return (
    <div data-notation-legend={kind} className="mb-4 flex flex-wrap gap-2">
      {kind === 'process' && (
        <>
          <SymbolChip caption="Tác nhân, người que">
            <circle cx="16" cy="6" r="3.2" fill="none" stroke={INK} strokeWidth="1.4" />
            <path d="M16 9.2 V18 M10 13 H22 M16 18 L12 24 M16 18 L20 24" fill="none" stroke={INK} strokeWidth="1.4" />
          </SymbolChip>
          <SymbolChip caption="Use case, động từ">
            <ellipse cx="22" cy="14" rx="16" ry="8" fill="#fff" stroke={BLUE} strokeWidth="1.4" />
          </SymbolChip>
          <SymbolChip caption="Liên kết nét liền">
            <line x1="4" y1="14" x2="40" y2="14" stroke={INK} strokeWidth="1.4" />
          </SymbolChip>
          <SymbolChip caption="«include» bắt buộc, nét đứt">
            <line x1="4" y1="14" x2="40" y2="14" stroke={BLUE} strokeWidth="1.4" strokeDasharray="4 3" />
          </SymbolChip>
          <SymbolChip caption="«extend» tùy chọn, nét đứt">
            <line x1="4" y1="14" x2="40" y2="14" stroke={MUTED} strokeWidth="1.4" strokeDasharray="2 3" />
          </SymbolChip>
          <SymbolChip caption="Bắt đầu, một nút">
            <circle cx="22" cy="14" r="6" fill={INK} />
          </SymbolChip>
          <SymbolChip caption="Việc, chữ nhật bo">
            <rect x="6" y="6" width="32" height="16" rx="6" fill="#fff" stroke={INK} strokeWidth="1.4" />
          </SymbolChip>
          <SymbolChip caption="Quyết định, đúng 2 lối ra">
            <path d="M22 4 L36 14 L22 24 L8 14 Z" fill="#fff" stroke={INK} strokeWidth="1.4" />
          </SymbolChip>
          <SymbolChip caption="Kết thúc, ít nhất một">
            <circle cx="22" cy="14" r="7" fill="none" stroke={INK} strokeWidth="1.4" />
            <circle cx="22" cy="14" r="4" fill={INK} />
          </SymbolChip>
        </>
      )}
      {kind === 'structure' && (
        <>
          <SymbolChip caption="Thực thể, một PK gạch chân">
            <rect x="4" y="4" width="36" height="20" rx="3" fill="#fff" stroke={LINE} />
            <text x="8" y="17" fontSize="9" fill={BLUE}>id</text>
            <line x1="8" y1="19" x2="16" y2="19" stroke={INK} />
          </SymbolChip>
          <SymbolChip caption="Một gạch = đúng 1">
            <line x1="8" y1="14" x2="30" y2="14" stroke={INK} strokeWidth="1.4" />
            <line x1="32" y1="8" x2="32" y2="20" stroke={INK} strokeWidth="1.6" />
          </SymbolChip>
          <SymbolChip caption="Chân quạ = nhiều">
            <line x1="6" y1="14" x2="24" y2="14" stroke={INK} strokeWidth="1.4" />
            <path d="M24 14 L38 8 M24 14 L38 14 M24 14 L38 20" fill="none" stroke={INK} strokeWidth="1.3" />
          </SymbolChip>
          <SymbolChip caption="Gọi, mũi tên liền">
            <line x1="4" y1="14" x2="34" y2="14" stroke={INK} strokeWidth="1.4" />
            <path d="M30 10 L38 14 L30 18" fill="none" stroke={INK} strokeWidth="1.4" />
          </SymbolChip>
          <SymbolChip caption="Trả về, mũi tên đứt">
            <line x1="4" y1="14" x2="34" y2="14" stroke={MUTED} strokeWidth="1.4" strokeDasharray="4 3" />
            <path d="M30 10 L38 14 L30 18" fill="none" stroke={MUTED} strokeWidth="1.4" />
          </SymbolChip>
          <SymbolChip caption="MVC: View gọi Controller, Controller gọi Model">
            <path d="M6 18 V8 H16 V18 M20 8 H30 V18 H20 Z M34 8 H42 V18 H34 Z" fill="none" stroke={INK} strokeWidth="1.2" />
          </SymbolChip>
        </>
      )}
      {kind === 'plan' && (
        <>
          <SymbolChip caption="R — người làm">
            <text x="16" y="18" fontSize="13" fontWeight="700" fill={BLUE}>R</text>
          </SymbolChip>
          <SymbolChip caption="A — một người duyệt">
            <text x="16" y="18" fontSize="13" fontWeight="700" fill="#B45309">A</text>
          </SymbolChip>
          <SymbolChip caption="C — người góp ý">
            <text x="16" y="18" fontSize="13" fontWeight="700" fill={INK}>C</text>
          </SymbolChip>
          <SymbolChip caption="I — người được biết">
            <text x="16" y="18" fontSize="13" fontWeight="700" fill={MUTED}>I</text>
          </SymbolChip>
        </>
      )}
    </div>
  );
}

function ArrowDefs({ id }) {
  return (
    <defs>
      <marker id={`${id}-sync`} markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
        <path d="M0,0 L7,3 L0,6 Z" fill={INK} />
      </marker>
      <marker id={`${id}-back`} markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
        <path d="M0,0 L7,3 L0,6 Z" fill={MUTED} />
      </marker>
    </defs>
  );
}

function retreat(point, origin, dist) {
  const dx = point.x - origin.x;
  const dy = point.y - origin.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: point.x - (dx / len) * dist, y: point.y - (dy / len) * dist };
}

function borderPoint(node, toward) {
  const dx = toward.cx - node.cx;
  const dy = toward.cy - node.cy;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return { x: dx >= 0 ? node.x + node.w : node.x, y: node.cy };
  }
  return { x: node.cx, y: dy >= 0 ? node.y + node.h : node.y };
}

function placeCardinality(box, border, card) {
  const dx = border.x - box.cx;
  const dy = border.y - box.cy;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const at = (dist) => ({ x: border.x + ux * dist, y: border.y + uy * dist });
  if (card !== '*') {
    const bar = at(12);
    return {
      anchor: bar,
      node: (
        <line
          x1={bar.x + px * 7}
          y1={bar.y + py * 7}
          x2={bar.x - px * 7}
          y2={bar.y - py * 7}
          stroke={INK}
          strokeWidth="1.6"
        />
      )
    };
  }
  const tip = at(3);
  const joint = at(18);
  return {
    anchor: joint,
    node: (
      <g data-crows-foot="1" fill="none" stroke={INK} strokeWidth="1.4">
        <line x1={joint.x} y1={joint.y} x2={tip.x} y2={tip.y} />
        <line x1={joint.x} y1={joint.y} x2={tip.x + px * 7} y2={tip.y + py * 7} />
        <line x1={joint.x} y1={joint.y} x2={tip.x - px * 7} y2={tip.y - py * 7} />
      </g>
    )
  };
}

function layoutErd(entities) {
  const boxW = 214;
  const colCount = entities.length <= 1 ? 1 : 2;
  const gapX = 84;
  const gapY = 48;
  const pad = 18;
  const heights = entities.map((entity) => 40 + Math.max(entity.columns?.length || 1, 1) * 18);
  const rowCount = Math.ceil(entities.length / colCount);
  const rowHeights = Array.from({ length: rowCount }, (_, row) => {
    let max = 0;
    for (let col = 0; col < colCount; col += 1) {
      const index = row * colCount + col;
      if (index < heights.length) max = Math.max(max, heights[index]);
    }
    return max;
  });
  const boxes = entities.map((entity, index) => {
    const col = index % colCount;
    const row = Math.floor(index / colCount);
    const y = pad + rowHeights.slice(0, row).reduce((sum, height) => sum + height + gapY, 0);
    const h = heights[index];
    const x = pad + col * (boxW + gapX);
    return { ...entity, x, y, w: boxW, h, cx: x + boxW / 2, cy: y + h / 2 };
  });
  const width = pad * 2 + colCount * boxW + (colCount - 1) * gapX;
  const height = pad + rowHeights.reduce((sum, height) => sum + height, 0) + Math.max(rowCount - 1, 0) * gapY + pad;
  return { boxes, width, height };
}

function ErdDiagram({ project }) {
  const { entities, relations } = readErd(project);
  if (entities.length === 0) {
    return <EmptyNote>Chưa có bảng. Mỗi bảng cần đúng một PK. FK ghi bảng đích. Tiền dùng DECIMAL.</EmptyNote>;
  }
  const { boxes, width, height } = layoutErd(entities);
  const byName = new Map(boxes.map((box) => [box.name.toLowerCase(), box]));
  return (
    <div className="overflow-x-auto" data-model-board="erd" data-relation-count={relations.length}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Sơ đồ thực thể Crow’s foot">
        {boxes.map((box) => (
          <g key={box.name} data-entity={box.name}>
            <rect x={box.x} y={box.y} width={box.w} height={box.h} rx="8" fill="#fff" stroke={LINE} />
            <path d={`M${box.x + 8} ${box.y + 28} H${box.x + box.w - 8}`} stroke={LINE} />
            <rect x={box.x + 1} y={box.y + 1} width={box.w - 2} height="27" rx="7" fill="#F0F7FF" />
            <text x={box.x + 10} y={box.y + 18} fontSize="12" fontWeight="600" fill={BLUE} fontFamily="ui-monospace, monospace">
              {clip(box.name, 24)}
            </text>
            {(box.columns || []).slice(0, 12).map((col, index) => {
              const y = box.y + 46 + index * 18;
              const label = col.key === 'FK' && col.ref ? `${col.name} → ${col.ref}` : col.name;
              return (
                <g key={`${box.name}-${col.name}-${index}`}>
                  <text
                    x={box.x + 10}
                    y={y}
                    fontSize="11"
                    fill={col.key === 'FK' ? BLUE : INK}
                    fontFamily="ui-monospace, monospace"
                  >
                    {clip(label, 28)}
                  </text>
                  {col.key === 'PK' && (
                    <line
                      x1={box.x + 10}
                      y1={y + 2}
                      x2={box.x + 10 + Math.min(String(col.name || '').length, 18) * 6.6}
                      y2={y + 2}
                      stroke={INK}
                    />
                  )}
                </g>
              );
            })}
          </g>
        ))}
        {relations.map((rel) => {
          const fromBox = byName.get(String(rel.from || '').toLowerCase());
          const toBox = byName.get(String(rel.to || '').toLowerCase());
          if (!fromBox || !toBox) return null;
          const from = borderPoint(fromBox, toBox);
          const to = borderPoint(toBox, fromBox);
          const fromCard = rel.fromCard === '*' ? '*' : '1';
          const toCard = rel.toCard === '*' ? '*' : '1';
          const fromMark = placeCardinality(fromBox, from, fromCard);
          const toMark = placeCardinality(toBox, to, toCard);
          return (
            <g key={`${rel.from}-${rel.to}-${rel.label || ''}`} data-relation={`${rel.from}-${rel.to}`}>
              <line x1={fromMark.anchor.x} y1={fromMark.anchor.y} x2={toMark.anchor.x} y2={toMark.anchor.y} stroke={MUTED} strokeWidth="1.4" />
              {fromMark.node}
              {toMark.node}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function UseCaseDiagram({ model }) {
  const actors = (model?.actors || []).slice(0, 8);
  const cases = (model?.cases || []).slice(0, 12);
  if (actors.length === 0 || cases.length === 0) {
    return (
      <EmptyNote>
        Chưa có use case. Tác nhân là người que, ca sử dụng là elip mang động từ. Nét liền nối người với ca. Nét đứt «include» là ca bắt buộc, «extend» là ca tùy chọn. Không nối hai tác nhân với nhau.
      </EmptyNote>
    );
  }
  const actorGap = 108;
  const caseGap = 74;
  const height = Math.max(actors.length * actorGap, cases.length * caseGap, 140) + 28;
  const actorPos = actors.map((actor, index) => ({ ...actor, x: 64, y: 46 + index * actorGap }));
  const casePos = cases.map((item, index) => ({ ...item, cx: 330, cy: 52 + index * caseGap }));
  const actorById = new Map(actorPos.map((actor) => [actor.id, actor]));
  const caseById = new Map(casePos.map((item) => [item.id, item]));
  return (
    <div className="overflow-x-auto" data-model-board="usecase">
      <svg width="470" height={height} viewBox={`0 0 470 ${height}`} role="img" aria-label="Sơ đồ use case">
        {casePos.flatMap((item) =>
          (item.actors || []).map((actorId) => {
            const actor = actorById.get(actorId);
            if (!actor) return null;
            return (
              <line
                key={`${actor.id}-${item.id}`}
                x1={actor.x + 16}
                y1={actor.y + 8}
                x2={item.cx - 92}
                y2={item.cy}
                stroke={INK}
                strokeWidth="1.3"
              />
            );
          })
        )}
        {casePos.flatMap((item) =>
          [...(item.include || []).map((id) => ({ id, kind: 'include' })), ...(item.extend || []).map((id) => ({ id, kind: 'extend' }))].map(
            (link) => {
              const target = caseById.get(link.id);
              if (!target) return null;
              const midX = (item.cx + target.cx) / 2 + 78;
              const midY = (item.cy + target.cy) / 2;
              return (
                <g key={`${item.id}-${link.kind}-${link.id}`}>
                  <line
                    x1={item.cx + 70}
                    y1={item.cy}
                    x2={target.cx + 70}
                    y2={target.cy}
                    stroke={link.kind === 'include' ? BLUE : MUTED}
                    strokeDasharray={link.kind === 'include' ? '5 3' : '2 3'}
                  />
                  <rect x={midX - 28} y={midY - 8} width="56" height="14" fill="#fff" />
                  <text x={midX} y={midY + 3} textAnchor="middle" fontSize="10" fill={link.kind === 'include' ? BLUE : MUTED}>
                    {link.kind === 'include' ? '«include»' : '«extend»'}
                  </text>
                </g>
              );
            }
          )
        )}
        {casePos.map((item) => (
          <g key={item.id}>
            <ellipse cx={item.cx} cy={item.cy} rx="92" ry="26" fill="#fff" stroke={BLUE} strokeWidth="1.4" />
            <text x={item.cx} y={item.cy + 4} textAnchor="middle" fontSize="12" fill={INK}>
              {clip(item.name, 22)}
            </text>
          </g>
        ))}
        {actorPos.map((actor) => (
          <g key={actor.id}>
            <circle cx={actor.x} cy={actor.y - 16} r="9" fill="none" stroke={INK} strokeWidth="1.5" />
            <path
              d={`M${actor.x} ${actor.y - 7} V${actor.y + 16} M${actor.x - 14} ${actor.y + 2} H${actor.x + 14} M${actor.x} ${actor.y + 16} L${actor.x - 12} ${actor.y + 34} M${actor.x} ${actor.y + 16} L${actor.x + 12} ${actor.y + 34}`}
              fill="none"
              stroke={INK}
              strokeWidth="1.5"
            />
            <text x={actor.x} y={actor.y + 52} textAnchor="middle" fontSize="11" fill={INK}>
              {clip(actor.name, 18)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function layoutActivity(activity) {
  const nodes = activity?.nodes || [];
  const edges = activity?.edges || [];
  const start = nodes.find((node) => node.type === 'start') || nodes[0];
  const depth = new Map();
  if (start) depth.set(start.id, 0);
  const queue = start ? [start.id] : [];
  while (queue.length) {
    const id = queue.shift();
    const level = depth.get(id) || 0;
    if (level > nodes.length + 1) continue;
    for (const edge of edges) {
      if (edge.from !== id || depth.has(edge.to)) continue;
      depth.set(edge.to, level + 1);
      queue.push(edge.to);
    }
  }
  nodes.forEach((node, index) => {
    if (!depth.has(node.id)) depth.set(node.id, nodes.length + index);
  });
  const groups = new Map();
  for (const node of nodes) {
    const level = depth.get(node.id);
    if (!groups.has(level)) groups.set(level, []);
    groups.get(level).push(node);
  }
  const levels = [...groups.keys()].sort((a, b) => a - b);
  const placed = [];
  levels.forEach((level, col) => {
    groups.get(level).forEach((node, row) => {
      const w = node.type === 'task' ? 136 : node.type === 'decision' ? 84 : 28;
      const h = node.type === 'task' ? 42 : node.type === 'decision' ? 58 : 28;
      const x = 24 + col * 176 + (136 - w) / 2;
      const y = 20 + row * 96;
      placed.push({ ...node, x, y, w, h, cx: x + w / 2, cy: y + h / 2 });
    });
  });
  const width = 48 + Math.max(levels.length, 1) * 176;
  const tallest = Math.max(...levels.map((level) => groups.get(level).length), 1);
  return { nodes: placed, edges, width, height: 36 + tallest * 96 };
}

function ActivityDiagram({ model }) {
  const marker = useId().replace(/:/g, '');
  const nodes = model?.nodes || [];
  if (!nodes.some((node) => node.type === 'start') || !nodes.some((node) => node.type === 'end')) {
    return (
      <EmptyNote>
        Chưa có luồng nhánh. Đúng một nút tròn đặc để bắt đầu, chữ nhật bo là việc, thoi là quyết định với đúng hai lối ra, tròn đôi là kết thúc.
      </EmptyNote>
    );
  }
  const laid = layoutActivity(model);
  const byId = new Map(laid.nodes.map((node) => [node.id, node]));
  return (
    <div className="overflow-x-auto" data-model-board="activity">
      {model.title ? <div className="mb-2 text-xs font-medium text-slate-700">{model.title}</div> : null}
      <svg width={laid.width} height={laid.height} viewBox={`0 0 ${laid.width} ${laid.height}`} role="img" aria-label="Sơ đồ luồng hoạt động">
        <ArrowDefs id={marker} />
        {laid.edges.map((edge, index) => {
          const from = byId.get(edge.from);
          const to = byId.get(edge.to);
          if (!from || !to) return null;
          const start = borderPoint(from, to);
          const end = borderPoint(to, from);
          const tip = retreat(end, start, 8);
          const midX = (start.x + tip.x) / 2;
          const midY = (start.y + tip.y) / 2;
          return (
            <g key={`${edge.from}-${edge.to}-${index}`}>
              <line
                x1={start.x}
                y1={start.y}
                x2={tip.x}
                y2={tip.y}
                stroke={INK}
                strokeWidth="1.3"
                markerEnd={`url(#${marker}-sync)`}
              />
              {edge.label ? (
                <text x={midX} y={midY - 4} textAnchor="middle" fontSize="10" fill={BLUE}>
                  {clip(edge.label, 16)}
                </text>
              ) : null}
            </g>
          );
        })}
        {laid.nodes.map((node) => {
          if (node.type === 'start') {
            return <circle key={node.id} cx={node.cx} cy={node.cy} r="8" fill={INK} />;
          }
          if (node.type === 'end') {
            return (
              <g key={node.id}>
                <circle cx={node.cx} cy={node.cy} r="10" fill="#fff" stroke={INK} strokeWidth="1.5" />
                <circle cx={node.cx} cy={node.cy} r="5.5" fill={INK} />
              </g>
            );
          }
          if (node.type === 'decision') {
            return (
              <g key={node.id}>
                <path
                  d={`M${node.cx} ${node.y} L${node.x + node.w} ${node.cy} L${node.cx} ${node.y + node.h} L${node.x} ${node.cy} Z`}
                  fill="#fff"
                  stroke={INK}
                  strokeWidth="1.4"
                />
                <text x={node.cx} y={node.cy + 3} textAnchor="middle" fontSize="10" fill={INK}>
                  {clip(node.label, 12)}
                </text>
              </g>
            );
          }
          return (
            <g key={node.id}>
              <rect x={node.x} y={node.y} width={node.w} height={node.h} rx="10" fill="#fff" stroke={INK} strokeWidth="1.4" />
              <text x={node.cx} y={node.cy + 4} textAnchor="middle" fontSize="11" fill={INK}>
                {clip(node.label, 18)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function SequenceDiagram({ model }) {
  const marker = useId().replace(/:/g, '');
  const participants = (model?.participants || []).slice(0, 6);
  const messages = (model?.messages || []).slice(0, 12);
  if (participants.length < 2 || messages.length === 0) {
    return (
      <EmptyNote>
        Chưa có sequence. Một sơ đồ là một kịch bản. Mỗi bên có đường sống nét đứt. Mũi tên liền là gọi, mũi tên đứt là trả về. from và to phải là thành phần có trong sơ đồ.
      </EmptyNote>
    );
  }
  const colW = 156;
  const width = 28 + participants.length * colW;
  const height = 86 + messages.length * 36;
  const pos = participants.map((name, index) => ({ name, cx: 28 + index * colW + 62 }));
  const at = new Map(pos.map((item) => [item.name, item.cx]));
  return (
    <div className="overflow-x-auto" data-model-board="sequence">
      {model.title ? <div className="mb-2 text-xs font-medium text-slate-700">{model.title}</div> : null}
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Sơ đồ sequence">
        <ArrowDefs id={marker} />
        {pos.map((item) => (
          <g key={item.name}>
            <rect x={item.cx - 58} y="12" width="116" height="32" rx="8" fill="#F0F7FF" stroke={LINE} />
            <text x={item.cx} y="32" textAnchor="middle" fontSize="11" fill={INK}>
              {clip(item.name, 16)}
            </text>
            <line x1={item.cx} y1="44" x2={item.cx} y2={height - 12} stroke={MUTED} strokeDasharray="4 4" />
          </g>
        ))}
        {messages.map((message, index) => {
          const y = 72 + index * 36;
          const x1 = at.get(message.from);
          const x2 = at.get(message.to);
          if (x1 == null || x2 == null) return null;
          const back = message.kind === 'return';
          if (message.from === message.to) {
            return (
              <g key={`${message.label}-${index}`}>
                <path
                  d={`M${x1} ${y} h 26 v 16 h -26`}
                  fill="none"
                  stroke={back ? MUTED : INK}
                  strokeDasharray={back ? '4 3' : undefined}
                  markerEnd={`url(#${marker}-${back ? 'back' : 'sync'})`}
                />
                <text x={x1 + 30} y={y + 8} fontSize="10" fill={INK}>
                  {clip(message.label, 18)}
                </text>
              </g>
            );
          }
          const dir = x2 > x1 ? 1 : -1;
          const tip = x2 - dir * 8;
          return (
            <g key={`${message.label}-${index}`}>
              <line
                x1={x1}
                y1={y}
                x2={tip}
                y2={y}
                stroke={back ? MUTED : INK}
                strokeDasharray={back ? '4 3' : undefined}
                markerEnd={`url(#${marker}-${back ? 'back' : 'sync'})`}
              />
              <text x={(x1 + x2) / 2} y={y - 6} textAnchor="middle" fontSize="10" fill={INK}>
                {clip(message.label, 28)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const ARCH_ORDER = {
  mvc: ['view', 'controller', 'model'],
  layers: ['presentation', 'application', 'domain', 'data'],
};
const ARCH_LABEL = {
  view: 'View',
  controller: 'Controller',
  model: 'Model',
  presentation: 'Giao diện',
  application: 'Ứng dụng',
  domain: 'Nghiệp vụ',
  data: 'Dữ liệu',
};

function ArchitectureDiagram({ model }) {
  const marker = useId().replace(/:/g, '');
  const style = model?.style === 'layers' ? 'layers' : model?.style === 'mvc' ? 'mvc' : '';
  const boxes = model?.boxes || [];
  if (!style || boxes.length === 0) {
    return (
      <EmptyNote>
        Chưa có khối kiến trúc chi tiết. MVC chỉ đi View → Controller → Model. Bốn tầng đi Giao diện → Ứng dụng → Nghiệp vụ → Dữ liệu, không nhảy cóc. Các tầng chữ phía dưới vẫn là mô tả hiện tại của dự án.
      </EmptyNote>
    );
  }
  const order = ARCH_ORDER[style];
  const bands = order
    .map((layer) => ({ layer, boxes: boxes.filter((box) => box.layer === layer) }))
    .filter((band) => band.boxes.length > 0);
  const width = 640;
  const bandH = 78;
  const height = 16 + bands.length * bandH;
  const placed = [];
  bands.forEach((band, bandIndex) => {
    const gap = 12;
    const inner = width - 150;
    const boxW = Math.min(160, (inner - gap * (band.boxes.length - 1)) / band.boxes.length);
    band.boxes.forEach((box, index) => {
      const x = 132 + index * (boxW + gap);
      const y = 16 + bandIndex * bandH + 22;
      placed.push({ ...box, x, y, w: boxW, h: 36, cx: x + boxW / 2, cy: y + 18 });
    });
  });
  const byId = new Map(placed.map((box) => [box.id, box]));
  return (
    <div className="overflow-x-auto" data-model-board="architecture" data-arch-style={style}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Sơ đồ kiến trúc">
        <ArrowDefs id={marker} />
        {bands.map((band, index) => (
          <text key={band.layer} x="16" y={16 + index * bandH + 44} fontSize="11" fill={MUTED}>
            {ARCH_LABEL[band.layer]}
          </text>
        ))}
        {(model.links || []).map((link, index) => {
          const from = byId.get(link.from);
          const to = byId.get(link.to);
          if (!from || !to) return null;
          return (
            <g key={`${link.from}-${link.to}-${index}`}>
              <line
                x1={from.cx}
                y1={from.y + from.h}
                x2={to.cx}
                y2={to.y}
                stroke={INK}
                markerEnd={`url(#${marker}-sync)`}
              />
              {link.label ? (
                <text x={(from.cx + to.cx) / 2 + 6} y={(from.y + from.h + to.y) / 2} fontSize="10" fill={MUTED}>
                  {clip(link.label, 18)}
                </text>
              ) : null}
            </g>
          );
        })}
        {placed.map((box) => (
          <g key={box.id}>
            <rect x={box.x} y={box.y} width={box.w} height={box.h} rx="8" fill="#fff" stroke={BLUE} />
            <text x={box.cx} y={box.cy + 4} textAnchor="middle" fontSize="11" fill={INK}>
              {clip(box.name, 18)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

const ANALYSIS_STEPS = [
  'Tác nhân và use case',
  'Luồng có nhánh',
  'Swimlane trách nhiệm',
  'Sequence một kịch bản',
  'ERD',
  'MVC hoặc 4 tầng',
  'Wireframe',
];

const PLAN_STEPS = [
  'Phạm vi đã có mã F-xx',
  'WBS, mỗi việc 1–5 ngày',
  'RACI, đúng một người A',
  'Phụ thuộc và đường găng',
  'Design Freeze → RC → UAT → Go-Live',
];

export function DesignProcessBoard({ project }) {
  return (
    <div className="space-y-4" data-model-board="process">
      <ModelCard
        title="Trình tự phân tích thiết kế"
        purpose="Vẽ đúng sơ đồ cho câu hỏi đang cần trả lời. Use case nói ai được làm gì. Luồng nói thứ tự và nhánh. Swimlane phía trên nói ai cầm từng bước."
        zone="Trình tự phân tích"
      >
        <StepStrip steps={ANALYSIS_STEPS} />
        <NotationLegend kind="process" />
      </ModelCard>
      <ModelCard
        title="Sơ đồ Use case"
        purpose="Ai được làm việc gì. Không vẽ các bước bên trong ca sử dụng."
        zone="Sơ đồ Use case"
      >
        <UseCaseDiagram model={project?.models?.useCases} />
      </ModelCard>
      <ModelCard
        title="Luồng hoạt động"
        purpose="Thứ tự việc và nhánh Có hoặc Không. Mỗi quyết định có đúng hai đường ra."
        zone="Luồng hoạt động"
      >
        <ActivityDiagram model={project?.models?.activity} />
      </ModelCard>
    </div>
  );
}

export function DesignStructureBoard({ project }) {
  return (
    <div className="space-y-4" data-model-board="structure">
      <ModelCard
        title="Ký hiệu dữ liệu, sequence và kiến trúc"
        purpose="ERD nói dữ liệu nào được lưu, khóa nào và quan hệ một-nhiều. Sequence nói thứ tự thông điệp trong một kịch bản. Kiến trúc nói chỗ đặt giao diện, luật nghiệp vụ và dữ liệu."
        zone="Ký hiệu kiến trúc"
      >
        <StepStrip steps={ANALYSIS_STEPS.slice(3, 6)} start={4} />
        <NotationLegend kind="structure" />
      </ModelCard>
      <ModelCard
        title="Sơ đồ dữ liệu Crow’s foot"
        purpose="Hộp là thực thể. PK gạch chân, mỗi bảng đúng một PK. Một gạch là một bản ghi, chân quạ là nhiều. Quan hệ chỉ nối khi cột khóa ngoại khớp một bảng đang có."
        zone="ERD Crow’s foot"
      >
        <ErdDiagram project={project} />
      </ModelCard>
      <ModelCard
        title="Sơ đồ sequence"
        purpose="Một kịch bản trao đổi giữa người, dịch vụ và dữ liệu. Không gom cả hệ thống vào một sequence."
        zone="Sơ đồ sequence"
      >
        <SequenceDiagram model={project?.models?.sequence} />
      </ModelCard>
      <ModelCard
        title="Khối MVC hoặc 4 tầng"
        purpose="View chỉ gọi Controller. Controller gọi Model. Model không gọi View. Tầng trên không nhảy cóc qua tầng nghiệp vụ xuống dữ liệu."
        zone="Khối kiến trúc"
      >
        <ArchitectureDiagram model={project?.models?.architecture} />
      </ModelCard>
    </div>
  );
}

const RACI_TONE = {
  R: 'bg-sky-50 text-sky-800',
  A: 'bg-amber-100 text-amber-900',
  C: 'bg-slate-100 text-slate-700',
  I: 'text-slate-400',
};

export function RaciBoard({ project }) {
  const raci = project?.models?.raci;
  const roles = Array.isArray(raci?.roles) ? raci.roles : [];
  const rows = Array.isArray(raci?.rows) ? raci.rows : [];
  return (
    <div data-comment-zone="Bảng RACI" data-model-board="raci" className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <h3 className="text-sm font-semibold text-slate-800">Bảng RACI</h3>
      <p className="mb-4 mt-1 text-xs leading-relaxed text-slate-500">
        R là người làm, A là người duyệt cuối, C là người góp ý, I là người được biết. Mỗi việc có đúng một A. Bảng này không thay đầu việc trên Gantt.
      </p>
      <StepStrip steps={PLAN_STEPS} />
      <NotationLegend kind="plan" />
      {roles.length < 2 || rows.length === 0 ? (
        <EmptyNote>Chưa có bảng RACI. Khi lập kế hoạch, mỗi việc cần đúng một người chịu trách nhiệm cuối.</EmptyNote>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wide text-slate-400">
                <th className="px-3 py-2 font-semibold">Việc</th>
                {roles.map((role) => (
                  <th key={role} className="px-3 py-2 text-center font-semibold">
                    {role}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.work} className="border-b border-slate-50">
                  <td className="px-3 py-2.5 font-medium text-slate-800">{row.work}</td>
                  {roles.map((role) => {
                    const mark = row.cells?.[role] || '';
                    return (
                      <td key={role} className="px-3 py-2.5 text-center">
                        {mark ? (
                          <span className={`inline-flex h-6 w-6 items-center justify-center rounded-md text-[11px] font-bold ${RACI_TONE[mark] || ''}`}>
                            {mark}
                          </span>
                        ) : (
                          <span className="text-slate-200">·</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
