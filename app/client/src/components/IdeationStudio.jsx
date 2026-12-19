import React, { useState, useEffect, useRef } from 'react';
import {
  CheckCircle2,
  ArrowRight,
  Layers,
  FileText,
  RefreshCw,
  MessageSquare,
  MessageSquarePlus,
  Send,
  Presentation,
  X,
  Sparkles,
  Image as ImageIcon,
  Trash2,
  ListChecks,
  BarChart3,
  Upload,
  Loader2,
  Save,
  Clock,
  Users,
} from 'lucide-react';
import { CommentPin } from './ContextualComment';
import SlideDeckViewer from './SlideDeckViewer';
import { daysPastDeadline, formatViDate, projectIsOverdue } from '../dates';
import { generateProjectPresentation } from '../api';

const CARD_CLS =
  'bg-white border border-slate-200/70 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.03)]';

function parseIdeaDocument(rawText, fallbackWhy = {}) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const extractedReqs = [];
  const problemLines = [];
  const goalLines = [];
  const plainLines = [];

  let currentSection = 'general';

  for (const rawLine of lines) {
    const headingMatch = rawLine.match(/^#{1,6}\s+(.+)$/);
    if (headingMatch) {
      const h = headingMatch[1].toLowerCase();
      if (/vấn đề|hiện trạng|bối cảnh|thách thức|khó khăn|problem|pain/.test(h)) {
        currentSection = 'problem';
      } else if (/mục tiêu|kỳ vọng|hiệu quả|kết quả|roi|goal|target|lợi ích/.test(h)) {
        currentSection = 'goal';
      } else if (/yêu cầu|tính năng|chức năng|phạm vi|feature|req|scope/.test(h)) {
        currentSection = 'reqs';
      } else {
        currentSection = 'general';
      }
      continue;
    }

    const bulletMatch = rawLine.match(/^(?:[-*•]|\d+[.)])\s+(.+)$/);
    if (bulletMatch) {
      const cleaned = bulletMatch[1]
        .replace(/\*\*(.*?)\*\*/g, '$1')
        .replace(/`(.*?)`/g, '$1')
        .trim();
      if (cleaned) {
        if (currentSection === 'problem') {
          problemLines.push(cleaned);
        } else if (currentSection === 'goal') {
          goalLines.push(cleaned);
        } else {
          extractedReqs.push(cleaned);
        }
      }
      continue;
    }

    const cleanedPlain = rawLine
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/`(.*?)`/g, '$1')
      .trim();

    if (!cleanedPlain) continue;

    if (
      currentSection === 'problem' ||
      /^(vấn đề|hiện trạng|bối cảnh|khó khăn)\s*:/i.test(cleanedPlain)
    ) {
      problemLines.push(cleanedPlain.replace(/^(vấn đề|hiện trạng|bối cảnh|khó khăn)\s*:\s*/i, ''));
    } else if (
      currentSection === 'goal' ||
      /^(mục tiêu|kỳ vọng|hiệu quả|kết quả)\s*:/i.test(cleanedPlain)
    ) {
      goalLines.push(cleanedPlain.replace(/^(mục tiêu|kỳ vọng|hiệu quả|kết quả)\s*:\s*/i, ''));
    } else {
      plainLines.push(cleanedPlain);
    }
  }

  let finalReqs = extractedReqs;
  if (finalReqs.length === 0 && plainLines.length > 0) {
    finalReqs = plainLines
      .flatMap((p) => p.split(/(?<=[.;])\s+/))
      .map((s) => s.trim())
      .filter((s) => s.length >= 12)
      .slice(0, 6);
  }

  const problem =
    problemLines.join(' ').trim() ||
    plainLines[0] ||
    fallbackWhy.problem ||
    'Chưa có mô tả vấn đề hiện tại.';

  const goal =
    goalLines.join(' ').trim() ||
    (plainLines.length > 1 ? plainLines[plainLines.length - 1] : '') ||
    fallbackWhy.goal ||
    'Tối ưu hóa quy trình và giảm thời gian thao tác thủ công.';

  return {
    extractedReqs: finalReqs.slice(0, 12),
    problem,
    goal,
  };
}

function parseVersionNumber(ver, fallback = 1) {
  if (typeof ver === 'number' && !Number.isNaN(ver)) return ver;
  const m = String(ver || '').match(/(\d+(?:\.\d+)?)/);
  return m ? parseFloat(m[1]) : fallback;
}

function getNormalizedIdea(project) {
  const existing = project?.idea || {};
  const why = project?.why || {};
  const scope = project?.scope || [];
  const swimlane = project?.swimlane || { user: [], sys: [], tech: [] };

  const normalizedFeedbacks = Array.isArray(existing.feedbacks)
    ? existing.feedbacks.map((fb) => ({
        author: fb.author || 'Thành viên',
        time: fb.time || 'Đã ghi nhận',
        text: fb.text || fb.note || '',
      }))
    : [
        {
          author: `${project?.deptLead || 'Đầu mối Phòng ban'} (${project?.dept || 'Phòng ban'})`,
          time: 'Trước khi chốt',
          text: `Cần đảm bảo giao diện đơn giản và bám sát tiêu chí nghiệp vụ của ${project?.dept || 'phòng ban'}.`,
        },
      ];

  return {
    version: parseVersionNumber(existing.version, project?.stageIdx >= 3 ? 2 : 1),
    rawIdea:
      existing.rawIdea ??
      why.solution ??
      `Xây dựng giải pháp ${project?.name || 'mới'} giúp tối ưu quy trình vận hành cho ${project?.dept || 'phòng ban'}.`,
    uploadedFileName: existing.uploadedFileName || '',
    mockupImage: existing.mockupImage || '',
    extractedReqs: Array.isArray(existing.extractedReqs) ? existing.extractedReqs : [],
    extractedProblem: existing.extractedProblem || '',
    feedbacks: normalizedFeedbacks,
    aiSummary:
      existing.aiSummary ??
      `Tổng hợp ý kiến từ ${project?.dept || 'Phòng ban'} & Ban quản lý để đội Công nghệ tinh chỉnh trước khi vào quy trình chính thức.`,
    approved: existing.approved ?? project?.stageIdx >= 3,
    presentation: existing.presentation || null,
    aiPitch: existing.aiPitch ?? {
      goal: why.goal || '',
      features: scope.map((f) => `${f.id} (${f.ver}): ${f.name}`),
      howToUse: `1. ${swimlane.user?.[0] || 'Nhập dữ liệu'} → 2. ${swimlane.sys?.[0] || 'Hệ thống xử lý'} → 3. ${swimlane.user?.[1] || 'Nhận kết quả'}`,
    },
  };
}

function getRoleAuthorLabel(role, project, currentUser) {
  if (currentUser?.name) return currentUser.name;
  if (role === 'manager') return 'Ban Giám đốc';
  if (role === 'dept') return `${project?.deptLead || 'Đầu mối Phòng ban'} (${project?.dept || 'Phòng ban'})`;
  return `${project?.techLead || 'Tech Lead'} (Công nghệ)`;
}

function formatNow() {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `Hôm nay ${hh}:${mm}`;
}

function renderSafeLines(raw) {
  const lines = String(raw || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|li|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .split(/\r?\n/)
    .map((line) => line.trimEnd());
  return lines.map((line, idx) => (
    <div key={idx} className={line === '' ? 'h-1.5' : undefined}>
      {line}
    </div>
  ));
}

function SystemArchitectureFlowSvg({ project, scope, reqCount }) {
  const inputLabel = project?.dept || 'Phòng ban';
  const coreName = String(project?.code || 'CORE-V1').slice(0, 14);
  const topModules = (scope || []).slice(0, 3).map((f) => f.name || f.id);
  const moduleLabels =
    topModules.length > 0
      ? topModules
      : ['Tự động hóa nghiệp vụ', 'Đồng bộ dữ liệu realtime', 'Báo cáo & Cảnh báo'];

  return (
    <svg
      viewBox="0 0 760 270"
      className="w-full h-auto select-none"
      role="img"
      aria-label="Sơ đồ Kiến trúc Hệ thống và Luồng giá trị"
    >
      <defs>
        <linearGradient id="archBgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F7FAFF" />
          <stop offset="100%" stopColor="#EDF4FF" />
        </linearGradient>
        <linearGradient id="archCoreGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
        <marker
          id="archArrow"
          markerWidth="7"
          markerHeight="7"
          refX="5"
          refY="3.5"
          orient="auto"
        >
          <path d="M0,0.5 L6.5,3.5 L0,6.5 Z" fill="#3B82F6" />
        </marker>
      </defs>

      <rect x="0" y="0" width="760" height="270" rx="18" fill="url(#archBgGrad)" />

      {/* Stage headers */}
      <text x="86" y="26" textAnchor="middle" fill="#64748B" fontSize="10" fontWeight="700" letterSpacing="0.8">
        1. NGUỒN ĐẦU VÀO
      </text>
      <text x="276" y="26" textAnchor="middle" fill="#2563EB" fontSize="10" fontWeight="700" letterSpacing="0.8">
        2. AI ENGINE CORE
      </text>
      <text x="478" y="26" textAnchor="middle" fill="#1D4ED8" fontSize="10" fontWeight="700" letterSpacing="0.8">
        3. MODULE CHỨC NĂNG
      </text>
      <text x="670" y="26" textAnchor="middle" fill="#047857" fontSize="10" fontWeight="700" letterSpacing="0.8">
        4. KẾT QUẢ PHÒNG BAN
      </text>

      {/* Animated dashed connector paths: Inputs -> Core */}
      {[78, 138, 198].map((y, idx) => (
        <path
          key={`in-${idx}`}
          d={`M 152 ${y} C 185 ${y}, 190 138, 220 138`}
          fill="none"
          stroke="#93C5FD"
          strokeWidth="2"
          strokeDasharray="5 4"
          markerEnd="url(#archArrow)"
        >
          <animate attributeName="stroke-dashoffset" from="18" to="0" dur="2.1s" repeatCount="indefinite" />
        </path>
      ))}

      {/* Core -> Modules */}
      {[78, 138, 198].map((y, idx) => (
        <path
          key={`mid-${idx}`}
          d={`M 332 138 C 362 138, 366 ${y}, 396 ${y}`}
          fill="none"
          stroke="#60A5FA"
          strokeWidth="2"
          strokeDasharray="5 4"
          markerEnd="url(#archArrow)"
        >
          <animate attributeName="stroke-dashoffset" from="18" to="0" dur="1.9s" repeatCount="indefinite" />
        </path>
      ))}

      {/* Modules -> Outcomes */}
      {[78, 138, 198].map((y, idx) => (
        <path
          key={`out-${idx}`}
          d={`M 560 ${y} C 588 ${y}, 588 138, 608 138`}
          fill="none"
          stroke="#34D399"
          strokeWidth="2"
          strokeDasharray="5 4"
        >
          <animate attributeName="stroke-dashoffset" from="18" to="0" dur="2.2s" repeatCount="indefinite" />
        </path>
      ))}

      {/* Column 1: Input Source Nodes */}
      {[
        { y: 58, title: inputLabel.slice(0, 16), sub: 'Nghiệp vụ gốc' },
        { y: 118, title: 'Tài liệu & Excel', sub: `${Math.max(3, reqCount)} yêu cầu` },
        { y: 178, title: 'Dữ liệu nội bộ', sub: 'API / Biểu mẫu' },
      ].map((n, i) => (
        <g key={i} transform={`translate(20, ${n.y})`}>
          <rect width="132" height="42" rx="11" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1" />
          <circle cx="16" cy="21" r="4" fill="#3B82F6" />
          <text x="28" y="18" fill="#0F172A" fontSize="11" fontWeight="700">
            {n.title}
          </text>
          <text x="28" y="32" fill="#64748B" fontSize="9.5">
            {n.sub}
          </text>
        </g>
      ))}

      {/* Column 2: Central AI Engine Core with Pulse */}
      <g transform="translate(276, 138)">
        <circle r="60" fill="#2563EB" opacity="0.08">
          <animate attributeName="r" values="54;64;54" dur="3.2s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.14;0.03;0.14" dur="3.2s" repeatCount="indefinite" />
        </circle>
        <circle r="48" fill="url(#archCoreGrad)" />
        <text x="0" y="-6" textAnchor="middle" fill="#DBEAFE" fontSize="9" fontWeight="700">
          AI ENGINE
        </text>
        <text x="0" y="10" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="800">
          {coreName}
        </text>
        <text x="0" y="25" textAnchor="middle" fill="#BFDBFE" fontSize="9">
          Xử lý & Tự động
        </text>
      </g>

      {/* Column 3: Modules / Features */}
      {moduleLabels.map((lbl, i) => {
        const y = 58 + i * 60;
        const shortLbl = String(lbl).length > 22 ? `${String(lbl).slice(0, 21)}…` : String(lbl);
        return (
          <g key={i} transform={`translate(398, ${y})`}>
            <rect width="162" height="42" rx="11" fill="#FFFFFF" stroke="#DBEAFE" strokeWidth="1.2" />
            <rect x="10" y="11" width="22" height="20" rx="6" fill="#E0EEFF" />
            <text x="21" y="24" textAnchor="middle" fill="#2563EB" fontSize="9.5" fontWeight="800">
              V1
            </text>
            <text x="40" y="25" fill="#1E293B" fontSize="10.5" fontWeight="700">
              {shortLbl}
            </text>
          </g>
        );
      })}

      {/* Column 4: Department Outcomes */}
      <g transform="translate(610, 62)">
        <rect width="130" height="152" rx="14" fill="#FFFFFF" stroke="#A7F3D0" strokeWidth="1.2" />
        <rect x="12" y="12" width="106" height="22" rx="11" fill="#ECFDF5" />
        <text x="65" y="26" textAnchor="middle" fill="#047857" fontSize="9.5" fontWeight="700">
          GIÁ TRỊ ĐẦU RA
        </text>

        <text x="65" y="64" textAnchor="middle" fill="#1E3A8A" fontSize="22" fontWeight="800">
          3.2x
        </text>
        <text x="65" y="79" textAnchor="middle" fill="#64748B" fontSize="9.5">
          Tốc độ xử lý nhanh hơn
        </text>

        <line x1="20" y1="94" x2="110" y2="94" stroke="#F1F5F9" strokeWidth="1" />

        <text x="65" y="121" textAnchor="middle" fill="#047857" fontSize="20" fontWeight="800">
          -70%
        </text>
        <text x="65" y="136" textAnchor="middle" fill="#64748B" fontSize="9.5">
          Thao tác thủ công
        </text>
      </g>
    </svg>
  );
}

export default function IdeationStudio({
  project,
  role,
  currentUser,
  onPatchProject,
  onGoToTab,
  onToast,
  onOpenComment,
}) {
  // 4 clean horizontal tabs: 0 = Bản trình bày, 1 = Minh họa & Sơ đồ, 2 = Hồ sơ Ý tưởng, 3 = Góp ý & Chốt
  const [activeTab, setActiveTab] = useState(0);
  const [audienceMode, setAudienceMode] = useState('executive');
  const idea = getNormalizedIdea(project);
  const why = project?.why || {
    problem: 'Chưa có mô tả vấn đề hiện tại.',
    solution: idea.rawIdea,
    goal: 'Tối ưu hóa quy trình và giảm thời gian thao tác thủ công.',
  };

  const [rawIdeaText, setRawIdeaText] = useState(idea.rawIdea);
  const [problemInput, setProblemInput] = useState(why.problem || '');
  const [solutionInput, setSolutionInput] = useState(why.solution || idea.rawIdea || '');
  const [goalInput, setGoalInput] = useState(why.goal || '');

  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackInput, setFeedbackInput] = useState('');

  // AI Ingest Modal state
  const [showIngestModal, setShowIngestModal] = useState(false);
  const [ingestText, setIngestText] = useState(idea.rawIdea);
  const [ingestFileName, setIngestFileName] = useState(idea.uploadedFileName || '');
  const [ingestMockupImage, setIngestMockupImage] = useState(idea.mockupImage || '');
  const [ingestMockupName, setIngestMockupName] = useState('');
  const [generatingSlides, setGeneratingSlides] = useState(false);
  const [slideModelUsed, setSlideModelUsed] = useState('');
  const wireframeImgInputRef = useRef(null);

  useEffect(() => {
    const norm = getNormalizedIdea(project);
    const w = project?.why || {};
    setRawIdeaText(norm.rawIdea);
    setIngestText(norm.rawIdea);
    setIngestFileName(norm.uploadedFileName || '');
    setIngestMockupImage(norm.mockupImage || '');
    setProblemInput(w.problem || norm.extractedProblem || '');
    setSolutionInput(w.solution || norm.rawIdea || '');
    setGoalInput(w.goal || '');
  }, [
    project?.code,
    project?.idea?.rawIdea,
    project?.idea?.mockupImage,
    project?.idea?.uploadedFileName,
    project?.why?.problem,
    project?.why?.solution,
    project?.why?.goal,
  ]);

  if (!project) return null;

  const countComments = (loc) => (project.comments || []).filter((c) => c.location === loc).length;
  const scope = project.scope || [];
  const wireframe = project.wireframe || {
    title: `Màn hình chính: ${project.name}`,
    leftTitle: '1. Khu vực Đầu vào',
    leftBody: why.solution,
    rightTitle: '2. Kết quả & Hành động',
    rightBody: why.goal,
  };

  const hasSlides =
    Boolean(idea.presentation) &&
    Array.isArray(idea.presentation.slides) &&
    idea.presentation.slides.length > 0;

  const handleOpenIngestModal = () => {
    setIngestText(idea.rawIdea || '');
    setIngestFileName(idea.uploadedFileName || '');
    setIngestMockupImage(idea.mockupImage || '');
    setIngestMockupName('');
    setShowIngestModal(true);
  };

  const handleIdeaFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = typeof ev.target?.result === 'string' ? ev.target.result : '';
      setIngestText(content);
      setIngestFileName(file.name);
      onToast?.(`Đã đọc nội dung từ file ${file.name}`);
    };
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  };

  const handleMockupFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = typeof ev.target?.result === 'string' ? ev.target.result : '';
      if (dataUrl) {
        setIngestMockupImage(dataUrl);
        setIngestMockupName(file.name);
        onToast?.(`Đã nạp ảnh giao diện mẫu: ${file.name}`);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleQuickWireframeImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = typeof ev.target?.result === 'string' ? ev.target.result : '';
      if (dataUrl) {
        onPatchProject({
          idea: {
            ...idea,
            mockupImage: dataUrl,
          },
          logs: [
            `${formatNow()} — [AI Presenter] Đã cập nhật ảnh giao diện mẫu (${file.name}).`,
            ...(project.logs || []),
          ],
        });
        onToast?.(`Đã cập nhật ảnh giao diện: ${file.name}`);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveMockupImage = () => {
    onPatchProject({
      idea: {
        ...idea,
        mockupImage: '',
      },
    });
    onToast?.('Đã gỡ ảnh giao diện, trở về bản wireframe mặc định.');
  };

  const handleAnalyzeAndBuild = (e) => {
    e.preventDefault();
    const trimmed = ingestText.trim();
    if (!trimmed) {
      onToast?.('Vui lòng tải file ý tưởng (.md, .txt) hoặc dán nội dung ý tưởng.');
      return;
    }

    const parsed = parseIdeaDocument(trimmed, why);
    const nextVersion = Math.floor(idea.version || 1) + 1;

    onPatchProject({
      idea: {
        ...idea,
        version: nextVersion,
        rawIdea: trimmed,
        uploadedFileName: ingestFileName || idea.uploadedFileName || '',
        mockupImage: ingestMockupImage || '',
        extractedReqs: parsed.extractedReqs,
        extractedProblem: parsed.problem,
      },
      why: {
        ...why,
        problem: parsed.problem || why.problem,
        solution: trimmed,
        goal: parsed.goal || why.goal,
      },
      logs: [
        `${formatNow()} — [AI Presenter] Đã đọc file ý tưởng & cập nhật Hồ sơ Ý tưởng v${nextVersion}.`,
        ...(project.logs || []),
      ],
    });

    setRawIdeaText(trimmed);
    setShowIngestModal(false);
    setActiveTab(2);
    onToast?.(`AI đã trích xuất ${parsed.extractedReqs.length} yêu cầu & cập nhật v${nextVersion}!`);
  };

  const handleSaveIdeaProfile = (e) => {
    e.preventDefault();
    const trimmedRaw = rawIdeaText.trim();
    const nextVersion = Math.floor(idea.version || 1) + 1;
    onPatchProject({
      idea: {
        ...idea,
        version: nextVersion,
        rawIdea: trimmedRaw || solutionInput.trim(),
        extractedProblem: problemInput.trim(),
      },
      why: {
        ...why,
        problem: problemInput.trim() || why.problem,
        solution: solutionInput.trim() || trimmedRaw || why.solution,
        goal: goalInput.trim() || why.goal,
      },
      logs: [
        `${formatNow()} — Cập nhật Hồ sơ Ý tưởng (Why & Tài liệu gốc) phiên bản v${nextVersion}.`,
        ...(project.logs || []),
      ],
    });
    onToast?.(`Đã lưu Hồ sơ Ý tưởng phiên bản v${nextVersion}!`);
  };

  const handleAddFeedback = (e) => {
    e.preventDefault();
    const text = feedbackInput.trim();
    if (!text) {
      onToast?.('Vui lòng nhập nội dung góp ý.');
      return;
    }

    const author = getRoleAuthorLabel(role, project, currentUser);
    const nextFeedbacks = [{ author, time: formatNow(), text }, ...idea.feedbacks];
    const nextSummary = `Đã tổng hợp ${nextFeedbacks.length} góp ý (mới nhất từ ${author}): "${text.slice(0, 120)}${text.length > 120 ? '…' : ''}". Đề xuất cập nhật vào bản v${idea.version} trước khi chốt phạm vi.`;

    onPatchProject({
      idea: {
        ...idea,
        feedbacks: nextFeedbacks,
        aiSummary: nextSummary,
      },
      logs: [
        `${formatNow()} — ${author} gửi góp ý Ý tưởng: "${text.slice(0, 80)}${text.length > 80 ? '…' : ''}"`,
        ...(project.logs || []),
      ],
    });
    setFeedbackInput('');
    setShowFeedbackModal(false);
    setActiveTab(3);
    onToast?.('Đã ghi nhận góp ý & cập nhật bản tổng hợp.');
  };

  const handlePushReqsToScope = () => {
    const reqs = Array.isArray(idea.extractedReqs) ? idea.extractedReqs : [];
    if (reqs.length === 0) return;

    const existingNames = new Set(
      scope.map((f) => String(f.name || '').trim().toLowerCase())
    );

    let maxNum = 0;
    scope.forEach((f) => {
      const m = String(f.id || '').match(/(\d+)/);
      if (m) {
        const n = parseInt(m[1], 10);
        if (n > maxNum) maxNum = n;
      }
    });

    const newFeatures = [];
    reqs.forEach((rawReq) => {
      const cleanReq = String(rawReq || '').trim();
      if (!cleanReq) return;
      if (existingNames.has(cleanReq.toLowerCase())) return;
      existingNames.add(cleanReq.toLowerCase());
      maxNum += 1;
      newFeatures.push({
        id: `F-${String(maxNum).padStart(2, '0')}`,
        module: 'Từ Ý tưởng AI',
        name: cleanReq,
        ac: 'Đáp ứng tiêu chí kiểm thử V1 theo tài liệu ý tưởng.',
        ver: 'V1',
        uat: 'pending',
      });
    });

    if (newFeatures.length === 0) {
      onToast?.('Tất cả yêu cầu trích xuất đã có trong Bảng Chức năng (Scope).');
      return;
    }

    onPatchProject({
      scope: [...scope, ...newFeatures],
      logs: [
        `${formatNow()} — Đồng bộ ${newFeatures.length} yêu cầu từ Ý tưởng AI sang Bảng Chức năng (Scope).`,
        ...(project.logs || []),
      ],
    });
    onToast?.(`Đã đẩy ${newFeatures.length} yêu cầu sang Bảng Chức năng (Scope)!`);
  };

  const handleApproveIdea = () => {
    const nextStageIdx = Math.max(project.stageIdx || 0, 3);
    onPatchProject({
      idea: {
        ...idea,
        approved: true,
      },
      stageIdx: nextStageIdx,
      status: 'Đã chốt Ý tưởng (Chờ duyệt Thiết kế)',
      statusClass: 'b-blue',
      logs: [
        `${formatNow()} — Đã chốt Ý tưởng (v${idea.version}) → chuyển sang Thiết kế & Kế hoạch.`,
        ...(project.logs || []),
      ],
    });
    onToast?.('Đã chốt Ý tưởng! Đang chuyển sang Thiết kế & Kiến trúc.');
    onGoToTab?.('design', 0);
  };

  const AUDIENCE_MODES = [
    { value: 'executive', label: 'Ban Giám đốc' },
    { value: 'department', label: 'Phòng ban (Storyboard & UI)' },
    { value: 'signoff', label: 'Nghiệm thu V1' },
  ];

  const handleGenerateSlides = async () => {
    if (!project?.code || generatingSlides) return;
    setGeneratingSlides(true);
    try {
      const content = (rawIdeaText || idea.rawIdea || '').trim();
      const res = await generateProjectPresentation(project.code, {
        rawIdea: content,
        fileText: content,
        fileName: idea.uploadedFileName || '',
        audienceMode,
      });
      if (res?.presentation) {
        setSlideModelUsed(res?.modelUsed || '');
        const modeLabel =
          AUDIENCE_MODES.find((m) => m.value === audienceMode)?.label || 'Ban Giám đốc';
        onPatchProject({
          idea: {
            ...idea,
            presentation: res.presentation,
          },
          logs: [
            `${formatNow()} — [AI Thuyết trình] Đã tạo Bản trình bày (${modeLabel} · ${res.presentation.slides?.length || 0} trang).`,
            ...(project.logs || []),
          ],
        });
        setActiveTab(0);
        onToast?.(`AI đã tạo xong Bản trình bày (${modeLabel})!`);
      } else {
        onToast?.('Máy chủ chưa trả về dữ liệu Bản trình bày.', 'warn');
      }
    } catch (err) {
      onToast?.(`Không thể tạo Bản trình bày: ${err.message}`, 'error');
    } finally {
      setGeneratingSlides(false);
    }
  };

  // Impact metrics for Tab 2 SVG Chart
  const reqBonus = Math.min(8, (idea.extractedReqs?.length || 0) * 1);
  const impactMetrics = [
    {
      label: 'Tốc độ xử lý',
      before: 28,
      after: Math.min(96, 86 + reqBonus),
      afterColor: '#2563EB',
      gainText: 'Nhanh hơn ~3.2x',
    },
    {
      label: 'Mức độ tự động hóa',
      before: 18,
      after: Math.min(94, 80 + reqBonus),
      afterColor: '#10B981',
      gainText: 'Giảm ~70% thao tác tay',
    },
    {
      label: 'Chuẩn hóa dữ liệu',
      before: 54,
      after: 98,
      afterColor: '#3B82F6',
      gainText: 'Độ chính xác 98%',
    },
  ];

  const reqItems =
    idea.extractedReqs && idea.extractedReqs.length > 0
      ? idea.extractedReqs
      : scope.map((f) => `${f.id} (${f.ver || 'V1'}): ${f.name}${f.ac ? ` — ${f.ac}` : ''}`);

  const TABS = [
    { idx: 0, label: 'Bản trình bày', icon: Presentation },
    { idx: 1, label: 'Minh họa & Sơ đồ', icon: Layers },
    { idx: 2, label: 'Hồ sơ Ý tưởng', icon: FileText },
    { idx: 3, label: 'Góp ý & Chốt', icon: MessageSquare, badge: idea.feedbacks.length },
  ];

  const approvalLogs = (project.logs || [])
    .filter((l) => /ý tưởng|slide|góp ý|chốt/i.test(String(l)))
    .slice(0, 6);

  return (
    <div className="space-y-4">
      {projectIsOverdue(project) && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-relaxed text-rose-800">
          Hạn V1 {formatViDate(project.deadline)} đã qua {daysPastDeadline(project.deadline)} ngày.
          Slide có thể vẫn in mốc cũ. Cổng ký nghiệm thu chỉ mở khi đủ tiêu chí AC, không theo điểm trên slide.
        </div>
      )}
      {/* SINGLE COMPACT TOP STRIP: 4 Horizontal Tabs (Left) + 1 Grouped Icon Pill Bar & Primary Status Pill (Right) */}
      <div
        data-comment-zone="Ý tưởng & Trình bày"
        className={`${CARD_CLS} px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3`}
      >
        {/* Left: 4 Crisp Horizontal Tabs */}
        <div className="inline-flex flex-wrap items-center gap-1 bg-[#F2F6FB] p-1 rounded-xl">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.idx;
            return (
              <button
                key={tab.idx}
                type="button"
                onClick={() => setActiveTab(tab.idx)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-white text-[#2563EB] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
                {typeof tab.badge === 'number' && (
                  <span
                    className={`ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-bold tabular-nums ${
                      active ? 'bg-[#E0EEFF] text-[#2563EB]' : 'bg-slate-200/70 text-slate-600'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Right: Compact Audience Mode Selector + Grouped Icon Pill Bar + Primary Status/CTA Pill */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center gap-1.5 bg-[#F2F6FB] border border-slate-200/70 rounded-lg pl-2.5 pr-1.5 h-8">
            <Users className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
            <select
              value={audienceMode}
              onChange={(e) => setAudienceMode(e.target.value)}
              title="Chọn đối tượng trình bày"
              aria-label="Chọn đối tượng trình bày"
              className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer pr-1"
            >
              {AUDIENCE_MODES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-[#F2F6FB] border border-slate-200/70 rounded-lg p-0.5 flex items-center gap-0.5">
            <button
              type="button"
              disabled={generatingSlides}
              onClick={handleGenerateSlides}
              title={
                generatingSlides
                  ? 'Đang tạo Bản trình bày...'
                  : 'AI Tạo Bản trình bày theo đối tượng đã chọn'
              }
              aria-label="AI Tạo Bản trình bày"
              className="h-7 w-7 rounded-md inline-flex items-center justify-center text-[#2563EB] hover:bg-white transition-colors cursor-pointer disabled:opacity-60"
            >
              {generatingSlides ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={handleOpenIngestModal}
              title="Nạp File Ý tưởng (.md/.txt/.docx)"
              aria-label="Nạp File Ý tưởng"
              className="h-7 w-7 rounded-md inline-flex items-center justify-center text-slate-600 hover:text-[#2563EB] hover:bg-white transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowFeedbackModal(true)}
              title="Thêm góp ý cho ý tưởng"
              aria-label="Thêm góp ý cho ý tưởng"
              className="h-7 w-7 rounded-md inline-flex items-center justify-center text-slate-600 hover:text-[#2563EB] hover:bg-white transition-colors cursor-pointer"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
            </button>
          </div>

          {idea.approved ? (
            <button
              type="button"
              onClick={() => onGoToTab?.('design', 0)}
              title="Đã chốt Ý tưởng — bấm để sang Thiết kế & Kiến trúc"
              className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg bg-emerald-50 hover:bg-emerald-100/80 text-emerald-700 font-semibold text-xs transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Đã chốt v{idea.version}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleApproveIdea}
              className="inline-flex items-center gap-1.5 px-3.5 h-8 rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] text-white font-semibold text-xs transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Chốt Ý tưởng</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* TAB 0: BẢN TRÌNH BÀY — Full-width 16:9 Editorial Presentation Canvas */}
      {activeTab === 0 && (
        <div>
          {hasSlides ? (
            <SlideDeckViewer
              presentation={idea.presentation}
              modelUsed={slideModelUsed}
            />
          ) : (
            <div className={`${CARD_CLS} px-6 py-16 flex flex-col items-center justify-center text-center`}>
              <div className="w-14 h-14 rounded-2xl bg-[#F2F7FF] text-[#2563EB] flex items-center justify-center mb-4">
                <Presentation className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-1.5">
                Chưa có Bản trình bày trực quan
              </h3>
              <p className="text-xs text-slate-500 max-w-md leading-relaxed mb-5">
                AI sẽ tổng hợp bài toán, minh họa bối cảnh, Storyboard / UI Mockup, biểu đồ ROI và ma trận phạm vi V1 thành bộ Slide 16:9 tinh gọn — tối ưu theo đúng đối tượng người nghe.
              </p>
              <div className="inline-flex flex-wrap items-center justify-center gap-1.5 bg-[#F2F6FB] p-1 rounded-xl mb-5">
                {AUDIENCE_MODES.map((m) => {
                  const selected = audienceMode === m.value;
                  return (
                    <button
                      key={m.value}
                      type="button"
                      onClick={() => setAudienceMode(m.value)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        selected
                          ? 'bg-white text-[#2563EB] shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                disabled={generatingSlides}
                onClick={handleGenerateSlides}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                {generatingSlides ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang khởi tạo Bản trình bày...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>AI Tạo Bản trình bày</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 1: MINH HỌA & SƠ ĐỒ — Clean 2-Panel Visual Illustration Studio */}
      {activeTab === 1 && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Left Panel (7 cols): Interactive SVG Architecture + Impact Comparison Chart */}
          <div className="xl:col-span-7 space-y-4">
            <div
              data-comment-zone="Minh họa: Sơ đồ Hệ thống & Tác động"
              className={`${CARD_CLS} overflow-hidden`}
            >
              <div className="flex items-center justify-between px-5 py-3 bg-[#FAFBFD] border-b border-slate-100">
                <div className="flex items-center gap-2 font-semibold text-slate-800 text-sm">
                  <Sparkles className="w-4 h-4 text-[#2563EB]" />
                  <span>Sơ đồ Hệ thống & Luồng Giá trị</span>
                </div>
                <CommentPin
                  location="Ý tưởng › Sơ đồ Hệ thống & Tác động"
                  moduleId="ideation"
                  count={countComments('Ý tưởng › Sơ đồ Hệ thống & Tác động')}
                  onOpenComment={onOpenComment}
                />
              </div>
              <div className="p-4">
                <SystemArchitectureFlowSvg
                  project={project}
                  scope={scope}
                  reqCount={reqItems.length}
                />
              </div>
            </div>

            {/* Impact Comparison SVG Chart */}
            <div
              data-comment-zone="Minh họa: Biểu đồ Hiệu quả & Tác động"
              className={`${CARD_CLS} overflow-hidden`}
            >
              <div className="flex items-center justify-between px-5 py-3 bg-[#FAFBFD] border-b border-slate-100">
                <div className="flex items-center gap-2 font-semibold text-slate-800 text-sm">
                  <BarChart3 className="w-4 h-4 text-[#2563EB]" />
                  <span>Biểu đồ So sánh Tác động (Trước vs Sau)</span>
                </div>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#E0EEFF] text-[#2563EB] text-[11px] font-semibold">
                  Ước tính {project.version || 'V1.0'}
                </span>
              </div>
              <div className="p-4 space-y-3">
                <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-slate-300" />
                    Trước triển khai
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#2563EB]" />
                    Sau triển khai V1
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
                    Tự động hóa
                  </span>
                </div>

                <svg
                  viewBox="0 0 640 210"
                  className="w-full h-auto"
                  role="img"
                  aria-label="Biểu đồ so sánh hiệu quả trước và sau triển khai"
                >
                  {[0, 25, 50, 75, 100].map((tick) => {
                    const x = 165 + (tick / 100) * 415;
                    return (
                      <g key={tick}>
                        <line
                          x1={x}
                          y1={8}
                          x2={x}
                          y2={184}
                          stroke="#E2E8F0"
                          strokeDasharray={tick === 0 ? undefined : '3 3'}
                          strokeWidth="1"
                        />
                        <text
                          x={x}
                          y={200}
                          textAnchor="middle"
                          fill="#94A3B8"
                          fontSize="10"
                          fontWeight="600"
                        >
                          {tick}%
                        </text>
                      </g>
                    );
                  })}

                  {impactMetrics.map((m, idx) => {
                    const y = 16 + idx * 58;
                    const bw = Math.max(8, (m.before / 100) * 415);
                    const aw = Math.max(8, (m.after / 100) * 415);
                    return (
                      <g key={m.label}>
                        <text x="152" y={y + 15} textAnchor="end" fill="#334155" fontSize="11.5" fontWeight="700">
                          {m.label}
                        </text>
                        <text x="152" y={y + 30} textAnchor="end" fill="#2563EB" fontSize="10" fontWeight="600">
                          +{m.after - m.before}%
                        </text>

                        <rect x="165" y={y + 2} width={bw} height="13" rx="6" fill="#CBD5E1" />
                        <text x={165 + bw + 7} y={y + 12} fill="#64748B" fontSize="10.5" fontWeight="600">
                          {m.before}%
                        </text>

                        <rect x="165" y={y + 20} width={aw} height="15" rx="7" fill={m.afterColor} />
                        <text x={165 + aw + 7} y={y + 31} fill="#0F172A" fontSize="11" fontWeight="800">
                          {m.after}%
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          </div>

          {/* Right Panel (5 cols): Giao diện mẫu (UI Mockup Gallery) */}
          <div
            data-comment-zone="Minh họa: Giao diện mẫu (UI Mockup)"
            className={`xl:col-span-5 ${CARD_CLS} overflow-hidden`}
          >
            <div className="flex items-center justify-between px-5 py-3 bg-[#FAFBFD] border-b border-slate-100">
              <div className="flex items-center gap-2 font-semibold text-slate-800 text-sm">
                <ImageIcon className="w-4 h-4 text-[#2563EB]" />
                <span>Giao diện mẫu (UI Mockup)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  ref={wireframeImgInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleQuickWireframeImage}
                  className="hidden"
                />
                <div className="inline-flex items-center rounded-lg bg-[#F2F6FB] p-0.5 border border-slate-200/70 gap-0.5">
                  <button
                    type="button"
                    onClick={() => wireframeImgInputRef.current?.click()}
                    title={idea.mockupImage ? 'Thay ảnh giao diện mẫu' : 'Tải ảnh giao diện mẫu'}
                    aria-label="Tải ảnh giao diện mẫu"
                    className="h-7 w-7 rounded-md inline-flex items-center justify-center text-[#2563EB] hover:bg-white transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                  </button>
                  {idea.mockupImage && (
                    <button
                      type="button"
                      onClick={handleRemoveMockupImage}
                      title="Gỡ ảnh giao diện mẫu"
                      aria-label="Gỡ ảnh giao diện mẫu"
                      className="h-7 w-7 rounded-md inline-flex items-center justify-center text-slate-500 hover:text-rose-600 hover:bg-white transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <CommentPin
                  location="Ý tưởng › Giao diện mẫu"
                  moduleId="ideation"
                  count={countComments('Ý tưởng › Giao diện mẫu')}
                  onOpenComment={onOpenComment}
                />
              </div>
            </div>

            <div className="p-4">
              <div className="rounded-xl border border-slate-200/70 overflow-hidden bg-[#FAFBFD]">
                <div className="flex items-center justify-between px-3.5 py-2 bg-slate-50 border-b border-slate-200/70 text-xs">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="flex gap-1 shrink-0">
                      <span className="w-2 h-2 rounded-full bg-slate-300" />
                      <span className="w-2 h-2 rounded-full bg-slate-300" />
                      <span className="w-2 h-2 rounded-full bg-slate-300" />
                    </span>
                    <span className="font-medium text-slate-700 ml-1 truncate">
                      {wireframe.title}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#E0EEFF] text-[#2563EB] text-[10px] font-semibold shrink-0">
                    {idea.mockupImage ? 'Mockup UI' : 'Wireframe V1'}
                  </span>
                </div>

                {idea.mockupImage ? (
                  <div className="p-3 bg-white flex items-center justify-center">
                    <img
                      src={idea.mockupImage}
                      alt={`Giao diện mẫu ${project.name}`}
                      className="max-h-[420px] w-auto max-w-full rounded-xl object-contain"
                    />
                  </div>
                ) : (
                  <div className="p-4 space-y-3">
                    <div className="rounded-xl bg-white p-3.5 space-y-1.5">
                      <div className="text-xs font-bold text-slate-800">{wireframe.leftTitle}</div>
                      <div className="text-xs text-slate-600 leading-relaxed space-y-1">
                        {renderSafeLines(wireframe.leftBody)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#F2F7FF] p-3.5 space-y-1.5">
                      <div className="text-xs font-bold text-[#1E3A8A]">{wireframe.rightTitle}</div>
                      <div className="text-xs text-slate-600 leading-relaxed space-y-1">
                        {renderSafeLines(wireframe.rightBody)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => wireframeImgInputRef.current?.click()}
                      className="w-full py-2.5 rounded-xl border border-dashed border-slate-300 hover:border-[#2563EB] hover:bg-[#F2F7FF]/60 text-xs font-medium text-slate-500 hover:text-[#2563EB] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>Tải ảnh giao diện mẫu (PNG / JPG)</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: HỒ SƠ Ý TƯỞNG — Problem / Solution / Goal (Why) Editor + Raw Idea + AI Extracted Requirements */}
      {activeTab === 2 && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Left (7 cols): Problem / Solution / Goal + Raw Idea Form */}
          <form
            onSubmit={handleSaveIdeaProfile}
            data-comment-zone="Hồ sơ Ý tưởng (Why & Tài liệu gốc)"
            className={`xl:col-span-7 ${CARD_CLS} overflow-hidden`}
          >
            <div className="flex items-center justify-between px-5 py-3 bg-[#FAFBFD] border-b border-slate-100">
              <div className="flex items-center gap-2 font-semibold text-slate-800 text-sm">
                <FileText className="w-4 h-4 text-[#2563EB]" />
                <span>Hồ sơ Ý tưởng & Bài toán (v{idea.version})</span>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Lưu v{Math.floor(idea.version || 1) + 1}</span>
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-rose-600">
                    Vấn đề hiện tại (Problem)
                  </label>
                  <textarea
                    rows={3}
                    value={problemInput}
                    onChange={(e) => setProblemInput(e.target.value)}
                    placeholder="Mô tả điểm nghẽn, thao tác thủ công hiện tại..."
                    className="w-full rounded-xl bg-[#FFF7F7]/60 border border-slate-200/70 px-3.5 py-2.5 text-xs text-slate-700 focus:outline-none focus:border-[#2563EB] focus:bg-white transition-colors leading-relaxed"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                    Mục tiêu kỳ vọng (Goal / Why)
                  </label>
                  <textarea
                    rows={3}
                    value={goalInput}
                    onChange={(e) => setGoalInput(e.target.value)}
                    placeholder="Kết quả đo lường được sau khi triển khai V1..."
                    className="w-full rounded-xl bg-emerald-50/40 border border-slate-200/70 px-3.5 py-2.5 text-xs text-slate-700 focus:outline-none focus:border-[#2563EB] focus:bg-white transition-colors leading-relaxed"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                    Giải pháp & Tài liệu Ý tưởng gốc (Solution)
                  </label>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {rawIdeaText.length} ký tự
                  </span>
                </div>
                <textarea
                  rows={5}
                  value={rawIdeaText}
                  onChange={(e) => {
                    setRawIdeaText(e.target.value);
                    setSolutionInput(e.target.value);
                  }}
                  placeholder="Nhập mô tả giải pháp chi tiết, ghi chú họp hoặc nội dung từ file ý tưởng..."
                  className="w-full rounded-xl bg-[#FAFBFD] border border-slate-200/70 px-3.5 py-2.5 text-xs text-slate-700 focus:outline-none focus:border-[#2563EB] focus:bg-white transition-colors leading-relaxed"
                />
              </div>

              <div className="rounded-xl bg-[#F2F7FF] px-4 py-3 flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="text-[11px] font-bold text-[#1E3A8A]">Tóm tắt AI</div>
                  <p className="text-xs text-slate-600 leading-relaxed">{idea.aiSummary}</p>
                </div>
              </div>
            </div>
          </form>

          {/* Right (5 cols): AI Extracted Requirements List */}
          <div
            data-comment-zone="Yêu cầu nghiệp vụ trích xuất"
            className={`xl:col-span-5 ${CARD_CLS} overflow-hidden`}
          >
            <div className="flex items-center justify-between px-5 py-3 bg-[#FAFBFD] border-b border-slate-100">
              <div className="flex items-center gap-2 font-semibold text-slate-800 text-sm">
                <ListChecks className="w-4 h-4 text-[#2563EB]" />
                <span>Yêu cầu trích xuất ({reqItems.length})</span>
              </div>
              <div className="flex items-center gap-1.5">
                {role !== 'dept' && idea.extractedReqs?.length > 0 && (
                  <button
                    type="button"
                    onClick={handlePushReqsToScope}
                    title="Đồng bộ yêu cầu sang Bảng Chức năng (Scope)"
                    aria-label="Đồng bộ sang Scope"
                    className="h-7 w-7 rounded-lg inline-flex items-center justify-center bg-[#E0EEFF] hover:bg-blue-100 text-[#2563EB] transition-colors cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleOpenIngestModal}
                  title="Nạp file ý tưởng mới"
                  aria-label="Nạp file ý tưởng mới"
                  className="h-7 w-7 rounded-lg inline-flex items-center justify-center bg-[#F2F6FB] hover:bg-[#E0EEFF] text-slate-600 hover:text-[#2563EB] transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="p-4">
              {idea.uploadedFileName && (
                <div className="mb-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F2F7FF] text-[#2563EB] text-[11px] font-medium">
                  <FileText className="w-3 h-3" />
                  <span className="truncate max-w-[260px]">{idea.uploadedFileName}</span>
                </div>
              )}

              {reqItems.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <p className="text-xs text-slate-400">
                    Chưa có yêu cầu trích xuất. Nạp file ý tưởng để AI tự động tách hạng mục.
                  </p>
                </div>
              ) : (
                <ul className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                  {reqItems.map((req, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 rounded-xl bg-[#FAFBFD] px-3.5 py-2.5 text-xs text-slate-700 leading-relaxed"
                    >
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#E0EEFF] text-[#2563EB] text-[10.5px] font-bold shrink-0 mt-0.5 tabular-nums">
                        {idx + 1}
                      </span>
                      <span className="flex-1">{req}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: GÓP Ý & CHỐT — Stakeholder Feedbacks + Approval Status & History */}
      {activeTab === 3 && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Left (8 cols): Feedback List */}
          <div
            data-comment-zone="Danh sách góp ý Ý tưởng"
            className={`xl:col-span-8 ${CARD_CLS} overflow-hidden`}
          >
            <div className="flex items-center justify-between px-5 py-3 bg-[#FAFBFD] border-b border-slate-100">
              <div className="flex items-center gap-2 font-semibold text-slate-800 text-sm">
                <MessageSquare className="w-4 h-4 text-[#2563EB]" />
                <span>Góp ý từ các bên liên quan ({idea.feedbacks.length})</span>
              </div>
              <button
                type="button"
                onClick={() => setShowFeedbackModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>Thêm góp ý</span>
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {idea.feedbacks.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-400">
                  Chưa có góp ý nào cho ý tưởng này.
                </div>
              ) : (
                idea.feedbacks.map((fb, idx) => (
                  <div key={idx} className="px-5 py-4 hover:bg-[#FAFBFD] transition-colors">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold text-slate-800">{fb.author}</span>
                      <span className="text-[11px] text-slate-400">{fb.time}</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{fb.text}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Right (4 cols): Approval Status & History */}
          <div className="xl:col-span-4 space-y-4">
            <div className={`${CARD_CLS} p-5 space-y-4`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Trạng thái phê duyệt
                </span>
                {idea.approved ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                    <CheckCircle2 className="w-3 h-3" />
                    Đã chốt v{idea.version}
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[11px] font-semibold">
                    Đang lấy góp ý
                  </span>
                )}
              </div>

              <div className="rounded-xl bg-[#F2F7FF] p-3.5 text-xs text-slate-600 leading-relaxed">
                {idea.aiSummary}
              </div>

              {!idea.approved && (
                <button
                  type="button"
                  onClick={handleApproveIdea}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Chốt Ý tưởng & Sang Thiết kế</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className={`${CARD_CLS} p-5 space-y-3`}>
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <Clock className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>Lịch sử cập nhật</span>
              </div>
              {approvalLogs.length === 0 ? (
                <p className="text-xs text-slate-400">Chưa có lịch sử phê duyệt.</p>
              ) : (
                <ul className="space-y-2">
                  {approvalLogs.map((log, i) => (
                    <li
                      key={i}
                      className="text-[11.5px] text-slate-600 leading-relaxed pl-3 border-l-2 border-[#DBEAFE]"
                    >
                      {log}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Floating Modal: Gửi góp ý */}
      {showFeedbackModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-[2px] p-4"
          onClick={() => setShowFeedbackModal(false)}
        >
          <form
            onSubmit={handleAddFeedback}
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200/70 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-semibold text-slate-800">Gửi góp ý cho ý tưởng</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Người gửi: {getRoleAuthorLabel(role, project, currentUser)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFeedbackModal(false)}
                className="inline-flex items-center justify-center w-8 h-8 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-3">
              <label className="block text-xs font-medium text-slate-700">Nội dung góp ý</label>
              <textarea
                rows={4}
                autoFocus
                value={feedbackInput}
                onChange={(e) => setFeedbackInput(e.target.value)}
                placeholder="Nhập ý kiến cần điều chỉnh về phạm vi, giao diện mẫu hoặc quy trình..."
                className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-[#2563EB] focus:bg-white transition-colors leading-relaxed"
              />
            </div>

            <div className="flex items-center justify-end gap-2 px-6 py-4 bg-[#FAFBFD] border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowFeedbackModal(false)}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Gửi góp ý</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Floating Modal: Nạp File Ý tưởng (AI Phân tích & Trích xuất) */}
      {showIngestModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-[2px] p-4"
          onClick={() => setShowIngestModal(false)}
        >
          <form
            onSubmit={handleAnalyzeAndBuild}
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200/70 rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#E0EEFF] flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-[#2563EB]" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">
                    Nạp File Ý tưởng (AI Phân tích & Trình bày)
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Tải file mô tả (.md, .txt) và ảnh giao diện mẫu để AI tự động trích xuất yêu cầu.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIngestModal(false)}
                className="inline-flex items-center justify-center w-8 h-8 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-700">
                    1. Tài liệu ý tưởng (.md, .txt) hoặc dán nội dung trực tiếp
                  </label>
                  <div className="flex items-center gap-2">
                    {ingestFileName && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E0EEFF] text-[#2563EB] text-[11px] font-medium">
                        <FileText className="w-3 h-3" />
                        <span className="max-w-[180px] truncate">{ingestFileName}</span>
                        <button
                          type="button"
                          onClick={() => setIngestFileName('')}
                          className="ml-0.5 text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
                          title="Bỏ tên file"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAFBFD] hover:bg-[#F2F7FF] text-slate-700 hover:text-[#2563EB] border border-slate-200/70 text-xs font-medium transition-colors cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-[#2563EB]" />
                      <span>Chọn file .md / .txt</span>
                      <input
                        type="file"
                        accept=".md,.txt,.text"
                        onChange={handleIdeaFileChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <textarea
                  rows={7}
                  value={ingestText}
                  onChange={(e) => setIngestText(e.target.value)}
                  placeholder={
                    '# Vấn đề hiện tại\nQuy trình đang xử lý thủ công bằng Excel...\n\n# Yêu cầu tính năng\n- Tự động đồng bộ dữ liệu theo thời gian thực\n- Phân quyền duyệt theo từng phòng ban'
                  }
                  className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 py-2.5 text-xs text-slate-700 focus:outline-none focus:border-[#2563EB] focus:bg-white transition-colors leading-relaxed font-mono"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Mẹo: Dùng gạch đầu dòng (-, *, 1.) để AI tách từng yêu cầu nghiệp vụ.</span>
                  <span>{ingestText.length} ký tự</span>
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      2. Ảnh giao diện mẫu / UI Mockup (tùy chọn)
                    </label>
                    <p className="text-[11px] text-slate-400">
                      Hiển thị trực tiếp trong Tab Minh họa & Sơ đồ.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {ingestMockupImage && (
                      <button
                        type="button"
                        onClick={() => {
                          setIngestMockupImage('');
                          setIngestMockupName('');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200/70 text-xs font-medium transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Gỡ ảnh</span>
                      </button>
                    )}
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAFBFD] hover:bg-[#F2F7FF] text-slate-700 hover:text-[#2563EB] border border-slate-200/70 text-xs font-medium transition-colors cursor-pointer">
                      <ImageIcon className="w-3.5 h-3.5 text-[#2563EB]" />
                      <span>{ingestMockupImage ? 'Đổi ảnh UI' : 'Tải ảnh giao diện'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleMockupFileChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {ingestMockupImage ? (
                  <div className="rounded-xl bg-[#FAFBFD] border border-slate-200/70 p-3 flex items-center gap-3">
                    <img
                      src={ingestMockupImage}
                      alt="Xem trước giao diện mẫu"
                      className="h-20 w-32 object-cover rounded-lg border border-slate-200/70 bg-white shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-xs font-medium text-slate-700 truncate">
                        {ingestMockupName || 'Ảnh giao diện mẫu đã nạp'}
                      </div>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-medium">
                        Sẵn sàng hiển thị
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#FAFBFD] border border-slate-200/70 px-4 py-3 text-[11px] text-slate-400">
                    Chưa đính kèm ảnh giao diện. Hệ thống sẽ hiển thị khung Wireframe cấu trúc mặc định.
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 px-6 py-4 bg-[#FAFBFD] border-t border-slate-100 shrink-0">
              <span className="text-[11px] text-slate-400">
                Phiên bản mới: <strong className="text-slate-600">v{Math.floor(idea.version || 1) + 1}</strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowIngestModal(false)}
                  className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>AI Phân tích & Cập nhật</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
