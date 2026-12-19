import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Bot,
  CheckCircle2,
  ChevronDown,
  FilePlus2,
  FileText,
  ListTodo,
  Loader2,
  MessageSquare,
  Paperclip,
  Plus,
  Presentation,
  Send,
  Settings,
  Sparkles,
  Users,
  Workflow,
  Wrench,
  X,
} from 'lucide-react';
import {
  applyAiActions,
  chatWithAi,
  createWarRoomThread,
  replyWarRoomThread,
  resolveWarRoomThread,
  runAiPipeline,
  testWebhook,
  updateWebhookConfig,
} from '../api';
import SlideDeckViewer from './SlideDeckViewer';

export const AI_AGENTS = [
  {
    id: 'presenter',
    name: 'AI Thuyết trình',
    short: 'Presenter',
    role: 'Phân tích ý tưởng & Trình bày trực quan',
    pill: 'bg-sky-50 text-sky-700',
    dot: 'bg-sky-500',
    quickPrompts: [
      'Tạo ít nhất 10 slide, mỗi tính năng một trang, theo phân tích thiết kế của dự án này',
      'Tạo bộ Slide trình bày 6 trang kèm biểu đồ ROI cho Ban Giám đốc',
      'Tóm tắt ý tưởng dự án này cho Ban Giám đốc',
      'Nêu các điểm cần làm rõ trước khi chốt ý tưởng',
    ],
  },
  {
    id: 'ba_sa',
    name: 'AI BA & Kiến trúc',
    short: 'BA / SA',
    role: 'Chức năng, AC, Wireframe, Swimlane & ERD',
    pill: 'bg-indigo-50 text-indigo-700',
    dot: 'bg-indigo-500',
    quickPrompts: [
      'Rà soát tiêu chí nghiệm thu (AC) của các chức năng V1',
      'Đánh giá rủi ro kiến trúc & dữ liệu ERD hiện tại',
    ],
  },
  {
    id: 'planner',
    name: 'AI Lập kế hoạch',
    short: 'Planner',
    role: 'Sprint, Đầu việc, Phụ thuộc & Biểu đồ Gantt',
    pill: 'bg-emerald-50 text-emerald-700',
    dot: 'bg-emerald-500',
    quickPrompts: [
      'Kiểm tra đầu việc nào đang chặn tiến độ Gantt',
      'Đề xuất cân lại tải công việc cho nhóm Công nghệ',
    ],
  },
  {
    id: 'pulse',
    name: 'AI Hiệu suất',
    short: 'Daily Pulse',
    role: 'Đánh giá tiến độ & điểm sức khỏe hằng ngày',
    pill: 'bg-amber-50 text-amber-700',
    dot: 'bg-amber-500',
    quickPrompts: [
      'Chấm điểm sức khỏe hôm nay và dự án rủi ro nhất',
      'Nhân sự nào đang giữ nhiều đầu việc nhất?',
    ],
  },
  {
    id: 'qa',
    name: 'AI Kiểm thử',
    short: 'QA / UAT',
    role: 'Test Case theo AC & phân loại lỗi 5 nhãn',
    pill: 'bg-rose-50 text-rose-700',
    dot: 'bg-rose-500',
    quickPrompts: [
      'Kiểm tra điều kiện mở cổng Ký nghiệm thu V1',
      'Tóm tắt các lỗi UAT đang mở cần ưu tiên sửa',
    ],
  },
  {
    id: 'scope',
    name: 'AI Phạm vi & CR',
    short: 'Scope',
    role: 'Kiểm soát Scope Freeze & đánh giá Change Request',
    pill: 'bg-slate-100 text-slate-700',
    dot: 'bg-slate-500',
    quickPrompts: [
      'Đánh giá các Change Request có làm trễ mốc V1 không?',
      'Gợi ý tách tính năng nào sang V1.1 / V2',
    ],
  },
];

const RESOLVE_ACTIONS = [
  {
    id: 'create_task',
    label: 'Chốt & Tạo Đầu việc (Gantt)',
    desc: 'Lưu quyết định & tự động thêm đầu việc mới vào Gantt',
    icon: ListTodo,
    toast: 'Đã chốt phương án & tạo Đầu việc mới trên Gantt!',
  },
  {
    id: 'create_cr',
    label: 'Chốt & Tạo Change Request (V2)',
    desc: 'Lưu quyết định & tạo Change Request cho phiên bản V2',
    icon: FilePlus2,
    toast: 'Đã chốt phương án & tạo Change Request (V2)!',
  },
  {
    id: 'comment_only',
    label: 'Chỉ lưu Quyết định',
    desc: 'Ghi nhận quyết định vào Tổng hợp Ý kiến & Audit Log',
    icon: CheckCircle2,
    toast: 'Đã chốt phương án & lưu Quyết định vào dự án!',
  },
];

const MENTION_CHIPS = ['@BA', '@Planner', '@QA', '@Scope', '@Pulse', '@Presenter'];

const PIPELINE_STEPS_META = [
  {
    key: 'ba',
    label: 'AI BA',
    role: 'Phân tích Nghiệp vụ & Chức năng',
    pill: 'bg-sky-50 text-sky-700',
    fallback: 'Đã rà soát chức năng V1, tiêu chí nghiệm thu (AC) và bàn giao đầu vào cho Kiến trúc.',
  },
  {
    key: 'architect',
    label: 'AI Kiến trúc',
    role: 'Swimlane, ERD & Kiến trúc hệ thống',
    pill: 'bg-indigo-50 text-indigo-700',
    fallback: 'Đã cập nhật luồng nghiệp vụ, mô hình dữ liệu ERD và bàn giao cho Lập kế hoạch.',
  },
  {
    key: 'pm',
    label: 'AI Lập kế hoạch',
    role: 'Sprint, Đầu việc & Biểu đồ Gantt',
    pill: 'bg-emerald-50 text-emerald-700',
    fallback: 'Đã phân rã đầu việc, cân tải tiến độ Gantt và bàn giao phạm vi kiểm thử cho QA.',
  },
  {
    key: 'qa',
    label: 'AI Kiểm thử',
    role: 'Test Case theo AC & Cổng UAT',
    pill: 'bg-rose-50 text-rose-700',
    fallback: 'Đã đồng bộ bộ Test Case theo AC mới nhất và cập nhật điều kiện mở cổng UAT.',
  },
];

function inferStanceKey(text) {
  const value = String(text || '').toLowerCase();
  if (/phản đối|không nên|ngoài phạm vi|từ chối/.test(value)) return 'disagree';
  if (/cảnh báo|rủi ro|lỗi|chưa |cần bổ sung|trễ|nếu không/.test(value)) return 'caution';
  if (/đề xuất|xác nhận|khuyến nghị|nên /.test(value)) return 'agree';
  return null;
}

function threadProposal(thread) {
  if (thread?.proposal) return thread.proposal;
  const messages = thread?.messages || [];
  const picked = [...messages].reverse().find((message) => /đề xuất|khuyến nghị/i.test(message.text || ''));
  return picked?.text || 'Chưa có phương án được chốt. Đọc các ý kiến bên dưới trước khi quyết định.';
}

function getStanceMeta(stance) {
  if (!stance) return null;
  const s = String(stance).trim().toLowerCase();
  if (['agree', 'support', 'approve', 'approved', 'ok', 'đồng ý', 'dong y'].includes(s)) {
    return {
      key: 'agree',
      label: 'Đồng ý',
      cls: 'bg-emerald-50 text-emerald-700',
      dot: 'bg-emerald-500',
    };
  }
  if (['caution', 'concern', 'warning', 'warn', 'note', 'neutral', 'lưu ý', 'luu y'].includes(s)) {
    return {
      key: 'caution',
      label: 'Lưu ý',
      cls: 'bg-amber-50 text-amber-700',
      dot: 'bg-amber-500',
    };
  }
  if (['disagree', 'oppose', 'object', 'reject', 'block', 'phản đối', 'phan doi'].includes(s)) {
    return {
      key: 'disagree',
      label: 'Phản đối',
      cls: 'bg-rose-50 text-rose-700',
      dot: 'bg-rose-500',
    };
  }
  return null;
}

function normalizePipelineSteps(res) {
  const rawSteps = Array.isArray(res?.steps)
    ? res.steps
    : Array.isArray(res?.pipelineSteps)
      ? res.pipelineSteps
      : Array.isArray(res?.handoff)
        ? res.handoff
        : Array.isArray(res?.results)
          ? res.results
          : [];

  return PIPELINE_STEPS_META.map((meta, idx) => {
    const matched =
      rawSteps.find((st) => {
        if (!st || typeof st !== 'object') return false;
        const k = String(st.agent || st.id || st.key || st.role || st.name || '').toLowerCase();
        if (meta.key === 'ba') return k === 'ba' || k.includes('ba');
        if (meta.key === 'architect') return k === 'architect' || k.includes('arch') || k.includes('kiến trúc');
        if (meta.key === 'pm') return k === 'pm' || k.includes('plan') || k.includes('kế hoạch');
        if (meta.key === 'qa') return k === 'qa' || k.includes('qa') || k.includes('kiểm thử') || k.includes('uat');
        return false;
      }) || rawSteps[idx];

    const summaryText =
      typeof matched === 'string'
        ? matched
        : matched?.summary || matched?.message || matched?.output || matched?.handoff || matched?.detail || meta.fallback;

    return {
      ...meta,
      summary: summaryText,
      status: (typeof matched === 'object' && matched?.status) || 'Hoàn tất',
    };
  });
}

function formatProposedAction(act) {
  if (!act) return '';
  if (typeof act === 'string') return act;
  if (act.label) return act.label;
  if (act.summary) return act.summary;
  if (act.description) return act.description;

  const t = String(act.type || act.action || '').toLowerCase();
  const statusMap = {
    done: 'Hoàn thành',
    doing: 'Đang làm',
    review: 'Chờ duyệt',
    waiting: 'Chờ phản hồi',
    blocked: 'Bị chặn',
    backlog: 'Chưa bắt đầu',
    passed: 'Đạt UAT',
    failed: 'Chưa đạt',
  };
  const statusLabel = statusMap[String(act.status || '').toLowerCase()] || act.statusLabel || act.status || '';

  if (t.includes('update_task') || t.includes('task_status') || t === 'task_update') {
    return `Cập nhật ${act.taskId || act.id || 'đầu việc'}${act.name ? ` (${act.name})` : ''} → ${statusLabel || 'Hoàn thành'}`;
  }
  if (t.includes('add_task') || t.includes('create_task')) {
    return `Thêm việc: ${act.name || act.title || 'Đầu việc mới'}`;
  }
  if (t.includes('bug') || t.includes('defect')) {
    return `Ghi nhận lỗi: ${act.title || act.name || act.desc || 'Lỗi mới'}`;
  }
  if (t.includes('cr') || t.includes('change_request')) {
    return `Tạo CR: ${act.desc || act.title || act.name || 'Yêu cầu thay đổi'}`;
  }
  if (t.includes('uat') || t.includes('feature')) {
    return `Cập nhật ${act.featureId || act.id || 'chức năng'} → ${statusLabel || 'Đã cập nhật'}`;
  }
  return act.title || act.name || act.text || 'Cập nhật dữ liệu dự án';
}

function nowTime() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const CUSTOM_ROLE_PALETTE = [
  { pill: 'bg-sky-50 text-sky-700', dot: 'bg-sky-500' },
  { pill: 'bg-indigo-50 text-indigo-700', dot: 'bg-indigo-500' },
  { pill: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' },
  { pill: 'bg-amber-50 text-amber-700', dot: 'bg-amber-500' },
  { pill: 'bg-rose-50 text-rose-700', dot: 'bg-rose-500' },
  { pill: 'bg-slate-100 text-slate-700', dot: 'bg-slate-500' },
];

const BUILTIN_MENTION_MAP = {
  ba_sa: '@BA',
  planner: '@Planner',
  qa: '@QA',
  scope: '@Scope',
  pulse: '@Pulse',
  presenter: '@Presenter',
};

function getMentionTagForAgent(ag) {
  if (BUILTIN_MENTION_MAP[ag.id]) return BUILTIN_MENTION_MAP[ag.id];
  const raw = String(ag.short || ag.name || ag.id || 'AI')
    .replace(/^AI\s+/i, '')
    .split('/')[0]
    .trim()
    .replace(/\s+/g, '');
  return `@${raw || 'AI'}`;
}

function getEngineMeta(engine) {
  const val = String(engine || 'local').toLowerCase();
  if (val.includes('gemini')) {
    return { label: 'Gemini Live', cls: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' };
  }
  if (val.includes('openai') || val.includes('gpt')) {
    return { label: 'OpenAI Live', cls: 'bg-sky-50 text-sky-700', dot: 'bg-sky-500' };
  }
  if (val.includes('custom')) {
    return { label: 'Custom LLM', cls: 'bg-indigo-50 text-indigo-700', dot: 'bg-indigo-500' };
  }
  return { label: 'AI Cục bộ', cls: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400' };
}

export default function AiOfficeHub({
  isOpen,
  mode = 'chat', // 'chat' | 'warroom'
  onModeChange,
  onClose,
  activeProject,
  projects = [],
  currentUser,
  threads = [],
  aiEngine = 'local',
  aiRoles = [],
  aiToolCatalog = [],
  webhookConfig = { url: '', enabled: false },
  onStateUpdate,
  onToast,
}) {
  const [selectedAgentId, setSelectedAgentId] = useState('presenter');
  const [chatMap, setChatMap] = useState({});
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [attachedFile, setAttachedFile] = useState(null);
  const [autoApply, setAutoApply] = useState(false);
  const [applyingMsgId, setApplyingMsgId] = useState(null);
  const [actionSelectionMap, setActionSelectionMap] = useState({});
  const [savingPresentationMsgId, setSavingPresentationMsgId] = useState(null);

  const [activeThreadId, setActiveThreadId] = useState(null);
  const [humanReply, setHumanReply] = useState('');
  const [showNewIssue, setShowNewIssue] = useState(false);
  const [newIssueTitle, setNewIssueTitle] = useState('');
  const [warRoomBusy, setWarRoomBusy] = useState(false);

  const [resolveMenuOpen, setResolveMenuOpen] = useState(false);
  const [resolving, setResolving] = useState(false);

  // Auto Handoff Pipeline state
  const [pipelineRunning, setPipelineRunning] = useState(false);
  const [pipelineSummary, setPipelineSummary] = useState(null);

  // Webhook settings modal state
  const [webhookModalOpen, setWebhookModalOpen] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState(webhookConfig?.url || '');
  const [webhookEnabled, setWebhookEnabled] = useState(Boolean(webhookConfig?.enabled));
  const [webhookSaving, setWebhookSaving] = useState(false);
  const [webhookTesting, setWebhookTesting] = useState(false);

  const chatEndRef = useRef(null);
  const chatFileInputRef = useRef(null);
  const warRoomEndRef = useRef(null);
  const resolveMenuRef = useRef(null);
  const warRoomInputRef = useRef(null);

  const activeAgents = useMemo(() => {
    const enabledRoles = Array.isArray(aiRoles)
      ? aiRoles.filter((r) => r && r.active !== false)
      : [];
    if (enabledRoles.length === 0) return AI_AGENTS;
    return enabledRoles.map((r, idx) => {
      const base = AI_AGENTS.find((a) => a.id === r.id);
      const palette = CUSTOM_ROLE_PALETTE[idx % CUSTOM_ROLE_PALETTE.length];
      const skillPrompts = Array.isArray(r.skills)
        ? r.skills
            .map((sk) => (typeof sk === 'string' ? sk : sk?.name))
            .filter(Boolean)
            .slice(0, 2)
            .map((skName) => `Áp dụng kỹ năng "${skName}" cho dự án hiện tại`)
        : [];
      return {
        id: r.id,
        name: r.name || base?.name || 'Trợ lý AI',
        short: r.short || base?.short || 'AI',
        role: r.role || r.description || base?.role || 'Trợ lý chuyên môn hỗ trợ dự án',
        pill: base?.pill || palette.pill,
        dot: base?.dot || palette.dot,
        quickPrompts:
          base?.quickPrompts ||
          (skillPrompts.length > 0
            ? skillPrompts
            : [
                `Phân tích rủi ro dự án hiện tại theo góc nhìn ${r.short || r.name}`,
                `Đề xuất hành động ưu tiên tiếp theo cho dự án`,
              ]),
      };
    });
  }, [aiRoles]);

  const mentionChips = useMemo(() => {
    if (!activeAgents.length) return MENTION_CHIPS;
    const seen = new Set();
    const tags = [];
    activeAgents.forEach((ag) => {
      const tag = getMentionTagForAgent(ag);
      if (!seen.has(tag)) {
        seen.add(tag);
        tags.push(tag);
      }
    });
    return tags;
  }, [activeAgents]);

  useEffect(() => {
    if (activeAgents.length > 0 && !activeAgents.some((a) => a.id === selectedAgentId)) {
      setSelectedAgentId(activeAgents[0].id);
    }
  }, [activeAgents, selectedAgentId]);

  const selectedAgent = useMemo(
    () => activeAgents.find((a) => a.id === selectedAgentId) || activeAgents[0] || AI_AGENTS[0],
    [activeAgents, selectedAgentId]
  );

  const selectedRoleRecord = useMemo(
    () => (Array.isArray(aiRoles) ? aiRoles.find((r) => r && r.id === selectedAgent.id) : null),
    [aiRoles, selectedAgent.id]
  );

  const enabledToolsForSelectedAgent = useMemo(() => {
    if (!Array.isArray(aiToolCatalog) || aiToolCatalog.length === 0) return [];
    const explicitTools =
      Array.isArray(selectedRoleRecord?.tools) && selectedRoleRecord.tools.length > 0
        ? new Set(selectedRoleRecord.tools)
        : null;
    const disabledSet = new Set(
      Array.isArray(selectedRoleRecord?.disabledTools) ? selectedRoleRecord.disabledTools : []
    );
    return aiToolCatalog.filter((t) => {
      if (!t || !t.id || disabledSet.has(t.id)) return false;
      if (explicitTools && explicitTools.has(t.id)) return true;
      if (Array.isArray(t.roleIds) && t.roleIds.includes(selectedAgent.id)) return true;
      return false;
    });
  }, [aiToolCatalog, selectedRoleRecord, selectedAgent.id]);

  const enabledToolsTooltip = useMemo(() => {
    if (enabledToolsForSelectedAgent.length === 0) {
      return 'Hiện chưa có công cụ thao tác hệ thống nào đang bật cho vai trò này.';
    }
    return `Công cụ hệ thống đang bật (${enabledToolsForSelectedAgent.length}):\n${enabledToolsForSelectedAgent
      .map((t) => `• ${t.name} (${t.id})`)
      .join('\n')}`;
  }, [enabledToolsForSelectedAgent]);

  const activeThread = useMemo(
    () =>
      threads.find((t) => t.id === activeThreadId) ||
      threads.find((t) => t.status === 'open') ||
      threads[0] ||
      null,
    [threads, activeThreadId]
  );

  const engineMeta = useMemo(() => getEngineMeta(aiEngine), [aiEngine]);

  const consensusStats = useMemo(() => {
    const counts = { agree: 0, caution: 0, disagree: 0, inferred: false };
    const msgs = activeThread?.messages || [];
    for (const m of msgs) {
      const isHuman = Boolean(m.isHuman || m.senderId === 'human' || m.agentId === 'human');
      if (isHuman) continue;
      let meta = getStanceMeta(m.stance);
      if (!meta) {
        const key = inferStanceKey(m.text);
        if (key) {
          meta = { key };
          counts.inferred = true;
        }
      }
      if (meta && counts[meta.key] !== undefined) {
        counts[meta.key] += 1;
      }
    }
    return counts;
  }, [activeThread?.messages]);

  const buildWelcomeMessages = (agentId) => {
    const ag = activeAgents.find((a) => a.id === agentId) || selectedAgent;
    return [
      {
        id: `welcome-${agentId}`,
        from: 'ai',
        time: nowTime(),
        text: `Chào ${currentUser?.name || 'bạn'}! Mình là ${ag.name} (${ag.role}). ${
          activeProject
            ? `Mình đang theo dõi trực tiếp dự án ${activeProject.code}: ${activeProject.name}. Bạn cần mình hỗ trợ gì?`
            : 'Bạn có thể hỏi về bất kỳ dự án nào hoặc chọn gợi ý nhanh bên dưới.'
        }`,
      },
    ];
  };

  const currentChat = useMemo(() => {
    if (chatMap[selectedAgentId]) return chatMap[selectedAgentId];
    return [
      {
        id: `welcome-${selectedAgentId}`,
        from: 'ai',
        time: nowTime(),
        text: `Chào ${currentUser?.name || 'bạn'}! Mình là ${selectedAgent.name} (${selectedAgent.role}). ${
          activeProject
            ? `Mình đang theo dõi trực tiếp dự án ${activeProject.code}: ${activeProject.name}. Bạn cần mình hỗ trợ gì?`
            : 'Bạn có thể hỏi về bất kỳ dự án nào hoặc chọn gợi ý nhanh bên dưới.'
        }`,
      },
    ];
  }, [chatMap, selectedAgentId, selectedAgent, currentUser?.name, activeProject]);

  useEffect(() => {
    setWebhookUrl(webhookConfig?.url || '');
    setWebhookEnabled(Boolean(webhookConfig?.enabled));
  }, [webhookConfig?.url, webhookConfig?.enabled]);

  useEffect(() => {
    if (!resolveMenuOpen) return undefined;
    const handleClickOutside = (e) => {
      if (resolveMenuRef.current && !resolveMenuRef.current.contains(e.target)) {
        setResolveMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [resolveMenuOpen]);

  useEffect(() => {
    if (isOpen && mode === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, mode, currentChat.length, chatLoading]);

  useEffect(() => {
    if (isOpen && mode === 'warroom' && threads.length > 0) {
      const firstOpen = threads.find((t) => t.status === 'open');
      setActiveThreadId(firstOpen ? firstOpen.id : threads[0].id);
    }
  }, [isOpen, mode]);

  useEffect(() => {
    if (isOpen && mode === 'warroom') {
      warRoomEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, mode, activeThread?.id, activeThread?.messages?.length]);

  if (!isOpen) return null;

  const targetProject = activeProject || projects[0] || null;
  const openCount = threads.filter((t) => t.status === 'open').length;

  const handleChatFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = typeof ev.target?.result === 'string' ? ev.target.result : '';
      setAttachedFile({ name: file.name, text });
      onToast?.(`Đã đính kèm file ${file.name}`);
    };
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  };

  const isActionChecked = (msgId, idx) => {
    const map = actionSelectionMap[msgId];
    if (!map || map[idx] === undefined) return true;
    return Boolean(map[idx]);
  };

  const toggleActionChecked = (msgId, idx) => {
    setActionSelectionMap((prev) => {
      const curr = prev[msgId] || {};
      const nextVal = curr[idx] === undefined ? false : !curr[idx];
      return {
        ...prev,
        [msgId]: { ...curr, [idx]: nextVal },
      };
    });
  };

  const toggleAllActionsForMsg = (msgId, total, checkAll) => {
    const nextMap = {};
    for (let i = 0; i < total; i += 1) {
      nextMap[i] = checkAll;
    }
    setActionSelectionMap((prev) => ({ ...prev, [msgId]: nextMap }));
  };

  const sendChat = async (textToSend, overrideAgentId) => {
    const rawText = (textToSend ?? chatInput).trim();
    const currentFile = textToSend !== undefined ? null : attachedFile;
    if ((!rawText && !currentFile) || chatLoading) return;

    const q = rawText || `Phân tích & cập nhật tiến độ từ báo cáo đính kèm (${currentFile.name})`;
    const userMsg = {
      id: `u-${Date.now()}`,
      from: 'user',
      time: nowTime(),
      text: q,
      fileName: currentFile?.name || '',
    };
    const agentKey = overrideAgentId || selectedAgentId;
    const baseHistory = overrideAgentId
      ? chatMap[agentKey] || buildWelcomeMessages(agentKey)
      : currentChat;

    setChatMap((prev) => ({ ...prev, [agentKey]: [...baseHistory, userMsg] }));
    if (textToSend === undefined) {
      setChatInput('');
      setAttachedFile(null);
    }
    setChatLoading(true);

    const history = (baseHistory || [])
      .filter((item) => !String(item.id || '').startsWith('welcome-'))
      .slice(-8)
      .map((item) => ({
        role: item.from === 'user' ? 'user' : 'assistant',
        text: String(item.text || '').slice(0, 420),
        slideCount: Array.isArray(item.presentation?.slides) ? item.presentation.slides.length : 0,
        slideTitles: Array.isArray(item.presentation?.slides)
          ? item.presentation.slides.map((slide) => slide.title).filter(Boolean).slice(0, 12)
          : [],
      }));

    try {
      const res = await chatWithAi({
        agentId: agentKey,
        message: q,
        projectCode: targetProject?.code || '',
        fileText: currentFile?.text || '',
        fileName: currentFile?.name || '',
        autoApply,
        history,
      });
      const replyText =
        res?.reply ||
        res?.message ||
        res?.text ||
        'Mình đã tiếp nhận câu hỏi nhưng chưa có nội dung phản hồi cụ thể.';
      const proposedActions = Array.isArray(res?.proposedActions) ? res.proposedActions : [];
      const appliedSummaries = Array.isArray(res?.appliedSummaries) ? res.appliedSummaries : [];
      const handoff =
        res?.handoff && typeof res.handoff === 'object' && res.handoff.agentId
          ? res.handoff
          : null;
      const isApplied = Boolean(res?.applied || res?.autoApplied);
      const aiMsg = {
        id: `a-${Date.now() + 1}`,
        from: 'ai',
        time: nowTime(),
        text: replyText,
        proposedActions,
        appliedSummaries,
        handoff,
        enabledToolsCount: typeof res?.enabledToolsCount === 'number' ? res.enabledToolsCount : null,
        presentation: res?.presentation || null,
        modelUsed: res?.modelUsed || '',
        presentationSaved: false,
        notifyGroup: Boolean(res?.notifyGroup),
        notifyReason: res?.notifyReason || '',
        applied: isApplied,
        autoApplied: Boolean(res?.autoApplied),
        projectCode: res?.projectCode || targetProject?.code || '',
      };
      setChatMap((prev) => ({
        ...prev,
        [agentKey]: [...(prev[agentKey] || baseHistory), aiMsg],
      }));
      if (isApplied && (res?.projects || res?.warRoomThreads || res?.project)) {
        onStateUpdate?.(res);
        onToast?.(res?.appliedMessage || 'AI đã tự động áp dụng các cập nhật vào dự án!');
      }
    } catch (err) {
      const errMsg = {
        id: `e-${Date.now() + 1}`,
        from: 'ai',
        time: nowTime(),
        text: `Không thể kết nối máy chủ AI lúc này (${err.message || 'lỗi mạng'}). Vui lòng thử lại sau.`,
      };
      setChatMap((prev) => ({
        ...prev,
        [agentKey]: [...(prev[agentKey] || baseHistory), errMsg],
      }));
      onToast?.(`Lỗi trò chuyện với AI: ${err.message}`, 'error');
    } finally {
      setChatLoading(false);
    }
  };

  const handleHandoff = (handoff) => {
    if (!handoff?.agentId) return;
    const targetAg = activeAgents.find((a) => a.id === handoff.agentId);
    setSelectedAgentId(handoff.agentId);
    const promptText = String(handoff.prompt || '').trim();
    if (promptText && !chatLoading) {
      onToast?.(`Đang bàn giao sang ${targetAg?.name || handoff.label || handoff.agentId}...`);
      sendChat(promptText, handoff.agentId);
    } else if (promptText) {
      setChatInput(promptText);
      onToast?.(`Đã chuyển sang ${targetAg?.name || handoff.agentId} và điền sẵn yêu cầu bàn giao`);
    }
  };

  const handleApplyAiActions = async (msg) => {
    const projectCode = msg.projectCode || activeProject?.code || targetProject?.code;
    if (!projectCode || !msg.proposedActions?.length || applyingMsgId) return;

    const selectedActions = msg.proposedActions.filter((_, idx) => isActionChecked(msg.id, idx));
    if (selectedActions.length === 0) {
      onToast?.('Vui lòng chọn ít nhất 1 thao tác để thực thi.', 'warn');
      return;
    }

    setApplyingMsgId(msg.id);
    const agentKey = selectedAgentId;
    try {
      const res = await applyAiActions(projectCode, {
        actions: selectedActions,
        proposedActions: selectedActions,
        notifyGroup: Boolean(msg.notifyGroup),
        notifyReason: msg.notifyReason || '',
        agentId: agentKey,
        actorName: currentUser?.name || 'Người dùng',
      });
      onStateUpdate?.(res);
      const summaries = Array.isArray(res?.appliedSummaries) ? res.appliedSummaries : [];
      setChatMap((prev) => ({
        ...prev,
        [agentKey]: (prev[agentKey] || currentChat).map((item) =>
          item.id === msg.id
            ? {
                ...item,
                applied: true,
                appliedCount: selectedActions.length,
                appliedSummaries: summaries.length > 0 ? summaries : item.appliedSummaries,
              }
            : item
        ),
      }));
      onToast?.(
        res?.message || `Đã thực thi ${selectedActions.length} thao tác lên hệ thống cho dự án ${projectCode}!`
      );
    } catch (err) {
      onToast?.(`Không thể thực thi thao tác: ${err.message}`, 'error');
    } finally {
      setApplyingMsgId(null);
    }
  };

  const handleSavePresentation = async (msg) => {
    const projectCode = msg.projectCode || activeProject?.code || targetProject?.code;
    if (!projectCode || !msg.presentation || savingPresentationMsgId) return;

    setSavingPresentationMsgId(msg.id);
    const agentKey = selectedAgentId;
    try {
      const res = await applyAiActions(projectCode, {
        actions: [{ type: 'save_presentation', presentation: msg.presentation }],
        actorName: 'AI Thuyết trình',
      });
      onStateUpdate?.(res);
      setChatMap((prev) => ({
        ...prev,
        [agentKey]: (prev[agentKey] || currentChat).map((item) =>
          item.id === msg.id ? { ...item, presentationSaved: true } : item
        ),
      }));
      onToast?.(`Đã lưu bộ Slide vào Tab Ý tưởng của dự án ${projectCode}!`);
    } catch (err) {
      onToast?.(`Không thể lưu bộ Slide: ${err.message}`, 'error');
    } finally {
      setSavingPresentationMsgId(null);
    }
  };

  const escalateToWarRoom = async () => {
    if (warRoomBusy) return;
    const lastUser = [...currentChat].reverse().find((m) => m.from === 'user');
    const title = lastUser
      ? `[${selectedAgent.short} báo cáo] ${lastUser.text.slice(0, 75)}`
      : `[${selectedAgent.short} báo cáo] Cần phối hợp tháo gỡ vướng mắc tại ${targetProject?.code || 'hệ thống'}`;
    const chatContext = currentChat.slice(-3).map((m) => ({
      from: m.from,
      sender: m.from === 'user' ? currentUser?.name || 'Bạn' : selectedAgent.name,
      text: m.text,
      time: m.time,
    }));

    setWarRoomBusy(true);
    try {
      const res = await createWarRoomThread({
        projectCode: targetProject?.code || 'PRJ-01',
        title,
        raisedBy: selectedAgentId,
        severity: 'high',
        actorName: currentUser?.name || 'Người dùng',
        chatContext,
      });
      onStateUpdate?.(res);
      const createdId = res?.createdThreadId || res?.thread?.id || res?.warRoomThreads?.[0]?.id;
      if (createdId) setActiveThreadId(createdId);
      onModeChange?.('warroom');
      onToast?.(`${selectedAgent.name} đã báo vấn đề kèm ngữ cảnh chat lên Phòng làm việc chung!`);
    } catch (err) {
      onToast?.(`Không thể báo lên Phòng chung: ${err.message}`, 'error');
    } finally {
      setWarRoomBusy(false);
    }
  };

  const handleRunPipeline = async () => {
    if (!activeProject || pipelineRunning || currentUser?.role === 'dept') return;
    setPipelineRunning(true);
    try {
      const res = await runAiPipeline(activeProject.code);
      onStateUpdate?.(res);
      setPipelineSummary({
        projectCode: activeProject.code,
        projectName: activeProject.name,
        completedAt: nowTime(),
        message:
          res?.message ||
          `Hoàn tất dây chuyền bàn giao 4 AI cho dự án ${activeProject.code}.`,
        steps: normalizePipelineSteps(res),
      });
      onToast?.(`Dây chuyền 4 AI đã hoàn tất bàn giao cho ${activeProject.code}!`);
    } catch (err) {
      onToast?.(`Không thể chạy Dây chuyền 4 AI: ${err.message}`, 'error');
    } finally {
      setPipelineRunning(false);
    }
  };

  const insertMention = (tag) => {
    setHumanReply((prev) => {
      const prefix = prev.length > 0 && !prev.endsWith(' ') ? `${prev} ` : prev;
      return `${prefix}${tag} `;
    });
    warRoomInputRef.current?.focus();
  };

  const handleCreateIssueThread = async (e) => {
    e.preventDefault();
    const title = newIssueTitle.trim();
    if (!title || warRoomBusy) return;

    setWarRoomBusy(true);
    try {
      const res = await createWarRoomThread({
        projectCode: targetProject?.code || 'PRJ-01',
        title,
        raisedBy: 'pulse',
        severity: 'medium',
        actorName: currentUser?.name || 'Người dùng',
      });
      onStateUpdate?.(res);
      const createdId = res?.thread?.id || res?.warRoomThreads?.[0]?.id;
      if (createdId) setActiveThreadId(createdId);
      setNewIssueTitle('');
      setShowNewIssue(false);
      onToast?.('Các AI trong Phòng làm việc chung đã bắt đầu thảo luận vấn đề!');
    } catch (err) {
      onToast?.(`Không thể tạo chủ đề thảo luận: ${err.message}`, 'error');
    } finally {
      setWarRoomBusy(false);
    }
  };

  const handleSendHumanToWarRoom = async (e) => {
    e.preventDefault();
    const text = humanReply.trim();
    if (!text || !activeThread || warRoomBusy) return;

    setWarRoomBusy(true);
    try {
      const res = await replyWarRoomThread(activeThread.id, {
        senderName: currentUser?.name || 'Bạn',
        text,
      });
      onStateUpdate?.(res);
      setHumanReply('');
    } catch (err) {
      onToast?.(`Không thể gửi trao đổi: ${err.message}`, 'error');
    } finally {
      setWarRoomBusy(false);
    }
  };

  const handleResolveThread = async (thread, executeAction) => {
    if (!thread || resolving) return;
    setResolving(true);
    setResolveMenuOpen(false);
    try {
      const res = await resolveWarRoomThread(thread.id, {
        actorName: currentUser?.name || 'Quản lý',
        executeAction,
      });
      onStateUpdate?.(res);
      const actionMeta = RESOLVE_ACTIONS.find((a) => a.id === executeAction);
      onToast?.(actionMeta?.toast || 'Đã chốt phương án thành công!');
    } catch (err) {
      onToast?.(`Không thể chốt phương án: ${err.message}`, 'error');
    } finally {
      setResolving(false);
    }
  };

  const handleSaveWebhook = async (e) => {
    e.preventDefault();
    if (webhookSaving) return;
    setWebhookSaving(true);
    try {
      const res = await updateWebhookConfig({
        url: webhookUrl.trim(),
        enabled: webhookEnabled,
      });
      onStateUpdate?.(res);
      setWebhookModalOpen(false);
      onToast?.('Đã lưu cấu hình Webhook cảnh báo tự động!');
    } catch (err) {
      onToast?.(`Lỗi lưu cấu hình Webhook: ${err.message}`, 'error');
    } finally {
      setWebhookSaving(false);
    }
  };

  const handleTestWebhook = async () => {
    const url = webhookUrl.trim();
    if (!url) {
      onToast?.('Vui lòng nhập Webhook URL trước khi gửi thử', 'warn');
      return;
    }
    if (webhookTesting) return;
    setWebhookTesting(true);
    try {
      const res = await testWebhook(url);
      if (res?.ok === false) {
        onToast?.(res?.error || 'Gửi thử Webhook thất bại', 'error');
      } else {
        onToast?.(res?.message || 'Đã gửi thông báo thử tới Webhook thành công!');
      }
    } catch (err) {
      onToast?.(`Gửi thử Webhook thất bại: ${err.message}`, 'error');
    } finally {
      setWebhookTesting(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-slate-900/20 backdrop-blur-[2px] flex justify-end"
        onClick={onClose}
      >
        <div
          className="w-full max-w-2xl bg-white h-full shadow-2xl border-l border-slate-200/70 flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Drawer Header */}
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2 bg-[#FAFBFD]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-800 truncate">
                    Văn phòng Trợ lý AI
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap ${engineMeta.cls}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${engineMeta.dot}`} />
                    {engineMeta.label}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  {activeProject
                    ? `Ngữ cảnh: ${activeProject.code} · ${activeProject.name}`
                    : 'Ngữ cảnh: Toàn hệ thống'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {activeProject && currentUser?.role !== 'dept' && (
                <button
                  type="button"
                  disabled={pipelineRunning}
                  onClick={handleRunPipeline}
                  title="Chạy dây chuyền 4 AI (BA → Kiến trúc → Kế hoạch → Kiểm thử)"
                  aria-label="Chạy dây chuyền 4 AI"
                  className="h-8 w-8 rounded-lg inline-flex items-center justify-center bg-[#E0EEFF] hover:bg-blue-100 text-[#2563EB] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {pipelineRunning ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Workflow className="w-4 h-4" />
                  )}
                </button>
              )}

              <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => onModeChange?.('chat')}
                  title="Trò chuyện 1-1 với từng Trợ lý AI"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                    mode === 'chat' ? 'bg-white text-[#2563EB] shadow-2xs' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Trợ lý AI</span>
                </button>
                <button
                  type="button"
                  onClick={() => onModeChange?.('warroom')}
                  title="Phòng làm việc chung của các AI"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                    mode === 'warroom' ? 'bg-white text-[#2563EB] shadow-2xs' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Phòng AI</span>
                  {openCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-600 text-[10px] font-semibold">
                      {openCount}
                    </span>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setWebhookUrl(webhookConfig?.url || '');
                  setWebhookEnabled(Boolean(webhookConfig?.enabled));
                  setWebhookModalOpen(true);
                }}
                title="Cài đặt Webhook cảnh báo (Zalo / Telegram / Slack)"
                aria-label="Cài đặt Webhook"
                className="relative h-8 w-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-[#2563EB] hover:bg-[#F2F6FB] transition-colors cursor-pointer"
              >
                <Settings className="w-4 h-4" />
                {webhookConfig?.enabled && webhookConfig?.url && (
                  <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-emerald-500" />
                )}
              </button>

              <button
                type="button"
                onClick={onClose}
                title="Đóng"
                aria-label="Đóng"
                className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* MODE 1: 1-on-1 CHAT WITH EACH AI AGENT */}
          {mode === 'chat' ? (
            <div className="flex-1 flex flex-col min-h-0">
              {/* Agent Selector Bar */}
              <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto bg-white">
                {activeAgents.map((ag) => (
                  <button
                    key={ag.id}
                    type="button"
                    onClick={() => setSelectedAgentId(ag.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      selectedAgentId === ag.id
                        ? 'bg-sky-500 text-white'
                        : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        selectedAgentId === ag.id ? 'bg-white' : ag.dot
                      }`}
                    />
                    {ag.name}
                  </button>
                ))}
              </div>

              {/* Active Agent Meta + Auto-Apply Toggle + Escalate Button */}
              <div className="px-5 py-2.5 bg-[#FAFBFD] border-b border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-slate-500 truncate min-w-0">
                  <span className="truncate">
                    <strong className="text-slate-700">{selectedAgent.name}:</strong> {selectedAgent.role}
                  </span>
                  {aiToolCatalog.length > 0 && (
                    <span
                      title={enabledToolsTooltip}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 cursor-help ${
                        enabledToolsForSelectedAgent.length > 0
                          ? 'bg-[#E0EEFF] text-[#2563EB]'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Wrench className="w-2.5 h-2.5" />
                      {enabledToolsForSelectedAgent.length} công cụ sẵn sàng
                    </span>
                  )}
                  {selectedAgent.id === 'presenter' && (
                    <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E0EEFF] text-[#2563EB] text-[10px] font-semibold shrink-0">
                      <Presentation className="w-3 h-3" />
                      Trình chiếu Slide
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <label
                    title="Bật để AI tự động áp dụng các cập nhật vào dự án mà không cần bấm xác nhận"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200/70 hover:border-sky-300 text-slate-600 text-[11px] font-medium whitespace-nowrap cursor-pointer select-none transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={autoApply}
                      onChange={(e) => setAutoApply(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-sky-500 focus:ring-sky-400 cursor-pointer"
                    />
                    <span>Tự động áp dụng</span>
                  </label>
                  <button
                    type="button"
                    disabled={warRoomBusy}
                    onClick={escalateToWarRoom}
                    title="Báo vấn đề lên Phòng làm việc chung"
                    aria-label="Báo vấn đề lên Phòng làm việc chung"
                    className="h-8 w-8 rounded-lg inline-flex items-center justify-center bg-amber-50 hover:bg-amber-100 text-amber-700 cursor-pointer transition-colors disabled:opacity-60"
                  >
                    <AlertTriangle className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#F7F9FC]">
                {currentChat.map((m) => {
                  const hasActions = m.from === 'ai' && Array.isArray(m.proposedActions) && m.proposedActions.length > 0;
                  const hasPresentation =
                    m.from === 'ai' &&
                    m.presentation &&
                    Array.isArray(m.presentation.slides) &&
                    m.presentation.slides.length > 0;
                  const isApplied = Boolean(m.applied || m.autoApplied);
                  const isApplyingThis = applyingMsgId === m.id;
                  const slideProjectCode = m.projectCode || activeProject?.code || targetProject?.code;
                  return (
                    <div
                      key={m.id}
                      className={`flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`${
                          hasPresentation ? 'w-full max-w-[96%]' : 'max-w-[85%]'
                        } rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                          m.from === 'user'
                            ? 'bg-sky-500 text-white'
                            : 'bg-white border border-slate-200/70 text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
                        }`}
                      >
                        <div
                          className={`text-[10px] mb-1 font-medium ${
                            m.from === 'user' ? 'text-sky-100' : 'text-slate-400'
                          }`}
                        >
                          {m.from === 'user' ? currentUser?.name || 'Bạn' : selectedAgent.name} · {m.time}
                        </div>

                        {m.fileName && (
                          <div
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium mb-1.5 ${
                              m.from === 'user'
                                ? 'bg-white/20 text-white'
                                : 'bg-sky-50 text-sky-700'
                            }`}
                          >
                            <FileText className="w-3 h-3 shrink-0" />
                            <span className="truncate max-w-[220px]">{m.fileName}</span>
                          </div>
                        )}

                        <div className="whitespace-pre-line">{m.text}</div>

                        {hasPresentation && (
                          <SlideDeckViewer
                            presentation={m.presentation}
                            compact
                            modelUsed={m.modelUsed}
                            saving={savingPresentationMsgId === m.id}
                            saved={Boolean(m.presentationSaved)}
                            onSaveToProject={
                              slideProjectCode ? () => handleSavePresentation(m) : null
                            }
                          />
                        )}

                        {hasActions && (() => {
                          const totalActions = m.proposedActions.length;
                          const checkedCount = m.proposedActions.filter((_, i) =>
                            isActionChecked(m.id, i)
                          ).length;
                          const allChecked = checkedCount === totalActions;
                          return (
                            <div className="bg-[#FAFBFD] border border-slate-200/70 rounded-xl p-3 mt-2.5 space-y-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <Wrench className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                                  <span className="text-[11px] font-semibold text-slate-700 truncate">
                                    Đề xuất thao tác hệ thống ({checkedCount}/{totalActions})
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  {!isApplied && totalActions > 1 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        toggleAllActionsForMsg(m.id, totalActions, !allChecked)
                                      }
                                      className="text-[10.5px] font-medium text-[#2563EB] hover:underline cursor-pointer"
                                    >
                                      {allChecked ? 'Bỏ chọn hết' : 'Chọn tất cả'}
                                    </button>
                                  )}
                                  {(m.projectCode || targetProject?.code) && (
                                    <span className="px-2 py-0.5 rounded-full bg-[#E0EEFF] text-[#2563EB] text-[10px] font-semibold">
                                      {m.projectCode || targetProject?.code}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <ul className="space-y-1.5">
                                {m.proposedActions.map((act, idx) => {
                                  const checked = isActionChecked(m.id, idx);
                                  const toolId =
                                    typeof act === 'object' && act
                                      ? act.tool || act.type || act.action || ''
                                      : '';
                                  const previewText =
                                    typeof act === 'object' && act ? act.preview || '' : '';
                                  return (
                                    <li key={act?.id || idx}>
                                      <label
                                        className={`flex items-start gap-2.5 rounded-xl border border-slate-200/70 px-2.5 py-2 transition-colors ${
                                          isApplied || isApplyingThis
                                            ? 'bg-white/70 cursor-default'
                                            : checked
                                              ? 'bg-white hover:bg-[#F2F6FB] cursor-pointer'
                                              : 'bg-slate-50/70 opacity-65 hover:opacity-90 cursor-pointer'
                                        }`}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          disabled={isApplied || isApplyingThis}
                                          onChange={() => toggleActionChecked(m.id, idx)}
                                          className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB] cursor-pointer disabled:cursor-default shrink-0"
                                        />
                                        <div className="min-w-0 flex-1 space-y-0.5">
                                          <div className="flex flex-wrap items-center gap-1.5">
                                            {toolId && (
                                              <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#F2F6FB] text-[#2563EB]">
                                                {toolId}
                                              </span>
                                            )}
                                            <span className="text-[11.5px] font-medium text-slate-800 leading-snug">
                                              {formatProposedAction(act)}
                                            </span>
                                          </div>
                                          {previewText && (
                                            <div className="text-[11px] text-slate-500 leading-snug">
                                              {previewText}
                                            </div>
                                          )}
                                        </div>
                                      </label>
                                    </li>
                                  );
                                })}
                              </ul>

                              {isApplied &&
                                Array.isArray(m.appliedSummaries) &&
                                m.appliedSummaries.length > 0 && (
                                  <div className="rounded-xl bg-emerald-50/70 px-2.5 py-2 space-y-1">
                                    {m.appliedSummaries.map((line, i) => (
                                      <div
                                        key={i}
                                        className="flex items-start gap-1.5 text-[11px] text-emerald-700"
                                      >
                                        <CheckCircle2 className="w-3 h-3 mt-0.5 shrink-0" />
                                        <span>{line}</span>
                                      </div>
                                    ))}
                                  </div>
                                )}

                              {m.notifyGroup && (
                                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 text-[11px] font-medium">
                                  <AlertTriangle className="w-3 h-3 shrink-0" />
                                  <span>
                                    Sẽ tự động báo lên Phòng làm việc chung:{' '}
                                    {m.notifyReason || 'Phát hiện vướng mắc cần phối hợp'}
                                  </span>
                                </div>
                              )}

                              <div className="pt-1.5 border-t border-slate-200/70 flex items-center justify-between gap-2">
                                {isApplied ? (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-medium">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Đã thực thi lên hệ thống
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={Boolean(applyingMsgId) || checkedCount === 0}
                                    onClick={() => handleApplyAiActions(m)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50"
                                  >
                                    {isApplyingThis ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                    )}
                                    Thực thi {checkedCount} thao tác lên hệ thống
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })()}

                        {m.from === 'ai' && m.handoff && m.handoff.agentId && (
                          <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                            <button
                              type="button"
                              disabled={chatLoading}
                              onClick={() => handleHandoff(m.handoff)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E0EEFF] hover:bg-blue-100 text-[#2563EB] text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <Sparkles className="w-3.5 h-3.5 shrink-0" />
                              <span>Bàn giao: {m.handoff.label || m.handoff.agentId}</span>
                              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {chatLoading && (
                  <div className="flex justify-start">
                    <div className="inline-flex items-center gap-2 rounded-2xl bg-white border border-slate-200/70 px-4 py-2.5 text-xs text-slate-500 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-500" />
                      <span>{selectedAgent.name} đang phân tích...</span>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Quick Prompts + Input */}
              <div className="p-4 border-t border-slate-100 bg-white space-y-2.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {selectedAgent.quickPrompts.map((qp) => (
                    <button
                      key={qp}
                      type="button"
                      disabled={chatLoading}
                      onClick={() => sendChat(qp)}
                      className="px-2.5 py-1 rounded-full bg-[#F2F6FB] hover:bg-sky-50 text-slate-600 hover:text-sky-700 text-[11px] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {qp}
                    </button>
                  ))}
                </div>

                {attachedFile && (
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 text-[11px] font-medium max-w-full">
                      <FileText className="w-3 h-3 shrink-0" />
                      <span className="truncate max-w-[280px]">{attachedFile.name}</span>
                      <button
                        type="button"
                        onClick={() => setAttachedFile(null)}
                        title="Gỡ file đính kèm"
                        className="ml-0.5 rounded-full p-0.5 hover:bg-sky-100 text-sky-600 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendChat();
                  }}
                  className="flex gap-2"
                >
                  <input
                    ref={chatFileInputRef}
                    type="file"
                    accept=".md,.txt,.text"
                    onChange={handleChatFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={chatLoading}
                    onClick={() => chatFileInputRef.current?.click()}
                    title="Đính kèm tệp (.md, .txt)"
                    aria-label="Đính kèm tệp"
                    className="h-9 w-9 shrink-0 inline-flex items-center justify-center rounded-xl border border-slate-200/70 bg-[#FAFBFD] hover:bg-[#F2F6FB] hover:text-[#2563EB] text-slate-500 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Paperclip className="w-4 h-4" />
                  </button>
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    disabled={chatLoading}
                    placeholder={
                      attachedFile
                        ? `Ghi chú thêm cho file ${attachedFile.name} (hoặc bấm Gửi ngay)...`
                        : selectedAgent.id === 'presenter'
                          ? 'Yêu cầu AI Thuyết trình tạo bộ Slide trình bày, biểu đồ ROI hoặc dán ý tưởng...'
                          : `Hỏi ${selectedAgent.name} về ${activeProject?.code || 'dự án'}...`
                    }
                    className="flex-1 rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3.5 py-2 text-xs text-slate-700 focus:outline-none focus:border-sky-300 focus:bg-white disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={chatLoading || (!chatInput.trim() && !attachedFile)}
                    title="Gửi tin nhắn"
                    aria-label="Gửi tin nhắn"
                    className="h-9 w-9 shrink-0 inline-flex items-center justify-center rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white cursor-pointer transition-colors disabled:opacity-50"
                  >
                    {chatLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                  </button>
                </form>
              </div>
            </div>
          ) : (
            /* MODE 2: SHARED AI WAR ROOM (SERVER-PERSISTED) */
            <div className="flex-1 flex min-h-0">
              {/* Left Thread List */}
              <div className="w-60 border-r border-slate-100 bg-[#FAFBFD] flex flex-col shrink-0">
                <div className="p-3 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Vấn đề ({threads.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowNewIssue((v) => !v)}
                    title="Nêu vấn đề mới"
                    aria-label="Nêu vấn đề mới"
                    className="h-7 w-7 rounded-lg inline-flex items-center justify-center bg-[#E0EEFF] hover:bg-blue-100 text-[#2563EB] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {showNewIssue && (
                  <form
                    onSubmit={handleCreateIssueThread}
                    className="p-2.5 border-b border-slate-100 bg-white space-y-2"
                  >
                    <input
                      type="text"
                      value={newIssueTitle}
                      onChange={(e) => setNewIssueTitle(e.target.value)}
                      placeholder="VD: Trễ API đối tác 3 ngày..."
                      className="w-full rounded-lg border border-slate-200/70 px-2.5 py-1.5 text-xs focus:outline-none focus:border-sky-300"
                      autoFocus
                    />
                    <button
                      type="submit"
                      disabled={warRoomBusy || !newIssueTitle.trim()}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-600 text-white text-[11px] font-medium cursor-pointer disabled:opacity-60"
                    >
                      {warRoomBusy && <Loader2 className="w-3 h-3 animate-spin" />}
                      Gọi nhóm AI thảo luận
                    </button>
                  </form>
                )}

                <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
                  {threads.length === 0 ? (
                    <div className="p-4 text-center text-[11px] text-slate-400">
                      Chưa có sự cố nào được báo lên Phòng làm việc chung.
                    </div>
                  ) : (
                    threads.map((th) => (
                      <button
                        key={th.id}
                        type="button"
                        onClick={() => {
                          setActiveThreadId(th.id);
                          setResolveMenuOpen(false);
                        }}
                        className={`w-full text-left p-2.5 rounded-xl transition-colors cursor-pointer ${
                          activeThread?.id === th.id
                            ? 'bg-[#E0EEFF] text-slate-800'
                            : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200/70'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] mb-1">
                          <span className="font-semibold text-sky-700">{th.projectCode}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded-full font-medium ${
                              th.status === 'resolved'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-600'
                            }`}
                          >
                            {th.status === 'resolved' ? 'Đã chốt' : 'Đang xử lý'}
                          </span>
                        </div>
                        <div className="text-xs font-medium line-clamp-2 leading-snug">{th.title}</div>
                      </button>
                    ))
                  )}
                </div>
              </div>

              {/* Right Multi-Agent Debate Stream */}
              <div className="flex-1 flex flex-col min-w-0 bg-[#F7F9FC]">
                {activeThread ? (
                  <>
                    <div className="px-4 py-3 bg-white border-b border-slate-100 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                          <span className="font-semibold text-sky-700">{activeThread.projectCode}</span>
                          <span>·</span>
                          <span>
                            {activeThread.status === 'resolved'
                              ? 'Phương án đã được chốt'
                              : 'Nhóm AI đang phối hợp xử lý'}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-slate-800 mt-0.5 leading-snug">
                          {activeThread.title}
                        </div>
                      </div>

                      {activeThread.status === 'resolved' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-medium shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Đã chốt
                        </span>
                      ) : (
                        <div className="relative shrink-0" ref={resolveMenuRef}>
                          <button
                            type="button"
                            disabled={resolving}
                            onClick={() => setResolveMenuOpen((v) => !v)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-medium cursor-pointer transition-colors disabled:opacity-60"
                          >
                            {resolving ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            Chốt phương án
                            <ChevronDown className="w-3 h-3 opacity-90" />
                          </button>

                          {resolveMenuOpen && (
                            <div className="absolute right-0 mt-1.5 w-64 rounded-2xl border border-slate-200/70 bg-white p-1.5 shadow-xl z-20">
                              <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                Hành động khi chốt
                              </div>
                              {RESOLVE_ACTIONS.map((act) => {
                                const Icon = act.icon;
                                return (
                                  <button
                                    key={act.id}
                                    type="button"
                                    onClick={() => handleResolveThread(activeThread, act.id)}
                                    className="w-full flex items-start gap-2.5 rounded-xl px-2.5 py-2 text-left hover:bg-[#F2F6FB] transition-colors cursor-pointer"
                                  >
                                    <div className="mt-0.5 w-6 h-6 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                                      <Icon className="w-3.5 h-3.5" />
                                    </div>
                                    <div className="min-w-0">
                                      <div className="text-xs font-medium text-slate-800 leading-tight">
                                        {act.label}
                                      </div>
                                      <div className="text-[10.5px] text-slate-400 mt-0.5 leading-snug">
                                        {act.desc}
                                      </div>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* 30-second Executive Decision Summary */}
                    <div className="px-4 pt-3 bg-[#F7F9FC]">
                      <div className="bg-white border border-slate-200/70 rounded-xl p-3 space-y-2 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-slate-800">
                            Tóm tắt Ra quyết định 30 giây
                          </span>
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${
                              activeThread.severity === 'high'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {activeThread.severity === 'high'
                              ? 'Ưu tiên cao (Ảnh hưởng mốc V1)'
                              : 'Cần thống nhất sớm'}
                          </span>
                        </div>
                        <div className="space-y-1.5 text-xs leading-relaxed text-slate-600">
                          <div>
                            <span className="font-medium text-slate-700">Phương án đề xuất: </span>
                            <span>
                              {threadProposal(activeThread)}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] pt-0.5 border-t border-slate-100">
                            <div>
                              <span className="font-medium text-slate-500">Mức độ: </span>
                              <span className="text-slate-700">
                                {activeThread.severity === 'high'
                                  ? 'Ưu tiên cao (Ảnh hưởng mốc V1)'
                                  : 'Cần thống nhất sớm'}
                              </span>
                            </div>
                            <div>
                              <span className="font-medium text-slate-500">Hành động gợi ý: </span>
                              <span className="font-medium text-sky-700">
                                {activeThread.suggestedAction === 'create_task'
                                  ? 'Tạo đầu việc sửa ngay trên Gantt'
                                  : 'Tạo Change Request sang V2'}
                              </span>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-slate-100">
                            <span className="text-[11px] font-medium text-slate-500 mr-0.5">
                              {consensusStats.inferred ? 'Nhận định từ nội dung:' : 'Phiếu đã chốt:'}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-medium text-emerald-700">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              Đồng ý ({consensusStats.agree})
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10.5px] font-medium text-amber-700">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                              Lưu ý ({consensusStats.caution})
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10.5px] font-medium text-rose-700">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                              Phản đối ({consensusStats.disagree})
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Discussion Messages */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-3">
                      {(activeThread.messages || []).map((m) => {
                        const agentKey = m.agentId || m.senderId || '';
                        const isHuman = Boolean(
                          m.isHuman || m.senderId === 'human' || m.agentId === 'human'
                        );
                        const ag = !isHuman
                          ? activeAgents.find((a) => a.id === agentKey) ||
                            AI_AGENTS.find((a) => a.id === agentKey) ||
                            activeAgents.find((a) => {
                              const s = String(m.senderName || m.sender || '').toLowerCase();
                              return (
                                (a.id === 'qa' && /qa|kiểm thử|uat/i.test(s)) ||
                                (a.id === 'planner' && /planner|lập kế hoạch|gantt|sprint/i.test(s)) ||
                                (a.id === 'ba_sa' && /ba|sa|kiến trúc/i.test(s)) ||
                                (a.id === 'scope' && /scope|phạm vi|cr/i.test(s)) ||
                                (a.id === 'pulse' && /pulse|hiệu suất|sla/i.test(s)) ||
                                (a.id === 'presenter' && /presenter|thuyết trình/i.test(s)) ||
                                (a.name && s.includes(a.name.toLowerCase()))
                              );
                            })
                          : null;
                        const displayName = isHuman
                          ? m.senderName || m.sender || currentUser?.name || 'Bạn'
                          : ag?.name || m.senderName || m.sender || 'Trợ lý AI';
                        const stanceMeta = !isHuman ? getStanceMeta(m.stance) : null;
                        return (
                          <div
                            key={m.id}
                            className={`rounded-2xl p-3.5 text-xs leading-relaxed ${
                              isHuman
                                ? 'bg-sky-500 text-white ml-8'
                                : 'bg-white border border-slate-200/70 text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                <span
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold ${
                                    isHuman ? 'bg-white/20 text-white' : ag?.pill || 'bg-sky-50 text-sky-700'
                                  }`}
                                >
                                  {!isHuman && <Bot className="w-3 h-3 shrink-0" />}
                                  {displayName}
                                </span>
                                {stanceMeta && (
                                  <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium ${stanceMeta.cls}`}
                                  >
                                    <span className={`w-1.5 h-1.5 rounded-full ${stanceMeta.dot}`} />
                                    {stanceMeta.label}
                                  </span>
                                )}
                              </div>
                              <span className={`text-[10px] shrink-0 ${isHuman ? 'text-sky-100' : 'text-slate-400'}`}>
                                {m.time}
                              </span>
                            </div>
                            <div className="whitespace-pre-line">{m.text}</div>
                          </div>
                        );
                      })}
                      <div ref={warRoomEndRef} />
                    </div>

                    {/* Human Join Debate Input + @mention Quick-Summon Chips */}
                    <div className="border-t border-slate-100 bg-white px-3.5 pt-2.5 pb-3.5 space-y-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10.5px] font-medium text-slate-400">
                          Gọi nhanh AI:
                        </span>
                        {mentionChips.map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            disabled={warRoomBusy}
                            onClick={() => insertMention(tag)}
                            className="px-2 py-0.5 rounded-full bg-[#F2F6FB] hover:bg-sky-50 text-slate-600 hover:text-sky-700 text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {tag}
                          </button>
                        ))}
                      </div>
                      <form onSubmit={handleSendHumanToWarRoom} className="flex gap-2">
                        <input
                          ref={warRoomInputRef}
                          type="text"
                          value={humanReply}
                          onChange={(e) => setHumanReply(e.target.value)}
                          disabled={warRoomBusy}
                          placeholder="Gõ @BA, @QA... hoặc ra chỉ đạo cho nhóm AI..."
                          className="flex-1 rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-sky-300 focus:bg-white disabled:opacity-60"
                        />
                        <button
                          type="submit"
                          disabled={warRoomBusy || !humanReply.trim()}
                          title="Gửi trao đổi"
                          aria-label="Gửi trao đổi"
                          className="h-9 w-9 shrink-0 inline-flex items-center justify-center rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white cursor-pointer transition-colors disabled:opacity-50"
                        >
                          {warRoomBusy ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Send className="w-4 h-4" />
                          )}
                        </button>
                      </form>
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
                    Chọn một chủ đề hoặc bấm "+ Nêu vấn đề" để nhóm AI cùng thảo luận.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Centered Floating Modal: Auto Handoff Pipeline Summary */}
      {pipelineSummary && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/20 p-4 backdrop-blur-[2px]"
          onClick={() => setPipelineSummary(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 bg-[#FAFBFD] px-5 py-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                  <Workflow className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-800 truncate">
                      Tóm tắt Bàn giao Dây chuyền 4 AI
                    </h3>
                    <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[10px] font-semibold shrink-0">
                      {pipelineSummary.projectCode}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate">
                    {pipelineSummary.projectName} · Hoàn tất lúc {pipelineSummary.completedAt}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPipelineSummary(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Sequential Handoff Flow Strip */}
              <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2.5">
                {pipelineSummary.steps.map((step, idx) => (
                  <React.Fragment key={step.key}>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${step.pill}`}
                    >
                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                      {step.label}
                    </span>
                    {idx < pipelineSummary.steps.length - 1 && (
                      <ArrowRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                    )}
                  </React.Fragment>
                ))}
              </div>

              {/* Step-by-step Handoff Details */}
              <div className="space-y-2.5 max-h-[50vh] overflow-y-auto pr-0.5">
                {pipelineSummary.steps.map((step, idx) => (
                  <div
                    key={step.key}
                    className="rounded-xl border border-slate-200/70 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-600 shrink-0">
                          {idx + 1}
                        </span>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${step.pill}`}
                        >
                          {step.label}
                        </span>
                        <span className="text-[11px] text-slate-400 truncate">{step.role}</span>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 shrink-0">
                        <CheckCircle2 className="w-3 h-3" />
                        {step.status}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600 pl-7">{step.summary}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-[#FAFBFD] px-5 py-3.5">
              <span className="text-[11px] text-slate-500 truncate">{pipelineSummary.message}</span>
              <button
                type="button"
                onClick={() => setPipelineSummary(null)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 px-4 py-2 text-xs font-medium text-white transition cursor-pointer shrink-0"
              >
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Centered Floating Modal: Webhook Settings */}
      {webhookModalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/20 p-4 backdrop-blur-[2px]"
          onClick={() => setWebhookModalOpen(false)}
        >
          <form
            onSubmit={handleSaveWebhook}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 bg-[#FAFBFD] px-5 py-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
                  <Bell className="w-3.5 h-3.5" />
                </div>
                <h3 className="text-sm font-semibold text-slate-800">
                  Cấu hình Cảnh báo Webhook
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setWebhookModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600">
                  Webhook URL (Zalo / Telegram / Slack)
                </label>
                <input
                  type="url"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  placeholder="https://hooks.slack.com/services/... hoặc Zalo/Telegram Bot URL"
                  className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3.5 py-2.5 text-xs text-slate-700 placeholder:text-slate-400 focus:border-sky-300 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3.5 py-3">
                <div>
                  <div className="text-xs font-medium text-slate-700">Bật cảnh báo tự động</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Tự động đẩy thông báo khi Phòng AI ghi nhận sự cố hoặc chốt phương án
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={webhookEnabled}
                  onClick={() => setWebhookEnabled((v) => !v)}
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    webhookEnabled ? 'bg-sky-500' : 'bg-slate-200'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                      webhookEnabled ? 'translate-x-4.5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-[#FAFBFD] px-5 py-3.5">
              <button
                type="button"
                disabled={webhookTesting || !webhookUrl.trim()}
                onClick={handleTestWebhook}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/70 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-sky-700 transition cursor-pointer disabled:opacity-50"
              >
                {webhookTesting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                Gửi thử Webhook
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWebhookModalOpen(false)}
                  className="rounded-xl border border-slate-200/70 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={webhookSaving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 px-4 py-2 text-xs font-medium text-white transition cursor-pointer disabled:opacity-60"
                >
                  {webhookSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Lưu cấu hình
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
