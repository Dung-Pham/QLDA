import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookmarkCheck,
  BookmarkPlus,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Layers,
  Loader2,
  Maximize2,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react';

// ============================================================================
// SAFE SVG SANITIZER & REACT RENDERER (ZERO dangerouslySetInnerHTML)
// ============================================================================

const ALLOWED_SVG_TAGS = {
  svg: 'svg',
  g: 'g',
  defs: 'defs',
  lineargradient: 'linearGradient',
  radialgradient: 'radialGradient',
  stop: 'stop',
  rect: 'rect',
  circle: 'circle',
  ellipse: 'ellipse',
  line: 'line',
  polyline: 'polyline',
  polygon: 'polygon',
  path: 'path',
  text: 'text',
  tspan: 'tspan',
  clippath: 'clipPath',
  filter: 'filter',
  fedropshadow: 'feDropShadow',
  marker: 'marker',
};

const ALLOWED_SVG_ATTRS = {
  viewbox: 'viewBox',
  preserveaspectratio: 'preserveAspectRatio',
  d: 'd',
  x: 'x',
  y: 'y',
  x1: 'x1',
  y1: 'y1',
  x2: 'x2',
  y2: 'y2',
  cx: 'cx',
  cy: 'cy',
  r: 'r',
  rx: 'rx',
  ry: 'ry',
  fx: 'fx',
  fy: 'fy',
  width: 'width',
  height: 'height',
  fill: 'fill',
  'fill-opacity': 'fillOpacity',
  fillopacity: 'fillOpacity',
  'fill-rule': 'fillRule',
  fillrule: 'fillRule',
  stroke: 'stroke',
  'stroke-width': 'strokeWidth',
  strokewidth: 'strokeWidth',
  'stroke-dasharray': 'strokeDasharray',
  strokedasharray: 'strokeDasharray',
  'stroke-dashoffset': 'strokeDashoffset',
  strokedashoffset: 'strokeDashoffset',
  'stroke-linecap': 'strokeLinecap',
  strokelinecap: 'strokeLinecap',
  'stroke-linejoin': 'strokeLinejoin',
  strokelinejoin: 'strokeLinejoin',
  'stroke-opacity': 'strokeOpacity',
  strokeopacity: 'strokeOpacity',
  opacity: 'opacity',
  transform: 'transform',
  offset: 'offset',
  id: 'id',
  points: 'points',
  dx: 'dx',
  dy: 'dy',
  'text-anchor': 'textAnchor',
  textanchor: 'textAnchor',
  'dominant-baseline': 'dominantBaseline',
  dominantbaseline: 'dominantBaseline',
  'font-size': 'fontSize',
  fontsize: 'fontSize',
  'font-weight': 'fontWeight',
  fontweight: 'fontWeight',
  'font-family': 'fontFamily',
  fontfamily: 'fontFamily',
  'letter-spacing': 'letterSpacing',
  letterspacing: 'letterSpacing',
  'stop-color': 'stopColor',
  stopcolor: 'stopColor',
  'stop-opacity': 'stopOpacity',
  stopopacity: 'stopOpacity',
  'clip-path': 'clipPath',
  clippath: 'clipPath',
  'clip-rule': 'clipRule',
  cliprule: 'clipRule',
  filter: 'filter',
  'marker-end': 'markerEnd',
  markerend: 'markerEnd',
  'marker-start': 'markerStart',
  markerstart: 'markerStart',
  stddeviation: 'stdDeviation',
  'std-deviation': 'stdDeviation',
  'flood-color': 'floodColor',
  floodcolor: 'floodColor',
  'flood-opacity': 'floodOpacity',
  floodopacity: 'floodOpacity',
  orient: 'orient',
  refx: 'refX',
  refy: 'refY',
  markerwidth: 'markerWidth',
  markerheight: 'markerHeight',
  markerunits: 'markerUnits',
  gradientunits: 'gradientUnits',
  gradienttransform: 'gradientTransform',
  spreadmethod: 'spreadMethod',
};

const REACT_TO_SVG_ATTR = {
  viewBox: 'viewBox',
  preserveAspectRatio: 'preserveAspectRatio',
  fillOpacity: 'fill-opacity',
  fillRule: 'fill-rule',
  strokeWidth: 'stroke-width',
  strokeDasharray: 'stroke-dasharray',
  strokeDashoffset: 'stroke-dashoffset',
  strokeLinecap: 'stroke-linecap',
  strokeLinejoin: 'stroke-linejoin',
  strokeOpacity: 'stroke-opacity',
  textAnchor: 'text-anchor',
  dominantBaseline: 'dominant-baseline',
  fontSize: 'font-size',
  fontWeight: 'font-weight',
  fontFamily: 'font-family',
  letterSpacing: 'letter-spacing',
  stopColor: 'stop-color',
  stopOpacity: 'stop-opacity',
  clipPath: 'clip-path',
  clipRule: 'clip-rule',
  markerEnd: 'marker-end',
  markerStart: 'marker-start',
  stdDeviation: 'stdDeviation',
  floodColor: 'flood-color',
  floodOpacity: 'flood-opacity',
  refX: 'refX',
  refY: 'refY',
  markerWidth: 'markerWidth',
  markerHeight: 'markerHeight',
  markerUnits: 'markerUnits',
  gradientUnits: 'gradientUnits',
  gradientTransform: 'gradientTransform',
  spreadMethod: 'spreadMethod',
};

function isSafeAttrValue(rawVal) {
  const val = String(rawVal ?? '').trim();
  const lower = val.toLowerCase().replace(/\s+/g, '');
  if (
    lower.includes('javascript:') ||
    lower.includes('vbscript:') ||
    lower.includes('data:text/html') ||
    lower.includes('expression(') ||
    lower.includes('<script')
  ) {
    return false;
  }
  if (/url\s*\(/i.test(val)) {
    const matches = val.match(/url\s*\(([^)]+)\)/gi) || [];
    for (const m of matches) {
      if (!/^url\s*\(\s*['"]?#[a-zA-Z0-9_:-]+['"]?\s*\)$/i.test(m.trim())) {
        return false;
      }
    }
  }
  return true;
}

function rewriteScopedIdValue(val, idPrefix) {
  if (!idPrefix) return val;
  return String(val).replace(/url\(\s*['"]?#([a-zA-Z0-9_:-]+)['"]?\s*\)/gi, (_, id) => `url(#${idPrefix}_${id})`);
}

function parseSvgDocument(svgString) {
  if (typeof svgString !== 'string' || !svgString.trim() || typeof DOMParser === 'undefined') {
    return null;
  }
  const trimmed = svgString.trim();
  const startIdx = trimmed.indexOf('<svg');
  const endIdx = trimmed.lastIndexOf('</svg>');
  const candidate = startIdx !== -1 && endIdx !== -1 ? trimmed.slice(startIdx, endIdx + 6) : trimmed;

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(candidate, 'image/svg+xml');
    if (doc.getElementsByTagName('parsererror').length > 0) {
      return null;
    }
    const root = doc.documentElement;
    if (!root || root.tagName.toLowerCase() !== 'svg') {
      return null;
    }
    return root;
  } catch {
    return null;
  }
}

function convertSvgNodeToReact(node, key, idPrefix, isRoot = false, extraClassName = '') {
  if (!node) return null;

  if (node.nodeType === 3) {
    const txt = node.nodeValue;
    return txt && txt.trim() ? txt : null;
  }

  if (node.nodeType !== 1) return null;

  const rawTag = String(node.tagName || '').toLowerCase();
  if (rawTag === 'script' || rawTag === 'foreignobject' || rawTag === 'style' || rawTag === 'iframe') {
    return null;
  }

  const reactTag = ALLOWED_SVG_TAGS[rawTag];
  if (!reactTag) return null;

  const props = { key };
  const attrs = node.attributes;
  let origWidth = null;
  let origHeight = null;

  if (attrs) {
    for (let i = 0; i < attrs.length; i += 1) {
      const attr = attrs[i];
      const rawName = String(attr.name || '').toLowerCase();
      if (!rawName || rawName.startsWith('on') || rawName.startsWith('xlink:') || rawName === 'href') {
        continue;
      }
      const reactAttr = ALLOWED_SVG_ATTRS[rawName];
      if (!reactAttr) continue;

      const rawVal = String(attr.value ?? '');
      if (!isSafeAttrValue(rawVal)) continue;

      if (isRoot && reactAttr === 'width') {
        origWidth = parseFloat(rawVal);
        continue;
      }
      if (isRoot && reactAttr === 'height') {
        origHeight = parseFloat(rawVal);
        continue;
      }

      if (reactAttr === 'id') {
        props.id = idPrefix ? `${idPrefix}_${rawVal}` : rawVal;
      } else {
        props[reactAttr] = rewriteScopedIdValue(rawVal, idPrefix);
      }
    }
  }

  if (isRoot) {
    if (!props.viewBox) {
      const w = Number.isFinite(origWidth) && origWidth > 0 ? origWidth : 480;
      const h = Number.isFinite(origHeight) && origHeight > 0 ? origHeight : 320;
      props.viewBox = `0 0 ${w} ${h}`;
    }
    props.width = '100%';
    props.height = '100%';
    props.preserveAspectRatio = 'xMidYMid meet';
    if (extraClassName) {
      props.className = extraClassName;
    }
    props.role = 'img';
  }

  const children = [];
  if (node.childNodes && node.childNodes.length > 0) {
    for (let i = 0; i < node.childNodes.length; i += 1) {
      const childEl = convertSvgNodeToReact(node.childNodes[i], `${key}-${i}`, idPrefix, false);
      if (childEl !== null && childEl !== undefined) {
        children.push(childEl);
      }
    }
  }

  return React.createElement(reactTag, props, children.length > 0 ? children : undefined);
}

function SafeSvgCanvas({ svgString, className = '' }) {
  const reactId = useId();
  const idPrefix = useMemo(() => `svg${reactId.replace(/[^a-zA-Z0-9]/g, '')}`, [reactId]);

  const element = useMemo(() => {
    const root = parseSvgDocument(svgString);
    if (!root) return null;
    return convertSvgNodeToReact(root, 'root', idPrefix, true, className);
  }, [svgString, idPrefix, className]);

  if (!element) return null;
  return element;
}

function serializeSanitizedSvgNode(node, isRoot = false) {
  if (!node) return '';
  if (node.nodeType === 3) {
    const txt = node.nodeValue || '';
    return txt.trim() ? escapeHtml(txt) : '';
  }
  if (node.nodeType !== 1) return '';

  const rawTag = String(node.tagName || '').toLowerCase();
  if (rawTag === 'script' || rawTag === 'foreignobject' || rawTag === 'style' || rawTag === 'iframe') {
    return '';
  }
  const canonicalTag = ALLOWED_SVG_TAGS[rawTag];
  if (!canonicalTag) return '';

  const attrPairs = [];
  let hasViewBox = false;
  let origW = null;
  let origH = null;

  if (node.attributes) {
    for (let i = 0; i < node.attributes.length; i += 1) {
      const attr = node.attributes[i];
      const rawName = String(attr.name || '').toLowerCase();
      if (!rawName || rawName.startsWith('on') || rawName.startsWith('xlink:') || rawName === 'href') {
        continue;
      }
      const reactAttr = ALLOWED_SVG_ATTRS[rawName];
      if (!reactAttr) continue;
      const rawVal = String(attr.value ?? '');
      if (!isSafeAttrValue(rawVal)) continue;

      if (isRoot && reactAttr === 'width') {
        origW = parseFloat(rawVal);
        continue;
      }
      if (isRoot && reactAttr === 'height') {
        origH = parseFloat(rawVal);
        continue;
      }
      if (reactAttr === 'viewBox') hasViewBox = true;

      const svgAttrName = REACT_TO_SVG_ATTR[reactAttr] || reactAttr;
      attrPairs.push(`${svgAttrName}="${escapeHtml(rawVal)}"`);
    }
  }

  if (isRoot) {
    if (!hasViewBox) {
      const w = Number.isFinite(origW) && origW > 0 ? origW : 480;
      const h = Number.isFinite(origH) && origH > 0 ? origH : 320;
      attrPairs.push(`viewBox="0 0 ${w} ${h}"`);
    }
    attrPairs.push('width="100%"', 'height="100%"', 'preserveAspectRatio="xMidYMid meet"');
  }

  let inner = '';
  if (node.childNodes && node.childNodes.length > 0) {
    for (let i = 0; i < node.childNodes.length; i += 1) {
      inner += serializeSanitizedSvgNode(node.childNodes[i], false);
    }
  }

  const attrStr = attrPairs.length ? ` ${attrPairs.join(' ')}` : '';
  return `<${canonicalTag}${attrStr}>${inner}</${canonicalTag}>`;
}

function sanitizeSvgForHtml(svgString) {
  const root = parseSvgDocument(svgString);
  if (!root) return '';
  return serializeSanitizedSvgNode(root, true);
}

// ============================================================================
// UTILITIES & LAYOUT NORMALIZATION
// ============================================================================

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function slugifyFilename(title) {
  const base = String(title || 'slide-deck')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
  return `${base || 'slide-deck'}.html`;
}

function computeDeltaBadge(before, after) {
  const b = Number(before);
  const a = Number(after);
  if (!Number.isFinite(b) || !Number.isFinite(a) || b === 0) return null;
  const pct = Math.round(((a - b) / Math.abs(b)) * 100);
  if (pct === 0) return '0%';
  return `${pct > 0 ? '+' : ''}${pct}%`;
}

function getActorPillClass(actor) {
  const s = String(actor || '').toLowerCase();
  if (s.includes('phòng') || s.includes('người dùng') || s.includes('nghiệp vụ') || s.includes('khách')) {
    return 'bg-amber-50 text-amber-700 border border-amber-200/70';
  }
  if (s.includes('hệ thống') || s.includes('ai') || s.includes('tự động')) {
    return 'bg-[#E0EEFF] text-[#1D4ED8] border border-[#BFDBFE]';
  }
  if (s.includes('công nghệ') || s.includes('kỹ thuật') || s.includes('it') || s.includes('dev')) {
    return 'bg-indigo-50 text-indigo-700 border border-indigo-200/70';
  }
  return 'bg-slate-100 text-slate-600 border border-slate-200/70';
}

function getMilestoneState(status) {
  const s = String(status || '').toLowerCase();
  if (s === 'done' || s === 'completed' || s.includes('xong') || s.includes('hoàn')) {
    return { key: 'done', label: 'Hoàn thành', pill: 'bg-emerald-50 text-emerald-700 border border-emerald-200/70' };
  }
  if (s === 'doing' || s === 'in_progress' || s.includes('đang')) {
    return { key: 'doing', label: 'Đang triển khai', pill: 'bg-[#E0EEFF] text-[#1D4ED8] border border-[#BFDBFE]' };
  }
  return { key: 'next', label: 'Kế tiếp', pill: 'bg-slate-100 text-slate-600 border border-slate-200/70' };
}

function normalizeLayout(rawLayout) {
  const l = String(rawLayout || '').toLowerCase().trim();
  if (l === 'hero_cover' || l === 'cover') return 'hero_cover';
  if (l === 'bento_grid' || l === 'features' || l === 'bento') return 'bento_grid';
  if (l === 'big_stat' || l === 'chart_roi' || l === 'roi' || l === 'metrics') return 'big_stat';
  if (l === 'visual_split' || l === 'split') return 'visual_split';
  if (l === 'comparison_matrix' || l === 'problem_solution' || l === 'comparison' || l === 'matrix') {
    return 'comparison_matrix';
  }
  if (l === 'journey_flow' || l === 'flow' || l === 'storyboard' || l === 'journey') return 'journey_flow';
  if (l === 'ui_showcase' || l === 'ui_mockup' || l === 'mockup') return 'ui_showcase';
  if (l === 'roadmap_cta' || l === 'roadmap' || l === 'decision' || l === 'cta') return 'roadmap_cta';
  return 'fallback';
}

function getCanvasSurfaceClass(layout) {
  switch (layout) {
    case 'hero_cover':
      return 'bg-gradient-to-br from-[#F4F8FF] via-[#FFFFFF] to-[#EBF3FF]';
    case 'bento_grid':
      return 'bg-white';
    case 'big_stat':
      return 'bg-gradient-to-r from-[#F8FBFF] via-[#FFFFFF] to-[#FFFFFF]';
    case 'visual_split':
      return 'bg-white';
    case 'comparison_matrix':
      return 'bg-[#FCFDFF]';
    case 'journey_flow':
      return 'bg-[#FAFBFD]';
    case 'ui_showcase':
      return 'bg-gradient-to-b from-[#F8FAFF] to-[#FFFFFF]';
    case 'roadmap_cta':
      return 'bg-white';
    default:
      return 'bg-white';
  }
}

const CIRCLED_NUMS = ['①', '②', '③', '④', '⑤', '⑥'];

// ============================================================================
// STANDALONE HTML EXPORTER (ALL 8 KEYNOTE LAYOUTS + SANITIZED SVG)
// ============================================================================

function buildStandaloneHtml(presentation) {
  const slides = Array.isArray(presentation?.slides) ? presentation.slides : [];
  const deckTitle = escapeHtml(presentation?.title || 'Executive Presentation Deck');
  const audience = escapeHtml(presentation?.audience || 'Ban Giám đốc & Phòng ban đối tác');
  const generatedAt = escapeHtml(presentation?.generatedAt || '');

  const renderSlideHtml = (slide, idx) => {
    const layout = normalizeLayout(slide.layout);
    const num = String(idx + 1).padStart(2, '0');
    const total = String(slides.length).padStart(2, '0');
    const kicker = escapeHtml((slide.tag || 'TỔNG QUAN').toUpperCase());
    const title = escapeHtml(slide.title || presentation?.title || '');
    const subtitle = escapeHtml(slide.subtitle || '');
    const callout = escapeHtml(slide.callout || '');
    const cleanSvg = slide.svgVisual ? sanitizeSvgForHtml(slide.svgVisual) : '';

    let bodyHtml = '';

    if (layout === 'hero_cover') {
      const metrics = Array.isArray(slide.metrics || slide.kpis) ? (slide.metrics || slide.kpis).slice(0, 3) : [];
      bodyHtml = `
        <div class="hero-grid">
          <div class="hero-left">
            <div class="meta-row">
              <span class="pill-blue">${audience}</span>
              ${generatedAt ? `<span class="meta-date">${generatedAt}</span>` : ''}
            </div>
            <h1 class="hero-title">${title}</h1>
            ${subtitle ? `<p class="hero-sub">${subtitle}</p>` : ''}
            ${
              cleanSvg && metrics.length
                ? `<div class="hero-kpi-strip">${metrics
                    .map(
                      (m) => `
                    <div class="mini-kpi">
                      <div class="mini-kpi-label">${escapeHtml(m.label)}</div>
                      <div class="mini-kpi-val">${escapeHtml(m.value)}${m.delta ? ` <span class="pill-emerald">${escapeHtml(m.delta)}</span>` : ''}</div>
                    </div>`
                    )
                    .join('')}</div>`
                : ''
            }
          </div>
          <div class="hero-right">
            ${
              cleanSvg
                ? `<div class="svg-stage">${cleanSvg}</div>`
                : `<div class="kpi-stack">${metrics
                    .map(
                      (m) => `
                    <div class="kpi-row">
                      <div class="kpi-accent"></div>
                      <div>
                        <div class="kpi-label">${escapeHtml(m.label)}</div>
                        <div class="kpi-val-line">
                          <span class="kpi-val">${escapeHtml(m.value)}</span>
                          ${m.delta ? `<span class="pill-emerald">${escapeHtml(m.delta)}</span>` : ''}
                        </div>
                      </div>
                    </div>`
                    )
                    .join('')}</div>`
            }
          </div>
        </div>`;
    } else if (layout === 'bento_grid') {
      const rawItems = Array.isArray(slide.tiles || slide.cards || slide.features)
        ? slide.tiles || slide.cards || slide.features
        : [];
      const heroTile = slide.heroTile || rawItems[0] || null;
      const supportTiles = (slide.heroTile ? rawItems : rawItems.slice(1)).slice(0, 4);
      bodyHtml = `
        <h2 class="slide-title">${title}</h2>
        <div class="bento-grid">
          ${
            heroTile
              ? `<div class="bento-hero">
                  <div>
                    <span class="pill-blue">${escapeHtml(heroTile.badge || heroTile.code || heroTile.ver || 'TRỌNG TÂM')}</span>
                    ${heroTile.stat || heroTile.metric ? `<div class="bento-stat">${escapeHtml(heroTile.stat || heroTile.metric)}</div>` : ''}
                  </div>
                  <div>
                    <div class="bento-hero-title">${escapeHtml(heroTile.title || heroTile.name || '')}</div>
                    <p class="bento-desc">${escapeHtml(heroTile.desc || heroTile.description || '')}</p>
                  </div>
                </div>`
              : ''
          }
          <div class="bento-support">
            ${supportTiles
              .map(
                (t, i) => `
              <div class="bento-tile">
                <div class="bento-tile-head">
                  <span class="code-pill">${escapeHtml(t.badge || t.code || `0${i + 1}`)}</span>
                  ${t.ver ? `<span class="pill-slate">${escapeHtml(t.ver)}</span>` : ''}
                </div>
                <div class="bento-tile-title">${escapeHtml(t.title || t.name || '')}</div>
                ${t.desc || t.description ? `<div class="bento-tile-desc">${escapeHtml(t.desc || t.description)}</div>` : ''}
              </div>`
              )
              .join('')}
          </div>
        </div>`;
    } else if (layout === 'big_stat') {
      const metrics = Array.isArray(slide.metrics) ? slide.metrics : [];
      const hero = slide.heroStat || slide.bigStat || metrics[0] || { value: '—', label: slide.chartTitle || 'Chỉ số trọng tâm' };
      const chartData = Array.isArray(slide.chartData || slide.bars) ? (slide.chartData || slide.bars).slice(0, 4) : [];
      const takeaways = Array.isArray(slide.takeaways || slide.bullets || slide.insights)
        ? (slide.takeaways || slide.bullets || slide.insights).slice(0, 3)
        : [];
      const maxVal = Math.max(1, ...chartData.flatMap((d) => [Number(d.before) || 0, Number(d.after) || 0]));
      bodyHtml = `
        <h2 class="slide-title">${title}</h2>
        <div class="bigstat-grid">
          <div class="bigstat-focal">
            <div class="bigstat-value">${escapeHtml(hero.value)}</div>
            <div class="bigstat-label">${escapeHtml(hero.label || '')}</div>
            ${hero.delta ? `<span class="pill-emerald">${escapeHtml(hero.delta)}</span>` : ''}
            ${hero.sublabel ? `<p class="bigstat-sub">${escapeHtml(hero.sublabel)}</p>` : ''}
          </div>
          <div class="bigstat-right">
            ${
              chartData.length
                ? `<div class="roi-chart">
                    ${chartData
                      .map((d) => {
                        const bVal = Number(d.before) || 0;
                        const aVal = Number(d.after) || 0;
                        const bPct = Math.max(4, Math.round((bVal / maxVal) * 100));
                        const aPct = Math.max(4, Math.round((aVal / maxVal) * 100));
                        const unit = d.unit ? ` ${escapeHtml(d.unit)}` : '';
                        const delta = computeDeltaBadge(bVal, aVal);
                        return `
                          <div class="bar-group">
                            <div class="bar-top">
                              <span class="bar-label">${escapeHtml(d.label)}</span>
                              ${delta ? `<span class="pill-emerald">${escapeHtml(delta)}</span>` : ''}
                            </div>
                            <div class="bar-line"><span class="bar before" style="width:${bPct}%"></span><span class="bar-num">${escapeHtml(bVal)}${unit}</span></div>
                            <div class="bar-line"><span class="bar after" style="width:${aPct}%"></span><span class="bar-num strong">${escapeHtml(aVal)}${unit}</span></div>
                          </div>`;
                      })
                      .join('')}
                  </div>`
                : ''
            }
            ${
              takeaways.length
                ? `<ul class="check-list">${takeaways
                    .map((t) => `<li><span class="check-dot">✓</span><span>${escapeHtml(typeof t === 'string' ? t : t?.text || t?.title || '')}</span></li>`)
                    .join('')}</ul>`
                : ''
            }
          </div>
        </div>`;
    } else if (layout === 'visual_split') {
      const points = Array.isArray(slide.points || slide.bullets || slide.items)
        ? (slide.points || slide.bullets || slide.items).slice(0, 4)
        : [];
      const isLeft = slide.visualSide === 'left';
      const visualPane = `
        <div class="split-visual">
          <div class="svg-stage">${cleanSvg || '<div class="svg-placeholder">Minh họa trực quan</div>'}</div>
          ${slide.visualCaption ? `<div class="visual-caption">${escapeHtml(slide.visualCaption)}</div>` : ''}
        </div>`;
      const contentPane = `
        <div class="split-content">
          <h2 class="slide-title">${title}</h2>
          ${subtitle ? `<p class="hero-sub">${subtitle}</p>` : ''}
          <div class="numbered-points">
            ${points
              .map((p, i) => {
                const pTitle = typeof p === 'string' ? '' : p?.title || p?.label || '';
                const pDesc = typeof p === 'string' ? p : p?.desc || p?.text || '';
                return `
                  <div class="num-point">
                    <span class="num-badge">${String(i + 1).padStart(2, '0')}</span>
                    <div>
                      ${pTitle ? `<div class="num-point-title">${escapeHtml(pTitle)}</div>` : ''}
                      <div class="num-point-desc">${escapeHtml(pDesc)}</div>
                    </div>
                  </div>`;
              })
              .join('')}
          </div>
        </div>`;
      bodyHtml = `<div class="split-grid">${isLeft ? visualPane + contentPane : contentPane + visualPane}</div>`;
    } else if (layout === 'comparison_matrix') {
      const leftHeader = escapeHtml(slide.leftHeader || 'Hiện trạng thủ công');
      const rightHeader = escapeHtml(slide.rightHeader || 'Giải pháp đề xuất');
      let rows = Array.isArray(slide.rows) ? slide.rows : [];
      if (rows.length === 0 && (Array.isArray(slide.problems) || Array.isArray(slide.solutions))) {
        const problems = Array.isArray(slide.problems) ? slide.problems : [];
        const solutions = Array.isArray(slide.solutions) ? slide.solutions : [];
        const len = Math.max(problems.length, solutions.length);
        rows = Array.from({ length: len }, (_, i) => ({
          criterion: `Điểm #${i + 1}`,
          left: problems[i] || '—',
          right: solutions[i] || '—',
        }));
      }
      const verdict = escapeHtml(slide.verdict || slide.summary || '');
      bodyHtml = `
        <h2 class="slide-title">${title}</h2>
        <div class="matrix-table">
          <div class="matrix-head">
            <div>Tiêu chí</div>
            <div class="m-left">${leftHeader}</div>
            <div class="m-right">${rightHeader}</div>
          </div>
          ${rows
            .map(
              (r) => `
            <div class="matrix-row">
              <div class="m-crit">${escapeHtml(r.criterion || r.label || '')}</div>
              <div class="m-left">${escapeHtml(r.left || r.before || '')}</div>
              <div class="m-right">${escapeHtml(r.right || r.after || '')}</div>
            </div>`
            )
            .join('')}
        </div>
        ${verdict ? `<div class="verdict-bar"><strong>Kết luận:</strong> ${verdict}</div>` : ''}`;
    } else if (layout === 'journey_flow') {
      const steps = Array.isArray(slide.steps || slide.flowSteps || slide.frames || slide.panels)
        ? (slide.steps || slide.flowSteps || slide.frames || slide.panels).slice(0, 4)
        : [];
      const persona = escapeHtml(slide.persona || slide.role || '');
      bodyHtml = `
        <div class="journey-head">
          <h2 class="slide-title">${title}</h2>
          ${persona ? `<span class="pill-blue">${persona}</span>` : ''}
        </div>
        ${cleanSvg ? `<div class="svg-stage compact-svg">${cleanSvg}</div>` : ''}
        <div class="journey-grid">
          ${steps
            .map(
              (st, i) => `
            <div class="journey-card">
              <div class="journey-top">
                <span class="node-circle">${i + 1}</span>
                ${st.actor || st.step ? `<span class="actor-pill">${escapeHtml(st.actor || st.step)}</span>` : ''}
              </div>
              <div class="node-title">${escapeHtml(st.title || st.label || `Bước ${i + 1}`)}</div>
              <div class="node-desc">${escapeHtml(st.outcome || st.desc || st.caption || st.text || '')}</div>
            </div>`
            )
            .join('')}
        </div>`;
    } else if (layout === 'ui_showcase') {
      const mockup = slide.mockup && typeof slide.mockup === 'object' ? slide.mockup : {};
      const screenTitle = escapeHtml(slide.screenTitle || mockup.screenTitle || title);
      const leftItems = Array.isArray(slide.leftItems || mockup.leftItems) ? slide.leftItems || mockup.leftItems : [];
      const highlight = escapeHtml(slide.highlightedClause || slide.highlight || mockup.highlight || slide.rightBody || '');
      const annotations = Array.isArray(slide.annotations || slide.callouts)
        ? (slide.annotations || slide.callouts).slice(0, 3)
        : [];
      bodyHtml = `
        <h2 class="slide-title">${title}</h2>
        <div class="mockup-frame">
          <div class="mockup-bar">
            <span class="dots"><i></i><i></i><i></i></span>
            <span class="mockup-title">${screenTitle}</span>
          </div>
          <div class="mockup-body">
            <div class="mockup-left">
              ${leftItems
                .map((it) => `<div class="mockup-item">${escapeHtml(typeof it === 'string' ? it : it?.label || it?.title || '')}</div>`)
                .join('')}
            </div>
            <div class="mockup-right">
              ${highlight ? `<div class="mockup-hl">${highlight}</div>` : ''}
            </div>
          </div>
        </div>
        ${
          annotations.length
            ? `<div class="anno-grid">${annotations
                .map(
                  (a, i) => `
                <div class="anno-item">
                  <span class="anno-num">${CIRCLED_NUMS[i] || i + 1}</span>
                  <span>${escapeHtml(typeof a === 'string' ? a : `${a?.title || ''} ${a?.desc || ''}`.trim())}</span>
                </div>`
                )
                .join('')}</div>`
            : ''
        }`;
    } else if (layout === 'roadmap_cta') {
      const milestones = Array.isArray(slide.milestones) ? slide.milestones : [];
      const risks = Array.isArray(slide.risks) ? slide.risks : [];
      const inScope = Array.isArray(slide.inScope || slide.included) ? slide.inScope || slide.included : [];
      const ask = escapeHtml(slide.approvalAsk || slide.ask || slide.nextStep || slide.cta || '');
      bodyHtml = `
        <h2 class="slide-title">${title}</h2>
        ${
          milestones.length
            ? `<div class="timeline-track">
                ${milestones
                  .map((ms) => {
                    const st = getMilestoneState(ms.status);
                    const dotCls = st.key === 'done' ? 'ms-dot done' : st.key === 'doing' ? 'ms-dot doing' : 'ms-dot next';
                    return `
                      <div class="ms-node">
                        <div class="ms-head">
                          <span class="${dotCls}">${st.key === 'done' ? '✓' : ''}</span>
                          <span class="ms-phase">${escapeHtml(ms.phase)}</span>
                        </div>
                        ${ms.time ? `<div class="ms-time">${escapeHtml(ms.time)}</div>` : ''}
                        <div class="ms-goal">${escapeHtml(ms.goal)}</div>
                      </div>`;
                  })
                  .join('')}
              </div>`
            : ''
        }
        <div class="bottom-strip">
          <div class="soft-panel panel-amber">
            <div class="panel-kicker amber">${inScope.length && !risks.length ? 'PHẠM VI TRIỂN KHAI' : 'PHẠM VI / RỦI RO'}</div>
            <ul class="clean-bullets">
              ${(risks.length ? risks : inScope).map((r) => `<li>${escapeHtml(typeof r === 'string' ? r : r?.name || r?.title || '')}</li>`).join('')}
            </ul>
          </div>
          <div class="soft-panel panel-blue">
            <div class="panel-kicker blue">ĐỀ XUẤT PHÊ DUYỆT</div>
            <p class="approval-text">${ask || 'Phê duyệt phương án triển khai giai đoạn kế tiếp.'}</p>
          </div>
        </div>`;
    } else {
      const bullets = Array.isArray(slide.bullets || slide.points) ? slide.bullets || slide.points : [];
      bodyHtml = `
        <h2 class="slide-title">${title}</h2>
        ${subtitle ? `<p class="hero-sub">${subtitle}</p>` : ''}
        ${cleanSvg ? `<div class="svg-stage compact-svg">${cleanSvg}</div>` : ''}
        ${bullets.length ? `<ul class="clean-bullets">${bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>` : ''}`;
    }

    const surfaceClass = layout === 'hero_cover' ? ' surface-hero' : layout === 'journey_flow' ? ' surface-soft' : '';

    return `
      <section class="slide${surfaceClass}${idx === 0 ? ' active' : ''}" data-index="${idx}">
        <div class="slide-header">
          <span class="kicker">${num} · ${kicker}</span>
          <span class="slide-num">${num} / ${total}</span>
        </div>
        <div class="slide-content">${bodyHtml}</div>
        ${callout ? `<div class="callout">${callout}</div>` : '<div class="callout-spacer"></div>'}
      </section>`;
  };

  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${deckTitle}</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:#F1F5F9;color:#0f172a;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px}
  .deck{width:100%;max-width:1160px}
  .slide{display:none;background:#FFFFFF;border:1px solid rgba(203,213,225,0.75);border-radius:22px;padding:38px 46px;aspect-ratio:16/9;flex-direction:column;justify-content:space-between;box-shadow:0 18px 48px rgba(15,23,42,0.08)}
  .slide.surface-hero{background:linear-gradient(135deg,#F4F8FF 0%,#FFFFFF 55%,#EBF3FF 100%)}
  .slide.surface-soft{background:#FAFBFD}
  .slide.active{display:flex}
  .slide-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px}
  .kicker{font-size:11px;font-weight:700;letter-spacing:0.12em;color:#2563EB;text-transform:uppercase}
  .slide-num{font-size:12px;font-weight:600;color:#94a3b8;font-variant-numeric:tabular-nums}
  .slide-content{flex:1;display:flex;flex-direction:column;justify-content:center;gap:18px;min-height:0}
  .slide-title{font-size:26px;font-weight:800;letter-spacing:-0.02em;color:#0f172a;line-height:1.2}
  .hero-grid{display:grid;grid-template-columns:1.25fr 1fr;gap:36px;align-items:center}
  .meta-row{display:flex;align-items:center;gap:10px;margin-bottom:10px}
  .meta-date{font-size:12px;color:#64748b}
  .hero-title{font-size:36px;font-weight:800;letter-spacing:-0.03em;line-height:1.12;color:#0f172a;margin-bottom:12px}
  .hero-sub{font-size:14.5px;color:#475569;line-height:1.6}
  .hero-kpi-strip{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:18px}
  .mini-kpi{background:rgba(255,255,255,0.85);border:1px solid #DCEBFF;border-radius:12px;padding:10px 12px}
  .mini-kpi-label{font-size:11px;color:#64748b;margin-bottom:3px}
  .mini-kpi-val{font-size:18px;font-weight:800;color:#1D4ED8}
  .svg-stage{background:#F8FAFF;border:1px solid #E2ECFF;border-radius:18px;padding:16px;display:flex;align-items:center;justify-content:center;max-height:340px;overflow:hidden}
  .svg-stage.compact-svg{max-height:170px}
  .svg-placeholder{font-size:12px;color:#94a3b8;padding:40px}
  .kpi-stack{display:flex;flex-direction:column;gap:18px}
  .kpi-row{display:flex;gap:14px;align-items:stretch}
  .kpi-accent{width:3px;border-radius:999px;background:#2563EB;flex-shrink:0}
  .kpi-label{font-size:12px;font-weight:500;color:#64748b;margin-bottom:4px}
  .kpi-val-line{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
  .kpi-val{font-size:28px;font-weight:800;color:#1D4ED8;font-variant-numeric:tabular-nums}
  .pill-blue,.pill-emerald,.pill-slate{display:inline-block;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:600}
  .pill-blue{background:#E0EEFF;color:#1D4ED8}
  .pill-emerald{background:#ecfdf5;color:#047857}
  .pill-slate{background:#f1f5f9;color:#475569}
  .bento-grid{display:grid;grid-template-columns:5fr 7fr;gap:18px;align-items:stretch}
  .bento-hero{background:linear-gradient(135deg,#EEF5FF 0%,#E0EEFF 100%);border:1px solid #D4E6FF;border-radius:18px;padding:24px;display:flex;flex-direction:column;justify-content:space-between;gap:16px}
  .bento-stat{font-size:38px;font-weight:900;color:#1D4ED8;margin-top:12px;letter-spacing:-0.03em}
  .bento-hero-title{font-size:18px;font-weight:800;color:#0f172a;margin-bottom:6px}
  .bento-desc{font-size:13px;color:#334155;line-height:1.55}
  .bento-support{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
  .bento-tile{background:#F8FAFC;border:1px solid #e2e8f0;border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:6px}
  .bento-tile-head{display:flex;align-items:center;gap:6px}
  .code-pill{font-family:monospace;font-size:11px;font-weight:700;color:#2563EB;background:#E0EEFF;padding:2px 8px;border-radius:6px}
  .bento-tile-title{font-size:13.5px;font-weight:700;color:#0f172a}
  .bento-tile-desc{font-size:12px;color:#475569;line-height:1.45}
  .bigstat-grid{display:grid;grid-template-columns:4.2fr 5.8fr;gap:24px;align-items:center}
  .bigstat-focal{background:#EFF6FF;border:1px solid #DBEAFE;border-radius:18px;padding:28px;display:flex;flex-direction:column;gap:10px;align-items:flex-start}
  .bigstat-value{font-size:54px;font-weight:900;color:#1D4ED8;letter-spacing:-0.03em;line-height:1;font-variant-numeric:tabular-nums}
  .bigstat-label{font-size:15px;font-weight:700;color:#0f172a}
  .bigstat-sub{font-size:12.5px;color:#475569;line-height:1.5}
  .bigstat-right{display:flex;flex-direction:column;gap:16px}
  .roi-chart{display:flex;flex-direction:column;gap:12px}
  .bar-group{display:flex;flex-direction:column;gap:4px}
  .bar-top{display:flex;justify-content:space-between;align-items:center}
  .bar-label{font-size:12.5px;font-weight:600;color:#334155}
  .bar-line{display:flex;align-items:center;gap:8px}
  .bar{display:inline-block;height:9px;border-radius:999px}
  .bar.before{background:#cbd5e1}
  .bar.after{background:#2563EB;height:11px}
  .bar-num{font-size:11px;color:#64748b;font-weight:600;font-variant-numeric:tabular-nums}
  .bar-num.strong{color:#0f172a;font-weight:700}
  .split-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:30px;align-items:center}
  .visual-caption{font-size:11.5px;color:#64748b;text-align:center;margin-top:8px}
  .numbered-points{display:flex;flex-direction:column;gap:14px;margin-top:12px}
  .num-point{display:flex;gap:12px;align-items:flex-start}
  .num-badge{width:28px;height:28px;border-radius:9px;background:#EFF6FF;color:#1D4ED8;font-size:12px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}
  .num-point-title{font-size:14px;font-weight:700;color:#0f172a;margin-bottom:2px}
  .num-point-desc{font-size:13px;color:#475569;line-height:1.5}
  .matrix-table{border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;background:#fff}
  .matrix-head,.matrix-row{display:grid;grid-template-columns:1fr 1.25fr 1.25fr}
  .matrix-head{font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;border-bottom:1px solid #e2e8f0}
  .matrix-head>div,.matrix-row>div{padding:12px 16px;font-size:13px;line-height:1.45}
  .matrix-row{border-bottom:1px solid #f1f5f9}
  .matrix-row:last-child{border-bottom:none}
  .m-crit{font-weight:700;color:#0f172a}
  .matrix-head .m-left{background:#FFF5F5;color:#be123c}
  .matrix-row .m-left{background:#FFFBFB;color:#475569}
  .matrix-head .m-right{background:#EFF6FF;color:#1D4ED8}
  .matrix-row .m-right{background:#F8FBFF;color:#0f172a;font-weight:600}
  .verdict-bar{background:#EFF6FF;border:1px solid #BFDBFE;border-radius:12px;padding:12px 16px;font-size:13px;color:#1E3A8A}
  .journey-head{display:flex;justify-content:space-between;align-items:center;gap:12px}
  .journey-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px}
  .journey-card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:8px}
  .journey-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
  .node-circle{width:28px;height:28px;border-radius:999px;background:#2563EB;color:#fff;font-size:13px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}
  .actor-pill{background:#F2F6FB;color:#1D4ED8;font-size:10.5px;font-weight:600;padding:2px 8px;border-radius:999px}
  .node-title{font-size:14px;font-weight:700;color:#0f172a}
  .node-desc{font-size:12.5px;color:#475569;line-height:1.5}
  .mockup-frame{border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;background:#fff}
  .mockup-bar{background:#f8fafc;padding:10px 14px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;gap:10px}
  .dots{display:inline-flex;gap:5px}
  .dots i{width:9px;height:9px;border-radius:999px;background:#cbd5e1;display:block}
  .mockup-title{font-size:12px;font-weight:700;color:#334155}
  .mockup-body{display:grid;grid-template-columns:1fr 1.4fr;gap:14px;padding:16px}
  .mockup-left{display:flex;flex-direction:column;gap:8px}
  .mockup-item{background:#F7FAFF;padding:8px 10px;border-radius:8px;font-size:12px;color:#334155;font-weight:600}
  .mockup-right{background:#FAFBFD;padding:14px;border-radius:10px;border:1px solid #f1f5f9}
  .mockup-hl{background:#FEF9C3;color:#854d0e;padding:10px 12px;border-radius:8px;font-size:12.5px;line-height:1.5;font-weight:600}
  .anno-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
  .anno-item{display:flex;gap:8px;align-items:flex-start;font-size:12px;color:#334155;background:#F7FAFF;padding:12px;border-radius:12px}
  .anno-num{color:#2563EB;font-weight:800;font-size:14px}
  .timeline-track{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:18px}
  .ms-node{display:flex;flex-direction:column;gap:6px}
  .ms-head{display:flex;align-items:center;gap:10px}
  .ms-dot{width:24px;height:24px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0}
  .ms-dot.done{background:#10b981;color:#fff}
  .ms-dot.doing{background:#2563EB;box-shadow:0 0 0 4px #E0EEFF}
  .ms-dot.next{background:#e2e8f0}
  .ms-phase{font-size:13.5px;font-weight:700;color:#0f172a}
  .ms-time{font-size:11.5px;color:#64748b;padding-left:34px}
  .ms-goal{font-size:12.5px;color:#334155;line-height:1.5;padding-left:34px}
  .bottom-strip{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
  .soft-panel{border-radius:16px;padding:18px 20px}
  .panel-amber{background:#FFFBEB;border:1px solid #FDE68A}
  .panel-blue{background:#EFF6FF;border:1px solid #BFDBFE}
  .panel-kicker{font-size:11px;font-weight:700;letter-spacing:0.1em;margin-bottom:8px}
  .panel-kicker.amber{color:#b45309}
  .panel-kicker.blue{color:#1D4ED8}
  .check-list{list-style:none;display:flex;flex-direction:column;gap:8px;font-size:13px;color:#334155;line-height:1.5}
  .check-list li{display:flex;gap:8px;align-items:flex-start}
  .check-dot{color:#2563EB;font-weight:800}
  .clean-bullets{padding-left:16px;display:flex;flex-direction:column;gap:6px;font-size:12.5px;color:#334155;line-height:1.5}
  .approval-text{font-size:13.5px;font-weight:600;color:#0f172a;line-height:1.55}
  .callout{margin-top:12px;padding-top:10px;border-top:1px solid #f1f5f9;font-size:12px;color:#475569}
  .callout-spacer{height:6px}
  .nav{margin-top:14px;display:flex;justify-content:space-between;align-items:center;color:#64748b;font-size:12px}
  .nav-btns{display:flex;gap:8px}
  button{background:#FFFFFF;border:1px solid rgba(203,213,225,0.8);color:#1e293b;width:36px;height:36px;border-radius:10px;font-size:15px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
  button.primary{background:#2563EB;border-color:#2563EB;color:#FFFFFF}
  @media(max-width:780px){.slide{aspect-ratio:auto;padding:24px}.hero-grid,.bento-grid,.bento-support,.bigstat-grid,.split-grid,.bottom-strip,.anno-grid,.mockup-body,.matrix-head,.matrix-row{grid-template-columns:1fr}}
</style>
</head>
<body>
  <div class="deck">
    ${slides.map((s, i) => renderSlideHtml(s, i)).join('')}
    <div class="nav">
      <div>${deckTitle} · Dùng phím ← / → để chuyển slide</div>
      <div class="nav-btns">
        <button id="prevBtn" type="button" title="Slide trước">←</button>
        <button id="nextBtn" type="button" class="primary" title="Slide tiếp theo">→</button>
      </div>
    </div>
  </div>
  <script>
    (function(){
      var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
      var idx = 0;
      function show(n){
        idx = Math.max(0, Math.min(slides.length - 1, n));
        slides.forEach(function(el, i){ el.classList.toggle('active', i === idx); });
      }
      document.getElementById('prevBtn').addEventListener('click', function(){ show(idx - 1); });
      document.getElementById('nextBtn').addEventListener('click', function(){ show(idx + 1); });
      document.addEventListener('keydown', function(e){
        if(e.key === 'ArrowRight') show(idx + 1);
        if(e.key === 'ArrowLeft') show(idx - 1);
      });
    })();
  </script>
</body>
</html>`;
}

// ============================================================================
// 8 HIGH-CONTRAST KEYNOTE 16:9 SLIDE LAYOUTS
// ============================================================================

function SlideCanvasBody({ slide, presentation, fullscreen = false }) {
  const layout = normalizeLayout(slide?.layout);
  const titleCls = fullscreen
    ? 'text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 leading-tight'
    : 'text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 leading-tight';

  // 1. HERO_COVER (Asymmetric 56/44 split on pastel-blue editorial mesh)
  if (layout === 'hero_cover') {
    const metrics = Array.isArray(slide.metrics || slide.kpis)
      ? (slide.metrics || slide.kpis).slice(0, 3)
      : [];
    const hasSvg = Boolean(slide.svgVisual && String(slide.svgVisual).includes('<svg'));

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-center h-full">
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E0EEFF] text-[#1D4ED8] text-[11px] font-bold uppercase tracking-wider">
              <Users className="w-3 h-3" />
              {slide.kicker || presentation?.audience || slide.tag || 'TỔNG QUAN ĐIỀU HÀNH'}
            </span>
            {presentation?.generatedAt && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                <Clock className="w-3 h-3" />
                {presentation.generatedAt}
              </span>
            )}
          </div>

          <div className="space-y-3">
            <h2
              className={`font-extrabold tracking-tight text-slate-900 leading-[1.12] ${
                fullscreen ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-[32px]'
              }`}
            >
              {slide.title || presentation?.title}
            </h2>
            {(slide.subtitle || presentation?.subtitle) && (
              <p
                className={`text-slate-600 leading-relaxed max-w-xl ${
                  fullscreen ? 'text-[15px]' : 'text-sm'
                }`}
              >
                {slide.subtitle || presentation?.subtitle}
              </p>
            )}
          </div>

          {hasSvg && metrics.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              {metrics.map((m, idx) => (
                <div
                  key={idx}
                  className="min-w-0 rounded-xl bg-white/85 backdrop-blur-xs border border-slate-200/70 px-3 py-2.5 shadow-[0_2px_10px_rgba(37,99,235,0.04)] space-y-1"
                >
                  <div className="text-[11px] font-medium text-slate-500 truncate">{m.label}</div>
                  <div className="flex flex-wrap items-baseline gap-1">
                    <span className="text-base sm:text-lg font-extrabold tabular-nums tracking-tight text-[#1D4ED8] break-words">
                      {m.value}
                    </span>
                    {m.delta && (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold leading-tight">
                        {m.delta}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          {hasSvg ? (
            <div className="rounded-2xl bg-white/90 border border-slate-200/70 shadow-[0_14px_36px_rgba(37,99,235,0.08)] p-1.5 sm:p-2 flex items-center justify-center aspect-[480/340] w-full overflow-hidden">
              <SafeSvgCanvas svgString={slide.svgVisual} className="w-full h-full" />
            </div>
          ) : metrics.length > 0 ? (
            <div className="rounded-2xl bg-white/90 border border-[#DCEBFF] shadow-[0_12px_32px_rgba(37,99,235,0.06)] p-5 sm:p-6 space-y-4">
              {metrics.map((m, idx) => (
                <div key={idx} className="flex items-stretch gap-3.5">
                  <div className="w-1 rounded-full bg-[#2563EB] shrink-0" />
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-xs font-medium text-slate-500">{m.label}</div>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-2xl sm:text-3xl font-black tabular-nums tracking-tight text-[#1D4ED8]">
                        {m.value}
                      </span>
                      {m.delta && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                          {m.delta}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  // 2. BENTO_GRID (12-col asymmetric Bento: Left 5 Hero Tile | Right 7 2x2 Supporting Tiles)
  if (layout === 'bento_grid') {
    const rawItems = Array.isArray(slide.tiles || slide.cards || slide.features)
      ? slide.tiles || slide.cards || slide.features
      : [];
    const heroTile = slide.heroTile || rawItems[0] || {
      badge: 'TRỌNG TÂM',
      title: slide.title,
      desc: slide.subtitle || 'Tổng hợp các năng lực cốt lõi của hệ thống.',
    };
    const supportTiles = (slide.heroTile ? rawItems : rawItems.slice(1)).slice(0, 4);

    return (
      <div className="space-y-5">
        <div className="space-y-1">
          <h2 className={titleCls}>{slide.title}</h2>
          {slide.subtitle && (
            <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">{slide.subtitle}</p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Left 5 cols: Hero Bento Tile */}
          <div className="lg:col-span-5 rounded-2xl bg-gradient-to-br from-[#EEF5FF] to-[#E0EEFF]/70 border border-[#D4E6FF] p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-white/90 text-[#1D4ED8] text-[11px] font-bold tracking-wide uppercase shadow-2xs">
                  {heroTile.badge || heroTile.code || heroTile.ver || 'TRỌNG TÂM'}
                </span>
                {heroTile.ver && heroTile.badge && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#2563EB] text-white text-[10px] font-bold">
                    {heroTile.ver}
                  </span>
                )}
              </div>
              {(heroTile.stat || heroTile.metric) && (
                <div className="text-4xl sm:text-5xl font-black tracking-tight text-[#1D4ED8] tabular-nums leading-none pt-1">
                  {heroTile.stat || heroTile.metric}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <div className={`font-extrabold text-slate-900 leading-snug ${fullscreen ? 'text-xl' : 'text-lg'}`}>
                {heroTile.title || heroTile.name}
              </div>
              {(heroTile.desc || heroTile.description) && (
                <p className={`text-slate-600 leading-relaxed ${fullscreen ? 'text-sm' : 'text-xs sm:text-[13px]'}`}>
                  {heroTile.desc || heroTile.description}
                </p>
              )}
            </div>
          </div>

          {/* Right 7 cols: 2x2 Supporting Tiles */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {supportTiles.map((tile, idx) => {
              const isV1 = /^v1(\.0)?$/i.test(String(tile.ver || '').trim());
              return (
                <div
                  key={idx}
                  className="rounded-2xl bg-[#F8FAFC] border border-slate-200/70 p-4 flex flex-col justify-between gap-2 hover:border-[#BFDBFE] hover:bg-[#F8FBFF] transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#E0EEFF] text-[#1D4ED8] text-[10.5px] font-bold tracking-wide">
                      {tile.badge || tile.code || `0${idx + 1}`}
                    </span>
                    {tile.ver && (
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          isV1 ? 'bg-[#E0EEFF] text-[#2563EB]' : 'bg-slate-200/70 text-slate-600'
                        }`}
                      >
                        {tile.ver}
                      </span>
                    )}
                    {tile.stat && (
                      <span className="text-xs font-extrabold text-[#1D4ED8] tabular-nums">{tile.stat}</span>
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className={`font-bold text-slate-900 leading-snug ${fullscreen ? 'text-[15px]' : 'text-sm'}`}>
                      {tile.title || tile.name}
                    </div>
                    {(tile.desc || tile.description) && (
                      <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">
                        {tile.desc || tile.description}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 3. BIG_STAT (Editorial contrast stage: Left 42% Focal Panel | Right 58% Bars + Takeaways)
  if (layout === 'big_stat') {
    const metrics = Array.isArray(slide.metrics) ? slide.metrics : [];
    const heroStat = slide.heroStat || slide.bigStat || metrics[0] || {
      value: '78%',
      label: slide.chartTitle || 'Hiệu quả cải thiện dự kiến',
      delta: 'Tối ưu vượt trội',
    };
    const chartData = Array.isArray(slide.chartData || slide.bars)
      ? (slide.chartData || slide.bars).slice(0, 4)
      : [];
    const maxVal = Math.max(
      1,
      ...chartData.flatMap((d) => [Number(d.before) || 0, Number(d.after) || 0])
    );

    const rawTakeaways = slide.takeaways || slide.bullets || slide.insights;
    const takeaways = Array.isArray(rawTakeaways)
      ? rawTakeaways.slice(0, 3)
      : metrics.slice(1, 4).map((m) => `${m.label}: ${m.value}${m.delta ? ` (${m.delta})` : ''}`);

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className={titleCls}>{slide.title}</h2>
          {slide.chartTitle && (
            <span className="text-xs font-semibold text-slate-400">{slide.chartTitle}</span>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left ~42% (5 cols): Deep-pastel Focal Panel */}
          <div className="lg:col-span-5 rounded-2xl bg-[#EFF6FF] border border-[#DBEAFE] p-6 flex flex-col justify-center gap-3.5">
            <span className="inline-flex self-start items-center px-2.5 py-0.5 rounded-full bg-white text-[#1D4ED8] text-[10.5px] font-bold uppercase tracking-wider border border-[#DBEAFE]">
              Chỉ số trọng tâm
            </span>
            <div className="text-5xl sm:text-6xl font-black tracking-tight text-[#1D4ED8] tabular-nums leading-none">
              {heroStat.value}
            </div>
            <div className={`font-bold text-slate-900 leading-snug ${fullscreen ? 'text-lg' : 'text-base'}`}>
              {heroStat.label}
            </div>
            {heroStat.delta && (
              <div>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-xs font-bold">
                  <Sparkles className="w-3 h-3" />
                  {heroStat.delta}
                </span>
              </div>
            )}
            {heroStat.sublabel && (
              <p className="text-xs text-slate-600 leading-relaxed pt-1">{heroStat.sublabel}</p>
            )}
          </div>

          {/* Right ~58% (7 cols): Comparative Bars + 3 Takeaways */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-5">
            {chartData.length > 0 && (
              <div className="space-y-3.5">
                <div className="flex items-center gap-4 text-[11px] font-medium text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-slate-300" />
                    Trước triển khai
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#2563EB]" />
                    Sau triển khai
                  </span>
                </div>

                <div className="space-y-3">
                  {chartData.map((d, idx) => {
                    const bVal = Number(d.before) || 0;
                    const aVal = Number(d.after) || 0;
                    const bPct = Math.max(4, Math.round((bVal / maxVal) * 100));
                    const aPct = Math.max(4, Math.round((aVal / maxVal) * 100));
                    const unit = d.unit ? ` ${d.unit}` : '';
                    const deltaText = computeDeltaBadge(bVal, aVal);

                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-700">{d.label}</span>
                          {deltaText && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10.5px] font-bold tabular-nums">
                              {deltaText}
                            </span>
                          )}
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2.5">
                            <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-slate-300 transition-all duration-500"
                                style={{ width: `${bPct}%` }}
                              />
                            </div>
                            <span className="w-16 text-right text-[11px] font-semibold tabular-nums text-slate-400 shrink-0">
                              {bVal}
                              {unit}
                            </span>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <div className="flex-1 h-2.5 rounded-full bg-[#EFF6FF] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#2563EB] transition-all duration-500"
                                style={{ width: `${aPct}%` }}
                              />
                            </div>
                            <span className="w-16 text-right text-xs font-bold tabular-nums text-slate-900 shrink-0">
                              {aVal}
                              {unit}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {takeaways.length > 0 && (
              <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/70 p-4 space-y-2">
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                  Điểm nhấn điều hành
                </div>
                <ul className="space-y-2">
                  {takeaways.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-[13px] text-slate-700 leading-snug">
                      <span className="w-4 h-4 rounded-full bg-[#E0EEFF] text-[#1D4ED8] flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                      <span>{typeof item === 'string' ? item : item?.text || item?.title || ''}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 4. VISUAL_SPLIT (50/50 Editorial Split respecting slide.visualSide === 'left' | 'right')
  if (layout === 'visual_split') {
    const isVisualLeft = slide.visualSide === 'left';
    const points = Array.isArray(slide.points || slide.bullets || slide.items)
      ? (slide.points || slide.bullets || slide.items).slice(0, 4)
      : [];
    const hasSvg = Boolean(slide.svgVisual && String(slide.svgVisual).includes('<svg'));

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-center h-full">
        {/* Visual Half */}
        <div className={`lg:col-span-6 space-y-2.5 ${isVisualLeft ? 'lg:order-1' : 'lg:order-2'}`}>
          <div className="rounded-2xl bg-[#F8FAFF] border border-slate-200/70 p-2 flex items-center justify-center aspect-[480/340] w-full overflow-hidden">
            {hasSvg ? (
              <SafeSvgCanvas svgString={slide.svgVisual} className="w-full h-full" />
            ) : (
              <div className="text-center space-y-2 py-8">
                <div className="w-12 h-12 rounded-2xl bg-[#E0EEFF] text-[#2563EB] flex items-center justify-center mx-auto">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div className="text-xs font-semibold text-slate-500">Minh họa trực quan</div>
              </div>
            )}
          </div>
          {slide.visualCaption && (
            <p className="text-center text-[11.5px] font-medium text-slate-400">
              {slide.visualCaption}
            </p>
          )}
        </div>

        {/* Content Half */}
        <div className={`lg:col-span-6 space-y-5 ${isVisualLeft ? 'lg:order-2' : 'lg:order-1'}`}>
          <div className="space-y-2">
            <h2 className={titleCls}>{slide.title}</h2>
            {slide.subtitle && (
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">{slide.subtitle}</p>
            )}
          </div>

          <div className="space-y-4">
            {points.map((pt, idx) => {
              const pTitle = typeof pt === 'string' ? '' : pt?.title || pt?.label || '';
              const pDesc = typeof pt === 'string' ? pt : pt?.desc || pt?.text || '';
              return (
                <div key={idx} className="flex items-start gap-3.5">
                  <span className="w-7 h-7 rounded-lg bg-[#EFF6FF] border border-[#DBEAFE] text-[#1D4ED8] text-xs font-extrabold tabular-nums flex items-center justify-center shrink-0 mt-0.5">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    {pTitle && (
                      <div className={`font-bold text-slate-900 leading-snug ${fullscreen ? 'text-[15px]' : 'text-sm'}`}>
                        {pTitle}
                      </div>
                    )}
                    <p className={`text-slate-600 leading-relaxed ${fullscreen ? 'text-sm' : 'text-[13px]'}`}>
                      {pDesc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 5. COMPARISON_MATRIX (Crisp 3-column Executive Comparison Table + Verdict Bar)
  if (layout === 'comparison_matrix') {
    const leftHeader = slide.leftHeader || 'Hiện trạng thủ công';
    const rightHeader = slide.rightHeader || 'Giải pháp đề xuất';

    let rows = Array.isArray(slide.rows) ? slide.rows : [];
    if (rows.length === 0 && (Array.isArray(slide.problems) || Array.isArray(slide.solutions))) {
      const problems = Array.isArray(slide.problems) ? slide.problems : [];
      const solutions = Array.isArray(slide.solutions) ? slide.solutions : [];
      const len = Math.max(problems.length, solutions.length);
      rows = Array.from({ length: len }, (_, i) => ({
        criterion: `Hạng mục ${String(i + 1).padStart(2, '0')}`,
        left: problems[i] || '—',
        right: solutions[i] || '—',
      }));
    }

    const verdict = slide.verdict || slide.summary || '';

    return (
      <div className="space-y-4">
        <h2 className={titleCls}>{slide.title}</h2>

        <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
          {/* Header Row */}
          <div className="grid grid-cols-1 md:grid-cols-12 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider">
            <div className="md:col-span-3 px-4 py-3 bg-slate-50 text-slate-500">Tiêu chí</div>
            <div className="md:col-span-4 px-4 py-3 bg-rose-50/75 text-rose-700 border-t md:border-t-0 md:border-l border-slate-200/70">
              {leftHeader}
            </div>
            <div className="md:col-span-5 px-4 py-3 bg-[#EFF6FF] text-[#1D4ED8] border-t md:border-t-0 md:border-l border-[#DBEAFE]">
              {rightHeader}
            </div>
          </div>

          {/* Data Rows */}
          <div className="divide-y divide-slate-100">
            {rows.slice(0, 5).map((row, idx) => (
              <div key={idx} className="grid grid-cols-1 md:grid-cols-12 items-stretch">
                <div className="md:col-span-3 px-4 py-3 font-bold text-slate-900 text-xs sm:text-[13px] flex items-center">
                  {row.criterion || row.label || `Tiêu chí ${idx + 1}`}
                </div>
                <div className="md:col-span-4 px-4 py-3 bg-rose-50/25 text-slate-600 text-xs sm:text-[13px] leading-relaxed md:border-l border-slate-100 flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400 mt-1.5 shrink-0" />
                  <span>{row.left || row.before || '—'}</span>
                </div>
                <div className="md:col-span-5 px-4 py-3 bg-[#F8FBFF] text-slate-800 font-medium text-xs sm:text-[13px] leading-relaxed md:border-l border-[#E6F0FF] flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                  <span>{row.right || row.after || '—'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {verdict && (
          <div className="rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] px-4 py-3 flex items-center gap-2.5">
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#2563EB] text-white text-[10px] font-bold uppercase tracking-wider shrink-0">
              Kết luận
            </span>
            <p className={`font-semibold text-[#1E3A8A] leading-snug ${fullscreen ? 'text-sm' : 'text-xs sm:text-[13px]'}`}>
              {verdict}
            </p>
          </div>
        )}
      </div>
    );
  }

  // 6. JOURNEY_FLOW (Persona pill + Horizontal connected step cards + Optional compact SVG diagram)
  if (layout === 'journey_flow') {
    const rawSteps = slide.steps || slide.flowSteps || slide.frames || slide.panels || [];
    const steps = (Array.isArray(rawSteps) ? rawSteps : []).slice(0, 4).map((st, idx) => ({
      title: st?.title || st?.label || st?.step || `Bước ${idx + 1}`,
      actor: st?.actor || st?.role || st?.step || '',
      outcome: st?.outcome || st?.desc || st?.caption || st?.text || '',
    }));
    const persona = slide.persona || slide.role || '';
    const hasSvg = Boolean(slide.svgVisual && String(slide.svgVisual).includes('<svg'));
    const gridCols =
      steps.length >= 4
        ? 'md:grid-cols-4'
        : steps.length === 2
          ? 'md:grid-cols-2'
          : 'md:grid-cols-3';

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <h2 className={titleCls}>{slide.title}</h2>
          {persona && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E0EEFF] text-[#1D4ED8] text-[11px] font-bold shrink-0">
              <UserCheck className="w-3.5 h-3.5" />
              <span>{persona}</span>
            </span>
          )}
        </div>

        {hasSvg && (
          <div className="rounded-2xl bg-white border border-[#E2ECFF] p-3 flex items-center justify-center max-h-[170px]">
            <SafeSvgCanvas svgString={slide.svgVisual} className="w-full h-full max-h-[145px]" />
          </div>
        )}

        <div className={`grid grid-cols-1 ${gridCols} gap-4 items-stretch`}>
          {steps.map((st, idx) => (
            <div key={idx} className="relative flex items-stretch">
              <div className="flex-1 rounded-2xl bg-white border border-slate-200/80 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="w-7 h-7 rounded-full bg-[#2563EB] text-white text-xs font-extrabold tabular-nums flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  {st.actor && st.actor !== st.title && (
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold truncate ${getActorPillClass(
                        st.actor
                      )}`}
                    >
                      {st.actor}
                    </span>
                  )}
                </div>

                <div className={`font-bold text-slate-900 leading-snug ${fullscreen ? 'text-[15px]' : 'text-sm'}`}>
                  {st.title}
                </div>

                <p className={`text-slate-600 leading-relaxed flex-1 ${fullscreen ? 'text-[13px]' : 'text-xs'}`}>
                  {st.outcome}
                </p>
              </div>

              {idx < steps.length - 1 && (
                <div className="hidden md:flex items-center justify-center -mr-3 pl-1 z-10 text-[#2563EB]/60">
                  <ArrowRight className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 7. UI_SHOWCASE (Miniature macOS App Window Frame + 2-pane preview + 3 numbered callouts ①②③)
  if (layout === 'ui_showcase') {
    const mockup = slide.mockup && typeof slide.mockup === 'object' ? slide.mockup : {};
    const screenTitle =
      slide.screenTitle || mockup.screenTitle || slide.windowTitle || 'Giao diện ứng dụng V1.0';
    const leftTitle = slide.leftTitle || mockup.leftTitle || 'Danh mục xử lý';
    const rightTitle = slide.rightTitle || mockup.rightTitle || 'Phân tích & Đề xuất trực tiếp';
    const rawLeftItems = slide.leftItems || mockup.leftItems || slide.items || [];
    const leftItems = (Array.isArray(rawLeftItems) && rawLeftItems.length > 0
      ? rawLeftItems.slice(0, 4)
      : [
          { label: 'Hồ sơ #01 — Đang kiểm tra', status: 'active' },
          { label: 'Hồ sơ #02 — Đã đối soát', status: 'done' },
          { label: 'Hồ sơ #03 — Chờ duyệt', status: 'pending' },
        ]
    ).map((it, idx) =>
      typeof it === 'string'
        ? { label: it, status: idx === 0 ? 'active' : idx === 1 ? 'done' : 'pending' }
        : {
            label: it?.label || it?.title || it?.name || `Hạng mục ${idx + 1}`,
            meta: it?.meta || it?.tag || '',
            status: it?.status || (idx === 0 ? 'active' : 'pending'),
          }
    );

    const highlightedClause =
      slide.highlightedClause ||
      slide.highlight ||
      mockup.highlightedClause ||
      mockup.highlight ||
      slide.rightBody ||
      'Hệ thống tự động phân tích trọng tâm & đề xuất phương án xử lý chuẩn hóa ngay trên màn hình.';
    const rightNotes = Array.isArray(slide.rightItems || mockup.rightItems)
      ? (slide.rightItems || mockup.rightItems).slice(0, 3)
      : [];

    const rawAnnotations = slide.annotations || slide.callouts || slide.highlights || [];
    const annotations = (Array.isArray(rawAnnotations) && rawAnnotations.length > 0
      ? rawAnnotations.slice(0, 3)
      : [
          { title: 'Chọn nhanh đầu việc', desc: 'Danh sách trực quan bên trái, không cần mở nhiều file rời rạc.' },
          { title: 'Tô sáng điểm trọng yếu', desc: 'Tự động đánh dấu nội dung cần kiểm duyệt ngay trên màn hình.' },
          { title: 'Xác nhận 1 chạm', desc: 'Lưu vết phê duyệt và đồng bộ trạng thái tức thì.' },
        ]
    ).map((a, idx) =>
      typeof a === 'string'
        ? { title: `Điểm nổi bật ${idx + 1}`, desc: a }
        : { title: a?.title || a?.label || `Điểm ${idx + 1}`, desc: a?.desc || a?.text || '' }
    );

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className={titleCls}>{slide.title}</h2>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#E0EEFF] text-[#1D4ED8] text-[11px] font-bold">
            <Layers className="w-3 h-3" />
            <span>{slide.badge || 'Mô phỏng Giao diện'}</span>
          </span>
        </div>

        {/* Miniature macOS App Window Frame */}
        <div className="rounded-2xl border border-slate-200/90 bg-white shadow-[0_8px_28px_rgba(15,23,42,0.06)] overflow-hidden">
          <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-slate-200/70 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-300" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-300" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-300" />
              </div>
              <div className="ml-2 px-2.5 py-0.5 rounded-md bg-white border border-slate-200/70 text-[11px] font-semibold text-slate-600 truncate">
                {screenTitle}
              </div>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Sẵn sàng thao tác
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-slate-100">
            <div className="md:col-span-5 p-3.5 bg-[#FAFBFD] space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                  {leftTitle}
                </span>
                <span className="text-[10px] font-bold text-[#1D4ED8] bg-[#E0EEFF] px-1.5 rounded-full">
                  ①
                </span>
              </div>
              <div className="space-y-1.5">
                {leftItems.map((item, idx) => {
                  const isActive = idx === 0 || item.status === 'active';
                  return (
                    <div
                      key={idx}
                      className={`rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs ${
                        isActive
                          ? 'bg-white border border-[#BFDBFE] shadow-2xs text-slate-900 font-semibold'
                          : 'bg-white/60 border border-transparent text-slate-600'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            isActive
                              ? 'bg-[#2563EB]'
                              : item.status === 'done'
                                ? 'bg-emerald-500'
                                : 'bg-slate-300'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </div>
                      {item.meta && (
                        <span className="text-[10px] text-slate-400 shrink-0">{item.meta}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="md:col-span-7 p-4 bg-white space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                  {rightTitle}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-semibold">
                  ② Kết quả trọng tâm
                </span>
              </div>

              <div className="rounded-xl bg-[#FEF9C3]/75 border border-amber-200/90 px-3.5 py-2.5 space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                  Nội dung được tô sáng & kiểm tra
                </div>
                <p className="text-xs font-semibold text-slate-800 leading-relaxed">
                  {highlightedClause}
                </p>
              </div>

              {rightNotes.length > 0 ? (
                <div className="space-y-1.5">
                  {rightNotes.map((n, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-[11.5px] text-slate-600">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>{typeof n === 'string' ? n : n?.label || n?.text || ''}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3 pt-1">
                  <div className="space-y-1.5 flex-1">
                    <div className="h-2 w-3/4 rounded-full bg-slate-100" />
                    <div className="h-2 w-1/2 rounded-full bg-slate-100" />
                  </div>
                  <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-[11px] font-semibold shrink-0">
                    <Check className="w-3 h-3" />
                    Xác nhận ③
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 3 Numbered Callouts (①, ②, ③) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {annotations.map((anno, idx) => (
            <div
              key={idx}
              className="rounded-xl bg-[#F7FAFF] border border-[#E6F0FF] px-3.5 py-3 flex items-start gap-2.5"
            >
              <span className="text-base font-extrabold text-[#2563EB] leading-none mt-0.5 shrink-0">
                {CIRCLED_NUMS[idx] || `${idx + 1}.`}
              </span>
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs font-bold text-slate-900 leading-snug">{anno.title}</div>
                {anno.desc && (
                  <p className="text-[11.5px] text-slate-500 leading-relaxed">{anno.desc}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 8. ROADMAP_CTA (Horizontal Milestone Timeline + Bottom 2-column Scope/Risk | Approval Banner)
  if (layout === 'roadmap_cta') {
    const milestones = Array.isArray(slide.milestones) ? slide.milestones : [];
    const risks = Array.isArray(slide.risks) ? slide.risks : [];
    const inScope = Array.isArray(slide.inScope || slide.included || slide.v1Scope)
      ? slide.inScope || slide.included || slide.v1Scope
      : [];
    const outOfScope = Array.isArray(slide.outOfScope || slide.outScope || slide.deferred)
      ? slide.outOfScope || slide.outScope || slide.deferred
      : [];
    const approvalAsk =
      slide.approvalAsk ||
      slide.ask ||
      slide.nextStep ||
      slide.cta ||
      'Phê duyệt phương án triển khai giai đoạn kế tiếp.';

    const leftList = risks.length > 0 ? risks : inScope;
    const isScopeMode = risks.length === 0 && inScope.length > 0;
    const gridCols =
      milestones.length >= 4
        ? 'md:grid-cols-4'
        : milestones.length === 2
          ? 'md:grid-cols-2'
          : 'md:grid-cols-3';

    return (
      <div className="space-y-6">
        <h2 className={titleCls}>{slide.title}</h2>

        {milestones.length > 0 && (
          <div className={`grid grid-cols-1 ${gridCols} gap-5 pt-1`}>
            {milestones.map((ms, idx) => {
              const st = getMilestoneState(ms.status);
              return (
                <div key={idx} className="relative flex flex-col gap-2.5">
                  <div className="relative flex items-center">
                    {st.key === 'done' ? (
                      <div className="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 z-10">
                        <Check className="w-4 h-4 stroke-[2.5]" />
                      </div>
                    ) : st.key === 'doing' ? (
                      <div className="w-7 h-7 rounded-full bg-[#E0EEFF] flex items-center justify-center shrink-0 z-10">
                        <span className="w-3 h-3 rounded-full bg-[#2563EB] animate-pulse" />
                      </div>
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 z-10">
                        <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
                      </div>
                    )}
                    {idx < milestones.length - 1 && (
                      <div className="hidden md:block flex-1 h-[2px] bg-slate-200 ml-2 -mr-5" />
                    )}
                  </div>

                  <div className="space-y-1 pr-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-slate-900">{ms.phase}</span>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${st.pill}`}
                      >
                        {st.label}
                      </span>
                    </div>
                    {ms.time && (
                      <div className="text-[11px] font-medium text-slate-400">{ms.time}</div>
                    )}
                    <p className={`text-slate-600 leading-relaxed ${fullscreen ? 'text-[13px]' : 'text-xs'}`}>
                      {ms.goal}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Bottom 2-column strip: Phạm vi / Rủi ro | Đề xuất phê duyệt */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div
            className={`rounded-2xl p-5 space-y-2.5 border ${
              isScopeMode
                ? 'bg-[#F4FBF7] border-emerald-200/70'
                : 'bg-[#FFFBEB] border-amber-200/70'
            }`}
          >
            <div
              className={`inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase ${
                isScopeMode ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {isScopeMode ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5" />
              )}
              <span>{isScopeMode ? 'Phạm vi triển khai V1.0' : 'Phạm vi / Rủi ro cần kiểm soát'}</span>
            </div>

            {leftList.length > 0 ? (
              <ul className="space-y-1.5">
                {leftList.slice(0, 4).map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed">
                    <span
                      className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${
                        isScopeMode ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                    />
                    <span>{typeof item === 'string' ? item : item?.name || item?.title || ''}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">Không có rủi ro trọng yếu cản trở triển khai.</p>
            )}

            {isScopeMode && outOfScope.length > 0 && (
              <div className="pt-1 text-[11px] text-slate-500">
                <strong className="text-slate-600">Chuyển V1.1:</strong>{' '}
                {outOfScope
                  .slice(0, 2)
                  .map((x) => (typeof x === 'string' ? x : x?.name || x?.title || ''))
                  .join(' · ')}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] p-5 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-[#1D4ED8]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Đề xuất phê duyệt</span>
              </div>
              <p className={`font-bold text-slate-900 leading-relaxed ${fullscreen ? 'text-[15px]' : 'text-sm'}`}>
                {approvalAsk}
              </p>
            </div>

            {(slide.owner || slide.deadline) && (
              <div className="flex flex-wrap items-center gap-2">
                {slide.owner && (
                  <span className="px-2.5 py-1 rounded-full bg-white text-[#1E3A8A] text-[11px] font-semibold border border-[#BFDBFE]">
                    {slide.owner}
                  </span>
                )}
                {slide.deadline && (
                  <span className="px-2.5 py-1 rounded-full bg-[#2563EB] text-white text-[11px] font-semibold">
                    {slide.deadline}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Fallback layout for custom slides
  const fallbackBullets = Array.isArray(slide?.bullets || slide?.points || slide?.items)
    ? slide.bullets || slide.points || slide.items
    : [];
  const hasSvg = Boolean(slide?.svgVisual && String(slide.svgVisual).includes('<svg'));

  return (
    <div className="space-y-5">
      <h2 className={titleCls}>
        {slide?.title || presentation?.title || 'Nội dung trình bày'}
      </h2>
      {(slide?.subtitle || slide?.description || slide?.content) && (
        <p className="text-sm text-slate-500 leading-relaxed max-w-2xl">
          {slide.subtitle || slide.description || slide.content}
        </p>
      )}
      {hasSvg && (
        <div className="rounded-2xl bg-[#F8FAFF] border border-[#E2ECFF] p-4 max-h-[220px] flex items-center justify-center">
          <SafeSvgCanvas svgString={slide.svgVisual} className="w-full h-full max-h-[190px]" />
        </div>
      )}
      {fallbackBullets.length > 0 && (
        <ul className="space-y-3 pt-1">
          {fallbackBullets.map((b, idx) => (
            <li key={idx} className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed">
              <span className="text-xs font-bold tabular-nums text-[#2563EB] mt-0.5 shrink-0">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <span>{typeof b === 'string' ? b : b?.title || b?.text || JSON.stringify(b)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ============================================================================
// MAIN SLIDE DECK VIEWER COMPONENT
// ============================================================================

export default function SlideDeckViewer({
  presentation,
  compact = false,
  onSaveToProject = null,
  saving = false,
  saved = false,
  modelUsed = '',
}) {
  const slides = useMemo(
    () => (Array.isArray(presentation?.slides) ? presentation.slides : []),
    [presentation]
  );

  const [currentIdx, setCurrentIdx] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    setCurrentIdx((prev) => (prev >= slides.length ? 0 : prev));
  }, [slides.length, presentation?.title]);

  useEffect(() => {
    if (!isFullscreen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
      } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        setCurrentIdx((i) => Math.min(slides.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        setCurrentIdx((i) => Math.max(0, i - 1));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullscreen, slides.length]);

  if (!presentation || slides.length === 0) return null;

  const activeSlide = slides[currentIdx] || slides[0];
  const activeLayout = normalizeLayout(activeSlide?.layout);
  const coverSlide = slides[0] || {};
  const deckTitle = presentation.title || coverSlide.title || 'Bản trình bày';
  const deckSubtitle = presentation.subtitle || coverSlide.subtitle || presentation.summary || '';

  const handleDownloadHtml = () => {
    const html = buildStandaloneHtml(presentation);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = slugifyFilename(presentation.title);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const openFullscreenAt = (idx) => {
    if (typeof idx === 'number') {
      setCurrentIdx(Math.max(0, Math.min(slides.length - 1, idx)));
    }
    setIsFullscreen(true);
  };

  // COMPACT MODE (Inside narrow Chat Drawer): Sleek Editorial Deck Card
  const renderCompactDeckCard = () => (
    <div className="mt-2.5 rounded-xl bg-white border border-slate-200/70 overflow-hidden shadow-xs">
      <div
        role="button"
        tabIndex={0}
        onClick={() => openFullscreenAt(currentIdx)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openFullscreenAt(currentIdx);
          }
        }}
        className="bg-gradient-to-br from-[#F4F8FF] via-[#FFFFFF] to-[#EBF3FF] p-4 cursor-pointer group transition-colors hover:from-[#EDF4FC] hover:to-[#E0EEFF]/80"
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-[10px] font-bold tracking-widest uppercase text-[#2563EB]">
            {slides.length} SLIDES · BẢN TRÌNH BÀY
          </span>
          <div
            className="inline-flex items-center rounded-lg bg-white/90 p-0.5 border border-slate-200/70 gap-0.5 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            {onSaveToProject && (
              <button
                type="button"
                disabled={saving || saved}
                onClick={onSaveToProject}
                title={saved ? 'Đã lưu vào Ý tưởng' : 'Lưu vào Ý tưởng'}
                aria-label={saved ? 'Đã lưu vào Ý tưởng' : 'Lưu vào Ý tưởng'}
                className={`h-6 w-6 rounded-md flex items-center justify-center transition-colors cursor-pointer disabled:cursor-default ${
                  saved ? 'bg-emerald-50 text-emerald-600' : 'hover:bg-[#E0EEFF] text-[#2563EB]'
                }`}
              >
                {saving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : saved ? (
                  <BookmarkCheck className="w-3.5 h-3.5" />
                ) : (
                  <BookmarkPlus className="w-3.5 h-3.5" />
                )}
              </button>
            )}
            <button
              type="button"
              onClick={handleDownloadHtml}
              title="Tải bản trình chiếu HTML"
              aria-label="Tải bản trình chiếu HTML"
              className="h-6 w-6 rounded-md flex items-center justify-center hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => openFullscreenAt(currentIdx)}
              title="Trình chiếu toàn màn hình"
              aria-label="Trình chiếu toàn màn hình"
              className="h-6 w-6 rounded-md flex items-center justify-center hover:bg-[#2563EB] text-slate-600 hover:text-white transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <div className="text-sm font-bold text-slate-900 tracking-tight leading-snug line-clamp-2 group-hover:text-[#1D4ED8] transition-colors">
            {deckTitle}
          </div>
          {deckSubtitle && (
            <div className="text-[11.5px] text-slate-500 line-clamp-1">{deckSubtitle}</div>
          )}
        </div>
      </div>

      <div className="px-3 py-2 bg-white border-t border-slate-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 overflow-x-auto">
          {slides.map((sl, idx) => (
            <button
              key={sl.id || idx}
              type="button"
              onClick={() => openFullscreenAt(idx)}
              title={`${String(idx + 1).padStart(2, '0')} · ${sl.title || sl.tag || `Slide ${idx + 1}`}`}
              aria-label={`Mở slide ${idx + 1}`}
              className={`h-6 min-w-7 px-1.5 rounded-md text-[10.5px] font-semibold tabular-nums transition-colors cursor-pointer ${
                idx === currentIdx
                  ? 'bg-[#E0EEFF] text-[#2563EB]'
                  : 'bg-[#F7F9FC] text-slate-500 hover:bg-[#E0EEFF]/70 hover:text-[#2563EB]'
              }`}
            >
              {String(idx + 1).padStart(2, '0')}
            </button>
          ))}
        </div>
        {modelUsed && (
          <span
            title={`Tạo bởi ${modelUsed}`}
            className="hidden sm:inline-flex items-center gap-1 text-[10px] font-medium text-slate-400 shrink-0"
          >
            <Sparkles className="w-3 h-3 text-[#2563EB]" />
            {modelUsed}
          </span>
        )}
      </div>
    </div>
  );

  // KEYNOTE 16:9 WIDESCREEN CANVAS (Ideation Studio + Fullscreen Presentation Modal)
  const renderEditorialCanvas = (fullscreenMode = false) => {
    const slideNum = String(currentIdx + 1).padStart(2, '0');
    const totalNum = String(slides.length).padStart(2, '0');
    const kickerText = (activeSlide?.tag || 'TỔNG QUAN').toUpperCase();
    const progressPct = ((currentIdx + 1) / slides.length) * 100;
    const surfaceCls = getCanvasSurfaceClass(activeLayout);

    return (
      <div
        className={`relative bg-white border border-slate-200/75 rounded-2xl overflow-hidden flex flex-col ${
          fullscreenMode
            ? 'w-full max-w-6xl max-h-[94vh] shadow-2xl'
            : 'shadow-[0_4px_20px_rgba(15,23,42,0.05)]'
        }`}
      >
        {/* Subtle Slide Progress Accent */}
        <div className="h-1 w-full bg-[#EDF4FF] overflow-hidden shrink-0">
          <div
            className="h-full bg-gradient-to-r from-[#3B82F6] to-[#1D4ED8] transition-[width] duration-300 ease-out"
            style={{ width: `${Math.min(100, Math.max(4, progressPct))}%` }}
          />
        </div>

        {/* Ultra-Clean Top Header with Compact Grouped Icon-Only Pills */}
        <div className="px-6 sm:px-10 pt-3.5 pb-3 bg-white/95 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-[11px] font-bold tracking-widest uppercase text-[#2563EB] truncate">
              {slideNum} · {kickerText}
            </span>
            {modelUsed && (
              <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F2F6FB] text-slate-500 text-[10px] font-medium shrink-0">
                <Sparkles className="w-2.5 h-2.5 text-[#2563EB]" />
                {modelUsed}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Grouped Navigation Pill (< 01/06 >) */}
            <div className="inline-flex items-center rounded-lg bg-[#F2F6FB] p-0.5 border border-slate-200/70 gap-0.5">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                title="Slide trước"
                aria-label="Slide trước"
                className="h-7 w-7 rounded-md flex items-center justify-center text-slate-600 hover:bg-white hover:text-[#2563EB] transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2 text-[11px] font-semibold tabular-nums text-slate-500 select-none">
                {slideNum}/{totalNum}
              </span>
              <button
                type="button"
                disabled={currentIdx >= slides.length - 1}
                onClick={() => setCurrentIdx((i) => Math.min(slides.length - 1, i + 1))}
                title="Slide tiếp theo"
                aria-label="Slide tiếp theo"
                className="h-7 w-7 rounded-md flex items-center justify-center text-slate-600 hover:bg-white hover:text-[#2563EB] transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Grouped Action Pill (Download HTML, Save, Fullscreen) */}
            <div className="inline-flex items-center rounded-lg bg-[#F2F6FB] p-0.5 border border-slate-200/70 gap-0.5">
              <button
                type="button"
                onClick={handleDownloadHtml}
                title="Tải bản trình chiếu HTML"
                aria-label="Tải bản trình chiếu HTML"
                className="h-7 w-7 rounded-md flex items-center justify-center text-slate-600 hover:bg-white hover:text-[#2563EB] transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
              </button>

              {onSaveToProject && (
                <button
                  type="button"
                  disabled={saving || saved}
                  onClick={onSaveToProject}
                  title={saved ? 'Đã lưu vào Ý tưởng' : 'Lưu vào Ý tưởng'}
                  aria-label={saved ? 'Đã lưu vào Ý tưởng' : 'Lưu vào Ý tưởng'}
                  className={`h-7 w-7 rounded-md flex items-center justify-center transition-colors cursor-pointer disabled:cursor-default ${
                    saved
                      ? 'bg-emerald-50 text-emerald-600'
                      : 'text-slate-600 hover:bg-white hover:text-[#2563EB]'
                  }`}
                >
                  {saving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : saved ? (
                    <BookmarkCheck className="w-3.5 h-3.5" />
                  ) : (
                    <BookmarkPlus className="w-3.5 h-3.5" />
                  )}
                </button>
              )}

              {fullscreenMode ? (
                <button
                  type="button"
                  onClick={() => setIsFullscreen(false)}
                  title="Thoát trình chiếu (ESC)"
                  aria-label="Thoát trình chiếu"
                  className="h-7 w-7 rounded-md flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-white transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsFullscreen(true)}
                  title="Trình chiếu toàn màn hình"
                  aria-label="Trình chiếu toàn màn hình"
                  className="h-7 w-7 rounded-md flex items-center justify-center bg-[#2563EB] hover:bg-[#1d4ed8] text-white transition-colors cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 16:9 Widescreen Keynote Body with Per-Layout Visual Rhythm */}
        <div
          className={`flex-1 overflow-y-auto px-6 sm:px-10 py-6 sm:py-8 flex flex-col justify-center transition-colors duration-300 ${surfaceCls} ${
            fullscreenMode ? 'aspect-[16/9] max-h-[68vh]' : 'min-h-[440px]'
          }`}
        >
          <SlideCanvasBody
            slide={activeSlide}
            presentation={presentation}
            fullscreen={fullscreenMode}
          />
        </div>

        {/* Bottom Editorial Takeaway + Slide Index Strip */}
        <div className="px-6 sm:px-10 py-3 bg-[#F7F9FC] border-t border-slate-100 flex items-center justify-between gap-4">
          <div className="flex-1 min-w-0">
            {activeSlide?.callout ? (
              <div className="inline-flex items-center gap-2 text-xs text-slate-600 leading-snug">
                <Sparkles className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                <span className="truncate">{activeSlide.callout}</span>
              </div>
            ) : (
              <div className="text-[11px] text-slate-400 truncate">
                {fullscreenMode ? 'Phím ← / → chuyển trang · ESC thoát trình chiếu' : deckTitle}
              </div>
            )}
          </div>

          {!fullscreenMode && (
            <div className="flex items-center gap-1 shrink-0">
              {slides.map((sl, idx) => (
                <button
                  key={sl.id || idx}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  title={`${String(idx + 1).padStart(2, '0')} · ${sl.title || sl.tag || `Slide ${idx + 1}`}`}
                  aria-label={`Slide ${idx + 1}`}
                  className={`h-7 min-w-7 px-1.5 rounded-lg text-[11px] font-semibold tabular-nums transition-colors cursor-pointer ${
                    idx === currentIdx
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-white text-slate-500 hover:bg-[#E0EEFF] hover:text-[#2563EB] border border-slate-200/70'
                  }`}
                >
                  {String(idx + 1).padStart(2, '0')}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Fullscreen Bottom Filmstrip Thumbnail Bar */}
        {fullscreenMode && (
          <div className="px-6 sm:px-10 py-3 bg-white border-t border-slate-100">
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {slides.map((sl, idx) => {
                const isActive = idx === currentIdx;
                return (
                  <button
                    key={sl.id || idx}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    title={sl.title || sl.tag || `Slide ${idx + 1}`}
                    aria-label={`Chuyển đến slide ${idx + 1}`}
                    className={`text-left rounded-xl px-2.5 py-2 transition-all cursor-pointer border ${
                      isActive
                        ? 'bg-[#E0EEFF]/70 border-slate-200/70 ring-1 ring-[#2563EB]/30'
                        : 'bg-[#F7F9FC] border-slate-100 hover:bg-[#F2F6FB]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <span
                        className={`text-[10px] font-bold tabular-nums ${
                          isActive ? 'text-[#2563EB]' : 'text-slate-400'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="text-[9px] font-medium text-slate-400 truncate">
                        {sl.tag || ''}
                      </span>
                    </div>
                    <div
                      className={`text-[11px] font-semibold truncate ${
                        isActive ? 'text-slate-900' : 'text-slate-600'
                      }`}
                    >
                      {sl.title || `Slide ${idx + 1}`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {compact ? renderCompactDeckCard() : renderEditorialCanvas(false)}

      {isFullscreen && (
        <div
          className="fixed inset-0 z-[70] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          onClick={() => setIsFullscreen(false)}
        >
          <div className="w-full max-w-6xl" onClick={(e) => e.stopPropagation()}>
            {renderEditorialCanvas(true)}
          </div>
        </div>
      )}
    </>
  );
}
