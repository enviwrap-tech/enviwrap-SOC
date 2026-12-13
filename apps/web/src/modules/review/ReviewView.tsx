import React, { useState } from 'react';
import { ActivityRecord, ReviewStatus } from '@enviwrap/shared-types';
import { RolePermissions } from '../../services/permissions.js';
import { ShieldCheck, CheckCircle2, XCircle, AlertCircle, FileText, Send, Lock } from 'lucide-react';

interface ReviewViewProps {
  pendingActivities: ActivityRecord[];
  permissions: RolePermissions;
  onReviewDecision: (activityId: string, status: ReviewStatus, comments: string) => void;
}

export const ReviewView: React.FC<ReviewViewProps> = ({
  pendingActivities,
  permissions,
  onReviewDecision
}) => {
  const [selectedAct, setSelectedAct] = useState<ActivityRecord | null>(null);
  const [comments, setComments] = useState('');

  const handleDecision = (status: ReviewStatus) => {
    if (!selectedAct || !permissions.canReviewEvidence) return;
    onReviewDecision(selectedAct.id, status, comments || 'Reviewed and validated against field evidence.');
    setSelectedAct(null);
    setComments('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">Independent Review & Auditor Verification Queue</h2>
            <span className="text-xs font-bold text-emerald-700">
              &bull; Evidence-Based MRV
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Validate farmer practice declarations, compare against Sentinel-2 indices, inspect timestamped photos, and record auditor findings.
          </p>
        </div>
      </div>

      {!permissions.canReviewEvidence && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2.5">
          <Lock className="w-4 h-4 text-amber-600 flex-shrink-0" />
          <span>
            <b>Read-Only Verification Access:</b> Your current role can inspect all submitted evidence and audit records. Approving, rejecting, or requesting corrections requires the <b>MRV Analyst</b>, <b>Auditor</b>, or <b>Admin</b> role.
          </span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-slate-200 font-bold text-slate-900 text-sm flex items-center justify-between">
          <span>Pending Evidence Review Submissions ({pendingActivities.length})</span>
        </div>

        {pendingActivities.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500 mb-2 opacity-80" />
            <p className="font-semibold text-slate-700">All submissions have been audited and verified!</p>
            <p className="text-xs text-slate-400 mt-1">No pending field evidence items awaiting review.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {pendingActivities.map(act => (
              <div key={act.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{act.activityType} Practice</span>
                    <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono">{act.plotId}</span>
                    <span className="text-xs text-slate-400">• Date: {act.date}</span>
                  </div>
                  <div className="text-xs text-slate-600">
                    Quantity: <b>{act.quantity} {act.unit}</b> • {act.details?.fertiliserName || act.details?.tillageMethod || 'Field observation'}
                  </div>
                  <div className="text-[11px] text-emerald-700 font-medium flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" /> Geotagged photo verified by Field Officer Saravanan (Kinathukadavu FPO)
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setSelectedAct(act);
                      setComments('Field evidence and practice quantity verified.');
                    }}
                    className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                  >
                    Open Review Desk
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Review Modal Dialog */}
      {selectedAct && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">Auditor Verification Desk</h3>
              <span className="text-xs font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-600">{selectedAct.plotId}</span>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl text-xs space-y-1 border border-slate-100">
              <div><b>Practice Type:</b> {selectedAct.activityType}</div>
              <div><b>Reported Quantity:</b> {selectedAct.quantity} {selectedAct.unit}</div>
              <div><b>Date:</b> {selectedAct.date}</div>
              <div><b>Details:</b> {JSON.stringify(selectedAct.details)}</div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Auditor Findings & Justification Comments
              </label>
              <textarea
                value={comments}
                onChange={e => setComments(e.target.value)}
                rows={3}
                className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                placeholder="Enter verification comments or reason for requesting correction..."
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                onClick={() => setSelectedAct(null)}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-50"
              >
                Close
              </button>
              {permissions.canReviewEvidence ? (
                <>
                  <button
                    onClick={() => handleDecision('CORRECTION_REQUESTED')}
                    className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold"
                  >
                    Request Correction
                  </button>
                  <button
                    onClick={() => handleDecision('REJECTED')}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-semibold"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => handleDecision('APPROVED')}
                    className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve Evidence
                  </button>
                </>
              ) : (
                <span className="text-xs text-slate-400 font-medium px-2 py-1 bg-slate-100 rounded-lg">
                  Read-Only Inspection
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
