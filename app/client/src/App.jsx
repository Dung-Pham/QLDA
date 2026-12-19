import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Database,
  Download,
  FolderKanban,
  Inbox,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Menu,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  createIntake,
  decideIntake,
  fetchState,
  login,
  patchProject,
  resetDemo,
  runAiAgent,
} from './api';
import { CommentModal, InfoTip, SelectionCommentMenu } from './components/ContextualComment';
import IdeationStudio from './components/IdeationStudio';
import AgileBoard from './components/AgileBoard';
import UatSignoff from './components/UatSignoff';
import ProjectCoreTabs, { calcProjectProgress } from './components/ProjectCoreTabs';
import AiDailyPulse from './components/AiDailyPulse';
import AiOfficeHub from './components/AiOfficeHub';
import AiSettingsPage from './components/AiSettingsPage';
import { TOKEN_STORAGE_KEY } from './api';
import {
  daysPastDeadline,
  formatViDate,
  intakeIsClarifying,
  intakeNeedsDecision,
  projectIsOverdue,
  taskIsOverdue,
} from './dates';

const PROJECT_MODULES = [
  { id: 'ideation', label: '0. Ý tưởng & Trình bày AI' },
  { id: 'overview', label: '1. Tổng quan & Chức năng' },
  { id: 'design', label: '2. Phân tích, Sơ đồ & Kiến trúc' },
  { id: 'schedule', label: '3. Đầu việc, Phân công & Gantt' },
  { id: 'uat', label: '4. Kiểm thử & Nghiệm thu' },
  { id: 'releases', label: '5. Phiên bản & Change Req' },
  { id: 'reports', label: '6. Tổng hợp Ý kiến & Báo cáo' },
];

const QUICK_MODULE_IDS = ['ideation', 'overview', 'schedule', 'uat', 'reports'];

const DEMO_ACCOUNTS = [
  { label: 'Ban quản lý', email: 'admin@qlda.vn' },
  { label: 'Phòng Công nghệ', email: 'tech@qlda.vn' },
  { label: 'Phòng Pháp chế', email: 'phapche@qlda.vn' },
];

const TASK_STATUS_LABEL = {
  backlog: 'Cần làm (Backlog)',
  doing: 'Đang làm',
  review: 'Chờ Review / Tech Test',
  waiting: 'Chờ phản hồi',
  blocked: 'Bị chặn (Blocked)',
  done: 'Hoàn thành (Done)',
};

const USER_STORAGE_KEY = 'qlda_user';

function loadStoredUser() {
  try {
    if (!localStorage.getItem(TOKEN_STORAGE_KEY)) return null;
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.email && parsed.role ? parsed : null;
  } catch {
    return null;
  }
}

function getModulesForProject(project) {
  if (project?.template === 'quick') {
    return PROJECT_MODULES.filter((m) => QUICK_MODULE_IDS.includes(m.id));
  }
  return PROJECT_MODULES;
}

function isIntakePending(req) {
  return intakeNeedsDecision(req);
}

function getBadgeClass(cls) {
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
      return 'bg-slate-100 text-slate-600';
    case 'b-blue':
    case 'info':
    default:
      return 'bg-sky-50 text-sky-700';
  }
}

function getPriorityBadgeClass(priority) {
  switch (priority) {
    case 'Cao':
      return 'bg-rose-50 text-rose-700';
    case 'Thấp':
      return 'bg-slate-100 text-slate-600';
    case 'Trung bình':
    default:
      return 'bg-amber-50 text-amber-700';
  }
}

function formatTodayDate() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

function formatDays(val) {
  if (typeof val === 'number') return `${val} ngày`;
  return val || '0 ngày';
}

function formatNow() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function normalizeName(n) {
  return String(n || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
}

function isV1Feature(ver) {
  const v = String(ver || '').trim().toUpperCase();
  return v === 'V1' || v === 'V1.0';
}

function isUatPassed(uat) {
  const u = String(uat || '').trim().toLowerCase();
  return u === 'passed' || u === 'đạt' || (u.includes('đạt') && !u.includes('chưa'));
}

export default function App() {
  const [currentUser, setCurrentUser] = useState(loadStoredUser);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  const [state, setState] = useState({
    dbMode: 'loading',
    intakeRequests: [],
    projects: [],
    warRoomThreads: [],
    webhookConfig: { url: '', enabled: false },
    aiEngine: 'local',
    aiConfig: null,
    aiRoles: [],
    aiProviders: [],
    aiProviderPresets: null,
    aiLimits: null,
    aiUsage: [],
    aiToolCatalog: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedProject, setExpandedProject] = useState('PRJ-01');
  const [activeView, setActiveView] = useState({
    type: 'global',
    id: 'dashboard',
    projectCode: null,
    moduleId: null,
    subTab: 0,
    navKey: 0,
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dashboardTab, setDashboardTab] = useState(0);
  const [myTasksScope, setMyTasksScope] = useState('mine');
  const [showAllUrgent, setShowAllUrgent] = useState(false);
  const [decisionDraft, setDecisionDraft] = useState(null);
  const [decisionNote, setDecisionNote] = useState('');
  const [myTasksProject, setMyTasksProject] = useState('ALL');
  const [toast, setToast] = useState(null);
  const [reportModal, setReportModal] = useState(null);
  const [commentTarget, setCommentTarget] = useState(null);
  const [busyAction, setBusyAction] = useState(false);

  // Intake modal & form state
  const [intakeModalOpen, setIntakeModalOpen] = useState(false);
  const [reqTitle, setReqTitle] = useState('');
  const [reqDept, setReqDept] = useState('Phòng Pháp chế');
  const [reqPriority, setReqPriority] = useState('Trung bình');
  const [reqProblem, setReqProblem] = useState('');
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [aiDrawerMode, setAiDrawerMode] = useState('chat');

  const role = currentUser?.role || 'dept';

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const loadInitialState = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchState();
      setState({
        dbMode: data.dbMode || 'memory',
        intakeRequests: Array.isArray(data.intakeRequests) ? data.intakeRequests : [],
        projects: Array.isArray(data.projects) ? data.projects : [],
        warRoomThreads: Array.isArray(data.warRoomThreads) ? data.warRoomThreads : [],
        webhookConfig:
          data.webhookConfig && typeof data.webhookConfig === 'object'
            ? { url: data.webhookConfig.url || '', enabled: Boolean(data.webhookConfig.enabled) }
            : { url: '', enabled: false },
        aiEngine: data.aiEngine || 'local',
        aiConfig: data.aiConfig && typeof data.aiConfig === 'object' ? data.aiConfig : null,
        aiRoles: Array.isArray(data.aiRoles) ? data.aiRoles : [],
        aiProviders: Array.isArray(data.aiProviders) ? data.aiProviders : [],
        aiProviderPresets:
          data.aiProviderPresets && typeof data.aiProviderPresets === 'object'
            ? data.aiProviderPresets
            : null,
        aiLimits: data.aiLimits && typeof data.aiLimits === 'object' ? data.aiLimits : null,
        aiUsage: Array.isArray(data.aiUsage) ? data.aiUsage : [],
        aiToolCatalog: Array.isArray(data.aiToolCatalog) ? data.aiToolCatalog : [],
      });
      if (data.projects?.length > 0) {
        setExpandedProject((prev) => prev || data.projects[0].code);
      }
    } catch (err) {
      const message = err.message || 'Không thể kết nối máy chủ QLDA.';
      if (/đăng nhập|401|unauthorized/i.test(message)) {
        localStorage.removeItem(USER_STORAGE_KEY);
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setCurrentUser(null);
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentUser) {
      loadInitialState();
    }
  }, [currentUser, loadInitialState]);

  const performLogin = async (email, password) => {
    setLoginError('');
    setLoginBusy(true);
    try {
      const res = await login(email, password);
      if (res?.ok && res.user) {
        if (res.token) localStorage.setItem(TOKEN_STORAGE_KEY, res.token);
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(res.user));
        setCurrentUser(res.user);
        setActiveView({ type: 'global', id: 'dashboard', projectCode: null, moduleId: null });
        setDashboardTab(0);
        setCommentTarget(null);
        showToast(`Xin chào ${res.user.name}`);
      } else {
        setLoginError(res?.error || 'Sai email hoặc mật khẩu');
      }
    } catch (err) {
      setLoginError(err.message || 'Đăng nhập không thành công');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword) {
      setLoginError('Vui lòng nhập đầy đủ email và mật khẩu');
      return;
    }
    performLogin(loginEmail.trim(), loginPassword);
  };

  const handleQuickDemoLogin = (email) => {
    setLoginEmail(email);
    setLoginPassword('123456');
    performLogin(email, '123456');
  };

  const handleLogout = () => {
    localStorage.removeItem(USER_STORAGE_KEY);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setCurrentUser(null);
    setCommentTarget(null);
    setReportModal(null);
    setActiveView({ type: 'global', id: 'dashboard', projectCode: null, moduleId: null });
    setLoginEmail('');
    setLoginPassword('');
    setLoginError('');
  };

  const visibleProjects = useMemo(() => {
    const all = state.projects || [];
    if (role === 'dept') {
      const userDept = currentUser?.dept || 'Phòng Pháp chế';
      return all.filter(
        (p) => p.dept === userDept || (Array.isArray(p.coDepts) && p.coDepts.includes(userDept))
      );
    }
    return all;
  }, [state.projects, role, currentUser?.dept]);

  const visibleIntake = useMemo(() => {
    const all = state.intakeRequests || [];
    if (role === 'dept') {
      const userDept = currentUser?.dept || 'Phòng Pháp chế';
      return all.filter((r) => r.dept === userDept);
    }
    return all;
  }, [state.intakeRequests, role, currentUser?.dept]);

  const pendingIntakeCount = useMemo(
    () => visibleIntake.filter(isIntakePending).length,
    [visibleIntake]
  );

  const { myExactTasks, teamTasks } = useMemo(() => {
    const exact = [];
    const team = [];
    const meNorm = normalizeName(currentUser?.name).toLowerCase();

    visibleProjects.forEach((p) => {
      (p.items || []).forEach((item, idx) => {
        const assigneeNorm = normalizeName(item.assignee).toLowerCase();
        const isMine = Boolean(meNorm && assigneeNorm && assigneeNorm === meNorm);

        if (role === 'manager') {
          if (item.status !== 'done') {
            team.push({ project: p, item, idx });
            if (isMine) exact.push({ project: p, item, idx });
          }
        } else if (role === 'tech') {
          const isTechTask =
            item.side === 'tech' || item.side === 'Công nghệ' || isMine;
          if (isTechTask && item.status !== 'done') {
            team.push({ project: p, item, idx });
            if (isMine) exact.push({ project: p, item, idx });
          }
        } else {
          const isDeptTask =
            item.side === 'dept' || item.side === 'Phòng ban' || isMine;
          if (isDeptTask) {
            team.push({ project: p, item, idx });
            if (isMine) exact.push({ project: p, item, idx });
          }
        }
      });
    });

    return { myExactTasks: exact, teamTasks: team };
  }, [visibleProjects, role, currentUser?.name]);

  const myTasks = useMemo(() => {
    return myTasksScope === 'mine' ? myExactTasks : teamTasks;
  }, [myTasksScope, myExactTasks, teamTasks]);

  const filteredMyTasks = useMemo(() => {
    const list = myTasksProject === 'ALL' ? myTasks : myTasks.filter(({ project }) => project.code === myTasksProject);
    return [...list].sort(
      (a, b) => daysPastDeadline(b.item?.end) - daysPastDeadline(a.item?.end)
    );
  }, [myTasks, myTasksProject]);

  useEffect(() => {
    if (activeView.type === 'project') {
      const stillVisible = visibleProjects.some((p) => p.code === activeView.projectCode);
      if (!stillVisible) {
        setActiveView({ type: 'global', id: 'dashboard', projectCode: null, moduleId: null });
      }
    }
  }, [visibleProjects, activeView.type, activeView.projectCode]);

  useEffect(() => {
    if (activeView.type === 'global' && activeView.id === 'ai-settings' && role === 'dept') {
      setActiveView({ type: 'global', id: 'dashboard', projectCode: null, moduleId: null });
    }
  }, [activeView.type, activeView.id, role]);

  const activeProject = useMemo(() => {
    if (activeView.type !== 'project') return null;
    return visibleProjects.find((p) => p.code === activeView.projectCode) || null;
  }, [activeView, visibleProjects]);

  const applyServerState = useCallback((res) => {
    if (!res || typeof res !== 'object') return;
    setState((prev) => ({
      dbMode: res.dbMode || prev.dbMode || 'memory',
      intakeRequests: Array.isArray(res.intakeRequests) ? res.intakeRequests : prev.intakeRequests,
      projects: Array.isArray(res.projects) ? res.projects : prev.projects,
      warRoomThreads: Array.isArray(res.warRoomThreads) ? res.warRoomThreads : prev.warRoomThreads,
      webhookConfig:
        res.webhookConfig && typeof res.webhookConfig === 'object'
          ? { url: res.webhookConfig.url || '', enabled: Boolean(res.webhookConfig.enabled) }
          : prev.webhookConfig,
      aiEngine: res.aiEngine || prev.aiEngine || 'local',
      aiConfig: res.aiConfig && typeof res.aiConfig === 'object' ? res.aiConfig : prev.aiConfig,
      aiRoles: Array.isArray(res.aiRoles) ? res.aiRoles : prev.aiRoles,
      aiProviders: Array.isArray(res.aiProviders) ? res.aiProviders : prev.aiProviders,
      aiProviderPresets:
        res.aiProviderPresets && typeof res.aiProviderPresets === 'object'
          ? res.aiProviderPresets
          : prev.aiProviderPresets,
      aiLimits: res.aiLimits && typeof res.aiLimits === 'object' ? res.aiLimits : prev.aiLimits,
      aiUsage: Array.isArray(res.aiUsage) ? res.aiUsage : prev.aiUsage,
      aiToolCatalog: Array.isArray(res.aiToolCatalog) ? res.aiToolCatalog : prev.aiToolCatalog,
    }));
  }, []);

  const handlePatchByCode = useCallback(
    async (code, patch, logMessage) => {
      try {
        const res = await patchProject(code, patch, logMessage);
        applyServerState(res);
        if (res?.autoEscalated) {
          showToast('AI đã tự động báo sự cố mới lên Phòng làm việc chung!', 'warn');
        }
        return res;
      } catch (err) {
        showToast(`Lỗi cập nhật ${code}: ${err.message}`, 'error');
        return null;
      }
    },
    [applyServerState, showToast]
  );

  const handlePatchActiveProject = useCallback(
    async (patch, logMessage) => {
      if (!activeProject) return null;
      return handlePatchByCode(activeProject.code, patch, logMessage);
    },
    [activeProject, handlePatchByCode]
  );

  const handleRunAiActiveProject = useCallback(
    async (agent) => {
      if (!activeProject) return;
      try {
        const res = await runAiAgent(activeProject.code, agent);
        applyServerState(res);
        const labels = {
          ba: 'Đã phân tích & bổ sung Chức năng + AC',
          architect: 'Đã tối ưu Kiến trúc & sơ đồ ERD',
          pm: 'Đã tối ưu Sprint, Đầu việc & Gantt',
          qa: 'Đã sinh Test Case UAT theo tiêu chí AC',
        };
        showToast(labels[agent] || `Đã hoàn tất tác vụ ${agent.toUpperCase()}`);
      } catch (err) {
        showToast(`Lỗi xử lý ${agent}: ${err.message}`, 'error');
      }
    },
    [activeProject, applyServerState, showToast]
  );

  const handleAddContextualComment = useCallback(
    async ({ location, moduleId, quote, tag, text }) => {
      if (!activeProject || !currentUser) return;
      const newComment = {
        id: `CMT-${Date.now()}`,
        author: currentUser.name,
        time: formatNow(),
        location,
        moduleId,
        quote: quote || '',
        tag: tag || 'Góp ý',
        text,
        resolved: false,
      };
      const nextComments = [newComment, ...(activeProject.comments || [])];
      const res = await handlePatchActiveProject(
        { comments: nextComments },
        `${currentUser.name} góp ý tại "${location}" [${newComment.tag}]: "${text}"`
      );
      if (res && !res.autoEscalated) {
        showToast('Đã lưu ý kiến vào mục Tổng hợp Ý kiến');
      }
    },
    [activeProject, currentUser, handlePatchActiveProject, showToast]
  );

  const openGlobal = (id) => {
    setActiveView((prev) => ({
      type: 'global',
      id,
      projectCode: null,
      moduleId: null,
      subTab: 0,
      navKey: (prev.navKey || 0) + 1,
    }));
    setMobileMenuOpen(false);
  };

  const openProjectModule = (projectCode, moduleId, subTab = 0) => {
    setExpandedProject(projectCode);
    setActiveView((prev) => ({
      type: 'project',
      id: null,
      projectCode,
      moduleId,
      subTab: typeof subTab === 'number' ? subTab : 0,
      navKey: (prev.navKey || 0) + 1,
    }));
    setMobileMenuOpen(false);
  };

  const handleGoToTab = useCallback(
    (moduleId) => {
      if (!activeProject) return;
      openProjectModule(activeProject.code, moduleId);
    },
    [activeProject]
  );

  const handleToggleProjectTree = (code) => {
    setExpandedProject((prev) => (prev === code ? null : code));
  };

  const handleOpenProject = (code) => {
    setExpandedProject(code);
    openProjectModule(code, 'overview');
  };

  const handleCreateIntake = async (e) => {
    e.preventDefault();
    if (!reqTitle.trim()) {
      showToast('Vui lòng nhập tên nhu cầu mới', 'warn');
      return;
    }
    setBusyAction(true);
    try {
      const res = await createIntake({
        title: reqTitle.trim(),
        dept: role === 'dept' ? currentUser.dept : reqDept,
        priority: reqPriority,
        createdAt: formatTodayDate(),
        problem: reqProblem.trim() || 'Cần số hóa quy trình nghiệp vụ nhằm giảm thao tác thủ công.',
        owner: currentUser.name,
      });
      applyServerState(res);
      setReqTitle('');
      setReqPriority('Trung bình');
      setReqProblem('');
      setIntakeModalOpen(false);
      showToast('Đã gửi yêu cầu mới');
    } catch (err) {
      showToast(`Không thể gửi yêu cầu: ${err.message}`, 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleDecideIntake = async (reqId, status, cls, templateMode, note) => {
    if (role === 'dept') {
      showToast('Chỉ Ban quản lý hoặc Phòng Công nghệ được thẩm định yêu cầu', 'warn');
      return;
    }
    setBusyAction(true);
    try {
      const res = await decideIntake(reqId, { status, cls, templateMode, note: note || '' });
      applyServerState(res);
      if (res.createdProjectCode) {
        showToast(`Đã duyệt ${reqId} & khởi tạo ${res.createdProjectCode}`);
        openProjectModule(res.createdProjectCode, 'ideation');
      } else {
        showToast(`Đã cập nhật ${reqId}: ${status}`);
      }
    } catch (err) {
      showToast(`Lỗi thẩm định: ${err.message}`, 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleUpdateTaskStatusGlobal = async (project, itemIdx, nextStatus) => {
    const nextItems = (project.items || []).map((it, i) =>
      i === itemIdx ? { ...it, status: nextStatus } : it
    );
    const res = await handlePatchByCode(
      project.code,
      { items: nextItems },
      `${currentUser.name} chuyển trạng thái ${project.items[itemIdx].id} sang "${TASK_STATUS_LABEL[nextStatus]}".`
    );
    if (res && !res.autoEscalated) {
      showToast(`Đã cập nhật ${project.items[itemIdx].id}`);
    }
  };

  const handleSendReminder = async (project) => {
    const webhookOn = Boolean(state.webhookConfig?.enabled && state.webhookConfig?.url);
    const res = await handlePatchByCode(
      project.code,
      {},
      `${currentUser.name} ghi nhắc trong nhật ký cho ${project.deptLead} (${project.waiting}).${
        webhookOn ? ' Đã gọi webhook.' : ' Chưa gửi Zalo/Email.'
      }`
    );
    if (res && !res.autoEscalated) {
      showToast(
        webhookOn
          ? `Đã ghi nhắc và gọi webhook cho ${project.deptLead}`
          : `Đã ghi nhắc vào nhật ký. Chưa gửi Zalo/Email vì webhook đang tắt.`
      );
    }
  };

  const handleResetDemo = async () => {
    if (!window.confirm('Khôi phục toàn bộ dữ liệu mẫu ban đầu?')) return;
    setBusyAction(true);
    try {
      const res = await resetDemo();
      applyServerState(res);
      setActiveView((prev) => ({
        type: 'global',
        id: 'dashboard',
        projectCode: null,
        moduleId: null,
        subTab: 0,
        navKey: (prev.navKey || 0) + 1,
      }));
      showToast('Đã khôi phục dữ liệu mẫu');
    } catch (err) {
      showToast(`Không thể reset dữ liệu: ${err.message}`, 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const openWeeklyReport = () => {
    const today = new Date().toLocaleDateString('vi-VN');
    const avgProg = visibleProjects.length
      ? Math.round(
          visibleProjects.reduce((acc, p) => acc + calcProjectProgress(p), 0) / visibleProjects.length
        )
      : 0;

    const lines = [
      `# BÁO CÁO TUẦN HỆ THỐNG QLDA`,
      `- **Ngày xuất:** ${today}`,
      `- **Người xuất:** ${currentUser.name} (${currentUser.roleLabel})`,
      `- **Phạm vi:** ${role === 'dept' ? currentUser.dept : 'Toàn công ty'} (${visibleProjects.length} dự án)`,
      `- **Tiến độ trung bình:** ${avgProg}%`,
      `- **Yêu cầu chờ thẩm định:** ${pendingIntakeCount}`,
      ``,
      `## 1. Tổng hợp Trạng thái & SLA`,
      `| Mã | Dự án | Phòng ban | Tiến độ việc | Trạng thái | Hạn | Bóng đang ở |`,
      `|---|---|---|---|---|---|---|`,
      ...visibleProjects.map((p) => {
        const lateDays = projectIsOverdue(p) ? daysPastDeadline(p.deadline) : 0;
        return `| ${p.code} | ${p.name} | ${p.dept} | ${calcProjectProgress(p)}% | ${p.status} | ${formatViDate(
          p.deadline
        )}${lateDays ? ` (trễ ${lateDays} ngày)` : ''} | ${p.onHold ? 'Tạm dừng' : p.waiting} |`;
      }),
      ``,
      `## 2. Mốc bàn giao dự kiến`,
      ...visibleProjects.map(
        (p) => `- **${p.code} (${p.name}):** ${p.techLead} & ${p.deptLead} — hạn ${p.deadline}.`
      ),
    ];

    setReportModal({
      title: 'Báo cáo Tuần',
      filename: `Bao-cao-tuan-QLDA-${new Date().toISOString().slice(0, 10)}.md`,
      markdown: lines.join('\n'),
    });
  };

  const openProjectReport = (project) => {
    const today = new Date().toLocaleDateString('vi-VN');
    const prog = calcProjectProgress(project);
    const lines = [
      `# BÁO CÁO DỰ ÁN ${project.code}: ${project.name}`,
      `- **Ngày xuất:** ${today}`,
      `- **Phòng ban chủ trì:** ${project.dept}${project.coDepts?.length ? ` (Phối hợp: ${project.coDepts.join(', ')})` : ''}`,
      `- **Đầu mối Công nghệ:** ${project.techLead}`,
      `- **Đầu mối Phòng ban:** ${project.deptLead}`,
      `- **Trạng thái:** ${project.onHold ? 'Tạm dừng' : project.status} (Giai đoạn ${project.stageIdx}/7)`,
      `- **Tiến độ:** ${prog}%`,
      `- **SLA:** Công nghệ ${formatDays(project.report?.waitTech)} | Phòng ban ${formatDays(project.report?.waitDept)}`,
      ``,
      `## 1. Phạm vi Chức năng (${(project.scope || []).length})`,
      ...(project.scope || []).map(
        (f) => `- **${f.id} [${f.ver}]**: ${f.name} — *UAT: ${f.uat}* (AC: ${f.ac})`
      ),
      ``,
      `## 2. Đầu việc (${(project.items || []).length})`,
      ...(project.items || []).map(
        (it) => `- **${it.id}** [${TASK_STATUS_LABEL[it.status] || it.status}] ${it.title} — ${it.assignee}`
      ),
      ``,
      `## 3. Ý kiến góp ý (${(project.comments || []).length})`,
      ...(project.comments || []).slice(0, 10).map(
        (c) => `- [${c.location || 'Chung'}] **${c.author}** (${c.tag}): ${c.text}${c.resolved ? ' ✓' : ''}`
      ),
      ``,
      `## 4. Nhật ký gần nhất`,
      ...(project.logs || []).slice(0, 8).map((l) => `- ${l}`),
    ];

    setReportModal({
      title: `Báo cáo ${project.code} — ${project.name}`,
      filename: `Bao-cao-${project.code}-${new Date().toISOString().slice(0, 10)}.md`,
      markdown: lines.join('\n'),
    });
  };

  const handleDownloadReport = () => {
    if (!reportModal) return;
    const blob = new Blob([reportModal.markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = reportModal.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Đã tải xuống ${reportModal.filename}`);
  };

  const activeModuleLabel = useMemo(() => {
    if (activeView.type !== 'project') return '';
    return PROJECT_MODULES.find((m) => m.id === activeView.moduleId)?.label || 'Dự án';
  }, [activeView]);

  const breadcrumbText = useMemo(() => {
    if (activeView.type === 'global') {
      const map = {
        dashboard: 'Dashboard Tổng quan',
        mytasks: 'Việc của tôi',
        intake: 'Tiếp nhận Yêu cầu',
        projects: 'Danh sách Dự án',
        'ai-settings': 'Cấu hình AI & Vai trò',
      };
      return { parent: 'Toàn hệ thống', current: map[activeView.id] || 'Dashboard' };
    }
    const mod = PROJECT_MODULES.find((m) => m.id === activeView.moduleId);
    return {
      parent: activeProject ? `${activeProject.code}: ${activeProject.name}` : 'Dự án',
      current: mod?.label || '',
    };
  }, [activeView, activeProject]);

  const avgProgress = visibleProjects.length
    ? Math.round(
        visibleProjects.reduce((acc, p) => acc + calcProjectProgress(p), 0) / visibleProjects.length
      )
    : 0;

  const totalWaitingTasks = visibleProjects.reduce(
    (acc, p) => acc + (p.items || []).filter((i) => i.status === 'waiting' || i.status === 'blocked').length,
    0
  );

  const openWarRoomCount = useMemo(
    () => (state.warRoomThreads || []).filter((t) => t.status === 'open').length,
    [state.warRoomThreads]
  );

  const isMysql = /^mysql/i.test(String(state.dbMode || ''));
  const dbLabel = isMysql
    ? 'MySQL Live'
    : /sqlite/i.test(String(state.dbMode || ''))
    ? 'SQLite Local'
    : `DB: ${state.dbMode}`;

  const urgentActions = useMemo(() => {
    const list = [];
    const pushOverdue = () => {
      visibleProjects.forEach((p) => {
        if (!projectIsOverdue(p)) return;
        const lateDays = daysPastDeadline(p.deadline);
        list.push({
          id: `late-${p.code}`,
          tag: `Trễ ${lateDays} ngày`,
          tagCls: 'bg-rose-50 text-rose-700',
          code: p.code,
          title: `${p.name} — hạn ${formatViDate(p.deadline)}`,
          cta: 'Mở dự án',
          rank: 0,
          onClick: () => openProjectModule(p.code, 'overview'),
        });
      });
    };
    if (role === 'dept') {
      visibleProjects.forEach((p) => {
        (p.scope || []).forEach((f) => {
          if (isV1Feature(f.ver) && !isUatPassed(f.uat)) {
            list.push({
              id: `uat-${p.code}-${f.id}`,
              tag: 'Việc của bạn: nghiệm thu',
              tagCls: 'bg-sky-50 text-sky-700',
              code: p.code,
              title: `${f.id}: ${f.name}`,
              cta: 'Mở Nghiệm thu',
              rank: 1,
              onClick: () => openProjectModule(p.code, 'uat', 0),
            });
          }
        });
        const pendingDocs = (p.docs || []).filter((d) => d.pending);
        const extraBrds = pendingDocs.filter((d) => /^BRD bổ sung/i.test(String(d.title || '')));
        const primaryDocs = pendingDocs.filter((d) => !/^BRD bổ sung/i.test(String(d.title || '')));
        primaryDocs.forEach((d, idx) => {
          list.push({
            id: `doc-${p.code}-${idx}-${d.ver || ''}`,
            tag: 'Tài liệu chờ duyệt',
            tagCls: 'bg-amber-50 text-amber-700',
            code: p.code,
            title: `${d.title} (${d.ver})`,
            cta: 'Xem & Xác nhận',
            rank: 2,
            onClick: () => openProjectModule(p.code, 'design', 3),
          });
        });
        if (extraBrds.length) {
          list.push({
            id: `doc-extra-${p.code}`,
            tag: 'Bản nháp trùng',
            tagCls: 'bg-slate-100 text-slate-600',
            code: p.code,
            title: `${extraBrds.length} BRD bổ sung do AI tạo thêm — gom một mục, không duyệt từng bản`,
            cta: 'Mở tài liệu',
            rank: 4,
            onClick: () => openProjectModule(p.code, 'design', 3),
          });
        }
      });
      pushOverdue();
    } else if (role === 'manager') {
      pushOverdue();
      visibleIntake.filter(isIntakePending).forEach((req) => {
        list.push({
          id: `intake-${req.id}`,
          tag: 'Tiếp nhận mới',
          tagCls: 'bg-amber-50 text-amber-700',
          code: req.id,
          title: `${req.title} (${req.dept})`,
          cta: 'Thẩm định',
          rank: 2,
          onClick: () => openGlobal('intake'),
        });
      });
      visibleProjects.forEach((p) => {
        (p.crs || []).forEach((cr, idx) => {
          if (!/đã duyệt|từ chối|hoàn thành/i.test(String(cr.status || ''))) {
            list.push({
              id: `cr-${p.code}-${cr.id || idx}`,
              tag: 'Change Request',
              tagCls: 'bg-sky-50 text-sky-700',
              code: p.code,
              title: cr.desc || cr.title || `Yêu cầu thay đổi #${idx + 1}`,
              cta: 'Xem CR',
              rank: 3,
              onClick: () => openProjectModule(p.code, 'releases', 1),
            });
          }
        });
      });
      (state.warRoomThreads || [])
        .filter((t) => t.status === 'open')
        .forEach((th) => {
          list.push({
            id: `wr-${th.id}`,
            tag: 'Phòng AI',
            tagCls: 'bg-rose-50 text-rose-700',
            code: th.projectCode,
            title: th.title,
            cta: 'Mở Phòng AI',
            rank: 3,
            onClick: () => {
              setAiDrawerMode('warroom');
              setAiDrawerOpen(true);
            },
          });
        });
    } else if (role === 'tech') {
      pushOverdue();
      visibleProjects.forEach((p) => {
        (p.items || []).forEach((it) => {
          const techSide = it.side === 'tech' || it.side === 'Công nghệ';
          if (!techSide || it.status === 'done') return;
          const late = taskIsOverdue(it);
          if (!late && it.status !== 'blocked' && it.status !== 'waiting' && it.status !== 'review') return;
          list.push({
            id: `tech-${p.code}-${it.id}`,
            tag: late ? `Trễ hạn ${it.id}` : it.status === 'blocked' ? 'Bị chặn' : it.status === 'review' ? 'Chờ review' : 'Chờ phản hồi',
            tagCls: late || it.status === 'blocked' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700',
            code: p.code,
            title: `${it.id}: ${it.title}`,
            cta: 'Mở đầu việc',
            rank: late ? 1 : 2,
            onClick: () => openProjectModule(p.code, 'schedule', 0),
          });
        });
      });
    }
    return list.sort((a, b) => (a.rank ?? 9) - (b.rank ?? 9));
  }, [role, visibleProjects, visibleIntake, state.warRoomThreads]);

  // ==================== LOGIN SCREEN ====================
  if (!currentUser) {
    return (
      <div className="min-h-screen w-full bg-[#F7F9FC] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl border border-slate-200/70 bg-white p-8 shadow-[0_8px_30px_rgba(37,99,235,0.06)]">
          <div className="flex flex-col items-center text-center mb-7">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E0EEFF] text-[#2563EB] mb-3.5">
              <Layers className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-800">QLDA Portal</h1>
            <p className="mt-1 text-xs text-slate-400">Đăng nhập vào không gian quản trị dự án</p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">Email công việc</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="name@qlda.vn"
                  autoComplete="email"
                  className="w-full rounded-xl border border-slate-200/80 bg-[#FAFBFD] pl-10 pr-3.5 py-2.5 text-sm text-slate-700 placeholder:text-slate-400 focus:border-[#93C5FD] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#E0EEFF] transition"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">Mật khẩu</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••"
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-slate-200/80 bg-[#FAFBFD] pl-10 pr-3.5 py-2.5 text-sm text-slate-700 placeholder:text-slate-400 focus:border-[#93C5FD] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#E0EEFF] transition"
                />
              </div>
            </div>

            {loginError && (
              <div className="flex items-center gap-2 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loginBusy}
              className="w-full rounded-xl bg-sky-500 hover:bg-sky-600 py-2.5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(15,23,42,0.06)] transition disabled:opacity-60 cursor-pointer"
            >
              {loginBusy ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>
          </form>

          <div className="mt-7 border-t border-slate-100 pt-5">
            <div className="mb-2.5 flex items-center justify-between text-[11px] text-slate-400">
              <span>Tài khoản dùng thử (1 chạm)</span>
              <span className="font-mono text-slate-400">Pass: 123456</span>
            </div>
            <div className="space-y-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={loginBusy}
                  onClick={() => handleQuickDemoLogin(acc.email)}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200/70 bg-[#F7F9FC] px-3.5 py-2 text-left text-xs text-slate-600 transition hover:bg-[#EDF4FC] hover:text-sky-700 cursor-pointer"
                >
                  <span className="font-medium">{acc.label}</span>
                  <span className="font-mono text-[11px] text-slate-400">{acc.email}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== SIDEBAR ====================
  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-[#F2F6FB] text-[#334155]">
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-slate-200/70 px-4 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E0EEFF] text-[#2563EB]">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight text-slate-800">QLDA Portal</div>
            <div className="text-[11px] text-slate-400">Quản lý Dự án Nội bộ</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-slate-600 lg:hidden cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div>
          <div className="mb-2 px-2.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Toàn hệ thống
          </div>
          <nav className="space-y-1">
            {[
              { id: 'dashboard', label: 'Dashboard Tổng quan', icon: LayoutDashboard },
              { id: 'mytasks', label: 'Việc của tôi', icon: ClipboardList, count: myExactTasks.length },
              { id: 'intake', label: 'Tiếp nhận Yêu cầu', icon: Inbox, count: pendingIntakeCount },
              { id: 'projects', label: 'Danh sách Dự án', icon: FolderKanban, count: visibleProjects.length },
              ...(role !== 'dept'
                ? [{ id: 'ai-settings', label: 'Cấu hình AI & Vai trò', icon: SlidersHorizontal }]
                : []),
            ].map((item) => {
              const Icon = item.icon;
              const isActive = activeView.type === 'global' && activeView.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openGlobal(item.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] font-medium transition cursor-pointer ${
                    isActive
                      ? 'bg-[#E0EEFF] text-[#2563EB]'
                      : 'text-slate-600 hover:bg-white/80 hover:text-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#2563EB]' : 'text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.count !== undefined && (
                    <span
                      className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        isActive ? 'bg-white/90 text-[#2563EB]' : 'bg-white/70 text-slate-500'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Project Tree */}
        <div>
          <div className="mb-2 flex items-center justify-between px-2.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
            <span>Dự án ({visibleProjects.length})</span>
          </div>
          <div className="space-y-1">
            {visibleProjects.map((p) => {
              const isOpen = expandedProject === p.code;
              const mods = getModulesForProject(p);
              const isProjectActive = activeView.type === 'project' && activeView.projectCode === p.code;

              return (
                <div key={p.code}>
                  <div
                    className={`flex w-full items-center justify-between rounded-xl px-1.5 py-1 text-left text-xs font-medium transition ${
                      isProjectActive
                        ? 'bg-white text-slate-800 shadow-[0_1px_3px_rgba(15,23,42,0.04)]'
                        : 'text-slate-600'
                    }`}
                  >
                    <span className="flex items-center gap-0.5 min-w-0 flex-1">
                      <button
                        type="button"
                        aria-label={isOpen ? `Thu gọn ${p.code}` : `Mở cây ${p.code}`}
                        onClick={() => handleToggleProjectTree(p.code)}
                        className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-slate-700 cursor-pointer"
                      >
                        {isOpen ? (
                          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenProject(p.code)}
                        className="min-w-0 flex-1 truncate rounded-lg px-1 py-1 text-left hover:text-slate-900 cursor-pointer"
                      >
                        <span className="font-semibold text-[#2563EB]">{p.code}</span>{' '}
                        <span>{p.name}</span>
                      </button>
                    </span>
                    <span className="ml-1.5 flex shrink-0 items-center gap-1">
                      {projectIsOverdue(p) && (
                        <span className="rounded-md bg-rose-50 px-1.5 py-0.5 text-[10px] font-medium text-rose-700">
                          Trễ
                        </span>
                      )}
                      <span className="rounded-md bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-700">
                        {p.template === 'quick' ? 'Nhanh' : 'Chuẩn'}
                      </span>
                    </span>
                  </div>

                  {isOpen && (
                    <div className="mt-1 ml-3.5 space-y-0.5 border-l border-slate-200/80 pl-2.5">
                      {mods.map((m) => {
                        const modActive = isProjectActive && activeView.moduleId === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => openProjectModule(p.code, m.id)}
                            className={`flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-xs transition cursor-pointer ${
                              modActive
                                ? 'bg-[#E0EEFF] text-[#2563EB] font-medium'
                                : 'text-slate-500 hover:bg-white/80 hover:text-slate-800'
                            }`}
                          >
                            <span className="truncate">{m.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sidebar User Footer + Subtle Reset (Non-Dept) + Logout */}
      <div className="border-t border-slate-200/70 bg-white/60 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E0EEFF] text-xs font-semibold text-[#2563EB]">
              {currentUser.name.split(' ').slice(-1)[0].charAt(0)}
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-slate-800">{currentUser.name}</div>
              <div className="truncate text-[11px] text-slate-500">{currentUser.roleLabel}</div>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {role === 'manager' && (
              <button
                type="button"
                disabled={busyAction}
                onClick={handleResetDemo}
                title="Khôi phục dữ liệu mẫu"
                aria-label="Khôi phục dữ liệu mẫu"
                className="no-print h-8 w-8 rounded-lg inline-flex items-center justify-center text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 cursor-pointer disabled:opacity-50"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              title="Đăng xuất"
              aria-label="Đăng xuất"
              className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 cursor-pointer shrink-0"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  // Common props passed to all 4 project child components
  const projectChildProps = activeProject
    ? {
        project: activeProject,
        role: currentUser.role,
        currentUser,
        onPatchProject: handlePatchActiveProject,
        onRunAi: handleRunAiActiveProject,
        onGoToTab: handleGoToTab,
        onOpenComment: (target) => setCommentTarget(target),
        onOpenReport: openProjectReport,
        onToast: showToast,
      }
    : null;

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F7F9FC] text-[#334155]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-72 shrink-0 border-r border-slate-200/70 lg:block">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-slate-900/20 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-72 max-w-[85vw] h-full shadow-xl border-r border-slate-200/70"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Clean Minimal Header (NO role switcher!) */}
        <header className="no-print flex items-center justify-between gap-3 border-b border-slate-200/70 bg-white/90 backdrop-blur-xs px-4 py-3 lg:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-slate-200/80 p-2 text-slate-600 hover:bg-[#F2F6FB] lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="hidden sm:inline text-slate-400 truncate">{breadcrumbText.parent}</span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <span className="font-semibold text-slate-800 truncate">{breadcrumbText.current}</span>
            </div>
            {activeView.type === 'project' && (
              <InfoTip text="Bôi đen đoạn chữ hoặc chuột phải vào bất kỳ mục nào để để lại góp ý kèm trích dẫn." />
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {role !== 'dept' && (
              <span
                className={`hidden md:inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                  isMysql ? 'bg-emerald-50 text-emerald-700' : 'bg-sky-50 text-sky-700'
                }`}
              >
                <Database className="h-3.5 w-3.5" />
                {dbLabel}
              </span>
            )}

            <button
              type="button"
              onClick={() => {
                setAiDrawerMode('warroom');
                setAiDrawerOpen(true);
              }}
              title="Mở Phòng làm việc chung của các AI"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/70 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-sky-50 hover:text-sky-700 cursor-pointer"
            >
              <Users className="h-3.5 w-3.5 text-sky-600" />
              <span className="hidden sm:inline">Phòng AI</span>
              {openWarRoomCount > 0 && (
                <span className="inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-rose-50 px-1.5 text-[10px] font-semibold text-rose-600">
                  {openWarRoomCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setAiDrawerMode('chat');
                setAiDrawerOpen(true);
              }}
              title="Mở Box Chat với từng AI"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] px-3.5 py-1.5 text-xs font-medium text-white transition cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Trợ lý AI</span>
            </button>

            <div className="hidden sm:block h-4 w-px bg-slate-200/80 mx-0.5" />

            {role === 'manager' && (
              <button
                type="button"
                disabled={busyAction}
                onClick={handleResetDemo}
                title="Khôi phục dữ liệu mẫu"
                aria-label="Khôi phục dữ liệu mẫu"
                className="no-print h-8 w-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:bg-[#F2F6FB] hover:text-[#2563EB] transition cursor-pointer disabled:opacity-50"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={handleLogout}
              title="Đăng xuất"
              aria-label="Đăng xuất"
              className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <div className="mx-auto max-w-[1440px]">
            {loading ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/70 bg-white py-20 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <RefreshCw className="h-6 w-6 animate-spin text-sky-500" />
                <p className="mt-3 text-sm text-slate-500">Đang tải dữ liệu...</p>
              </div>
            ) : error ? (
              <div className="rounded-2xl border border-slate-200/70 bg-white p-6 text-center shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <AlertCircle className="mx-auto h-7 w-7 text-rose-500" />
                <h3 className="mt-2 text-sm font-semibold text-slate-800">Không thể kết nối Backend API</h3>
                <p className="mt-1 text-xs text-rose-600">{error}</p>
                <button
                  type="button"
                  onClick={loadInitialState}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 px-4 py-2 text-xs font-medium text-white transition cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Thử lại
                </button>
              </div>
            ) : activeView.type === 'global' && activeView.id === 'dashboard' ? (
              /* ==================== GLOBAL: DASHBOARD ==================== */
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <h1 className="text-lg font-semibold tracking-tight text-slate-800">
                      Dashboard Tổng quan
                    </h1>
                    <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700 whitespace-nowrap">
                      {visibleProjects.length} dự án
                    </span>
                    <InfoTip
                      text={
                        role === 'dept'
                          ? `Hiển thị các dự án thuộc hoặc phối hợp cùng ${currentUser.dept} theo phân quyền tài khoản.`
                          : 'Theo dõi tiến độ thực tế, trạng thái SLA hai phía và truy cập nhanh từng dự án.'
                      }
                    />
                  </div>
                  <button
                    type="button"
                    onClick={openWeeklyReport}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 px-3.5 py-2 text-xs font-medium text-white transition cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Xuất Báo cáo tuần
                  </button>
                </div>

                {/* Dashboard Tabs */}
                <div className="flex flex-wrap items-center gap-1 border-b border-slate-200/70">
                  <button
                    type="button"
                    onClick={() => setDashboardTab(0)}
                    className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold transition cursor-pointer ${
                      dashboardTab === 0
                        ? 'border-sky-500 text-sky-700'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <LayoutDashboard className="h-3.5 w-3.5" />
                    Tổng quan Dự án
                  </button>
                  <button
                    type="button"
                    onClick={() => setDashboardTab(1)}
                    className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold transition cursor-pointer ${
                      dashboardTab === 1
                        ? 'border-sky-500 text-sky-700'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Activity className="h-3.5 w-3.5" />
                    AI Đánh giá Hiệu suất hằng ngày
                  </button>
                </div>

                {dashboardTab === 1 ? (
                  <AiDailyPulse
                    projects={visibleProjects}
                    intakeRequests={visibleIntake}
                    currentUser={currentUser}
                    onOpenProject={(code) => openProjectModule(code, 'overview', 0)}
                    onOpenIntake={() => openGlobal('intake')}
                    onToast={showToast}
                  />
                ) : (
                  <>
                    {/* Compact "Cần bạn xử lý ngay" Action Card */}
                    {urgentActions.length > 0 && (
                      <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                            <Zap className="h-4 w-4 text-sky-500" />
                            <span>Cần bạn xử lý ngay</span>
                            <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700">
                              {urgentActions.length}
                            </span>
                          </div>
                        </div>
                        <div className="divide-y divide-slate-100">
                          {(showAllUrgent ? urgentActions : urgentActions.slice(0, 6)).map((act) => (
                            <div
                              key={act.id}
                              className="flex flex-wrap items-start justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                            >
                              <div className="flex items-start gap-2 min-w-0 flex-1">
                                <span
                                  className={`mt-0.5 inline-flex shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${act.tagCls}`}
                                >
                                  {act.tag}
                                </span>
                                <span className="mt-0.5 shrink-0 font-mono text-xs font-semibold text-sky-600 whitespace-nowrap">
                                  {act.code}
                                </span>
                                <span className="min-w-0 text-xs font-medium leading-snug text-slate-800">
                                  {act.title}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={act.onClick}
                                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-sky-50 hover:bg-sky-100 px-2.5 py-1 text-xs font-medium text-sky-700 transition whitespace-nowrap cursor-pointer"
                              >
                                {act.cta}
                                <ArrowRight className="h-3 w-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                          {urgentActions.length > 6 && (
                            <button
                              type="button"
                              onClick={() => setShowAllUrgent((open) => !open)}
                              className="mt-3 text-xs font-medium text-sky-700 hover:text-sky-800 cursor-pointer"
                            >
                              {showAllUrgent ? 'Thu gọn' : `Xem thêm ${urgentActions.length - 6} việc`}
                            </button>
                          )}
                      </div>
                    )}

                    {/* KPI Grid */}
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  <div className="rounded-2xl border border-rose-100 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                    <div className="text-xs font-medium text-slate-500">Dự án quá hạn</div>
                    <div className="mt-1.5 text-2xl font-semibold text-rose-600">
                      {visibleProjects.filter(projectIsOverdue).length}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-400">So với hạn V1 hôm nay</div>
                  </div>
                  <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                    <div className="text-xs font-medium text-slate-500">Việc cần xử lý</div>
                    <div className="mt-1.5 text-2xl font-semibold text-sky-700">{urgentActions.length}</div>
                    <div className="mt-1 text-[11px] text-slate-400">Đúng vai của bạn</div>
                  </div>
                  <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                    <div className="text-xs font-medium text-slate-500">Yêu cầu chờ duyệt</div>
                    <div className="mt-1.5 text-2xl font-semibold text-amber-600">{pendingIntakeCount}</div>
                    <div className="mt-1 text-[11px] text-slate-400">Không tính bản đang hỏi lại</div>
                  </div>
                  <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                    <div className="text-xs font-medium text-slate-500">Tiến độ việc đã xong</div>
                    <div className={`mt-1.5 text-2xl font-semibold ${visibleProjects.some(projectIsOverdue) ? 'text-amber-600' : 'text-emerald-600'}`}>
                      {avgProgress}%
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${visibleProjects.some(projectIsOverdue) ? 'bg-amber-400' : 'bg-emerald-400'}`}
                        style={{ width: `${avgProgress}%` }}
                      />
                    </div>
                    <div className="mt-1 text-[11px] text-slate-400">Việc đang chờ không tính là xong</div>
                  </div>
                </div>

                {/* Bottleneck Table */}
                <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
                    <div className="flex items-center text-sm font-semibold text-slate-800">
                      <span>Trạng thái & SLA Dự án</span>
                      <InfoTip text="Hạn màu đỏ là đã quá ngày. Nút Ghi nhắc chỉ lưu nhật ký, không gửi Zalo hay email khi webhook đang tắt." />
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-100 bg-[#FAFBFD] text-xs font-medium text-slate-500">
                        <tr>
                          <th className="px-3 py-3 whitespace-nowrap">Mã</th>
                          <th className="px-3 py-3">Tên dự án</th>
                          <th className="px-3 py-3 whitespace-nowrap">Phòng ban</th>
                          <th className="px-3 py-3 whitespace-nowrap">Tiến độ</th>
                          <th className="px-3 py-3 whitespace-nowrap">Trạng thái SLA</th>
                          <th className="px-3 py-3 text-right whitespace-nowrap">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {[...visibleProjects]
                          .sort((a, b) => daysPastDeadline(b.deadline) - daysPastDeadline(a.deadline))
                          .map((p) => {
                          const prog = calcProjectProgress(p);
                          const lateDays = projectIsOverdue(p) ? daysPastDeadline(p.deadline) : 0;
                          return (
                            <tr key={p.code} className={`transition hover:bg-[#F7FAFE] ${lateDays ? 'bg-rose-50/40' : ''}`}>
                              <td className="px-3 py-3 font-semibold text-sky-600 whitespace-nowrap">
                                {p.code}
                              </td>
                              <td className="px-3 py-3">
                                <div className="font-medium text-slate-800 leading-snug">{p.name}</div>
                                <div className={`mt-0.5 text-[11px] ${lateDays ? 'font-medium text-rose-600' : 'text-slate-400'}`}>
                                  Hạn V1: {formatViDate(p.deadline)}
                                  {lateDays ? ` · trễ ${lateDays} ngày` : ''} • {normalizeName(p.techLead)} & {normalizeName(p.deptLead)}
                                </div>
                              </td>
                              <td className="px-3 py-3 text-xs text-slate-600 whitespace-nowrap">
                                <div className="font-medium text-slate-700">{p.dept}</div>
                                {p.coDepts?.length > 0 && (
                                  <div className="text-[11px] text-slate-400">+{p.coDepts.join(', ')}</div>
                                )}
                              </td>
                              <td className="px-3 py-3 whitespace-nowrap">
                                <div className="flex items-center gap-1.5">
                                  <div className="h-1.5 w-12 overflow-hidden rounded-full bg-slate-100">
                                    <div
                                      className={`h-full rounded-full ${lateDays ? 'bg-rose-400' : 'bg-sky-500'}`}
                                      style={{ width: `${prog}%` }}
                                    />
                                  </div>
                                  <span className="text-xs font-medium text-slate-700 tabular-nums">{prog}%</span>
                                </div>
                              </td>
                              <td className="px-3 py-3">
                                <span
                                  className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium leading-tight ${getBadgeClass(
                                    p.onHold ? 'b-gray' : p.waitingClass
                                  )}`}
                                >
                                  {p.onHold ? 'Tạm dừng' : p.waiting}
                                </span>
                              </td>
                              <td className="px-3 py-3 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleSendReminder(p)}
                                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200/70 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                                  >
                                    <Bell className="h-3.5 w-3.5" />
                                    Ghi nhắc
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openProjectModule(p.code, 'overview')}
                                    className="inline-flex items-center gap-1 rounded-xl bg-sky-50 px-2.5 py-1.5 text-xs font-medium text-sky-700 transition hover:bg-sky-100 cursor-pointer"
                                  >
                                    Mở <ArrowRight className="h-3.5 w-3.5" />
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
                  </>
                )}
              </div>
            ) : activeView.type === 'global' && activeView.id === 'mytasks' ? (
              /* ==================== GLOBAL: MY TASKS ==================== */
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <h1 className="text-lg font-semibold tracking-tight text-slate-800">
                      Việc của tôi
                    </h1>
                    <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700">
                      {filteredMyTasks.length} đầu việc
                    </span>
                    <InfoTip text="Mặc định chỉ hiện việc ghi đúng tên bạn. Việc nhóm là danh sách người khác, không phải việc của tài khoản này." />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-xs">
                        <button
                          type="button"
                          onClick={() => setMyTasksScope('mine')}
                          className={`rounded-lg px-3 py-1.5 font-medium transition cursor-pointer ${
                            myTasksScope === 'mine'
                              ? 'bg-white text-sky-700 shadow-2xs'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          Chỉ việc của tôi ({myExactTasks.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setMyTasksScope('team')}
                          className={`rounded-lg px-3 py-1.5 font-medium transition cursor-pointer ${
                            myTasksScope === 'team'
                              ? 'bg-white text-sky-700 shadow-2xs'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          {role === 'dept' ? 'Việc phòng' : 'Toàn nhóm'} ({teamTasks.length})
                        </button>
                      </div>

                    <select
                      value={myTasksProject}
                      onChange={(e) => setMyTasksProject(e.target.value)}
                      className="rounded-xl border border-slate-200/70 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-sky-300 focus:outline-none"
                    >
                      <option value="ALL">Tất cả dự án ({visibleProjects.length})</option>
                      {visibleProjects.map((p) => (
                        <option key={p.code} value={p.code}>
                          {p.code} — {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                  {filteredMyTasks.length === 0 ? (
                    <div className="p-12 text-center">
                      <ClipboardList className="mx-auto h-8 w-8 text-slate-300" />
                      {myTasksScope === 'mine' ? (
                        <>
                          <p className="mt-2 text-sm text-slate-600">
                            Chưa có đầu việc nào ghi tên {currentUser.name}.
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            Tài khoản đăng nhập và người được giao trên dự án đang là hai danh sách khác nhau.
                          </p>
                          {teamTasks.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setMyTasksScope('team')}
                              className="mt-4 rounded-xl bg-sky-50 px-3 py-2 text-xs font-medium text-sky-700 hover:bg-sky-100 cursor-pointer"
                            >
                              Xem {teamTasks.length} việc đang giao cho người khác
                            </button>
                          )}
                        </>
                      ) : (
                        <p className="mt-2 text-sm text-slate-500">Không còn đầu việc trong bộ lọc này.</p>
                      )}
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-slate-100 bg-[#FAFBFD] text-xs font-medium text-slate-500">
                          <tr>
                            <th className="px-3.5 py-3 whitespace-nowrap">Mã DA</th>
                            <th className="px-3.5 py-3">Đầu việc</th>
                            <th className="px-3.5 py-3 whitespace-nowrap">Phụ trách</th>
                            <th className="px-3.5 py-3 whitespace-nowrap">Hạn (Thời gian)</th>
                            <th className="px-3.5 py-3 whitespace-nowrap">Trạng thái</th>
                            <th className="px-3.5 py-3 text-right whitespace-nowrap">Thao tác</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredMyTasks.map(({ project, item, idx }) => {
                            const isUatJump =
                              role === 'dept' || /uat|nghiệm thu/i.test(String(item.title || ''));
                            const lateDays = taskIsOverdue(item) ? daysPastDeadline(item.end) : 0;
                            return (
                              <tr key={`${project.code}-${item.id}`} className={`transition hover:bg-[#F7FAFE] ${lateDays ? 'bg-rose-50/40' : ''}`}>
                                <td className="px-3.5 py-3.5 whitespace-nowrap">
                                  <div className="font-semibold text-sky-600">{project.code}</div>
                                  <div className="text-[11px] text-slate-400">{project.dept}</div>
                                </td>
                                <td className="px-3.5 py-3.5">
                                  <div className="font-medium text-slate-800 leading-snug">
                                    <span className="text-slate-400">{item.id}</span> {item.title}
                                  </div>
                                  <span className="mt-1 inline-flex rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700">
                                    {item.feature}
                                  </span>
                                </td>
                                <td className="px-3.5 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                                  {normalizeName(item.assignee)}
                                </td>
                                <td className="px-3.5 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                                  <div className={`inline-flex items-center gap-1 font-medium tabular-nums ${lateDays ? 'text-rose-700' : 'text-slate-700'}`}>
                                    <Calendar className={`h-3.5 w-3.5 ${lateDays ? 'text-rose-400' : 'text-slate-400'}`} />
                                    {formatViDate(item.end || project.deadline)}
                                    {lateDays ? ` · trễ ${lateDays} ngày` : ''}
                                  </div>
                                  {item.start && (
                                    <div className="text-[11px] text-slate-400 tabular-nums">
                                      Từ {formatViDate(item.start)}
                                    </div>
                                  )}
                                </td>
                                <td className="px-3.5 py-3.5 whitespace-nowrap">
                                  <select
                                    value={item.status}
                                    onChange={(e) => handleUpdateTaskStatusGlobal(project, idx, e.target.value)}
                                    className="rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                                  >
                                    {Object.entries(TASK_STATUS_LABEL).map(([k, v]) => (
                                      <option key={k} value={k}>
                                        {v}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td className="px-3.5 py-3.5 text-right whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      isUatJump
                                        ? openProjectModule(project.code, 'uat', 0)
                                        : openProjectModule(project.code, 'schedule', 0)
                                    }
                                    className="inline-flex items-center gap-1 rounded-xl bg-sky-50 px-2.5 py-1.5 text-xs font-medium text-sky-700 hover:bg-sky-100 cursor-pointer"
                                  >
                                    {isUatJump ? 'Mở Nghiệm thu' : 'Gantt'} <ArrowRight className="h-3.5 w-3.5" />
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
              </div>
            ) : activeView.type === 'global' && activeView.id === 'intake' ? (
              /* ==================== GLOBAL: INTAKE ==================== */
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 min-w-0">
                    <h1 className="text-lg font-semibold tracking-tight text-slate-800 truncate">
                      Tiếp nhận Yêu cầu
                    </h1>
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 whitespace-nowrap">
                      {pendingIntakeCount} chờ duyệt
                    </span>
                    <InfoTip text="Phòng ban gửi nhu cầu nghiệp vụ; Ban quản lý hoặc Phòng Công nghệ thẩm định và khởi tạo dự án Chuẩn hoặc Nhanh." />
                  </div>
                  <button
                    type="button"
                    onClick={() => setIntakeModalOpen(true)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 px-3.5 py-2 text-xs font-medium text-white transition cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Gửi yêu cầu mới
                  </button>
                </div>

                {/* Intake Table */}
                <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-100 bg-[#FAFBFD] text-xs font-medium text-slate-500">
                        <tr>
                          <th className="w-20 px-4 py-3 whitespace-nowrap">Mã</th>
                          <th className="min-w-[240px] px-4 py-3">Yêu cầu & Vấn đề</th>
                          <th className="w-36 px-4 py-3 whitespace-nowrap">Phòng ban</th>
                          <th className="w-28 px-4 py-3 whitespace-nowrap">Mức ưu tiên</th>
                          <th className="w-28 px-4 py-3 whitespace-nowrap">Ngày gửi</th>
                          <th className="w-40 px-4 py-3 whitespace-nowrap">Trạng thái</th>
                          <th className="w-72 px-4 py-3 text-right whitespace-nowrap">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {visibleIntake.map((r) => {
                          const pending = isIntakePending(r);
                          const priorityLabel = r.priority || 'Trung bình';
                          return (
                            <tr key={r.id} className="transition hover:bg-[#F7FAFE]">
                              <td className="w-20 px-4 py-3.5 font-semibold text-sky-600 whitespace-nowrap">
                                {r.id}
                              </td>
                              <td className="min-w-[240px] px-4 py-3.5">
                                <div className="font-medium text-slate-800">{r.title}</div>
                                <div className="mt-0.5 text-xs text-slate-400">
                                  {r.problem} • {r.owner}
                                </div>
                                {r.note && (
                                  <div className="mt-1 text-xs text-amber-700">Ghi chú: {r.note}</div>
                                )}
                              </td>
                              <td className="w-36 px-4 py-3.5 whitespace-nowrap text-slate-600">{r.dept}</td>
                              <td className="w-28 px-4 py-3.5 whitespace-nowrap">
                                <span
                                  className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${getPriorityBadgeClass(
                                    priorityLabel
                                  )}`}
                                >
                                  {priorityLabel}
                                </span>
                              </td>
                              <td className="w-28 px-4 py-3.5 whitespace-nowrap text-xs text-slate-500 tabular-nums">
                                {r.createdAt || '15/12/2026'}
                              </td>
                              <td className="w-40 px-4 py-3.5 whitespace-nowrap">
                                <span
                                  className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${getBadgeClass(
                                    r.cls
                                  )}`}
                                >
                                  {r.status}
                                </span>
                              </td>
                              <td className="w-72 px-4 py-3.5 text-right whitespace-nowrap">
                                {pending || intakeIsClarifying(r) ? (
                                  role === 'dept' ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-500">
                                      <Lock className="h-3 w-3" /> {intakeIsClarifying(r) ? 'Đang được hỏi lại' : 'Chờ thẩm định'}
                                    </span>
                                  ) : (
                                    <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                      <button
                                        type="button"
                                        disabled={busyAction}
                                        onClick={() => {
                                          if (!window.confirm(`Tạo dự án Chuẩn từ ${r.id}?`)) return;
                                          handleDecideIntake(r.id, 'Chấp nhận → Dự án Chuẩn', 'ok', 'standard');
                                        }}
                                        className="rounded-xl bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 transition cursor-pointer"
                                      >
                                        Duyệt (Chuẩn)
                                      </button>
                                      <button
                                        type="button"
                                        disabled={busyAction}
                                        onClick={() => {
                                          if (!window.confirm(`Tạo dự án Nhanh từ ${r.id}?`)) return;
                                          handleDecideIntake(r.id, 'Chấp nhận → Dự án Nhanh', 'info', 'quick');
                                        }}
                                        className="rounded-xl bg-sky-50 px-2.5 py-1.5 text-xs font-medium text-sky-700 hover:bg-sky-100 transition cursor-pointer"
                                      >
                                        Duyệt (Nhanh)
                                      </button>
                                      <button
                                        type="button"
                                        disabled={busyAction}
                                        onClick={() => {
                                          setDecisionNote(r.note || '');
                                          setDecisionDraft({ id: r.id, mode: 'clarify', title: r.title });
                                        }}
                                        className="rounded-xl border border-slate-200/70 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                                      >
                                        Hỏi lại
                                      </button>
                                      <button
                                        type="button"
                                        disabled={busyAction}
                                        onClick={() => {
                                          setDecisionNote('');
                                          setDecisionDraft({ id: r.id, mode: 'reject', title: r.title });
                                        }}
                                        className="rounded-xl bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 transition cursor-pointer"
                                      >
                                        Từ chối
                                      </button>
                                    </div>
                                  )
                                ) : r.createdProjectCode ? (
                                  <button
                                    type="button"
                                    onClick={() => openProjectModule(r.createdProjectCode, 'overview')}
                                    className="inline-flex items-center gap-1 rounded-xl bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-700 hover:bg-sky-100 transition cursor-pointer"
                                  >
                                    Mở {r.createdProjectCode} <ArrowRight className="h-3 w-3" />
                                  </button>
                                ) : (
                                  <span className="text-xs text-slate-400">Đã xử lý</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : activeView.type === 'global' && activeView.id === 'projects' ? (
              /* ==================== GLOBAL: PROJECTS DIRECTORY ==================== */
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 min-w-0">
                    <h1 className="text-lg font-semibold tracking-tight text-slate-800 truncate">
                      Danh sách Dự án
                    </h1>
                    <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700 whitespace-nowrap">
                      {visibleProjects.length} dự án
                    </span>
                    <InfoTip text="Mỗi dự án là một không gian làm việc độc lập với Scope, Thiết kế, Gantt, UAT và Tổng hợp Ý kiến." />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      openGlobal('intake');
                      setIntakeModalOpen(true);
                    }}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 px-3.5 py-2 text-xs font-medium text-white transition cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Tạo từ Yêu cầu
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {visibleProjects.map((p) => {
                    const prog = calcProjectProgress(p);
                    return (
                      <div
                        key={p.code}
                        className="flex flex-col justify-between rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition hover:border-slate-300/80"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700 whitespace-nowrap shrink-0">
                              {p.code}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-medium truncate ${getBadgeClass(
                                p.onHold ? 'b-gray' : p.statusClass
                              )}`}
                            >
                              {p.onHold ? 'Tạm dừng' : p.status}
                            </span>
                          </div>
                          <h3 className="mt-3 text-base font-semibold text-slate-800">{p.name}</h3>
                          <div className="mt-2 space-y-1 text-xs text-slate-500">
                            <div className="flex items-center gap-1.5">
                              <Building2 className="h-3.5 w-3.5 text-slate-400" />
                              <span>
                                {p.dept}
                                {p.coDepts?.length ? ` (+${p.coDepts.join(', ')})` : ''}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <UserCheck className="h-3.5 w-3.5 text-slate-400" />
                              <span>
                                {p.techLead} • {p.deptLead}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 border-t border-slate-100 pt-3">
                          <div className="mb-1.5 flex items-center justify-between text-xs">
                            <span className="text-slate-400">Tiến độ</span>
                            <span className="font-semibold text-sky-600">{prog}%</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-sky-500 transition-all"
                              style={{ width: `${prog}%` }}
                            />
                          </div>
                          <div className="mt-4 flex items-center justify-between">
                            <span className="text-xs text-slate-400">Hạn: {p.deadline}</span>
                            <button
                              type="button"
                              onClick={() => openProjectModule(p.code, 'overview')}
                              className="inline-flex items-center gap-1 rounded-xl bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-700 transition hover:bg-sky-100 cursor-pointer"
                            >
                              Mở dự án <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : activeView.type === 'global' && activeView.id === 'ai-settings' && role !== 'dept' ? (
              /* ==================== GLOBAL: AI SETTINGS & ROLES ==================== */
              <AiSettingsPage
                aiConfig={state.aiConfig}
                aiRoles={state.aiRoles || []}
                aiProviders={state.aiProviders || []}
                aiProviderPresets={state.aiProviderPresets}
                aiLimits={state.aiLimits}
                aiUsage={state.aiUsage || []}
                aiToolCatalog={state.aiToolCatalog || []}
                aiEngine={state.aiEngine}
                currentUser={currentUser}
                onStateUpdate={applyServerState}
                onToast={showToast}
              />
            ) : activeProject && projectChildProps ? (
              /* ==================== PROJECT WORKSPACE ==================== */
              <div data-project-workspace="true">
                {activeView.moduleId === 'ideation' && <IdeationStudio {...projectChildProps} />}
                {activeView.moduleId === 'schedule' && <AgileBoard {...projectChildProps} />}
                {activeView.moduleId === 'uat' && <UatSignoff {...projectChildProps} />}
                {['overview', 'design', 'releases', 'reports'].includes(activeView.moduleId) && (
                  <ProjectCoreTabs
                    {...projectChildProps}
                    moduleId={activeView.moduleId}
                    initialSubTab={activeView.subTab}
                    navKey={activeView.navKey}
                  />
                )}
              </div>
            ) : null}
          </div>
        </main>
      </div>

      {/* Selection & Right-Click Comment Menu (Active Project Only) */}
      {activeProject && activeView.type === 'project' && (
        <SelectionCommentMenu
          activeModuleLabel={activeModuleLabel}
          activeModuleId={activeView.moduleId}
          onTriggerComment={(t) => setCommentTarget(t)}
        />
      )}

      {/* Contextual Comment Modal */}
      <CommentModal
        target={commentTarget}
        comments={activeProject?.comments || []}
        currentUser={currentUser}
        onClose={() => setCommentTarget(null)}
        onSubmit={handleAddContextualComment}
      />

      {/* Slide-over AI Chat & Shared AI War Room */}
      <AiOfficeHub
        isOpen={aiDrawerOpen}
        mode={aiDrawerMode}
        onModeChange={setAiDrawerMode}
        onClose={() => setAiDrawerOpen(false)}
        activeProject={activeProject}
        projects={visibleProjects}
        currentUser={currentUser}
        threads={state.warRoomThreads || []}
        aiEngine={state.aiEngine || 'local'}
        aiRoles={state.aiRoles || []}
        aiToolCatalog={state.aiToolCatalog || []}
        webhookConfig={state.webhookConfig || { url: '', enabled: false }}
        onStateUpdate={applyServerState}
        onToast={showToast}
      />

      {/* Create Intake Floating Modal */}
      {intakeModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/20 p-4 backdrop-blur-[2px]"
          onClick={() => setIntakeModalOpen(false)}
        >
          <form
            onSubmit={handleCreateIntake}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 bg-[#FAFBFD] px-5 py-4">
              <h3 className="text-sm font-semibold text-slate-800">Gửi yêu cầu mới</h3>
              <button
                type="button"
                onClick={() => setIntakeModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3.5 p-5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Tên nhu cầu</label>
                <input
                  value={reqTitle}
                  onChange={(e) => setReqTitle(e.target.value)}
                  placeholder="VD: Tự động tổng hợp công nợ cuối tháng"
                  autoFocus
                  className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-sm text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Phòng ban</label>
                <select
                  value={role === 'dept' ? currentUser.dept : reqDept}
                  disabled={role === 'dept'}
                  onChange={(e) => setReqDept(e.target.value)}
                  className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-sm text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none disabled:opacity-60"
                >
                  <option>Phòng Pháp chế</option>
                  <option>Phòng Kinh doanh</option>
                  <option>Phòng Kế toán</option>
                  <option>Phòng Marketing</option>
                  <option>Phòng Nhân sự</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Mức độ ưu tiên</label>
                <select
                  value={reqPriority}
                  onChange={(e) => setReqPriority(e.target.value)}
                  className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-sm text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                >
                  <option value="Cao">Cao</option>
                  <option value="Trung bình">Trung bình</option>
                  <option value="Thấp">Thấp</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Vấn đề gặp phải</label>
                <textarea
                  rows={3}
                  value={reqProblem}
                  onChange={(e) => setReqProblem(e.target.value)}
                  placeholder="VD: Làm tay trên Excel mất 3 tiếng/ngày, dễ sai sót số liệu."
                  className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 bg-[#FAFBFD] px-5 py-3.5">
              <button
                type="button"
                onClick={() => setIntakeModalOpen(false)}
                className="rounded-xl border border-slate-200/70 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={busyAction}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 px-4 py-2 text-xs font-medium text-white transition disabled:opacity-60 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Gửi yêu cầu
              </button>
            </div>
          </form>
        </div>
      )}

      {decisionDraft && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/20 p-4">
          <form
            className="w-full max-w-md rounded-2xl border border-slate-200/70 bg-white p-5 shadow-xl"
            onSubmit={(e) => {
              e.preventDefault();
              const note = decisionNote.trim();
              if (!note) {
                showToast('Cần ghi lý do trước khi gửi', 'warn');
                return;
              }
              const mode = decisionDraft.mode;
              const next =
                mode === 'reject'
                  ? ['Từ chối / Giải pháp khác', 'b-red']
                  : ['Đang làm rõ phạm vi', 'warn'];
              handleDecideIntake(decisionDraft.id, next[0], next[1], null, note);
              setDecisionDraft(null);
              setDecisionNote('');
            }}
          >
            <h3 className="text-sm font-semibold text-slate-800">
              {decisionDraft.mode === 'reject' ? 'Từ chối yêu cầu' : 'Hỏi lại phòng ban'}
            </h3>
            <p className="mt-1 text-xs text-slate-500">{decisionDraft.title}</p>
            <textarea
              value={decisionNote}
              onChange={(e) => setDecisionNote(e.target.value)}
              rows={4}
              placeholder={decisionDraft.mode === 'reject' ? 'Lý do từ chối...' : 'Câu cần phòng ban làm rõ...'}
              className="mt-3 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:border-sky-300 focus:outline-none"
            />
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDecisionDraft(null)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-xl bg-sky-500 px-3 py-2 text-xs font-medium text-white cursor-pointer"
              >
                Lưu
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Report Export Modal */}
      {reportModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/20 p-4 backdrop-blur-[2px]"
          onClick={() => setReportModal(null)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 bg-[#FAFBFD] px-5 py-4">
              <div className="flex items-center gap-2">
                <Download className="h-4 w-4 text-sky-600" />
                <h3 className="text-sm font-semibold text-slate-800">{reportModal.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setReportModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <pre className="whitespace-pre-wrap rounded-xl border border-slate-200/70 bg-[#F7F9FC] p-4 font-mono text-xs leading-relaxed text-slate-700">
                {reportModal.markdown}
              </pre>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-[#FAFBFD] px-5 py-3.5">
              <span className="text-xs font-mono text-slate-400 truncate">{reportModal.filename}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setReportModal(null)}
                  className="rounded-xl border border-slate-200/70 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/70 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5 text-sky-600" />
                  In / Xuất PDF
                </button>
                <button
                  type="button"
                  onClick={handleDownloadReport}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 px-4 py-2 text-xs font-medium text-white transition cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Tải Markdown (.md)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Clean Pastel Toast */}
      {toast && (
        <div className="fixed right-5 bottom-5 z-50 flex max-w-md items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-xs font-medium text-slate-700 shadow-[0_8px_24px_rgba(15,23,42,0.08)]">
          {toast.type === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
          ) : toast.type === 'warn' ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-500" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
