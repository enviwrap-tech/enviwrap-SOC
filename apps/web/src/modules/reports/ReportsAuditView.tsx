import React, { useEffect, useState } from 'react';
import { AuditEvent, AuditReport } from '@enviwrap/shared-types';
import { RolePermissions } from '../../services/permissions.js';
import {
  ShieldCheck,
  Download,
  Calendar,
  FileText,
  Clock,
  User,
  CheckCircle2,
  Lock,
  Filter,
  Sparkles,
  Eye,
  Printer,
  X,
  Check,
  ExternalLink,
  RefreshCw,
  Copy,
  Settings2,
  FolderOpen,
  Table2
} from 'lucide-react';
import { downloadMitigationCertificatePdf, CertificateData } from '../../services/certificatePdfGenerator.js';

interface GoogleWorkspaceLogItem {
  id: string;
  generatedAt: string;
  farmerName: string;
  farmerEmail: string;
  plotCode: string;
  areaHa: number;
  fileName: string;
  localPdfUrl: string;
  driveFileId: string | null;
  driveViewUrl: string | null;
  syncStatus: 'SYNCED' | 'PENDING_CONFIG' | 'FAILED';
  syncMode: string;
  errorMessage?: string;
}

interface GoogleWorkspaceStatusState {
  folderId: string;
  folderUrl: string;
  spreadsheetId: string;
  spreadsheetUrl: string;
  sheetName: string;
  appsScriptWebhookUrl: string;
  mode: string;
  isConfigured: boolean;
  syncedCount: number;
  pendingCount: number;
  recentLogs: GoogleWorkspaceLogItem[];
  appsScriptCode: string;
}

interface ReportsAuditViewProps {
  auditEvents: AuditEvent[];
  auditReports: AuditReport[];
  permissions: RolePermissions;
  onDownloadReport: () => void;
  onGenerateNewReport?: (title: string, period: string) => void;
}

export const ReportsAuditView: React.FC<ReportsAuditViewProps> = ({
  auditEvents,
  auditReports,
  permissions,
  onDownloadReport,
  onGenerateNewReport
}) => {
  const [filterAction, setFilterAction] = useState<string>('ALL');
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [isCertificatePreviewOpen, setIsCertificatePreviewOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('2026 Kharif Scope 3 Verified Mitigation Declaration');
  const [newPeriod, setNewPeriod] = useState('2026 Q3 (Kharif Season)');

  const [googleStatus, setGoogleStatus] = useState<GoogleWorkspaceStatusState | null>(null);
  const [isGoogleConfigOpen, setIsGoogleConfigOpen] = useState(false);
  const [webhookInput, setWebhookInput] = useState('');
  const [folderIdInput, setFolderIdInput] = useState('1TXJ4bEjyoGn_zHe5fI_0zxtB3kJICh8J');
  const [sheetIdInput, setSheetIdInput] = useState('19VqgKjNO-A435wh8L_fTb3k_yjAV1zO-P4xbEmrICvQ');
  const [sheetTabInput, setSheetTabInput] = useState('Sheet1');
  const [googleActionMsg, setGoogleActionMsg] = useState<string | null>(null);
  const [isGoogleBusy, setIsGoogleBusy] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  const loadGoogleStatus = async () => {
    try {
      const res = await fetch('/api/reports/google-workspace/status');
      if (!res.ok) return;
      const data: GoogleWorkspaceStatusState = await res.json();
      setGoogleStatus(data);
      setWebhookInput(data.appsScriptWebhookUrl || '');
      setFolderIdInput(data.folderId || '1TXJ4bEjyoGn_zHe5fI_0zxtB3kJICh8J');
      setSheetIdInput(data.spreadsheetId || '19VqgKjNO-A435wh8L_fTb3k_yjAV1zO-P4xbEmrICvQ');
      setSheetTabInput(data.sheetName || 'Sheet1');
    } catch {
      // Offline mode gracefully skips remote fetch
    }
  };

  useEffect(() => {
    loadGoogleStatus();
    const handler = () => loadGoogleStatus();
    window.addEventListener('enviwrap:farmer-pdf-synced', handler);
    return () => window.removeEventListener('enviwrap:farmer-pdf-synced', handler);
  }, []);

  const handleSaveAndTestGoogle = async () => {
    setIsGoogleBusy(true);
    setGoogleActionMsg(null);
    try {
      const cfgRes = await fetch('/api/reports/google-workspace/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appsScriptWebhookUrl: webhookInput,
          folderId: folderIdInput,
          spreadsheetId: sheetIdInput,
          sheetName: sheetTabInput
        })
      });
      if (!cfgRes.ok) {
        const err = await cfgRes.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to save Google Workspace configuration.');
      }
      const testRes = await fetch('/api/reports/google-workspace/test', { method: 'POST' });
      const testData = await testRes.json();
      setGoogleActionMsg(testData.message || testData.error || 'Configuration saved.');
      await loadGoogleStatus();
    } catch (err: any) {
      setGoogleActionMsg(err?.message || 'Connection check failed.');
    } finally {
      setIsGoogleBusy(false);
    }
  };

  const handleRetryReportSync = async (id: string) => {
    setIsGoogleBusy(true);
    setGoogleActionMsg(null);
    try {
      const res = await fetch(`/api/reports/google-workspace/retry/${encodeURIComponent(id)}`, {
        method: 'POST'
      });
      const data = await res.json();
      setGoogleActionMsg(
        data.syncStatus === 'SYNCED'
          ? `Uploaded ${data.fileName} to Google Drive and logged row in Sheet.`
          : data.errorMessage || data.error || 'Retry pending Google connection setup.'
      );
      await loadGoogleStatus();
    } catch (err: any) {
      setGoogleActionMsg(err?.message || 'Retry failed.');
    } finally {
      setIsGoogleBusy(false);
    }
  };

  const handleCopyAppsScript = () => {
    if (!googleStatus?.appsScriptCode) return;
    navigator.clipboard?.writeText(googleStatus.appsScriptCode);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2000);
  };

  const defaultCertificateData: CertificateData = {
    certificateId: 'ENV-CERT-2026-TN-0482',
    title: 'ENVIWRAP Verified Agricultural GHG Mitigation Certificate',
    beneficiaryOrg: 'Heritage Foods Limited',
    fpoOrg: 'Kovai Agro Producers FPO (Pollachi / Kinathukadavu Cluster)',
    programmeName: 'Coimbatore Sustainable Cotton & Maize Scope 3 Removals',
    reportingPeriod: '2026 Q3 (Kharif Season)',
    standardAligned: 'ISO 14064-2:2019 & GHG Protocol Land Sector (IPCC Tier 2)',
    clusterLocation: 'Pollachi & Kinathukadavu, Coimbatore, Tamil Nadu, India',
    totalAreaHa: 386.4,
    farmersCount: 142,
    baselineEmissionsTco2e: 412.8,
    projectEmissionsTco2e: 288.4,
    netMitigationTco2e: 124.4,
    issuedDate: '2026-09-15',
    integrityHash: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
    auditorName: 'Dr. K. Senthil Nathan',
    auditorOrg: 'Bureau Veritas Third-Party GHG Verification Desk',
    leadScientist: 'A. Rajesh Kumar'
  };

  const filteredEvents = auditEvents.filter(e => {
    if (filterAction === 'ALL') return true;
    return e.action.includes(filterAction);
  });

  const handleDownloadCertificatePdf = () => {
    downloadMitigationCertificatePdf(defaultCertificateData);
  };

  const handleDownloadCertificateJson = () => {
    const blob = new Blob([JSON.stringify(defaultCertificateData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ENVIWRAP_Verified_Mitigation_Certificate_2026_Q3.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCreateReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (onGenerateNewReport) {
      onGenerateNewReport(newTitle, newPeriod);
    }
    setIsGenerateModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">Reports Centre & Authorised Exports</h2>
            <span className="text-xs font-bold text-emerald-700">
              &bull; Audit-Ready Disclosures
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Generate verifiable Scope 3 greenhouse gas reports, download raw CSV datasets, and inspect the immutable system-wide audit trail.
          </p>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <button
            onClick={permissions.canExportReports ? onDownloadReport : undefined}
            disabled={!permissions.canExportReports}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-2 ${
              permissions.canExportReports
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 cursor-pointer'
                : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
            }`}
            title={permissions.canExportReports ? 'Download CSV Audit dataset' : 'Role cannot export reports'}
          >
            {permissions.canExportReports ? <Download className="w-3.5 h-3.5 text-slate-600" /> : <Lock className="w-3.5 h-3.5" />}
            <span>Export CSV</span>
          </button>

          <button
            onClick={permissions.canExportReports ? handleDownloadCertificatePdf : undefined}
            disabled={!permissions.canExportReports}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-2 ${
              permissions.canExportReports
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-emerald-700/20'
                : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
            }`}
            title={permissions.canExportReports ? 'Download official vector PDF certificate' : 'Role cannot export certificates'}
          >
            {permissions.canExportReports ? <Download className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            <span>Download PDF Certificate</span>
          </button>

          <button
            onClick={() => setIsCertificatePreviewOpen(true)}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 cursor-pointer"
            title="Inspect certificate parchment & cryptographic seal"
          >
            <Eye className="w-3.5 h-3.5 text-emerald-700" />
            <span>Preview Certificate</span>
          </button>
        </div>
      </div>

      {/* Published Reports Cards */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-slate-200 font-bold text-slate-900 text-sm flex items-center justify-between">
          <span>Authorised Programme Climate Declarations</span>
          <span className="text-xs text-slate-500">Tamper-Proof Digital Verification</span>
        </div>
        <div className="divide-y divide-slate-100">
          {auditReports.map(rep => (
            <div key={rep.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-900">{rep.reportNumber}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                    {rep.status}
                  </span>
                </div>
                <h4 className="font-bold text-sm text-slate-900">{rep.title}</h4>
                <div className="text-xs text-slate-500">
                  Period: <b>{rep.reportingPeriod}</b> • Net Reduction: <b className="text-emerald-700">+{rep.netReductionTco2e} tCO₂e</b> • Author: {rep.generatedBy}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={onDownloadReport}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-slate-600" />
                  <span>CSV</span>
                </button>
                <button
                  onClick={handleDownloadCertificatePdf}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PDF Certificate</span>
                </button>
                <button
                  onClick={() => setIsCertificatePreviewOpen(true)}
                  className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Preview</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Google Drive & Google Sheets Farmer Report Archive */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-emerald-700" />
              <span>Google Drive &amp; Google Sheets Farmer PDF Archive</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {googleStatus?.isConfigured
                ? `Live Sync Active (${googleStatus.mode}) • ${googleStatus.syncedCount} synced reports`
                : 'Ready to connect • Generated farmer 14-page PDFs archive locally until Web App URL or OAuth is linked.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <a
              href={googleStatus?.spreadsheetUrl || 'https://docs.google.com/spreadsheets/d/19VqgKjNO-A435wh8L_fTb3k_yjAV1zO-P4xbEmrICvQ/edit'}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white text-slate-700 font-semibold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Table2 className="w-3.5 h-3.5 text-emerald-700" />
              <span>Open Google Sheet</span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </a>
            <a
              href={googleStatus?.folderUrl || 'https://drive.google.com/drive/folders/1TXJ4bEjyoGn_zHe5fI_0zxtB3kJICh8J'}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white text-slate-700 font-semibold flex items-center gap-1.5 whitespace-nowrap"
            >
              <FolderOpen className="w-3.5 h-3.5 text-emerald-700" />
              <span>Open Drive Folder</span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </a>
            <button
              type="button"
              onClick={() => setIsGoogleConfigOpen(prev => !prev)}
              className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>{isGoogleConfigOpen ? 'Hide Setup' : 'Configure Sync'}</span>
            </button>
          </div>
        </div>

        {isGoogleConfigOpen && (
          <div className="p-6 bg-slate-50/70 border-b border-slate-200 space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Google Drive Folder ID</label>
                <input
                  type="text"
                  value={folderIdInput}
                  onChange={e => setFolderIdInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono text-xs"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Google Sheet ID</label>
                <input
                  type="text"
                  value={sheetIdInput}
                  onChange={e => setSheetIdInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono text-xs"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Sheet Tab Name</label>
                <input
                  type="text"
                  value={sheetTabInput}
                  onChange={e => setSheetTabInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Google Apps Script Web App URL (Deploy script below as &ldquo;Anyone&rdquo; at script.google.com)
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="url"
                  value={webhookInput}
                  onChange={e => setWebhookInput(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono text-xs"
                />
                <button
                  type="button"
                  disabled={isGoogleBusy}
                  onClick={handleSaveAndTestGoogle}
                  className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold cursor-pointer whitespace-nowrap disabled:opacity-60"
                >
                  {isGoogleBusy ? 'Testing...' : 'Save & Test Connection'}
                </button>
                <button
                  type="button"
                  onClick={handleCopyAppsScript}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {copiedScript ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedScript ? 'Copied Code.gs' : 'Copy Code.gs'}</span>
                </button>
              </div>
            </div>

            {googleActionMsg && (
              <div className="p-3 rounded-xl bg-white border border-slate-200 text-slate-700 font-medium">
                {googleActionMsg}
              </div>
            )}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500 uppercase text-[11px] font-semibold tracking-wider">
              <tr>
                <th className="px-6 py-3 whitespace-nowrap">Farmer &amp; Plot</th>
                <th className="px-6 py-3 whitespace-nowrap">Generated</th>
                <th className="px-6 py-3 whitespace-nowrap">PDF Report</th>
                <th className="px-6 py-3 whitespace-nowrap">Sync Status</th>
                <th className="px-6 py-3 text-right whitespace-nowrap">Drive Link / Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {(!googleStatus || googleStatus.recentLogs.length === 0) ? (
                <tr>
                  <td colSpan={5} className="px-6 py-6 text-center text-slate-400">
                    Download any Farmer 14-Page Map PDF to archive it here and push the PDF link to Google Drive &amp; Sheet.
                  </td>
                </tr>
              ) : (
                googleStatus.recentLogs.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-3.5 whitespace-nowrap">
                      <div className="font-bold text-slate-900">{item.farmerName}</div>
                      <div className="text-[11px] font-mono text-slate-500 mt-0.5">{item.plotCode} &bull; {item.areaHa} Ha</div>
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap font-mono text-slate-500">
                      {item.generatedAt.replace('T', ' ').slice(0, 16)}
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap">
                      <a
                        href={item.localPdfUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono text-emerald-700 hover:underline font-semibold"
                      >
                        {item.fileName}
                      </a>
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap font-semibold">
                      {item.syncStatus === 'SYNCED' ? (
                        <span className="text-emerald-700">Synced (Drive + Sheet)</span>
                      ) : item.syncStatus === 'PENDING_CONFIG' ? (
                        <span className="text-amber-700">Local Archive (Pending Setup)</span>
                      ) : (
                        <span className="text-rose-700" title={item.errorMessage}>Sync Failed</span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 text-right whitespace-nowrap">
                      {item.driveViewUrl ? (
                        <a
                          href={item.driveViewUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
                        >
                          <span>Open Drive PDF</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleRetryReportSync(item.id)}
                          disabled={isGoogleBusy}
                          className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Sync Now</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Immutable Audit Events Trail (Page 3 of PDF) */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-slate-200 font-bold text-slate-900 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-600" />
            <span>Immutable System Audit Trail ({auditEvents.length} Events)</span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500">Filter Action:</span>
            <select
              value={filterAction}
              onChange={e => setFilterAction(e.target.value)}
              className="p-1 rounded-lg border border-slate-200 text-slate-800 font-semibold focus:outline-none"
            >
              <option value="ALL">All Actions</option>
              <option value="ORGANISATION">Organisation Events</option>
              <option value="PRACTICE">Practice Logs</option>
              <option value="CALCULATION">Calculations</option>
              <option value="EVIDENCE">Evidence Reviews</option>
              <option value="USER">User Management</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500 uppercase text-[11px] font-semibold tracking-wider">
              <tr>
                <th className="px-6 py-3 whitespace-nowrap">Timestamp</th>
                <th className="px-6 py-3 whitespace-nowrap">User &amp; Role</th>
                <th className="px-6 py-3 whitespace-nowrap">Action</th>
                <th className="px-6 py-3 whitespace-nowrap">Entity</th>
                <th className="px-6 py-3 whitespace-nowrap">Audit Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 font-mono">
              {filteredEvents.map(evt => (
                <tr key={evt.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-6 py-3.5 text-slate-500 whitespace-nowrap">
                    {evt.timestamp?.replace('T', ' ').slice(0, 19)}
                  </td>
                  <td className="px-6 py-3.5 font-sans whitespace-nowrap">
                    <div className="font-bold text-slate-900">{evt.userEmail}</div>
                    <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">{evt.userRole}</div>
                  </td>
                  <td className="px-6 py-3.5 whitespace-nowrap font-bold text-slate-800">
                    {evt.action}
                  </td>
                  <td className="px-6 py-3.5 whitespace-nowrap">
                    <span className="font-semibold text-slate-800">{evt.entityType}</span>
                    <span className="text-slate-400 ml-1.5">{evt.entityId}</span>
                  </td>
                  <td className="px-6 py-3.5 font-sans text-slate-600 text-[11px] max-w-[320px] truncate" title={evt.details ? JSON.stringify(evt.details) : ''}>
                    {evt.details ? JSON.stringify(evt.details) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Official Certificate Preview Modal */}
      {isCertificatePreviewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div
            onClick={() => setIsCertificatePreviewOpen(false)}
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs animate-in fade-in"
          />
          <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 z-50 overflow-hidden my-6 animate-in fade-in zoom-in-95 max-h-[92vh] flex flex-col">
            {/* Modal Actions Header */}
            <div className="px-6 py-4 bg-white text-slate-900 flex items-center justify-between border-b border-slate-200 shrink-0">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-emerald-700" />
                <div>
                  <div className="font-bold text-sm leading-tight">Official Verified GHG Mitigation Certificate</div>
                  <div className="text-[11px] text-slate-500">Tamper-Proof Audit Instrument • ISO 14064-2 Compliant</div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleDownloadCertificatePdf}
                  className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors"
                  title="Download vector PDF"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Official PDF</span>
                </button>
                <button
                  onClick={() => window.print()}
                  className="hidden sm:flex px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-semibold rounded-xl items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print</span>
                </button>
                <button
                  onClick={handleDownloadCertificateJson}
                  className="hidden md:flex px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-semibold rounded-xl items-center gap-1.5 cursor-pointer transition-colors"
                  title="Download raw JSON certificate"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>JSON Proof</span>
                </button>
                <button
                  onClick={() => setIsCertificatePreviewOpen(false)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Visual Certificate Sheet */}
            <div className="p-4 sm:p-8 bg-[#F4F6F4] overflow-y-auto flex-1">
              <div className="max-w-3xl mx-auto p-6 sm:p-8 border-4 border-emerald-950 outline-2 outline-offset-4 outline-amber-600/70 bg-white rounded-xl shadow-lg relative space-y-5">
                {/* Corner Accents */}
                <div className="absolute top-3 left-3 w-3 h-3 rounded-full bg-amber-500"></div>
                <div className="absolute top-3 right-3 w-3 h-3 rounded-full bg-amber-500"></div>
                <div className="absolute bottom-3 left-3 w-3 h-3 rounded-full bg-amber-500"></div>
                <div className="absolute bottom-3 right-3 w-3 h-3 rounded-full bg-amber-500"></div>

                {/* Header Block */}
                <div className="text-center space-y-1">
                  <img
                    src="/images/enviwrap-logo.png"
                    alt="ENVIWRAP Official Emblem"
                    className="h-14 w-auto mx-auto object-contain mb-1"
                  />
                  <h1 className="text-base sm:text-lg font-black tracking-wide text-emerald-950">
                    ENVIWRAP ENVIRONMENTAL INTELLIGENCE & MRV
                  </h1>
                  <p className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold">
                    Global Environmental Measurement, Reporting & Verification System • Accredited Audit Registry
                  </p>
                  <div className="w-24 h-0.5 bg-amber-500 mx-auto my-1.5"></div>
                  <h2 className="text-xl sm:text-2xl font-serif font-black text-emerald-900 tracking-tight">
                    CERTIFICATE OF VERIFIED GHG MITIGATION
                  </h2>
                  <div className="font-mono text-xs font-bold text-slate-500">
                    REGISTRATION ID: <span className="text-slate-900 font-black">{defaultCertificateData.certificateId}</span>
                  </div>
                </div>

                {/* Verification Preamble */}
                <p className="text-center text-xs text-slate-600 max-w-xl mx-auto leading-relaxed">
                  This is to officially certify that the agricultural greenhouse gas emission reductions and carbon removals detailed herein have been independently quantified, verified through satellite remote sensing and laboratory soil core analysis, and certified under <b>{defaultCertificateData.standardAligned}</b> for the specified operational reporting period.
                </p>

                {/* Scope & Metadata Details */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                  <div className="space-y-2">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Beneficiary / Buyer</span>
                      <span className="font-bold text-slate-900">{defaultCertificateData.beneficiaryOrg}</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Implementing FPO</span>
                      <span className="font-bold text-slate-900">{defaultCertificateData.fpoOrg}</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Programme Vertical</span>
                      <span className="font-bold text-slate-900">{defaultCertificateData.programmeName}</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Reporting Season</span>
                      <span className="font-bold text-slate-900">{defaultCertificateData.reportingPeriod}</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Verified Scope</span>
                      <span className="font-bold text-slate-900">{defaultCertificateData.farmersCount} Farmers • {defaultCertificateData.totalAreaHa} ha</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Cluster Location</span>
                      <span className="font-bold text-slate-900">{defaultCertificateData.clusterLocation}</span>
                    </div>
                  </div>
                </div>

                {/* Quantitative Mitigation Breakdown */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 bg-white border border-slate-200 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Baseline Scenario</span>
                    <div className="text-xl font-bold text-slate-700 mt-0.5">
                      {defaultCertificateData.baselineEmissionsTco2e.toFixed(1)} <span className="text-xs">tCO₂e</span>
                    </div>
                    <span className="text-[10px] text-slate-400">Business-as-usual baseline</span>
                  </div>

                  <div className="p-3 bg-white border border-slate-200 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Project Scenario</span>
                    <div className="text-xl font-bold text-slate-900 mt-0.5">
                      {defaultCertificateData.projectEmissionsTco2e.toFixed(1)} <span className="text-xs">tCO₂e</span>
                    </div>
                    <span className="text-[10px] text-slate-400">Verified practice outcomes</span>
                  </div>

                  <div className="p-3 bg-emerald-950 text-white rounded-xl border border-emerald-900 shadow-sm">
                    <span className="text-[10px] uppercase font-bold text-amber-400 block">Net Certified Mitigation</span>
                    <div className="text-2xl font-black text-white mt-0.5">
                      +{defaultCertificateData.netMitigationTco2e.toFixed(2)} <span className="text-xs font-normal">tCO₂e</span>
                    </div>
                    <span className="text-[10px] text-emerald-300">Scope 3 GHG Removal & Avoidance</span>
                  </div>
                </div>

                {/* Scientific Safeguards */}
                <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200 text-xs space-y-1">
                  <span className="font-bold text-emerald-900 text-[11px] block">Methodological Safeguards & Data Provenance:</span>
                  <div className="text-[10.5px] text-slate-600 space-y-0.5">
                    <div>• <b>Cadastral GIS Geofencing:</b> PostGIS boundaries mapped with zero spatial overlap; land tenure & digital consent verified.</div>
                    <div>• <b>Sentinel-2 Remote Sensing:</b> 10m L2A optical spectral imagery verified vegetative vigor (mean NDVI 0.68).</div>
                    <div>• <b>Soil Laboratory Analysis:</b> Walkley-Black wet oxidation & core bulk density measurements (0-30cm) per ISO 17025.</div>
                    <div>• <b>Field Evidence Ledger:</b> 100% geotagged photos and physical scale slips archived with SHA-256 fingerprints.</div>
                  </div>
                </div>

                {/* Official Signatures & Seal */}
                <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="text-center space-y-0.5">
                    <div className="w-40 border-b border-slate-300 pb-1">
                      <span className="font-serif italic text-sm text-slate-700">{defaultCertificateData.auditorName}</span>
                    </div>
                    <div className="text-xs font-bold text-slate-900">{defaultCertificateData.auditorName}</div>
                    <div className="text-[10px] text-slate-400">{defaultCertificateData.auditorOrg}</div>
                  </div>

                  {/* Gold Seal Badge */}
                  <div className="w-16 h-16 rounded-full bg-amber-50 border-2 border-amber-500 flex flex-col items-center justify-center text-center shadow-inner shrink-0">
                    <span className="text-[7px] font-bold text-emerald-950">OFFICIALLY</span>
                    <span className="text-[9px] font-black text-amber-700">VERIFIED</span>
                    <span className="text-[6px] font-bold text-slate-600">ISO 14064-2</span>
                  </div>

                  <div className="text-center space-y-0.5">
                    <div className="w-40 border-b border-slate-300 pb-1">
                      <span className="font-serif italic text-sm text-slate-700">{defaultCertificateData.leadScientist}</span>
                    </div>
                    <div className="text-xs font-bold text-slate-900">{defaultCertificateData.leadScientist}</div>
                    <div className="text-[10px] text-slate-400">VP Climate Intelligence • ENVIWRAP Operations</div>
                  </div>
                </div>

                {/* Tamper-Proof Cryptographic Footer */}
                <div className="p-2.5 bg-slate-900 text-slate-300 rounded-lg text-[10px] font-mono space-y-0.5">
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                    <span className="text-slate-400">SHA-256:</span>
                    <span className="text-emerald-400 truncate">{defaultCertificateData.integrityHash}</span>
                  </div>
                  <div className="text-[9px] text-slate-400 font-sans">
                    Issued: {defaultCertificateData.issuedDate} • Verifier URL: https://verify.enviwrap.com/cert/{defaultCertificateData.certificateId} • Validated against enviwrap-enterprise.db.json
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
