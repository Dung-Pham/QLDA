import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Database,
  Download,
  FileCheck2,
  FileText,
  GitBranch,
  History,
  Layers,
  Layout,
  Lock,
  MapPin,
  MessageSquarePlus,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Quote,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Workflow,
  X,
} from 'lucide-react';
import { CommentPin, InfoTip } from './ContextualComment';

const STAGE_NAMES = [
  '1. Tiếp nhận',
  '2. Phân tích',
  '3. Kế hoạch',
  '4. Phát triển',
  '5. Kiểm thử UAT',
  '6. Nghiệm thu',
  '7. Cải tiến',
];

const ROLE_AUTHOR = {
  manager: 'Nguyễn Minh Tuấn',
  tech: 'Phạm Dũng',
  dept: 'Lê Thu Hà',
};

export function calcProjectProgress(project) {
  const items = project?.items || [];
  if (!items.length) return 0;
  const weights = {
    backlog: 0,
    doing: 0.4,
    review: 0.8,
    waiting: 0.6,
    blocked: 0.2,
    done: 1,
  };
  const sum = items.reduce((acc, it) => acc + (weights[it.status] ?? 0), 0);
  return Math.round((sum / items.length) * 100);
}

function getBadgeStyle(cls) {
  switch (cls) {
    case 'b-green':
    case 'ok':
    case 'success':
      return 'bg-emerald-50 text-emerald-700';
    case 'b-amber':
    case 'warn':
    case 'warning':
      return 'bg-amber-50 text-amber-700';
    case 'b-red':
    case 'danger':
    case 'error':
      return 'bg-rose-50 text-rose-700';
    case 'b-gray':
    case 'gray':
    case 'muted':
      return 'bg-slate-100 text-slate-600';
    case 'b-blue':
    case 'info':
    default:
      return 'bg-sky-50 text-sky-700';
  }
}

function formatDays(val) {
  if (typeof val === 'number') return `${val} ngày`;
  if (!val) return '0 ngày';
  return String(val);
}

function isV1Feature(ver) {
  const v = String(ver || '').trim().toUpperCase();
  return v === 'V1' || v === 'V1.0';
}

function getUatBadge(uat) {
  const u = String(uat || '').trim().toLowerCase();
  if (u === 'passed' || u === 'đạt' || (u.includes('đạt') && !u.includes('chưa'))) {
    return { text: 'Đạt UAT', cls: 'b-green' };
  }
  if (u === 'failed' || u.includes('chưa đạt') || u.includes('lỗi')) {
    return { text: 'Chưa đạt', cls: 'b-red' };
  }
  if (u === 'pending' || u.includes('chờ') || u.includes('đang kiểm')) {
    return { text: 'Chờ UAT', cls: 'b-amber' };
  }
  return { text: 'Chưa mở', cls: 'b-gray' };
}

function formatNow() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function ProjectCoreTabs({
  project,
  moduleId,
  role,
  currentUser,
  onPatchProject,
  onRunAi,
  onGoToTab,
  onOpenComment,
  onOpenReport,
  onToast,
}) {
  const [subTab, setSubTab] = useState(0);
  const [aiBusy, setAiBusy] = useState(false);

  // Overview -> Edit Project / Why modal
  const [editingOverview, setEditingOverview] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDeadline, setEditDeadline] = useState('');
  const [editProblem, setEditProblem] = useState('');
  const [editSolution, setEditSolution] = useState('');
  const [editGoal, setEditGoal] = useState('');

  // Overview -> Feature CRUD modal (mode: null | 'add' | 'edit')
  const [featureModal, setFeatureModal] = useState(null);
  const [featName, setFeatName] = useState('');
  const [featAc, setFeatAc] = useState('');
  const [featVer, setFeatVer] = useState('V1');

  // Design -> Docs modal & history modal
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState('Scope Document');
  const [docVer, setDocVer] = useState('v1.0');
  const [historyDoc, setHistoryDoc] = useState(null);

  // Design -> Wireframe edit modal
  const [wfModalOpen, setWfModalOpen] = useState(false);
  const [wfTitle, setWfTitle] = useState('');
  const [wfLeftTitle, setWfLeftTitle] = useState('');
  const [wfLeftBody, setWfLeftBody] = useState('');
  const [wfRightTitle, setWfRightTitle] = useState('');
  const [wfRightBody, setWfRightBody] = useState('');

  // Design -> Swimlane edit modal
  const [swimModalOpen, setSwimModalOpen] = useState(false);
  const [swimUserText, setSwimUserText] = useState('');
  const [swimSysText, setSwimSysText] = useState('');
  const [swimTechText, setSwimTechText] = useState('');

  // Design -> Architecture edit modal
  const [archModalOpen, setArchModalOpen] = useState(false);
  const [editArchStack, setEditArchStack] = useState('');
  const [editArchCoreText, setEditArchCoreText] = useState('');

  // Design -> ERD add/edit modal (null | { mode: 'add' } | { mode: 'edit', idx })
  const [erdModal, setErdModal] = useState(null);
  const [erdHead, setErdHead] = useState('');
  const [erdBody, setErdBody] = useState('');

  // Releases -> Release add/edit modal (null | { mode: 'add' } | { mode: 'edit', idx })
  const [releaseModal, setReleaseModal] = useState(null);
  const [relVer, setRelVer] = useState('');
  const [relDesc, setRelDesc] = useState('');
  const [relSt, setRelSt] = useState('Đang phát triển');

  // Releases -> CR add/edit modal (null | { mode: 'add' } | { mode: 'edit', id })
  const [crModal, setCrModal] = useState(null);
  const [crDesc, setCrDesc] = useState('');
  const [crImpact, setCrImpact] = useState('+3 ngày công');
  const [crTarget, setCrTarget] = useState('V2');
  const [crStatus, setCrStatus] = useState('');

  // Reports -> General comment modal
  const [commentModalOpen, setCommentModalOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentTag, setCommentTag] = useState('Góp ý');

  useEffect(() => {
    setSubTab(0);
    setHistoryDoc(null);
    setEditingOverview(false);
    setFeatureModal(null);
    setDocModalOpen(false);
    setWfModalOpen(false);
    setSwimModalOpen(false);
    setArchModalOpen(false);
    setErdModal(null);
    setReleaseModal(null);
    setCrModal(null);
    setCommentModalOpen(false);
  }, [moduleId, project?.code]);

  if (!project) return null;

  const actorName = currentUser?.name || ROLE_AUTHOR[role] || 'Thành viên';
  const isDept = role === 'dept';
  const progress = calcProjectProgress(project);
  const scope = project.scope || [];
  const items = project.items || [];
  const docs = project.docs || [];
  const releases = project.releases || [];
  const crs = project.crs || [];
  const comments = project.comments || [];
  const logs = project.logs || [];
  const report = project.report || { waitTech: '0 ngày', waitDept: '0 ngày', overdue: 0 };
  const why = project.why || { problem: '', solution: '', goal: '' };
  const swimlane = project.swimlane || { user: [], sys: [], tech: [] };
  const erd = project.erd || [];
  const archCore = Array.isArray(project.archCore)
    ? project.archCore
    : String(project.archCore || '')
        .split('+')
        .map((s) => s.trim())
        .filter(Boolean);

  const countAt = (location) => comments.filter((c) => c.location === location).length;

  const handleRunAi = async (agent) => {
    if (!onRunAi || aiBusy) return;
    setAiBusy(true);
    try {
      await onRunAi(agent);
    } finally {
      setAiBusy(false);
    }
  };

  const renderTabs = (tabs) => (
    <div className="mb-5 flex flex-wrap items-center gap-1.5 border-b border-slate-200/70 pb-1">
      {tabs.map((tab, idx) => {
        const active = subTab === idx;
        return (
          <button
            key={tab.label}
            type="button"
            onClick={() => setSubTab(idx)}
            className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition cursor-pointer ${
              active
                ? 'bg-[#E0EEFF] text-[#2563EB]'
                : 'text-slate-500 hover:bg-white hover:text-slate-800'
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                  active ? 'bg-white/90 text-[#2563EB]' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  // =========================================================================
  // MODULE 1: OVERVIEW (1. Tổng quan & Chức năng)
  // =========================================================================
  if (moduleId === 'overview') {
    const v1Features = scope.filter((f) => isV1Feature(f.ver));
    const passedV1 = v1Features.filter((f) => getUatBadge(f.uat).cls === 'b-green').length;
    const waitingItems = items.filter((i) => i.status === 'waiting');
    const blockedItems = items.filter((i) => i.status === 'blocked');

    const nextGate = project.signedOff
      ? 'Đã hoàn tất bàn giao V1. Sẵn sàng cho V1.1 / V2.'
      : project.stageIdx <= 2
      ? `Chuyển Bước 3: Xác nhận Tài liệu Scope & UI (${project.uiApproved ? 'UI Đạt' : 'Chưa duyệt UI'}).`
      : `Chuyển Bước 6: Đạt ${passedV1}/${v1Features.length} tiêu chí AC V1 & 0 lỗi nghiêm trọng.`;

    const openEditOverview = () => {
      setEditName(project.name || '');
      setEditDeadline(project.deadline || '');
      setEditProblem(why.problem || '');
      setEditSolution(why.solution || '');
      setEditGoal(why.goal || '');
      setEditingOverview(true);
    };

    const handleSaveOverview = (e) => {
      e.preventDefault();
      if (!editName.trim()) {
        onToast?.('Tên dự án không được để trống', 'warn');
        return;
      }
      onPatchProject(
        {
          name: editName.trim(),
          deadline: editDeadline.trim() || project.deadline,
          why: {
            problem: editProblem.trim(),
            solution: editSolution.trim(),
            goal: editGoal.trim(),
          },
        },
        `${actorName} cập nhật thông tin tổng quan & Bài toán/Mục đích dự án ${project.code}.`
      );
      setEditingOverview(false);
      onToast?.('Đã lưu thông tin dự án');
    };

    const openAddFeature = () => {
      setFeatName('');
      setFeatAc('');
      setFeatVer('V1');
      setFeatureModal({ mode: 'add', id: null });
    };

    const openEditFeature = (f) => {
      setFeatName(f.name || '');
      setFeatAc(f.ac || '');
      setFeatVer(f.ver || 'V1');
      setFeatureModal({ mode: 'edit', id: f.id });
    };

    const handleSaveFeature = (e) => {
      e.preventDefault();
      if (!featName.trim()) {
        onToast?.('Vui lòng nhập tên chức năng', 'warn');
        return;
      }
      if (featureModal?.mode === 'add') {
        const maxNum = scope.reduce((max, f) => {
          const m = String(f.id || '').match(/(\d+)/);
          return m ? Math.max(max, Number(m[1])) : max;
        }, 0);
        const newId = `F-${String(maxNum + 1).padStart(2, '0')}`;
        const newFeat = {
          id: newId,
          name: featName.trim(),
          ac: featAc.trim() || 'Đáp ứng đúng quy trình nghiệp vụ đã thống nhất.',
          ver: featVer,
          uat: 'none',
        };
        onPatchProject(
          { scope: [...scope, newFeat] },
          `${actorName} thêm chức năng ${newId}: "${newFeat.name}" (${featVer}).`
        );
        onToast?.(`Đã thêm chức năng ${newId}`);
      } else if (featureModal?.mode === 'edit') {
        const updated = scope.map((f) =>
          f.id === featureModal.id
            ? {
                ...f,
                name: featName.trim(),
                ac: featAc.trim() || f.ac,
                ver: featVer,
              }
            : f
        );
        onPatchProject(
          { scope: updated },
          `${actorName} cập nhật chức năng ${featureModal.id}: "${featName.trim()}" (${featVer}).`
        );
        onToast?.(`Đã cập nhật ${featureModal.id}`);
      }
      setFeatureModal(null);
    };

    const handleDeleteFeature = (f) => {
      const updated = scope.filter((item) => item.id !== f.id);
      onPatchProject(
        { scope: updated },
        `${actorName} xóa chức năng ${f.id} ("${f.name}") khỏi phạm vi.`
      );
      onToast?.(`Đã xóa chức năng ${f.id}`);
    };

    const handleToggleTemplate = () => {
      if (isDept) {
        onToast?.('Chỉ Ban quản lý hoặc Phòng Công nghệ được đổi mẫu dự án', 'warn');
        return;
      }
      const nextTpl = project.template === 'quick' ? 'standard' : 'quick';
      onPatchProject(
        { template: nextTpl },
        `${actorName} chuyển ${project.code} sang ${nextTpl === 'quick' ? 'Mẫu Nhanh' : 'Mẫu Chuẩn'}.`
      );
      onToast?.(`Đã chuyển sang ${nextTpl === 'quick' ? 'Mẫu Nhanh' : 'Mẫu Chuẩn'}`);
    };

    const handleToggleOnHold = () => {
      if (isDept) {
        onToast?.('Chỉ Ban quản lý hoặc Phòng Công nghệ được tạm dừng dự án', 'warn');
        return;
      }
      const nextHold = !project.onHold;
      onPatchProject(
        { onHold: nextHold },
        `${actorName} ${nextHold ? 'tạm dừng dự án & đóng băng SLA' : 'tiếp tục vận hành dự án'}.`
      );
      onToast?.(nextHold ? 'Đã tạm dừng & đóng băng SLA' : 'Đã tiếp tục dự án');
    };

    return (
      <div className="space-y-4">
        {/* Clean Single-Row Header */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700 whitespace-nowrap">
              {project.code}
            </span>
            <h2 className="text-lg font-semibold tracking-tight text-slate-800 truncate">{project.name}</h2>
            <span
              className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${getBadgeStyle(
                project.onHold ? 'b-gray' : project.statusClass
              )}`}
            >
              {project.onHold ? 'Tạm dừng' : project.status}
            </span>
            <span className="hidden md:inline text-xs text-slate-400 truncate">
              • {project.dept} • Hạn V1: <span className="font-medium text-slate-600">{project.deadline}</span>
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <InfoTip text="AI BA tự động phân tích yêu cầu để đề xuất bổ sung danh sách chức năng và tiêu chí nghiệm thu (AC)." />
            <button
              type="button"
              disabled={aiBusy}
              onClick={() => handleRunAi('ba')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 px-3.5 py-2 text-xs font-medium text-sky-700 transition disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {aiBusy ? 'Đang phân tích...' : 'AI BA: Gợi ý'}
            </button>
          </div>
        </div>

        {/* Horizontal Sub-tabs */}
        {renderTabs([
          { label: 'Bài toán & Mục đích' },
          { label: 'Danh sách Chức năng', count: scope.length },
          { label: 'Điểm nghẽn & SLA', count: waitingItems.length + blockedItems.length },
        ])}

        {/* Tab 0: Bài toán & Mục đích */}
        {subTab === 0 && (
          <div data-comment-zone="Bài toán & Mục đích" className="space-y-4">
            {/* 7-Stage Stepper */}
            <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
                <span className="font-medium">Tiến trình 7 giai đoạn</span>
                <span className="rounded-full bg-sky-50 px-2.5 py-0.5 font-medium text-sky-700">
                  Bước {project.stageIdx}/7
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                {STAGE_NAMES.map((label, idx) => {
                  const stepNum = idx + 1;
                  const isDone = stepNum < project.stageIdx;
                  const isCurrent = stepNum === project.stageIdx;
                  return (
                    <div
                      key={label}
                      className={`flex items-center justify-center rounded-xl px-2.5 py-2 text-center text-xs font-medium transition ${
                        isDone
                          ? 'bg-emerald-50 text-emerald-700'
                          : isCurrent
                          ? 'bg-sky-50 text-sky-700'
                          : 'bg-slate-50 text-slate-400'
                      }`}
                    >
                      {isDone && <CheckCircle2 className="mr-1 h-3.5 w-3.5 shrink-0" />}
                      <span className="truncate">{label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Next Gate Neutral Card */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-white px-5 py-3.5 text-xs text-slate-600 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 font-medium text-amber-700">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Next Gate
                </span>
                <span className="text-slate-700">{nextGate}</span>
              </div>
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${getBadgeStyle(
                  project.onHold ? 'b-gray' : project.waitingClass
                )}`}
              >
                <Clock className="h-3 w-3" />
                {project.onHold ? 'Đóng băng SLA' : project.waiting}
              </span>
            </div>

            {/* Why / What / Goal Header + Edit Button */}
            <div className="flex items-center justify-between">
              <div className="flex items-center text-sm font-semibold text-slate-800">
                <span>Bài toán & Mục tiêu dự án</span>
                <InfoTip text="Thống nhất rõ Vấn đề (Why), Giải pháp (What) và Kết quả kỳ vọng (Goal) giữa Phòng ban và Công nghệ." />
              </div>
              <button
                type="button"
                onClick={openEditOverview}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/70 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
                Chỉnh sửa dự án
              </button>
            </div>

            {/* 3-card Why / What / Goal Grid */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <span className="inline-flex rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-medium text-rose-700 mb-2.5">
                  Vấn đề (Why)
                </span>
                <p className="text-sm leading-relaxed text-slate-600">{why.problem}</p>
              </div>
              <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <span className="inline-flex rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-medium text-sky-700 mb-2.5">
                  Giải pháp (What)
                </span>
                <p className="text-sm leading-relaxed text-slate-600">{why.solution}</p>
              </div>
              <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 mb-2.5">
                  Kỳ vọng (Goal)
                </span>
                <p className="text-sm leading-relaxed text-slate-600">{why.goal}</p>
              </div>
            </div>

            {/* Control Bar */}
            <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                <span className="text-sm font-semibold text-slate-800">Thông tin đầu mối & Chế độ</span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleTemplate}
                    disabled={isDept}
                    className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-200/70 px-3 py-1.5 text-xs font-medium transition ${
                      isDept
                        ? 'bg-slate-50 text-slate-400 cursor-not-allowed'
                        : 'bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer'
                    }`}
                  >
                    {isDept ? <Lock className="h-3.5 w-3.5" /> : <Layers className="h-3.5 w-3.5" />}
                    {project.template === 'quick' ? 'Chuyển Mẫu Chuẩn' : 'Chuyển Mẫu Nhanh'}
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleOnHold}
                    disabled={isDept}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                      isDept
                        ? 'border border-slate-200/70 bg-slate-50 text-slate-400 cursor-not-allowed'
                        : project.onHold
                        ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer'
                        : 'bg-amber-50 text-amber-700 hover:bg-amber-100 cursor-pointer'
                    }`}
                  >
                    {project.onHold ? (
                      <>
                        <PlayCircle className="h-3.5 w-3.5" />
                        Tiếp tục dự án
                      </>
                    ) : (
                      <>
                        <PauseCircle className="h-3.5 w-3.5" />
                        Tạm dừng SLA
                      </>
                    )}
                  </button>
                </div>
              </div>
              <div className="mt-3.5 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-500">
                <span>
                  Chủ trì: <strong className="font-medium text-slate-700">{project.dept}</strong>
                </span>
                <span>
                  Đầu mối CN: <strong className="font-medium text-sky-700">{project.techLead}</strong>
                </span>
                <span>
                  Đầu mối PB: <strong className="font-medium text-slate-700">{project.deptLead}</strong>
                </span>
                <span>
                  Phiên bản: <strong className="font-medium text-slate-700">{project.version}</strong>
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Tab 1: Danh sách Chức năng (Full CRUD + CommentPin) */}
        {subTab === 1 && (
          <div
            data-comment-zone="Danh sách Chức năng"
            className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm font-semibold text-slate-800 truncate">Danh sách Chức năng & AC</span>
                <InfoTip text="Mỗi chức năng liên kết trực tiếp với đầu việc trên Gantt và kịch bản nghiệm thu UAT." />
                <span className="hidden sm:inline text-xs text-slate-400">
                  ({v1Features.length} V1 • {scope.length - v1Features.length} V1.1/V2)
                </span>
              </div>
              <button
                type="button"
                onClick={openAddFeature}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 px-3.5 py-1.5 text-xs font-medium text-white transition cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm chức năng
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-[#FAFBFD] text-xs font-medium text-slate-500">
                  <tr>
                    <th className="w-16 px-3 py-3 whitespace-nowrap">Mã</th>
                    <th className="px-3 py-3">Chức năng & AC</th>
                    <th className="w-20 px-3 py-3 whitespace-nowrap">Bản</th>
                    <th className="w-20 px-3 py-3 whitespace-nowrap">Việc</th>
                    <th className="w-32 px-4 py-3 whitespace-nowrap">Trạng thái</th>
                    <th className="w-28 px-4 py-3 text-right whitespace-nowrap">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {scope.map((f) => {
                    const linked = items.filter((it) => it.feature === f.id);
                    const doneCnt = linked.filter((it) => it.status === 'done').length;
                    const uatBadge = getUatBadge(f.uat);
                    const loc = `Tổng quan › Chức năng ${f.id}`;

                    return (
                      <tr key={f.id} className="transition hover:bg-[#F7FAFE]">
                        <td className="w-16 px-3 py-3.5 font-semibold text-sky-600 whitespace-nowrap">{f.id}</td>
                        <td className="px-3 py-3.5">
                          <div className="font-medium text-slate-800">{f.name}</div>
                          <div className="mt-0.5 text-xs text-slate-400">
                            AC: {f.ac || 'Theo tài liệu phạm vi'}
                          </div>
                        </td>
                        <td className="w-24 px-4 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${getBadgeStyle(
                              isV1Feature(f.ver) ? 'b-blue' : 'b-gray'
                            )}`}
                          >
                            {f.ver}
                          </span>
                        </td>
                        <td className="w-24 px-4 py-3.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onGoToTab?.('schedule')}
                            className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-700 hover:bg-sky-100 transition cursor-pointer"
                          >
                            {doneCnt}/{linked.length}
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        </td>
                        <td className="w-32 px-4 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${getBadgeStyle(
                              uatBadge.cls
                            )}`}
                          >
                            {uatBadge.text}
                          </span>
                        </td>
                        <td className="w-28 px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <CommentPin
                              location={loc}
                              moduleId="overview"
                              count={countAt(loc)}
                              onOpenComment={onOpenComment}
                            />
                            <button
                              type="button"
                              onClick={() => openEditFeature(f)}
                              title="Chỉnh sửa chức năng"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-sky-50 hover:text-sky-700 transition cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteFeature(f)}
                              title="Xóa chức năng"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 2: Điểm nghẽn & Chờ SLA */}
        {subTab === 2 && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <div className="text-xs font-medium text-slate-500">Chờ Công nghệ</div>
                <div className="mt-1.5 text-2xl font-semibold text-sky-600">{formatDays(report.waitTech)}</div>
              </div>
              <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <div className="text-xs font-medium text-slate-500">Chờ Phòng ban</div>
                <div className="mt-1.5 text-2xl font-semibold text-amber-600">{formatDays(report.waitDept)}</div>
              </div>
              <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <div className="text-xs font-medium text-slate-500">Đầu việc chờ / chặn</div>
                <div className="mt-1.5 text-2xl font-semibold text-rose-600">
                  {waitingItems.length + blockedItems.length}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <div className="text-xs font-medium text-slate-500">Tiến độ</div>
                <div className="mt-1.5 text-2xl font-semibold text-emerald-600">{progress}%</div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${progress}%` }} />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-800">Đầu việc đang chờ / bị chặn</span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${getBadgeStyle(project.waitingClass)}`}>
                  {project.onHold ? 'Đóng băng SLA' : project.waiting}
                </span>
              </div>
              {waitingItems.length + blockedItems.length === 0 ? (
                <p className="text-xs text-slate-400 py-3">Không có đầu việc nào bị nghẽn.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {[...waitingItems, ...blockedItems].map((it) => (
                    <div key={it.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="text-sm">
                        <span className="font-semibold text-sky-600">{it.id}</span>{' '}
                        <span className="text-slate-700">{it.title}</span>
                        <span className="ml-2 text-xs text-slate-400">• {it.assignee}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onGoToTab?.('schedule')}
                        className="inline-flex items-center gap-1 rounded-xl bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-700 hover:bg-sky-100 cursor-pointer"
                      >
                        Xử lý <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Edit Overview Modal */}
        {editingOverview && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/20 p-4 backdrop-blur-[2px]"
            onClick={() => setEditingOverview(false)}
          >
            <form
              onSubmit={handleSaveOverview}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl border border-slate-200/80 bg-white shadow-xl overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-slate-100 bg-[#F4F8FC] px-5 py-4">
                <h3 className="text-sm font-semibold text-slate-800">Chỉnh sửa Tổng quan & Mục tiêu</h3>
                <button
                  type="button"
                  onClick={() => setEditingOverview(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="p-5 space-y-3.5 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-medium text-slate-500">Tên dự án</label>
                    <input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full rounded-xl border border-slate-200/80 bg-[#FAFBFD] px-3 py-2 text-sm text-slate-700 focus:border-[#93C5FD] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">Hạn bàn giao V1</label>
                    <input
                      value={editDeadline}
                      onChange={(e) => setEditDeadline(e.target.value)}
                      className="w-full rounded-xl border border-slate-200/80 bg-[#FAFBFD] px-3 py-2 text-sm text-slate-700 focus:border-[#93C5FD] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Vấn đề đang gặp (Why)</label>
                  <textarea
                    rows={2}
                    value={editProblem}
                    onChange={(e) => setEditProblem(e.target.value)}
                    className="w-full rounded-xl border border-slate-200/80 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-[#93C5FD] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Giải pháp xây dựng (What)</label>
                  <textarea
                    rows={2}
                    value={editSolution}
                    onChange={(e) => setEditSolution(e.target.value)}
                    className="w-full rounded-xl border border-slate-200/80 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-[#93C5FD] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Kết quả kỳ vọng (Goal)</label>
                  <textarea
                    rows={2}
                    value={editGoal}
                    onChange={(e) => setEditGoal(e.target.value)}
                    className="w-full rounded-xl border border-slate-200/80 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-[#93C5FD] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 bg-[#FAFBFD] px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => setEditingOverview(false)}
                  className="rounded-xl border border-slate-200/70 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-sky-500 hover:bg-sky-600 px-4 py-2 text-xs font-medium text-white transition cursor-pointer"
                >
                  Lưu thay đổi
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Feature Add/Edit Modal */}
        {featureModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/20 p-4 backdrop-blur-[2px]"
            onClick={() => setFeatureModal(null)}
          >
            <form
              onSubmit={handleSaveFeature}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-slate-200/70 bg-white shadow-xl overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-slate-100 bg-[#FAFBFD] px-5 py-4">
                <h3 className="text-sm font-semibold text-slate-800">
                  {featureModal.mode === 'add' ? 'Thêm chức năng mới' : `Chỉnh sửa ${featureModal.id}`}
                </h3>
                <button
                  type="button"
                  onClick={() => setFeatureModal(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="p-5 space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Tên chức năng</label>
                  <input
                    value={featName}
                    onChange={(e) => setFeatName(e.target.value)}
                    placeholder="VD: Xuất báo cáo hợp đồng ra Excel"
                    autoFocus
                    className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-sm text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Tiêu chí nghiệm thu (AC)</label>
                  <textarea
                    rows={3}
                    value={featAc}
                    onChange={(e) => setFeatAc(e.target.value)}
                    placeholder="VD: Tải được file .xlsx đầy đủ cột mã, ngày ký, trạng thái trong < 3 giây."
                    className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Phiên bản</label>
                  <select
                    value={featVer}
                    onChange={(e) => setFeatVer(e.target.value)}
                    className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-sm text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                  >
                    <option value="V1">V1</option>
                    <option value="V1.1">V1.1</option>
                    <option value="V2">V2</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 bg-[#FAFBFD] px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => setFeatureModal(null)}
                  className="rounded-xl border border-slate-200/70 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-sky-500 hover:bg-sky-600 px-4 py-2 text-xs font-medium text-white transition cursor-pointer"
                >
                  {featureModal.mode === 'add' ? 'Thêm mới' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // MODULE 2: DESIGN (2. Phân tích, Sơ đồ & Kiến trúc)
  // =========================================================================
  if (moduleId === 'design') {
    const wf = project.wireframe || {
      title: `Phác thảo giao diện ${project.name}`,
      leftTitle: '1. Đầu vào người dùng',
      leftBody: 'Form nhập liệu & tải file nghiệp vụ',
      rightTitle: '2. Kết quả xử lý',
      rightBody: 'Bảng dữ liệu & báo cáo theo phân quyền',
    };

    const handleApproveUI = () => {
      onPatchProject(
        { uiApproved: true },
        `${actorName} duyệt Giao diện mẫu (Wireframe V1) của ${project.code}.`
      );
      onToast?.('Đã duyệt Giao diện mẫu');
    };

    const handleApproveSwimlane = () => {
      onPatchProject(
        { swimlaneApproved: true },
        `${actorName} xác nhận Sơ đồ Swimlane nghiệp vụ của ${project.code}.`
      );
      onToast?.('Đã xác nhận luồng nghiệp vụ');
    };

    const handleAddDoc = (e) => {
      e.preventDefault();
      const title = docTitle.trim();
      if (!title) {
        onToast?.('Vui lòng nhập tên tài liệu', 'warn');
        return;
      }
      const ver = docVer.trim() || 'v1.0';
      const newDoc = {
        title,
        type: docType,
        ver,
        approver: project.deptLead,
        status: 'Chờ xác nhận',
        cls: 'b-amber',
        pending: true,
      };
      onPatchProject(
        { docs: [newDoc, ...docs] },
        `${actorName} tải lên tài liệu "${title}" (${ver}).`
      );
      setDocTitle('');
      setDocVer('v1.0');
      setDocModalOpen(false);
      onToast?.(`Đã tải lên "${title}"`);
    };

    const handleApproveDoc = (idx) => {
      const updated = docs.map((d, i) =>
        i === idx
          ? { ...d, pending: false, status: `Đã xác nhận (${formatNow()})`, cls: 'b-green' }
          : d
      );
      onPatchProject(
        { docs: updated },
        `${actorName} xác nhận tài liệu "${docs[idx].title}" (${docs[idx].ver}).`
      );
      onToast?.(`Đã xác nhận "${docs[idx].title}"`);
    };

    const handleRejectDoc = (idx) => {
      const updated = docs.map((d, i) =>
        i === idx ? { ...d, pending: true, status: 'Yêu cầu chỉnh sửa', cls: 'b-red' } : d
      );
      onPatchProject(
        { docs: updated },
        `${actorName} yêu cầu chỉnh sửa tài liệu "${docs[idx].title}".`
      );
      onToast?.(`Đã yêu cầu chỉnh sửa "${docs[idx].title}"`);
    };

    const handleDeleteDoc = (idx) => {
      const target = docs[idx];
      if (!target) return;
      const updated = docs.filter((_, i) => i !== idx);
      onPatchProject(
        { docs: updated },
        `${actorName} xóa tài liệu "${target.title}" (${target.ver}).`
      );
      onToast?.(`Đã xóa tài liệu "${target.title}"`);
    };

    const openEditWireframe = () => {
      setWfTitle(wf.title || '');
      setWfLeftTitle(wf.leftTitle || '');
      setWfLeftBody(wf.leftBody || '');
      setWfRightTitle(wf.rightTitle || '');
      setWfRightBody(wf.rightBody || '');
      setWfModalOpen(true);
    };

    const handleSaveWireframe = (e) => {
      e.preventDefault();
      if (!wfTitle.trim()) {
        onToast?.('Vui lòng nhập tiêu đề giao diện mẫu', 'warn');
        return;
      }
      onPatchProject(
        {
          wireframe: {
            title: wfTitle.trim(),
            leftTitle: wfLeftTitle.trim() || '1. Đầu vào người dùng',
            leftBody: wfLeftBody.trim(),
            rightTitle: wfRightTitle.trim() || '2. Kết quả xử lý',
            rightBody: wfRightBody.trim(),
          },
        },
        `${actorName} cập nhật Giao diện mẫu (Wireframe) của ${project.code}.`
      );
      setWfModalOpen(false);
      onToast?.('Đã lưu Giao diện mẫu');
    };

    const openEditSwimlane = () => {
      setSwimUserText((swimlane.user || []).join('\n'));
      setSwimSysText((swimlane.sys || []).join('\n'));
      setSwimTechText((swimlane.tech || []).join('\n'));
      setSwimModalOpen(true);
    };

    const handleSaveSwimlane = (e) => {
      e.preventDefault();
      const parseLines = (txt) =>
        String(txt || '')
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);
      onPatchProject(
        {
          swimlane: {
            user: parseLines(swimUserText),
            sys: parseLines(swimSysText),
            tech: parseLines(swimTechText),
          },
        },
        `${actorName} cập nhật Sơ đồ Swimlane 3 bên của ${project.code}.`
      );
      setSwimModalOpen(false);
      onToast?.('Đã lưu Sơ đồ Swimlane');
    };

    const openEditArch = () => {
      setEditArchStack(project.archStack || '');
      setEditArchCoreText(archCore.join(', '));
      setArchModalOpen(true);
    };

    const handleSaveArch = (e) => {
      e.preventDefault();
      const parsedCore = String(editArchCoreText || '')
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      onPatchProject(
        {
          archStack: editArchStack.trim() || project.archStack,
          archCore: parsedCore,
        },
        `${actorName} cập nhật Kiến trúc hệ thống của ${project.code}.`
      );
      setArchModalOpen(false);
      onToast?.('Đã lưu Kiến trúc hệ thống');
    };

    const openAddErd = () => {
      setErdHead('');
      setErdBody('');
      setErdModal({ mode: 'add' });
    };

    const openEditErd = (entity, idx) => {
      setErdHead(entity.head || '');
      setErdBody(entity.body || '');
      setErdModal({ mode: 'edit', idx });
    };

    const handleSaveErd = (e) => {
      e.preventDefault();
      if (!erdHead.trim()) {
        onToast?.('Vui lòng nhập tên bảng ERD', 'warn');
        return;
      }
      const nextEntity = { head: erdHead.trim(), body: erdBody.trim() };
      if (erdModal?.mode === 'add') {
        onPatchProject(
          { erd: [...erd, nextEntity] },
          `${actorName} thêm bảng ERD "${nextEntity.head}" vào ${project.code}.`
        );
        onToast?.(`Đã thêm bảng ${nextEntity.head}`);
      } else if (erdModal?.mode === 'edit') {
        const updated = erd.map((item, i) => (i === erdModal.idx ? nextEntity : item));
        onPatchProject(
          { erd: updated },
          `${actorName} cập nhật bảng ERD "${nextEntity.head}" của ${project.code}.`
        );
        onToast?.(`Đã cập nhật bảng ${nextEntity.head}`);
      }
      setErdModal(null);
    };

    const handleDeleteErd = (idx) => {
      const target = erd[idx];
      if (!target) return;
      const updated = erd.filter((_, i) => i !== idx);
      onPatchProject(
        { erd: updated },
        `${actorName} xóa bảng ERD "${target.head}" khỏi ${project.code}.`
      );
      onToast?.(`Đã xóa bảng ${target.head}`);
    };

    const wfLoc = 'Thiết kế › Giao diện mẫu';
    const swimLoc = 'Thiết kế › Luồng nghiệp vụ';
    const archLoc = 'Thiết kế › Kiến trúc & ERD';

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-lg font-semibold tracking-tight text-slate-800 truncate">
              Phân tích, Sơ đồ & Kiến trúc
            </h2>
            <InfoTip text="Giao diện mẫu, sơ đồ phối hợp Swimlane 3 bên, kiến trúc 4 tầng, ERD và tài liệu chốt Scope." />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={aiBusy}
              onClick={() => handleRunAi('architect')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 px-3.5 py-2 text-xs font-medium text-sky-700 transition disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {aiBusy ? 'Đang tối ưu...' : 'AI Architect: Tối ưu ERD'}
            </button>
            {subTab === 3 && (
              <button
                type="button"
                onClick={() => setDocModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 px-3.5 py-2 text-xs font-medium text-white transition cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Tải tài liệu
              </button>
            )}
          </div>
        </div>

        {renderTabs([
          { label: 'Giao diện mẫu' },
          { label: 'Luồng Swimlane' },
          { label: 'Kiến trúc & ERD' },
          { label: 'Tài liệu Scope', count: docs.length },
        ])}

        {/* Tab 0: Wireframe */}
        {subTab === 0 && (
          <div
            data-comment-zone="Giao diện mẫu (Wireframe)"
            className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <Layout className="h-4 w-4 text-sky-600" />
                <span>{wf.title}</span>
              </div>
              <div className="flex items-center gap-2">
                <CommentPin
                  location={wfLoc}
                  moduleId="design"
                  count={countAt(wfLoc)}
                  onOpenComment={onOpenComment}
                />
                {!isDept && (
                  <button
                    type="button"
                    onClick={openEditWireframe}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/70 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Chỉnh sửa
                  </button>
                )}
                {project.uiApproved ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Đã duyệt UI
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleApproveUI}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 transition cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Duyệt Giao diện
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-dashed border-slate-200 bg-[#FAFBFD] p-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-slate-200/70 bg-white p-4">
                  <div className="mb-2 text-xs font-semibold text-sky-700">{wf.leftTitle}</div>
                  <div
                    className="text-sm leading-relaxed text-slate-600 [&_strong]:text-slate-800 [&_code]:rounded [&_code]:bg-slate-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-xs"
                    dangerouslySetInnerHTML={{ __html: wf.leftBody }}
                  />
                </div>
                <div className="rounded-xl border border-slate-200/70 bg-white p-4">
                  <div className="mb-2 text-xs font-semibold text-emerald-700">{wf.rightTitle}</div>
                  <div
                    className="text-sm leading-relaxed text-slate-600 [&_strong]:text-slate-800 [&_code]:rounded [&_code]:bg-slate-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-xs"
                    dangerouslySetInnerHTML={{ __html: wf.rightBody }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 1: Swimlane */}
        {subTab === 1 && (
          <div
            data-comment-zone="Sơ đồ Swimlane"
            className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <Workflow className="h-4 w-4 text-sky-600" />
                <span>Sơ đồ Swimlane 3 bên</span>
              </div>
              <div className="flex items-center gap-2">
                <CommentPin
                  location={swimLoc}
                  moduleId="design"
                  count={countAt(swimLoc)}
                  onOpenComment={onOpenComment}
                />
                {!isDept && (
                  <button
                    type="button"
                    onClick={openEditSwimlane}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/70 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Chỉnh sửa
                  </button>
                )}
                {project.swimlaneApproved ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Đã xác nhận
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleApproveSwimlane}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 transition cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Xác nhận luồng
                  </button>
                )}
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200/70 divide-y divide-slate-200/70">
              <div className="grid grid-cols-1 md:grid-cols-[180px_1fr]">
                <div className="flex flex-col justify-center bg-[#FAFBFD] p-4 border-b md:border-b-0 md:border-r border-slate-200/70">
                  <span className="text-xs font-semibold text-slate-800">1. {project.dept}</span>
                  <span className="text-[11px] text-slate-400">Người dùng cuối</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 bg-white p-4">
                  {(swimlane.user || []).map((step, i) => (
                    <React.Fragment key={i}>
                      <div className="max-w-[230px] rounded-xl border border-slate-200/70 bg-[#FAFBFD] p-3 text-xs leading-relaxed text-slate-700">
                        {step}
                      </div>
                      {i < (swimlane.user?.length || 0) - 1 && (
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-[180px_1fr]">
                <div className="flex flex-col justify-center bg-[#FAFBFD] p-4 border-b md:border-b-0 md:border-r border-slate-200/70">
                  <span className="text-xs font-semibold text-sky-700">2. Hệ thống & AI</span>
                  <span className="text-[11px] text-slate-400">Tự động xử lý</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 bg-white p-4">
                  {(swimlane.sys || []).map((step, i) => (
                    <React.Fragment key={i}>
                      <div className="max-w-[230px] rounded-xl border border-slate-200/70 bg-[#FAFBFD] p-3 text-xs leading-relaxed text-slate-700">
                        {step}
                      </div>
                      {i < (swimlane.sys?.length || 0) - 1 && (
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-[180px_1fr]">
                <div className="flex flex-col justify-center bg-[#FAFBFD] p-4 border-b md:border-b-0 md:border-r border-slate-200/70">
                  <span className="text-xs font-semibold text-slate-700">3. Phòng Công nghệ</span>
                  <span className="text-[11px] text-slate-400">Vận hành & Bảo mật</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 bg-white p-4">
                  {(swimlane.tech || []).map((step, i) => (
                    <React.Fragment key={i}>
                      <div className="max-w-[250px] rounded-xl border border-slate-200/70 bg-[#FAFBFD] p-3 text-xs leading-relaxed text-slate-600">
                        {step}
                      </div>
                      {i < (swimlane.tech?.length || 0) - 1 && (
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Architecture & ERD */}
        {subTab === 2 && (
          <div data-comment-zone="Kiến trúc & ERD" className="space-y-4">
            <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <Layers className="h-4 w-4 text-sky-600" />
                  <span>Kiến trúc Hệ thống 4 tầng</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-sky-50 px-3 py-0.5 text-xs font-medium text-sky-700">
                    {project.archStack}
                  </span>
                  <CommentPin
                    location={archLoc}
                    moduleId="design"
                    count={countAt(archLoc)}
                    onOpenComment={onOpenComment}
                  />
                  {!isDept && (
                    <button
                      type="button"
                      onClick={openEditArch}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/70 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Chỉnh sửa kiến trúc
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-4 py-3">
                  <span className="text-xs font-semibold text-slate-600">Tầng 1 • Giao diện & Truy cập</span>
                  <div className="flex flex-wrap gap-2">
                    <span className="rounded-lg border border-slate-200/70 bg-white px-2.5 py-1 text-xs text-slate-600">
                      Cổng {project.dept}
                    </span>
                    <span className="rounded-lg border border-slate-200/70 bg-white px-2.5 py-1 text-xs text-slate-600">
                      SSO / RBAC
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-4 py-3">
                  <span className="text-xs font-semibold text-sky-700">Tầng 2 • Nghiệp vụ lõi</span>
                  <div className="flex flex-wrap gap-2">
                    {archCore.map((c) => (
                      <span
                        key={c}
                        className="rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-700"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-4 py-3">
                  <span className="text-xs font-semibold text-slate-600">Tầng 3 • Xử lý nền & Tích hợp</span>
                  <div className="flex flex-wrap gap-2">
                    <span className="rounded-lg border border-slate-200/70 bg-white px-2.5 py-1 text-xs text-slate-600">
                      Queue Worker
                    </span>
                    <span className="rounded-lg border border-slate-200/70 bg-white px-2.5 py-1 text-xs text-slate-600">
                      Audit Log & SLA
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-4 py-3">
                  <span className="text-xs font-semibold text-slate-600">Tầng 4 • Lưu trữ</span>
                  <div className="flex flex-wrap gap-2">
                    <span className="rounded-lg border border-slate-200/70 bg-white px-2.5 py-1 text-xs text-slate-600">
                      MySQL Database
                    </span>
                    <span className="rounded-lg border border-slate-200/70 bg-white px-2.5 py-1 text-xs text-slate-600">
                      File Storage & Backup
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <Database className="h-4 w-4 text-sky-600" />
                  <span>Sơ đồ Dữ liệu (ERD)</span>
                </div>
                <div className="flex items-center gap-2">
                  <CommentPin
                    location={archLoc}
                    moduleId="design"
                    count={countAt(archLoc)}
                    onOpenComment={onOpenComment}
                  />
                  {!isDept && (
                    <button
                      type="button"
                      onClick={openAddErd}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 px-3 py-1.5 text-xs font-medium text-white transition cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Thêm bảng ERD
                    </button>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {erd.map((entity, idx) => (
                  <div key={idx} className="overflow-hidden rounded-xl border border-slate-200/70 bg-white">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-[#FAFBFD] px-3.5 py-2">
                      <span className="font-mono text-xs font-semibold text-sky-700 truncate">
                        {entity.head}
                      </span>
                      {!isDept && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditErd(entity, idx)}
                            title="Chỉnh sửa bảng ERD"
                            className="rounded-lg p-1 text-slate-400 hover:bg-sky-50 hover:text-sky-700 transition cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteErd(idx)}
                            title="Xóa bảng ERD"
                            className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                    <div
                      className="p-3.5 font-mono text-xs leading-relaxed text-slate-600"
                      dangerouslySetInnerHTML={{ __html: entity.body }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Documents & Scope Freeze */}
        {subTab === 3 && (
          <div
            data-comment-zone="Tài liệu Scope"
            className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
              <span className="text-sm font-semibold text-slate-800">
                Tài liệu Scope & Phân tích ({docs.length})
              </span>
              <button
                type="button"
                onClick={() => setDocModalOpen(true)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 px-3.5 py-1.5 text-xs font-medium text-white transition cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                Tải tài liệu
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-[#FAFBFD] text-xs font-medium text-slate-500">
                  <tr>
                    <th className="min-w-[260px] px-4 py-3">Tên tài liệu</th>
                    <th className="w-24 px-4 py-3 whitespace-nowrap">Phiên bản</th>
                    <th className="w-36 px-4 py-3 whitespace-nowrap">Người duyệt</th>
                    <th className="w-40 px-4 py-3 whitespace-nowrap">Trạng thái</th>
                    <th className="w-44 px-4 py-3 text-right whitespace-nowrap">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {docs.map((d, idx) => {
                    const docLoc = `Thiết kế › Tài liệu ${d.title}`;
                    return (
                      <tr key={`${d.title}-${idx}`} className="transition hover:bg-[#F7FAFE]">
                        <td className="min-w-[260px] px-4 py-3.5">
                          <div className="flex items-center gap-2 font-medium text-slate-800">
                            <FileText className="h-4 w-4 text-sky-600 shrink-0" />
                            <span>{d.title}</span>
                          </div>
                          <div className="mt-0.5 pl-6 text-xs text-slate-400">{d.type}</div>
                        </td>
                        <td className="w-24 px-4 py-3.5 font-mono text-xs text-slate-600 whitespace-nowrap">
                          {d.ver}
                        </td>
                        <td className="w-36 px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                          {d.approver}
                        </td>
                        <td className="w-40 px-4 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${getBadgeStyle(
                              d.cls
                            )}`}
                          >
                            {d.status}
                          </span>
                        </td>
                        <td className="w-44 px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <CommentPin
                              location={docLoc}
                              moduleId="design"
                              count={countAt(docLoc)}
                              onOpenComment={onOpenComment}
                            />
                            {d.pending ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleApproveDoc(idx)}
                                  className="rounded-xl bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                                >
                                  Xác nhận
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRejectDoc(idx)}
                                  className="rounded-xl bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 cursor-pointer"
                                >
                                  Sửa lại
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setHistoryDoc(d)}
                                className="inline-flex items-center gap-1 rounded-xl border border-slate-200/70 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                              >
                                <History className="h-3.5 w-3.5" />
                                Lịch sử
                              </button>
                            )}
                            {!isDept && (
                              <button
                                type="button"
                                onClick={() => handleDeleteDoc(idx)}
                                title="Xóa tài liệu"
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Upload Document Floating Modal */}
        {docModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/20 p-4 backdrop-blur-[2px]"
            onClick={() => setDocModalOpen(false)}
          >
            <form
              onSubmit={handleAddDoc}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 bg-[#FAFBFD] px-5 py-4">
                <h3 className="text-sm font-semibold text-slate-800">Tải lên tài liệu mới</h3>
                <button
                  type="button"
                  onClick={() => setDocModalOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-3.5 p-5">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Tên tài liệu</label>
                  <input
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder="VD: Biên bản thống nhất quy trình đối soát"
                    autoFocus
                    className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-sm text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">Loại tài liệu</label>
                    <select
                      value={docType}
                      onChange={(e) => setDocType(e.target.value)}
                      className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-sm text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                    >
                      <option>Scope Document</option>
                      <option>Business Analysis</option>
                      <option>User Guide</option>
                      <option>Acceptance Criteria</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">Phiên bản</label>
                    <input
                      value={docVer}
                      onChange={(e) => setDocVer(e.target.value)}
                      className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-sm text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 bg-[#FAFBFD] px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => setDocModalOpen(false)}
                  className="rounded-xl border border-slate-200/70 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 px-4 py-2 text-xs font-medium text-white transition cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Tải lên
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Document History Modal */}
        {historyDoc && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/20 p-4 backdrop-blur-[2px]"
            onClick={() => setHistoryDoc(null)}
          >
            <div
              className="w-full max-w-lg rounded-2xl border border-slate-200/70 bg-white shadow-xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-slate-100 bg-[#FAFBFD] px-5 py-4">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="h-4 w-4 text-emerald-600" />
                  <h3 className="text-sm font-semibold text-slate-800">Lịch sử Xác nhận</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setHistoryDoc(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-3 p-5 text-sm">
                <div className="rounded-xl bg-[#FAFBFD] p-3.5 border border-slate-200/70">
                  <div className="font-semibold text-slate-800">
                    {historyDoc.title} <span className="font-mono text-xs text-sky-600">({historyDoc.ver})</span>
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {historyDoc.type} • {historyDoc.approver}
                  </div>
                </div>
                <ul className="space-y-2 text-xs text-slate-600">
                  {logs
                    .filter((l) => /tài liệu|phạm vi|scope/i.test(l))
                    .slice(0, 5)
                    .map((l, i) => (
                      <li key={i} className="rounded-xl border border-slate-100 bg-[#FAFBFD] px-3 py-2">
                        {l}
                      </li>
                    ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Edit Wireframe Floating Modal */}
        {wfModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/20 p-4 backdrop-blur-[2px]"
            onClick={() => setWfModalOpen(false)}
          >
            <form
              onSubmit={handleSaveWireframe}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 bg-[#FAFBFD] px-5 py-4">
                <h3 className="text-sm font-semibold text-slate-800">Chỉnh sửa Giao diện mẫu (Wireframe)</h3>
                <button
                  type="button"
                  onClick={() => setWfModalOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-3.5 p-5">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Tiêu đề Wireframe</label>
                  <input
                    value={wfTitle}
                    onChange={(e) => setWfTitle(e.target.value)}
                    autoFocus
                    className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-sm text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">Tiêu đề khung trái</label>
                    <input
                      value={wfLeftTitle}
                      onChange={(e) => setWfLeftTitle(e.target.value)}
                      className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">Tiêu đề khung phải</label>
                    <input
                      value={wfRightTitle}
                      onChange={(e) => setWfRightTitle(e.target.value)}
                      className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Nội dung khung trái (hỗ trợ HTML cơ bản)</label>
                  <textarea
                    rows={3}
                    value={wfLeftBody}
                    onChange={(e) => setWfLeftBody(e.target.value)}
                    className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Nội dung khung phải (hỗ trợ HTML cơ bản)</label>
                  <textarea
                    rows={3}
                    value={wfRightBody}
                    onChange={(e) => setWfRightBody(e.target.value)}
                    className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 bg-[#FAFBFD] px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => setWfModalOpen(false)}
                  className="rounded-xl border border-slate-200/70 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-sky-500 hover:bg-sky-600 px-4 py-2 text-xs font-medium text-white transition cursor-pointer"
                >
                  Lưu thay đổi
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Edit Swimlane Floating Modal */}
        {swimModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/20 p-4 backdrop-blur-[2px]"
            onClick={() => setSwimModalOpen(false)}
          >
            <form
              onSubmit={handleSaveSwimlane}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 bg-[#FAFBFD] px-5 py-4">
                <h3 className="text-sm font-semibold text-slate-800">Chỉnh sửa Sơ đồ Swimlane (mỗi dòng 1 bước)</h3>
                <button
                  type="button"
                  onClick={() => setSwimModalOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-3.5 p-5">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">1. Phòng ban ({project.dept})</label>
                  <textarea
                    rows={3}
                    value={swimUserText}
                    onChange={(e) => setSwimUserText(e.target.value)}
                    placeholder="Mỗi bước trên 1 dòng..."
                    autoFocus
                    className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">2. Hệ thống & AI</label>
                  <textarea
                    rows={3}
                    value={swimSysText}
                    onChange={(e) => setSwimSysText(e.target.value)}
                    placeholder="Mỗi bước trên 1 dòng..."
                    className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">3. Phòng Công nghệ</label>
                  <textarea
                    rows={3}
                    value={swimTechText}
                    onChange={(e) => setSwimTechText(e.target.value)}
                    placeholder="Mỗi bước trên 1 dòng..."
                    className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 bg-[#FAFBFD] px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => setSwimModalOpen(false)}
                  className="rounded-xl border border-slate-200/70 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-sky-500 hover:bg-sky-600 px-4 py-2 text-xs font-medium text-white transition cursor-pointer"
                >
                  Lưu thay đổi
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Edit Architecture Floating Modal */}
        {archModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/20 p-4 backdrop-blur-[2px]"
            onClick={() => setArchModalOpen(false)}
          >
            <form
              onSubmit={handleSaveArch}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 bg-[#FAFBFD] px-5 py-4">
                <h3 className="text-sm font-semibold text-slate-800">Chỉnh sửa Kiến trúc Hệ thống</h3>
                <button
                  type="button"
                  onClick={() => setArchModalOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-3.5 p-5">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Tech Stack chính</label>
                  <input
                    value={editArchStack}
                    onChange={(e) => setEditArchStack(e.target.value)}
                    placeholder="VD: React + Node.js + MySQL + AI OCR"
                    autoFocus
                    className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-sm text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">
                    Module nghiệp vụ lõi (cách nhau bằng dấu phẩy hoặc xuống dòng)
                  </label>
                  <textarea
                    rows={3}
                    value={editArchCoreText}
                    onChange={(e) => setEditArchCoreText(e.target.value)}
                    placeholder="VD: OCR Engine, Rule Engine, Notification Service"
                    className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 bg-[#FAFBFD] px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => setArchModalOpen(false)}
                  className="rounded-xl border border-slate-200/70 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-sky-500 hover:bg-sky-600 px-4 py-2 text-xs font-medium text-white transition cursor-pointer"
                >
                  Lưu thay đổi
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Add/Edit ERD Table Floating Modal */}
        {erdModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/20 p-4 backdrop-blur-[2px]"
            onClick={() => setErdModal(null)}
          >
            <form
              onSubmit={handleSaveErd}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 bg-[#FAFBFD] px-5 py-4">
                <h3 className="text-sm font-semibold text-slate-800">
                  {erdModal.mode === 'add' ? 'Thêm bảng ERD mới' : 'Chỉnh sửa bảng ERD'}
                </h3>
                <button
                  type="button"
                  onClick={() => setErdModal(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-3.5 p-5">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Tên bảng (Table)</label>
                  <input
                    value={erdHead}
                    onChange={(e) => setErdHead(e.target.value)}
                    placeholder="VD: contracts (Hợp đồng)"
                    autoFocus
                    className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 font-mono text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Danh sách cột & khóa</label>
                  <textarea
                    rows={4}
                    value={erdBody}
                    onChange={(e) => setErdBody(e.target.value)}
                    placeholder="VD: PK id<br/>FK dept_id<br/>title, status, created_at"
                    className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 font-mono text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 bg-[#FAFBFD] px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => setErdModal(null)}
                  className="rounded-xl border border-slate-200/70 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-sky-500 hover:bg-sky-600 px-4 py-2 text-xs font-medium text-white transition cursor-pointer"
                >
                  {erdModal.mode === 'add' ? 'Thêm bảng' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // MODULE 5: RELEASES & CHANGE REQUESTS (5. Phiên bản & Change Req)
  // =========================================================================
  if (moduleId === 'releases') {
    const inferReleaseCls = (st) => {
      const s = String(st || '').toLowerCase();
      if (s.includes('bàn giao') || s.includes('hoàn thành') || s.includes('đang chạy') || s.includes('live')) {
        return 'b-green';
      }
      if (s.includes('tạm dừng') || s.includes('chờ') || s.includes('delay')) {
        return 'b-amber';
      }
      if (s.includes('kế hoạch') || s.includes('dự kiến') || s.includes('backlog')) {
        return 'b-gray';
      }
      return 'b-blue';
    };

    const openAddRelease = () => {
      setRelVer('');
      setRelDesc('');
      setRelSt('Đang phát triển');
      setReleaseModal({ mode: 'add' });
    };

    const openEditRelease = (r, idx) => {
      setRelVer(r.ver || '');
      setRelDesc(r.desc || '');
      setRelSt(r.st || 'Đang phát triển');
      setReleaseModal({ mode: 'edit', idx });
    };

    const handleSaveRelease = (e) => {
      e.preventDefault();
      if (!relVer.trim()) {
        onToast?.('Vui lòng nhập tên phiên bản', 'warn');
        return;
      }
      const nextRel = {
        ver: relVer.trim(),
        desc: relDesc.trim() || 'Cập nhật tính năng theo lộ trình dự án.',
        st: relSt.trim() || 'Đang phát triển',
        cls: inferReleaseCls(relSt),
      };
      if (releaseModal?.mode === 'add') {
        onPatchProject(
          { releases: [...releases, nextRel] },
          `${actorName} thêm phiên bản ${nextRel.ver} (${nextRel.st}).`
        );
        onToast?.(`Đã thêm phiên bản ${nextRel.ver}`);
      } else if (releaseModal?.mode === 'edit') {
        const updated = releases.map((item, i) => (i === releaseModal.idx ? nextRel : item));
        onPatchProject(
          { releases: updated },
          `${actorName} cập nhật phiên bản ${nextRel.ver} (${nextRel.st}).`
        );
        onToast?.(`Đã cập nhật phiên bản ${nextRel.ver}`);
      }
      setReleaseModal(null);
    };

    const handleDeleteRelease = (idx) => {
      const target = releases[idx];
      if (!target) return;
      const updated = releases.filter((_, i) => i !== idx);
      onPatchProject(
        { releases: updated },
        `${actorName} xóa phiên bản ${target.ver} khỏi lộ trình.`
      );
      onToast?.(`Đã xóa phiên bản ${target.ver}`);
    };

    const openAddCr = () => {
      setCrDesc('');
      setCrImpact('+3 ngày công');
      setCrTarget('V2');
      setCrStatus('');
      setCrModal({ mode: 'add' });
    };

    const openEditCr = (c) => {
      setCrDesc(c.desc || '');
      setCrImpact(c.impact || '+3 ngày công');
      setCrTarget(c.target || 'V2');
      setCrStatus(c.status || `Chờ duyệt (${c.target || 'V2'})`);
      setCrModal({ mode: 'edit', id: c.id });
    };

    const handleSaveCr = (e) => {
      e.preventDefault();
      const desc = crDesc.trim();
      if (!desc) {
        onToast?.('Vui lòng nhập nội dung Change Request', 'warn');
        return;
      }
      if (crModal?.mode === 'edit') {
        const nextStatus = crStatus.trim() || `Chờ duyệt (${crTarget})`;
        const isApproved = /đã duyệt/i.test(nextStatus);
        const updated = crs.map((c) =>
          c.id === crModal.id
            ? {
                ...c,
                desc,
                impact: crImpact.trim() || '+3 ngày công',
                target: crTarget,
                status: nextStatus,
                pending: !isApproved,
              }
            : c
        );
        onPatchProject(
          { crs: updated },
          `${actorName} cập nhật ${crModal.id}: "${desc}" (${crImpact.trim() || '+3 ngày công'}, đích ${crTarget}).`
        );
        setCrModal(null);
        onToast?.(`Đã cập nhật ${crModal.id}`);
        return;
      }
      const crId = `CR-${String(10 + crs.length).padStart(2, '0')}`;
      const newCr = {
        id: crId,
        desc,
        impact: crImpact.trim() || '+3 ngày công',
        target: crTarget,
        status: `Chờ duyệt (${crTarget})`,
        pending: true,
      };
      onPatchProject(
        { crs: [newCr, ...crs] },
        `${actorName} tạo ${crId}: "${desc}" (${newCr.impact}, đích ${crTarget}).`
      );
      setCrDesc('');
      setCrModal(null);
      onToast?.(`Đã tạo ${crId}`);
    };

    const handleDeleteCr = (c) => {
      const updated = crs.filter((item) => item.id !== c.id);
      onPatchProject(
        { crs: updated },
        `${actorName} xóa ${c.id} ("${c.desc}") khỏi danh sách CR.`
      );
      onToast?.(`Đã xóa ${c.id}`);
    };

    const handleApproveCr = (cr) => {
      if (isDept) {
        onToast?.('Chỉ Ban quản lý hoặc Phòng Công nghệ được duyệt CR', 'warn');
        return;
      }
      const targetVer = cr.target || 'V2';
      const maxNum = scope.reduce((max, f) => {
        const m = String(f.id || '').match(/(\d+)/);
        return m ? Math.max(max, Number(m[1])) : max;
      }, 0);
      const newFeatId = `F-${String(maxNum + 1).padStart(2, '0')}`;
      const updatedCrs = crs.map((c) =>
        c.id === cr.id ? { ...c, pending: false, status: `Đã duyệt (${targetVer}) → ${newFeatId}` } : c
      );
      const newFeature = {
        id: newFeatId,
        name: `${cr.desc} (Từ ${cr.id})`,
        ac: `Đáp ứng tiêu chí nghiệm thu của ${cr.id} trong phiên bản ${targetVer}.`,
        ver: targetVer,
        uat: 'none',
      };
      onPatchProject(
        {
          crs: updatedCrs,
          scope: [...scope, newFeature],
        },
        `${actorName} duyệt ${cr.id} → ${targetVer} & thêm chức năng ${newFeatId}.`
      );
      onToast?.(`Đã duyệt ${cr.id} & thêm ${newFeatId} vào Scope`);
    };

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-lg font-semibold tracking-tight text-slate-800 truncate">
              Phiên bản & Change Request
            </h2>
            <InfoTip text="Tách lộ trình V1 / V1.1 / V2 để bàn giao sớm; các yêu cầu phát sinh đi qua luồng phê duyệt CR." />
          </div>
          <button
            type="button"
            onClick={() => {
              setSubTab(1);
              openAddCr();
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 px-3.5 py-2 text-xs font-medium text-white transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Tạo Change Request
          </button>
        </div>

        {renderTabs([
          { label: 'Lộ trình Phiên bản', count: releases.length },
          { label: 'Yêu cầu Thay đổi (CR)', count: crs.length },
        ])}

        {subTab === 0 && (
          <div
            data-comment-zone="Lộ trình Phiên bản"
            className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
              <span className="text-sm font-semibold text-slate-800">
                Lộ trình Phiên bản ({releases.length})
              </span>
              {!isDept && (
                <button
                  type="button"
                  onClick={openAddRelease}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 px-3.5 py-1.5 text-xs font-medium text-white transition cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Thêm phiên bản
                </button>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-[#FAFBFD] text-xs font-medium text-slate-500">
                  <tr>
                    <th className="w-28 px-4 py-3 whitespace-nowrap">Phiên bản</th>
                    <th className="min-w-[280px] px-4 py-3">Nội dung bàn giao</th>
                    <th className="w-36 px-4 py-3 whitespace-nowrap">Trạng thái</th>
                    {!isDept && <th className="w-24 px-4 py-3 text-right whitespace-nowrap">Thao tác</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {releases.map((r, i) => (
                    <tr key={`${r.ver}-${i}`} className="transition hover:bg-[#F7FAFE]">
                      <td className="w-28 px-4 py-3.5 font-semibold text-sky-600 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <GitBranch className="h-3.5 w-3.5" />
                          {r.ver}
                        </span>
                      </td>
                      <td className="min-w-[280px] px-4 py-3.5 text-slate-600">{r.desc}</td>
                      <td className="w-36 px-4 py-3.5 whitespace-nowrap">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${getBadgeStyle(r.cls)}`}>
                          {r.st}
                        </span>
                      </td>
                      {!isDept && (
                        <td className="w-24 px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditRelease(r, i)}
                              title="Chỉnh sửa phiên bản"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-sky-50 hover:text-sky-700 transition cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteRelease(i)}
                              title="Xóa phiên bản"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {subTab === 1 && (
          <div
            data-comment-zone="Change Request"
            className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
              <span className="text-sm font-semibold text-slate-800">
                Danh sách Change Request ({crs.length})
              </span>
              <button
                type="button"
                onClick={openAddCr}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 px-3.5 py-1.5 text-xs font-medium text-white transition cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Tạo Change Request
              </button>
            </div>
            {crs.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Chưa có Change Request nào.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 bg-[#FAFBFD] text-xs font-medium text-slate-500">
                    <tr>
                      <th className="w-20 px-4 py-3 whitespace-nowrap">Mã</th>
                      <th className="min-w-[280px] px-4 py-3">Nội dung Change Request</th>
                      <th className="w-32 px-4 py-3 whitespace-nowrap">Ảnh hưởng</th>
                      <th className="w-44 px-4 py-3 text-right whitespace-nowrap">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {crs.map((c) => {
                      const crLoc = `Phiên bản › ${c.id}`;
                      return (
                        <tr key={c.id} className="transition hover:bg-[#F7FAFE]">
                          <td className="w-20 px-4 py-3.5 font-semibold text-sky-600 whitespace-nowrap">
                            {c.id}
                          </td>
                          <td className="min-w-[280px] px-4 py-3.5 text-slate-700">{c.desc}</td>
                          <td className="w-32 px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                            {c.impact}
                          </td>
                          <td className="w-44 px-4 py-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <CommentPin
                                location={crLoc}
                                moduleId="releases"
                                count={countAt(crLoc)}
                                onOpenComment={onOpenComment}
                              />
                              {c.pending ? (
                                <button
                                  type="button"
                                  disabled={isDept}
                                  onClick={() => handleApproveCr(c)}
                                  className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                                    isDept
                                      ? 'border border-slate-200/70 bg-slate-50 text-slate-400 cursor-not-allowed'
                                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer'
                                  }`}
                                >
                                  {isDept && <Lock className="h-3 w-3" />}
                                  Duyệt → {c.target || 'V2'}
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                                  <CheckCircle2 className="h-3 w-3" />
                                  {c.status}
                                </span>
                              )}
                              {!isDept && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openEditCr(c)}
                                    title="Chỉnh sửa CR"
                                    className="rounded-lg p-1.5 text-slate-400 hover:bg-sky-50 hover:text-sky-700 transition cursor-pointer"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteCr(c)}
                                    title="Xóa CR"
                                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Add/Edit Release Floating Modal */}
        {releaseModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/20 p-4 backdrop-blur-[2px]"
            onClick={() => setReleaseModal(null)}
          >
            <form
              onSubmit={handleSaveRelease}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 bg-[#FAFBFD] px-5 py-4">
                <h3 className="text-sm font-semibold text-slate-800">
                  {releaseModal.mode === 'add' ? 'Thêm phiên bản mới' : 'Chỉnh sửa phiên bản'}
                </h3>
                <button
                  type="button"
                  onClick={() => setReleaseModal(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-3.5 p-5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">Phiên bản</label>
                    <input
                      value={relVer}
                      onChange={(e) => setRelVer(e.target.value)}
                      placeholder="VD: V1.1"
                      autoFocus
                      className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-sm text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">Trạng thái</label>
                    <input
                      value={relSt}
                      onChange={(e) => setRelSt(e.target.value)}
                      placeholder="VD: Đang phát triển"
                      className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-sm text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Nội dung bàn giao</label>
                  <textarea
                    rows={3}
                    value={relDesc}
                    onChange={(e) => setRelDesc(e.target.value)}
                    placeholder="VD: Bổ sung xuất báo cáo Excel & tích hợp Zalo OA"
                    className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 bg-[#FAFBFD] px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => setReleaseModal(null)}
                  className="rounded-xl border border-slate-200/70 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-sky-500 hover:bg-sky-600 px-4 py-2 text-xs font-medium text-white transition cursor-pointer"
                >
                  {releaseModal.mode === 'add' ? 'Thêm phiên bản' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Create/Edit Change Request Floating Modal */}
        {crModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/20 p-4 backdrop-blur-[2px]"
            onClick={() => setCrModal(null)}
          >
            <form
              onSubmit={handleSaveCr}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 bg-[#FAFBFD] px-5 py-4">
                <h3 className="text-sm font-semibold text-slate-800">
                  {crModal.mode === 'add' ? 'Tạo Change Request mới' : `Chỉnh sửa ${crModal.id}`}
                </h3>
                <button
                  type="button"
                  onClick={() => setCrModal(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-3.5 p-5">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Nội dung Change Request</label>
                  <textarea
                    rows={3}
                    value={crDesc}
                    onChange={(e) => setCrDesc(e.target.value)}
                    placeholder="VD: Xuất báo cáo hợp đồng sắp hết hạn ra Excel"
                    autoFocus
                    className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-sm text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">Ảnh hưởng tiến độ</label>
                    <input
                      value={crImpact}
                      onChange={(e) => setCrImpact(e.target.value)}
                      className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-sm text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">Phiên bản đích</label>
                    <select
                      value={crTarget}
                      onChange={(e) => setCrTarget(e.target.value)}
                      className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-sm text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                    >
                      <option value="V1.1">V1.1</option>
                      <option value="V2">V2</option>
                    </select>
                  </div>
                </div>
                {crModal.mode === 'edit' && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">Trạng thái</label>
                    <input
                      value={crStatus}
                      onChange={(e) => setCrStatus(e.target.value)}
                      placeholder="VD: Chờ duyệt (V2) hoặc Đã duyệt (V2)"
                      className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-sm text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                    />
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 bg-[#FAFBFD] px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => setCrModal(null)}
                  className="rounded-xl border border-slate-200/70 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 px-4 py-2 text-xs font-medium text-white transition cursor-pointer"
                >
                  {crModal.mode === 'add' ? (
                    <>
                      <Plus className="h-3.5 w-3.5" />
                      Tạo CR
                    </>
                  ) : (
                    'Lưu thay đổi'
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // MODULE 6: TỔNG HỢP Ý KIẾN & BÁO CÁO
  // =========================================================================
  const handleAddGeneralComment = (e) => {
    e.preventDefault();
    const text = commentText.trim();
    if (!text) {
      onToast?.('Vui lòng nhập nội dung góp ý', 'warn');
      return;
    }
    const newComment = {
      id: `CMT-${Date.now()}`,
      author: actorName,
      time: formatNow(),
      location: 'Báo cáo › Trao đổi chung',
      moduleId: 'reports',
      tag: commentTag,
      text,
      resolved: false,
    };
    onPatchProject(
      { comments: [newComment, ...comments] },
      `${actorName} ghi nhận [${commentTag}]: "${text}".`
    );
    setCommentText('');
    setCommentModalOpen(false);
    onToast?.('Đã thêm vào Tổng hợp Ý kiến');
  };

  const handleToggleResolveComment = (idx) => {
    const target = comments[idx];
    if (!target) return;
    const nextResolved = !target.resolved;
    const updated = comments.map((c, i) => (i === idx ? { ...c, resolved: nextResolved } : c));
    onPatchProject(
      { comments: updated },
      `${actorName} ${nextResolved ? 'đánh dấu đã xử lý' : 'mở lại'} góp ý tại "${target.location || 'Chung'}".`
    );
    onToast?.(nextResolved ? 'Đã đánh dấu xử lý xong' : 'Đã mở lại góp ý');
  };

  const unresolvedCount = comments.filter((c) => !c.resolved).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-lg font-semibold tracking-tight text-slate-800 truncate">
            Tổng hợp Ý kiến & Báo cáo
          </h2>
          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 whitespace-nowrap">
            {unresolvedCount} chưa xử lý
          </span>
          <InfoTip text="Tập hợp toàn bộ góp ý từ mọi màn hình trong dự án, thống kê tiến độ/SLA và nhật ký Audit Log." />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenReport?.(project)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/70 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 transition cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Xuất .md
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTab(0);
              setCommentModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 px-3.5 py-2 text-xs font-medium text-white transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Thêm góp ý
          </button>
        </div>
      </div>

      {renderTabs([
        { label: 'Tổng hợp Ý kiến', count: comments.length },
        { label: 'Báo cáo Tiến độ & Chờ' },
        { label: 'Nhật ký Audit Log', count: logs.length },
      ])}

      {/* Tab 0 (FIRST): Tổng hợp Ý kiến */}
      {subTab === 0 && (
        <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <span className="text-sm font-semibold text-slate-800">
              Tất cả góp ý ({comments.length})
            </span>
            <button
              type="button"
              onClick={() => setCommentModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 px-3.5 py-1.5 text-xs font-medium text-white transition cursor-pointer"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              Thêm góp ý
            </button>
          </div>

          {comments.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              Chưa có góp ý nào. Nhấn biểu tượng góp ý tại bất kỳ mục nào trong dự án để thêm.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-[#FAFBFD] text-xs font-medium text-slate-500">
                  <tr>
                    <th className="w-44 px-4 py-3 whitespace-nowrap">Vị trí góp ý</th>
                    <th className="w-32 px-3 py-3 whitespace-nowrap">Người góp ý</th>
                    <th className="w-24 px-3 py-3 whitespace-nowrap">Loại</th>
                    <th className="px-3 py-3">Nội dung góp ý</th>
                    <th className="w-32 px-3 py-3 text-right whitespace-nowrap">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {comments.map((c, idx) => {
                    const tagCls =
                      c.tag === 'Quyết định'
                        ? 'b-green'
                        : c.tag === 'Cần sửa' || c.tag === 'Bị chặn'
                        ? 'b-red'
                        : 'b-blue';
                    return (
                      <tr
                        key={c.id || idx}
                        className={`transition hover:bg-[#F7FAFE] ${c.resolved ? 'opacity-65' : ''}`}
                      >
                        <td className="w-44 px-4 py-3.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onGoToTab?.(c.moduleId || 'overview')}
                            title="Nhảy tới vị trí góp ý"
                            className="inline-flex items-center gap-1 rounded-full bg-sky-50 hover:bg-sky-100 px-2.5 py-1 text-[11px] font-medium text-sky-700 transition cursor-pointer"
                          >
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span>{c.location || 'Chung › Toàn dự án'}</span>
                          </button>
                        </td>
                        <td className="w-36 px-4 py-3.5 whitespace-nowrap">
                          <div className="text-xs font-medium text-slate-800">{c.author}</div>
                          <div className="text-[11px] text-slate-400">{c.time}</div>
                        </td>
                        <td className="w-28 px-4 py-3.5 whitespace-nowrap">
                          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${getBadgeStyle(tagCls)}`}>
                            {c.tag || 'Góp ý'}
                          </span>
                        </td>
                        <td className="px-3 py-3.5">
                          {c.quote && (
                            <div className="mb-1.5 inline-flex max-w-full items-start gap-1.5 rounded-lg bg-[#F4F8FC] px-2.5 py-1 text-[11px] italic text-slate-500">
                              <Quote className="mt-0.5 h-3 w-3 shrink-0 text-sky-500" />
                              <span className="line-clamp-2">"{c.quote}"</span>
                            </div>
                          )}
                          <p className={`text-xs leading-relaxed ${c.resolved ? 'line-through text-slate-400' : 'text-slate-700'}`}>
                            {c.text}
                          </p>
                        </td>
                        <td className="w-40 px-4 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleToggleResolveComment(idx)}
                            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                              c.resolved
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'border border-slate-200/70 bg-white text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" />
                            {c.resolved ? 'Đã xử lý' : 'Đánh dấu xử lý'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 1: Progress & Wait Report */}
      {subTab === 1 && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="text-xs font-medium text-slate-500">Tiến độ</div>
              <div className="mt-1.5 text-2xl font-semibold text-sky-600">{progress}%</div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-sky-500 transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="text-xs font-medium text-slate-500">Chờ Công nghệ</div>
              <div className="mt-1.5 text-2xl font-semibold text-sky-600">{formatDays(report.waitTech)}</div>
            </div>
            <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="text-xs font-medium text-slate-500">Chờ Phòng ban</div>
              <div className="mt-1.5 text-2xl font-semibold text-amber-600">{formatDays(report.waitDept)}</div>
            </div>
            <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="text-xs font-medium text-slate-500">Đầu việc chờ</div>
              <div className="mt-1.5 text-2xl font-semibold text-rose-600">
                {items.filter((i) => i.status === 'waiting').length}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-semibold text-slate-800">Tóm tắt dự án {project.code}</h4>
                <p className="mt-1 text-xs text-slate-500">
                  Trạng thái: <strong className="font-medium text-slate-700">{project.status}</strong> • SLA:{' '}
                  <strong className="font-medium text-slate-700">
                    {project.onHold ? 'Đóng băng SLA' : project.waiting}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenReport?.(project)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-700 hover:bg-sky-100 transition cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Tải Markdown (.md)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Audit Log */}
      {subTab === 2 && (
        <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <ShieldCheck className="h-4 w-4 text-sky-600" />
              <span>Nhật ký hoạt động (Audit Log)</span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-500">
              <Lock className="h-3 w-3" />
              Chỉ đọc
            </span>
          </div>
          <ol className="relative ml-2 space-y-3 border-l border-slate-200 pl-5">
            {logs.map((entry, idx) => (
              <li key={idx} className="relative text-xs leading-relaxed text-slate-600">
                <span className="absolute -left-[25px] top-1.5 h-2 w-2 rounded-full bg-sky-400 ring-4 ring-white" />
                {entry}
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Add General Comment Floating Modal */}
      {commentModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/20 p-4 backdrop-blur-[2px]"
          onClick={() => setCommentModalOpen(false)}
        >
          <form
            onSubmit={handleAddGeneralComment}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 bg-[#FAFBFD] px-5 py-4">
              <h3 className="text-sm font-semibold text-slate-800">Thêm góp ý mới</h3>
              <button
                type="button"
                onClick={() => setCommentModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3.5 p-5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Phân loại</label>
                <select
                  value={commentTag}
                  onChange={(e) => setCommentTag(e.target.value)}
                  className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-sm text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                >
                  <option value="Góp ý">Góp ý</option>
                  <option value="Quyết định">Quyết định</option>
                  <option value="Cần sửa">Cần sửa</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Nội dung góp ý</label>
                <textarea
                  rows={3}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="VD: Thống nhất dời ngày nghiệm thu sang 26/12"
                  autoFocus
                  className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-sm text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 bg-[#FAFBFD] px-5 py-3.5">
              <button
                type="button"
                onClick={() => setCommentModalOpen(false)}
                className="rounded-xl border border-slate-200/70 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 px-4 py-2 text-xs font-medium text-white transition cursor-pointer"
              >
                <MessageSquarePlus className="h-3.5 w-3.5" />
                Gửi góp ý
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
