import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';
import {
  AI_PROVIDER_PRESETS,
  createSeedState,
  defaultAiConfig,
  defaultAiLimits,
  defaultAiProviders,
  defaultAiRoles,
  defaultAiUsage
} from './seedData.js';
import { AI_TOOL_BY_ID } from '../aiTools.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_ROOT = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(SERVER_ROOT, '.env') });

const STATE_KEY = 'qlda_state';
const SQLITE_PATH = path.join(SERVER_ROOT, 'data', 'qlda.sqlite');

let driver = null; // 'mysql' | 'sqlite'
let dbMode = 'Initializing...';
let mysqlPool = null;
let sqliteDb = null;
let writeQueue = Promise.resolve();

function sanitizeDbName(name) {
  const cleaned = String(name || 'qlda').replace(/[^a-zA-Z0-9_]/g, '');
  return cleaned || 'qlda';
}

async function initMySQL() {
  const host = process.env.DB_HOST || '127.0.0.1';
  const port = Number(process.env.DB_PORT || 3306);
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD ?? '';
  const database = sanitizeDbName(process.env.DB_NAME || 'qlda');

  const bootstrapConn = await mysql.createConnection({
    host,
    port,
    user,
    password,
    connectTimeout: 1500
  });

  try {
    await bootstrapConn.query(
      `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } finally {
    await bootstrapConn.end();
  }

  mysqlPool = mysql.createPool({
    host,
    port,
    user,
    password,
    database,
    waitForConnections: true,
    connectionLimit: 10,
    connectTimeout: 1500
  });

  await mysqlPool.query(`
    CREATE TABLE IF NOT EXISTS qlda_kv_store (
      state_key VARCHAR(64) NOT NULL PRIMARY KEY,
      payload LONGTEXT NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  driver = 'mysql';
  dbMode = 'MySQL 8 Connected';
}

function initSQLite() {
  fs.mkdirSync(path.dirname(SQLITE_PATH), { recursive: true });
  sqliteDb = new DatabaseSync(SQLITE_PATH);
  sqliteDb.exec(`
    CREATE TABLE IF NOT EXISTS qlda_kv_store (
      state_key TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  driver = 'sqlite';
  dbMode = 'SQLite Local (Sẵn sàng MySQL qua .env)';
}

export async function initDatabase() {
  if (driver) return dbMode;

  const requestedDriver = String(process.env.DB_DRIVER || 'auto').toLowerCase();

  if (requestedDriver === 'sqlite') {
    initSQLite();
    await ensureSeeded();
    return dbMode;
  }

  if (requestedDriver === 'mysql' || requestedDriver === 'auto') {
    try {
      await initMySQL();
      await ensureSeeded();
      return dbMode;
    } catch (err) {
      if (requestedDriver === 'mysql') {
        throw new Error(`MySQL connection failed (DB_DRIVER=mysql): ${err.message}`);
      }
      initSQLite();
      await ensureSeeded();
      return dbMode;
    }
  }

  initSQLite();
  await ensureSeeded();
  return dbMode;
}

export function getDbMode() {
  return dbMode;
}

async function readRawPayload() {
  if (!driver) {
    await initDatabase();
  }

  if (driver === 'mysql') {
    const [rows] = await mysqlPool.query(
      'SELECT payload FROM qlda_kv_store WHERE state_key = ? LIMIT 1',
      [STATE_KEY]
    );
    return rows.length > 0 ? rows[0].payload : null;
  }

  const stmt = sqliteDb.prepare('SELECT payload FROM qlda_kv_store WHERE state_key = ? LIMIT 1');
  const row = stmt.get(STATE_KEY);
  return row ? row.payload : null;
}

function normalizeAiConfig(cfg) {
  const defaults = defaultAiConfig();
  if (!cfg || typeof cfg !== 'object') return defaults;
  const allowedProviders = new Set(['auto', 'gemini', 'openai', 'custom', 'local']);
  const rawProvider = String(cfg.provider || defaults.provider).trim().toLowerCase();
  const provider = allowedProviders.has(rawProvider) ? rawProvider : defaults.provider;
  const parsedTemp = Number(cfg.temperature);
  const temperature = Number.isFinite(parsedTemp)
    ? Math.max(0, Math.min(1.5, Math.round(parsedTemp * 100) / 100))
    : defaults.temperature;
  return {
    provider,
    model: String(cfg.model || defaults.model).trim() || defaults.model,
    temperature,
    geminiKey: String(cfg.geminiKey || '').trim(),
    openaiKey: String(cfg.openaiKey || '').trim(),
    customBaseUrl: String(cfg.customBaseUrl || '').trim(),
    customKey: String(cfg.customKey || '').trim()
  };
}

function normalizeProviderModelEntry(m, idx = 0) {
  if (!m || typeof m !== 'object') return null;
  const id = String(m.id || '').trim();
  if (!id) return null;
  const allowedTiers = new Set(['cheap', 'standard', 'reasoning']);
  const tier = allowedTiers.has(String(m.tier || '').toLowerCase())
    ? String(m.tier).toLowerCase()
    : 'standard';
  return {
    id,
    name: String(m.name || id).trim(),
    tier,
    context: String(m.context || '128K').trim(),
    enabled: m.enabled !== false,
    ...(idx >= 0 ? {} : {})
  };
}

function normalizeAiProviders(providers) {
  if (!Array.isArray(providers) || providers.length === 0) {
    return defaultAiProviders();
  }
  const allowedKinds = new Set(['gemini', 'openai', 'anthropic', 'openai_compat']);
  const cleaned = [];
  for (const p of providers) {
    if (!p || typeof p !== 'object') continue;
    const id = String(p.id || '').trim();
    if (!id) continue;
    const presetKey = String(p.preset || p.kind || 'custom').trim().toLowerCase();
    const preset = AI_PROVIDER_PRESETS[presetKey] || AI_PROVIDER_PRESETS.custom;
    const rawKind = String(p.kind || preset.kind || 'openai_compat').trim().toLowerCase();
    const kind = allowedKinds.has(rawKind) ? rawKind : preset.kind;
    const models = Array.isArray(p.models) && p.models.length > 0
      ? p.models.map((m, i) => normalizeProviderModelEntry(m, i)).filter(Boolean)
      : structuredClone(preset.models || []);
    const customModels = Array.isArray(p.customModels)
      ? p.customModels
          .map((cm) => (typeof cm === 'string' ? cm.trim() : String(cm?.id || '').trim()))
          .filter(Boolean)
      : [];
    const monthlyBudgetVnd = Number.isFinite(Number(p.monthlyBudgetVnd))
      ? Math.max(0, Math.round(Number(p.monthlyBudgetVnd)))
      : 2000000;
    const usedMonthVnd = Number.isFinite(Number(p.usedMonthVnd))
      ? Math.max(0, Math.round(Number(p.usedMonthVnd)))
      : 0;

    cleaned.push({
      id,
      name: String(p.name || preset.label || id).trim(),
      preset: AI_PROVIDER_PRESETS[presetKey] ? presetKey : 'custom',
      kind,
      baseUrl: String(p.baseUrl ?? preset.baseUrl ?? '').trim(),
      apiKey: String(p.apiKey || '').trim(),
      enabled: p.enabled !== false,
      monthlyBudgetVnd,
      usedMonthVnd,
      models,
      customModels,
      lastTestOk: typeof p.lastTestOk === 'boolean' ? p.lastTestOk : null,
      lastTestMessage: String(p.lastTestMessage || '').trim(),
      lastTestedAt: p.lastTestedAt ? String(p.lastTestedAt) : null,
      modelsSyncedAt: p.modelsSyncedAt ? String(p.modelsSyncedAt) : null
    });
  }
  return cleaned.length > 0 ? cleaned : defaultAiProviders();
}

function normalizeAiLimits(limits) {
  const defaults = defaultAiLimits();
  if (!limits || typeof limits !== 'object') return defaults;
  const pickInt = (val, fallback, min = 0) => {
    const n = Number(val);
    return Number.isFinite(n) ? Math.max(min, Math.round(n)) : fallback;
  };
  return {
    maxRepairRounds: pickInt(limits.maxRepairRounds, defaults.maxRepairRounds, 1),
    sessionBudgetVnd: pickInt(limits.sessionBudgetVnd, defaults.sessionBudgetVnd, 0),
    monthThresholdVnd: pickInt(limits.monthThresholdVnd, defaults.monthThresholdVnd, 0),
    perRunThresholdVnd: pickInt(limits.perRunThresholdVnd, defaults.perRunThresholdVnd, 0)
  };
}

function normalizeAiUsage(usage) {
  if (!Array.isArray(usage)) {
    return defaultAiUsage();
  }
  return usage
    .filter((u) => u && typeof u === 'object')
    .slice(0, 500)
    .map((u, idx) => ({
      id: String(u.id || `USG-${idx + 1}`).trim(),
      at: String(u.at || '').trim(),
      projectCode: String(u.projectCode || '').trim(),
      agentId: String(u.agentId || '').trim(),
      agentName: String(u.agentName || '').trim(),
      providerId: u.providerId ? String(u.providerId).trim() : null,
      providerName: String(u.providerName || '').trim(),
      model: String(u.model || '').trim(),
      engineMode: String(u.engineMode || 'local').trim(),
      tokensIn: Number.isFinite(Number(u.tokensIn)) ? Math.max(0, Math.round(Number(u.tokensIn))) : 0,
      tokensOut: Number.isFinite(Number(u.tokensOut)) ? Math.max(0, Math.round(Number(u.tokensOut))) : 0,
      costVnd: Number.isFinite(Number(u.costVnd)) ? Math.max(0, Math.round(Number(u.costVnd))) : 0,
      action: String(u.action || '').trim()
    }));
}

function normalizeRoleModelRef(ref, fallback) {
  if (ref === null) return null;
  if (ref && typeof ref === 'object' && String(ref.providerId || '').trim() && String(ref.model || '').trim()) {
    return {
      providerId: String(ref.providerId).trim(),
      model: String(ref.model).trim()
    };
  }
  return fallback ? { ...fallback } : null;
}

function normalizeSkillItem(s, roleId, idx, defaultSkill = null) {
  if (!s) return null;
  if (typeof s === 'string') {
    const name = s.trim();
    if (!name) return null;
    return {
      id: `sk_${roleId}_${idx + 1}`,
      ref: `QLDA-${String(roleId || 'AI').toUpperCase().slice(0, 4)}-${String(idx + 1).padStart(2, '0')}`,
      name,
      desc: '',
      body: '',
      status: 'active',
      tier: 'standard',
      isDefault: false,
      enabled: true,
      version: 1,
      source: 'Tùy chỉnh'
    };
  }
  if (typeof s !== 'object') return null;
  const name = String(s.name || defaultSkill?.name || '').trim();
  const desc = String(s.desc || defaultSkill?.desc || '').trim();
  if (!name && !desc) return null;
  const allowedTiers = new Set(['cheap', 'standard', 'reasoning']);
  const rawTier = String(s.tier || defaultSkill?.tier || 'standard').toLowerCase();
  const enabled = s.enabled !== undefined ? Boolean(s.enabled) : s.status !== 'disabled';
  return {
    id: String(s.id || defaultSkill?.id || `sk_${roleId}_${idx + 1}`).trim(),
    ref: String(
      s.ref ||
        defaultSkill?.ref ||
        `QLDA-${String(roleId || 'AI').toUpperCase().slice(0, 4)}-${String(idx + 1).padStart(2, '0')}`
    ).trim(),
    name: name || 'Kỹ năng chuyên môn',
    desc,
    body: String(s.body ?? defaultSkill?.body ?? desc).trim(),
    status: s.status === 'disabled' || !enabled ? 'disabled' : String(s.status || 'active'),
    tier: allowedTiers.has(rawTier) ? rawTier : 'standard',
    isDefault: s.isDefault !== undefined ? Boolean(s.isDefault) : Boolean(defaultSkill?.isDefault),
    enabled,
    version: Number.isFinite(Number(s.version)) && Number(s.version) > 0 ? Math.round(Number(s.version)) : 1,
    source: String(s.source || defaultSkill?.source || 'QLDA Playbook v1.0').trim()
  };
}

function normalizeAiRoles(roles) {
  const defaults = defaultAiRoles();
  if (!Array.isArray(roles) || roles.length === 0) {
    return defaults;
  }
  const defaultById = new Map(defaults.map((r) => [r.id.toLowerCase(), r]));
  const allowedTiers = new Set(['cheap', 'standard', 'reasoning']);

  const normalized = [];
  for (const raw of roles) {
    if (!raw || typeof raw !== 'object') continue;
    const id = String(raw.id || '').trim();
    if (!id) continue;
    const def = defaultById.get(id.toLowerCase()) || null;

    const rawHistory = Array.isArray(raw.history)
      ? raw.history.filter((h) => h && typeof h === 'object')
      : [];
    const isUntouchedDefaultRole = Boolean(def) && rawHistory.length <= 1;

    const name = String(raw.name || def?.name || id).trim();
    const short = String(raw.short || def?.short || name).trim();
    const role = String(raw.role || def?.role || 'Trợ lý AI chuyên trách').trim();
    const title = isUntouchedDefaultRole
      ? String(def.title || raw.title || role || name).trim()
      : String(raw.title || def?.title || role || name).trim();
    const goal = String(raw.goal || def?.goal || role).trim();
    const rawTier = String(raw.tier || def?.tier || 'standard').toLowerCase();
    const tier = allowedTiers.has(rawTier) ? rawTier : 'standard';

    const traits = isUntouchedDefaultRole && Array.isArray(def?.traits) && def.traits.length > 0
      ? [...def.traits]
      : Array.isArray(raw.traits) && raw.traits.length > 0
        ? raw.traits.map((t) => String(t || '').trim()).filter(Boolean)
        : def?.traits
          ? [...def.traits]
          : ['Chính xác', 'Thực tế', 'Súc tích'];

    const persona = isUntouchedDefaultRole && def?.persona
      ? String(def.persona).trim()
      : String(
          raw.persona || def?.persona || raw.systemPrompt || `Bạn là ${name} trong Văn phòng Công nghệ QLDA.`
        ).trim();
    const instructions = isUntouchedDefaultRole && def?.instructions
      ? String(def.instructions).trim()
      : String(
          raw.instructions ?? def?.instructions ?? '### Nguyên tắc phản hồi\n- Trả lời tiếng Việt ngắn gọn, đúng chuyên môn và bám sát dữ liệu dự án.'
        ).trim();
    const systemPrompt = isUntouchedDefaultRole
      ? `${persona}\n\n${instructions}`.trim()
      : String(raw.systemPrompt || `${persona}\n\n${instructions}`).trim();

    let skills = [];
    if (def && Array.isArray(def.skills) && def.skills.length > 0) {
      const defByRef = new Map(def.skills.map((sk) => [String(sk.ref || '').toLowerCase(), sk]));
      const defById = new Map(def.skills.map((sk) => [String(sk.id || '').toLowerCase(), sk]));
      const defByName = new Map(def.skills.map((sk) => [String(sk.name || '').toLowerCase(), sk]));
      const rawSkills = Array.isArray(raw.skills) ? raw.skills : [];

      const normalizedRawSkills = rawSkills
        .map((s, idx) => {
          const isObj = s && typeof s === 'object';
          const matchDef = isObj
            ? defByRef.get(String(s.ref || '').toLowerCase()) ||
              defById.get(String(s.id || '').toLowerCase()) ||
              defByName.get(String(s.name || '').toLowerCase()) ||
              null
            : null;
          return normalizeSkillItem(s, id, idx, matchDef);
        })
        .filter(Boolean);

      const customSkills = normalizedRawSkills.filter(
        (s) => s.isDefault === false || s.status === 'custom'
      );
      const existingDefaultSkills = normalizedRawSkills.filter(
        (s) => s.isDefault !== false && s.status !== 'custom'
      );
      const existingByRef = new Map(
        existingDefaultSkills.map((s) => [String(s.ref || '').toLowerCase(), s])
      );
      const existingById = new Map(
        existingDefaultSkills.map((s) => [String(s.id || '').toLowerCase(), s])
      );

      const upgradedDefaults = def.skills.map((defSk) => {
        const refKey = String(defSk.ref || '').toLowerCase();
        const idKey = String(defSk.id || '').toLowerCase();
        const existing = existingByRef.get(refKey) || existingById.get(idKey) || null;
        if (existing && Number(existing.version || 1) >= Number(defSk.version || 2)) {
          return existing;
        }
        const enabled = existing ? existing.enabled !== false && existing.status !== 'disabled' : defSk.enabled !== false;
        return {
          ...structuredClone(defSk),
          enabled,
          status: enabled ? 'active' : 'disabled'
        };
      });

      skills = [...upgradedDefaults, ...customSkills];
    } else {
      const rawSkills = Array.isArray(raw.skills) ? raw.skills : [];
      skills = rawSkills
        .map((s, idx) => normalizeSkillItem(s, id, idx, null))
        .filter(Boolean);
    }

    const lessons = Array.isArray(raw.lessons)
      ? raw.lessons
          .filter((l) => l && typeof l === 'object' && String(l.text || '').trim())
          .map((l, idx) => ({
            id: String(l.id || `ls_${id}_${idx + 1}`).trim(),
            text: String(l.text).trim(),
            source: String(l.source || 'manual').trim(),
            active: l.active !== false,
            at: String(l.at || '2026-04-15 09:00').trim()
          }))
      : def?.lessons
        ? structuredClone(def.lessons)
        : [];

    const docs = Array.isArray(raw.docs)
      ? raw.docs
          .filter((d) => d && typeof d === 'object' && (String(d.title || '').trim() || String(d.body || '').trim()))
          .map((d, idx) => ({
            id: String(d.id || `doc_${id}_${idx + 1}`).trim(),
            title: String(d.title || `Tài liệu #${idx + 1}`).trim(),
            body: String(d.body || '').trim(),
            at: String(d.at || '2026-04-15 09:00').trim()
          }))
      : def?.docs
        ? structuredClone(def.docs)
        : [];

    const imports = Array.isArray(raw.imports)
      ? raw.imports.filter((im) => im && typeof im === 'object')
      : [];

    const history =
      rawHistory.length > 1
        ? rawHistory
        : isUntouchedDefaultRole && def?.history
          ? structuredClone(def.history)
          : rawHistory.length === 1
            ? rawHistory
            : [
                {
                  version: 1,
                  summary: 'Khởi tạo mặc định',
                  by: 'Hệ thống',
                  at: '2026-04-15 09:00',
                  name,
                  title,
                  traits: [...traits],
                  persona,
                  instructions
                }
              ];

    const rubric =
      isUntouchedDefaultRole && Array.isArray(def?.rubric) && def.rubric.length > 0
        ? [...def.rubric]
        : Array.isArray(raw.rubric) && raw.rubric.length > 0
          ? raw.rubric.map((r) => String(r || '').trim()).filter(Boolean)
          : def?.rubric
            ? [...def.rubric]
            : [];

    const guardrails =
      isUntouchedDefaultRole && Array.isArray(def?.guardrails) && def.guardrails.length > 0
        ? [...def.guardrails]
        : Array.isArray(raw.guardrails) && raw.guardrails.length > 0
          ? raw.guardrails.map((g) => String(g || '').trim()).filter(Boolean)
          : def?.guardrails
            ? [...def.guardrails]
            : [];

    const pipelineStages =
      Array.isArray(raw.pipelineStages) && raw.pipelineStages.length > 0
        ? raw.pipelineStages.map((st) => String(st || '').trim()).filter(Boolean)
        : def?.pipelineStages
          ? [...def.pipelineStages]
          : [];

    const disabledTools = Array.isArray(raw.disabledTools)
      ? raw.disabledTools.map((t) => String(t || '').trim()).filter(Boolean)
      : def?.disabledTools
        ? [...def.disabledTools]
        : [];
    const disabledToolSet = new Set(disabledTools.map((t) => t.toLowerCase()));
    const rawTools = Array.isArray(raw.tools)
      ? raw.tools.map((t) => String(t || '').trim()).filter(Boolean)
      : [];
    const validCatalogTools = rawTools.filter(
      (t) => AI_TOOL_BY_ID.has(t) && !disabledToolSet.has(t.toLowerCase())
    );
    const defaultTools = Array.isArray(def?.tools) ? def.tools : [];
    const tools = [];
    for (const toolId of [...validCatalogTools, ...defaultTools]) {
      const id = String(toolId || '').trim();
      if (!id || !AI_TOOL_BY_ID.has(id) || disabledToolSet.has(id.toLowerCase())) continue;
      if (!tools.includes(id)) tools.push(id);
    }

    const quickPrompts = Array.isArray(raw.quickPrompts)
      ? raw.quickPrompts.map((q) => String(q || '').trim()).filter(Boolean)
      : def?.quickPrompts
        ? [...def.quickPrompts]
        : [];

    normalized.push({
      id,
      name,
      short,
      title,
      role,
      goal,
      active: raw.active !== false,
      switchable:
        raw.switchable !== undefined
          ? Boolean(raw.switchable)
          : def
            ? Boolean(def.switchable)
            : true,
      isDefault: raw.isDefault !== undefined ? Boolean(raw.isDefault) : Boolean(def),
      tier,
      traits,
      persona,
      instructions,
      systemPrompt,
      history,
      primaryModel: normalizeRoleModelRef(
        raw.primaryModel,
        def?.primaryModel || { providerId: 'prov_gemini_main', model: 'gemini-2.5-flash' }
      ),
      fallbackModel: normalizeRoleModelRef(
        raw.fallbackModel,
        def?.fallbackModel || { providerId: 'prov_openai_main', model: 'gpt-4o-mini' }
      ),
      skills,
      lessons,
      docs,
      imports,
      rubric,
      guardrails,
      pipelineStages,
      tools,
      disabledTools,
      quickPrompts
    });
  }

  return normalized.length > 0 ? normalized : defaults;
}

async function persistState(state) {
  if (!driver) {
    await initDatabase();
  }

  const seedDefaults = createSeedState();
  const normalized = {
    intakeRequests: Array.isArray(state?.intakeRequests) ? state.intakeRequests : [],
    projects: Array.isArray(state?.projects) ? state.projects : [],
    warRoomThreads: Array.isArray(state?.warRoomThreads)
      ? state.warRoomThreads
      : seedDefaults.warRoomThreads,
    webhookConfig:
      state?.webhookConfig && typeof state.webhookConfig === 'object'
        ? {
            url: String(state.webhookConfig.url || '').trim(),
            enabled: Boolean(state.webhookConfig.enabled)
          }
        : seedDefaults.webhookConfig,
    aiConfig: normalizeAiConfig(state?.aiConfig),
    aiProviders: normalizeAiProviders(state?.aiProviders),
    aiLimits: normalizeAiLimits(state?.aiLimits),
    aiUsage: normalizeAiUsage(state?.aiUsage),
    aiRoles: normalizeAiRoles(state?.aiRoles)
  };
  const payload = JSON.stringify(normalized);

  if (driver === 'mysql') {
    await mysqlPool.query(
      `INSERT INTO qlda_kv_store (state_key, payload)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE payload = VALUES(payload), updated_at = CURRENT_TIMESTAMP`,
      [STATE_KEY, payload]
    );
    return normalized;
  }

  const stmt = sqliteDb.prepare(
    `INSERT INTO qlda_kv_store (state_key, payload, updated_at)
     VALUES (?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(state_key) DO UPDATE SET
       payload = excluded.payload,
       updated_at = CURRENT_TIMESTAMP`
  );
  stmt.run(STATE_KEY, payload);
  return normalized;
}

export function saveState(state) {
  const task = writeQueue.then(() => persistState(state));
  writeQueue = task.catch(() => {});
  return task;
}

async function ensureSeeded() {
  const existing = await readRawPayload();
  if (!existing) {
    await persistState(createSeedState());
  }
}

export async function loadState() {
  const raw = await readRawPayload();
  if (!raw) {
    const seeded = createSeedState();
    await saveState(seeded);
    return seeded;
  }

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.projects) || !Array.isArray(parsed.intakeRequests)) {
      throw new Error('Invalid state structure');
    }
    let needsUpgrade = false;
    const seedDefaults = createSeedState();
    if (!Array.isArray(parsed.warRoomThreads)) {
      parsed.warRoomThreads = seedDefaults.warRoomThreads;
      needsUpgrade = true;
    }
    if (!parsed.webhookConfig || typeof parsed.webhookConfig !== 'object') {
      parsed.webhookConfig = seedDefaults.webhookConfig;
      needsUpgrade = true;
    }
    if (!parsed.aiConfig || typeof parsed.aiConfig !== 'object') {
      parsed.aiConfig = defaultAiConfig();
      needsUpgrade = true;
    } else {
      const normalizedCfg = normalizeAiConfig(parsed.aiConfig);
      if (JSON.stringify(normalizedCfg) !== JSON.stringify(parsed.aiConfig)) {
        parsed.aiConfig = normalizedCfg;
        needsUpgrade = true;
      }
    }

    const normalizedProviders = normalizeAiProviders(parsed.aiProviders);
    if (JSON.stringify(normalizedProviders) !== JSON.stringify(parsed.aiProviders)) {
      parsed.aiProviders = normalizedProviders;
      needsUpgrade = true;
    }

    const normalizedLimits = normalizeAiLimits(parsed.aiLimits);
    if (JSON.stringify(normalizedLimits) !== JSON.stringify(parsed.aiLimits)) {
      parsed.aiLimits = normalizedLimits;
      needsUpgrade = true;
    }

    const normalizedUsage = normalizeAiUsage(parsed.aiUsage);
    if (JSON.stringify(normalizedUsage) !== JSON.stringify(parsed.aiUsage)) {
      parsed.aiUsage = normalizedUsage;
      needsUpgrade = true;
    }

    const normalizedRoles = normalizeAiRoles(parsed.aiRoles);
    if (JSON.stringify(normalizedRoles) !== JSON.stringify(parsed.aiRoles)) {
      parsed.aiRoles = normalizedRoles;
      needsUpgrade = true;
    }

    if (needsUpgrade) {
      await saveState(parsed);
    }
    return parsed;
  } catch {
    const seeded = createSeedState();
    await saveState(seeded);
    return seeded;
  }
}

export async function resetState() {
  const seeded = createSeedState();
  await saveState(seeded);
  return seeded;
}

export async function closeDatabase() {
  if (mysqlPool) {
    await mysqlPool.end();
    mysqlPool = null;
  }
  if (sqliteDb) {
    sqliteDb.close();
    sqliteDb = null;
  }
  driver = null;
}
