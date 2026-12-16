export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  audioBase64?: string;
  isAudioLoading?: boolean;
}

export interface WikiArticleData {
  found: boolean;
  title: string;
  extract?: string;
  pageid?: number;
  thumbnail?: string | null;
  fullurl?: string;
  suggestions?: string[];
}

export type SentimentPolarity = "POSITIVO" | "NEGATIVO";

export type SentimentSource = "chat" | "lab";

export interface SentimentAnalysisResult {
  polarity: SentimentPolarity;
  emotionTag: string;
  confidence: number;
  summary: string;
  analyzedAt: string;
}

export interface SentimentEntry {
  id: string;
  timestamp: number;
  createdAt: string;
  source: SentimentSource;
  textPreview: string;
  polarity: SentimentPolarity;
  emotionTag: string;
  confidence: number;
  summary: string;
  checksumShort: string;
}

export interface SentimentAlertRule {
  id: string;
  name: string;
  polarityTarget: SentimentPolarity;
  minConfidence: number;
  severity: "warning" | "critical";
  enabled: boolean;
  lastTriggeredAt?: number;
}

export interface ActiveSentimentAlert {
  id: string;
  ruleId: string;
  entryId: string;
  title: string;
  message: string;
  severity: "warning" | "critical";
  observedConfidence: number;
  thresholdConfidence: number;
  timestamp: number;
  acknowledged: boolean;
}

export interface TelemetryHistoryEvent {
  id: string;
  timestamp: number;
  category: "sentiment" | "alert" | "json_backup" | "imported_scanerpulse";
  severity: "nominal" | "warning" | "critical";
  sourceLabel: string;
  title: string;
  detail: string;
  metricValue: string;
  checksumOrHash: string;
}

export interface SentimentOSSettings {
  theme: "128bit-neon";
  autoAnalyzeChat: boolean;
  autoAnalyzeLab: boolean;
}

export interface SentimentTelemetryState {
  entries: SentimentEntry[];
  alertRules: SentimentAlertRule[];
  activeAlerts: ActiveSentimentAlert[];
  history: TelemetryHistoryEvent[];
  osSettings: SentimentOSSettings;
}

export interface SentimentBackupSnapshot {
  schemaVersion: 1;
  exportedAt: string;
  app: "tauros-ia-128bit";
  deviceProfile: string;
  alertRules: SentimentAlertRule[];
  activeAlerts: ActiveSentimentAlert[];
  sentimentEntries: SentimentEntry[];
  history: TelemetryHistoryEvent[];
  osSettings: SentimentOSSettings;
  checksum: string;
}
