export function parseFlexibleDate(value) {
  if (!value) return null;
  const s = String(value).trim();
  let match = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  match = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (match) return new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1]));
  return null;
}

export function formatViDate(value) {
  const date = parseFlexibleDate(value);
  if (!date) return value ? String(value) : '—';
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function daysPastDeadline(value) {
  const deadline = parseFlexibleDate(value);
  if (!deadline) return 0;
  const diff = startOfToday().getTime() - deadline.getTime();
  if (diff <= 0) return 0;
  return Math.round(diff / 86400000);
}

export function projectIsClosed(project) {
  if (!project) return false;
  if (project.signedOff) return true;
  return /đã bàn giao|đã đóng|hoàn thành/i.test(String(project.status || ''));
}

export function projectIsOverdue(project) {
  if (!project || project.onHold || projectIsClosed(project)) return false;
  return daysPastDeadline(project.deadline) > 0;
}

export function taskIsOverdue(item) {
  if (!item || item.status === 'done') return false;
  return daysPastDeadline(item.end) > 0;
}

export function v1SignoffReady(project) {
  const scope = Array.isArray(project?.scope) ? project.scope : [];
  const v1 = scope.filter((feature) => {
    const ver = String(feature?.ver || '').trim().toLowerCase();
    return ver === 'v1' || ver === 'v1.0';
  });
  if (!v1.length) return false;
  return v1.every((feature) => {
    const uat = String(feature?.uat || '').trim().toLowerCase();
    return ((uat.includes('đạt') && !uat.includes('chưa')) || uat === 'passed' || uat === 'pass');
  });
}

export function intakeIsClarifying(req) {
  return /làm rõ/i.test(String(req?.status || ''));
}

export function intakeNeedsDecision(req) {
  if (req?.createdProjectCode) return false;
  if (intakeIsClarifying(req)) return false;
  const status = String(req?.status || '');
  if (/chấp nhận|backlog|từ chối|đã duyệt/i.test(status)) return false;
  if (typeof req?.pending === 'boolean') return req.pending;
  return true;
}
