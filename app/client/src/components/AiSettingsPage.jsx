import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Cpu,
  Edit3,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Users,
  Wifi,
  X,
  XCircle,
} from 'lucide-react';
import {
  createAiProvider,
  createAiRole,
  deleteAiProvider,
  deleteAiRole,
  syncAiProviders,
  testAiProvider,
  updateAiLimits,
  updateAiProvider,
  updateAiRole,
} from '../api';
import { InfoTip } from './ContextualComment';
import AgentStudioModal from './AgentStudioModal';

const FALLBACK_PRESETS = {
  gemini: {
    id: 'gemini',
    label: 'Google Gemini',
    hint: 'Tốc độ nhanh, cửa sổ ngữ cảnh lớn 1M token.',
    kind: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    models: [
      { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash', tier: 'cheap', context: '1M', enabled: true, flag: 'new' },
      { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro', tier: 'reasoning', context: '1M', enabled: true },
    ],
  },
  openai: {
    id: 'openai',
    label: 'OpenAI',
    hint: 'Ổn định, hỗ trợ tốt định dạng JSON và suy luận.',
    kind: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    models: [
      { id: 'gpt-4o-mini', name: 'GPT-4o mini', tier: 'cheap', context: '128K', enabled: true },
      { id: 'gpt-4o', name: 'GPT-4o', tier: 'standard', context: '128K', enabled: true },
    ],
  },
  anthropic: {
    id: 'anthropic',
    label: 'Anthropic Claude',
    hint: 'Mạnh về viết đặc tả BRD/AC và phản biện kiến trúc.',
    kind: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    models: [
      { id: 'claude-3-5-haiku-latest', name: 'Claude 3.5 Haiku', tier: 'cheap', context: '200K', enabled: true },
      { id: 'claude-3-7-sonnet-latest', name: 'Claude 3.7 Sonnet', tier: 'standard', context: '200K', enabled: true },
    ],
  },
  openrouter: {
    id: 'openrouter',
    label: 'OpenRouter (Đa nhà cung cấp)',
    hint: 'Một khóa API dùng nhiều mô hình qua chuẩn OpenAI.',
    kind: 'openai_compat',
    baseUrl: 'https://openrouter.ai/api/v1',
    models: [
      { id: 'google/gemini-2.5-flash', name: 'Gemini 2.5 Flash (OR)', tier: 'cheap', context: '1M', enabled: true },
      { id: 'anthropic/claude-3.7-sonnet', name: 'Claude 3.7 Sonnet (OR)', tier: 'standard', context: '200K', enabled: true },
    ],
  },
  custom: {
    id: 'custom',
    label: 'OpenAI-Compatible (Tùy chỉnh)',
    hint: 'Kết nối cổng proxy doanh nghiệp, Azure OpenAI hoặc Gateway nội bộ.',
    kind: 'openai_compat',
    baseUrl: '',
    models: [
      { id: 'gpt-4o-mini', name: 'Custom Fast Model', tier: 'cheap', context: '128K', enabled: true },
    ],
  },
};

const TIER_META = {
  cheap: { label: 'Tiết kiệm', cls: 'bg-emerald-50 text-emerald-700' },
  standard: { label: 'Tiêu chuẩn', cls: 'bg-sky-50 text-sky-700' },
  reasoning: { label: 'Suy luận', cls: 'bg-indigo-50 text-indigo-700' },
};

const PROVIDER_BADGE = {
  gemini: { short: 'GM', cls: 'bg-sky-50 text-sky-700' },
  openai: { short: 'OA', cls: 'bg-emerald-50 text-emerald-700' },
  anthropic: { short: 'CL', cls: 'bg-amber-50 text-amber-700' },
  openrouter: { short: 'OR', cls: 'bg-indigo-50 text-indigo-700' },
  custom: { short: 'CU', cls: 'bg-slate-100 text-slate-600' },
};

function formatVnd(amount) {
  const n = Number(amount) || 0;
  return `${Math.round(n).toLocaleString('vi-VN')} ₫`;
}

function getProviderStatus(prov) {
  if (prov.enabled === false) {
    return { label: 'Đang tắt', cls: 'bg-slate-100 text-slate-500' };
  }
  if (!prov.hasKey) {
    return { label: 'Chưa có khóa', cls: 'bg-amber-50 text-amber-700' };
  }
  if (prov.lastTestOk === false) {
    return { label: 'Lỗi kết nối', cls: 'bg-rose-50 text-rose-700' };
  }
  return { label: 'Dùng được', cls: 'bg-emerald-50 text-emerald-700' };
}

function ToggleSwitch({ checked, disabled, onChange, title }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        if (!disabled) onChange?.(!checked);
      }}
      title={title}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
      } ${checked ? 'bg-[#2563EB]' : 'bg-slate-200'}`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform ${
          checked ? 'translate-x-[18px]' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

export default function AiSettingsPage({
  aiProviders = [],
  aiProviderPresets = null,
  aiLimits = null,
  aiUsage = [],
  aiRoles = [],
  aiToolCatalog = [],
  currentUser,
  onStateUpdate,
  onToast,
}) {
  const [activeTab, setActiveTab] = useState('providers');
  const [busy, setBusy] = useState(false);

  const presets = useMemo(
    () => (aiProviderPresets && Object.keys(aiProviderPresets).length > 0 ? aiProviderPresets : FALLBACK_PRESETS),
    [aiProviderPresets]
  );

  const limits = useMemo(
    () => ({
      maxRepairRounds: aiLimits?.maxRepairRounds ?? 3,
      sessionBudgetVnd: aiLimits?.sessionBudgetVnd ?? 15000,
      monthThresholdVnd: aiLimits?.monthThresholdVnd ?? 2000000,
      perRunThresholdVnd: aiLimits?.perRunThresholdVnd ?? 5000,
    }),
    [aiLimits]
  );

  // --- Tab 1: Providers state & modals ---
  const [syncingModels, setSyncingModels] = useState(false);
  const [testingProviderId, setTestingProviderId] = useState(null);
  const [limitsModalOpen, setLimitsModalOpen] = useState(false);
  const [limitsForm, setLimitsForm] = useState(limits);

  const [addProviderStep, setAddProviderStep] = useState(null); // null | 'pick' | 'form'
  const [providerForm, setProviderForm] = useState(null);
  const [editingProvider, setEditingProvider] = useState(null);
  const [customModelInput, setCustomModelInput] = useState('');
  const [showKeyInput, setShowKeyInput] = useState(false);

  const [changeKeyProvider, setChangeKeyProvider] = useState(null);
  const [newApiKeyVal, setNewApiKeyVal] = useState('');
  const [showNewApiKey, setShowNewApiKey] = useState(false);

  // --- Tab 2: Roles & Agent Studio ---
  const [studioRoleId, setStudioRoleId] = useState(null);
  const [studioInitialPane, setStudioInitialPane] = useState('overview');
  const [addRoleModalOpen, setAddRoleModalOpen] = useState(false);
  const [newRoleForm, setNewRoleForm] = useState({
    name: '',
    short: '',
    title: '',
    goal: '',
    tier: 'standard',
  });

  // --- Tab 3: Skills Library ---
  const [skillSearch, setSkillSearch] = useState('');
  const [skillRoleFilter, setSkillRoleFilter] = useState('all');
  const [skillStatusFilter, setSkillStatusFilter] = useState('all');
  const [skillDetailTarget, setSkillDetailTarget] = useState(null); // { role, skill }
  const [libSkillModalOpen, setLibSkillModalOpen] = useState(false);
  const [libEditingTarget, setLibEditingTarget] = useState(null); // { roleId, skill } | null
  const [libSkillForm, setLibSkillForm] = useState({
    roleId: '',
    name: '',
    desc: '',
    body: '',
    tier: 'standard',
    status: 'active',
  });

  // --- Derived metrics ---
  const activeProvidersCount = useMemo(
    () => (aiProviders || []).filter((p) => p.enabled !== false && p.hasKey).length,
    [aiProviders]
  );
  const activeRolesCount = useMemo(
    () => (aiRoles || []).filter((r) => r.active !== false).length,
    [aiRoles]
  );
  const assignedRolesCount = useMemo(
    () => (aiRoles || []).filter((r) => Boolean(r.primaryModel?.model)).length,
    [aiRoles]
  );
  const anyProviderHasKey = useMemo(
    () => (aiProviders || []).some((p) => p.enabled !== false && p.hasKey),
    [aiProviders]
  );

  const providerRoleUsageCount = useMemo(() => {
    const map = {};
    for (const r of aiRoles || []) {
      const pids = new Set(
        [r.primaryModel?.providerId, r.fallbackModel?.providerId].filter(Boolean)
      );
      for (const pid of pids) {
        map[pid] = (map[pid] || 0) + 1;
      }
    }
    return map;
  }, [aiRoles]);

  const studioRole = useMemo(
    () => (aiRoles || []).find((r) => r.id === studioRoleId) || null,
    [aiRoles, studioRoleId]
  );

  // --- Tab 3 derived skills ---
  const skillsSummary = useMemo(() => {
    let defaultCount = 0;
    let customCount = 0;
    for (const r of aiRoles || []) {
      for (const s of r.skills || []) {
        if (s.isDefault) defaultCount += 1;
        else customCount += 1;
      }
    }
    return { defaultCount, customCount };
  }, [aiRoles]);

  const filteredSkillsByRole = useMemo(() => {
    const q = skillSearch.trim().toLowerCase();
    return (aiRoles || [])
      .filter((r) => skillRoleFilter === 'all' || r.id === skillRoleFilter)
      .map((r) => {
        const matched = (r.skills || []).filter((s) => {
          if (skillStatusFilter === 'active' && (s.status !== 'active' || s.enabled === false)) {
            return false;
          }
          if (skillStatusFilter === 'draft' && s.status !== 'draft') {
            return false;
          }
          if (skillStatusFilter === 'custom' && s.isDefault) {
            return false;
          }
          if (q) {
            const hay = `${s.name || ''} ${s.desc || ''} ${s.ref || ''} ${s.body || ''}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });
        return { role: r, skills: matched };
      })
      .filter((g) => g.skills.length > 0);
  }, [aiRoles, skillSearch, skillRoleFilter, skillStatusFilter]);

  // --- Tab 4 derived usage ---
  const usageSummary = useMemo(() => {
    let totalCost = 0;
    let totalTokens = 0;
    const byModel = new Map();
    const byRole = new Map();

    for (const u of aiUsage || []) {
      const cost = Number(u.costVnd) || 0;
      const toks = (Number(u.tokensIn) || 0) + (Number(u.tokensOut) || 0);
      totalCost += cost;
      totalTokens += toks;

      const mKey = u.model || 'unknown';
      const mRow = byModel.get(mKey) || { model: mKey, calls: 0, tokens: 0, costVnd: 0 };
      mRow.calls += 1;
      mRow.tokens += toks;
      mRow.costVnd += cost;
      byModel.set(mKey, mRow);

      const rKey = u.agentName || u.agentId || 'Khác';
      const rRow = byRole.get(rKey) || { roleName: rKey, calls: 0, tokens: 0, costVnd: 0 };
      rRow.calls += 1;
      rRow.tokens += toks;
      rRow.costVnd += cost;
      byRole.set(rKey, rRow);
    }

    return {
      totalCost,
      totalCalls: (aiUsage || []).length,
      totalTokens,
      byModel: Array.from(byModel.values()).sort((a, b) => b.costVnd - a.costVnd),
      byRole: Array.from(byRole.values()).sort((a, b) => b.costVnd - a.costVnd),
    };
  }, [aiUsage]);

  // ==================== HANDLERS: TAB 1 PROVIDERS ====================
  const handleSyncModels = async () => {
    if (syncingModels) return;
    setSyncingModels(true);
    try {
      const res = await syncAiProviders();
      onStateUpdate?.(res);
      onToast?.('Đã cập nhật danh sách model mới nhất cho các tài khoản AI');
    } catch (err) {
      onToast?.(`Không thể đồng bộ model: ${err.message}`, 'error');
    } finally {
      setSyncingModels(false);
    }
  };

  const handleTestProvider = async (prov) => {
    if (testingProviderId) return;
    setTestingProviderId(prov.id);
    try {
      const res = await testAiProvider(prov.id);
      if (res?.state) onStateUpdate?.(res.state);
      if (res?.ok) {
        onToast?.(`Kết nối ${prov.name} thành công (${res.latencyMs || 0} ms)`);
      } else {
        onToast?.(`Kết nối ${prov.name} thất bại: ${res?.message || 'Kiểm tra lại API Key'}`, 'error');
      }
    } catch (err) {
      onToast?.(`Lỗi kiểm tra kết nối: ${err.message}`, 'error');
    } finally {
      setTestingProviderId(null);
    }
  };

  const openLimitsModal = () => {
    setLimitsForm(limits);
    setLimitsModalOpen(true);
  };

  const handleSaveLimits = async (e) => {
    e?.preventDefault?.();
    setBusy(true);
    try {
      const res = await updateAiLimits({
        maxRepairRounds: Number(limitsForm.maxRepairRounds),
        sessionBudgetVnd: Number(limitsForm.sessionBudgetVnd),
        monthThresholdVnd: Number(limitsForm.monthThresholdVnd),
        perRunThresholdVnd: Number(limitsForm.perRunThresholdVnd),
      });
      onStateUpdate?.(res);
      setLimitsModalOpen(false);
      onToast?.('Đã cập nhật giới hạn phiên & ngưỡng chi phí');
    } catch (err) {
      onToast?.(`Không thể lưu giới hạn: ${err.message}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  const openPickPreset = () => {
    setEditingProvider(null);
    setAddProviderStep('pick');
  };

  const selectPresetToCreate = (presetKey) => {
    const p = presets[presetKey] || FALLBACK_PRESETS.custom;
    setProviderForm({
      preset: presetKey,
      kind: p.kind || 'openai_compat',
      name: p.label,
      baseUrl: p.baseUrl || '',
      apiKey: '',
      monthlyBudgetVnd: 2000000,
      enabled: true,
      models: (p.models || []).map((m) => ({ ...m })),
    });
    setCustomModelInput('');
    setShowKeyInput(false);
    setAddProviderStep('form');
  };

  const openEditProvider = (prov) => {
    setEditingProvider(prov);
    setProviderForm({
      preset: prov.preset || 'custom',
      kind: prov.kind || 'openai_compat',
      name: prov.name || '',
      baseUrl: prov.baseUrl || '',
      apiKey: '',
      monthlyBudgetVnd: prov.monthlyBudgetVnd ?? 2000000,
      enabled: prov.enabled !== false,
      models: (prov.models || []).map((m) => ({ ...m })),
    });
    setCustomModelInput('');
    setShowKeyInput(false);
    setAddProviderStep('form');
  };

  const handleAddCustomModelTag = () => {
    const clean = customModelInput.trim();
    if (!clean || !providerForm) return;
    if (providerForm.models.some((m) => m.id === clean)) {
      setCustomModelInput('');
      return;
    }
    setProviderForm((prev) => ({
      ...prev,
      models: [
        ...prev.models,
        { id: clean, name: clean, tier: 'standard', context: '128K', enabled: true },
      ],
    }));
    setCustomModelInput('');
  };

  const handleSaveProvider = async (e) => {
    e?.preventDefault?.();
    if (!providerForm?.name?.trim()) {
      onToast?.('Vui lòng nhập tên tài khoản.', 'warn');
      return;
    }
    setBusy(true);
    try {
      if (editingProvider) {
        const payload = {
          name: providerForm.name.trim(),
          baseUrl: providerForm.baseUrl.trim(),
          monthlyBudgetVnd: Number(providerForm.monthlyBudgetVnd) || 0,
          enabled: providerForm.enabled,
          models: providerForm.models,
        };
        if (providerForm.apiKey.trim()) payload.apiKey = providerForm.apiKey.trim();
        const res = await updateAiProvider(editingProvider.id, payload);
        onStateUpdate?.(res);
        onToast?.(`Đã cập nhật tài khoản ${providerForm.name.trim()}`);
      } else {
        const res = await createAiProvider({
          preset: providerForm.preset,
          kind: providerForm.kind,
          name: providerForm.name.trim(),
          baseUrl: providerForm.baseUrl.trim(),
          apiKey: providerForm.apiKey.trim(),
          monthlyBudgetVnd: Number(providerForm.monthlyBudgetVnd) || 0,
          enabled: providerForm.enabled,
          models: providerForm.models,
        });
        onStateUpdate?.(res);
        onToast?.(`Đã thêm tài khoản ${providerForm.name.trim()}`);
      }
      setAddProviderStep(null);
      setEditingProvider(null);
    } catch (err) {
      onToast?.(`Không thể lưu tài khoản AI: ${err.message}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveChangedKey = async (e) => {
    e?.preventDefault?.();
    if (!changeKeyProvider) return;
    setBusy(true);
    try {
      const payload = newApiKeyVal.trim()
        ? { apiKey: newApiKeyVal.trim() }
        : { clearApiKey: true };
      const res = await updateAiProvider(changeKeyProvider.id, payload);
      onStateUpdate?.(res);
      setChangeKeyProvider(null);
      setNewApiKeyVal('');
      onToast?.(
        payload.clearApiKey
          ? `Đã xóa khóa API của ${changeKeyProvider.name}`
          : `Đã cập nhật khóa API cho ${changeKeyProvider.name}`
      );
    } catch (err) {
      onToast?.(`Lỗi cập nhật khóa: ${err.message}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteProvider = async (prov) => {
    const ok = window.confirm(
      `Xóa tài khoản "${prov.name}"? Các vai trò AI đang trỏ tới tài khoản này sẽ được gỡ liên kết model.`
    );
    if (!ok) return;
    setBusy(true);
    try {
      const res = await deleteAiProvider(prov.id);
      onStateUpdate?.(res);
      onToast?.(`Đã xóa tài khoản ${prov.name}`);
    } catch (err) {
      onToast?.(`Không thể xóa tài khoản: ${err.message}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  // ==================== HANDLERS: TAB 2 ROLES ====================
  const handleToggleRoleActive = async (role, nextVal) => {
    setBusy(true);
    try {
      const res = await updateAiRole(role.id, { active: nextVal });
      onStateUpdate?.(res);
      onToast?.(nextVal ? `Đã bật ${role.name}` : `Đã tạm dừng ${role.name}`);
    } catch (err) {
      onToast?.(`Không thể đổi trạng thái: ${err.message}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateRole = async (e) => {
    e?.preventDefault?.();
    if (!newRoleForm.name.trim()) {
      onToast?.('Vui lòng nhập tên vai trò AI.', 'warn');
      return;
    }
    setBusy(true);
    try {
      const res = await createAiRole({
        name: newRoleForm.name.trim(),
        short: newRoleForm.short.trim() || newRoleForm.name.trim(),
        title: newRoleForm.title.trim() || newRoleForm.name.trim(),
        role: newRoleForm.title.trim() || newRoleForm.goal.trim() || 'Trợ lý AI chuyên trách',
        goal: newRoleForm.goal.trim(),
        tier: newRoleForm.tier,
        updatedBy: currentUser?.name || 'Quản trị viên',
      });
      onStateUpdate?.(res);
      setAddRoleModalOpen(false);
      setNewRoleForm({ name: '', short: '', title: '', goal: '', tier: 'standard' });
      onToast?.(`Đã tạo vai trò "${newRoleForm.name.trim()}"`);
    } catch (err) {
      onToast?.(`Không thể tạo vai trò: ${err.message}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteRole = async (e, role) => {
    e.stopPropagation();
    const ok = window.confirm(`Xóa vai trò tùy chỉnh "${role.name}"?`);
    if (!ok) return;
    setBusy(true);
    try {
      const res = await deleteAiRole(role.id);
      onStateUpdate?.(res);
      onToast?.(`Đã xóa vai trò ${role.name}`);
    } catch (err) {
      onToast?.(`Không thể xóa vai trò: ${err.message}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  // ==================== HANDLERS: TAB 3 SKILLS LIBRARY ====================
  const openAddLibSkill = () => {
    setLibEditingTarget(null);
    setLibSkillForm({
      roleId: aiRoles[0]?.id || '',
      name: '',
      desc: '',
      body: '',
      tier: 'standard',
      status: 'active',
    });
    setLibSkillModalOpen(true);
  };

  const openEditLibSkill = (roleId, skill) => {
    setLibEditingTarget({ roleId, skill });
    setLibSkillForm({
      roleId,
      name: skill.name || '',
      desc: skill.desc || '',
      body: skill.body || '',
      tier: skill.tier || 'standard',
      status: skill.status || 'active',
    });
    setLibSkillModalOpen(true);
  };

  const handleSaveLibSkill = async (e) => {
    e?.preventDefault?.();
    const targetRole = (aiRoles || []).find((r) => r.id === libSkillForm.roleId);
    if (!targetRole) {
      onToast?.('Vui lòng chọn vai trò áp dụng.', 'warn');
      return;
    }
    if (!libSkillForm.name.trim()) {
      onToast?.('Tên kỹ năng không được để trống.', 'warn');
      return;
    }
    setBusy(true);
    try {
      const existing = [...(targetRole.skills || [])];
      let nextSkills;
      if (libEditingTarget) {
        nextSkills = existing.map((s) =>
          s.id === libEditingTarget.skill.id
            ? {
                ...s,
                name: libSkillForm.name.trim(),
                desc: libSkillForm.desc.trim(),
                body: libSkillForm.body.trim(),
                tier: libSkillForm.tier,
                status: libSkillForm.status,
                version: (Number(s.version) || 1) + 1,
              }
            : s
        );
      } else {
        nextSkills = [
          ...existing,
          {
            id: `sk_lib_${Date.now().toString(36)}`,
            ref: `CUSTOM-${String(existing.length + 1).padStart(2, '0')}`,
            name: libSkillForm.name.trim(),
            desc: libSkillForm.desc.trim(),
            body: libSkillForm.body.trim(),
            tier: libSkillForm.tier,
            status: libSkillForm.status,
            isDefault: false,
            enabled: true,
            version: 1,
            source: 'Thư viện tùy chỉnh',
          },
        ];
      }
      const res = await updateAiRole(targetRole.id, { skills: nextSkills });
      onStateUpdate?.(res);
      setLibSkillModalOpen(false);
      onToast?.(libEditingTarget ? 'Đã cập nhật kỹ năng' : 'Đã thêm kỹ năng vào thư viện');
    } catch (err) {
      onToast?.(`Lỗi lưu kỹ năng: ${err.message}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleLibSkill = async (role, skillId) => {
    setBusy(true);
    try {
      const nextSkills = (role.skills || []).map((s) =>
        s.id === skillId ? { ...s, enabled: s.enabled === false } : s
      );
      const res = await updateAiRole(role.id, { skills: nextSkills });
      onStateUpdate?.(res);
    } catch (err) {
      onToast?.(`Lỗi đổi trạng thái kỹ năng: ${err.message}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteLibSkill = async (role, skillId) => {
    const ok = window.confirm('Xóa kỹ năng tùy chỉnh này khỏi vai trò?');
    if (!ok) return;
    setBusy(true);
    try {
      const nextSkills = (role.skills || []).filter((s) => s.id !== skillId);
      const res = await updateAiRole(role.id, { skills: nextSkills });
      onStateUpdate?.(res);
      onToast?.('Đã xóa kỹ năng');
    } catch (err) {
      onToast?.(`Không thể xóa kỹ năng: ${err.message}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  const TABS = [
    { id: 'providers', label: 'Tích hợp AI', icon: KeyRound },
    { id: 'roles', label: 'Đội & Vai trò', icon: Users },
    { id: 'skills', label: 'Thư viện Kỹ năng', icon: BookOpen },
    { id: 'usage', label: 'Chi phí & Ngưỡng', icon: BarChart3 },
  ];

  const monthExceeded =
    limits.monthThresholdVnd > 0 && usageSummary.totalCost >= limits.monthThresholdVnd;

  return (
    <div className="space-y-5">
      {/* Compact Single-Row Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-lg font-semibold tracking-tight text-slate-800 truncate">
            Cấu hình AI & Đội ngũ
          </h1>
          <InfoTip text="Quản lý tập trung tài khoản nhà cung cấp AI, hồ sơ huấn luyện từng nhân sự AI (Agent Studio), thư viện kỹ năng và ngưỡng kiểm soát chi phí." />
        </div>
        <div className="inline-flex items-center gap-2 rounded-full bg-white border border-slate-200/70 px-3 py-1.5 text-xs text-slate-600 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <span className="inline-flex items-center gap-1.5">
            <span
              className={`h-2 w-2 rounded-full ${
                activeProvidersCount > 0 ? 'bg-emerald-500' : 'bg-amber-400'
              }`}
            />
            <span className="font-medium text-slate-700">{activeProvidersCount}</span> kết nối sẵn sàng
          </span>
          <span className="text-slate-300">·</span>
          <span>
            <span className="font-medium text-slate-700">{activeRolesCount}</span>/{aiRoles.length} vai trò bật
          </span>
        </div>
      </div>

      {/* 4 Horizontal Tabs */}
      <div className="flex items-center gap-1.5 border-b border-slate-200/70 pb-2.5 overflow-x-auto">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                active
                  ? 'bg-[#E0EEFF] text-[#2563EB]'
                  : 'text-slate-500 hover:bg-white hover:text-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ==================== TAB 1: TÍCH HỢP AI ==================== */}
      {activeTab === 'providers' && (
        <div className="space-y-4">
          {/* Compact Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-white px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="flex items-center gap-1.5 text-xs text-slate-600">
              <span>
                <strong className="font-semibold text-slate-800">{aiProviders.length}</strong> tài khoản · tối đa{' '}
                <strong className="font-semibold text-slate-800">{limits.maxRepairRounds}</strong> vòng tự sửa,{' '}
                <strong className="font-semibold text-slate-800">{formatVnd(limits.sessionBudgetVnd)}</strong>/phiên
              </span>
              <InfoTip text="Mỗi tài khoản cung cấp một nhóm model riêng. Bạn có thể gán Model chính và Model dự phòng từ các tài khoản khác nhau cho từng vai trò AI." />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={openLimitsModal}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/70 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-[#F7F9FC] transition cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Giới hạn phiên
              </button>
              <button
                type="button"
                disabled={syncingModels}
                onClick={handleSyncModels}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/70 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-[#F7F9FC] transition disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncingModels ? 'animate-spin' : ''}`} />
                Cập nhật model mới nhất
              </button>
              <button
                type="button"
                onClick={openPickPreset}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-medium text-white transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Thêm tài khoản
              </button>
            </div>
          </div>

          {/* Provider Cards Grid */}
          {aiProviders.length === 0 ? (
            <div className="rounded-2xl border border-slate-200/70 bg-white p-10 text-center space-y-3">
              <div className="mx-auto h-11 w-11 rounded-2xl bg-[#E0EEFF] text-[#2563EB] flex items-center justify-center">
                <KeyRound className="w-5 h-5" />
              </div>
              <div className="text-sm font-semibold text-slate-800">Chưa có tài khoản AI nào</div>
              <p className="text-xs text-slate-400">
                Thêm tài khoản Google Gemini, OpenAI, Claude hoặc Gateway tùy chỉnh để kích hoạt đội ngũ AI.
              </p>
              <button
                type="button"
                onClick={openPickPreset}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Thêm tài khoản đầu tiên
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {aiProviders.map((prov) => {
                const status = getProviderStatus(prov);
                const badge = PROVIDER_BADGE[prov.preset] || PROVIDER_BADGE.custom;
                const enabledModels = (prov.models || []).filter((m) => m.enabled !== false);
                const usedByCount = providerRoleUsageCount[prov.id] || 0;
                const isTesting = testingProviderId === prov.id;

                return (
                  <div
                    key={prov.id}
                    className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3.5">
                      {/* Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`h-10 w-10 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${badge.cls}`}
                          >
                            {badge.short}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-slate-800 truncate">
                              {prov.name}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate mt-0.5">
                              {prov.kind} · {prov.baseUrl || 'Endpoint mặc định'}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${status.cls}`}
                        >
                          {status.label}
                        </span>
                      </div>

                      {/* Masked API Key Row */}
                      <div className="flex items-center justify-between rounded-xl bg-[#F2F6FB] px-3 py-2 text-xs">
                        <span className="text-slate-500">Khóa API</span>
                        <span className="font-mono text-slate-700">
                          {prov.hasKey ? `•••• đã lưu …${prov.keyTail || '****'}` : 'Chưa có khóa'}
                        </span>
                      </div>

                      {prov.lastTestMessage && (
                        <div
                          className={`rounded-xl px-3 py-2 text-[11px] flex items-center gap-1.5 ${
                            prov.lastTestOk
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {prov.lastTestOk ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span className="truncate">{prov.lastTestMessage}</span>
                        </div>
                      )}

                      {/* Enabled Models Chips */}
                      <div>
                        <div className="text-[11px] font-medium text-slate-500 mb-1.5">
                          Model đã bật ({enabledModels.length})
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {enabledModels.length === 0 ? (
                            <span className="text-xs text-slate-400">Chưa bật model nào</span>
                          ) : (
                            enabledModels.map((m) => {
                              const tier = TIER_META[m.tier] || TIER_META.standard;
                              return (
                                <span
                                  key={m.id}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FAFBFD] border border-slate-100 px-2.5 py-1 text-[11px] text-slate-700"
                                >
                                  <span className="font-medium">{m.name}</span>
                                  <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-medium ${tier.cls}`}>
                                    {tier.label}
                                  </span>
                                  {m.flag === 'new' && (
                                    <span className="rounded-full bg-sky-50 px-1.5 py-0.2 text-[10px] font-semibold text-[#2563EB]">
                                      Mới
                                    </span>
                                  )}
                                </span>
                              );
                            })
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Footer Meta & Actions */}
                    <div className="pt-3 border-t border-slate-100 space-y-3">
                      <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                        <span>
                          Tháng này:{' '}
                          <strong className="font-semibold text-slate-700">
                            {formatVnd(prov.usedMonthVnd)}
                          </strong>{' '}
                          / {formatVnd(prov.monthlyBudgetVnd)}
                          {!prov.hasKey && Number(prov.usedMonthVnd) > 0 ? ' · số mẫu, chưa có khóa' : ''}
                        </span>
                        <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700">
                          {usedByCount} nhân sự đang dùng
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isTesting || busy}
                          onClick={() => handleTestProvider(prov)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#E0EEFF] px-3 py-1.5 text-xs font-medium text-[#2563EB] hover:bg-blue-100 transition disabled:opacity-60 cursor-pointer"
                        >
                          {isTesting ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Wifi className="w-3.5 h-3.5" />
                          )}
                          Kiểm tra kết nối
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setChangeKeyProvider(prov);
                            setNewApiKeyVal('');
                            setShowNewApiKey(false);
                          }}
                          className="rounded-xl border border-slate-200/70 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                        >
                          Đổi khóa
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditProvider(prov)}
                          className="rounded-xl border border-slate-200/70 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDeleteProvider(prov)}
                          className="ml-auto rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        >
                          Xóa
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: ĐỘI & VAI TRÒ ==================== */}
      {activeTab === 'roles' && (
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-white px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="flex items-center gap-1.5 text-xs text-slate-600">
              <span>
                <strong className="font-semibold text-slate-800">{aiRoles.length}</strong> nhân sự ·{' '}
                <strong className="font-semibold text-slate-800">{assignedRolesCount}</strong> đã gán model
              </span>
              <InfoTip text="Bấm vào thẻ nhân sự để mở Agent Studio (chỉnh chỉ dẫn, nạp file, bài học, kỹ năng). Bấm trực tiếp vào chip Model để đổi mô hình." />
            </div>
            <button
              type="button"
              onClick={() => setAddRoleModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-medium text-white transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm vai trò
            </button>
          </div>

          {/* Warning Banner if no provider has a key */}
          {!anyProviderHasKey && (
            <div className="rounded-2xl border border-slate-200/70 bg-amber-50/70 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs text-amber-800">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  Chưa có tài khoản AI nào được nhập API Key. Đội ngũ AI sẽ chạy chế độ dự phòng cục bộ cho đến khi bạn kết nối khóa API.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('providers')}
                className="inline-flex items-center gap-1 rounded-xl bg-white border border-slate-200/70 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Đi tới Tích hợp AI <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Role Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {aiRoles.map((role) => {
              const skillsCount = (role.skills || []).filter((s) => s.enabled !== false).length;
              const lessonsCount = (role.lessons || []).filter((l) => l.active !== false).length;
              const hasModel = Boolean(role.primaryModel?.model);

              return (
                <div
                  key={role.id}
                  className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300/80 transition flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    {/* Top Row: Avatar + Name + Switch */}
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setStudioRoleId(role.id);
                          setStudioInitialPane('overview');
                        }}
                        className="flex items-center gap-3 min-w-0 text-left group cursor-pointer"
                      >
                        <div className="h-10 w-10 rounded-xl bg-[#E0EEFF] text-[#2563EB] flex items-center justify-center font-semibold text-xs shrink-0 group-hover:bg-[#2563EB] group-hover:text-white transition">
                          {(role.short || role.name || 'AI').slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-800 truncate group-hover:text-[#2563EB] transition">
                            {role.name}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate mt-0.5">
                            {role.title || role.role}
                          </div>
                        </div>
                      </button>

                      <div className="shrink-0 flex items-center gap-1.5">
                        {role.switchable === false ? (
                          <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-medium text-sky-700 whitespace-nowrap">
                            Luôn bật
                          </span>
                        ) : (
                          <ToggleSwitch
                            checked={role.active !== false}
                            disabled={busy}
                            onChange={(val) => handleToggleRoleActive(role, val)}
                            title={role.active !== false ? 'Tạm dừng vai trò' : 'Bật vai trò'}
                          />
                        )}
                      </div>
                    </div>

                    {/* Goal 1-line truncated */}
                    <p className="text-xs text-slate-500 truncate">
                      {role.goal || role.role || 'Hỗ trợ chuyên môn cho các dự án QLDA.'}
                    </p>
                  </div>

                  {/* Footer Chips */}
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          setStudioRoleId(role.id);
                          setStudioInitialPane('tech');
                        }}
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
                          hasModel
                            ? 'bg-[#F2F6FB] text-slate-700 hover:bg-[#E0EEFF] hover:text-[#2563EB]'
                            : 'border border-dashed border-slate-300 text-slate-400 hover:text-[#2563EB]'
                        }`}
                        title="Bấm để đổi model"
                      >
                        <Cpu className="w-3 h-3 shrink-0" />
                        <span className="font-mono truncate max-w-[130px]">
                          {hasModel ? role.primaryModel.model : 'Chưa gán model'}
                        </span>
                      </button>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 whitespace-nowrap">
                        {skillsCount} KN · {lessonsCount} BH
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!role.isDefault && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={(e) => handleDeleteRole(e, role)}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Xóa vai trò tùy chỉnh"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setStudioRoleId(role.id);
                          setStudioInitialPane('overview');
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
                      >
                        Mở hồ sơ
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: THƯ VIỆN KỸ NĂNG ==================== */}
      {activeTab === 'skills' && (
        <div className="space-y-4">
          {/* Summary Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-white px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="flex items-center gap-1.5 text-xs text-slate-600">
              <span>
                <strong className="font-semibold text-slate-800">{skillsSummary.defaultCount}</strong> kỹ năng mặc định ·{' '}
                <strong className="font-semibold text-slate-800">{skillsSummary.customCount}</strong> kỹ năng tự tạo
              </span>
              <InfoTip text="Toàn bộ kỹ năng chuyên môn của các nhân sự AI. Bấm vào tên kỹ năng để xem chi tiết nội dung Markdown hướng dẫn." />
            </div>
            <button
              type="button"
              onClick={openAddLibSkill}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-medium text-white transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm kỹ năng
            </button>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={skillSearch}
                onChange={(e) => setSkillSearch(e.target.value)}
                placeholder="Tìm theo tên kỹ năng, mã ref hoặc nội dung..."
                className="w-full rounded-xl border border-slate-200/70 bg-white pl-8 pr-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:outline-none"
              />
            </div>
            <select
              value={skillRoleFilter}
              onChange={(e) => setSkillRoleFilter(e.target.value)}
              className="rounded-xl border border-slate-200/70 bg-white px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:outline-none"
            >
              <option value="all">Mọi vai trò</option>
              {aiRoles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            <select
              value={skillStatusFilter}
              onChange={(e) => setSkillStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200/70 bg-white px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:outline-none"
            >
              <option value="all">Mọi trạng thái</option>
              <option value="active">Đang dùng</option>
              <option value="draft">Nháp</option>
              <option value="custom">Tự tạo</option>
            </select>
          </div>

          {/* Grouped Tables by Role */}
          {filteredSkillsByRole.length === 0 ? (
            <div className="rounded-2xl border border-slate-200/70 bg-white p-8 text-center text-xs text-slate-400">
              Không tìm thấy kỹ năng nào khớp với bộ lọc hiện tại.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredSkillsByRole.map(({ role, skills }) => (
                <div
                  key={role.id}
                  className="rounded-2xl border border-slate-200/70 bg-white overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                >
                  <div className="px-4 py-3 border-b border-slate-100 bg-[#FAFBFD] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="h-6 w-6 rounded-lg bg-[#E0EEFF] text-[#2563EB] flex items-center justify-center text-[10px] font-semibold">
                        {(role.short || role.name || 'AI').slice(0, 2).toUpperCase()}
                      </span>
                      <span className="text-xs font-semibold text-slate-800">{role.name}</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500">
                        {skills.length} kỹ năng
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setStudioRoleId(role.id);
                        setStudioInitialPane('training');
                      }}
                      className="text-[11px] font-medium text-[#2563EB] hover:underline cursor-pointer"
                    >
                      Mở Agent Studio
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-100 text-[11px] text-slate-400 bg-white">
                        <tr>
                          <th className="px-4 py-2.5 font-medium">Kỹ năng</th>
                          <th className="px-4 py-2.5 font-medium whitespace-nowrap">Trạng thái</th>
                          <th className="px-4 py-2.5 font-medium whitespace-nowrap">Mức độ</th>
                          <th className="px-4 py-2.5 font-medium text-right whitespace-nowrap">Bật / Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {skills.map((sk) => {
                          const tier = TIER_META[sk.tier] || TIER_META.standard;
                          return (
                            <tr key={sk.id} className="hover:bg-[#F7F9FC] transition">
                              <td className="px-4 py-3">
                                <button
                                  type="button"
                                  onClick={() => setSkillDetailTarget({ role, skill: sk })}
                                  className="text-left group cursor-pointer"
                                >
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-mono text-[10px] font-semibold text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded">
                                      {sk.ref || 'SKILL'}
                                    </span>
                                    <span className="font-semibold text-slate-800 group-hover:text-[#2563EB] transition">
                                      {sk.name}
                                    </span>
                                    {!sk.isDefault && (
                                      <span className="rounded-full bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700">
                                        Tự tạo
                                      </span>
                                    )}
                                  </div>
                                  {sk.desc && (
                                    <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                                      {sk.desc}
                                    </div>
                                  )}
                                </button>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                    sk.status === 'draft'
                                      ? 'bg-amber-50 text-amber-700'
                                      : sk.enabled !== false
                                        ? 'bg-emerald-50 text-emerald-700'
                                        : 'bg-slate-100 text-slate-500'
                                  }`}
                                >
                                  {sk.status === 'draft'
                                    ? 'Nháp'
                                    : sk.enabled !== false
                                      ? 'Đang dùng'
                                      : 'Đang tắt'}
                                </span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${tier.cls}`}>
                                  {tier.label}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-2">
                                  {!sk.isDefault && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => openEditLibSkill(role.id, sk)}
                                        className="p-1 rounded-lg text-slate-400 hover:text-[#2563EB] hover:bg-[#E0EEFF] cursor-pointer"
                                        title="Sửa"
                                      >
                                        <Edit3 className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => handleDeleteLibSkill(role, sk.id)}
                                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                        title="Xóa"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </>
                                  )}
                                  <ToggleSwitch
                                    checked={sk.enabled !== false}
                                    disabled={busy}
                                    onChange={() => handleToggleLibSkill(role, sk.id)}
                                  />
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 4: CHI PHÍ & NGƯỠNG ==================== */}
      {activeTab === 'usage' && (
        <div className="space-y-4">
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="text-xs text-slate-500">Tổng chi phí (₫)</div>
              <div className="mt-1.5 text-xl font-semibold text-slate-800 tabular-nums">
                {formatVnd(usageSummary.totalCost)}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                Ngưỡng mỗi lượt: {formatVnd(limits.perRunThresholdVnd)}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="text-xs text-slate-500">Tổng lượt gọi AI</div>
              <div className="mt-1.5 text-xl font-semibold text-slate-800 tabular-nums">
                {usageSummary.totalCalls}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">Tất cả vai trò & công cụ</div>
            </div>

            <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="text-xs text-slate-500">Tổng Token</div>
              <div className="mt-1.5 text-xl font-semibold text-slate-800 tabular-nums">
                {usageSummary.totalTokens.toLocaleString('vi-VN')}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">Đầu vào + Đầu ra</div>
            </div>

            <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500">Ngưỡng tháng</span>
                {monthExceeded ? (
                  <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-medium text-rose-700">
                    Vượt ngưỡng
                  </span>
                ) : (
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                    Trong hạn mức
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex items-end justify-between gap-2">
                <span className="text-xl font-semibold text-slate-800 tabular-nums">
                  {formatVnd(limits.monthThresholdVnd)}
                </span>
                <button
                  type="button"
                  onClick={openLimitsModal}
                  className="rounded-xl bg-[#E0EEFF] px-2.5 py-1 text-[11px] font-medium text-[#2563EB] hover:bg-blue-100 cursor-pointer"
                >
                  Đặt ngưỡng
                </button>
              </div>
            </div>
          </div>

          {/* 2 Side-by-side Breakdown Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* By Model */}
            <div className="rounded-2xl border border-slate-200/70 bg-white overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="px-4 py-3 border-b border-slate-100 bg-[#FAFBFD] text-xs font-semibold text-slate-700">
                Phân bổ theo Model
              </div>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 text-[11px] text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Model</th>
                    <th className="px-4 py-2.5 font-medium text-right">Lượt gọi</th>
                    <th className="px-4 py-2.5 font-medium text-right">Token</th>
                    <th className="px-4 py-2.5 font-medium text-right">Chi phí</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {usageSummary.byModel.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                        Chưa có dữ liệu chi phí.
                      </td>
                    </tr>
                  ) : (
                    usageSummary.byModel.map((row) => (
                      <tr key={row.model} className="hover:bg-[#F7F9FC]">
                        <td className="px-4 py-2.5 font-mono font-medium text-slate-700">{row.model}</td>
                        <td className="px-4 py-2.5 text-right text-slate-600">{row.calls}</td>
                        <td className="px-4 py-2.5 text-right text-slate-600">
                          {row.tokens.toLocaleString('vi-VN')}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-slate-800">
                          {formatVnd(row.costVnd)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* By AI Role */}
            <div className="rounded-2xl border border-slate-200/70 bg-white overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="px-4 py-3 border-b border-slate-100 bg-[#FAFBFD] text-xs font-semibold text-slate-700">
                Phân bổ theo Vai trò AI
              </div>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 text-[11px] text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Vai trò AI</th>
                    <th className="px-4 py-2.5 font-medium text-right">Lượt gọi</th>
                    <th className="px-4 py-2.5 font-medium text-right">Token</th>
                    <th className="px-4 py-2.5 font-medium text-right">Chi phí</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {usageSummary.byRole.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                        Chưa có dữ liệu chi phí.
                      </td>
                    </tr>
                  ) : (
                    usageSummary.byRole.map((row) => (
                      <tr key={row.roleName} className="hover:bg-[#F7F9FC]">
                        <td className="px-4 py-2.5 font-medium text-slate-800">{row.roleName}</td>
                        <td className="px-4 py-2.5 text-right text-slate-600">{row.calls}</td>
                        <td className="px-4 py-2.5 text-right text-slate-600">
                          {row.tokens.toLocaleString('vi-VN')}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-slate-800">
                          {formatVnd(row.costVnd)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Usage Log Table */}
          <div className="rounded-2xl border border-slate-200/70 bg-white overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="px-4 py-3 border-b border-slate-100 bg-[#FAFBFD] text-xs font-semibold text-slate-700">
              Nhật ký gọi AI gần đây
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 text-[11px] text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5 font-medium whitespace-nowrap">Thời gian</th>
                    <th className="px-4 py-2.5 font-medium whitespace-nowrap">Vai trò</th>
                    <th className="px-4 py-2.5 font-medium whitespace-nowrap">Dự án</th>
                    <th className="px-4 py-2.5 font-medium whitespace-nowrap">Model</th>
                    <th className="px-4 py-2.5 font-medium text-right whitespace-nowrap">Token</th>
                    <th className="px-4 py-2.5 font-medium text-right whitespace-nowrap">Chi phí</th>
                    <th className="px-4 py-2.5 font-medium text-right whitespace-nowrap">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {aiUsage.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                        Chưa có lượt gọi AI nào được ghi nhận.
                      </td>
                    </tr>
                  ) : (
                    aiUsage.map((u) => {
                      const toks = (Number(u.tokensIn) || 0) + (Number(u.tokensOut) || 0);
                      return (
                        <tr key={u.id} className="hover:bg-[#F7F9FC]">
                          <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{u.at}</td>
                          <td className="px-4 py-3 font-medium text-slate-800 whitespace-nowrap">
                            {u.agentName || u.agentId}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {u.projectCode ? (
                              <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700">
                                {u.projectCode}
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3 font-mono text-slate-600 whitespace-nowrap">
                            {u.model}
                          </td>
                          <td className="px-4 py-3 text-right text-slate-600 whitespace-nowrap">
                            {toks.toLocaleString('vi-VN')}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-slate-800 whitespace-nowrap">
                            {formatVnd(u.costVnd)}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                u.ok !== false
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {u.ok !== false ? 'Thành công' : 'Lỗi'}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== FLOATING MODALS ==================== */}

      {/* 1. Agent Studio Modal */}
      {studioRole && (
        <AgentStudioModal
          role={studioRole}
          initialPane={studioInitialPane}
          aiProviders={aiProviders}
          aiUsage={aiUsage}
          aiToolCatalog={aiToolCatalog}
          currentUser={currentUser}
          onClose={() => setStudioRoleId(null)}
          onStateUpdate={onStateUpdate}
          onToast={onToast}
        />
      )}

      {/* 2. Session Limits & Cost Thresholds Modal */}
      {limitsModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setLimitsModalOpen(false)}
        >
          <form
            onSubmit={handleSaveLimits}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200/70 bg-white shadow-xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-100 bg-[#FAFBFD] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-800">Giới hạn phiên & Ngưỡng chi phí</h3>
              <button
                type="button"
                onClick={() => setLimitsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">
                  Số vòng tự sửa tối đa / phiên
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={limitsForm.maxRepairRounds}
                  onChange={(e) =>
                    setLimitsForm((prev) => ({ ...prev, maxRepairRounds: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">
                  Ngân sách tối đa mỗi phiên (₫)
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={limitsForm.sessionBudgetVnd}
                  onChange={(e) =>
                    setLimitsForm((prev) => ({ ...prev, sessionBudgetVnd: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">
                  Ngưỡng cảnh báo chi phí tháng (₫)
                </label>
                <input
                  type="number"
                  min={0}
                  step={50000}
                  value={limitsForm.monthThresholdVnd}
                  onChange={(e) =>
                    setLimitsForm((prev) => ({ ...prev, monthThresholdVnd: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">
                  Ngưỡng cảnh báo mỗi lượt gọi (₫)
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={limitsForm.perRunThresholdVnd}
                  onChange={(e) =>
                    setLimitsForm((prev) => ({ ...prev, perRunThresholdVnd: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-slate-100 bg-[#FAFBFD] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLimitsModalOpen(false)}
                className="rounded-xl border border-slate-200/70 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white cursor-pointer"
              >
                Lưu cấu hình
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 3. Provider Preset Picker Modal */}
      {addProviderStep === 'pick' && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setAddProviderStep(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-slate-200/70 bg-white shadow-xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-100 bg-[#FAFBFD] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-800">Chọn nhà cung cấp AI</h3>
              <button
                type="button"
                onClick={() => setAddProviderStep(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-2 max-h-[70vh] overflow-y-auto">
              {Object.entries(presets).map(([key, p]) => {
                const badge = PROVIDER_BADGE[key] || PROVIDER_BADGE.custom;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => selectPresetToCreate(key)}
                    className="w-full flex items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-white p-3.5 text-left hover:bg-[#F2F6FB] transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`h-9 w-9 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${badge.cls}`}
                      >
                        {badge.short}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-800">{p.label}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">{p.hint}</div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 4. Add / Edit Provider Account Modal */}
      {addProviderStep === 'form' && providerForm && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setAddProviderStep(null)}
        >
          <form
            onSubmit={handleSaveProvider}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[88vh] flex flex-col rounded-2xl border border-slate-200/70 bg-white shadow-xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-100 bg-[#FAFBFD] flex items-center justify-between shrink-0">
              <h3 className="text-sm font-semibold text-slate-800">
                {editingProvider ? `Chỉnh sửa: ${editingProvider.name}` : 'Thiết lập tài khoản AI mới'}
              </h3>
              <button
                type="button"
                onClick={() => setAddProviderStep(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Tên tài khoản</label>
                  <input
                    value={providerForm.name}
                    onChange={(e) => setProviderForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">
                    Ngân sách tháng (₫)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={100000}
                    value={providerForm.monthlyBudgetVnd}
                    onChange={(e) =>
                      setProviderForm((p) => ({ ...p, monthlyBudgetVnd: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Base URL</label>
                <input
                  value={providerForm.baseUrl}
                  onChange={(e) => setProviderForm((p) => ({ ...p, baseUrl: e.target.value }))}
                  placeholder="https://api.openai.com/v1"
                  className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 font-mono text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                />
              </div>

              {!editingProvider && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">API Key</label>
                  <div className="relative">
                    <input
                      type={showKeyInput ? 'text' : 'password'}
                      value={providerForm.apiKey}
                      onChange={(e) => setProviderForm((p) => ({ ...p, apiKey: e.target.value }))}
                      placeholder="Nhập khóa API (có thể bổ sung sau)"
                      className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] pl-3 pr-9 py-2 font-mono text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKeyInput((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showKeyInput ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between rounded-xl bg-[#F2F6FB] px-3.5 py-2.5">
                <span className="text-xs font-medium text-slate-700">Kích hoạt tài khoản này</span>
                <ToggleSwitch
                  checked={providerForm.enabled}
                  onChange={(val) => setProviderForm((p) => ({ ...p, enabled: val }))}
                />
              </div>

              {/* Models Checkboxes */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-slate-600">Chọn các Model được phép dùng</div>
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {providerForm.models.map((m, idx) => {
                    const tier = TIER_META[m.tier] || TIER_META.standard;
                    return (
                      <label
                        key={m.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-[#FAFBFD] px-3 py-2 cursor-pointer hover:bg-[#F2F6FB]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={m.enabled !== false}
                            onChange={() =>
                              setProviderForm((prev) => ({
                                ...prev,
                                models: prev.models.map((item, i) =>
                                  i === idx ? { ...item, enabled: item.enabled === false } : item
                                ),
                              }))
                            }
                            className="rounded border-slate-300 text-[#2563EB]"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-slate-800 truncate">{m.name}</div>
                            <div className="font-mono text-[10px] text-slate-400 truncate">{m.id}</div>
                          </div>
                        </div>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium shrink-0 ${tier.cls}`}>
                          {tier.label}
                        </span>
                      </label>
                    );
                  })}
                </div>

                {/* Custom Model Tag Input */}
                <div className="flex gap-2 pt-1">
                  <input
                    value={customModelInput}
                    onChange={(e) => setCustomModelInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomModelTag();
                      }
                    }}
                    placeholder="Thêm mã model tùy chỉnh (VD: gemini-2.5-flash-lite)..."
                    className="flex-1 rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-1.5 font-mono text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomModelTag}
                    className="rounded-xl bg-[#E0EEFF] px-3 py-1.5 text-xs font-medium text-[#2563EB] hover:bg-blue-100 cursor-pointer"
                  >
                    + Thêm
                  </button>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-100 bg-[#FAFBFD] flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setAddProviderStep(null)}
                className="rounded-xl border border-slate-200/70 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white cursor-pointer"
              >
                {editingProvider ? 'Lưu thay đổi' : 'Tạo tài khoản'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 5. Change API Key Modal */}
      {changeKeyProvider && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setChangeKeyProvider(null)}
        >
          <form
            onSubmit={handleSaveChangedKey}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200/70 bg-white shadow-xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-100 bg-[#FAFBFD] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-800">
                Đổi khóa API — {changeKeyProvider.name}
              </h3>
              <button
                type="button"
                onClick={() => setChangeKeyProvider(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <div className="text-xs text-slate-500">
                Nhập khóa mới để thay thế, hoặc để trống rồi bấm Lưu để gỡ khóa hiện tại.
              </div>
              <div className="relative">
                <input
                  type={showNewApiKey ? 'text' : 'password'}
                  value={newApiKeyVal}
                  onChange={(e) => setNewApiKeyVal(e.target.value)}
                  placeholder="sk-... hoặc AIza..."
                  autoFocus
                  className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] pl-3 pr-9 py-2 font-mono text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowNewApiKey((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showNewApiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-slate-100 bg-[#FAFBFD] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setChangeKeyProvider(null)}
                className="rounded-xl border border-slate-200/70 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white cursor-pointer"
              >
                Lưu khóa
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 6. Add Custom Role Modal */}
      {addRoleModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setAddRoleModalOpen(false)}
        >
          <form
            onSubmit={handleCreateRole}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200/70 bg-white shadow-xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-100 bg-[#FAFBFD] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-800">Thêm vai trò AI mới</h3>
              <button
                type="button"
                onClick={() => setAddRoleModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Tên hiển thị</label>
                  <input
                    value={newRoleForm.name}
                    onChange={(e) => setNewRoleForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="VD: AI Bảo mật"
                    autoFocus
                    className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Tên rút gọn</label>
                  <input
                    value={newRoleForm.short}
                    onChange={(e) => setNewRoleForm((f) => ({ ...f, short: e.target.value }))}
                    placeholder="VD: Bảo mật"
                    className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Chức vụ chuyên môn</label>
                <input
                  value={newRoleForm.title}
                  onChange={(e) => setNewRoleForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="VD: Chuyên gia Rà soát An toàn Thông tin & RBAC"
                  className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Mục tiêu chính</label>
                <textarea
                  rows={2}
                  value={newRoleForm.goal}
                  onChange={(e) => setNewRoleForm((f) => ({ ...f, goal: e.target.value }))}
                  placeholder="Mô tả ngắn gọn giá trị đầu ra của vai trò này..."
                  className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Nhóm năng lực đề xuất</label>
                <select
                  value={newRoleForm.tier}
                  onChange={(e) => setNewRoleForm((f) => ({ ...f, tier: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                >
                  <option value="cheap">Tiết kiệm (Nhanh, gọn)</option>
                  <option value="standard">Tiêu chuẩn (Cân bằng)</option>
                  <option value="reasoning">Suy luận chuyên sâu</option>
                </select>
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-slate-100 bg-[#FAFBFD] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddRoleModalOpen(false)}
                className="rounded-xl border border-slate-200/70 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Tạo vai trò
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 7. Skill Detail Modal (Library) */}
      {skillDetailTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSkillDetailTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-slate-200/70 bg-white shadow-xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-100 bg-[#FAFBFD] flex items-center justify-between">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] font-semibold text-sky-700 bg-sky-50 px-2 py-0.5 rounded">
                    {skillDetailTarget.skill.ref || 'SKILL'}
                  </span>
                  <span className="text-xs text-slate-400">
                    v{skillDetailTarget.skill.version || 1} · {skillDetailTarget.skill.source || 'Playbook'}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-slate-800 mt-1 truncate">
                  {skillDetailTarget.skill.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSkillDetailTarget(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <div className="text-xs text-slate-500">
                Thuộc vai trò:{' '}
                <strong className="font-semibold text-slate-700">{skillDetailTarget.role.name}</strong>
              </div>
              {skillDetailTarget.skill.desc && (
                <p className="text-xs text-slate-600 leading-relaxed">{skillDetailTarget.skill.desc}</p>
              )}
              <div>
                <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                  Nội dung hướng dẫn thực thi
                </div>
                <pre className="whitespace-pre-wrap rounded-xl bg-[#F7F9FC] border border-slate-100 p-3.5 font-mono text-xs text-slate-700 leading-relaxed max-h-64 overflow-y-auto">
                  {skillDetailTarget.skill.body || 'Chưa có nội dung chi tiết.'}
                </pre>
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-slate-100 bg-[#FAFBFD] flex justify-end">
              <button
                type="button"
                onClick={() => setSkillDetailTarget(null)}
                className="rounded-xl border border-slate-200/70 bg-white px-4 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. Add / Edit Skill Modal (Library) */}
      {libSkillModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setLibSkillModalOpen(false)}
        >
          <form
            onSubmit={handleSaveLibSkill}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-slate-200/70 bg-white shadow-xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-100 bg-[#FAFBFD] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-800">
                {libEditingTarget ? 'Chỉnh sửa kỹ năng' : 'Thêm kỹ năng mới vào thư viện'}
              </h3>
              <button
                type="button"
                onClick={() => setLibSkillModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Vai trò áp dụng</label>
                <select
                  value={libSkillForm.roleId}
                  disabled={Boolean(libEditingTarget)}
                  onChange={(e) => setLibSkillForm((f) => ({ ...f, roleId: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none disabled:opacity-60"
                >
                  {aiRoles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Tên kỹ năng</label>
                <input
                  value={libSkillForm.name}
                  onChange={(e) => setLibSkillForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="VD: Kiểm tra tuân thủ SLA nghiệm thu"
                  autoFocus
                  className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Mức độ</label>
                  <select
                    value={libSkillForm.tier}
                    onChange={(e) => setLibSkillForm((f) => ({ ...f, tier: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                  >
                    <option value="cheap">Tiết kiệm</option>
                    <option value="standard">Tiêu chuẩn</option>
                    <option value="reasoning">Suy luận</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Trạng thái</label>
                  <select
                    value={libSkillForm.status}
                    onChange={(e) => setLibSkillForm((f) => ({ ...f, status: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                  >
                    <option value="active">Đang dùng</option>
                    <option value="draft">Nháp</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Mô tả ngắn</label>
                <input
                  value={libSkillForm.desc}
                  onChange={(e) => setLibSkillForm((f) => ({ ...f, desc: e.target.value }))}
                  placeholder="Tóm tắt mục đích kỹ năng..."
                  className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">
                  Nội dung Markdown
                </label>
                <textarea
                  rows={5}
                  value={libSkillForm.body}
                  onChange={(e) => setLibSkillForm((f) => ({ ...f, body: e.target.value }))}
                  placeholder="Các bước, tiêu chí và định dạng đầu ra..."
                  className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 font-mono text-xs text-slate-700 leading-relaxed focus:border-sky-300 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-slate-100 bg-[#FAFBFD] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLibSkillModalOpen(false)}
                className="rounded-xl border border-slate-200/70 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white cursor-pointer"
              >
                {libEditingTarget ? 'Lưu thay đổi' : 'Thêm kỹ năng'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
