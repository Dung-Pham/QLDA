import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { calcProjectProgress } from './ProjectCoreTabs';
import { InfoTip } from './ContextualComment';
import {
  daysPastDeadline,
  formatViDate,
  intakeNeedsDecision,
  projectIsOverdue,
  taskIsOverdue,
  v1SignoffReady,
} from '../dates';

const CARD_CLS =
  'bg-white border border-slate-200/70 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.03)]';

function formatTimeNow() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())} • ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

function isIntakePending(req) {
  return intakeNeedsDecision(req);
}

function computeProjectHealth(project) {
  const items = Array.isArray(project?.items) ? project.items : [];
  const total = items.length;
  const progress = calcProjectProgress(project);

  const doneCount = items.filter((i) => i.status === 'done').length;
  const activeCount = items.filter((i) => i.status === 'doing' || i.status === 'review').length;
  const waitingCount = items.filter((i) => i.status === 'waiting').length;
  const blockedCount = items.filter((i) => i.status === 'blocked').length;
  const lateCount = items.filter((i) => i.late === true || taskIsOverdue(i)).length;
  const overdueDays = projectIsOverdue(project) ? daysPastDeadline(project.deadline) : 0;

  const slaPenalty =
    project?.waitingClass === 'b-red' ? 12 : project?.waitingClass === 'b-amber' ? 6 : 0;

  let score = total > 0 ? Math.round(progress) : 50;
  score -= blockedCount * 14 + waitingCount * 8 + lateCount * 8 + slaPenalty;
  if (overdueDays > 0) score -= Math.min(40, 18 + Math.floor(overdueDays / 30));

  if (project?.onHold) {
    score = Math.min(score - 12, 54);
  }

  score = Math.max(15, Math.min(100, score));

  let statusLabel = 'Tốt';
  let statusKey = 'good';
  let badgeCls = 'bg-emerald-50 text-emerald-700';
  let barCls = 'bg-emerald-400';

  if (overdueDays > 0 || score < 58) {
    statusLabel = overdueDays > 0 ? `Trễ ${overdueDays} ngày` : 'Nguy cơ trễ';
    statusKey = 'risk';
    badgeCls = 'bg-rose-50 text-rose-700';
    barCls = 'bg-rose-400';
  } else if (score < 78 || project?.onHold) {
    statusLabel = 'Cần chú ý';
    statusKey = 'warn';
    badgeCls = 'bg-amber-50 text-amber-700';
    barCls = 'bg-amber-400';
  }

  return {
    project,
    score,
    progress,
    total,
    doneCount,
    activeCount,
    waitingCount,
    blockedCount,
    lateCount,
    overdueDays,
    statusLabel,
    statusKey,
    badgeCls,
    barCls,
  };
}

function normalizeAssigneeName(raw) {
  return String(raw || 'Chưa phân công').replace(/\s*\([^)]*\)\s*$/, '').trim() || 'Chưa phân công';
}

export default function AiDailyPulse({
  projects = [],
  intakeRequests = [],
  currentUser,
  onOpenProject,
  onOpenIntake,
  onToast,
}) {
  const [lastScannedAt, setLastScannedAt] = useState(() => formatTimeNow());
  const [isScanning, setIsScanning] = useState(false);

  const projectMetrics = useMemo(() => {
    return (projects || [])
      .map(computeProjectHealth)
      .sort((a, b) => a.score - b.score);
  }, [projects]);

  const portfolioHealth = useMemo(() => {
    if (!projectMetrics.length) return 100;
    const sum = projectMetrics.reduce((acc, m) => acc + m.score, 0);
    return Math.round(sum / projectMetrics.length);
  }, [projectMetrics]);

  const onTrackCount = useMemo(
    () => projectMetrics.filter((m) => m.statusKey === 'good').length,
    [projectMetrics]
  );

  const atRiskCount = useMemo(
    () => projectMetrics.filter((m) => m.statusKey !== 'good').length,
    [projectMetrics]
  );

  const teamPerformance = useMemo(() => {
    const map = new Map();
    (projects || []).forEach((p) => {
      (p.items || []).forEach((item) => {
        const name = normalizeAssigneeName(item.assignee);
        if (!map.has(name)) {
          map.set(name, {
            assignee: name,
            total: 0,
            done: 0,
            active: 0,
            blockedOrWaiting: 0,
            backlog: 0,
            projects: new Set(),
          });
        }
        const entry = map.get(name);
        entry.total += 1;
        entry.projects.add(p.code);
        if (item.status === 'done') {
          entry.done += 1;
        } else if (item.status === 'doing' || item.status === 'review') {
          entry.active += 1;
        } else if (item.status === 'waiting' || item.status === 'blocked') {
          entry.blockedOrWaiting += 1;
        } else {
          entry.backlog += 1;
        }
      });
    });

    return Array.from(map.values())
      .map((row) => ({
        ...row,
        projectCount: row.projects.size,
        completionRate: row.total > 0 ? Math.round((row.done / row.total) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total || b.completionRate - a.completionRate);
  }, [projects]);

  const pendingIntake = useMemo(
    () => (intakeRequests || []).filter(isIntakePending),
    [intakeRequests]
  );

  const dailyInsights = useMemo(() => {
    const insights = [];
    const usedProjectCodes = new Set();

    // 1. Highest-priority bottlenecked / blocked / waiting / on-hold project
    const bottleneckProj = projectMetrics.find(
      (m) => m.blockedCount > 0 || m.waitingCount > 0 || m.project.onHold || m.statusKey === 'risk'
    );
    if (bottleneckProj) {
      usedProjectCodes.add(bottleneckProj.project.code);
      const p = bottleneckProj.project;
      const issueParts = [];
      if (bottleneckProj.blockedCount > 0) issueParts.push(`${bottleneckProj.blockedCount} việc bị chặn`);
      if (bottleneckProj.waitingCount > 0) issueParts.push(`${bottleneckProj.waitingCount} việc chờ phản hồi`);
      if (p.onHold) issueParts.push('đang tạm dừng');
      const issueText = issueParts.length ? issueParts.join(', ') : p.waiting || 'có rủi ro tiến độ';

      insights.push({
        id: 'insight-bottleneck',
        priority: 'Ưu tiên cao',
        badgeCls: 'bg-rose-50 text-rose-700',
        title: `Tháo gỡ điểm nghẽn tại ${p.code} (${p.name})`,
        detail: `Điểm sức khỏe hiện ở mức ${bottleneckProj.score}/100 do ${issueText}. Đề xuất trao đổi nhanh giữa ${p.techLead || 'Tech Lead'} và ${p.deptLead || 'Phòng ban'} trong hôm nay để mở khóa luồng công việc.`,
        projectCode: p.code,
        ctaLabel: `Vào ${p.code}`,
      });
    }

    // 2. Project nearing V1 UAT / Sign-off
    const signoffReady = projectMetrics.find(
      (m) =>
        !usedProjectCodes.has(m.project.code) &&
        !m.project.onHold &&
        v1SignoffReady(m.project) &&
        !m.project.signedOff
    );
    const signoffBlocked = projectMetrics.find(
      (m) => !usedProjectCodes.has(m.project.code) && !m.project.onHold && !v1SignoffReady(m.project) && m.progress >= 40
    );
    if (signoffReady) {
      usedProjectCodes.add(signoffReady.project.code);
      const p = signoffReady.project;
      insights.push({
        id: 'insight-signoff',
        priority: 'Đủ điều kiện ký V1',
        badgeCls: 'bg-emerald-50 text-emerald-700',
        title: `${p.code} đã đủ tiêu chí AC của V1`,
        detail: `${p.name} có thể mở cổng ký. Hạn V1: ${formatViDate(p.deadline)}.`,
        projectCode: p.code,
        ctaLabel: `Mở ${p.code}`,
      });
    } else if (signoffBlocked) {
      usedProjectCodes.add(signoffBlocked.project.code);
      const p = signoffBlocked.project;
      const lateText = signoffBlocked.overdueDays
        ? ` Đã trễ ${signoffBlocked.overdueDays} ngày so với hạn ${formatViDate(p.deadline)}.`
        : '';
      insights.push({
        id: 'insight-signoff-blocked',
        priority: 'Chưa được ký V1',
        badgeCls: 'bg-amber-50 text-amber-700',
        title: `${p.code} chưa đủ tiêu chí để nghiệm thu`,
        detail: `${p.name} mới xong ${signoffBlocked.progress}% đầu việc.${lateText} Không gọi đây là sẵn sàng chốt.`,
        projectCode: p.code,
        ctaLabel: `Mở ${p.code}`,
      });
    }

    // 3. Pending intake requests OR workload rebalancing
    if (pendingIntake.length > 0) {
      const topReq = pendingIntake[0];
      insights.push({
        id: 'insight-intake',
        priority: 'Tiếp nhận mới',
        badgeCls: 'bg-amber-50 text-amber-700',
        rightBadge: 'Tiếp nhận',
        actionType: 'intake',
        title: `Thẩm định ${pendingIntake.length} yêu cầu mới đang chờ duyệt`,
        detail: `Yêu cầu gần nhất "${topReq.title}" từ ${topReq.dept} đang chờ phản hồi. Cần đánh giá phạm vi & phân loại mô hình (Nhanh / Chuẩn) để không trễ SLA tiếp nhận.`,
        projectCode: null,
        ctaLabel: 'Mở Tiếp nhận',
      });
    } else {
      const overloadedMember = teamPerformance.find((t) => t.blockedOrWaiting > 0 || t.active >= 3);
      const targetProj =
        projectMetrics.find((m) => !usedProjectCodes.has(m.project.code)) || projectMetrics[0];
      if (overloadedMember && targetProj) {
        usedProjectCodes.add(targetProj.project.code);
        insights.push({
          id: 'insight-workload',
          priority: 'Cân bằng nguồn lực',
          badgeCls: 'bg-sky-50 text-sky-700',
          title: `Hỗ trợ giảm tải cho ${overloadedMember.assignee}`,
          detail: `${overloadedMember.assignee} đang phụ trách ${overloadedMember.total} đầu việc (${overloadedMember.active} đang xử lý, ${overloadedMember.blockedOrWaiting} chờ/chặn). Đề xuất rà soát ưu tiên trong buổi Daily Standup.`,
          projectCode: targetProj.project.code,
          ctaLabel: `Vào ${targetProj.project.code}`,
        });
      }
    }

    // Ensure up to 3 helpful insights even when portfolio is very clean
    if (insights.length < 3) {
      const remaining = projectMetrics.filter((m) => !usedProjectCodes.has(m.project.code));
      for (const m of remaining) {
        if (insights.length >= 3) break;
        usedProjectCodes.add(m.project.code);
        insights.push({
          id: `insight-track-${m.project.code}`,
          priority: 'Duy trì nhịp độ',
          badgeCls: 'bg-sky-50 text-sky-700',
          title: `Theo dõi tiến độ ổn định tại ${m.project.code} (${m.project.name})`,
          detail: `Dự án đang đạt ${m.progress}% tiến độ với điểm sức khỏe ${m.score}/100. Duy trì cập nhật trạng thái cuối ngày để giữ vững cam kết hạn V1 (${m.project.deadline || 'theo kế hoạch'}).`,
          projectCode: m.project.code,
          ctaLabel: `Vào ${m.project.code}`,
        });
      }
    }

    if (!insights.length) {
      insights.push({
        id: 'insight-empty',
        priority: 'Trạng thái ổn định',
        badgeCls: 'bg-emerald-50 text-emerald-700',
        title: 'Chưa ghi nhận điểm nghẽn nào trong phạm vi quản lý',
        detail: 'Trong phạm vi đang xem không có điểm nghẽn mới. Bấm Làm mới số liệu khi dữ liệu thay đổi.',
        projectCode: null,
        ctaLabel: null,
      });
    }

    return insights.slice(0, 3);
  }, [projectMetrics, pendingIntake, teamPerformance]);

  const handleRunDailyScan = () => {
    setIsScanning(true);
    setTimeout(() => {
      const now = formatTimeNow();
      setLastScannedAt(now);
      setIsScanning(false);
      onToast?.(
        `Đã tính lại từ dữ liệu trên màn hình: ${portfolioHealth}/100 • ${onTrackCount} trong hạn, ${atRiskCount} cần chú ý. Không gọi mô hình AI.`
      );
    }, 260);
  };

  const handleDownloadDigest = () => {
    const todayStr = new Date().toLocaleDateString('vi-VN');
    const isoDate = new Date().toISOString().slice(0, 10);
    const filename = `Ban-tin-AI-Hang-ngay-${isoDate}.md`;

    const lines = [
      `# BẢN TIN AI ĐÁNH GIÁ HIỆU SUẤT & TIẾN ĐỘ HẰNG NGÀY`,
      `- **Ngày báo cáo:** ${todayStr}`,
      `- **Thời điểm quét:** ${lastScannedAt}`,
      `- **Người xuất:** ${currentUser?.name || 'Quản trị viên'} (${currentUser?.roleLabel || 'QLDA'})`,
      `- **Điểm sức khỏe danh mục (Portfolio Health):** **${portfolioHealth}/100**`,
      `- **Tổng quan:** ${onTrackCount} dự án đúng tiến độ (Tốt) | ${atRiskCount} dự án cần chú ý / nguy cơ trễ | ${pendingIntake.length} yêu cầu chờ thẩm định`,
      ``,
      `## 1. Điểm Sức khỏe & Tiến độ từng Dự án`,
      `| Mã | Dự án | Phòng ban | Tiến độ | Điểm sức khỏe | Đánh giá | Chờ / Chặn |`,
      `|---|---|---|---|---|---|---|`,
      ...projectMetrics.map(
        (m) =>
          `| ${m.project.code} | ${m.project.name} | ${m.project.dept} | ${m.progress}% | ${m.score}/100 | ${m.statusLabel} | ${
            m.waitingCount + m.blockedCount
          } |`
      ),
      ``,
      `## 2. Hiệu suất Nhân sự hằng ngày`,
      `| Nhân sự | Tổng đầu việc | Hoàn thành | Đang làm / Review | Chờ / Chặn | Cần làm | Tỷ lệ hoàn thành |`,
      `|---|---|---|---|---|---|---|`,
      ...teamPerformance.map(
        (t) =>
          `| ${t.assignee} | ${t.total} | ${t.done} | ${t.active} | ${t.blockedOrWaiting} | ${t.backlog} | ${t.completionRate}% |`
      ),
      ``,
      `## 3. Khuyến nghị Hành động Hôm nay của AI`,
      ...dailyInsights.map(
        (ins, idx) => `${idx + 1}. **[${ins.priority}] ${ins.title}** — ${ins.detail}`
      ),
      ``,
      `---`,
      `_Tự động tổng hợp bởi AI Daily Pulse Monitor — Hệ thống QLDA._`,
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onToast?.(`Đã tải xuống ${filename}`);
  };

  const healthColorCls =
    portfolioHealth >= 78
      ? 'text-emerald-600'
      : portfolioHealth >= 58
      ? 'text-amber-600'
      : 'text-rose-600';

  const healthBadgeCls =
    portfolioHealth >= 78
      ? 'bg-emerald-50 text-emerald-700'
      : portfolioHealth >= 58
      ? 'bg-amber-50 text-amber-700'
      : 'bg-rose-50 text-rose-700';

  const healthStatusText =
    portfolioHealth >= 78 ? 'Danh mục khỏe mạnh' : portfolioHealth >= 58 ? 'Cần theo sát' : 'Cảnh báo trễ hạn';

  return (
    <div className="space-y-5">
      {/* a) Top AI Pulse Summary Bar */}
      <div className={`${CARD_CLS} p-5`}>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-500">Điểm Sức khỏe Danh mục</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${healthBadgeCls}`}>
                    {healthStatusText}
                  </span>
                </div>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className={`text-2xl font-semibold tracking-tight ${healthColorCls}`}>
                    {portfolioHealth}
                  </span>
                  <span className="text-xs font-medium text-slate-400">/ 100</span>
                  <span className="ml-1 text-[11px] text-slate-400">• Tính lúc {lastScannedAt}</span>
                </div>
              </div>
            </div>

            <div className="hidden h-9 w-px bg-slate-100 sm:block" />

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50/70 px-3 py-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <div>
                  <div className="text-[11px] text-emerald-700/80">Trong hạn</div>
                  <div className="text-sm font-semibold text-emerald-700">{onTrackCount} dự án</div>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-amber-50/70 px-3 py-2">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <div>
                  <div className="text-[11px] text-amber-700/80">Cần chú ý / Rủi ro</div>
                  <div className="text-sm font-semibold text-amber-700">{atRiskCount} dự án</div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isScanning}
              onClick={handleRunDailyScan}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 px-3.5 py-2 text-xs font-medium text-white transition disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isScanning ? 'animate-spin' : ''}`} />
              Làm mới số liệu
            </button>

            <button
              type="button"
              onClick={handleDownloadDigest}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/70 bg-white hover:bg-[#F7FAFE] px-3.5 py-2 text-xs font-medium text-slate-700 transition cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-sky-600" />
              Tải Bản tin Hằng ngày (.md)
            </button>
          </div>
        </div>
      </div>

      {/* d) 3 Khuyến nghị Hành động Hôm nay của AI */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <Sparkles className="h-4 w-4 text-sky-500" />
            <span>3 Khuyến nghị Hành động Hôm nay của AI</span>
            <InfoTip text="Các thẻ này tính từ dữ liệu đang có trên máy: hạn, trạng thái đầu việc và cổng nghiệm thu. Không phải một lượt gọi mô hình AI." />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {dailyInsights.map((ins) => (
            <div
              key={ins.id}
              className={`${CARD_CLS} flex flex-col justify-between p-4 transition hover:bg-[#FCFDFE]`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${ins.badgeCls}`}>
                    {ins.priority}
                  </span>
                  {(ins.rightBadge || ins.projectCode) && (
                    <span className="font-mono text-[11px] font-medium text-slate-400">
                      {ins.rightBadge || ins.projectCode}
                    </span>
                  )}
                </div>
                <h3 className="mt-2.5 text-sm font-semibold text-slate-800 leading-snug">
                  {ins.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{ins.detail}</p>
              </div>

              {(ins.actionType === 'intake' || ins.projectCode) && ins.ctaLabel && (
                <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      ins.actionType === 'intake'
                        ? onOpenIntake?.()
                        : onOpenProject?.(ins.projectCode)
                    }
                    className="inline-flex items-center gap-1 rounded-xl bg-sky-50 hover:bg-sky-100 px-3 py-1.5 text-xs font-medium text-sky-700 transition cursor-pointer"
                  >
                    {ins.ctaLabel}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* b) Điểm Sức khỏe & Tiến độ từng Dự án */}
      <div className={`${CARD_CLS} overflow-hidden`}>
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <TrendingUp className="h-4 w-4 text-sky-500" />
            <span>Điểm Sức khỏe & Tiến độ từng Dự án</span>
            <InfoTip text="Điểm sức khỏe (/100) tổng hợp từ tỷ lệ hoàn thành đầu việc, mức độ chờ phản hồi / bị chặn, cảnh báo SLA và trạng thái tạm dừng." />
          </div>
          <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700">
            {projectMetrics.length} dự án
          </span>
        </div>

        {projectMetrics.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Chưa có dự án nào trong phạm vi hiển thị.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {projectMetrics.map((m) => {
              const p = m.project;
              return (
                <div
                  key={p.code}
                  className="flex flex-col gap-3 px-5 py-4 transition hover:bg-[#F7FAFE] lg:flex-row lg:items-center lg:gap-5"
                >
                  {/* Project identity */}
                  <div className="min-w-0 lg:w-72 shrink-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-xs text-sky-600">{p.code}</span>
                      <span className="truncate text-sm font-medium text-slate-800">{p.name}</span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-400">
                      <span>{p.dept}</span>
                      <span>•</span>
                      <span>Tiến độ: {m.progress}%</span>
                      {m.blockedCount + m.waitingCount > 0 && (
                        <>
                          <span>•</span>
                          <span className="text-amber-600">
                            {m.blockedCount + m.waitingCount} việc chờ/chặn
                          </span>
                        </>
                      )}
                      {p.onHold && (
                        <>
                          <span>•</span>
                          <span className="text-slate-500">Đang tạm dừng</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Horizontal Pastel Health Score Bar */}
                  <div className="flex flex-1 items-center gap-3 min-w-0">
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${m.barCls}`}
                        style={{ width: `${m.score}%` }}
                      />
                    </div>
                    <div className="w-16 shrink-0 text-right text-xs font-semibold text-slate-700 tabular-nums">
                      {m.score}
                      <span className="font-normal text-slate-400">/100</span>
                    </div>
                  </div>

                  {/* Status Badge + Action */}
                  <div className="flex items-center justify-between gap-2.5 lg:w-52 lg:justify-end shrink-0">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${m.badgeCls}`}
                    >
                      {m.statusLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenProject?.(p.code)}
                      className="inline-flex items-center gap-1 rounded-xl bg-sky-50 hover:bg-sky-100 px-3 py-1.5 text-xs font-medium text-sky-700 transition whitespace-nowrap cursor-pointer"
                    >
                      Vào dự án
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* c) Bảng Đánh giá Hiệu suất Nhân sự hằng ngày */}
      <div className={`${CARD_CLS} overflow-hidden`}>
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <Users className="h-4 w-4 text-sky-500" />
            <span>Bảng Đánh giá Hiệu suất Nhân sự hằng ngày</span>
            <InfoTip text="Tổng hợp toàn bộ đầu việc theo người phụ trách trên tất cả các dự án đang hiển thị." />
          </div>
          <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700">
            {teamPerformance.length} nhân sự
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-[#FAFBFD] text-xs font-medium text-slate-500">
              <tr>
                <th className="min-w-[190px] px-4 py-3">Nhân sự</th>
                <th className="w-28 px-3 py-3 text-center whitespace-nowrap">Tổng đầu việc</th>
                <th className="w-24 px-3 py-3 text-center whitespace-nowrap">Hoàn thành</th>
                <th className="w-32 px-3 py-3 text-center whitespace-nowrap">Đang làm / Review</th>
                <th className="w-32 px-3 py-3 text-center whitespace-nowrap">Đang chờ / Chặn</th>
                <th className="w-24 px-3 py-3 text-center whitespace-nowrap">Cần làm</th>
                <th className="min-w-[160px] px-4 py-3 whitespace-nowrap">Tỷ lệ hoàn thành</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {teamPerformance.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-xs text-slate-400">
                    Chưa có dữ liệu đầu việc để thống kê hiệu suất nhân sự.
                  </td>
                </tr>
              ) : (
                teamPerformance.map((row) => {
                  const initials = row.assignee.split(' ').slice(-1)[0]?.charAt(0)?.toUpperCase() || '?';
                  const barColor =
                    row.completionRate >= 70
                      ? 'bg-emerald-400'
                      : row.completionRate >= 40
                      ? 'bg-sky-400'
                      : 'bg-amber-400';

                  return (
                    <tr key={row.assignee} className="transition hover:bg-[#F7FAFE]">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-50 text-xs font-semibold text-sky-700">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate font-medium text-slate-800">{row.assignee}</div>
                            <div className="text-[11px] text-slate-400">
                              Tham gia {row.projectCount} dự án
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3.5 text-center font-semibold text-slate-700 tabular-nums">
                        {row.total}
                      </td>
                      <td className="px-3 py-3.5 text-center">
                        <span className="inline-flex min-w-[28px] justify-center rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 tabular-nums">
                          {row.done}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-center">
                        <span className="inline-flex min-w-[28px] justify-center rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-700 tabular-nums">
                          {row.active}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-center">
                        <span
                          className={`inline-flex min-w-[28px] justify-center rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${
                            row.blockedOrWaiting > 0
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {row.blockedOrWaiting}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-center">
                        <span className="inline-flex min-w-[28px] justify-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
                          {row.backlog}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                              style={{ width: `${row.completionRate}%` }}
                            />
                          </div>
                          <span className="w-10 text-right text-xs font-semibold text-slate-700 tabular-nums">
                            {row.completionRate}%
                          </span>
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
    </div>
  );
}
