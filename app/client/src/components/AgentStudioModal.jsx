import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  Edit3,
  FileText,
  FileUp,
  GitBranch,
  GraduationCap,
  History,
  Layers,
  Lightbulb,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { analyzeAiRoleFile, updateAiRole } from '../api';
import { InfoTip } from './ContextualComment';

const QLDA_PIPELINE_STAGES = [
  { id: 'Tiếp nhận yêu cầu', short: '01', desc: 'Đánh giá nhu cầu, lọc trùng & phân loại dự án Chuẩn / Nhanh' },
  { id: 'Ý tưởng & Phác thảo', short: '02', desc: 'Ước tính ROI, khối tính năng cốt lõi & khung trình bày BGĐ' },
  { id: 'Phân tích & Thiết kế', short: '03', desc: 'Viết BRD/AC, Swimlane, Wireframe, ERD & ma trận RBAC' },
  { id: 'Lập kế hoạch & Sprint', short: '04', desc: 'Chia đầu việc, đường găng Gantt, theo dõi tiến độ & gỡ Blocked' },
  { id: 'Kiểm thử & UAT', short: '05', desc: 'Sinh Test Case theo AC, phân loại 5 nhãn lỗi & Cổng ký V1' },
  { id: 'Bàn giao & Vận hành', short: '06', desc: 'Go-Live, thẩm định Change Request (V1.1/V2) & giám sát SLA' },
];

const SUGGESTED_TRAITS = [
  'Sắc nét số liệu',
  'Chặt chẽ logic',
  'Thực tế kỷ luật',
  'Ngắn gọn súc tích',
  'Khắt khe chất lượng',
  'Tư duy điều hành',
  'Dứt khoát công tâm',
  'Nhanh nhạy rủi ro',
  'Hướng hành động',
  'Chuẩn mực kiến trúc',
];

const TIER_META = {
  cheap: { label: 'Tiết kiệm', cls: 'bg-emerald-50 text-emerald-700' },
  standard: { label: 'Tiêu chuẩn', cls: 'bg-sky-50 text-sky-700' },
  reasoning: { label: 'Suy luận', cls: 'bg-indigo-50 text-indigo-700' },
};

const SEVERITY_META = {
  required: { label: 'Bắt buộc', cls: 'bg-rose-50 text-rose-700' },
  must: { label: 'Bắt buộc', cls: 'bg-rose-50 text-rose-700' },
  should: { label: 'Nên', cls: 'bg-amber-50 text-amber-700' },
  recommended: { label: 'Nên', cls: 'bg-amber-50 text-amber-700' },
  tip: { label: 'Gợi ý', cls: 'bg-sky-50 text-sky-700' },
  optional: { label: 'Gợi ý', cls: 'bg-sky-50 text-sky-700' },
};

const SAMPLE_CSV_CONTENT = `loai,muc_do,tieu_de,noi_dung
criterion,required,Bám sát dữ liệu dự án,Mọi nhận định phải trích dẫn đúng mã dự án (PRJ-xx) và mã chức năng (F-xx) hoặc mã task (T-xx).
criterion,should,Có bước hành động trong 24h,Mỗi phản hồi cần kết thúc bằng 1-2 hành động cụ thể kèm người phụ trách.
lesson,should,Tránh chèn việc gấp không có đánh đổi,Khi phòng ban yêu cầu thêm tính năng sát hạn Go-Live luôn yêu cầu lập Change Request phân luồng V1.1.
skill,tip,Kiểm tra chéo RBAC & Audit Log,Luôn rà soát phân quyền theo phòng ban và nhật ký kiểm toán trước khi xác nhận đạt thiết kế.
doc,tip,Quy ước đặt mã chuẩn QLDA,Mã yêu cầu: REQ-xx | Dự án: PRJ-xx | Tính năng: F-xx | Đầu việc: T-xx | Lỗi UAT: UAT-xx | Thay đổi: CR-xx.`;

const SAMPLE_MD_CONTENT = `# Sổ tay Huấn luyện Vai trò AI — Văn phòng Công nghệ QLDA

## Tiêu chí bắt buộc
- Luôn trả lời bằng tiếng Việt súc tích, rõ số liệu định lượng và bám sát dữ liệu thực tế của dự án.
- Không bịa đặt thông tin chưa có trong hệ thống; nếu là ước tính phải ghi rõ "dự kiến".

## Bài học thực chiến
- Các hạng mục chờ Phòng ban cung cấp dữ liệu hoặc ký duyệt cần đặt mốc sớm hơn ít nhất 3 ngày so với task kỹ thuật phụ thuộc.
- Khi có lỗi UAT nghiêm trọng hoặc task Blocked quá 24 giờ, đề xuất kích hoạt ngay phiên War Room để Ban quản lý gỡ vướng.

## Tài liệu tham chiếu: Quy chuẩn Nghiệm thu V1
- 100% tính năng V1.0 phải đạt trạng thái "Đạt UAT" và không còn lỗi nghiêm trọng mở trước khi mở khóa Cổng ký nghiệm thu.
- Các đề xuất cải tiến UX không chặn Go-Live được chuyển sang phiên bản V1.1.`;

function formatVnd(amount) {
  const n = Number(amount) || 0;
  return `${Math.round(n).toLocaleString('vi-VN')} ₫`;
}

function calcPromptChars(role) {
  if (!role) return 0;
  const parts = [
    role.persona || '',
    role.instructions || '',
    ...(role.lessons || []).filter((l) => l.active !== false).map((l) => l.text || ''),
    ...(role.docs || []).map((d) => `${d.title || ''}\n${d.body || ''}`),
  ];
  return parts.join('\n').length;
}

function calcTrainingPercent(role) {
  if (!role) return 0;
  let score = 0;
  if ((role.persona || '').trim().length >= 30) score += 20;
  if ((role.instructions || '').trim().length >= 40) score += 25;
  if ((role.traits || []).length >= 2) score += 10;
  if ((role.skills || []).filter((s) => s.enabled !== false).length >= 1) score += 20;
  if ((role.lessons || []).filter((l) => l.active !== false).length >= 1) score += 15;
  if ((role.docs || []).length >= 1) score += 10;
  return Math.min(100, score);
}

function triggerDownload(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function ToggleSwitch({ checked, disabled, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => !disabled && onChange?.(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
      } ${checked ? 'bg-[#2563EB]' : 'bg-slate-200'}`}
      title={label}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform ${
          checked ? 'translate-x-[18px]' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

export default function AgentStudioModal({
  role,
  initialPane = 'overview',
  aiProviders = [],
  aiUsage = [],
  aiToolCatalog = [],
  currentUser,
  onClose,
  onStateUpdate,
  onToast,
}) {
  const [activePane, setActivePane] = useState(initialPane || 'overview');
  const [trainingTab, setTrainingTab] = useState('instructions');
  const [busy, setBusy] = useState(false);

  // Instructions form state
  const [formName, setFormName] = useState(role?.name || '');
  const [formTitle, setFormTitle] = useState(role?.title || '');
  const [formTraits, setFormTraits] = useState(role?.traits || []);
  const [traitInput, setTraitInput] = useState('');
  const [formPersona, setFormPersona] = useState(role?.persona || '');
  const [formInstructions, setFormInstructions] = useState(role?.instructions || '');
  const [showHistory, setShowHistory] = useState(false);

  // File import state
  const fileInputRef = useRef(null);
  const [uploadFileName, setUploadFileName] = useState('');
  const [uploadContent, setUploadContent] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [selectedImportIds, setSelectedImportIds] = useState({});

  // Lessons state
  const [newLessonText, setNewLessonText] = useState('');

  // Docs floating modal state
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docBody, setDocBody] = useState('');
  const docFileInputRef = useRef(null);

  // Skill floating modal state
  const [skillModalOpen, setSkillModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState(null);
  const [skillName, setSkillName] = useState('');
  const [skillDesc, setSkillDesc] = useState('');
  const [skillBody, setSkillBody] = useState('');
  const [skillTier, setSkillTier] = useState('standard');
  const [skillStatus, setSkillStatus] = useState('active');

  // Rubric & Guardrails inputs
  const [newRubric, setNewRubric] = useState('');
  const [newGuardrail, setNewGuardrail] = useState('');

  useEffect(() => {
    setActivePane(initialPane || 'overview');
  }, [initialPane, role?.id]);

  useEffect(() => {
    if (!role) return;
    setFormName(role.name || '');
    setFormTitle(role.title || '');
    setFormTraits(Array.isArray(role.traits) ? role.traits : []);
    setFormPersona(role.persona || '');
    setFormInstructions(role.instructions || '');
  }, [role]);

  const roleUsage = useMemo(() => {
    if (!role) return [];
    return (aiUsage || []).filter(
      (u) => String(u.agentId || '').toLowerCase() === String(role.id || '').toLowerCase()
    );
  }, [aiUsage, role]);

  const usageStats = useMemo(() => {
    const total = roleUsage.length;
    const okCount = roleUsage.filter((u) => u.ok !== false).length;
    const rate = total > 0 ? Math.round((okCount / total) * 100) : 100;
    const costVnd = roleUsage.reduce((acc, u) => acc + (Number(u.costVnd) || 0), 0);
    const tokens = roleUsage.reduce(
      (acc, u) => acc + (Number(u.tokensIn) || 0) + (Number(u.tokensOut) || 0),
      0
    );
    return { total, okCount, rate, costVnd, tokens };
  }, [roleUsage]);

  const promptChars = useMemo(() => calcPromptChars(role), [role]);
  const trainingPercent = useMemo(() => calcTrainingPercent(role), [role]);

  const providerMap = useMemo(() => {
    const map = new Map();
    for (const p of aiProviders || []) {
      map.set(p.id, p);
    }
    return map;
  }, [aiProviders]);

  const roleTools = useMemo(() => {
    if (!role || !Array.isArray(aiToolCatalog)) return [];
    const explicitIds = Array.isArray(role.tools) && role.tools.length > 0 ? new Set(role.tools) : null;
    return aiToolCatalog.filter((t) => {
      if (!t || !t.id) return false;
      if (explicitIds && explicitIds.has(t.id)) return true;
      if (Array.isArray(t.roleIds) && t.roleIds.includes(role.id)) return true;
      return false;
    });
  }, [aiToolCatalog, role]);

  const disabledToolSet = useMemo(
    () => new Set(Array.isArray(role?.disabledTools) ? role.disabledTools : []),
    [role?.disabledTools]
  );

  const enabledToolsCount = useMemo(
    () => roleTools.filter((t) => !disabledToolSet.has(t.id)).length,
    [roleTools, disabledToolSet]
  );

  if (!role) return null;

  const patchRole = async (payload, successMsg) => {
    setBusy(true);
    try {
      const updatedState = await updateAiRole(role.id, {
        ...payload,
        updatedBy: currentUser?.name || 'Quản trị viên',
      });
      onStateUpdate?.(updatedState);
      if (successMsg) onToast?.(successMsg);
      return updatedState;
    } catch (err) {
      onToast?.(`Lỗi cập nhật vai trò: ${err.message}`, 'error');
      return null;
    } finally {
      setBusy(false);
    }
  };

  // --- Instructions handlers ---
  const handleSaveInstructions = async (e) => {
    e?.preventDefault?.();
    if (!formName.trim()) {
      onToast?.('Tên hiển thị không được để trống.', 'warn');
      return;
    }
    await patchRole(
      {
        name: formName.trim(),
        title: formTitle.trim(),
        traits: formTraits,
        persona: formPersona.trim(),
        instructions: formInstructions.trim(),
        saveProfileVersion: true,
        versionSummary: 'Cập nhật hồ sơ & chỉ dẫn trong Agent Studio',
      },
      'Đã lưu chỉ dẫn và ghi nhận phiên bản mới'
    );
  };

  const handleLoadExpertTemplate = () => {
    const roleLabel = formName.trim() || role.name;
    setFormPersona(
      `Bạn là ${roleLabel} cấp cao trong Văn phòng Công nghệ QLDA. Chuyên môn của bạn là phân tích dữ liệu dự án thực tế, phát hiện rủi ro sớm và đưa ra khuyến nghị sắc nét, đo lường được cho Ban quản lý và Phòng ban.`
    );
    setFormInstructions(
      `### Quy tắc thực thi chuẩn QLDA\n- Luôn trích dẫn đúng mã dự án (PRJ-xx), mã chức năng (F-xx) hoặc mã đầu việc (T-xx).\n- Mở đầu bằng kết luận trọng tâm kèm con số định lượng (%, ngày công, mức rủi ro).\n- Phân tách rõ trách nhiệm giữa Đội Công nghệ và Phòng ban nghiệp vụ.\n- Kết thúc bằng 1–2 hành động ưu tiên trong 24 giờ tới kèm người chịu trách nhiệm.`
    );
    if (formTraits.length === 0) {
      setFormTraits(['Sắc nét số liệu', 'Thực tế kỷ luật', 'Hướng hành động']);
    }
    onToast?.('Đã nạp mẫu chuyên gia — bấm Lưu để áp dụng');
  };

  const handleRestoreVersion = async (version) => {
    await patchRole({ restoreVersion: version }, `Đã khôi phục hồ sơ về phiên bản v${version}`);
    setShowHistory(false);
  };

  const addTrait = (val) => {
    const clean = String(val || '').trim();
    if (!clean) return;
    if (!formTraits.includes(clean)) {
      setFormTraits((prev) => [...prev, clean]);
    }
    setTraitInput('');
  };

  // --- File Import handlers ---
  const handleSelectTrainingFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadFileName(file.name);
    setAnalysisResult(null);
    const reader = new FileReader();
    reader.onload = () => {
      setUploadContent(String(reader.result || ''));
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleAnalyzeFile = async () => {
    if (!uploadContent.trim()) {
      onToast?.('Vui lòng chọn tệp huấn luyện (.csv, .md, .txt, .json) trước.', 'warn');
      return;
    }
    setAnalyzing(true);
    try {
      const res = await analyzeAiRoleFile(role.id, {
        fileName: uploadFileName || 'training.md',
        content: uploadContent,
      });
      setAnalysisResult(res);
      const nextSel = {};
      for (const item of res.items || []) {
        nextSel[item.id] = true;
      }
      setSelectedImportIds(nextSel);
      onToast?.(`Đã phân tích ${res.items?.length || 0} mục từ ${res.file}`);
    } catch (err) {
      onToast?.(`Không thể phân tích tệp: ${err.message}`, 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const selectedItemsList = useMemo(() => {
    if (!analysisResult?.items) return [];
    return analysisResult.items.filter((it) => selectedImportIds[it.id]);
  }, [analysisResult, selectedImportIds]);

  const handleApplyImportedItems = async () => {
    if (selectedItemsList.length === 0) return;
    const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const nextRubric = [...(role.rubric || [])];
    const nextLessons = [...(role.lessons || [])];
    const nextSkills = [...(role.skills || [])];
    const nextDocs = [...(role.docs || [])];
    const addedLessonIds = [];
    const addedDocIds = [];

    for (const item of selectedItemsList) {
      if (item.kind === 'criterion') {
        const text = String(item.rule || item.text || item.title || '').trim();
        if (text && !nextRubric.includes(text)) nextRubric.push(text);
      } else if (item.kind === 'lesson') {
        const text = String(item.text || item.rule || item.title || '').trim();
        if (text) {
          const lid = `ls_imp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
          nextLessons.unshift({
            id: lid,
            text,
            source: 'file',
            active: true,
            at: stamp,
          });
          addedLessonIds.push(lid);
        }
      } else if (item.kind === 'skill') {
        const name = String(item.title || item.name || 'Kỹ năng mới').trim();
        const body = String(item.body || item.rule || item.text || '').trim();
        const sid = `sk_imp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        nextSkills.push({
          id: sid,
          ref: `IMP-${String(nextSkills.length + 1).padStart(2, '0')}`,
          name,
          desc: body.slice(0, 120),
          body,
          status: 'active',
          tier: 'standard',
          isDefault: false,
          enabled: true,
          version: 1,
          source: analysisResult?.file || 'Nạp từ file',
        });
      } else if (item.kind === 'doc') {
        const title = String(item.title || analysisResult?.file || 'Tài liệu tham khảo').trim();
        const body = String(item.body || item.text || item.rule || '').trim();
        if (body) {
          const did = `doc_imp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
          nextDocs.unshift({
            id: did,
            title,
            body,
            at: stamp,
          });
          addedDocIds.push(did);
        }
      }
    }

    const importRecord = {
      id: `imp_${Date.now().toString(36)}`,
      file: analysisResult?.file || uploadFileName || 'training.md',
      docType: analysisResult?.docType || 'Tài liệu huấn luyện',
      at: stamp,
      summary: analysisResult?.summary || `Đã nạp ${selectedItemsList.length} mục`,
      lessonIds: addedLessonIds,
      docIds: addedDocIds,
    };

    const nextImports = [importRecord, ...(role.imports || [])];

    const res = await patchRole(
      {
        rubric: nextRubric,
        lessons: nextLessons,
        skills: nextSkills,
        docs: nextDocs,
        imports: nextImports,
      },
      `Đã nạp ${selectedItemsList.length} mục vào hồ sơ ${role.name}`
    );
    if (res) {
      setAnalysisResult(null);
      setUploadFileName('');
      setUploadContent('');
      setSelectedImportIds({});
    }
  };

  const handleRemoveImportRecord = async (imp) => {
    const lessonIdSet = new Set(imp.lessonIds || []);
    const docIdSet = new Set(imp.docIds || []);
    const nextImports = (role.imports || []).filter((x) => x.id !== imp.id);
    const nextLessons = (role.lessons || []).filter((l) => !lessonIdSet.has(l.id));
    const nextDocs = (role.docs || []).filter((d) => !docIdSet.has(d.id));
    await patchRole(
      { imports: nextImports, lessons: nextLessons, docs: nextDocs },
      `Đã gỡ dữ liệu nạp từ tệp ${imp.file}`
    );
  };

  // --- Lessons handlers ---
  const handleAddLesson = async (e) => {
    e?.preventDefault?.();
    const clean = newLessonText.trim();
    if (!clean) return;
    const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const nextLessons = [
      {
        id: `ls_${Date.now().toString(36)}`,
        text: clean,
        source: 'manual',
        active: true,
        at: stamp,
      },
      ...(role.lessons || []),
    ];
    const res = await patchRole({ lessons: nextLessons }, 'Đã thêm bài học mới');
    if (res) setNewLessonText('');
  };

  const handleToggleLesson = async (lessonId) => {
    const nextLessons = (role.lessons || []).map((l) =>
      l.id === lessonId ? { ...l, active: l.active === false } : l
    );
    await patchRole({ lessons: nextLessons });
  };

  const handleDeleteLesson = async (lessonId) => {
    const nextLessons = (role.lessons || []).filter((l) => l.id !== lessonId);
    await patchRole({ lessons: nextLessons }, 'Đã xóa bài học');
  };

  // --- Docs handlers ---
  const handleLoadDocFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!docTitle.trim()) {
      setDocTitle(file.name.replace(/\.[^/.]+$/, ''));
    }
    const reader = new FileReader();
    reader.onload = () => setDocBody(String(reader.result || ''));
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleSaveDoc = async (e) => {
    e?.preventDefault?.();
    if (!docTitle.trim() || !docBody.trim()) {
      onToast?.('Vui lòng nhập tiêu đề và nội dung tài liệu.', 'warn');
      return;
    }
    const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const nextDocs = [
      {
        id: `doc_${Date.now().toString(36)}`,
        title: docTitle.trim(),
        body: docBody.trim(),
        at: stamp,
      },
      ...(role.docs || []),
    ];
    const res = await patchRole({ docs: nextDocs }, 'Đã thêm tài liệu tham khảo');
    if (res) {
      setDocModalOpen(false);
      setDocTitle('');
      setDocBody('');
    }
  };

  const handleDeleteDoc = async (docId) => {
    const nextDocs = (role.docs || []).filter((d) => d.id !== docId);
    await patchRole({ docs: nextDocs }, 'Đã xóa tài liệu');
  };

  // --- Skills handlers ---
  const openAddSkillModal = () => {
    setEditingSkill(null);
    setSkillName('');
    setSkillDesc('');
    setSkillBody('');
    setSkillTier('standard');
    setSkillStatus('active');
    setSkillModalOpen(true);
  };

  const openEditSkillModal = (sk) => {
    setEditingSkill(sk);
    setSkillName(sk.name || '');
    setSkillDesc(sk.desc || '');
    setSkillBody(sk.body || '');
    setSkillTier(sk.tier || 'standard');
    setSkillStatus(sk.status || 'active');
    setSkillModalOpen(true);
  };

  const handleDuplicateSkill = async (sk) => {
    const copy = {
      ...sk,
      id: `sk_custom_${Date.now().toString(36)}`,
      ref: `${sk.ref || 'CUSTOM'}-COPY`,
      name: `${sk.name} (Bản tùy chỉnh)`,
      isDefault: false,
      enabled: true,
      status: 'active',
      version: 1,
      source: 'Nhân bản tùy chỉnh',
    };
    const nextSkills = [...(role.skills || []), copy];
    await patchRole({ skills: nextSkills }, `Đã nhân bản kỹ năng "${sk.name}" để tùy chỉnh`);
  };

  const handleToggleSkill = async (skId) => {
    const nextSkills = (role.skills || []).map((s) =>
      s.id === skId ? { ...s, enabled: s.enabled === false } : s
    );
    await patchRole({ skills: nextSkills });
  };

  const handleSaveSkill = async (e) => {
    e?.preventDefault?.();
    if (!skillName.trim()) {
      onToast?.('Tên kỹ năng không được để trống.', 'warn');
      return;
    }
    const currentSkills = [...(role.skills || [])];
    if (editingSkill) {
      const nextSkills = currentSkills.map((s) =>
        s.id === editingSkill.id
          ? {
              ...s,
              name: skillName.trim(),
              desc: skillDesc.trim(),
              body: skillBody.trim(),
              tier: skillTier,
              status: skillStatus,
              version: (Number(s.version) || 1) + 1,
            }
          : s
      );
      const res = await patchRole({ skills: nextSkills }, 'Đã cập nhật kỹ năng');
      if (res) setSkillModalOpen(false);
    } else {
      const nextSkill = {
        id: `sk_custom_${Date.now().toString(36)}`,
        ref: `CUSTOM-${String(currentSkills.length + 1).padStart(2, '0')}`,
        name: skillName.trim(),
        desc: skillDesc.trim(),
        body: skillBody.trim(),
        tier: skillTier,
        status: skillStatus,
        isDefault: false,
        enabled: true,
        version: 1,
        source: 'Tự tạo',
      };
      const res = await patchRole({ skills: [...currentSkills, nextSkill] }, 'Đã thêm kỹ năng mới');
      if (res) setSkillModalOpen(false);
    }
  };

  const handleDeleteSkill = async (skId) => {
    const nextSkills = (role.skills || []).filter((s) => s.id !== skId);
    await patchRole({ skills: nextSkills }, 'Đã xóa kỹ năng');
  };

  // --- Model routing & Rubric / Guardrails handlers ---
  const handlePickModel = async (slot, providerId, modelId) => {
    const payload =
      slot === 'primary'
        ? { primaryModel: providerId && modelId ? { providerId, model: modelId } : null }
        : { fallbackModel: providerId && modelId ? { providerId, model: modelId } : null };
    await patchRole(
      payload,
      modelId
        ? `Đã gán ${modelId} làm ${slot === 'primary' ? 'Model chính' : 'Model dự phòng'}`
        : `Đã gỡ ${slot === 'primary' ? 'Model chính' : 'Model dự phòng'}`
    );
  };

  const handleAddRubric = async (e) => {
    e?.preventDefault?.();
    const clean = newRubric.trim();
    if (!clean) return;
    const next = [...(role.rubric || []), clean];
    const res = await patchRole({ rubric: next });
    if (res) setNewRubric('');
  };

  const handleRemoveRubric = async (idx) => {
    const next = (role.rubric || []).filter((_, i) => i !== idx);
    await patchRole({ rubric: next });
  };

  const handleAddGuardrail = async (e) => {
    e?.preventDefault?.();
    const clean = newGuardrail.trim();
    if (!clean) return;
    const next = [...(role.guardrails || []), clean];
    const res = await patchRole({ guardrails: next });
    if (res) setNewGuardrail('');
  };

  const handleRemoveGuardrail = async (idx) => {
    const next = (role.guardrails || []).filter((_, i) => i !== idx);
    await patchRole({ guardrails: next });
  };

  const handleToggleTool = async (tool) => {
    const current = Array.isArray(role.disabledTools) ? role.disabledTools : [];
    const isDisabled = current.includes(tool.id);
    const next = isDisabled
      ? current.filter((id) => id !== tool.id)
      : [...current, tool.id];
    await patchRole(
      { disabledTools: next },
      isDisabled ? `Đã bật công cụ "${tool.name}"` : `Đã tắt công cụ "${tool.name}"`
    );
  };

  // --- Pipeline stage toggle ---
  const handleTogglePipelineStage = async (stageId) => {
    const current = Array.isArray(role.pipelineStages) ? role.pipelineStages : [];
    const exists = current.includes(stageId);
    const next = exists ? current.filter((s) => s !== stageId) : [...current, stageId];
    await patchRole({ pipelineStages: next });
  };

  const defaultSkills = (role.skills || []).filter((s) => s.isDefault);
  const customSkills = (role.skills || []).filter((s) => !s.isDefault);

  const primaryProvider = role.primaryModel?.providerId
    ? providerMap.get(role.primaryModel.providerId)
    : null;
  const fallbackProvider = role.fallbackModel?.providerId
    ? providerMap.get(role.fallbackModel.providerId)
    : null;

  const NAV_ITEMS = [
    { id: 'overview', label: 'Tổng quan', icon: Layers },
    { id: 'training', label: 'Huấn luyện', icon: GraduationCap },
    { id: 'tech', label: 'Mô hình & kỹ thuật', icon: Cpu },
    { id: 'pipeline', label: 'Vị trí trong luồng', icon: GitBranch },
    { id: 'activity', label: 'Hoạt động', icon: Activity },
  ];

  const groupedAnalysis = useMemo(() => {
    const groups = { criterion: [], lesson: [], skill: [], doc: [] };
    for (const it of analysisResult?.items || []) {
      const k = groups[it.kind] ? it.kind : 'lesson';
      groups[k].push(it);
    }
    return groups;
  }, [analysisResult]);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl h-[85vh] bg-white rounded-2xl border border-slate-200/70 shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Bar */}
        <div className="px-5 py-3.5 border-b border-slate-100 bg-[#FAFBFD] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-[#E0EEFF] text-[#2563EB] flex items-center justify-center font-semibold text-sm shrink-0">
              {(role.short || role.name || 'AI').slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-slate-800 truncate">{role.name}</h2>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    role.active !== false
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {role.active !== false ? 'Đang hoạt động' : 'Tạm dừng'}
                </span>
                {busy && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2563EB]" />}
              </div>
              <p className="text-xs text-slate-500 truncate">{role.title || role.role}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 2-Column Body */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* Left Sidebar */}
          <aside className="w-52 shrink-0 bg-[#F2F6FB] border-r border-slate-100 p-3 flex flex-col justify-between overflow-y-auto">
            <nav className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activePane === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActivePane(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                      active
                        ? 'bg-[#E0EEFF] text-[#2563EB]'
                        : 'text-slate-600 hover:bg-white/70 hover:text-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="mt-4 rounded-xl bg-white p-3 border border-slate-200/70 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-500">Độ hoàn thiện</span>
                <span className="font-semibold text-[#2563EB]">{trainingPercent}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#2563EB] transition-all"
                  style={{ width: `${trainingPercent}%` }}
                />
              </div>
              <div className="text-[11px] text-slate-400">
                {(role.skills || []).filter((s) => s.enabled !== false).length} kỹ năng ·{' '}
                {(role.lessons || []).filter((l) => l.active !== false).length} bài học
              </div>
            </div>
          </aside>

          {/* Right Scrollable Pane */}
          <div className="flex-1 overflow-y-auto p-6 bg-white">
            {/* ==================== PANE 1: OVERVIEW ==================== */}
            {activePane === 'overview' && (
              <div className="space-y-5">
                <div className="rounded-2xl bg-[#F2F6FB] p-4 border border-slate-100">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1">
                    Mục tiêu vai trò
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {role.goal || role.role || 'Hỗ trợ chuyên môn trong Văn phòng Công nghệ QLDA.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Status Card */}
                  <div className="rounded-2xl border border-slate-200/70 bg-white p-4 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-medium text-slate-500">Trạng thái vận hành</div>
                      <div className="mt-1 text-sm font-semibold text-slate-800">
                        {role.active !== false ? 'Đang kích hoạt trong đội ngũ' : 'Đang tạm dừng'}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {role.switchable === false
                          ? 'Vai trò lõi — luôn bật trong hệ thống'
                          : 'Có thể bật/tắt linh hoạt theo nhu cầu'}
                      </div>
                    </div>
                    {role.switchable === false ? (
                      <span className="rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-700 whitespace-nowrap">
                        Luôn bật
                      </span>
                    ) : (
                      <ToggleSwitch
                        checked={role.active !== false}
                        disabled={busy}
                        onChange={(val) =>
                          patchRole({ active: val }, val ? 'Đã bật vai trò AI' : 'Đã tạm dừng vai trò AI')
                        }
                      />
                    )}
                  </div>

                  {/* Current Model Card */}
                  <div className="rounded-2xl border border-slate-200/70 bg-white p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-500">Mô hình đang gán</div>
                      <div className="mt-1 text-sm font-semibold text-slate-800 truncate">
                        {role.primaryModel?.model || 'Chưa gán model chính'}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400 truncate">
                        Dự phòng: {role.fallbackModel?.model || 'Chưa thiết lập'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActivePane('tech')}
                      className="shrink-0 rounded-xl bg-[#E0EEFF] px-3 py-1.5 text-xs font-medium text-[#2563EB] hover:bg-blue-100 transition cursor-pointer"
                    >
                      Đổi model
                    </button>
                  </div>
                </div>

                {/* Usage KPIs */}
                <div>
                  <div className="text-xs font-semibold text-slate-600 mb-2.5">
                    Hiệu suất gần đây (7–30 ngày)
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-2xl border border-slate-200/70 bg-[#FAFBFD] p-4">
                      <div className="text-[11px] text-slate-500">Số phiên gọi</div>
                      <div className="mt-1 text-xl font-semibold text-slate-800 tabular-nums">
                        {usageStats.total}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-slate-200/70 bg-[#FAFBFD] p-4">
                      <div className="text-[11px] text-slate-500">Tỉ lệ thành công</div>
                      <div className="mt-1 text-xl font-semibold text-emerald-700 tabular-nums">
                        {usageStats.rate}%
                      </div>
                    </div>
                    <div className="rounded-2xl border border-slate-200/70 bg-[#FAFBFD] p-4">
                      <div className="text-[11px] text-slate-500">Chi phí tích lũy</div>
                      <div className="mt-1 text-xl font-semibold text-slate-800 tabular-nums">
                        {formatVnd(usageStats.costVnd)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Quick Action Links */}
                <div>
                  <div className="text-xs font-semibold text-slate-600 mb-2.5">Thao tác nhanh</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setActivePane('training');
                        setTrainingTab('instructions');
                      }}
                      className="flex items-center justify-between rounded-2xl border border-slate-200/70 bg-white p-3.5 text-left hover:bg-[#F7F9FC] transition cursor-pointer"
                    >
                      <div>
                        <div className="text-xs font-semibold text-slate-800">Sửa chỉ dẫn</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">Persona, tính cách & quy tắc</div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActivePane('training');
                        setTrainingTab('import');
                      }}
                      className="flex items-center justify-between rounded-2xl border border-slate-200/70 bg-white p-3.5 text-left hover:bg-[#F7F9FC] transition cursor-pointer"
                    >
                      <div>
                        <div className="text-xs font-semibold text-slate-800">Nạp từ file</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">Tải .csv / .md để AI bóc tách</div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActivePane('training');
                        setTrainingTab('skills');
                      }}
                      className="flex items-center justify-between rounded-2xl border border-slate-200/70 bg-white p-3.5 text-left hover:bg-[#F7F9FC] transition cursor-pointer"
                    >
                      <div>
                        <div className="text-xs font-semibold text-slate-800">Quản lý kỹ năng</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {(role.skills || []).length} kỹ năng hiện có
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ==================== PANE 2: TRAINING ==================== */}
            {activePane === 'training' && (
              <div className="space-y-4">
                {/* Progress Header */}
                <div className="rounded-2xl bg-[#F2F6FB] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-[#2563EB]" />
                    <span className="text-xs font-semibold text-slate-800">
                      Tiến độ đào tạo vai trò
                    </span>
                    <InfoTip text="Tính tự động dựa trên Persona, Quy tắc chỉ dẫn, Tính cách, Kỹ năng đang bật, Bài học và Tài liệu tham khảo." />
                  </div>
                  <div className="flex items-center gap-3 min-w-[200px]">
                    <div className="flex-1 h-2 rounded-full bg-white overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#2563EB] transition-all"
                        style={{ width: `${trainingPercent}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-[#2563EB] tabular-nums">
                      {trainingPercent}%
                    </span>
                  </div>
                </div>

                {/* 5 Horizontal Sub-tabs */}
                <div className="flex items-center gap-1 border-b border-slate-100 pb-2 overflow-x-auto">
                  {[
                    { id: 'instructions', label: 'Chỉ dẫn' },
                    { id: 'import', label: 'Nạp từ file' },
                    { id: 'lessons', label: `Bài học (${(role.lessons || []).length})` },
                    { id: 'docs', label: `Tài liệu (${(role.docs || []).length})` },
                    { id: 'skills', label: `Kỹ năng (${(role.skills || []).length})` },
                  ].map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setTrainingTab(st.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                        trainingTab === st.id
                          ? 'bg-[#E0EEFF] text-[#2563EB]'
                          : 'text-slate-500 hover:bg-slate-100/70 hover:text-slate-700'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                {/* SUB-TAB 1: CHỈ DẪN */}
                {trainingTab === 'instructions' && (
                  <form onSubmit={handleSaveInstructions} className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowHistory((v) => !v)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                            showHistory
                              ? 'bg-[#E0EEFF] text-[#2563EB]'
                              : 'border border-slate-200/70 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <History className="w-3.5 h-3.5" />
                          Lịch sử ({(role.history || []).length})
                        </button>
                        <button
                          type="button"
                          onClick={handleLoadExpertTemplate}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/70 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[#2563EB]" />
                          Nạp mẫu chuyên gia
                        </button>
                      </div>
                      <button
                        type="submit"
                        disabled={busy}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-1.5 text-xs font-medium text-white transition disabled:opacity-60 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        Lưu chỉ dẫn
                      </button>
                    </div>

                    {showHistory && (
                      <div className="rounded-2xl border border-slate-200/70 bg-[#FAFBFD] p-3.5 space-y-2 max-h-48 overflow-y-auto">
                        <div className="text-[11px] font-semibold text-slate-500">
                          Lịch sử phiên bản hồ sơ
                        </div>
                        {(role.history || []).length === 0 ? (
                          <div className="text-xs text-slate-400">Chưa có bản ghi lịch sử.</div>
                        ) : (
                          (role.history || []).map((h) => (
                            <div
                              key={h.version}
                              className="flex items-center justify-between gap-3 rounded-xl bg-white border border-slate-100 px-3 py-2 text-xs"
                            >
                              <div className="min-w-0">
                                <span className="inline-flex rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 mr-2">
                                  v{h.version}
                                </span>
                                <span className="font-medium text-slate-700">{h.summary}</span>
                                <div className="text-[11px] text-slate-400 mt-0.5">
                                  {h.by} · {h.at}
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleRestoreVersion(h.version)}
                                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#F2F6FB] px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-[#E0EEFF] hover:text-[#2563EB] transition cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" />
                                Khôi phục
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-500">
                          Tên hiển thị
                        </label>
                        <input
                          value={formName}
                          onChange={(e) => setFormName(e.target.value)}
                          className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-500">
                          Chức vụ / Danh xưng
                        </label>
                        <input
                          value={formTitle}
                          onChange={(e) => setFormTitle(e.target.value)}
                          className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Traits */}
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-slate-500">
                        Tính cách & Phong thái (Traits)
                      </label>
                      <div className="flex flex-wrap items-center gap-1.5 mb-2">
                        {formTraits.map((tr) => (
                          <span
                            key={tr}
                            className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-700"
                          >
                            {tr}
                            <button
                              type="button"
                              onClick={() =>
                                setFormTraits((prev) => prev.filter((item) => item !== tr))
                              }
                              className="hover:text-rose-600 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                      <div className="flex gap-2 mb-2">
                        <input
                          value={traitInput}
                          onChange={(e) => setTraitInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addTrait(traitInput);
                            }
                          }}
                          placeholder="Thêm tính cách riêng rồi nhấn Enter..."
                          className="flex-1 rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-1.5 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => addTrait(traitInput)}
                          className="rounded-xl bg-[#F2F6FB] px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-[#E0EEFF] hover:text-[#2563EB] cursor-pointer"
                        >
                          Thêm
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {SUGGESTED_TRAITS.filter((s) => !formTraits.includes(s)).map((sug) => (
                          <button
                            key={sug}
                            type="button"
                            onClick={() => addTrait(sug)}
                            className="rounded-full bg-slate-100/80 px-2.5 py-0.5 text-[11px] text-slate-500 hover:bg-[#E0EEFF] hover:text-[#2563EB] transition cursor-pointer"
                          >
                            + {sug}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-500">
                        Chân dung vai trò (Persona)
                      </label>
                      <textarea
                        rows={3}
                        value={formPersona}
                        onChange={(e) => setFormPersona(e.target.value)}
                        className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 leading-relaxed focus:border-sky-300 focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-500">
                        Quy tắc & Chỉ dẫn chi tiết (Markdown)
                      </label>
                      <textarea
                        rows={6}
                        value={formInstructions}
                        onChange={(e) => setFormInstructions(e.target.value)}
                        className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 font-mono text-xs text-slate-700 leading-relaxed focus:border-sky-300 focus:bg-white focus:outline-none"
                      />
                    </div>
                  </form>
                )}

                {/* SUB-TAB 2: NẠP TỪ FILE */}
                {trainingTab === 'import' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#FAFBFD] border border-slate-200/70 px-4 py-3">
                      <div className="text-xs text-slate-600">
                        Đã nạp <span className="font-semibold text-slate-800">{(role.imports || []).length}</span> tệp · Dung lượng prompt:{' '}
                        <span className="font-semibold text-[#2563EB] tabular-nums">
                          {promptChars.toLocaleString('vi-VN')} / 12.000 ký tự
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            triggerDownload('qlda-mau-huan-luyen.csv', SAMPLE_CSV_CONTENT, 'text/csv;charset=utf-8')
                          }
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200/70 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Tải mẫu .csv
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            triggerDownload('qlda-mau-huan-luyen.md', SAMPLE_MD_CONTENT, 'text/markdown;charset=utf-8')
                          }
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200/70 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Tải mẫu .md
                        </button>
                      </div>
                    </div>

                    {/* Upload Zone */}
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-[#F7F9FC] p-5 text-center space-y-3">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".csv,.md,.txt,.json"
                        onChange={handleSelectTrainingFile}
                        className="hidden"
                      />
                      <div className="mx-auto h-10 w-10 rounded-xl bg-[#E0EEFF] text-[#2563EB] flex items-center justify-center">
                        <FileUp className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-slate-700">
                          {uploadFileName ? `Đã chọn: ${uploadFileName}` : 'Chọn tệp quy trình, checklist hoặc sổ tay nghiệp vụ'}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          Hỗ trợ .csv, .md, .txt, .json — AI tự phân loại thành Tiêu chí, Bài học, Kỹ năng & Tài liệu
                        </div>
                      </div>
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/70 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          Chọn tệp từ máy
                        </button>
                        <button
                          type="button"
                          disabled={!uploadContent.trim() || analyzing}
                          onClick={handleAnalyzeFile}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white transition disabled:opacity-50 cursor-pointer"
                        >
                          {analyzing ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          Phân tích bằng AI
                        </button>
                      </div>
                    </div>

                    {/* Preview Checklist after AI Analysis */}
                    {analysisResult && (
                      <div className="rounded-2xl border border-slate-200/70 bg-white p-4 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                          <div>
                            <div className="text-xs font-semibold text-slate-800">
                              Kết quả bóc tách: {analysisResult.file}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {analysisResult.summary || 'Chọn các mục muốn nạp vào hồ sơ vai trò.'}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={busy || selectedItemsList.length === 0}
                            onClick={handleApplyImportedItems}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-3.5 py-2 text-xs font-medium text-white disabled:opacity-50 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Nạp {selectedItemsList.length} mục đã chọn
                          </button>
                        </div>

                        {[
                          { key: 'criterion', label: 'Tiêu chí chất lượng' },
                          { key: 'lesson', label: 'Bài học kinh nghiệm' },
                          { key: 'skill', label: 'Kỹ năng chuyên môn' },
                          { key: 'doc', label: 'Tài liệu tham khảo' },
                        ].map((grp) => {
                          const list = groupedAnalysis[grp.key] || [];
                          if (list.length === 0) return null;
                          return (
                            <div key={grp.key} className="space-y-2">
                              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                                {grp.label} ({list.length})
                              </div>
                              <div className="space-y-1.5">
                                {list.map((item) => {
                                  const checked = Boolean(selectedImportIds[item.id]);
                                  const sev = SEVERITY_META[String(item.severity || '').toLowerCase()];
                                  return (
                                    <label
                                      key={item.id}
                                      className="flex items-start gap-2.5 rounded-xl bg-[#FAFBFD] border border-slate-100 px-3 py-2.5 cursor-pointer hover:bg-[#F2F6FB]"
                                    >
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() =>
                                          setSelectedImportIds((prev) => ({
                                            ...prev,
                                            [item.id]: !prev[item.id],
                                          }))
                                        }
                                        className="mt-0.5 rounded border-slate-300 text-[#2563EB] focus:ring-sky-300"
                                      />
                                      <div className="min-w-0 flex-1 text-xs">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          {sev && (
                                            <span
                                              className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${sev.cls}`}
                                            >
                                              {sev.label}
                                            </span>
                                          )}
                                          {item.title && (
                                            <span className="font-semibold text-slate-800">
                                              {item.title}
                                            </span>
                                          )}
                                        </div>
                                        <div className="text-slate-600 mt-0.5 leading-relaxed">
                                          {item.rule || item.text || item.body}
                                        </div>
                                      </div>
                                    </label>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Already imported files list */}
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-slate-600">
                        Đã nạp từ file ({(role.imports || []).length})
                      </div>
                      {(role.imports || []).length === 0 ? (
                        <div className="rounded-xl bg-[#FAFBFD] border border-slate-100 p-4 text-center text-xs text-slate-400">
                          Chưa có tệp nào được nạp cho vai trò này.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {(role.imports || []).map((imp) => (
                            <div
                              key={imp.id}
                              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/70 bg-white px-3.5 py-2.5"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 text-xs">
                                  <FileText className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                                  <span className="font-semibold text-slate-800 truncate">{imp.file}</span>
                                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500">
                                    {imp.docType}
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-400 mt-0.5">
                                  {imp.summary} · {imp.at}
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleRemoveImportRecord(imp)}
                                className="shrink-0 rounded-lg bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-100 cursor-pointer"
                              >
                                Gỡ
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* SUB-TAB 3: BÀI HỌC */}
                {trainingTab === 'lessons' && (
                  <div className="space-y-4">
                    <form onSubmit={handleAddLesson} className="flex gap-2">
                      <input
                        value={newLessonText}
                        onChange={(e) => setNewLessonText(e.target.value)}
                        placeholder="Thêm 1 bài học thực chiến mới cho vai trò này..."
                        className="flex-1 rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3.5 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={busy || !newLessonText.trim()}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white disabled:opacity-50 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Thêm
                      </button>
                    </form>

                    {(role.lessons || []).length === 0 ? (
                      <div className="rounded-2xl bg-[#FAFBFD] border border-slate-100 p-6 text-center text-xs text-slate-400">
                        Chưa có bài học nào. Hãy thêm quy tắc rút ra từ các dự án trước.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {(role.lessons || []).map((ls) => (
                          <div
                            key={ls.id}
                            className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/70 bg-white px-3.5 py-3"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                    ls.source === 'file'
                                      ? 'bg-sky-50 text-sky-700'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {ls.source === 'file' ? 'nạp từ file' : 'nhập tay'}
                                </span>
                                {ls.at && <span className="text-[11px] text-slate-400">{ls.at}</span>}
                              </div>
                              <p
                                className={`text-xs leading-relaxed ${
                                  ls.active === false ? 'text-slate-400 line-through' : 'text-slate-700'
                                }`}
                              >
                                {ls.text}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <ToggleSwitch
                                checked={ls.active !== false}
                                disabled={busy}
                                onChange={() => handleToggleLesson(ls.id)}
                              />
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleDeleteLesson(ls.id)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* SUB-TAB 4: TÀI LIỆU */}
                {trainingTab === 'docs' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FAFBFD] border border-slate-200/70 px-4 py-3">
                      <div className="space-y-1 flex-1 min-w-[200px]">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500">Dung lượng ngữ cảnh prompt</span>
                          <span
                            className={`font-semibold tabular-nums ${
                              promptChars > 10000 ? 'text-amber-700' : 'text-[#2563EB]'
                            }`}
                          >
                            {promptChars.toLocaleString('vi-VN')} / 12.000 ký tự
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-200/70 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              promptChars > 10000 ? 'bg-amber-500' : 'bg-[#2563EB]'
                            }`}
                            style={{ width: `${Math.min(100, Math.round((promptChars / 12000) * 100))}%` }}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setDocTitle('');
                          setDocBody('');
                          setDocModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-3.5 py-2 text-xs font-medium text-white cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Thêm tài liệu
                      </button>
                    </div>

                    {(role.docs || []).length === 0 ? (
                      <div className="rounded-2xl bg-[#FAFBFD] border border-slate-100 p-6 text-center text-xs text-slate-400">
                        Chưa có tài liệu tham khảo đính kèm cho vai trò này.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {(role.docs || []).map((doc) => (
                          <div
                            key={doc.id}
                            className="rounded-2xl border border-slate-200/70 bg-white p-4 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <FileText className="w-4 h-4 text-[#2563EB] shrink-0" />
                                <span className="text-xs font-semibold text-slate-800 truncate">
                                  {doc.title}
                                </span>
                                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500 whitespace-nowrap">
                                  {(doc.body || '').length.toLocaleString('vi-VN')} ký tự
                                </span>
                              </div>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleDeleteDoc(doc.id)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <pre className="whitespace-pre-wrap rounded-xl bg-[#F7F9FC] p-3 text-xs text-slate-600 font-sans leading-relaxed max-h-36 overflow-y-auto">
                              {doc.body}
                            </pre>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* SUB-TAB 5: KỸ NĂNG */}
                {trainingTab === 'skills' && (
                  <div className="space-y-5">
                    <div className="flex items-center justify-between">
                      <div className="text-xs text-slate-500">
                        {defaultSkills.length} kỹ năng chuẩn QLDA · {customSkills.length} kỹ năng tự tạo
                      </div>
                      <button
                        type="button"
                        onClick={openAddSkillModal}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-medium text-white cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Thêm kỹ năng
                      </button>
                    </div>

                    {/* Default Playbook Skills */}
                    <div className="space-y-2">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                        Kỹ năng chuẩn (Playbook)
                      </div>
                      {defaultSkills.length === 0 ? (
                        <div className="rounded-xl bg-[#FAFBFD] p-4 text-xs text-slate-400">
                          Không có kỹ năng mặc định.
                        </div>
                      ) : (
                        defaultSkills.map((sk) => {
                          const tier = TIER_META[sk.tier] || TIER_META.standard;
                          return (
                            <div
                              key={sk.id}
                              className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200/70 bg-white p-3.5"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-mono text-[11px] font-semibold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md">
                                    {sk.ref || 'PLAYBOOK'}
                                  </span>
                                  <span className="text-xs font-semibold text-slate-800">{sk.name}</span>
                                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500">
                                    v{sk.version || 1}
                                  </span>
                                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${tier.cls}`}>
                                    {tier.label}
                                  </span>
                                </div>
                                <p className="mt-1 text-xs text-slate-500 leading-relaxed">{sk.desc}</p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleDuplicateSkill(sk)}
                                  className="inline-flex items-center gap-1 rounded-xl bg-[#F2F6FB] px-2.5 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-[#E0EEFF] hover:text-[#2563EB] cursor-pointer"
                                >
                                  <Copy className="w-3 h-3" />
                                  Nhân bản để sửa
                                </button>
                                <ToggleSwitch
                                  checked={sk.enabled !== false}
                                  disabled={busy}
                                  onChange={() => handleToggleSkill(sk.id)}
                                />
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Custom Skills */}
                    <div className="space-y-2">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                        Kỹ năng tùy chỉnh ({customSkills.length})
                      </div>
                      {customSkills.length === 0 ? (
                        <div className="rounded-xl bg-[#FAFBFD] border border-slate-100 p-4 text-center text-xs text-slate-400">
                          Chưa có kỹ năng tự tạo. Bấm &ldquo;+ Thêm kỹ năng&rdquo; hoặc nhân bản từ Playbook.
                        </div>
                      ) : (
                        customSkills.map((sk) => {
                          const tier = TIER_META[sk.tier] || TIER_META.standard;
                          return (
                            <div
                              key={sk.id}
                              className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200/70 bg-white p-3.5"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-mono text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                                    {sk.ref || 'CUSTOM'}
                                  </span>
                                  <span className="text-xs font-semibold text-slate-800">{sk.name}</span>
                                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${tier.cls}`}>
                                    {tier.label}
                                  </span>
                                </div>
                                <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                                  {sk.desc || sk.body}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => openEditSkillModal(sk)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-[#2563EB] hover:bg-[#E0EEFF] cursor-pointer"
                                  title="Sửa kỹ năng"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleDeleteSkill(sk.id)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                  title="Xóa kỹ năng"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                                <ToggleSwitch
                                  checked={sk.enabled !== false}
                                  disabled={busy}
                                  onChange={() => handleToggleSkill(sk.id)}
                                />
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ==================== PANE 3: TECH & MODEL ROUTING ==================== */}
            {activePane === 'tech' && (
              <div className="space-y-6">
                {/* Primary & Fallback Model Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-slate-200/70 bg-[#F2F6FB] p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-[#2563EB]">
                        Model chính
                      </div>
                      <div className="mt-1 text-sm font-semibold text-slate-800 truncate">
                        {role.primaryModel?.model || 'Chưa chọn'}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {primaryProvider?.name || (role.primaryModel?.providerId || 'Chọn từ danh sách bên dưới')}
                      </div>
                    </div>
                    {role.primaryModel && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handlePickModel('primary', null, null)}
                        className="shrink-0 rounded-xl bg-white border border-slate-200/70 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-rose-600 cursor-pointer"
                      >
                        Bỏ
                      </button>
                    )}
                  </div>

                  <div className="rounded-2xl border border-slate-200/70 bg-[#FAFBFD] p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Model dự phòng
                      </div>
                      <div className="mt-1 text-sm font-semibold text-slate-800 truncate">
                        {role.fallbackModel?.model || 'Chưa chọn'}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {fallbackProvider?.name || (role.fallbackModel?.providerId || 'Tự động chuyển khi model chính lỗi')}
                      </div>
                    </div>
                    {role.fallbackModel && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handlePickModel('fallback', null, null)}
                        className="shrink-0 rounded-xl bg-white border border-slate-200/70 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-rose-600 cursor-pointer"
                      >
                        Bỏ
                      </button>
                    )}
                  </div>
                </div>

                {/* Available Models grouped by Active Provider */}
                <div className="space-y-3">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-xs font-semibold text-slate-700">Model khả dụng theo tài khoản AI</h3>
                    <InfoTip text="Hiển thị các model đang bật từ những tài khoản nhà cung cấp AI đang hoạt động trong tab Tích hợp AI." />
                  </div>

                  {(aiProviders || []).filter((p) => p.enabled !== false).length === 0 ? (
                    <div className="rounded-2xl bg-[#FAFBFD] border border-slate-100 p-5 text-center text-xs text-slate-400">
                      Chưa có tài khoản AI nào đang bật. Hãy thêm hoặc bật tài khoản ở tab Tích hợp AI.
                    </div>
                  ) : (
                    (aiProviders || [])
                      .filter((p) => p.enabled !== false)
                      .map((prov) => {
                        const enabledModels = (prov.models || []).filter((m) => m.enabled !== false);
                        return (
                          <div
                            key={prov.id}
                            className="rounded-2xl border border-slate-200/70 bg-white overflow-hidden"
                          >
                            <div className="px-4 py-2.5 bg-[#FAFBFD] border-b border-slate-100 flex items-center justify-between">
                              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                                <span>{prov.name}</span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                    prov.hasKey
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-amber-50 text-amber-700'
                                  }`}
                                >
                                  {prov.hasKey ? 'Đã có khóa' : 'Chưa có khóa'}
                                </span>
                              </div>
                              <span className="text-[11px] text-slate-400">
                                {enabledModels.length} model đang bật
                              </span>
                            </div>
                            <div className="divide-y divide-slate-100">
                              {enabledModels.length === 0 ? (
                                <div className="px-4 py-3 text-xs text-slate-400">
                                  Chưa bật model nào cho tài khoản này.
                                </div>
                              ) : (
                                enabledModels.map((m) => {
                                  const isPrimary =
                                    role.primaryModel?.providerId === prov.id &&
                                    role.primaryModel?.model === m.id;
                                  const isFallback =
                                    role.fallbackModel?.providerId === prov.id &&
                                    role.fallbackModel?.model === m.id;
                                  const tier = TIER_META[m.tier] || TIER_META.standard;
                                  return (
                                    <div
                                      key={m.id}
                                      className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 hover:bg-[#F7F9FC]"
                                    >
                                      <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                          <span className="text-xs font-semibold text-slate-800">
                                            {m.name}
                                          </span>
                                          <span
                                            className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${tier.cls}`}
                                          >
                                            {tier.label}
                                          </span>
                                          {m.context && (
                                            <span className="text-[11px] text-slate-400">
                                              {m.context}
                                            </span>
                                          )}
                                        </div>
                                        <div className="font-mono text-[11px] text-slate-400 mt-0.5">
                                          {m.id}
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          disabled={busy || isPrimary}
                                          onClick={() => handlePickModel('primary', prov.id, m.id)}
                                          className={`rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition cursor-pointer ${
                                            isPrimary
                                              ? 'bg-[#2563EB] text-white'
                                              : 'bg-[#E0EEFF] text-[#2563EB] hover:bg-blue-100'
                                          }`}
                                        >
                                          {isPrimary ? 'Đang là chính' : 'Chọn chính'}
                                        </button>
                                        <button
                                          type="button"
                                          disabled={busy || isFallback}
                                          onClick={() => handlePickModel('fallback', prov.id, m.id)}
                                          className={`rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition cursor-pointer ${
                                            isFallback
                                              ? 'bg-slate-700 text-white'
                                              : 'border border-slate-200/70 bg-white text-slate-600 hover:bg-slate-50'
                                          }`}
                                        >
                                          {isFallback ? 'Đang dự phòng' : 'Dự phòng'}
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        );
                      })
                  )}
                </div>

                {/* System Action Tools (24-Tool Agentic Execution System) */}
                <div className="rounded-2xl border border-slate-200/70 bg-white overflow-hidden">
                  <div className="px-4 py-3 bg-[#FAFBFD] border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-xl bg-[#E0EEFF] text-[#2563EB] flex items-center justify-center shrink-0">
                        <Wrench className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-xs font-semibold text-slate-800">
                          Bộ công cụ thao tác hệ thống ({enabledToolsCount}/{roleTools.length} đang bật)
                        </h3>
                        <InfoTip text="Bật hoặc tắt từng công cụ hệ thống mà nhân sự AI này được phép đề xuất hoặc thực thi trực tiếp lên dữ liệu dự án." />
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        enabledToolsCount > 0
                          ? 'bg-[#E0EEFF] text-[#2563EB]'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {enabledToolsCount}/{roleTools.length} đang bật
                    </span>
                  </div>

                  {roleTools.length === 0 ? (
                    <div className="px-4 py-5 text-center text-xs text-slate-400">
                      Vai trò này chưa được gán công cụ thao tác hệ thống nào.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {roleTools.map((tool) => {
                        const isEnabled = !disabledToolSet.has(tool.id);
                        return (
                          <div
                            key={tool.id}
                            className={`px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                              isEnabled ? 'hover:bg-[#F7F9FC]' : 'bg-[#FAFBFD]/70'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`text-xs font-semibold ${
                                    isEnabled ? 'text-slate-800' : 'text-slate-400'
                                  }`}
                                >
                                  {tool.name}
                                </span>
                                <span
                                  className={`font-mono text-[10.5px] px-2 py-0.5 rounded-md ${
                                    isEnabled
                                      ? 'bg-[#F2F6FB] text-[#2563EB]'
                                      : 'bg-slate-100 text-slate-400'
                                  }`}
                                >
                                  {tool.id}
                                </span>
                              </div>
                              {tool.desc && (
                                <p
                                  className={`mt-1 text-[11.5px] leading-relaxed ${
                                    isEnabled ? 'text-slate-500' : 'text-slate-400'
                                  }`}
                                >
                                  {tool.desc}
                                </p>
                              )}
                            </div>
                            <ToggleSwitch
                              checked={isEnabled}
                              disabled={busy}
                              onChange={() => handleToggleTool(tool)}
                              label={isEnabled ? `Tắt công cụ ${tool.name}` : `Bật công cụ ${tool.name}`}
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Rubric & Guardrails */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Rubric */}
                  <div className="rounded-2xl border border-slate-200/70 bg-white p-4 space-y-3">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <h4 className="text-xs font-semibold text-slate-800">
                        Tiêu chí chất lượng (Rubric)
                      </h4>
                    </div>
                    <div className="space-y-1.5">
                      {(role.rubric || []).map((item, idx) => (
                        <div
                          key={idx}
                          className="flex items-start justify-between gap-2 rounded-xl bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700"
                        >
                          <span className="leading-relaxed">{item}</span>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleRemoveRubric(idx)}
                            className="text-slate-400 hover:text-rose-600 shrink-0 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                    <form onSubmit={handleAddRubric} className="flex gap-1.5">
                      <input
                        value={newRubric}
                        onChange={(e) => setNewRubric(e.target.value)}
                        placeholder="Thêm tiêu chí đánh giá..."
                        className="flex-1 rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-1.5 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={busy || !newRubric.trim()}
                        className="rounded-xl bg-[#E0EEFF] px-3 py-1.5 text-xs font-medium text-[#2563EB] hover:bg-blue-100 disabled:opacity-50 cursor-pointer"
                      >
                        Thêm
                      </button>
                    </form>
                  </div>

                  {/* Guardrails */}
                  <div className="rounded-2xl border border-slate-200/70 bg-white p-4 space-y-3">
                    <div className="flex items-center gap-1.5">
                      <Shield className="w-4 h-4 text-amber-600" />
                      <h4 className="text-xs font-semibold text-slate-800">
                        Rào chắn an toàn (Guardrails)
                      </h4>
                    </div>
                    <div className="space-y-1.5">
                      {(role.guardrails || []).map((item, idx) => (
                        <div
                          key={idx}
                          className="flex items-start justify-between gap-2 rounded-xl bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700"
                        >
                          <span className="leading-relaxed">{item}</span>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleRemoveGuardrail(idx)}
                            className="text-slate-400 hover:text-rose-600 shrink-0 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                    <form onSubmit={handleAddGuardrail} className="flex gap-1.5">
                      <input
                        value={newGuardrail}
                        onChange={(e) => setNewGuardrail(e.target.value)}
                        placeholder="Thêm rào chắn không được vi phạm..."
                        className="flex-1 rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-1.5 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={busy || !newGuardrail.trim()}
                        className="rounded-xl bg-[#E0EEFF] px-3 py-1.5 text-xs font-medium text-[#2563EB] hover:bg-blue-100 disabled:opacity-50 cursor-pointer"
                      >
                        Thêm
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            )}

            {/* ==================== PANE 4: PIPELINE ==================== */}
            {activePane === 'pipeline' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-xs font-semibold text-slate-800">
                      Luồng vận hành 6 chặng QLDA
                    </h3>
                    <InfoTip text="Các chặng được tô sáng là vị trí vai trò này tham gia trực tiếp trong quy trình dự án. Bấm vào từng chặng để bật/tắt phạm vi phụ trách." />
                  </div>
                  <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-medium text-sky-700">
                    Phụ trách {(role.pipelineStages || []).length} / 6 chặng
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {QLDA_PIPELINE_STAGES.map((stage) => {
                    const owned = (role.pipelineStages || []).includes(stage.id);
                    return (
                      <button
                        key={stage.id}
                        type="button"
                        disabled={busy}
                        onClick={() => handleTogglePipelineStage(stage.id)}
                        className={`text-left rounded-2xl border p-4 transition cursor-pointer ${
                          owned
                            ? 'border-slate-200/70 bg-[#E0EEFF]/55'
                            : 'border-slate-200/70 bg-white hover:bg-[#FAFBFD]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex h-6 w-6 items-center justify-center rounded-lg text-[11px] font-semibold ${
                                owned
                                  ? 'bg-[#2563EB] text-white'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {stage.short}
                            </span>
                            <span className="text-xs font-semibold text-slate-800">
                              {stage.id}
                            </span>
                          </div>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                              owned
                                ? 'bg-sky-100 text-[#2563EB]'
                                : 'bg-slate-100 text-slate-400'
                            }`}
                          >
                            {owned ? 'Đang phụ trách' : 'Không tham gia'}
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-slate-500 leading-relaxed">{stage.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ==================== PANE 5: ACTIVITY ==================== */}
            {activePane === 'activity' && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-2xl border border-slate-200/70 bg-[#FAFBFD] p-4">
                    <div className="text-[11px] text-slate-500">Tổng lượt gọi</div>
                    <div className="mt-1 text-lg font-semibold text-slate-800 tabular-nums">
                      {usageStats.total}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200/70 bg-[#FAFBFD] p-4">
                    <div className="text-[11px] text-slate-500">Tổng Token</div>
                    <div className="mt-1 text-lg font-semibold text-slate-800 tabular-nums">
                      {usageStats.tokens.toLocaleString('vi-VN')}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200/70 bg-[#FAFBFD] p-4">
                    <div className="text-[11px] text-slate-500">Tổng chi phí</div>
                    <div className="mt-1 text-lg font-semibold text-[#2563EB] tabular-nums">
                      {formatVnd(usageStats.costVnd)}
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200/70 bg-white overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 bg-[#FAFBFD] text-xs font-semibold text-slate-700">
                    Lịch sử phiên chạy gần đây
                  </div>
                  {roleUsage.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">
                      Chưa ghi nhận lượt gọi AI nào cho vai trò này.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {roleUsage.map((u) => {
                        const tokens = (Number(u.tokensIn) || 0) + (Number(u.tokensOut) || 0);
                        return (
                          <div
                            key={u.id}
                            className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs hover:bg-[#F7F9FC]"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-slate-800 truncate">
                                  {u.action || u.label || 'Xử lý yêu cầu AI'}
                                </span>
                                {u.projectCode && (
                                  <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700">
                                    {u.projectCode}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400 mt-0.5">
                                {u.at} · <span className="font-mono">{u.model}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 shrink-0 tabular-nums">
                              <span className="text-[11px] text-slate-500">
                                {tokens.toLocaleString('vi-VN')} tok
                              </span>
                              <span className="font-semibold text-slate-700">
                                {formatVnd(u.costVnd)}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                  u.ok !== false
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-rose-50 text-rose-700'
                                }`}
                              >
                                {u.ok !== false ? (
                                  <>
                                    <CheckCircle2 className="w-3 h-3" /> Đạt
                                  </>
                                ) : (
                                  <>
                                    <XCircle className="w-3 h-3" /> Lỗi
                                  </>
                                )}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Floating Modal: Add Reference Document */}
      {docModalOpen && (
        <div
          className="fixed inset-0 z-[60] bg-slate-900/35 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setDocModalOpen(false)}
        >
          <form
            onSubmit={handleSaveDoc}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-slate-200/70 bg-white shadow-xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-100 bg-[#FAFBFD] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-800">Thêm tài liệu tham khảo</h3>
              <button
                type="button"
                onClick={() => setDocModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-slate-500">Tiêu đề tài liệu</label>
                <input
                  ref={docFileInputRef}
                  type="file"
                  accept=".md,.txt"
                  onChange={handleLoadDocFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => docFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#F2F6FB] px-2.5 py-1 text-[11px] font-medium text-[#2563EB] hover:bg-[#E0EEFF] cursor-pointer"
                >
                  <Upload className="w-3 h-3" /> Nạp từ .md / .txt
                </button>
              </div>
              <input
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                placeholder="VD: Tiêu chuẩn phân loại lỗi UAT 5 nhãn"
                className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                autoFocus
              />
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">
                  Nội dung tài liệu
                </label>
                <textarea
                  rows={6}
                  value={docBody}
                  onChange={(e) => setDocBody(e.target.value)}
                  placeholder="Dán nội dung hướng dẫn, checklist hoặc nạp từ tệp..."
                  className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 leading-relaxed focus:border-sky-300 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-slate-100 bg-[#FAFBFD] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDocModalOpen(false)}
                className="rounded-xl border border-slate-200/70 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white cursor-pointer"
              >
                Lưu tài liệu
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Floating Modal: Add / Edit Custom Skill */}
      {skillModalOpen && (
        <div
          className="fixed inset-0 z-[60] bg-slate-900/35 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSkillModalOpen(false)}
        >
          <form
            onSubmit={handleSaveSkill}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-slate-200/70 bg-white shadow-xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-100 bg-[#FAFBFD] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-800">
                {editingSkill ? 'Chỉnh sửa kỹ năng' : 'Thêm kỹ năng mới'}
              </h3>
              <button
                type="button"
                onClick={() => setSkillModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Tên kỹ năng</label>
                <input
                  value={skillName}
                  onChange={(e) => setSkillName(e.target.value)}
                  placeholder="VD: Kiểm tra rủi ro bảo mật API"
                  className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                  autoFocus
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Mức độ xử lý</label>
                  <select
                    value={skillTier}
                    onChange={(e) => setSkillTier(e.target.value)}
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
                    value={skillStatus}
                    onChange={(e) => setSkillStatus(e.target.value)}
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
                  value={skillDesc}
                  onChange={(e) => setSkillDesc(e.target.value)}
                  placeholder="Tóm tắt 1 dòng tác dụng của kỹ năng..."
                  className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 text-xs text-slate-700 focus:border-sky-300 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">
                  Nội dung hướng dẫn (Markdown)
                </label>
                <textarea
                  rows={5}
                  value={skillBody}
                  onChange={(e) => setSkillBody(e.target.value)}
                  placeholder="Các bước thực hiện chi tiết khi kích hoạt kỹ năng này..."
                  className="w-full rounded-xl border border-slate-200/70 bg-[#FAFBFD] px-3 py-2 font-mono text-xs text-slate-700 leading-relaxed focus:border-sky-300 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-slate-100 bg-[#FAFBFD] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSkillModalOpen(false)}
                className="rounded-xl border border-slate-200/70 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white cursor-pointer"
              >
                {editingSkill ? 'Cập nhật' : 'Tạo kỹ năng'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
