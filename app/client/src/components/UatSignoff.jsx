import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  ClipboardCheck,
  Bug,
  ShieldCheck,
  Bell,
  Flame,
  Plus,
  X,
  Wrench,
  Lock,
  Unlock,
  CheckSquare,
  Square,
  Wand2,
  Pencil,
  Trash2,
  Image as ImageIcon,
} from 'lucide-react';
import { InfoTip, CommentPin } from './ContextualComment';

const CARD_CLS =
  'bg-white border border-slate-200/70 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.03)]';

const FEEDBACK_LABELS = [
  {
    id: 'critical',
    label: 'Lỗi nghiêm trọng',
    lCls: 'b-red',
    badgeCls: 'bg-rose-50 text-rose-700',
    autoAction: 'Tự tạo đầu việc sửa lỗi ngay (Gantt/Kanban)',
  },
  {
    id: 'normal',
    label: 'Lỗi nhẹ / Giao diện',
    lCls: 'b-amber',
    badgeCls: 'bg-amber-50 text-amber-700',
    autoAction: 'Ghi nhận xử lý trong V1.1',
  },
  {
    id: 'missing',
    label: 'Thiếu yêu cầu đã chốt',
    lCls: 'b-amber',
    badgeCls: 'bg-orange-50 text-orange-700',
    autoAction: 'Tự tạo đầu việc bổ sung trong V1',
  },
  {
    id: 'new_req',
    label: 'Yêu cầu mới (V2)',
    lCls: 'b-teal',
    badgeCls: 'bg-teal-50 text-teal-700',
    autoAction: 'Tự chuyển thành Change Request (V2)',
  },
  {
    id: 'improve',
    label: 'Góp ý cải tiến',
    lCls: 'b-blue',
    badgeCls: 'bg-sky-50 text-sky-700',
    autoAction: 'Lưu vào Backlog cải tiến V2',
  },
];

const INITIAL_TECH_CHECKS = [
  {
    id: 'tc-1',
    title: 'Kiểm thử chức năng & luồng dữ liệu lõi (End-to-End)',
    desc: 'Xác nhận toàn bộ luồng nghiệp vụ V1 chạy ổn định trên môi trường Staging.',
    done: true,
  },
  {
    id: 'tc-2',
    title: 'Kiểm thử Phân quyền (RBAC) & Bảo mật dữ liệu',
    desc: 'Phòng ban khác không truy cập được dữ liệu nội bộ ngoài phạm vi phân quyền.',
    done: true,
  },
  {
    id: 'tc-3',
    title: 'Kiểm thử Hiệu năng & Dữ liệu biên (Edge Cases)',
    desc: 'Kiểm tra dung lượng file tối đa, định dạng lỗi và thời gian phản hồi ≤ 5 giây.',
    done: true,
  },
  {
    id: 'tc-4',
    title: 'Kiểm tra Nhật ký (Audit Log) & Sao lưu dữ liệu',
    desc: 'Mọi thao tác quan trọng (Xác nhận, Phê duyệt, Chỉnh sửa) đều lưu vết đầy đủ.',
    done: false,
  },
  {
    id: 'tc-5',
    title: 'Bàn giao đường dẫn Staging & Tài liệu hướng dẫn UAT',
    desc: 'Đã cấp tài khoản test cho đầu mối Phòng ban và gửi kịch bản kiểm thử.',
    done: false,
  },
];

function nextCode(list, prefix, pad = 2) {
  let maxNum = 0;
  list.forEach((item) => {
    const raw = String(item.id || '');
    if (raw.startsWith(prefix)) {
      const m = raw.match(/(\d+)/);
      if (m) {
        const n = parseInt(m[1], 10);
        if (n > maxNum) maxNum = n;
      }
    }
  });
  return `${prefix}${String(maxNum + 1).padStart(pad, '0')}`;
}

function formatNow() {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `Hôm nay ${hh}:${mm}`;
}

function isV1Feature(ver) {
  const v = String(ver || '').trim().toUpperCase();
  return v === 'V1' || v === 'V1.0';
}

function normalizeUatState(uat) {
  const u = String(uat || '').trim().toLowerCase();
  if (u === 'passed' || (u.includes('đạt') && !u.includes('chưa'))) return 'passed';
  if (u === 'failed' || u.includes('lỗi') || u.includes('chưa đạt')) return 'failed';
  if (u === 'pending' || u.includes('chờ') || u.includes('đang kiểm')) return 'pending';
  return 'none';
}

function getLabelBadgeStyle(lCls) {
  if (lCls === 'b-red' || lCls === 'danger' || lCls === 'error') return 'bg-rose-50 text-rose-700';
  if (lCls === 'b-amber' || lCls === 'warn' || lCls === 'warning') return 'bg-amber-50 text-amber-700';
  if (lCls === 'b-teal' || lCls === 'b-purple' || lCls === 'purple') return 'bg-teal-50 text-teal-700';
  if (lCls === 'b-blue' || lCls === 'info') return 'bg-sky-50 text-sky-700';
  if (lCls === 'b-green' || lCls === 'ok' || lCls === 'success') return 'bg-emerald-50 text-emerald-700';
  return 'bg-slate-100 text-slate-600';
}

export default function UatSignoff({
  project,
  role,
  onPatchProject,
  onRunAi,
  onToast,
  onOpenComment,
}) {
  const [activeTab, setActiveTab] = useState(0);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [fbDesc, setFbDesc] = useState('');
  const [fbFeature, setFbFeature] = useState('');
  const [fbLabel, setFbLabel] = useState('critical');
  const [fbImage, setFbImage] = useState('');
  const [fbImageName, setFbImageName] = useState('');
  const [lightboxImage, setLightboxImage] = useState(null);

  // Floating Modal: Edit UAT Issue (Tech/Manager)
  const [editingIssue, setEditingIssue] = useState(null);

  // Floating Modal: Add Tech Test Item (Tech/Manager)
  const [showTechModal, setShowTechModal] = useState(false);
  const [techTitle, setTechTitle] = useState('');
  const [techDesc, setTechDesc] = useState('');

  useEffect(() => {
    if (role === 'dept' && activeTab === 2) {
      setActiveTab(0);
    }
  }, [role, activeTab]);

  if (!project) return null;

  const canEdit = role !== 'dept';
  const countComments = (loc) => (project.comments || []).filter((c) => c.location === loc).length;

  const scope = project.scope || [];
  const items = project.items || [];
  const uatList = project.uat || [];
  const crs = project.crs || [];
  const releases = project.releases || [];
  const techChecks = Array.isArray(project.techTests) ? project.techTests : INITIAL_TECH_CHECKS;

  const v1Features = scope.filter((f) => isV1Feature(f.ver));
  const passedV1Count = v1Features.filter((f) => normalizeUatState(f.uat) === 'passed').length;
  const allV1Passed = v1Features.length > 0 && passedV1Count === v1Features.length;
  const realUatCount = uatList.filter((u) => u.id !== '—').length;

  const handleMarkPass = (feature) => {
    const nextScope = scope.map((f) => (f.id === feature.id ? { ...f, uat: 'passed' } : f));
    onPatchProject({
      scope: nextScope,
      logs: [
        `${formatNow()} — Nghiệm thu UAT Đạt ✓ cho ${feature.id}: "${feature.name}".`,
        ...(project.logs || []),
      ],
    });
    onToast?.(`Đã xác nhận ${feature.id} Đạt tiêu chí nghiệm thu!`);
  };

  const handleReportBug = (feature) => {
    const issId = nextCode(uatList, 'ISS-');
    const stId = nextCode(items, 'ST-');
    const techLead = project.techLead || 'Tech Lead';

    const nextScope = scope.map((f) => (f.id === feature.id ? { ...f, uat: 'failed' } : f));
    const cleanedUat = uatList.filter((u) => u.id !== '—');
    const newIssue = {
      id: issId,
      desc: `Lỗi UAT tại ${feature.id} (${feature.name}): Chưa đạt tiêu chí AC`,
      label: 'Lỗi nghiêm trọng',
      lCls: 'b-red',
      action: `Đã tạo đầu việc ${stId} giao ${techLead} sửa ngay`,
    };
    const newTask = {
      id: stId,
      feature: feature.id,
      sprint: 'UAT Bugfix',
      title: `Sửa lỗi UAT (${issId}) — ${feature.id}: ${feature.name}`,
      assignee: techLead,
      side: 'Công nghệ',
      start: 22,
      end: 25,
      pts: 3,
      status: 'doing',
      dep: '',
    };

    onPatchProject({
      scope: nextScope,
      uat: [newIssue, ...cleanedUat],
      items: [...items, newTask],
      logs: [
        `${formatNow()} — Báo lỗi UAT ${issId} cho ${feature.id} & tạo đầu việc ${stId} giao ${techLead}.`,
        ...(project.logs || []),
      ],
    });
    onToast?.(`Đã tạo lỗi ${issId} & đẩy đầu việc sửa lỗi ${stId} cho ${techLead}.`);
  };

  const handleSendUatReminder = () => {
    const deptLead = project.deptLead || 'Đầu mối Phòng ban';
    onPatchProject({
      logs: [
        `${formatNow()} — Gửi nhắc kiểm thử UAT tới ${deptLead} (${project.dept}).`,
        ...(project.logs || []),
      ],
    });
    onToast?.(`Đã gửi nhắc kiểm thử UAT cho ${deptLead}.`);
  };

  const handleSignOffV1 = () => {
    if (!allV1Passed) return;
    const deptLead = project.deptLead || 'Đầu mối Phòng ban';
    const nextReleases = releases.map((r) =>
      /^v1\.0/i.test(String(r.ver || '').trim()) ? { ...r, st: 'Đã bàn giao ✓', cls: 'b-green' } : r
    );

    onPatchProject({
      signedOff: true,
      stageIdx: 6,
      status: 'Đã bàn giao (V1.0)',
      statusClass: 'b-green',
      waiting: 'Không có (Đã bàn giao)',
      waitingClass: 'b-green',
      releases: nextReleases,
      logs: [
        `${formatNow()} — ${deptLead} đã Ký Nghiệm thu & Bàn giao chính thức V1.0.`,
        ...(project.logs || []),
      ],
    });
    onToast?.('Dự án đã Ký Nghiệm thu & Bàn giao chính thức phiên bản V1.0!');
  };

  const handleOpenHotfix = () => {
    const hfId = nextCode(uatList, 'HF-');
    const stId = nextCode(items, 'ST-');
    const techLead = project.techLead || 'Tech Lead';
    const cleanedUat = uatList.filter((u) => u.id !== '—');

    const newIssue = {
      id: hfId,
      desc: 'Lỗi khẩn cấp trên môi trường vận hành V1 (Hotfix)',
      label: 'Lỗi nghiêm trọng',
      lCls: 'b-red',
      action: `Đang xử lý trong ${stId} (V1.0.1)`,
    };
    const newTask = {
      id: stId,
      feature: scope[0]?.id || 'F-01',
      sprint: 'Hotfix',
      title: `Hotfix khẩn cấp (${hfId}) cho bản V1.0.1`,
      assignee: techLead,
      side: 'Công nghệ',
      start: 25,
      end: 27,
      pts: 2,
      status: 'doing',
      dep: '',
    };
    const newRelease = {
      ver: 'V1.0.1',
      desc: `Hotfix khẩn cấp (${hfId}) sau bàn giao V1`,
      st: 'Đang sửa nóng',
      cls: 'b-red',
    };

    onPatchProject({
      uat: [newIssue, ...cleanedUat],
      items: [...items, newTask],
      releases: [newRelease, ...releases],
      logs: [
        `${formatNow()} — Mở Hotfix ${hfId} (V1.0.1), tạo đầu việc ${stId} giao ${techLead}.`,
        ...(project.logs || []),
      ],
    });
    onToast?.(`Đã mở Hotfix V1.0.1 (${hfId}) & đẩy lên Gantt/Kanban.`);
  };

  const handleFbImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = typeof ev.target?.result === 'string' ? ev.target.result : '';
      if (dataUrl) {
        setFbImage(dataUrl);
        setFbImageName(file.name);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleLogFeedback = (e) => {
    e.preventDefault();
    const desc = fbDesc.trim();
    if (!desc) {
      onToast?.('Vui lòng nhập mô tả phản hồi / lỗi UAT.');
      return;
    }

    const labelObj = FEEDBACK_LABELS.find((l) => l.id === fbLabel) || FEEDBACK_LABELS[0];
    const targetFeature = fbFeature || scope[0]?.id || 'F-01';
    const issId = nextCode(uatList, 'ISS-');
    const cleanedUat = uatList.filter((u) => u.id !== '—');
    const techLead = project.techLead || 'Tech Lead';

    let nextItems = items;
    let nextCrs = crs;
    let actionText = labelObj.autoAction;
    let logNote = `${formatNow()} — Ghi nhận phản hồi UAT ${issId} [${labelObj.label}]: "${desc}"`;

    if (fbLabel === 'critical' || fbLabel === 'missing') {
      const stId = nextCode(items, 'ST-');
      actionText = `Đã tạo đầu việc ${stId} giao ${techLead} xử lý`;
      nextItems = [
        ...items,
        {
          id: stId,
          feature: targetFeature,
          sprint: 'UAT Bugfix',
          title: `[${labelObj.label}] ${desc} (${issId})`,
          assignee: techLead,
          side: 'Công nghệ',
          start: 22,
          end: 25,
          pts: 3,
          status: 'doing',
          dep: '',
        },
      ];
      logNote = `${formatNow()} — Ghi nhận ${issId} [${labelObj.label}] & tạo đầu việc ${stId} cho ${techLead}.`;
    } else if (fbLabel === 'new_req') {
      const crId = nextCode(crs, 'CR-');
      actionText = `Đã tạo Change Request ${crId} cho V2`;
      nextCrs = [
        {
          id: crId,
          desc: `${desc} (từ phản hồi UAT ${issId})`,
          impact: '+2 ngày công (Chờ đánh giá)',
          status: 'Chờ duyệt',
          pending: true,
        },
        ...crs,
      ];
      logNote = `${formatNow()} — Ghi nhận ${issId} [Yêu cầu mới] & tạo Change Request ${crId}.`;
    }

    const newIssue = {
      id: issId,
      desc: `${desc} (${targetFeature})`,
      label: labelObj.label,
      lCls: labelObj.lCls,
      action: actionText,
      ...(fbImage ? { image: fbImage } : {}),
    };

    onPatchProject({
      uat: [newIssue, ...cleanedUat],
      items: nextItems,
      crs: nextCrs,
      logs: [logNote, ...(project.logs || [])],
    });
    setFbDesc('');
    setFbImage('');
    setFbImageName('');
    setShowFeedbackModal(false);
    setActiveTab(1);
    onToast?.(`Đã ghi nhận ${issId} (${labelObj.label}).`);
  };

  const openEditIssueModal = (u, idx) => {
    const matched =
      FEEDBACK_LABELS.find(
        (l) => l.label.toLowerCase() === String(u.label || '').trim().toLowerCase()
      ) || FEEDBACK_LABELS[0];
    setEditingIssue({
      idx,
      id: u.id,
      desc: u.desc || '',
      labelId: matched.id,
      action: u.action || '',
    });
  };

  const handleSaveEditIssue = (e) => {
    e.preventDefault();
    if (!editingIssue) return;
    const desc = editingIssue.desc.trim();
    if (!desc) {
      onToast?.('Vui lòng nhập nội dung phản hồi / lỗi UAT.');
      return;
    }
    const labelObj =
      FEEDBACK_LABELS.find((l) => l.id === editingIssue.labelId) || FEEDBACK_LABELS[0];
    const action = editingIssue.action.trim() || labelObj.autoAction;

    const nextUat = uatList.map((u, i) =>
      i === editingIssue.idx
        ? {
            ...u,
            desc,
            label: labelObj.label,
            lCls: labelObj.lCls,
            action,
          }
        : u
    );

    onPatchProject({
      uat: nextUat,
      logs: [
        `${formatNow()} — Cập nhật phản hồi UAT ${editingIssue.id} [${labelObj.label}].`,
        ...(project.logs || []),
      ],
    });
    setEditingIssue(null);
    onToast?.(`Đã cập nhật phản hồi ${editingIssue.id}.`);
  };

  const handleDeleteIssue = (idx) => {
    const target = uatList[idx];
    if (!target) return;
    const nextUat = uatList.filter((_, i) => i !== idx);
    onPatchProject({
      uat: nextUat,
      logs: [
        `${formatNow()} — Xóa phản hồi UAT ${target.id}.`,
        ...(project.logs || []),
      ],
    });
    onToast?.(`Đã xóa phản hồi ${target.id}.`);
  };

  const toggleTechCheck = (id) => {
    if (!canEdit) return;
    const nextChecks = techChecks.map((c) => (c.id === id ? { ...c, done: !c.done } : c));
    onPatchProject({ techTests: nextChecks });
  };

  const handleAddTechCheck = (e) => {
    e.preventDefault();
    const title = techTitle.trim();
    if (!title) {
      onToast?.('Vui lòng nhập tên hạng mục kiểm thử kỹ thuật.');
      return;
    }
    const newItem = {
      id: nextCode(techChecks, 'tc-', 1),
      title,
      desc: techDesc.trim() || 'Kiểm tra kỹ thuật nội bộ trước khi bàn giao UAT.',
      done: false,
    };
    onPatchProject({
      techTests: [...techChecks, newItem],
      logs: [
        `${formatNow()} — Thêm hạng mục Technical Testing: "${title}".`,
        ...(project.logs || []),
      ],
    });
    setTechTitle('');
    setTechDesc('');
    setShowTechModal(false);
    onToast?.('Đã thêm hạng mục kiểm thử kỹ thuật.');
  };

  const handleDeleteTechCheck = (id) => {
    const target = techChecks.find((c) => c.id === id);
    if (!target) return;
    const nextChecks = techChecks.filter((c) => c.id !== id);
    onPatchProject({
      techTests: nextChecks,
      logs: [
        `${formatNow()} — Xóa hạng mục Technical Testing: "${target.title}".`,
        ...(project.logs || []),
      ],
    });
    onToast?.('Đã xóa hạng mục kiểm thử kỹ thuật.');
  };

  const techDoneCount = techChecks.filter((c) => c.done).length;
  const techPct = techChecks.length ? Math.round((techDoneCount / techChecks.length) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Compact Single-Row Header */}
      <div
        data-comment-zone="Kiểm thử & Nghiệm thu (UAT)"
        className={`${CARD_CLS} px-5 py-3.5 flex flex-wrap items-center justify-between gap-3`}
      >
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <h2 className="text-base font-bold text-slate-800 tracking-tight">
            Kiểm thử & Nghiệm thu (UAT)
          </h2>
          <InfoTip text="Đối chiếu 1-1 từng tiêu chí AC đã chốt cho bản V1, phân loại phản hồi theo 5 nhãn để không trộn lẫn lỗi V1 với yêu cầu mới V2." />
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
              allV1Passed
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-700'
            }`}
          >
            {passedV1Count}/{v1Features.length} tiêu chí V1 đạt
          </span>
          <span className="hidden md:inline text-xs text-slate-400">
            • Đầu mối: <strong className="font-medium text-slate-600">{project.deptLead}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {role !== 'dept' && (
          <button
            type="button"
            onClick={() => onRunAi?.('qa')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/80 text-xs font-medium transition-colors cursor-pointer"
          >
            <Wand2 className="w-3.5 h-3.5 text-sky-500" />
            <span>Sinh Test Case</span>
          </button>
          )}
          <button
            type="button"
            onClick={() => setShowFeedbackModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-medium transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm phản hồi UAT</span>
          </button>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {[
          { idx: 0, label: `Nghiệm thu AC (${passedV1Count}/${v1Features.length})`, icon: ClipboardCheck },
          { idx: 1, label: `Phản hồi & Lỗi UAT (${realUatCount})`, icon: Bug },
          ...(role !== 'dept'
            ? [{ idx: 2, label: `Kiểm thử Kỹ thuật (${techPct}%)`, icon: Wrench }]
            : []),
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

      {/* TAB 0: 1-1 AC Checklist + Sign-off Gate */}
      {activeTab === 0 && (
        <div className="space-y-4">
          {/50 câu/.test(JSON.stringify(project.docs || []) + JSON.stringify(project.comments || [])) &&
            v1Features.length < 10 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">
                Hồ sơ nhắc bộ 50 câu hỏi vàng, nhưng bảng bên dưới chỉ có {v1Features.length} tiêu chí AC của V1.
                Con số 42/50 trong phần góp ý không gắn với bảng này. Chỉ ký khi đủ các dòng AC, không ký theo slide.
              </div>
            )}
          <div data-comment-zone="Checklist Nghiệm thu AC" className={`${CARD_CLS} overflow-hidden`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAFBFD] border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-3 px-4 w-20 whitespace-nowrap">Mã</th>
                    <th className="py-3 px-4 min-w-[260px]">Chức năng & AC</th>
                    <th className="py-3 px-3 w-28 text-center whitespace-nowrap">Đầu việc</th>
                    <th className="py-3 px-3 w-28 text-center whitespace-nowrap">Trạng thái</th>
                    <th className="py-3 px-4 w-48 text-right whitespace-nowrap">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {v1Features.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-400">
                        Chưa có tính năng nào trong phạm vi V1.
                      </td>
                    </tr>
                  ) : (
                    v1Features.map((feat) => {
                      const linked = items.filter((i) => i.feature === feat.id);
                      const linkedDone = linked.filter((i) => i.status === 'done').length;
                      const uatState = normalizeUatState(feat.uat);
                      const loc = `Kiểm thử › ${feat.id}`;
                      const uatBadge =
                        uatState === 'passed'
                          ? { text: 'Đạt ✓', cls: 'bg-emerald-50 text-emerald-700' }
                          : uatState === 'failed'
                            ? { text: 'Có lỗi', cls: 'bg-rose-50 text-rose-700' }
                            : uatState === 'pending'
                              ? { text: 'Chờ UAT', cls: 'bg-amber-50 text-amber-700' }
                              : { text: 'Chưa mở', cls: 'bg-slate-100 text-slate-500' };

                      return (
                        <tr
                          key={feat.id}
                          data-comment-zone={`Checklist Nghiệm thu AC › ${feat.id}`}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-3.5 px-4 align-top font-semibold text-sky-700 whitespace-nowrap">
                            {feat.id}
                          </td>
                          <td className="py-3.5 px-4 align-top space-y-1.5">
                            <div className="font-semibold text-slate-800">{feat.name}</div>
                            <div className="rounded-xl bg-[#FAFBFD] border border-slate-200/70 px-3 py-2 text-[11.5px] text-slate-600">
                              <span className="font-semibold text-sky-700">AC: </span>
                              {feat.ac || 'Đáp ứng đúng luồng nghiệp vụ đã thống nhất.'}
                            </div>
                          </td>
                          <td className="py-3.5 px-3 align-top text-center whitespace-nowrap">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium">
                              {linkedDone}/{linked.length} xong
                            </span>
                          </td>
                          <td className="py-3.5 px-3 align-top text-center whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium ${uatBadge.cls}`}
                            >
                              {uatBadge.text}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1">
                              <CommentPin
                                location={loc}
                                moduleId="uat"
                                count={countComments(loc)}
                                onOpenComment={onOpenComment}
                              />
                              {uatState === 'passed' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 text-xs font-medium text-emerald-700">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Đã đạt
                                </span>
                              ) : (
                              <button
                                type="button"
                                onClick={() => handleMarkPass(feat)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Đạt ✓</span>
                              </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleReportBug(feat)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium transition-colors cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Báo lỗi</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* V1 Sign-Off Gate Card (Strictly Neutral Container) */}
          <div data-comment-zone="Cổng Ký Nghiệm thu V1" className={`${CARD_CLS} p-5`}>
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    project.signedOff
                      ? 'bg-emerald-50 text-emerald-600'
                      : allV1Passed
                        ? 'bg-sky-50 text-sky-600'
                        : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {project.signedOff ? (
                    <ShieldCheck className="w-5 h-5" />
                  ) : allV1Passed ? (
                    <Unlock className="w-5 h-5" />
                  ) : (
                    <Lock className="w-5 h-5" />
                  )}
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-800">
                      Cổng Ký Nghiệm thu V1 (Sign-off)
                    </h3>
                    <InfoTip text="Cổng ký nghiệm thu tự động mở khóa khi 100% tính năng V1 được xác nhận Đạt ✓. Sau khi bàn giao, có thể mở Hotfix V1.0.1 nếu có sự cố phát sinh." />
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                        project.signedOff
                          ? 'bg-emerald-50 text-emerald-700'
                          : allV1Passed
                            ? 'bg-sky-50 text-sky-700'
                            : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {project.signedOff
                        ? 'Đã bàn giao V1.0'
                        : allV1Passed
                          ? 'Sẵn sàng ký'
                          : 'Đang khóa'}
                    </span>
                  </div>
                  {project.signedOff ? (
                    <p className="text-xs text-slate-600 mt-1">
                      Đã ký nghiệm thu bởi <strong className="text-slate-800">{project.deptLead}</strong> — Phiên bản <strong className="text-emerald-700">V1.0</strong> đã chính thức bàn giao.
                    </p>
                  ) : allV1Passed ? (
                    <p className="text-xs text-slate-600 mt-1">
                      Toàn bộ <strong className="text-sky-700">{v1Features.length}/{v1Features.length}</strong> tiêu chí V1 đã đạt — sẵn sàng ký bàn giao V1.0.
                    </p>
                  ) : (
                    <p className="text-xs text-slate-500 mt-1">
                      Đang khóa · Cần đạt đủ {v1Features.length}/{v1Features.length} tiêu chí V1 (hiện tại {passedV1Count}/{v1Features.length}) để mở khóa nút Ký Nghiệm thu.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleSendUatReminder}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/80 text-xs font-medium transition-colors cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5 text-sky-500" />
                  <span>Gửi nhắc UAT</span>
                </button>

                {project.signedOff ? (
                  <button
                    type="button"
                    onClick={handleOpenHotfix}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-medium transition-colors cursor-pointer"
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span>Mở Hotfix V1.0.1</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!allV1Passed}
                    onClick={handleSignOffV1}
                    title={
                      allV1Passed
                        ? 'Ký nghiệm thu & bàn giao V1.0'
                        : 'Cần xác nhận Đạt ✓ cho 100% tính năng V1 trước khi ký'
                    }
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium transition-colors ${
                      allV1Passed
                        ? 'bg-sky-500 hover:bg-sky-600 text-white cursor-pointer'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Ký Nghiệm thu V1</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: 5-Label Feedback & UAT Issues */}
      {activeTab === 1 && (
        <div data-comment-zone="Phản hồi & Lỗi UAT" className={`${CARD_CLS} overflow-hidden`}>
          <div className="flex items-center justify-between gap-2 px-5 py-3 bg-[#FAFBFD] border-b border-slate-100">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <span>Danh sách phản hồi & lỗi UAT ({realUatCount})</span>
              <InfoTip text="Lỗi nghiêm trọng hoặc thiếu yêu cầu sẽ tự động tạo đầu việc sửa lỗi trên Gantt/Kanban; Yêu cầu mới tự chuyển thành Change Request (V2)." />
            </div>
            <button
              type="button"
              onClick={() => setShowFeedbackModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-medium transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm phản hồi</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAFBFD] border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-4 w-20 whitespace-nowrap">Mã</th>
                  <th className="py-3 px-4 min-w-[260px]">Nội dung phản hồi</th>
                  <th className="py-3 px-4 w-40 whitespace-nowrap">Phân loại</th>
                  <th className="py-3 px-4 min-w-[200px]">Hướng xử lý</th>
                  <th className="py-3 px-4 w-28 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {uatList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-400">
                      Chưa có phản hồi hoặc lỗi UAT nào.
                    </td>
                  </tr>
                ) : (
                  uatList.map((u, idx) => {
                    const loc = `Kiểm thử › ${u.id}`;
                    return (
                      <tr
                        key={`${u.id}-${idx}`}
                        data-comment-zone={`Phản hồi & Lỗi UAT › ${u.id}`}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="py-3.5 px-4 font-semibold text-sky-700 whitespace-nowrap">{u.id}</td>
                        <td className="py-3.5 px-4 font-medium text-slate-800">
                          <div className="flex items-center gap-3">
                            {u.image && (
                              <button
                                type="button"
                                onClick={() =>
                                  setLightboxImage({
                                    src: u.image,
                                    title: `${u.id} — ${u.desc}`,
                                  })
                                }
                                title="Xem ảnh chụp màn hình"
                                className="shrink-0 rounded-lg overflow-hidden border border-slate-200/70 hover:opacity-85 transition-opacity cursor-pointer"
                              >
                                <img
                                  src={u.image}
                                  alt={`Minh chứng ${u.id}`}
                                  className="w-10 h-10 rounded-lg object-cover block"
                                />
                              </button>
                            )}
                            <span>{u.desc}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium ${getLabelBadgeStyle(
                              u.lCls
                            )}`}
                          >
                            {u.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-500">{u.action}</td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-0.5">
                            <CommentPin
                              location={loc}
                              moduleId="uat"
                              count={countComments(loc)}
                              onOpenComment={onOpenComment}
                            />
                            {canEdit && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openEditIssueModal(u, idx)}
                                  title="Chỉnh sửa phản hồi"
                                  className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteIssue(idx)}
                                  title="Xóa phản hồi"
                                  className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Technical Testing (Hidden for dept role) */}
      {activeTab === 2 && role !== 'dept' && (
        <div data-comment-zone="Technical Testing" className={`${CARD_CLS} overflow-hidden`}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-3.5 bg-[#FAFBFD] border-b border-slate-100">
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Checklist Kiểm thử Kỹ thuật ({project.techLead})
              </h3>
              <InfoTip text="Kiểm thử nội bộ của đội Công nghệ trước khi mời Phòng ban kiểm thử UAT." />
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="w-28 h-1.5 rounded-full bg-slate-200/80 overflow-hidden">
                <div
                  className="h-full rounded-full bg-sky-400 transition-all duration-300"
                  style={{ width: `${techPct}%` }}
                />
              </div>
              <span className="text-xs font-semibold text-sky-700">
                {techDoneCount}/{techChecks.length} ({techPct}%)
              </span>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setShowTechModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm hạng mục</span>
                </button>
              )}
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {techChecks.length === 0 ? (
              <div className="py-10 px-5 text-center text-xs text-slate-400">
                Chưa có hạng mục kiểm thử kỹ thuật nào.
              </div>
            ) : (
              techChecks.map((item) => (
                <div
                  key={item.id}
                  className="px-5 py-3.5 flex items-start justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => toggleTechCheck(item.id)}
                    className={`flex-1 text-left flex items-start gap-3 ${
                      canEdit ? 'cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    {item.done ? (
                      <CheckSquare className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-300 mt-0.5 shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div
                        className={`text-xs font-medium ${
                          item.done ? 'text-slate-800' : 'text-slate-600'
                        }`}
                      >
                        {item.title}
                      </div>
                      <div className="text-[11.5px] text-slate-400 mt-0.5">{item.desc}</div>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                        item.done
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {item.done ? 'Đã đạt' : 'Chưa xong'}
                    </span>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => handleDeleteTechCheck(item.id)}
                        title="Xóa hạng mục"
                        className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Floating Modal: Thêm phản hồi UAT */}
      {showFeedbackModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-[2px] p-4"
          onClick={() => setShowFeedbackModal(false)}
        >
          <form
            onSubmit={handleLogFeedback}
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200/70 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-semibold text-slate-800">Thêm phản hồi / Lỗi UAT</h3>
                <p className="text-[11px] text-sky-600 mt-0.5">
                  {FEEDBACK_LABELS.find((l) => l.id === fbLabel)?.autoAction}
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

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-2">
                  Phân loại phản hồi (5 nhãn)
                </label>
                <div className="flex flex-wrap gap-2">
                  {FEEDBACK_LABELS.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => setFbLabel(l.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                        fbLabel === l.id
                          ? `${l.badgeCls} ring-2 ring-sky-300`
                          : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/70'
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Liên kết chức năng
                </label>
                <select
                  value={fbFeature || scope[0]?.id || ''}
                  onChange={(e) => setFbFeature(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3 py-2.5 text-xs text-slate-700 focus:outline-none focus:border-sky-400 focus:bg-white"
                >
                  {scope.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.id} — {f.name} ({f.ver})
                    </option>
                  ))}
                  {scope.length === 0 && <option value="F-01">F-01</option>}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Mô tả chi tiết
                </label>
                <textarea
                  rows={4}
                  autoFocus
                  value={fbDesc}
                  onChange={(e) => setFbDesc(e.target.value)}
                  placeholder="Mô tả rõ bước thao tác, kết quả thực tế và mong đợi khi kiểm thử UAT..."
                  className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-sky-400 focus:bg-white transition-colors leading-relaxed"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs font-medium text-slate-700">
                    Ảnh chụp màn hình minh chứng (tùy chọn)
                  </label>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAFBFD] hover:bg-sky-50 text-slate-700 hover:text-sky-700 border border-slate-200/70 text-xs font-medium transition-colors cursor-pointer">
                    <ImageIcon className="w-3.5 h-3.5 text-sky-500" />
                    <span>{fbImage ? 'Đổi ảnh' : 'Tải ảnh lên'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFbImageChange}
                      className="hidden"
                    />
                  </label>
                </div>

                {fbImage && (
                  <div className="rounded-xl bg-[#FAFBFD] border border-slate-200/70 p-2.5 flex items-center gap-3">
                    <img
                      src={fbImage}
                      alt="Xem trước minh chứng UAT"
                      className="w-16 h-12 rounded-lg object-cover border border-slate-200/70 bg-white shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-slate-700 truncate">
                        {fbImageName || 'Ảnh chụp màn hình đã đính kèm'}
                      </div>
                      <span className="text-[11px] text-slate-400">
                        Sẽ hiển thị kèm trong bảng phản hồi UAT
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setFbImage('');
                        setFbImageName('');
                      }}
                      title="Gỡ ảnh"
                      className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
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
                <Plus className="w-3.5 h-3.5" />
                <span>Ghi nhận phản hồi</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Floating Modal: Chỉnh sửa phản hồi / Lỗi UAT */}
      {canEdit && editingIssue && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-[2px] p-4"
          onClick={() => setEditingIssue(null)}
        >
          <form
            onSubmit={handleSaveEditIssue}
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200/70 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-semibold text-slate-800">
                  Chỉnh sửa phản hồi {editingIssue.id}
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Cập nhật nội dung, phân loại nhãn và hướng xử lý UAT.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingIssue(null)}
                className="inline-flex items-center justify-center w-8 h-8 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-2">
                  Phân loại phản hồi (5 nhãn)
                </label>
                <div className="flex flex-wrap gap-2">
                  {FEEDBACK_LABELS.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() =>
                        setEditingIssue((prev) => (prev ? { ...prev, labelId: l.id } : prev))
                      }
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                        editingIssue.labelId === l.id
                          ? `${l.badgeCls} ring-2 ring-sky-300`
                          : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/70'
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Nội dung phản hồi / lỗi
                </label>
                <textarea
                  rows={3}
                  autoFocus
                  value={editingIssue.desc}
                  onChange={(e) =>
                    setEditingIssue((prev) => (prev ? { ...prev, desc: e.target.value } : prev))
                  }
                  placeholder="Nhập nội dung chi tiết phản hồi UAT..."
                  className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-sky-400 focus:bg-white transition-colors leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Hướng xử lý / Trạng thái khắc phục
                </label>
                <input
                  type="text"
                  value={editingIssue.action}
                  onChange={(e) =>
                    setEditingIssue((prev) => (prev ? { ...prev, action: e.target.value } : prev))
                  }
                  placeholder="VD: Đã sửa xong trên Staging, chờ Phòng ban test lại..."
                  className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-sky-400 focus:bg-white transition-colors"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 px-6 py-4 bg-[#FAFBFD] border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingIssue(null)}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-medium transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Lưu thay đổi</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Floating Modal: Thêm hạng mục Technical Testing */}
      {canEdit && showTechModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-[2px] p-4"
          onClick={() => setShowTechModal(false)}
        >
          <form
            onSubmit={handleAddTechCheck}
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200/70 rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-semibold text-slate-800">
                  Thêm hạng mục Kiểm thử Kỹ thuật
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Lưu trực tiếp vào checklist kiểm thử nội bộ của dự án.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTechModal(false)}
                className="inline-flex items-center justify-center w-8 h-8 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Tên hạng mục kiểm thử
                </label>
                <input
                  type="text"
                  autoFocus
                  value={techTitle}
                  onChange={(e) => setTechTitle(e.target.value)}
                  placeholder="VD: Kiểm thử tải đồng thời 500 người dùng..."
                  className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-sky-400 focus:bg-white transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Mô tả / Tiêu chí kiểm tra
                </label>
                <textarea
                  rows={3}
                  value={techDesc}
                  onChange={(e) => setTechDesc(e.target.value)}
                  placeholder="Mô tả điều kiện đạt hoặc phạm vi kiểm thử kỹ thuật..."
                  className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-sky-400 focus:bg-white transition-colors leading-relaxed"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 px-6 py-4 bg-[#FAFBFD] border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowTechModal(false)}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-medium transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm hạng mục</span>
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Lightbox Modal: Inspect UAT Screenshot Evidence */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-[2px] p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200/70 rounded-2xl shadow-xl w-full max-w-4xl overflow-hidden flex flex-col"
          >
            <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-100">
              <div className="flex items-center gap-2 min-w-0">
                <ImageIcon className="w-4 h-4 text-sky-500 shrink-0" />
                <span className="text-xs font-semibold text-slate-800 truncate">
                  {lightboxImage.title}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="inline-flex items-center justify-center w-8 h-8 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-[#FAFBFD] flex items-center justify-center">
              <img
                src={lightboxImage.src}
                alt={lightboxImage.title}
                className="max-h-[75vh] max-w-full rounded-xl object-contain border border-slate-200/70 bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
