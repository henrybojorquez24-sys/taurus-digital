import { useEffect, useState } from "react";
import {
  ActiveSentimentAlert,
  SentimentAlertRule,
  SentimentAnalysisResult,
  SentimentBackupSnapshot,
  SentimentEntry,
  SentimentOSSettings,
  SentimentSource,
  SentimentTelemetryState,
  TelemetryHistoryEvent,
} from "../types";

const STORAGE_KEY = "tauros_ia_sentiment_telemetry_v1";

const DEFAULT_RULES: SentimentAlertRule[] = [
  {
    id: "rule-tension-high",
    name: "Umbral de tensión emocional",
    polarityTarget: "NEGATIVO",
    minConfidence: 70,
    severity: "warning",
    enabled: true,
  },
];

const DEFAULT_STATE: SentimentTelemetryState = {
  entries: [],
  alertRules: DEFAULT_RULES,
  activeAlerts: [],
  history: [],
  osSettings: {
    theme: "128bit-neon",
    autoAnalyzeChat: true,
    autoAnalyzeLab: true,
  },
};

type Listener = (state: SentimentTelemetryState) => void;
const listeners = new Set<Listener>();

function loadStateFromStorage(): SentimentTelemetryState {
  if (typeof window === "undefined") return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<SentimentTelemetryState>;
    return {
      entries: Array.isArray(parsed.entries) ? parsed.entries : [],
      alertRules:
        Array.isArray(parsed.alertRules) && parsed.alertRules.length > 0
          ? parsed.alertRules
          : DEFAULT_RULES,
      activeAlerts: Array.isArray(parsed.activeAlerts) ? parsed.activeAlerts : [],
      history: Array.isArray(parsed.history) ? parsed.history : [],
      osSettings: {
        theme: "128bit-neon",
        autoAnalyzeChat: parsed.osSettings?.autoAnalyzeChat ?? true,
        autoAnalyzeLab: parsed.osSettings?.autoAnalyzeLab ?? true,
      },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

let currentState: SentimentTelemetryState = loadStateFromStorage();

function persistAndNotify(nextState: SentimentTelemetryState) {
  currentState = nextState;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(currentState));
    } catch (e) {
      console.warn("No se pudo guardar telemetría en localStorage:", e);
    }
  }
  listeners.forEach((listener) => listener(currentState));
}

export function getSentimentTelemetryState(): SentimentTelemetryState {
  return currentState;
}

export function subscribeSentimentTelemetry(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSentimentTelemetry() {
  const [state, setState] = useState<SentimentTelemetryState>(() => getSentimentTelemetryState());

  useEffect(() => {
    setState(getSentimentTelemetryState());
    return subscribeSentimentTelemetry(setState);
  }, []);

  return state;
}

export async function computeSha256Hex(input: string): Promise<string> {
  if (typeof window !== "undefined" && window.crypto?.subtle) {
    const data = new TextEncoder().encode(input);
    const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  throw new Error("Web Crypto SHA-256 no está disponible en este entorno.");
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(",")}}`;
}

export async function analyzeTextSentiment(
  text: string,
  source: SentimentSource
): Promise<{ entry: SentimentEntry; triggeredAlerts: ActiveSentimentAlert[] }> {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error("El texto a analizar no puede estar vacío.");
  }

  const res = await fetch("/api/sentiment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: trimmed, source }),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload?.error || `Error del servidor (${res.status}) al analizar sentimiento.`);
  }

  const result = payload as SentimentAnalysisResult;
  const now = Date.now();
  const id = `sent-${now}-${Math.random().toString(36).slice(2, 7)}`;
  const preview = trimmed.length > 140 ? `${trimmed.slice(0, 137)}...` : trimmed;
  const fullHash = await computeSha256Hex(
    `${id}|${result.polarity}|${result.emotionTag}|${result.confidence}|${trimmed}`
  );
  const checksumShort = `sha:${fullHash.slice(0, 8)}`;

  const entry: SentimentEntry = {
    id,
    timestamp: now,
    createdAt: result.analyzedAt || new Date(now).toISOString(),
    source,
    textPreview: preview,
    polarity: result.polarity,
    emotionTag: result.emotionTag,
    confidence: result.confidence,
    summary: result.summary,
    checksumShort,
  };

  // Evaluate alert rules
  const triggeredAlerts: ActiveSentimentAlert[] = [];
  const updatedRules = currentState.alertRules.map((rule) => {
    if (
      rule.enabled &&
      entry.polarity === rule.polarityTarget &&
      entry.confidence >= rule.minConfidence
    ) {
      const alert: ActiveSentimentAlert = {
        id: `alert-${now}-${rule.id}`,
        ruleId: rule.id,
        entryId: entry.id,
        title: `${entry.emotionTag}: ${rule.name}`,
        message: `Lectura ${entry.polarity} con ${entry.confidence}% de confianza (umbral: ${rule.minConfidence}%). ${entry.summary}`,
        severity: entry.confidence >= 85 ? "critical" : rule.severity,
        observedConfidence: entry.confidence,
        thresholdConfidence: rule.minConfidence,
        timestamp: now,
        acknowledged: false,
      };
      triggeredAlerts.push(alert);
      return { ...rule, lastTriggeredAt: now };
    }
    return rule;
  });

  const sentimentHistoryEvent: TelemetryHistoryEvent = {
    id: `evt-${id}`,
    timestamp: now,
    category: "sentiment",
    severity: entry.polarity === "NEGATIVO" ? "warning" : "nominal",
    sourceLabel: source === "lab" ? "LAB" : "CHAT",
    title: `${entry.polarity} · ${entry.emotionTag}`,
    detail: `${entry.summary} ("${preview}")`,
    metricValue: `${entry.confidence}%`,
    checksumOrHash: checksumShort,
  };

  const alertHistoryEvents: TelemetryHistoryEvent[] = triggeredAlerts.map((alert) => ({
    id: `evt-${alert.id}`,
    timestamp: now,
    category: "alert",
    severity: alert.severity,
    sourceLabel: "UMBRAL",
    title: alert.title,
    detail: alert.message,
    metricValue: `${alert.observedConfidence}%`,
    checksumOrHash: `alrt:${alert.ruleId.slice(-6)}`,
  }));

  persistAndNotify({
    ...currentState,
    entries: [entry, ...currentState.entries].slice(0, 250),
    alertRules: updatedRules,
    activeAlerts: [...triggeredAlerts, ...currentState.activeAlerts].slice(0, 100),
    history: [...alertHistoryEvents, sentimentHistoryEvent, ...currentState.history].slice(0, 300),
  });

  return { entry, triggeredAlerts };
}

export function acknowledgeAlert(alertId: string) {
  persistAndNotify({
    ...currentState,
    activeAlerts: currentState.activeAlerts.map((a) =>
      a.id === alertId ? { ...a, acknowledged: true } : a
    ),
  });
}

export function acknowledgeAllAlerts() {
  persistAndNotify({
    ...currentState,
    activeAlerts: currentState.activeAlerts.map((a) => ({ ...a, acknowledged: true })),
  });
}

export function updateAlertRule(ruleId: string, patch: Partial<SentimentAlertRule>) {
  persistAndNotify({
    ...currentState,
    alertRules: currentState.alertRules.map((rule) =>
      rule.id === ruleId ? { ...rule, ...patch } : rule
    ),
  });
}

export function updateOSSettings(patch: Partial<SentimentOSSettings>) {
  persistAndNotify({
    ...currentState,
    osSettings: {
      ...currentState.osSettings,
      ...patch,
      theme: "128bit-neon",
    },
  });
}

export function clearTelemetryData() {
  persistAndNotify({
    ...DEFAULT_STATE,
    osSettings: currentState.osSettings,
    alertRules: currentState.alertRules,
  });
}

export interface DayTrendBucket {
  dateKey: string;
  label: string;
  positiveCount: number;
  negativeCount: number;
  total: number;
}

export function computeSevenDayTrend(entries: SentimentEntry[]): DayTrendBucket[] {
  const dayNames = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  const now = new Date();
  const buckets: DayTrendBucket[] = [];

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - offset);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const dateKey = `${yyyy}-${mm}-${dd}`;
    const label = offset === 0 ? "Hoy" : dayNames[d.getDay()];
    buckets.push({
      dateKey,
      label,
      positiveCount: 0,
      negativeCount: 0,
      total: 0,
    });
  }

  const bucketMap = new Map(buckets.map((b) => [b.dateKey, b]));

  for (const entry of entries) {
    const d = new Date(entry.timestamp);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const key = `${yyyy}-${mm}-${dd}`;
    const bucket = bucketMap.get(key);
    if (bucket) {
      if (entry.polarity === "POSITIVO") bucket.positiveCount += 1;
      else bucket.negativeCount += 1;
      bucket.total += 1;
    }
  }

  return buckets;
}

export async function exportVerifiedBackupJson(): Promise<{
  filename: string;
  snapshot: SentimentBackupSnapshot;
}> {
  const now = new Date();
  const isoTimestamp = now.toISOString();
  const fileStamp = isoTimestamp.replace(/[:.]/g, "-").slice(0, 19);
  const filename = `tauros-ia-backup-${fileStamp}.json`;

  const unsignedPayload: Omit<SentimentBackupSnapshot, "checksum"> = {
    schemaVersion: 1,
    exportedAt: isoTimestamp,
    app: "tauros-ia-128bit",
    deviceProfile:
      typeof navigator !== "undefined"
        ? `${navigator.platform || "Web"} · Tauros IA`
        : "Web · Tauros IA",
    alertRules: currentState.alertRules,
    activeAlerts: currentState.activeAlerts,
    sentimentEntries: currentState.entries,
    history: currentState.history,
    osSettings: currentState.osSettings,
  };

  const checksum = await computeSha256Hex(stableStringify(unsignedPayload));
  const snapshot: SentimentBackupSnapshot = {
    ...unsignedPayload,
    checksum,
  };

  const jsonContent = JSON.stringify(snapshot, null, 2);
  const sizeKb = (new Blob([jsonContent]).size / 1024).toFixed(1);

  const backupEvent: TelemetryHistoryEvent = {
    id: `evt-backup-${Date.now()}`,
    timestamp: Date.now(),
    category: "json_backup",
    severity: "nominal",
    sourceLabel: "RESPALDO",
    title: "Respaldo JSON exportado y sellado",
    detail: `Archivo ${filename} generado con verificación SHA-256.`,
    metricValue: `${sizeKb} KB`,
    checksumOrHash: `sha:${checksum.slice(0, 8)}`,
  };

  persistAndNotify({
    ...currentState,
    history: [backupEvent, ...currentState.history].slice(0, 300),
  });

  if (typeof window !== "undefined") {
    const blob = new Blob([jsonContent], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return { filename, snapshot };
}

export interface BackupImportResult {
  format: "tauros-v1" | "scanerpulse-v1";
  integrity: "verified" | "external-valid" | "tampered";
  summaryMessage: string;
  importedCount: number;
}

export async function importAndVerifyBackupJson(rawText: string): Promise<BackupImportResult> {
  let parsed: any;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error("El archivo seleccionado no contiene un JSON válido.");
  }

  if (!parsed || typeof parsed !== "object" || parsed.schemaVersion !== 1) {
    throw new Error("Esquema incompatible: se esperaba un respaldo con schemaVersion: 1.");
  }

  const isTaurosFormat =
    parsed.app === "tauros-ia-128bit" || Array.isArray(parsed.sentimentEntries);

  if (isTaurosFormat) {
    if (typeof parsed.checksum !== "string" || !/^[a-f0-9]{64}$/i.test(parsed.checksum)) {
      throw new Error("El respaldo de Tauros IA no contiene una firma SHA-256 válida.");
    }

    const { checksum, ...unsigned } = parsed;
    const expectedHash = await computeSha256Hex(stableStringify(unsigned));

    if (expectedHash.toLowerCase() !== checksum.toLowerCase()) {
      return {
        format: "tauros-v1",
        integrity: "tampered",
        summaryMessage:
          "Verificación fallida: la firma SHA-256 no coincide con el contenido del archivo. No se aplicaron cambios.",
        importedCount: 0,
      };
    }

    const entries: SentimentEntry[] = Array.isArray(parsed.sentimentEntries)
      ? parsed.sentimentEntries
      : [];
    const alertRules: SentimentAlertRule[] =
      Array.isArray(parsed.alertRules) && parsed.alertRules.length > 0
        ? parsed.alertRules
        : DEFAULT_RULES;
    const activeAlerts: ActiveSentimentAlert[] = Array.isArray(parsed.activeAlerts)
      ? parsed.activeAlerts
      : [];
    const history: TelemetryHistoryEvent[] = Array.isArray(parsed.history) ? parsed.history : [];

    const importEvent: TelemetryHistoryEvent = {
      id: `evt-import-${Date.now()}`,
      timestamp: Date.now(),
      category: "json_backup",
      severity: "nominal",
      sourceLabel: "RESTORE",
      title: "Respaldo JSON verificado y restaurado",
      detail: `Se restauraron ${entries.length} análisis de sentimiento con firma SHA-256 íntegra.`,
      metricValue: `${entries.length} reg.`,
      checksumOrHash: `sha:${checksum.slice(0, 8)}`,
    };

    persistAndNotify({
      entries,
      alertRules,
      activeAlerts,
      history: [importEvent, ...history].slice(0, 300),
      osSettings: {
        theme: "128bit-neon",
        autoAnalyzeChat: parsed.osSettings?.autoAnalyzeChat ?? currentState.osSettings.autoAnalyzeChat,
        autoAnalyzeLab: parsed.osSettings?.autoAnalyzeLab ?? currentState.osSettings.autoAnalyzeLab,
      },
    });

    return {
      format: "tauros-v1",
      integrity: "verified",
      summaryMessage: `Respaldo verificado con SHA-256 (${checksum.slice(0, 12)}...). ${entries.length} análisis restaurados.`,
      importedCount: entries.length,
    };
  }

  // Compatible ScanerPulse v1 external archive handling
  const hasScanerPulseFields =
    Array.isArray(parsed.history) || Array.isArray(parsed.alertRules) || Array.isArray(parsed.activeAlerts);

  if (!hasScanerPulseFields) {
    throw new Error("El archivo JSON no coincide con el formato de Tauros IA ni de ScanerPulse v1.");
  }

  const rawChecksum = typeof parsed.checksum === "string" ? parsed.checksum : "";
  const validHexFormat = /^[a-f0-9]{64}$/i.test(rawChecksum);
  const rawHistory = Array.isArray(parsed.history) ? parsed.history : [];

  // Import compatible system/audit events cleanly (preferring backup & audit items without cluttering sentiment KPIs)
  const compatibleEvents: TelemetryHistoryEvent[] = rawHistory
    .filter((item: any) => item && typeof item.title === "string")
    .slice(0, 25)
    .map((item: any, index: number) => ({
      id: `sp-${item.id || Date.now()}-${index}`,
      timestamp: typeof item.timestamp === "number" ? item.timestamp : Date.now(),
      category: "imported_scanerpulse" as const,
      severity:
        item.severity === "critical"
          ? ("critical" as const)
          : item.severity === "warning"
          ? ("warning" as const)
          : ("nominal" as const),
      sourceLabel: "SCANERPULSE",
      title: String(item.title).slice(0, 80),
      detail: String(item.detail || "").slice(0, 160),
      metricValue: String(item.metricValue || "v1"),
      checksumOrHash: String(item.checksumOrHash || (rawChecksum ? `sha:${rawChecksum.slice(0, 8)}` : "ext:v1")),
    }));

  const importEvent: TelemetryHistoryEvent = {
    id: `evt-sp-import-${Date.now()}`,
    timestamp: Date.now(),
    category: "imported_scanerpulse",
    severity: "nominal",
    sourceLabel: "MIGRACIÓN",
    title: "Archivo ScanerPulse v1 integrado",
    detail: `Perfil ${parsed.deviceProfile || "Externo"} · ${compatibleEvents.length} registros auditables importados.`,
    metricValue: `${compatibleEvents.length} evt.`,
    checksumOrHash: validHexFormat ? `sha:${rawChecksum.slice(0, 8)}` : "ext:v1",
  };

  persistAndNotify({
    ...currentState,
    history: [importEvent, ...compatibleEvents, ...currentState.history].slice(0, 300),
  });

  return {
    format: "scanerpulse-v1",
    integrity: "external-valid",
    summaryMessage: `Archivo ScanerPulse v1 compatible importado (${compatibleEvents.length} eventos de auditoría añadidos sin alterar tus métricas emocionales).`,
    importedCount: compatibleEvents.length,
  };
}
