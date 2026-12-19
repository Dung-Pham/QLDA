import React, { useState, useMemo } from 'react';
import { daysPastDeadline, formatViDate, taskIsOverdue } from '../dates';
import {
  ListChecks,
  GanttChartSquare,
  Kanban,
  Users,
  Plus,
  X,
  ArrowRight,
  ArrowLeft,
  Link2,
  AlertCircle,
  CheckCircle2,
  UserPlus,
  Pencil,
  Trash2,
  Wand2,
  Search,
  ChevronDown,
  ChevronRight,
  Layers,
  Table2,
} from 'lucide-react';
import { InfoTip, CommentPin } from './ContextualComment';
import { RaciBoard } from './DesignModelBoard';

const CARD_CLS =
  'bg-white border border-slate-200/70 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.03)]';

const STATUS_OPTIONS = [
  { value: 'backlog', label: 'Cần làm', selectCls: 'bg-amber-50 text-amber-700 border-transparent' },
  { value: 'doing', label: 'Đang làm', selectCls: 'bg-sky-50 text-sky-700 border-transparent' },
  { value: 'review', label: 'Chờ Review', selectCls: 'bg-teal-50 text-teal-700 border-transparent' },
  { value: 'waiting', label: 'Chờ phản hồi', selectCls: 'bg-rose-50 text-rose-700 border-transparent' },
  { value: 'blocked', label: 'Bị chặn', selectCls: 'bg-rose-100/80 text-rose-800 border-transparent' },
  { value: 'done', label: 'Hoàn thành', selectCls: 'bg-emerald-50 text-emerald-700 border-transparent' },
];

const KANBAN_COLUMNS = [
  {
    id: 'backlog',
    title: 'Cần làm',
    statuses: ['backlog'],
    targetStatus: 'backlog',
    dotCls: 'bg-amber-400',
    countCls: 'bg-amber-50 text-amber-700',
  },
  {
    id: 'doing',
    title: 'Đang làm',
    statuses: ['doing'],
    targetStatus: 'doing',
    dotCls: 'bg-sky-400',
    countCls: 'bg-sky-50 text-sky-700',
  },
  {
    id: 'review',
    title: 'Review / Test',
    statuses: ['review'],
    targetStatus: 'review',
    dotCls: 'bg-teal-400',
    countCls: 'bg-teal-50 text-teal-700',
  },
  {
    id: 'waiting',
    title: 'Chờ / Bị chặn',
    statuses: ['waiting', 'blocked'],
    targetStatus: 'waiting',
    dotCls: 'bg-rose-400',
    countCls: 'bg-rose-50 text-rose-700',
  },
  {
    id: 'done',
    title: 'Hoàn thành',
    statuses: ['done'],
    targetStatus: 'done',
    dotCls: 'bg-emerald-400',
    countCls: 'bg-emerald-50 text-emerald-700',
  },
];

const WEIGHTS = {
  backlog: 0,
  doing: 0.4,
  review: 0.8,
  waiting: 0.6,
  blocked: 0.2,
  done: 1,
};

function calcProgress(items) {
  if (!items.length) return 0;
  const sum = items.reduce((acc, it) => acc + (WEIGHTS[it.status] ?? 0), 0);
  return Math.round((sum / items.length) * 100);
}

function getNextTaskId(items) {
  let maxNum = 0;
  items.forEach((it) => {
    const m = String(it.id || '').match(/(\d+)/);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > maxNum) maxNum = n;
    }
  });
  return `ST-${String(maxNum + 1).padStart(2, '0')}`;
}

function formatNow() {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `Hôm nay ${hh}:${mm}`;
}

function isTechSide(side) {
  const s = String(side || '').trim().toLowerCase();
  return s === 'tech' || s === 'công nghệ';
}

function normalizeAssigneeName(name) {
  return String(name || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
}

function formatSideLabel(side, deptName) {
  return isTechSide(side) ? 'Công nghệ' : side === 'dept' ? deptName || 'Phòng ban' : side || 'Phòng ban';
}

function getGanttBounds(items) {
  const dateTimestamps = [];
  items.forEach((it) => {
    [it.start, it.end].forEach((val) => {
      if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}/.test(val)) {
        const ts = Date.parse(val);
        if (!Number.isNaN(ts)) dateTimestamps.push(ts);
      }
    });
  });
  if (dateTimestamps.length === 0) return null;
  const minTs = Math.min(...dateTimestamps);
  const maxTs = Math.max(...dateTimestamps);
  const spanDays = Math.max(1, Math.round((maxTs - minTs) / 86400000) + 1);
  return { minTs, spanDays };
}

function toGanttDayRange(item, bounds) {
  const numStart = Number(item.start);
  const numEnd = Number(item.end);
  if (!Number.isNaN(numStart) && !Number.isNaN(numEnd) && typeof item.start !== 'string') {
    const s = Math.max(1, Math.min(28, numStart || 1));
    const e = Math.max(s, Math.min(28, numEnd || s));
    return { start: s, end: e, label: `N${s}–N${e}` };
  }
  if (bounds && typeof item.start === 'string' && /^\d{4}-\d{2}-\d{2}/.test(item.start)) {
    const sTs = Date.parse(item.start);
    const eTs = Date.parse(item.end || item.start);
    if (!Number.isNaN(sTs) && !Number.isNaN(eTs)) {
      const s = Math.max(1, Math.min(28, Math.round(((sTs - bounds.minTs) / 86400000 / bounds.spanDays) * 27) + 1));
      const e = Math.max(s, Math.min(28, Math.round(((eTs - bounds.minTs) / 86400000 / bounds.spanDays) * 27) + 1));
      return { start: s, end: e, label: `${formatViDate(item.start)} → ${formatViDate(item.end || item.start)}` };
    }
  }
  const s = Math.max(1, Math.min(28, numStart || 1));
  const e = Math.max(s, Math.min(28, numEnd || s));
  return { start: s, end: e, label: `N${s}–N${e}` };
}

const SPRINT_PRESETS = ['Sprint 0', 'Sprint 1', 'Sprint 2', 'Sprint 3', 'Hotfix'];
const UNASSIGNED_SPRINT = 'Chưa xếp Sprint';

function getSprintSortRank(name) {
  if (name === UNASSIGNED_SPRINT) return [3, 0, name];
  const m = String(name).match(/^sprint\s*(\d+)/i);
  if (m) return [0, parseInt(m[1], 10), name];
  if (/hotfix/i.test(name)) return [2, 0, name];
  return [1, 0, name];
}

function groupTasksBySprint(taskList) {
  const map = new Map();
  taskList.forEach((it) => {
    const key = (it.sprint && String(it.sprint).trim()) || UNASSIGNED_SPRINT;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(it);
  });

  return Array.from(map.entries())
    .sort(([a], [b]) => {
      const ra = getSprintSortRank(a);
      const rb = getSprintSortRank(b);
      if (ra[0] !== rb[0]) return ra[0] - rb[0];
      if (ra[1] !== rb[1]) return ra[1] - rb[1];
      return ra[2].localeCompare(rb[2], 'vi');
    })
    .map(([sprint, tasks]) => {
      const doneCount = tasks.filter((t) => t.status === 'done').length;
      return {
        sprint,
        tasks,
        doneCount,
        totalCount: tasks.length,
      };
    });
}

function getGanttBarClasses(status) {
  if (status === 'done') return 'bg-emerald-100 text-emerald-800';
  if (status === 'doing' || status === 'review') return 'bg-sky-100 text-sky-800';
  if (status === 'waiting' || status === 'blocked') return 'bg-rose-100 text-rose-800';
  return 'bg-amber-100 text-amber-800';
}

export default function AgileBoard({
  project,
  role,
  onPatchProject,
  onRunAi,
  onToast,
  onOpenComment,
}) {
  const [activeTab, setActiveTab] = useState(0);
  const [sideFilter, setSideFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [groupBySprint, setGroupBySprint] = useState(true);
  const [collapsedSprints, setCollapsedSprints] = useState({});
  const [draggingTaskId, setDraggingTaskId] = useState(null);
  const [dragOverColId, setDragOverColId] = useState(null);

  // Floating Modal: Add / Edit Task
  const [taskModal, setTaskModal] = useState({ open: false, mode: 'add', taskId: null });
  const [taskForm, setTaskForm] = useState({
    title: '',
    feature: '',
    sprint: 'Sprint 2',
    isCustomSprint: false,
    assignee: '',
    start: 15,
    end: 21,
    dep: '',
    status: 'backlog',
  });

  // Floating Modal: Add Member
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [memberName, setMemberName] = useState('');
  const [memberRole, setMemberRole] = useState('');
  const [memberSide, setMemberSide] = useState('Công nghệ');
  const [memberPerm, setMemberPerm] = useState('Thực hiện công việc & Tech Test');

  const items = project?.items || [];
  const scope = project?.scope || [];
  const members = project?.members || [];
  const canEdit = role !== 'dept';

  const assigneeOptions = useMemo(() => {
    const map = new Map();
    const addOption = (rawName, side) => {
      const clean = normalizeAssigneeName(rawName);
      if (clean && !map.has(clean)) {
        map.set(clean, side);
      }
    };
    members.forEach((m) => addOption(m.name, isTechSide(m.side) ? 'Công nghệ' : 'Phòng ban'));
    if (project?.techLead) addOption(project.techLead, 'Công nghệ');
    if (project?.deptLead) addOption(project.deptLead, 'Phòng ban');
    return Array.from(map.entries()).map(([name, side]) => ({ name, side }));
  }, [members, project?.techLead, project?.deptLead]);

  const progress = calcProgress(items);
  const doneCount = items.filter((i) => i.status === 'done').length;
  const ganttBounds = useMemo(() => getGanttBounds(items), [items]);

  const sprintOptions = useMemo(() => {
    const set = new Set(SPRINT_PRESETS);
    items.forEach((it) => {
      const s = it.sprint && String(it.sprint).trim();
      if (s) set.add(s);
    });
    return Array.from(set);
  }, [items]);

  const searchFilteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter((it) => {
      const hay = [it.id, it.title, it.assignee, it.feature, it.sprint]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [items, searchQuery]);

  const filteredItems = useMemo(() => {
    if (sideFilter === 'dept') return searchFilteredItems.filter((i) => !isTechSide(i.side));
    if (sideFilter === 'tech') return searchFilteredItems.filter((i) => isTechSide(i.side));
    return searchFilteredItems;
  }, [searchFilteredItems, sideFilter]);

  const groupedFilteredItems = useMemo(
    () => groupTasksBySprint(filteredItems),
    [filteredItems]
  );

  const groupedGanttItems = useMemo(
    () => groupTasksBySprint(searchFilteredItems),
    [searchFilteredItems]
  );

  const toggleSprintCollapse = (sprintName) => {
    setCollapsedSprints((prev) => ({
      ...prev,
      [sprintName]: !prev[sprintName],
    }));
  };

  if (!project) return null;

  const countComments = (loc) => (project.comments || []).filter((c) => c.location === loc).length;

  const resolveSideForAssignee = (name) => {
    const clean = normalizeAssigneeName(name);
    const found = assigneeOptions.find((a) => a.name === clean);
    return found ? found.side : 'Công nghệ';
  };

  const openAddTaskModal = () => {
    setTaskForm({
      title: '',
      feature: scope[0]?.id || 'F-01',
      sprint: 'Sprint 2',
      isCustomSprint: false,
      assignee: assigneeOptions[0]?.name || normalizeAssigneeName(project.techLead) || 'Tech Lead',
      start: 15,
      end: 21,
      dep: '',
      status: 'backlog',
    });
    setTaskModal({ open: true, mode: 'add', taskId: null });
  };

  const openEditTaskModal = (it) => {
    const range = toGanttDayRange(it, ganttBounds);
    setTaskForm({
      title: it.title || '',
      feature: it.feature || scope[0]?.id || 'F-01',
      sprint: (it.sprint && String(it.sprint).trim()) || (range.start <= 14 ? 'Sprint 1' : 'Sprint 2'),
      isCustomSprint: false,
      assignee: normalizeAssigneeName(it.assignee) || assigneeOptions[0]?.name || '',
      start: range.start,
      end: range.end,
      dep: it.dep || '',
      status: it.status || 'backlog',
    });
    setTaskModal({ open: true, mode: 'edit', taskId: it.id });
  };

  const closeTaskModal = () => {
    setTaskModal({ open: false, mode: 'add', taskId: null });
  };

  const handleSubmitTaskModal = (e) => {
    e.preventDefault();
    const title = taskForm.title.trim();
    if (!title) {
      onToast?.('Vui lòng nhập tên công việc.');
      return;
    }
    const startDay = Math.max(1, Math.min(28, Number(taskForm.start) || 1));
    const endDay = Math.max(startDay, Math.min(28, Number(taskForm.end) || startDay));
    const chosenFeature = taskForm.feature || scope[0]?.id || 'F-01';
    const chosenSprint =
      (taskForm.sprint && String(taskForm.sprint).trim()) ||
      (startDay <= 14 ? 'Sprint 1' : 'Sprint 2');
    const chosenAssignee =
      normalizeAssigneeName(taskForm.assignee) ||
      assigneeOptions[0]?.name ||
      normalizeAssigneeName(project.techLead) ||
      'Tech Lead';
    const chosenSide = resolveSideForAssignee(chosenAssignee);

    if (taskModal.mode === 'add') {
      const id = getNextTaskId(items);
      const nextTask = {
        id,
        feature: chosenFeature,
        sprint: chosenSprint,
        title,
        assignee: chosenAssignee,
        side: chosenSide,
        start: startDay,
        end: endDay,
        pts: Math.max(1, Math.round((endDay - startDay + 1) / 2)),
        status: 'backlog',
        dep: taskForm.dep || '',
      };

      onPatchProject({
        items: [...items, nextTask],
        logs: [
          `${formatNow()} — Thêm công việc ${id}: "${title}" (${chosenSprint}, ${chosenAssignee}, N${startDay}–N${endDay}).`,
          ...(project.logs || []),
        ],
      });
      closeTaskModal();
      onToast?.(`Đã thêm ${id} & đồng bộ lên Gantt/Kanban.`);
      return;
    }

    const taskId = taskModal.taskId;
    const nextItems = items.map((it) =>
      it.id === taskId
        ? {
            ...it,
            title,
            feature: chosenFeature,
            sprint: chosenSprint,
            assignee: chosenAssignee,
            side: chosenSide,
            start: startDay,
            end: endDay,
            dep: taskForm.dep === taskId ? '' : taskForm.dep,
            status: taskForm.status,
            late: taskForm.status === 'done' ? false : it.late,
          }
        : it
    );
    onPatchProject({
      items: nextItems,
      logs: [`${formatNow()} — Cập nhật công việc ${taskId}: "${title}".`, ...(project.logs || [])],
    });
    closeTaskModal();
    onToast?.(`Đã lưu thay đổi cho ${taskId}.`);
  };

  const handleUpdateTask = (taskId, patch, toastMsg) => {
    const nextItems = items.map((it) => (it.id === taskId ? { ...it, ...patch } : it));
    onPatchProject({ items: nextItems });
    if (toastMsg) onToast?.(toastMsg);
  };

  const handleDeleteTask = (taskId) => {
    const nextItems = items
      .filter((it) => it.id !== taskId)
      .map((it) => (it.dep === taskId ? { ...it, dep: '' } : it));
    onPatchProject({
      items: nextItems,
      logs: [`${formatNow()} — Xóa công việc ${taskId}.`, ...(project.logs || [])],
    });
    onToast?.(`Đã xóa công việc ${taskId}.`);
  };

  const handleMoveKanban = (task, colIdx, delta) => {
    const nextCol = KANBAN_COLUMNS[colIdx + delta];
    if (!nextCol) return;
    const nextStatus = nextCol.targetStatus;
    const nextItems = items.map((it) =>
      it.id === task.id ? { ...it, status: nextStatus, late: nextStatus === 'done' ? false : it.late } : it
    );
    onPatchProject({
      items: nextItems,
      logs: [`${formatNow()} — Chuyển ${task.id} sang "${nextCol.title}".`, ...(project.logs || [])],
    });
    onToast?.(`Đã chuyển ${task.id} → ${nextCol.title}`);
  };

  const handleDropKanban = (e, targetCol) => {
    e.preventDefault();
    const taskId = e.dataTransfer?.getData('text/plain') || draggingTaskId;
    setDraggingTaskId(null);
    setDragOverColId(null);
    if (!canEdit || !taskId) return;

    const task = items.find((it) => it.id === taskId);
    if (!task) return;
    if (targetCol.statuses.includes(task.status)) return;

    const nextStatus = targetCol.targetStatus;
    const nextItems = items.map((it) =>
      it.id === task.id ? { ...it, status: nextStatus, late: nextStatus === 'done' ? false : it.late } : it
    );
    onPatchProject({
      items: nextItems,
      logs: [`${formatNow()} — Kéo thả ${task.id} sang "${targetCol.title}".`, ...(project.logs || [])],
    });
    onToast?.(`Đã chuyển ${task.id} → ${targetCol.title}`);
  };

  const handleAddMember = (e) => {
    e.preventDefault();
    const name = memberName.trim();
    const roleTitle = memberRole.trim() || 'Thành viên dự án';
    if (!name) {
      onToast?.('Vui lòng nhập họ tên nhân sự.');
      return;
    }
    onPatchProject({
      members: [
        ...members,
        {
          name,
          role: roleTitle,
          side: memberSide,
          perm: memberPerm.trim() || 'Tham gia thực hiện',
        },
      ],
      logs: [`${formatNow()} — Thêm nhân sự "${name}" (${roleTitle}).`, ...(project.logs || [])],
    });
    setMemberName('');
    setMemberRole('');
    setShowMemberModal(false);
    onToast?.(`Đã thêm nhân sự ${name}.`);
  };

  const handleDeleteMember = (idx) => {
    const target = members[idx];
    if (!target) return;
    onPatchProject({
      members: members.filter((_, i) => i !== idx),
      logs: [`${formatNow()} — Gỡ nhân sự "${target.name}" khỏi dự án.`, ...(project.logs || [])],
    });
    onToast?.(`Đã gỡ nhân sự ${target.name}.`);
  };

  const deptCount = items.filter((i) => !isTechSide(i.side)).length;
  const techCount = items.filter((i) => isTechSide(i.side)).length;

  return (
    <div className="space-y-4">
      {/* Compact Single-Row Header */}
      <div
        data-comment-zone="Tổng quan Tiến độ & Đầu việc"
        className={`${CARD_CLS} px-5 py-3.5 flex flex-wrap items-center justify-between gap-3`}
      >
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-800 tracking-tight">
              Đầu việc, Gantt & Kanban
            </h2>
            <InfoTip text="Mọi thay đổi tại Đầu việc hoặc Kanban tự động đồng bộ lên Biểu đồ Gantt 4 tuần và tỷ lệ tiến độ chung của dự án." />
          </div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[11px] font-medium">
            {doneCount}/{items.length} xong • {progress}%
          </span>
          <div className="hidden sm:block w-28 h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-sky-400 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {canEdit && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onRunAi?.('pm')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/80 text-xs font-medium transition-colors cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5 text-sky-500" />
              <span>Tự chia đầu việc</span>
            </button>
            <button
              type="button"
              onClick={openAddTaskModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-medium transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm công việc</span>
            </button>
          </div>
        )}
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { idx: 0, label: `Đầu việc (${items.length})`, icon: ListChecks },
            { idx: 1, label: 'Biểu đồ Gantt', icon: GanttChartSquare },
            { idx: 2, label: 'Bảng Kanban', icon: Kanban },
            { idx: 3, label: `Nhân sự (${members.length})`, icon: Users },
            { idx: 4, label: 'RACI', icon: Table2 },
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

        {/* Inline Search + Filter Pills + Sprint Grouping when on Tasks tab */}
        {activeTab === 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm mã, tên việc, người làm..."
                className="w-52 sm:w-56 pl-8 pr-7 py-1.5 rounded-full bg-white border border-slate-200/70 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-sky-400 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  title="Xóa tìm kiếm"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {[
              { id: 'all', label: `Tất cả (${items.length})` },
              { id: 'dept', label: `Phòng ban (${deptCount})` },
              { id: 'tech', label: `Công nghệ (${techCount})` },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setSideFilter(pill.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  sideFilter === pill.id
                    ? 'bg-sky-500 text-white'
                    : 'bg-white text-slate-600 border border-slate-200/70 hover:bg-slate-50'
                }`}
              >
                {pill.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setGroupBySprint((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                groupBySprint
                  ? 'bg-sky-50 text-sky-700 border border-transparent'
                  : 'bg-white text-slate-600 border border-slate-200/70 hover:bg-slate-50'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Gom theo Sprint</span>
            </button>
          </div>
        )}

        {/* Compact Search when on Gantt tab */}
        {activeTab === 1 && (
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm mã, tên việc, người làm..."
              className="w-52 sm:w-60 pl-8 pr-7 py-1.5 rounded-full bg-white border border-slate-200/70 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-sky-400 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                title="Xóa tìm kiếm"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        )}

        {/* Add Member button when on Members tab */}
        {activeTab === 3 && canEdit && (
          <button
            type="button"
            onClick={() => setShowMemberModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-medium transition-colors cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Thêm nhân sự</span>
          </button>
        )}
      </div>

      {/* TAB 0: Tasks Table */}
      {activeTab === 0 && (
        <div data-comment-zone="Đầu việc & Phân công" className={`${CARD_CLS} overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAFBFD] border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-3 w-16 whitespace-nowrap">Mã</th>
                  <th className="py-3 px-2.5 w-20 whitespace-nowrap">CN</th>
                  <th className="py-3 px-3">Đầu việc</th>
                  <th className="py-3 px-2.5 w-44 whitespace-nowrap">Phụ trách</th>
                  <th className="py-3 px-2.5 w-36 text-center whitespace-nowrap">Hạn</th>
                  <th className="py-3 px-2.5 w-32 whitespace-nowrap">Trạng thái</th>
                  <th className="py-3 px-3 w-24 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      Không có công việc nào khớp bộ lọc hiện tại.
                    </td>
                  </tr>
                ) : (() => {
                  const renderTaskRow = (it) => {
                    const statusMeta =
                      STATUS_OPTIONS.find((s) => s.value === it.status) || STATUS_OPTIONS[0];
                    const loc = `Đầu việc › ${it.id}`;
                    const normalizedAssignee = normalizeAssigneeName(it.assignee);
                    const canChangeStatus = role !== 'dept' || !isTechSide(it.side);

                    return (
                      <tr
                        key={it.id}
                        data-comment-zone={`Đầu việc › ${it.id}`}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="py-3.5 px-4 align-middle font-semibold text-sky-700 whitespace-nowrap">
                          {it.id}
                        </td>
                        <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium">
                            {it.feature || 'F-01'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 align-middle">
                          <div className="font-medium text-slate-800 flex items-center gap-1.5 flex-wrap">
                            <span>{it.title}</span>
                            {(it.late || taskIsOverdue(it)) && it.status !== 'done' && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 text-[10px] font-medium">
                                <AlertCircle className="w-3 h-3" />
                                Quá hạn
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${
                                isTechSide(it.side)
                                  ? 'bg-sky-50 text-sky-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {formatSideLabel(it.side, project.dept)}
                            </span>
                            {!groupBySprint && it.sprint && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-medium">
                                {it.sprint}
                              </span>
                            )}
                            {it.dep && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-medium">
                                <Link2 className="w-2.5 h-2.5" />
                                Sau {it.dep}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                          <select
                            value={normalizedAssignee}
                            disabled={!canEdit}
                            onChange={(e) => {
                              const name = e.target.value;
                              handleUpdateTask(
                                it.id,
                                { assignee: name, side: resolveSideForAssignee(name) },
                                `Đã giao ${it.id} cho ${name}`
                              );
                            }}
                            className="w-full min-w-[9.5rem] rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-2.5 py-1.5 text-xs text-slate-700 disabled:opacity-60 focus:outline-none focus:border-sky-400 focus:bg-white"
                          >
                            {normalizedAssignee && !assigneeOptions.some((a) => a.name === normalizedAssignee) && (
                              <option value={normalizedAssignee}>{normalizedAssignee}</option>
                            )}
                            {assigneeOptions.map((a) => (
                              <option key={a.name} value={a.name}>
                                {a.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3.5 px-3 align-middle text-center whitespace-nowrap">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-full font-mono text-[11px] ${
                              taskIsOverdue(it)
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-slate-100/80 text-slate-600'
                            }`}
                          >
                            {formatViDate(it.end)}
                            {taskIsOverdue(it) ? ` · trễ ${daysPastDeadline(it.end)} ngày` : ''}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                          {canChangeStatus ? (
                            <select
                              value={it.status}
                              onChange={(e) => {
                                const nextSt = e.target.value;
                                handleUpdateTask(
                                  it.id,
                                  { status: nextSt, late: nextSt === 'done' ? false : it.late },
                                  `Đã cập nhật trạng thái ${it.id}`
                                );
                              }}
                              className={`w-full rounded-full border px-2.5 py-1 text-xs font-medium focus:outline-none cursor-pointer ${statusMeta.selectCls}`}
                            >
                              {STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span
                              title="Đầu việc nội bộ đội Công nghệ — chỉ xem đối với Phòng ban"
                              className={`inline-flex items-center justify-center w-full rounded-full border px-2.5 py-1 text-xs font-medium opacity-80 cursor-not-allowed select-none ${statusMeta.selectCls}`}
                            >
                              {statusMeta.label}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 align-middle text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-0.5">
                            <CommentPin
                              location={loc}
                              moduleId="plan"
                              count={countComments(loc)}
                              onOpenComment={onOpenComment}
                            />
                            {canEdit && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openEditTaskModal(it)}
                                  title="Chỉnh sửa"
                                  className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTask(it.id)}
                                  title="Xóa công việc"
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
                  };

                  if (!groupBySprint) {
                    return filteredItems.map(renderTaskRow);
                  }

                  return groupedFilteredItems.map((group) => {
                    const isCollapsed = !!collapsedSprints[group.sprint];
                    const pct = group.totalCount
                      ? Math.round((group.doneCount / group.totalCount) * 100)
                      : 0;
                    const allDone = group.totalCount > 0 && group.doneCount === group.totalCount;

                    return (
                      <React.Fragment key={group.sprint}>
                        <tr
                          onClick={() => toggleSprintCollapse(group.sprint)}
                          className="bg-[#F7FAFE] hover:bg-sky-50/70 transition-colors cursor-pointer select-none"
                        >
                          <td colSpan={7} className="py-2.5 px-4">
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2 min-w-0">
                                {isCollapsed ? (
                                  <ChevronRight className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                )}
                                <span className="text-xs font-semibold text-slate-800">
                                  {group.sprint}
                                </span>
                                <span className="text-[11px] text-slate-400">·</span>
                                <span className="text-[11px] font-medium text-slate-500">
                                  {group.doneCount}/{group.totalCount} hoàn thành
                                </span>
                                {allDone && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-medium">
                                    Hoàn tất
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2.5 shrink-0">
                                <div className="hidden sm:block w-20 h-1.5 rounded-full bg-slate-200/70 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all duration-300 ${
                                      allDone ? 'bg-emerald-400' : 'bg-sky-400'
                                    }`}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                                <span className="px-2 py-0.5 rounded-full bg-white text-slate-600 text-[10px] font-medium border border-slate-200/70">
                                  {group.totalCount} việc
                                </span>
                              </div>
                            </div>
                          </td>
                        </tr>
                        {!isCollapsed && group.tasks.map(renderTaskRow)}
                      </React.Fragment>
                    );
                  });
                })()}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 1: Live 4-Week Gantt Chart */}
      {activeTab === 1 && (
        <div data-comment-zone="Biểu đồ Gantt" className={`${CARD_CLS} overflow-hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 bg-[#FAFBFD] border-b border-slate-100">
            <div className="text-xs font-semibold text-slate-700">
              Tiến độ 4 tuần (28 ngày)
            </div>
            <div className="flex flex-wrap items-center gap-3.5 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-300" />
                Hoàn thành
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-300" />
                Đang làm
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-300" />
                Chờ / Chặn
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-300" />
                Cần làm
              </span>
              <span className="inline-flex items-center gap-1.5 text-rose-500 font-medium">
                <span className="w-0.5 h-3 bg-rose-400" />
                Hôm nay
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[820px]">
              <div className="grid grid-cols-12 border-b border-slate-100 bg-[#FAFBFD] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <div className="col-span-4 px-4 py-2.5 border-r border-slate-100">Công việc</div>
                <div className="col-span-2 px-3 py-2.5 border-r border-slate-100">Phụ trách</div>
                <div className="col-span-6 grid grid-cols-4 relative">
                  <div className="px-2 py-2.5 text-center border-r border-slate-100">Tuần 1</div>
                  <div className="px-2 py-2.5 text-center border-r border-slate-100">Tuần 2</div>
                  <div className="px-2 py-2.5 text-center border-r border-slate-100">Tuần 3</div>
                  <div className="px-2 py-2.5 text-center">Tuần 4</div>
                  <div
                    className="absolute top-0 bottom-0 z-20 pointer-events-none"
                    style={{ left: '60%' }}
                  >
                    <span className="absolute top-1 -translate-x-1/2 px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-600 text-[9px] font-semibold whitespace-nowrap">
                      Hôm nay
                    </span>
                  </div>
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {searchFilteredItems.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400">
                    {searchQuery.trim()
                      ? 'Không có công việc nào khớp tìm kiếm hiện tại.'
                      : 'Chưa có công việc nào để hiển thị biểu đồ Gantt.'}
                  </div>
                ) : (
                  groupedGanttItems.map((group) => {
                    const isCollapsed = !!collapsedSprints[group.sprint];
                    const allDone = group.totalCount > 0 && group.doneCount === group.totalCount;
                    const ranges = group.tasks.map((t) => toGanttDayRange(t, ganttBounds));
                    const minStart = Math.min(...ranges.map((r) => r.start));
                    const maxEnd = Math.max(...ranges.map((r) => r.end));
                    const spanLeftPct = ((minStart - 1) / 28) * 100;
                    const spanWidthPct = Math.max(((maxEnd - minStart + 1) / 28) * 100, 7);

                    return (
                      <React.Fragment key={group.sprint}>
                        {/* Collapsible Sprint Subheader Row */}
                        <div
                          onClick={() => toggleSprintCollapse(group.sprint)}
                          className="grid grid-cols-12 items-center bg-[#F7FAFE] hover:bg-sky-50/70 transition-colors cursor-pointer select-none"
                        >
                          <div className="col-span-6 px-4 py-2.5 border-r border-slate-100 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              {isCollapsed ? (
                                <ChevronRight className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                              )}
                              <span className="text-xs font-semibold text-slate-800 truncate">
                                {group.sprint}
                              </span>
                              <span className="text-[11px] text-slate-400">·</span>
                              <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
                                {group.doneCount}/{group.totalCount} hoàn thành
                              </span>
                              {allDone && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-medium shrink-0">
                                  Hoàn tất
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="col-span-6 relative h-9 flex items-center">
                            <div className="absolute inset-0 grid grid-cols-4 pointer-events-none">
                              <div className="border-r border-slate-100/80" />
                              <div className="border-r border-slate-100/80" />
                              <div className="border-r border-slate-100/80" />
                              <div />
                            </div>
                            <div
                              className="absolute top-0 bottom-0 w-px bg-rose-400/70 z-10 pointer-events-none"
                              style={{ left: '60%' }}
                            />
                            <div
                              style={{ left: `${spanLeftPct}%`, width: `${spanWidthPct}%` }}
                              className={`absolute z-10 h-2.5 rounded-full transition-all ${
                                allDone ? 'bg-emerald-200/80' : 'bg-sky-200/80'
                              }`}
                              title={`${group.sprint}: N${minStart}–N${maxEnd} (${group.doneCount}/${group.totalCount} hoàn thành)`}
                            />
                          </div>
                        </div>

                        {!isCollapsed &&
                          group.tasks.map((it) => {
                            const { start, end, label } = toGanttDayRange(it, ganttBounds);
                            const leftPct = ((start - 1) / 28) * 100;
                            const widthPct = Math.max(((end - start + 1) / 28) * 100, 7);
                            const barCls = getGanttBarClasses(it.status);

                            return (
                              <div
                                key={it.id}
                                data-comment-zone={`Biểu đồ Gantt › ${it.id}`}
                                className="grid grid-cols-12 items-center hover:bg-slate-50/60 transition-colors"
                              >
                                <div className="col-span-4 px-4 py-3 border-r border-slate-100">
                                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-800">
                                    <span className="text-sky-700 font-semibold shrink-0">{it.id}</span>
                                    <span className="truncate" title={it.title}>
                                      {it.title}
                                    </span>
                                  </div>
                                  {it.dep && (
                                    <div className="text-[11px] text-amber-600 mt-0.5 flex items-center gap-1">
                                      <Link2 className="w-3 h-3" />
                                      Sau {it.dep}
                                    </div>
                                  )}
                                </div>

                                <div className="col-span-2 px-3 py-3 border-r border-slate-100">
                                  <div className="text-xs text-slate-700 truncate">{it.assignee}</div>
                                  <div className="text-[10px] text-slate-400">
                                    {formatSideLabel(it.side, project.dept)}
                                  </div>
                                </div>

                                <div className="col-span-6 relative h-14 flex items-center">
                                  <div className="absolute inset-0 grid grid-cols-4 pointer-events-none">
                                    <div className="border-r border-slate-100/80" />
                                    <div className="border-r border-slate-100/80" />
                                    <div className="border-r border-slate-100/80" />
                                    <div />
                                  </div>

                                  <div
                                    className="absolute top-0 bottom-0 w-px bg-rose-400/70 z-10 pointer-events-none"
                                    style={{ left: '60%' }}
                                  />

                                  <div
                                    title={`${it.id}: ${it.title} (${label}) — ${it.assignee}`}
                                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                                    onClick={() => canEdit && openEditTaskModal(it)}
                                    className={`absolute z-10 h-7 rounded-lg px-2 flex items-center justify-between text-[11px] font-semibold transition-all ${barCls} ${
                                      canEdit ? 'cursor-pointer hover:brightness-95' : ''
                                    }`}
                                  >
                                    <span className="truncate">{it.id}</span>
                                    <span className="text-[10px] opacity-80 ml-1 shrink-0">
                                      N{start}–{end}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                      </React.Fragment>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 5-Column Kanban Board */}
      {activeTab === 2 && (
        <div
          data-comment-zone="Bảng Kanban"
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3.5 items-start"
        >
          {KANBAN_COLUMNS.map((col, colIdx) => {
            const colItems = items.filter((it) => col.statuses.includes(it.status));
            const isDragOver = dragOverColId === col.id;
            return (
              <div
                key={col.id}
                data-comment-zone={`Bảng Kanban › ${col.title}`}
                onDragOver={(e) => {
                  if (!canEdit) return;
                  e.preventDefault();
                  if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
                  if (dragOverColId !== col.id) setDragOverColId(col.id);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget)) {
                    setDragOverColId((prev) => (prev === col.id ? null : prev));
                  }
                }}
                onDrop={(e) => handleDropKanban(e, col)}
                className={`rounded-2xl border border-slate-200/70 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col min-h-[340px] transition-colors ${
                  isDragOver ? 'bg-sky-50/70' : 'bg-[#FAFBFD]'
                }`}
              >
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-t-2xl bg-white border-b border-slate-100 text-xs font-semibold text-slate-700">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${col.dotCls}`} />
                    <span>{col.title}</span>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${col.countCls}`}>
                    {colItems.length}
                  </span>
                </div>

                <div className="p-2.5 space-y-2.5 flex-1">
                  {colItems.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-[11px] text-slate-400">
                      {isDragOver ? 'Thả công việc vào đây' : 'Trống'}
                    </div>
                  ) : (
                    colItems.map((task) => {
                      const loc = `Kanban › ${task.id}`;
                      const isDragging = draggingTaskId === task.id;
                      return (
                        <div
                          key={task.id}
                          draggable={canEdit}
                          onDragStart={(e) => {
                            if (!canEdit) return;
                            setDraggingTaskId(task.id);
                            e.dataTransfer?.setData('text/plain', task.id);
                            if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
                          }}
                          onDragEnd={() => {
                            setDraggingTaskId(null);
                            setDragOverColId(null);
                          }}
                          data-comment-zone={`Kanban › ${task.id}`}
                          className={`rounded-xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-3 hover:border-slate-300 transition-all space-y-2 ${
                            canEdit ? 'cursor-grab active:cursor-grabbing' : ''
                          } ${isDragging ? 'opacity-50' : ''}`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] font-semibold text-sky-700">{task.id}</span>
                              <span className="px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-medium">
                                {task.feature || 'F-01'}
                              </span>
                            </div>
                            <div className="flex items-center gap-0.5">
                              <CommentPin
                                location={loc}
                                moduleId="plan"
                                count={countComments(loc)}
                                onOpenComment={onOpenComment}
                              />
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() => openEditTaskModal(task)}
                                  title="Chỉnh sửa"
                                  className="inline-flex items-center justify-center w-6 h-6 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="text-xs font-medium text-slate-800 leading-snug">
                            {task.title}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                              {task.assignee}
                            </span>
                            {task.status === 'blocked' && (
                              <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-medium">
                                Bị chặn
                              </span>
                            )}
                            {task.status === 'waiting' && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-medium">
                                Chờ phản hồi
                              </span>
                            )}
                            {task.dep && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700 font-medium">
                                <Link2 className="w-2.5 h-2.5" />
                                {task.dep}
                              </span>
                            )}
                          </div>

                          {canEdit && (
                            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1.5">
                              <button
                                type="button"
                                disabled={colIdx === 0}
                                onClick={() => handleMoveKanban(task, colIdx, -1)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200/80 bg-white hover:bg-slate-50 text-[11px] font-medium text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                              >
                                <ArrowLeft className="w-3 h-3" />
                                <span>Lùi</span>
                              </button>
                              <button
                                type="button"
                                disabled={colIdx === KANBAN_COLUMNS.length - 1}
                                onClick={() => handleMoveKanban(task, colIdx, 1)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-[11px] font-medium text-sky-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                              >
                                <span>Tiếp</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: Members */}
      {activeTab === 3 && (
        <div data-comment-zone="Nhân sự dự án" className={`${CARD_CLS} overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAFBFD] border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-4 min-w-[180px] whitespace-nowrap">Họ và tên</th>
                  <th className="py-3 px-4 w-40 whitespace-nowrap">Vai trò</th>
                  <th className="py-3 px-4 w-32 whitespace-nowrap">Đơn vị</th>
                  <th className="py-3 px-4 min-w-[220px]">Quyền hạn</th>
                  <th className="py-3 px-4 w-36 text-right whitespace-nowrap">Đang phụ trách</th>
                  {canEdit && <th className="py-3 px-4 w-20 text-right whitespace-nowrap">Thao tác</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {members.map((m, idx) => {
                  const assigned = items.filter((i) => i.assignee === m.name);
                  const done = assigned.filter((i) => i.status === 'done').length;
                  return (
                    <tr key={idx} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-slate-800 whitespace-nowrap">{m.name}</td>
                      <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">{m.role}</td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                            isTechSide(m.side)
                              ? 'bg-sky-50 text-sky-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {formatSideLabel(m.side, project.dept)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500">{m.perm}</td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                          {assigned.length} việc ({done} xong)
                        </span>
                      </td>
                      {canEdit && (
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleDeleteMember(idx)}
                            title="Gỡ nhân sự"
                            className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 4 && <RaciBoard project={project} />}

      {/* Floating Modal: Add / Edit Task */}
      {canEdit && taskModal.open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-[2px] p-4"
          onClick={closeTaskModal}
        >
          <form
            onSubmit={handleSubmitTaskModal}
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200/70 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-semibold text-slate-800">
                  {taskModal.mode === 'add'
                    ? 'Thêm công việc mới'
                    : `Chỉnh sửa công việc ${taskModal.taskId}`}
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Tự động đồng bộ lên Bảng Đầu việc, Gantt 4 tuần & Kanban.
                </p>
              </div>
              <button
                type="button"
                onClick={closeTaskModal}
                className="inline-flex items-center justify-center w-8 h-8 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Tên công việc
                </label>
                <input
                  type="text"
                  autoFocus
                  value={taskForm.title}
                  onChange={(e) => setTaskForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Nhập tên đầu việc cần thực hiện..."
                  className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-sky-400 focus:bg-white transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Gắn chức năng
                  </label>
                  <select
                    value={taskForm.feature}
                    onChange={(e) => setTaskForm((f) => ({ ...f, feature: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3 py-2.5 text-xs text-slate-700 focus:outline-none focus:border-sky-400 focus:bg-white"
                  >
                    {scope.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.id} — {f.name?.slice(0, 28)} ({f.ver})
                      </option>
                    ))}
                    {scope.length === 0 && <option value="F-01">F-01</option>}
                    {taskForm.feature && !scope.some((f) => f.id === taskForm.feature) && (
                      <option value={taskForm.feature}>{taskForm.feature}</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Sprint
                  </label>
                  {taskForm.isCustomSprint ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={taskForm.sprint}
                        onChange={(e) => setTaskForm((f) => ({ ...f, sprint: e.target.value }))}
                        placeholder="VD: Sprint 4, Phase 2..."
                        className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-sky-400 focus:bg-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setTaskForm((f) => ({
                            ...f,
                            isCustomSprint: false,
                            sprint: sprintOptions[0] || 'Sprint 1',
                          }))
                        }
                        title="Quay lại danh sách Sprint"
                        className="inline-flex items-center justify-center w-9 h-9 shrink-0 rounded-xl border border-slate-200 bg-white text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <select
                      value={taskForm.sprint}
                      onChange={(e) => {
                        if (e.target.value === '__custom__') {
                          setTaskForm((f) => ({ ...f, isCustomSprint: true, sprint: '' }));
                        } else {
                          setTaskForm((f) => ({ ...f, sprint: e.target.value }));
                        }
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3 py-2.5 text-xs text-slate-700 focus:outline-none focus:border-sky-400 focus:bg-white"
                    >
                      {taskForm.sprint && !sprintOptions.includes(taskForm.sprint) && (
                        <option value={taskForm.sprint}>{taskForm.sprint}</option>
                      )}
                      {sprintOptions.map((sp) => (
                        <option key={sp} value={sp}>
                          {sp}
                        </option>
                      ))}
                      <option value="__custom__">+ Nhập tên Sprint khác...</option>
                    </select>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Người phụ trách
                  </label>
                  <select
                    value={taskForm.assignee}
                    onChange={(e) => setTaskForm((f) => ({ ...f, assignee: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3 py-2.5 text-xs text-slate-700 focus:outline-none focus:border-sky-400 focus:bg-white"
                  >
                    {taskForm.assignee && !assigneeOptions.some((a) => a.name === taskForm.assignee) && (
                      <option value={taskForm.assignee}>{taskForm.assignee}</option>
                    )}
                    {assigneeOptions.map((a) => (
                      <option key={a.name} value={a.name}>
                        {a.name} ({a.side})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Phụ thuộc công việc
                  </label>
                  <select
                    value={taskForm.dep}
                    onChange={(e) => setTaskForm((f) => ({ ...f, dep: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3 py-2.5 text-xs text-slate-700 focus:outline-none focus:border-sky-400 focus:bg-white"
                  >
                    <option value="">Không phụ thuộc</option>
                    {items
                      .filter((it) => it.id !== taskModal.taskId)
                      .map((it) => (
                        <option key={it.id} value={it.id}>
                          {it.id} — {it.title.slice(0, 32)}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Ngày bắt đầu (1–28)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={28}
                    value={taskForm.start}
                    onChange={(e) => setTaskForm((f) => ({ ...f, start: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-sky-400 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Ngày kết thúc (1–28)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={28}
                    value={taskForm.end}
                    onChange={(e) => setTaskForm((f) => ({ ...f, end: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-sky-400 focus:bg-white"
                  />
                </div>
              </div>

              {taskModal.mode === 'edit' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Trạng thái
                  </label>
                  <select
                    value={taskForm.status}
                    onChange={(e) => setTaskForm((f) => ({ ...f, status: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3 py-2.5 text-xs text-slate-700 focus:outline-none focus:border-sky-400 focus:bg-white"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 px-6 py-4 bg-[#FAFBFD] border-t border-slate-100">
              <button
                type="button"
                onClick={closeTaskModal}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-medium transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{taskModal.mode === 'add' ? 'Lưu công việc' : 'Cập nhật'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Floating Modal: Add Member */}
      {canEdit && showMemberModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-[2px] p-4"
          onClick={() => setShowMemberModal(false)}
        >
          <form
            onSubmit={handleAddMember}
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200/70 rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-semibold text-slate-800">Thêm nhân sự dự án</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Nhân sự mới có thể được giao đầu việc ngay trên Gantt & Kanban.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMemberModal(false)}
                className="inline-flex items-center justify-center w-8 h-8 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Họ và tên</label>
                <input
                  type="text"
                  autoFocus
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="Nguyễn Văn A..."
                  className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-sky-400 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Vai trò</label>
                  <input
                    type="text"
                    value={memberRole}
                    onChange={(e) => setMemberRole(e.target.value)}
                    placeholder="QA, BA, Dev..."
                    className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-sky-400 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Đơn vị</label>
                  <select
                    value={memberSide}
                    onChange={(e) => setMemberSide(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3 py-2.5 text-xs text-slate-700 focus:outline-none focus:border-sky-400 focus:bg-white"
                  >
                    <option value="Công nghệ">Công nghệ</option>
                    <option value={project.dept || 'Phòng ban'}>{project.dept || 'Phòng ban'}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Quyền hạn</label>
                <input
                  type="text"
                  value={memberPerm}
                  onChange={(e) => setMemberPerm(e.target.value)}
                  placeholder="Thực hiện công việc & Tech Test"
                  className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-sky-400 focus:bg-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 px-6 py-4 bg-[#FAFBFD] border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowMemberModal(false)}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-medium transition-colors cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Thêm nhân sự</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
