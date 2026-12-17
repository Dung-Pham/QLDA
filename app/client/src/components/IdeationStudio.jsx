import React, { useState, useEffect } from 'react';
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
} from 'lucide-react';
import { InfoTip, CommentPin } from './ContextualComment';

const CARD_CLS =
  'bg-white border border-slate-200/70 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.03)]';

const PRESETS = [
  {
    id: 'executive',
    label: 'Ban Giám đốc',
    icon: TrendingUp,
    blocks: ['before_after', 'features', 'risks'],
  },
  {
    id: 'partner',
    label: 'Đối tác / KH',
    icon: Users,
    blocks: ['before_after', 'journey', 'wireframe', 'features'],
  },
  {
    id: 'tech',
    label: 'Kỹ thuật',
    icon: Cpu,
    blocks: ['journey', 'arch', 'risks'],
  },
  {
    id: 'uat',
    label: 'Nghiệm thu',
    icon: ClipboardCheck,
    blocks: ['features', 'wireframe', 'risks'],
  },
];

const BLOCK_CATALOG = [
  { id: 'before_after', label: 'Trước vs Sau', title: 'So sánh Trước vs Sau (ROI)', icon: TrendingUp },
  { id: 'journey', label: 'Hành trình', title: 'Hành trình sử dụng', icon: Compass },
  { id: 'wireframe', label: 'Giao diện mẫu', title: 'Giao diện mẫu (Wireframe)', icon: Layout },
  { id: 'features', label: 'Phạm vi V1/V2', title: 'Phạm vi Chức năng V1/V2', icon: Layers },
  { id: 'arch', label: 'Kiến trúc', title: 'Kiến trúc & Dữ liệu', icon: Database },
  { id: 'risks', label: 'Rủi ro & Chốt', title: 'Rủi ro & Điểm cần chốt', icon: ShieldAlert },
];

const VALID_BLOCK_IDS = BLOCK_CATALOG.map((b) => b.id);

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

  useEffect(() => {
    setRawIdeaText(getNormalizedIdea(project).rawIdea);
  }, [project?.code, project?.idea?.rawIdea]);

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
        activeBlocks: ['before_after', 'journey', 'wireframe', 'features'],
      },
    });
    onToast?.('Đã khôi phục cấu hình mặc định.');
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
            <CommentPin
              location={loc}
              moduleId="ideation"
              count={commentCount}
              onOpenComment={onOpenComment}
            />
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
                  Bản mẫu V1
                </span>
              </div>
              <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl bg-white border border-slate-200/70 p-4">
                  <div className="text-xs font-semibold text-slate-800 mb-2 pb-2 border-b border-slate-100">
                    {wireframe.leftTitle}
                  </div>
                  <div
                    className="text-xs text-slate-600 leading-relaxed space-y-1.5"
                    dangerouslySetInnerHTML={{ __html: wireframe.leftBody }}
                  />
                </div>
                <div className="rounded-xl bg-white border border-slate-200/70 p-4">
                  <div className="text-xs font-semibold text-slate-800 mb-2 pb-2 border-b border-slate-100">
                    {wireframe.rightTitle}
                  </div>
                  <div
                    className="text-xs text-slate-600 leading-relaxed space-y-1.5"
                    dangerouslySetInnerHTML={{ __html: wireframe.rightBody }}
                  />
                </div>
              </div>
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
                      <div
                        className="text-[11px] text-slate-500 mt-0.5 font-mono"
                        dangerouslySetInnerHTML={{ __html: e.body }}
                      />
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

        <div className="flex items-center gap-2 shrink-0">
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
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-medium text-xs transition-colors cursor-pointer"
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
          {/* Sleek Single-Line Preset + Block Toggle Toolbar */}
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
    </div>
  );
}
