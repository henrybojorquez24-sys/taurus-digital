import React, { useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileCheck2,
  Loader2,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { SentimentSource } from "../types";
import {
  acknowledgeAlert,
  acknowledgeAllAlerts,
  analyzeTextSentiment,
  clearTelemetryData,
  computeSevenDayTrend,
  exportVerifiedBackupJson,
  importAndVerifyBackupJson,
  updateAlertRule,
  updateOSSettings,
  useSentimentTelemetry,
} from "../utils/sentimentStore";

interface SentimentTelemetryPanelProps {
  defaultSource: SentimentSource;
  isAnalyzingExternal?: boolean;
  externalError?: string | null;
  onDismissExternalError?: () => void;
  onNavigateToLab?: () => void;
  onClose?: () => void;
  headingLabel?: string;
}

type FilterMode = "all" | "positive" | "negative" | "events";

const TAURUS_LOGO_SRC =
  "/assets/aistudio/1000012441_0_68kn_60537bb9.webp";

export const SentimentTelemetryPanel: React.FC<SentimentTelemetryPanelProps> = ({
  defaultSource,
  isAnalyzingExternal = false,
  externalError = null,
  onDismissExternalError,
  onNavigateToLab,
  onClose,
  headingLabel = "Pulso Emocional 128-Bit & Respaldo JSON",
}) => {
  const telemetry = useSentimentTelemetry();

  const [manualText, setManualText] = useState("");
  const [isAnalyzingLocal, setIsAnalyzingLocal] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [backupFeedback, setBackupFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const manualInputRef = useRef<HTMLInputElement | null>(null);

  const isAnalyzing = isAnalyzingExternal || isAnalyzingLocal;
  const activeError = externalError || localError;

  const stats = useMemo(() => {
    const total = telemetry.entries.length;
    const positive = telemetry.entries.filter((e) => e.polarity === "POSITIVO").length;
    const negative = telemetry.entries.filter((e) => e.polarity === "NEGATIVO").length;
    const chatCount = telemetry.entries.filter((e) => e.source === "chat").length;
    const labCount = telemetry.entries.filter((e) => e.source === "lab").length;
    const positivePct = total > 0 ? Math.round((positive / total) * 100) : 0;
    const negativePct = total > 0 ? Math.round((negative / total) * 100) : 0;
    return { total, positive, negative, chatCount, labCount, positivePct, negativePct };
  }, [telemetry.entries]);

  const sevenDayTrend = useMemo(
    () => computeSevenDayTrend(telemetry.entries),
    [telemetry.entries]
  );

  const maxDayTotal = useMemo(
    () => Math.max(1, ...sevenDayTrend.map((d) => d.total)),
    [sevenDayTrend]
  );

  const unacknowledgedAlerts = useMemo(
    () => telemetry.activeAlerts.filter((a) => !a.acknowledged),
    [telemetry.activeAlerts]
  );

  const primaryRule = telemetry.alertRules[0];

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    if (filterMode === "events") {
      return telemetry.history
        .filter((evt) => {
          if (!q) return true;
          return (
            evt.title.toLowerCase().includes(q) ||
            evt.detail.toLowerCase().includes(q) ||
            evt.sourceLabel.toLowerCase().includes(q)
          );
        })
        .slice(0, 30)
        .map((evt) => ({
          kind: "event" as const,
          id: evt.id,
          timestamp: evt.timestamp,
          sourceLabel: evt.sourceLabel,
          text: evt.title,
          detail: evt.detail,
          badgeText:
            evt.category === "json_backup"
              ? "SHA-256"
              : evt.category === "imported_scanerpulse"
              ? "SCANERPULSE"
              : evt.severity === "critical"
              ? "ALERTA CRÍTICA"
              : evt.severity === "warning"
              ? "UMBRAL"
              : "NOMINAL",
          isNegative: evt.severity === "critical" || evt.severity === "warning",
          metricLabel: evt.metricValue,
          confidencePct: evt.severity === "nominal" ? 100 : 80,
          hash: evt.checksumOrHash,
        }));
    }

    return telemetry.entries
      .filter((entry) => {
        if (filterMode === "positive" && entry.polarity !== "POSITIVO") return false;
        if (filterMode === "negative" && entry.polarity !== "NEGATIVO") return false;
        if (!q) return true;
        return (
          entry.textPreview.toLowerCase().includes(q) ||
          entry.emotionTag.toLowerCase().includes(q) ||
          entry.summary.toLowerCase().includes(q)
        );
      })
      .slice(0, 30)
      .map((entry) => ({
        kind: "sentiment" as const,
        id: entry.id,
        timestamp: entry.timestamp,
        sourceLabel: entry.source === "lab" ? "LAB" : "CHAT",
        text: entry.textPreview,
        detail: entry.summary,
        badgeText: `${entry.polarity} · ${entry.emotionTag}`,
        isNegative: entry.polarity === "NEGATIVO",
        metricLabel: `${entry.confidence}%`,
        confidencePct: entry.confidence,
        hash: entry.checksumShort,
      }));
  }, [telemetry.entries, telemetry.history, filterMode, searchQuery]);

  const handleAnalyzeManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualText.trim() || isAnalyzingLocal) return;

    setIsAnalyzingLocal(true);
    setLocalError(null);
    try {
      await analyzeTextSentiment(manualText, defaultSource);
      setManualText("");
    } catch (err: any) {
      setLocalError(err?.message || "Error al analizar el sentimiento con la IA.");
    } finally {
      setIsAnalyzingLocal(false);
    }
  };

  const handleExportJson = async () => {
    setLocalError(null);
    try {
      const { filename, snapshot } = await exportVerifiedBackupJson();
      setBackupFeedback({
        ok: true,
        message: `Respaldo ${filename} exportado con firma SHA-256 (${snapshot.checksum.slice(0, 12)}...).`,
      });
    } catch (err: any) {
      setBackupFeedback({
        ok: false,
        message: err?.message || "No se pudo generar el respaldo JSON.",
      });
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setLocalError(null);
    try {
      const text = await file.text();
      const result = await importAndVerifyBackupJson(text);
      setBackupFeedback({
        ok: result.integrity !== "tampered",
        message: result.summaryMessage,
      });
    } catch (err: any) {
      setBackupFeedback({
        ok: false,
        message: err?.message || "No se pudo importar el archivo JSON.",
      });
    }
  };

  const formatTime = (ts: number) => {
    try {
      return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch {
      return "--:--";
    }
  };

  return (
    <section
      aria-label="Telemetría Emocional 128-bit y Respaldo JSON"
      className="rounded-2xl bg-[#05080d] border border-[#00ffcc]/25 text-zinc-100 overflow-hidden shadow-[0_0_30px_rgba(0,255,204,0.08)]"
      style={{
        backgroundImage:
          "radial-gradient(60% 60% at 15% 10%, rgba(0, 255, 204, 0.10), transparent), radial-gradient(50% 50% at 85% 90%, rgba(255, 46, 157, 0.08), transparent)",
      }}
    >
      {/* Top Bar */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 bg-white/[0.02] relative overflow-hidden">
        <img
          src={TAURUS_LOGO_SRC}
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-[0.14]"
        />
        <div className="flex items-center gap-2.5 min-w-0 relative z-10">
          <div className="w-8 h-8 aspect-square rounded-lg overflow-hidden border border-[#00ffcc]/35 bg-black shrink-0">
            <img
              src={TAURUS_LOGO_SRC}
              alt="TAURUS IA DIGITAL"
              className="w-full h-full object-cover object-center"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xs sm:text-sm font-semibold tracking-wide uppercase text-white truncate">
                {headingLabel}
              </h3>
              <span className="text-[10px] font-['JetBrains_Mono',monospace] px-2 py-0.5 rounded bg-[#00ffcc]/10 text-[#00ffcc] border border-[#00ffcc]/25 whitespace-nowrap">
                IA REAL · GEMINI
              </span>
            </div>
            <p className="text-[11px] text-white/50 truncate">
              Análisis emocional en vivo, alertas por umbral y copia JSON sellada con SHA-256
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0 relative z-10">
          <button
            type="button"
            onClick={() =>
              updateOSSettings(
                defaultSource === "chat"
                  ? { autoAnalyzeChat: !telemetry.osSettings.autoAnalyzeChat }
                  : { autoAnalyzeLab: !telemetry.osSettings.autoAnalyzeLab }
              )
            }
            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-['JetBrains_Mono',monospace] whitespace-nowrap shrink-0 transition-colors ${
              (defaultSource === "chat"
                ? telemetry.osSettings.autoAnalyzeChat
                : telemetry.osSettings.autoAnalyzeLab)
                ? "bg-[#00ffcc]/15 text-[#00ffcc] border-[#00ffcc]/35"
                : "bg-white/[0.03] text-white/50 border-white/[0.08] hover:text-white/80"
            }`}
            title="Activar o pausar el análisis automático de sentimiento con Gemini"
          >
            {(defaultSource === "chat"
              ? telemetry.osSettings.autoAnalyzeChat
              : telemetry.osSettings.autoAnalyzeLab)
              ? "AUTO IA: ON"
              : "AUTO IA: OFF"}
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="px-2.5 py-1.5 rounded-lg bg-[#00ffcc]/15 hover:bg-[#00ffcc]/25 text-[#00ffcc] border border-[#00ffcc]/35 text-[11px] font-['JetBrains_Mono',monospace] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            title="Exportar respaldo JSON con firma SHA-256"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-white/80 border border-white/[0.12] text-[11px] font-['JetBrains_Mono',monospace] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            title="Importar respaldo JSON (Tauros IA o ScanerPulse v1)"
          >
            <Upload className="w-3.5 h-3.5 text-[#00ffcc]" />
            <span>Importar JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/[0.06] transition-colors"
              title="Ocultar panel 128-bit"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {/* Backup Verification Banner */}
        {backupFeedback && (
          <div
            className={`px-3.5 py-2.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
              backupFeedback.ok
                ? "bg-[#00ffcc]/10 border-[#00ffcc]/30 text-[#00ffcc]"
                : "bg-[#ff2e9d]/10 border-[#ff2e9d]/30 text-[#ff2e9d]"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <FileCheck2 className="w-4 h-4 shrink-0" />
              <span className="font-['JetBrains_Mono',monospace] text-[11px] break-words">
                {backupFeedback.message}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setBackupFeedback(null)}
              className="text-white/60 hover:text-white shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Error Banner */}
        {activeError && (
          <div className="px-3.5 py-2.5 rounded-xl border border-[#ff2e9d]/40 bg-[#ff2e9d]/10 text-[#ff2e9d] text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{activeError}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setLocalError(null);
                onDismissExternalError?.();
              }}
              className="text-white/70 hover:text-white shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Active Threshold Alerts */}
        {unacknowledgedAlerts.length > 0 && (
          <div className="px-4 py-3 rounded-xl border border-[#ff2e9d]/45 bg-[#ff2e9d]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#ff2e9d] shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-semibold text-[#ff2e9d]">
                  Alerta de Umbral Emocional ({unacknowledgedAlerts.length} activa
                  {unacknowledgedAlerts.length > 1 ? "s" : ""})
                </p>
                <p className="text-white/80 mt-0.5">{unacknowledgedAlerts[0].message}</p>
                <p className="text-white/55 text-[11px] mt-1">
                  Sugerencia serena: puedes pausar un instante y realizar un ciclo de respiración 4-7-8.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {onNavigateToLab && (
                <button
                  type="button"
                  onClick={onNavigateToLab}
                  className="px-3 py-1.5 rounded-lg bg-[#00ffcc]/15 hover:bg-[#00ffcc]/25 text-[#00ffcc] border border-[#00ffcc]/30 text-[11px] whitespace-nowrap"
                >
                  Ir a respiración
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  unacknowledgedAlerts.length === 1
                    ? acknowledgeAlert(unacknowledgedAlerts[0].id)
                    : acknowledgeAllAlerts()
                }
                className="px-3 py-1.5 rounded-lg bg-[#ff2e9d]/20 hover:bg-[#ff2e9d]/30 text-white border border-[#ff2e9d]/40 text-[11px] whitespace-nowrap"
              >
                Reconocer
              </button>
            </div>
          </div>
        )}

        {/* KPI Grid (Single-Elevation 1px Border Panels) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl border border-white/[0.08] bg-white/[0.03] relative overflow-hidden">
            <img
              src={TAURUS_LOGO_SRC}
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-[0.14]"
            />
            <div className="relative z-10">
              <div className="flex items-center justify-between text-[11px] text-white/60 uppercase tracking-wider">
                <span>Total Analizados</span>
                <Sparkles className="w-3.5 h-3.5 text-[#00ffcc]/70" />
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-bold text-white font-['JetBrains_Mono',monospace] tabular-nums">
                  {stats.total}
                </span>
                <span className="text-[11px] font-['JetBrains_Mono',monospace] tabular-nums text-white/55">
                  Chat {stats.chatCount} · Lab {stats.labCount}
                </span>
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-[#00ffcc]/20 bg-white/[0.03] relative overflow-hidden">
            <img
              src={TAURUS_LOGO_SRC}
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-[0.14]"
            />
            <div className="relative z-10">
              <div className="flex items-center justify-between text-[11px] text-[#00ffcc]/90 uppercase tracking-wider">
                <span>Positivo / Sereno</span>
                <span className="font-['JetBrains_Mono',monospace] tabular-nums font-semibold">
                  {stats.positivePct}%
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-bold text-[#00ffcc] font-['JetBrains_Mono',monospace] tabular-nums">
                  {stats.positive}
                </span>
                <span className="text-[11px] text-white/60">Registros favorables</span>
              </div>
              <div className="mt-2 h-1 w-full bg-white/[0.08] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#00ffcc] transition-all duration-300"
                  style={{ width: `${stats.positivePct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-[#ff2e9d]/25 bg-white/[0.03] relative overflow-hidden">
            <img
              src={TAURUS_LOGO_SRC}
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-[0.14]"
            />
            <div className="relative z-10">
              <div className="flex items-center justify-between text-[11px] text-[#ff2e9d]/95 uppercase tracking-wider">
                <span>Negativo / Tenso</span>
                <span className="font-['JetBrains_Mono',monospace] tabular-nums font-semibold">
                  {stats.negativePct}%
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-bold text-[#ff2e9d] font-['JetBrains_Mono',monospace] tabular-nums">
                  {stats.negative}
                </span>
                <span className="text-[11px] text-white/60">Lecturas de alerta</span>
              </div>
              <div className="mt-2 h-1 w-full bg-white/[0.08] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#ff2e9d] transition-all duration-300"
                  style={{ width: `${stats.negativePct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 7-Day Sentiment Trend + Configurable Rule */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-3">
          <div className="p-3.5 rounded-xl border border-white/[0.08] bg-white/[0.02] relative overflow-hidden">
            <img
              src={TAURUS_LOGO_SRC}
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-[0.13]"
            />
            <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] uppercase tracking-wider text-white/60 font-semibold">
                Tendencia de 7 días (Datos reales)
              </span>
              <div className="flex items-center gap-3 text-[10px] font-['JetBrains_Mono',monospace]">
                <span className="flex items-center gap-1 text-[#00ffcc]">
                  <span className="w-2 h-2 rounded-full bg-[#00ffcc]" />
                  Positivo
                </span>
                <span className="flex items-center gap-1 text-[#ff2e9d]">
                  <span className="w-2 h-2 rounded-full bg-[#ff2e9d]" />
                  Negativo
                </span>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
              {sevenDayTrend.map((day) => {
                const posHeight =
                  day.total > 0 ? Math.max(8, Math.round((day.positiveCount / maxDayTotal) * 76)) : 0;
                const negHeight =
                  day.total > 0 ? Math.max(8, Math.round((day.negativeCount / maxDayTotal) * 76)) : 0;

                return (
                  <div
                    key={day.dateKey}
                    className="flex flex-col items-center justify-end h-full gap-1"
                    title={`${day.dateKey}: ${day.positiveCount} positivos, ${day.negativeCount} negativos`}
                  >
                    <span className="text-[10px] font-['JetBrains_Mono',monospace] tabular-nums text-white/45">
                      {day.total}
                    </span>
                    <div className="w-full max-w-[34px] h-[76px] flex items-end justify-center gap-[3px] border-b border-white/[0.08] pb-0.5">
                      <div
                        className="w-2.5 rounded-t-[3px] bg-[#00ffcc] transition-all duration-300"
                        style={{
                          height: `${day.positiveCount > 0 ? posHeight : 2}px`,
                          opacity: day.positiveCount > 0 ? 0.95 : 0.15,
                        }}
                      />
                      <div
                        className="w-2.5 rounded-t-[3px] bg-[#ff2e9d] transition-all duration-300"
                        style={{
                          height: `${day.negativeCount > 0 ? negHeight : 2}px`,
                          opacity: day.negativeCount > 0 ? 0.95 : 0.15,
                        }}
                      />
                    </div>
                    <span className="text-[10px] font-['JetBrains_Mono',monospace] text-white/55">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
            </div>
          </div>

          {/* Threshold Rule & Manual Sentiment Check */}
          <div className="p-3.5 rounded-xl border border-white/[0.08] bg-white/[0.02] flex flex-col justify-between gap-3 relative overflow-hidden">
            <img
              src={TAURUS_LOGO_SRC}
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-[0.12]"
            />
            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] uppercase tracking-wider text-white/60 font-semibold flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#00ffcc]" />
                  Regla de Alerta Emocional
                </span>
                {primaryRule && (
                  <button
                    type="button"
                    onClick={() =>
                      updateAlertRule(primaryRule.id, { enabled: !primaryRule.enabled })
                    }
                    className={`px-2 py-0.5 rounded text-[10px] font-['JetBrains_Mono',monospace] border ${
                      primaryRule.enabled
                        ? "bg-[#00ffcc]/15 text-[#00ffcc] border-[#00ffcc]/30"
                        : "bg-white/[0.04] text-white/45 border-white/[0.08]"
                    }`}
                  >
                    {primaryRule.enabled ? "ACTIVA" : "PAUSADA"}
                  </button>
                )}
              </div>

              {primaryRule && (
                <div className="flex items-center justify-between gap-2 text-xs text-white/75 bg-black/30 px-3 py-2 rounded-lg border border-white/[0.06]">
                  <span className="truncate">Alerta si NEGATIVO ≥</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <input
                      type="range"
                      min={50}
                      max={95}
                      step={5}
                      value={primaryRule.minConfidence}
                      onChange={(e) =>
                        updateAlertRule(primaryRule.id, {
                          minConfidence: Number(e.target.value),
                        })
                      }
                      className="w-20 accent-[#00ffcc]"
                    />
                    <span className="font-['JetBrains_Mono',monospace] tabular-nums text-[#00ffcc] w-9 text-right">
                      {primaryRule.minConfidence}%
                    </span>
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={handleAnalyzeManual} className="space-y-1.5 relative z-10">
              <label className="text-[11px] text-white/55 block">
                Evaluar nota o sensación con Gemini:
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  ref={manualInputRef}
                  type="text"
                  value={manualText}
                  onChange={(e) => setManualText(e.target.value)}
                  placeholder="Ej. Me siento más tranquilo después de respirar..."
                  disabled={isAnalyzing}
                  className="flex-1 min-w-0 bg-black/40 border border-white/[0.12] focus:border-[#00ffcc]/50 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-white/25 outline-none"
                />
                <button
                  type="submit"
                  disabled={!manualText.trim() || isAnalyzing}
                  className="px-3 py-1.5 rounded-lg bg-[#00ffcc] hover:bg-[#00ffcc]/90 text-black font-semibold text-xs whitespace-nowrap shrink-0 disabled:opacity-40 flex items-center gap-1.5"
                >
                  {isAnalyzingLocal ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>Analizar</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: "all", label: "Todos" },
                { id: "positive", label: "Positivos" },
                { id: "negative", label: "Negativos" },
                { id: "events", label: "Auditoría & Respaldos" },
              ] as { id: FilterMode; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-['JetBrains_Mono',monospace] border transition-colors whitespace-nowrap ${
                  filterMode === tab.id
                    ? "bg-[#00ffcc]/15 text-[#00ffcc] border-[#00ffcc]/35"
                    : "bg-white/[0.03] text-white/55 border-white/[0.08] hover:text-white/80"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-white/35 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar emoción o texto..."
                className="bg-black/40 border border-white/[0.1] focus:border-[#00ffcc]/40 rounded-lg pl-8 pr-3 py-1 text-xs text-white placeholder:text-white/30 outline-none w-44 sm:w-56"
              />
            </div>

            {telemetry.entries.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (confirmClear) {
                    clearTelemetryData();
                    setConfirmClear(false);
                  } else {
                    setConfirmClear(true);
                  }
                }}
                onMouseLeave={() => setConfirmClear(false)}
                className={`px-2 py-1 rounded-lg border text-[11px] flex items-center gap-1 whitespace-nowrap transition-colors ${
                  confirmClear
                    ? "bg-[#ff2e9d]/20 border-[#ff2e9d]/50 text-[#ff2e9d]"
                    : "bg-white/[0.03] border-white/[0.08] text-white/45 hover:text-white/80"
                }`}
                title="Limpiar registros locales"
              >
                <Trash2 className="w-3 h-3" />
                <span>{confirmClear ? "Confirmar" : "Limpiar"}</span>
              </button>
            )}
          </div>
        </div>

        {/* High-Density Data Table with Loading, Empty & Populated States */}
        <div className="rounded-xl border border-white/[0.08] bg-black/35 overflow-hidden">
          {isAnalyzing && (
            <div className="px-4 py-2.5 border-b border-white/[0.06] bg-[#00ffcc]/[0.04] flex items-center gap-3">
              <Loader2 className="w-3.5 h-3.5 text-[#00ffcc] animate-spin shrink-0" />
              <div className="flex-1 grid grid-cols-4 gap-3">
                <div className="h-3 rounded bg-white/10 animate-pulse" />
                <div className="h-3 rounded bg-white/10 animate-pulse col-span-2" />
                <div className="h-3 rounded bg-[#00ffcc]/20 animate-pulse" />
              </div>
              <span className="text-[10px] font-['JetBrains_Mono',monospace] text-[#00ffcc] whitespace-nowrap">
                Analizando...
              </span>
            </div>
          )}

          {filteredRows.length === 0 ? (
            <div className="px-6 py-8 text-center space-y-2.5">
              <CheckCircle2 className="w-6 h-6 text-[#00ffcc]/60 mx-auto" />
              <p className="text-xs text-white/75 font-medium">
                {telemetry.entries.length === 0 && filterMode !== "events"
                  ? "Aún no hay análisis de sentimiento registrados."
                  : "No hay registros que coincidan con el filtro actual."}
              </p>
              <p className="text-[11px] text-white/45 max-w-md mx-auto">
                Envía un mensaje en el chat, registra cómo te sientes tras un ejercicio o importa un respaldo JSON compatible para visualizar métricas reales.
              </p>
              {telemetry.entries.length === 0 && (
                <button
                  type="button"
                  onClick={() => manualInputRef.current?.focus()}
                  className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#00ffcc]/15 hover:bg-[#00ffcc]/25 text-[#00ffcc] border border-[#00ffcc]/30 text-xs font-medium"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Analizar primera nota
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.08] text-[10px] uppercase tracking-wider text-white/45 font-['JetBrains_Mono',monospace]">
                    <th className="py-2.5 px-3">Origen / Hora</th>
                    <th className="py-2.5 px-3">Contenido & Síntesis IA</th>
                    <th className="py-2.5 px-3">Estado</th>
                    <th className="py-2.5 px-3 text-right">Confianza</th>
                    <th className="py-2.5 px-3 text-right">Firma</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] text-xs">
                  {filteredRows.map((row) => (
                    <tr
                      key={row.id}
                      className="hover:bg-white/[0.03] transition-colors h-[42px]"
                    >
                      <td className="py-2 px-3 whitespace-nowrap font-['JetBrains_Mono',monospace] tabular-nums text-[11px] text-white/60">
                        <span className="text-white/85 font-semibold">{row.sourceLabel}</span>
                        <span className="mx-1.5 text-white/25">·</span>
                        <span>{formatTime(row.timestamp)}</span>
                      </td>

                      <td className="py-2 px-3 max-w-[360px]">
                        <p className="text-white/90 truncate font-medium">{row.text}</p>
                        {row.detail && (
                          <p className="text-[11px] text-white/45 truncate">{row.detail}</p>
                        )}
                      </td>

                      <td className="py-2 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-['JetBrains_Mono',monospace] font-semibold border ${
                            row.isNegative
                              ? "bg-[#ff2e9d]/15 text-[#ff2e9d] border-[#ff2e9d]/30"
                              : "bg-[#00ffcc]/15 text-[#00ffcc] border-[#00ffcc]/30"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              row.isNegative ? "bg-[#ff2e9d]" : "bg-[#00ffcc]"
                            }`}
                          />
                          {row.badgeText}
                        </span>
                      </td>

                      <td className="py-2 px-3 whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <div className="w-16 h-1.5 bg-white/[0.08] rounded-full overflow-hidden hidden sm:block">
                            <div
                              className={row.isNegative ? "h-full bg-[#ff2e9d]" : "h-full bg-[#00ffcc]"}
                              style={{ width: `${Math.min(100, Math.max(0, row.confidencePct))}%` }}
                            />
                          </div>
                          <span
                            className={`font-['JetBrains_Mono',monospace] tabular-nums text-[11px] font-semibold ${
                              row.isNegative ? "text-[#ff2e9d]" : "text-[#00ffcc]"
                            }`}
                          >
                            {row.metricLabel}
                          </span>
                        </div>
                      </td>

                      <td className="py-2 px-3 whitespace-nowrap text-right font-['JetBrains_Mono',monospace] tabular-nums text-[10px] text-white/40">
                        {row.hash}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
