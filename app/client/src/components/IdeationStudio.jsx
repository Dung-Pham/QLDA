import React, { useState, useEffect, useRef } from 'react';
import {
  CheckCircle2,
  ArrowRight,
  Layers,
  Users,
  Cpu,
  ClipboardCheck,
  Eye,
  EyeOff,
  FileText,
  RefreshCw,
  MessageSquarePlus,
  Send,
  AlertTriangle,
  Database,
  Layout,
  TrendingUp,
  Compass,
  ShieldAlert,
  RotateCcw,
  Presentation,
  X,
  FileUp,
  Sparkles,
  Image as ImageIcon,
  Trash2,
  ListChecks,
  BarChart3,
  Upload,
} from 'lucide-react';
import { InfoTip, CommentPin } from './ContextualComment';

const CARD_CLS =
  'bg-white border border-slate-200/70 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.03)]';

const PRESETS = [
  {
    id: 'executive',
    label: 'Ban Giám đốc',
    icon: TrendingUp,
    blocks: ['requirements', 'impact_chart', 'before_after', 'risks'],
  },
  {
    id: 'partner',
    label: 'Đối tác / KH',
    icon: Users,
    blocks: ['requirements', 'impact_chart', 'journey', 'wireframe', 'features'],
  },
  {
    id: 'tech',
    label: 'Kỹ thuật',
    icon: Cpu,
    blocks: ['requirements', 'journey', 'arch', 'risks'],
  },
  {
    id: 'uat',
    label: 'Nghiệm thu',
    icon: ClipboardCheck,
    blocks: ['features', 'wireframe', 'risks'],
  },
];

const BLOCK_CATALOG = [
  { id: 'requirements', label: 'Phân tích YC', title: 'Phân tích Vấn đề & Yêu cầu', icon: ListChecks },
  { id: 'impact_chart', label: 'Biểu đồ ROI', title: 'Biểu đồ Hiệu quả & Tác động', icon: BarChart3 },
  { id: 'before_after', label: 'Trước vs Sau', title: 'So sánh Trước vs Sau (ROI)', icon: TrendingUp },
  { id: 'journey', label: 'Hành trình', title: 'Hành trình sử dụng', icon: Compass },
  { id: 'wireframe', label: 'Giao diện mẫu', title: 'Giao diện mẫu (Wireframe)', icon: Layout },
  { id: 'features', label: 'Phạm vi V1/V2', title: 'Phạm vi Chức năng V1/V2', icon: Layers },
  { id: 'arch', label: 'Kiến trúc', title: 'Kiến trúc & Dữ liệu', icon: Database },
  { id: 'risks', label: 'Rủi ro & Chốt', title: 'Rủi ro & Điểm cần chốt', icon: ShieldAlert },
];

const VALID_BLOCK_IDS = BLOCK_CATALOG.map((b) => b.id);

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

  const validActiveBlocks = Array.isArray(existing.activeBlocks)
    ? existing.activeBlocks.filter((b) => VALID_BLOCK_IDS.includes(b))
    : [];
  const normalizedBlocks =
    validActiveBlocks.length > 0 || (Array.isArray(existing.activeBlocks) && existing.activeBlocks.length === 0)
      ? validActiveBlocks
      : ['before_after', 'journey', 'wireframe', 'features'];

  const validPresetIds = PRESETS.map((p) => p.id);
  const normalizedPreset = validPresetIds.includes(existing.preset) ? existing.preset : 'partner';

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
    preset: normalizedPreset,
    activeBlocks: normalizedBlocks,
    feedbacks: normalizedFeedbacks,
    aiSummary:
      existing.aiSummary ??
      `Tổng hợp ý kiến từ ${project?.dept || 'Phòng ban'} & Ban quản lý để đội Công nghệ tinh chỉnh trước khi vào quy trình chính thức.`,
    approved: existing.approved ?? project?.stageIdx >= 3,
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

export default function IdeationStudio({
  project,
  role,
  currentUser,
  onPatchProject,
  onGoToTab,
  onToast,
  onOpenComment,
}) {
  const [activeTab, setActiveTab] = useState(0);
  const idea = getNormalizedIdea(project);
  const [rawIdeaText, setRawIdeaText] = useState(idea.rawIdea);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackInput, setFeedbackInput] = useState('');

  // AI Ingest Modal state
  const [showIngestModal, setShowIngestModal] = useState(false);
  const [ingestText, setIngestText] = useState(idea.rawIdea);
  const [ingestFileName, setIngestFileName] = useState(idea.uploadedFileName || '');
  const [ingestMockupImage, setIngestMockupImage] = useState(idea.mockupImage || '');
  const [ingestMockupName, setIngestMockupName] = useState('');
  const wireframeImgInputRef = useRef(null);

  useEffect(() => {
    const norm = getNormalizedIdea(project);
    setRawIdeaText(norm.rawIdea);
    setIngestText(norm.rawIdea);
    setIngestFileName(norm.uploadedFileName || '');
    setIngestMockupImage(norm.mockupImage || '');
  }, [project?.code, project?.idea?.rawIdea, project?.idea?.mockupImage, project?.idea?.uploadedFileName]);

  if (!project) return null;

  const countComments = (loc) => (project.comments || []).filter((c) => c.location === loc).length;

  const why = project.why || {
    problem: 'Chưa có mô tả vấn đề hiện tại.',
    solution: idea.rawIdea,
    goal: 'Tối ưu hóa quy trình và giảm thời gian thao tác thủ công.',
  };
  const swimlane = project.swimlane || {
    user: ['Người dùng nhập yêu cầu / dữ liệu đầu vào', 'Kiểm tra kết quả & bấm nghiệm thu'],
    sys: ['Hệ thống xử lý tự động theo quy tắc nghiệp vụ'],
    tech: ['Đội Công nghệ giám sát & tối ưu'],
  };
  const scope = project.scope || [];
  const archCore = Array.isArray(project.archCore)
    ? project.archCore
    : typeof project.archCore === 'string' && project.archCore.trim()
      ? project.archCore.split('+').map((s) => s.trim()).filter(Boolean)
      : ['Web Portal', 'Core API', 'Audit & RBAC'];
  const erd = project.erd || [];
  const wireframe = project.wireframe || {
    title: `Màn hình chính: ${project.name}`,
    leftTitle: '1. Khu vực Đầu vào',
    leftBody: why.solution,
    rightTitle: '2. Kết quả & Hành động',
    rightBody: why.goal,
  };

  const handleSelectPreset = (presetObj) => {
    onPatchProject({
      idea: {
        ...idea,
        preset: presetObj.id,
        activeBlocks: [...presetObj.blocks],
      },
    });
    onToast?.(`Đã chuyển góc nhìn: ${presetObj.label}`);
  };

  const handleToggleBlock = (blockId) => {
    const exists = idea.activeBlocks.includes(blockId);
    const nextBlocks = exists
      ? idea.activeBlocks.filter((b) => b !== blockId)
      : [...idea.activeBlocks, blockId];
    onPatchProject({
      idea: {
        ...idea,
        activeBlocks: nextBlocks,
      },
    });
  };

  const handleResetDefaultBlocks = () => {
    onPatchProject({
      idea: {
        ...idea,
        preset: 'partner',
        activeBlocks: ['requirements', 'impact_chart', 'journey', 'wireframe', 'features'],
      },
    });
    onToast?.('Đã khôi phục cấu hình mặc định.');
  };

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
    const nextBlocks = ['requirements', 'impact_chart', 'journey', 'wireframe', 'features'];

    onPatchProject({
      idea: {
        ...idea,
        version: nextVersion,
        rawIdea: trimmed,
        uploadedFileName: ingestFileName || idea.uploadedFileName || '',
        mockupImage: ingestMockupImage || '',
        extractedReqs: parsed.extractedReqs,
        extractedProblem: parsed.problem,
        activeBlocks: nextBlocks,
      },
      why: {
        ...why,
        problem: parsed.problem || why.problem,
        solution: trimmed,
        goal: parsed.goal || why.goal,
      },
      logs: [
        `${formatNow()} — [AI Presenter] Đã đọc file ý tưởng & tự động dựng Bản trình bày trực quan v${nextVersion}.`,
        ...(project.logs || []),
      ],
    });

    setRawIdeaText(trimmed);
    setShowIngestModal(false);
    setActiveTab(0);
    onToast?.(
      `AI đã trích xuất ${parsed.extractedReqs.length} yêu cầu & dựng Bản trình bày v${nextVersion}!`,
    );
  };

  const handleRebuildFromIdea = (e) => {
    e.preventDefault();
    const trimmed = rawIdeaText.trim();
    if (!trimmed) {
      onToast?.('Vui lòng nhập nội dung tài liệu ý tưởng gốc.');
      return;
    }
    const nextVersion = Math.floor(idea.version || 1) + 1;
    onPatchProject({
      idea: {
        ...idea,
        version: nextVersion,
        rawIdea: trimmed,
      },
      why: {
        ...why,
        solution: trimmed,
      },
      logs: [
        `${formatNow()} — Cập nhật tài liệu Ý tưởng gốc v${nextVersion} và làm mới bản trình bày.`,
        ...(project.logs || []),
      ],
    });
    setActiveTab(0);
    onToast?.(`Đã cập nhật bản trình bày phiên bản v${nextVersion}!`);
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
    setActiveTab(2);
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

  const renderBlock = (blockMeta) => {
    const loc = `Ý tưởng › ${blockMeta.title}`;
    const commentCount = countComments(loc);

    if (blockMeta.id === 'requirements') {
      const reqItems =
        idea.extractedReqs && idea.extractedReqs.length > 0
          ? idea.extractedReqs
          : scope.map((f) => `${f.id} (${f.ver || 'V1'}): ${f.name}${f.ac ? ` — ${f.ac}` : ''}`);
      const problemSummary = idea.extractedProblem || why.problem;

      return (
        <div
          key="requirements"
          data-comment-zone="Khối: Phân tích Vấn đề & Yêu cầu"
          className={`${CARD_CLS} overflow-hidden`}
        >
          <div className="flex items-center justify-between px-5 py-3 bg-[#FAFBFD] border-b border-slate-100">
            <div className="flex flex-wrap items-center gap-2 font-semibold text-slate-800 text-sm">
              <ListChecks className="w-4 h-4 text-sky-500" />
              <span>{blockMeta.title}</span>
              {idea.uploadedFileName && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[11px] font-medium">
                  <FileText className="w-3 h-3" />
                  {idea.uploadedFileName}
                </span>
              )}
            </div>
            <CommentPin
              location={loc}
              moduleId="ideation"
              count={commentCount}
              onOpenComment={onOpenComment}
            />
          </div>

          <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left: Vấn đề & Bối cảnh */}
            <div className="lg:col-span-5 rounded-xl bg-[#FAFBFD] border border-slate-200/70 p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[11px] font-medium">
                    Vấn đề & Bối cảnh
                  </span>
                  <span className="text-[11px] text-slate-400">{project.dept}</span>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">{problemSummary}</p>
              </div>
              <div className="pt-3 border-t border-slate-200/70 space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Mục tiêu kỳ vọng
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{why.goal}</p>
              </div>
            </div>

            {/* Right: Danh sách Yêu cầu nghiệp vụ đã trích xuất */}
            <div className="lg:col-span-7 rounded-xl bg-[#FAFBFD] border border-slate-200/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-medium">
                    Yêu cầu nghiệp vụ đã trích xuất
                  </span>
                  <span className="text-[11px] font-medium text-slate-400">
                    {reqItems.length} hạng mục
                  </span>
                </div>
                {role !== 'dept' && idea.extractedReqs?.length > 0 && (
                  <button
                    type="button"
                    onClick={handlePushReqsToScope}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-[11px] font-medium transition-colors cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Đẩy sang Bảng Chức năng</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>

              {reqItems.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  Chưa có yêu cầu nào được trích xuất. Bấm &quot;Nạp File Ý tưởng&quot; để AI tự động phân tích.
                </p>
              ) : (
                <ul className="space-y-2">
                  {reqItems.map((req, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 rounded-xl bg-white border border-slate-200/70 px-3.5 py-2.5 text-xs text-slate-700 leading-relaxed"
                    >
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-sky-50 text-sky-700 text-[11px] font-semibold shrink-0 mt-0.5">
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
      );
    }

    if (blockMeta.id === 'impact_chart') {
      const reqBonus = Math.min(8, (idea.extractedReqs?.length || 0) * 1);
      const metrics = [
        {
          label: 'Tốc độ xử lý',
          before: 28,
          after: Math.min(96, 86 + reqBonus),
          afterColor: '#38bdf8',
          gainText: 'Nhanh hơn ~3.2x',
        },
        {
          label: 'Mức độ tự động hóa',
          before: 18,
          after: Math.min(94, 80 + reqBonus),
          afterColor: '#34d399',
          gainText: 'Giảm ~70% thao tác tay',
        },
        {
          label: 'Độ chính xác / Chuẩn hóa',
          before: 54,
          after: 98,
          afterColor: '#38bdf8',
          gainText: 'Chuẩn hóa dữ liệu 98%',
        },
      ];

      const chartLeft = 175;
      const chartWidth = 420;
      const rowHeight = 64;
      const svgHeight = metrics.length * rowHeight + 36;

      return (
        <div
          key="impact_chart"
          data-comment-zone="Khối: Biểu đồ Hiệu quả & Tác động"
          className={`${CARD_CLS} overflow-hidden`}
        >
          <div className="flex items-center justify-between px-5 py-3 bg-[#FAFBFD] border-b border-slate-100">
            <div className="flex items-center gap-2 font-semibold text-slate-800 text-sm">
              <BarChart3 className="w-4 h-4 text-sky-500" />
              <span>{blockMeta.title}</span>
            </div>
            <CommentPin
              location={loc}
              moduleId="ideation"
              count={commentCount}
              onOpenComment={onOpenComment}
            />
          </div>

          <div className="p-5 space-y-4">
            {/* Legend + Quick KPIs */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#fda4af]" />
                  <span>Trước khi có hệ thống</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#38bdf8]" />
                  <span>Sau khi triển khai V1 (Hiệu suất)</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#34d399]" />
                  <span>Tự động hóa V1</span>
                </span>
              </div>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[11px] font-medium">
                Ước tính ROI ({project.version || 'V1.0'})
              </span>
            </div>

            {/* Executive SVG Horizontal Bar Chart */}
            <div className="rounded-xl bg-[#FAFBFD] border border-slate-200/70 p-4 overflow-x-auto">
              <svg
                viewBox={`0 0 660 ${svgHeight}`}
                className="w-full min-w-[540px] h-auto"
                role="img"
                aria-label="Biểu đồ so sánh hiệu quả trước và sau khi triển khai V1"
              >
                {/* Vertical Gridlines */}
                {[0, 25, 50, 75, 100].map((tick) => {
                  const x = chartLeft + (tick / 100) * chartWidth;
                  return (
                    <g key={tick}>
                      <line
                        x1={x}
                        y1={8}
                        x2={x}
                        y2={svgHeight - 24}
                        stroke="#e2e8f0"
                        strokeDasharray={tick === 0 ? undefined : '3 3'}
                        strokeWidth={1}
                      />
                      <text
                        x={x}
                        y={svgHeight - 8}
                        textAnchor="middle"
                        fill="#94a3b8"
                        fontSize="10"
                        fontWeight="500"
                      >
                        {tick}%
                      </text>
                    </g>
                  );
                })}

                {/* Metric Rows */}
                {metrics.map((m, idx) => {
                  const yBase = 16 + idx * rowHeight;
                  const beforeW = Math.max(8, (m.before / 100) * chartWidth);
                  const afterW = Math.max(8, (m.after / 100) * chartWidth);
                  const delta = m.after - m.before;

                  return (
                    <g key={m.label}>
                      {/* Metric Label */}
                      <text
                        x={chartLeft - 14}
                        y={yBase + 16}
                        textAnchor="end"
                        fill="#334155"
                        fontSize="12"
                        fontWeight="600"
                      >
                        {m.label}
                      </text>
                      <text
                        x={chartLeft - 14}
                        y={yBase + 32}
                        textAnchor="end"
                        fill="#0284c7"
                        fontSize="10"
                        fontWeight="500"
                      >
                        +{delta}% cải thiện
                      </text>

                      {/* Before Bar (Soft Rose Pastel) */}
                      <rect
                        x={chartLeft}
                        y={yBase + 2}
                        width={beforeW}
                        height={15}
                        rx={5}
                        fill="#fda4af"
                      />
                      <text
                        x={chartLeft + beforeW + 7}
                        y={yBase + 13}
                        fill="#64748b"
                        fontSize="11"
                        fontWeight="600"
                      >
                        {m.before}%
                      </text>

                      {/* After Bar (Soft Pastel Sky Blue / Mint) */}
                      <rect
                        x={chartLeft}
                        y={yBase + 22}
                        width={afterW}
                        height={17}
                        rx={5}
                        fill={m.afterColor}
                      />
                      <text
                        x={chartLeft + afterW + 7}
                        y={yBase + 34}
                        fill="#0f172a"
                        fontSize="11"
                        fontWeight="700"
                      >
                        {m.after}%
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* 3 Executive Summary Pills */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {metrics.map((m) => (
                <div
                  key={m.label}
                  className="rounded-xl bg-[#FAFBFD] border border-slate-200/70 px-4 py-3 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-[11px] text-slate-500">{m.label}</div>
                    <div className="text-xs font-semibold text-slate-800 mt-0.5">{m.gainText}</div>
                  </div>
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold shrink-0">
                    +{m.after - m.before}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (blockMeta.id === 'before_after') {
      return (
        <div
          key="before_after"
          data-comment-zone="Khối: So sánh Trước vs Sau"
          className={`${CARD_CLS} overflow-hidden`}
        >
          <div className="flex items-center justify-between px-5 py-3 bg-[#FAFBFD] border-b border-slate-100">
            <div className="flex items-center gap-2 font-semibold text-slate-800 text-sm">
              <TrendingUp className="w-4 h-4 text-sky-500" />
              <span>{blockMeta.title}</span>
            </div>
            <CommentPin
              location={loc}
              moduleId="ideation"
              count={commentCount}
              onOpenComment={onOpenComment}
            />
          </div>
          <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl bg-[#FAFBFD] border border-slate-200/70 p-4 space-y-2">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-600 text-[11px] font-medium">
                Hiện trạng (Trước)
              </span>
              <p className="text-sm text-slate-700 leading-relaxed">{why.problem}</p>
            </div>
            <div className="rounded-xl bg-[#FAFBFD] border border-slate-200/70 p-4 space-y-2">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-medium">
                Kỳ vọng sau triển khai ({project.version || 'V1.0'})
              </span>
              <p className="text-sm text-slate-700 leading-relaxed">{why.goal}</p>
            </div>
          </div>
        </div>
      );
    }

    if (blockMeta.id === 'journey') {
      const steps = [
        { num: 'Bước 1', title: 'Đầu vào nghiệp vụ', desc: swimlane.user?.[0] || 'Khởi tạo dữ liệu trên hệ thống' },
        { num: 'Bước 2', title: 'Hệ thống xử lý', desc: swimlane.sys?.[0] || 'Xử lý tự động theo quy tắc nghiệp vụ' },
        { num: 'Bước 3', title: 'Kết quả nhận được', desc: swimlane.user?.[1] || 'Tra cứu & nghiệm thu kết quả' },
      ];
      return (
        <div
          key="journey"
          data-comment-zone="Khối: Hành trình sử dụng"
          className={`${CARD_CLS} overflow-hidden`}
        >
          <div className="flex items-center justify-between px-5 py-3 bg-[#FAFBFD] border-b border-slate-100">
            <div className="flex items-center gap-2 font-semibold text-slate-800 text-sm">
              <Compass className="w-4 h-4 text-sky-500" />
              <span>{blockMeta.title} ({project.dept})</span>
            </div>
            <CommentPin
              location={loc}
              moduleId="ideation"
              count={commentCount}
              onOpenComment={onOpenComment}
            />
          </div>
          <div className="p-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
              {steps.map((st, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <div className="flex-1 h-full rounded-xl bg-[#FAFBFD] border border-slate-200/70 p-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[11px] font-medium mb-2">
                      {st.num}
                    </span>
                    <div className="text-sm font-semibold text-slate-800 mb-1">{st.title}</div>
                    <p className="text-xs text-slate-600 leading-relaxed">{st.desc}</p>
                  </div>
                  {idx < steps.length - 1 && (
                    <ArrowRight className="hidden md:block w-4 h-4 text-slate-300 shrink-0" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (blockMeta.id === 'wireframe') {
      return (
        <div
          key="wireframe"
          data-comment-zone="Khối: Giao diện mẫu (Wireframe)"
          className={`${CARD_CLS} overflow-hidden`}
        >
          <div className="flex items-center justify-between px-5 py-3 bg-[#FAFBFD] border-b border-slate-100">
            <div className="flex items-center gap-2 font-semibold text-slate-800 text-sm">
              <Layout className="w-4 h-4 text-sky-500" />
              <span>{blockMeta.title}</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={wireframeImgInputRef}
                type="file"
                accept="image/*"
                onChange={handleQuickWireframeImage}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => wireframeImgInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-slate-50 text-slate-600 border border-slate-200/70 text-[11px] font-medium transition-colors cursor-pointer"
              >
                <ImageIcon className="w-3 h-3 text-sky-500" />
                <span>{idea.mockupImage ? 'Thay ảnh UI' : 'Đính kèm ảnh UI'}</span>
              </button>
              {idea.mockupImage && (
                <button
                  type="button"
                  onClick={handleRemoveMockupImage}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200/70 text-[11px] font-medium transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Gỡ ảnh</span>
                </button>
              )}
              <CommentPin
                location={loc}
                moduleId="ideation"
                count={commentCount}
                onOpenComment={onOpenComment}
              />
            </div>
          </div>
          <div className="p-5">
            <div className="rounded-xl border border-slate-200/70 overflow-hidden bg-[#FAFBFD]">
              <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 border-b border-slate-200/70 text-xs">
                <div className="flex items-center gap-2">
                  <span className="flex gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-200" />
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-200" />
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-200" />
                  </span>
                  <span className="font-medium text-slate-700 ml-1.5">{wireframe.title}</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[11px] font-medium">
                  {idea.mockupImage ? 'Ảnh Mockup UI tải lên' : 'Bản mẫu V1'}
                </span>
              </div>

              {idea.mockupImage ? (
                <div className="p-4 bg-white flex flex-col items-center justify-center">
                  <img
                    src={idea.mockupImage}
                    alt={`Giao diện mẫu ${project.name}`}
                    className="max-h-[460px] w-auto max-w-full rounded-xl border border-slate-200/70 object-contain shadow-xs"
                  />
                </div>
              ) : (
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-xl bg-white border border-slate-200/70 p-4">
                    <div className="text-xs font-semibold text-slate-800 mb-2 pb-2 border-b border-slate-100">
                      {wireframe.leftTitle}
                    </div>
                    <div className="text-xs text-slate-600 leading-relaxed space-y-1.5">
                      {renderSafeLines(wireframe.leftBody)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200/70 p-4">
                    <div className="text-xs font-semibold text-slate-800 mb-2 pb-2 border-b border-slate-100">
                      {wireframe.rightTitle}
                    </div>
                    <div className="text-xs text-slate-600 leading-relaxed space-y-1.5">
                      {renderSafeLines(wireframe.rightBody)}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    if (blockMeta.id === 'features') {
      return (
        <div
          key="features"
          data-comment-zone="Khối: Phạm vi Chức năng V1/V2"
          className={`${CARD_CLS} overflow-hidden`}
        >
          <div className="flex items-center justify-between px-5 py-3 bg-[#FAFBFD] border-b border-slate-100">
            <div className="flex items-center gap-2 font-semibold text-slate-800 text-sm">
              <Layers className="w-4 h-4 text-sky-500" />
              <span>{blockMeta.title}</span>
            </div>
            <CommentPin
              location={loc}
              moduleId="ideation"
              count={commentCount}
              onOpenComment={onOpenComment}
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAFBFD] border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 px-4 w-20 whitespace-nowrap">Mã</th>
                  <th className="py-2.5 px-4 min-w-[200px]">Tính năng</th>
                  <th className="py-2.5 px-4 min-w-[260px]">Tiêu chí đạt (AC)</th>
                  <th className="py-2.5 px-4 w-24 text-center whitespace-nowrap">Phiên bản</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {scope.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 px-4 text-center text-slate-400">
                      Chưa có danh sách chức năng.
                    </td>
                  </tr>
                ) : (
                  scope.map((f) => (
                    <tr key={f.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-semibold text-sky-700 whitespace-nowrap">{f.id}</td>
                      <td className="py-3 px-4 font-medium text-slate-800">{f.name}</td>
                      <td className="py-3 px-4 text-slate-500">{f.ac || 'Theo phạm vi V1'}</td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                            /^v1(\.0)?$/i.test(String(f.ver || '').trim())
                              ? 'bg-sky-50 text-sky-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {f.ver}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    if (blockMeta.id === 'arch') {
      return (
        <div
          key="arch"
          data-comment-zone="Khối: Kiến trúc & Dữ liệu"
          className={`${CARD_CLS} overflow-hidden`}
        >
          <div className="flex items-center justify-between px-5 py-3 bg-[#FAFBFD] border-b border-slate-100">
            <div className="flex items-center gap-2 font-semibold text-slate-800 text-sm">
              <Database className="w-4 h-4 text-sky-500" />
              <span>{blockMeta.title} ({project.archStack || 'Web + API + DB'})</span>
            </div>
            <CommentPin
              location={loc}
              moduleId="ideation"
              count={commentCount}
              onOpenComment={onOpenComment}
            />
          </div>
          <div className="p-5 space-y-4">
            <div className="flex flex-wrap gap-2">
              {archCore.map((item, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-medium"
                >
                  <Cpu className="w-3.5 h-3.5 text-sky-500" />
                  {item}
                </span>
              ))}
            </div>
            {erd.length > 0 && (
              <div className="pt-3 border-t border-slate-100">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                  Cụm bảng dữ liệu chính
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {erd.map((e, i) => (
                    <div key={i} className="rounded-xl bg-[#FAFBFD] border border-slate-200/70 px-3.5 py-2.5">
                      <div className="text-xs font-semibold text-slate-800 font-mono">{e.head}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5 font-mono space-y-0.5">
                        {renderSafeLines(e.body)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      );
    }

    return (
      <div
        key="risks"
        data-comment-zone="Khối: Rủi ro & Điểm cần chốt"
        className={`${CARD_CLS} overflow-hidden`}
      >
        <div className="flex items-center justify-between px-5 py-3 bg-[#FAFBFD] border-b border-slate-100">
          <div className="flex items-center gap-2 font-semibold text-slate-800 text-sm">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <span>{blockMeta.title}</span>
          </div>
          <CommentPin
            location={loc}
            moduleId="ideation"
            count={commentCount}
            onOpenComment={onOpenComment}
          />
        </div>
        <div className="p-5">
          <ul className="space-y-2.5 text-xs text-slate-600 leading-relaxed">
            <li className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 shrink-0" />
              <span>
                <strong className="text-slate-800">Mốc bàn giao V1:</strong> {project.deadline || 'Chưa chốt'} (Đầu mối:{' '}
                <strong className="text-sky-700">{project.techLead}</strong> &{' '}
                <strong className="text-sky-700">{project.deptLead}</strong>).
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 shrink-0" />
              <span>
                <strong className="text-slate-800">Phạm vi V1:</strong> Các tính năng V2 không chặn bàn giao V1; phát sinh ngoài phạm vi đi qua Change Request.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 shrink-0" />
              <span>
                <strong className="text-slate-800">Phối hợp UAT:</strong> {project.dept} xác nhận trong 2 ngày và hoàn tất kiểm thử trong 3 ngày sau khi nhận bản Staging.
              </span>
            </li>
          </ul>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Compact Single-Row Header */}
      <div
        data-comment-zone="Ý tưởng & Trình bày"
        className={`${CARD_CLS} px-5 py-3.5 flex flex-wrap items-center justify-between gap-3`}
      >
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <h2 className="text-base font-bold text-slate-800 tracking-tight">
            Ý tưởng & Trình bày
          </h2>
          <InfoTip text="Tùy biến góc nhìn trình bày theo từng đối tượng, cập nhật tài liệu ý tưởng gốc và tổng hợp góp ý trước khi chuyển sang giai đoạn Thiết kế." />
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[11px] font-medium">
            v{idea.version}
          </span>
          {idea.approved ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-medium">
              <CheckCircle2 className="w-3 h-3" />
              Đã chốt
            </span>
          ) : (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[11px] font-medium">
              Đang lấy góp ý
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleOpenIngestModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-medium text-xs transition-colors cursor-pointer"
          >
            <FileUp className="w-3.5 h-3.5" />
            <span>Nạp File Ý tưởng</span>
          </button>
          <button
            type="button"
            onClick={() => setShowFeedbackModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/80 text-xs font-medium transition-colors cursor-pointer"
          >
            <MessageSquarePlus className="w-3.5 h-3.5 text-sky-500" />
            <span>Gửi góp ý</span>
          </button>
          <button
            type="button"
            onClick={handleApproveIdea}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs transition-colors cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Chốt Ý tưởng</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {[
          { idx: 0, label: `Bản trình bày (v${idea.version})`, icon: Presentation },
          { idx: 1, label: 'Tài liệu gốc', icon: FileText },
          { idx: 2, label: `Góp ý (${idea.feedbacks.length})`, icon: MessageSquarePlus },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.idx;
          return (
            <button
              key={tab.idx}
              type="button"
              onClick={() => setActiveTab(tab.idx)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                active
                  ? 'bg-sky-50 text-sky-700 border-transparent'
                  : 'bg-white text-slate-600 border-slate-200/70 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 0: Presentation Canvas */}
      {activeTab === 0 && (
        <div className="space-y-4">
          {/* Sleek Single-Line Preset + Block Toggle Toolbar (Hidden in Business-Friendly Mode for dept) */}
          {role !== 'dept' && (
            <div
              data-comment-zone="Thanh tùy biến bản trình bày"
              className={`${CARD_CLS} px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5`}
            >
              <div className="flex flex-wrap items-center gap-1.5">
                {PRESETS.map((preset) => {
                  const Icon = preset.icon;
                  const isActive = idea.preset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-sky-500 text-white'
                          : 'bg-[#FAFBFD] text-slate-600 hover:bg-sky-50 hover:text-sky-700'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{preset.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="hidden xl:block w-px h-5 bg-slate-200/80" />

              <div className="flex flex-wrap items-center gap-1.5">
                {BLOCK_CATALOG.map((blk) => {
                  const isOn = idea.activeBlocks.includes(blk.id);
                  return (
                    <button
                      key={blk.id}
                      type="button"
                      onClick={() => handleToggleBlock(blk.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                        isOn
                          ? 'bg-sky-50 text-sky-700'
                          : 'bg-slate-50 text-slate-400 hover:text-slate-600'
                      }`}
                    >
                      {isOn ? (
                        <Eye className="w-3 h-3 text-sky-500" />
                      ) : (
                        <EyeOff className="w-3 h-3 text-slate-300" />
                      )}
                      <span>{blk.label}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={handleResetDefaultBlocks}
                  title="Khôi phục cấu hình mặc định"
                  className="inline-flex items-center justify-center w-7 h-7 rounded-full text-slate-400 hover:text-sky-600 hover:bg-sky-50 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Active Blocks */}
          {idea.activeBlocks.length === 0 ? (
            <div className={`${CARD_CLS} p-10 text-center space-y-3`}>
              <p className="text-xs text-slate-500">Chưa chọn khối nội dung nào để hiển thị.</p>
              <button
                type="button"
                onClick={handleResetDefaultBlocks}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 text-sky-700 text-xs font-medium hover:bg-sky-100/80 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Hiển thị cấu hình mặc định
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {BLOCK_CATALOG.filter((b) => idea.activeBlocks.includes(b.id)).map((b) => renderBlock(b))}
            </div>
          )}
        </div>
      )}

      {/* TAB 1: Raw Idea Editor */}
      {activeTab === 1 && (
        <form
          onSubmit={handleRebuildFromIdea}
          data-comment-zone="Tài liệu Ý tưởng gốc"
          className={`${CARD_CLS} p-5 space-y-4`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Tài liệu Ý tưởng gốc (v{idea.version})
              </h3>
              <InfoTip text="Cập nhật mô tả bài toán hoặc ghi chú họp để đồng bộ lại bản trình bày và lưu phiên bản mới." />
            </div>
            <span className="text-[11px] font-medium text-slate-400">
              {rawIdeaText.length} ký tự
            </span>
          </div>

          <textarea
            rows={7}
            value={rawIdeaText}
            onChange={(e) => setRawIdeaText(e.target.value)}
            placeholder="Nhập mô tả bài toán, giải pháp đề xuất và kết quả mong đợi..."
            className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-4 py-3 text-sm text-slate-700 focus:outline-none focus:border-sky-400 focus:bg-white transition-colors leading-relaxed"
          />

          <div className="flex items-center justify-end gap-3">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-medium transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Lưu phiên bản v{Math.floor(idea.version || 1) + 1}</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: Feedback & Synthesis */}
      {activeTab === 2 && (
        <div className="space-y-4">
          {/* Neutral Summary Card */}
          <div
            data-comment-zone="Tổng hợp góp ý Ý tưởng"
            className={`${CARD_CLS} p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3`}
          >
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-sky-50 flex items-center justify-center shrink-0">
                <MessageSquarePlus className="w-4 h-4 text-sky-600" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-800">Tóm tắt góp ý</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-medium">
                    {idea.feedbacks.length} ý kiến
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{idea.aiSummary}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowFeedbackModal(true)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-medium transition-colors cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Gửi góp ý</span>
            </button>
          </div>

          {/* Feedback List */}
          <div
            data-comment-zone="Danh sách góp ý Ý tưởng"
            className={`${CARD_CLS} divide-y divide-slate-100 overflow-hidden`}
          >
            {idea.feedbacks.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Chưa có góp ý nào cho bản trình bày này.
              </div>
            ) : (
              idea.feedbacks.map((fb, idx) => (
                <div key={idx} className="p-4 hover:bg-slate-50/60 transition-colors">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-semibold text-slate-800">{fb.author}</span>
                    <span className="text-[11px] text-slate-400">{fb.time}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{fb.text}</p>
                </div>
              ))
            )}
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
                <h3 className="text-sm font-semibold text-slate-800">Gửi góp ý cho bản trình bày</h3>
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
                className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-sky-400 focus:bg-white transition-colors leading-relaxed"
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
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-medium transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Gửi góp ý</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Floating Modal: Nạp File Ý tưởng (AI Phân tích & Tự dựng Bản Trình bày) */}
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
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-sky-50 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-sky-600" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">
                    Nạp File Ý tưởng (AI Phân tích & Trình bày)
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Tải file mô tả (.md, .txt) và ảnh giao diện mẫu để AI tự động trích xuất yêu cầu & dựng bản trình bày.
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

            {/* Modal Body */}
            <div className="p-6 space-y-5 overflow-y-auto">
              {/* Step 1: Upload .md / .txt file + Preview/Edit Textarea */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-700">
                    1. Tài liệu ý tưởng (.md, .txt) hoặc dán nội dung trực tiếp
                  </label>
                  <div className="flex items-center gap-2">
                    {ingestFileName && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 text-[11px] font-medium">
                        <FileText className="w-3 h-3" />
                        <span className="max-w-[180px] truncate">{ingestFileName}</span>
                        <button
                          type="button"
                          onClick={() => setIngestFileName('')}
                          className="ml-0.5 text-sky-500 hover:text-sky-700 cursor-pointer"
                          title="Bỏ tên file"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAFBFD] hover:bg-sky-50 text-slate-700 hover:text-sky-700 border border-slate-200/70 text-xs font-medium transition-colors cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-sky-500" />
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
                    '# Vấn đề hiện tại\nQuy trình đang xử lý thủ công bằng Excel, tốn nhiều thời gian tổng hợp...\n\n# Yêu cầu tính năng\n- Tự động đồng bộ dữ liệu theo thời gian thực\n- Phân quyền duyệt theo từng phòng ban\n- Xuất báo cáo tổng hợp chỉ với 1 chạm'
                  }
                  className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 py-2.5 text-xs text-slate-700 focus:outline-none focus:border-sky-400 focus:bg-white transition-colors leading-relaxed font-mono"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Mẹo: Dùng gạch đầu dòng (-, *, 1.) để AI tách từng yêu cầu nghiệp vụ chính xác nhất.</span>
                  <span>{ingestText.length} ký tự</span>
                </div>
              </div>

              {/* Step 2: Optional UI Mockup Image Upload */}
              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      2. Ảnh giao diện mẫu / UI Mockup (tùy chọn)
                    </label>
                    <p className="text-[11px] text-slate-400">
                      Nhúng trực tiếp vào khối Giao diện mẫu (Wireframe) trên bản trình bày.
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
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAFBFD] hover:bg-sky-50 text-slate-700 hover:text-sky-700 border border-slate-200/70 text-xs font-medium transition-colors cursor-pointer">
                      <ImageIcon className="w-3.5 h-3.5 text-sky-500" />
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
                        Sẵn sàng nhúng vào khối Wireframe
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

            {/* Modal Footer */}
            <div className="flex items-center justify-between gap-3 px-6 py-4 bg-[#FAFBFD] border-t border-slate-100 shrink-0">
              <span className="text-[11px] text-slate-400">
                Phiên bản mới sẽ được lưu là <strong className="text-slate-600">v{Math.floor(idea.version || 1) + 1}</strong>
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
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI Phân tích & Tự dựng Bản Trình bày</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
