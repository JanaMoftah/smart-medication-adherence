"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/lib/firebase/auth-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { Users, UserPlus, ShieldCheck, Trash2, Copy, Check, Clock } from "lucide-react";
import { CaregiverRelationship, CaregiverScope } from "@/types";
import {
  getCaregiverRelationships,
  createCaregiverInvitation,
  revokeCaregiverAccess,
} from "@/features/caregivers/actions";
import { useLanguage } from "@/lib/i18n/language-context";

const SCOPES_CONFIG: { scope: CaregiverScope; label: string; desc: string }[] = [
  {
    scope: "VIEW_SCHEDULE",
    label: "View Medication Schedules",
    desc: "Can view active prescriptions, strengths, and scheduled daily dose times.",
  },
  {
    scope: "VIEW_DOSE_LOGS",
    label: "View Adherence Dose Logs",
    desc: "Can see whether scheduled doses were taken, skipped, or missed.",
  },
  {
    scope: "VIEW_LAB_RESULTS",
    label: "View Confirmed Lab Results",
    desc: "Can review historical biomarker readings and longitudinal trend graphs.",
  },
];

export default function CaregiversPage() {
  const { profile } = useAuth();
  const { t, isRTL } = useLanguage();
  const [relationships, setRelationships] = useState<CaregiverRelationship[]>([]);
  const [loading, setLoading] = useState(true);

  // Invite Modal State
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [selectedScopes, setSelectedScopes] = useState<CaregiverScope[]>([
    "VIEW_SCHEDULE",
    "VIEW_DOSE_LOGS",
  ]);
  const [generatedInvite, setGeneratedInvite] = useState<{ url: string; expiresAt: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.uid) {
      loadCaregivers(profile.uid);
    }
  }, [profile]);

  const loadCaregivers = async (uid: string) => {
    setLoading(true);
    try {
      const data = await getCaregiverRelationships(uid);
      setRelationships(data);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleScope = (scope: CaregiverScope) => {
    if (selectedScopes.includes(scope)) {
      if (selectedScopes.length <= 1) return; // Keep at least one
      setSelectedScopes(selectedScopes.filter((s) => s !== scope));
    } else {
      setSelectedScopes([...selectedScopes, scope]);
    }
  };

  const handleCreateInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!profile?.uid || !email.trim()) return;

    setActionLoading(true);
    try {
      const result = await createCaregiverInvitation(
        profile.uid,
        profile.displayName || "Patient",
        {
          caregiverEmail: email.trim(),
          permissions: selectedScopes,
        }
      );
      setGeneratedInvite({ url: result.inviteUrl, expiresAt: result.expiresAt });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : (isRTL ? "فشل إنشاء رابط الدعوة." : "Failed to generate invitation.");
      setError(msg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCopyLink = () => {
    if (!generatedInvite) return;
    navigator.clipboard.writeText(generatedInvite.url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRevoke = async (relationshipId: string) => {
    if (!profile?.uid) return;
    await revokeCaregiverAccess(relationshipId);
    await loadCaregivers(profile.uid);
  };

  const activeRels = relationships.filter((r) => r.status === "ACTIVE");

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-6xl mx-auto w-full min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight break-words">
              {t("caregivers.title")}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
              {t("caregivers.subtitle")}
            </p>
          </div>

          <Button
            variant="primary"
            size="md"
            onClick={() => {
              setGeneratedInvite(null);
              setEmail("");
              setIsInviteOpen(true);
            }}
            className="gap-2 shadow-apple w-full sm:w-auto min-h-[44px]"
          >
            <UserPlus className="w-5 h-5 flex-shrink-0" /> {t("caregivers.inviteButton")}
          </Button>
        </div>

        {/* Security & Access Notice */}
        <div className="p-4 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200/80 dark:border-teal-800 text-xs text-teal-950 dark:text-teal-200 flex items-start gap-3 shadow-apple">
          <ShieldCheck className="w-5 h-5 text-teal-700 dark:text-teal-400 flex-shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-bold block mb-0.5 text-teal-900 dark:text-teal-300">
              {isRTL ? "ضمان الأمان والحد الأدنى من الصلاحيات" : "Least-Privilege Security Guarantee"}
            </span>
            {isRTL
              ? "مقدمو الرعاية الممنوحون صلاحية الوصول يمتلكون أذونات للقراءة فقط وفقاً للصناديق التي تحددها. لا يمكنهم تعديل الوصفات أو حذف السجلات، ويمكنك إلغاء صلاحيتهم فوراً في أي وقت."
              : "Caregivers granted access have strictly read-only permissions according to the checkboxes you authorize. Caregivers can never modify your prescriptions, add doses, or delete records, and you can revoke their access instantly at any time."}
          </div>
        </div>

        {/* Active Caregivers List */}
        <Card className="border-slate-200/80 dark:border-slate-800 shadow-apple-card p-0 overflow-hidden">
          <CardHeader className="border-b border-slate-100 dark:border-slate-800 p-4 sm:p-5">
            <CardTitle className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-teal-600 dark:text-teal-400 flex-shrink-0" />
              {t("caregivers.activeCaregivers")}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="py-16 text-center text-slate-500 dark:text-slate-400 text-sm">{t("common.loading")}</div>
            ) : activeRels.length === 0 ? (
              <div className="p-8 sm:p-12 text-center space-y-3">
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  {t("caregivers.noCaregivers")}
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setIsInviteOpen(true)}
                  className="min-h-[44px]"
                >
                  {t("caregivers.inviteButton")}
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {activeRels.map((rel) => (
                  <div
                    key={rel.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 dark:hover:bg-slate-850/50"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-white text-sm sm:text-base break-all">
                          {rel.caregiverEmail}
                        </span>
                        <Badge variant="success" className="flex-shrink-0">{isRTL ? "نشط" : "Active"}</Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <span className="text-xs text-slate-400 font-medium">{t("caregivers.permissionsLabel")}:</span>
                        {rel.permissions.map((p) => (
                          <span
                            key={p}
                            className="text-xs px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium"
                          >
                            {p === "VIEW_SCHEDULE"
                              ? (isRTL ? "الجدول" : "SCHEDULE")
                              : p === "VIEW_DOSE_LOGS"
                              ? (isRTL ? "الجرعات" : "DOSE_LOGS")
                              : (isRTL ? "التحاليل" : "LABS")}
                          </span>
                        ))}
                      </div>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                        {isRTL
                          ? `مُنح الوصول في: ${new Date(rel.createdAt).toLocaleDateString()}`
                          : `Access granted: ${new Date(rel.createdAt).toLocaleDateString()}`}
                      </p>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleRevoke(rel.id)}
                      className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 border-slate-200 dark:border-slate-700 gap-1.5 self-stretch sm:self-center min-h-[44px]"
                    >
                      <Trash2 className="w-3.5 h-3.5 flex-shrink-0" /> {t("caregivers.revokeButton")}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Invite Modal */}
      <Modal
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        title={t("caregivers.inviteModalTitle")}
        description={isRTL ? "إنشاء رابط دعوة مشفر وصالح لمدة 72 ساعة لمنح مرافقك صلاحية الوصول." : "Generate a secure, time-limited cryptographic invitation link valid for 72 hours."}
      >
        {generatedInvite ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-center space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 block">
                {isRTL ? "تم إنشاء رابط الدعوة بنجاح" : "Invitation Link Created"}
              </span>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {isRTL ? "أرسل هذا الرابط الآمن لمرافقك. تنتهي صلاحية الرابط خلال 72 ساعة." : "Send this secure link to your caregiver. It will expire in 72 hours."}
              </p>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2">
                <input
                  type="text"
                  readOnly
                  value={generatedInvite.url}
                  className="w-full text-xs font-mono bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 min-h-[44px]"
                />
                <Button
                  size="sm"
                  variant="primary"
                  onClick={handleCopyLink}
                  className="gap-1 flex-shrink-0 min-h-[44px]"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? (isRTL ? "تم النسخ" : "Copied") : (isRTL ? "نسخ" : "Copy")}
                </Button>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setIsInviteOpen(false);
                  if (profile?.uid) loadCaregivers(profile.uid);
                }}
                className="w-full sm:w-auto min-h-[44px]"
              >
                {t("common.close")}
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreateInvitation} className="space-y-4">
            {error && <Alert variant="danger">{error}</Alert>}

            <Input
              label={t("caregivers.emailLabel")}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="caregiver@example.com"
              required
            />

            <div className="space-y-2.5 pt-2">
              <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                {isRTL ? "تحديد الصلاحيات المصرح بها:" : "Select Granular Permissions (Least-Privilege):"}
              </label>
              <div className="space-y-2">
                {SCOPES_CONFIG.map(({ scope, label, desc }) => (
                  <label
                    key={scope}
                    className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedScopes.includes(scope)}
                      onChange={() => handleToggleScope(scope)}
                      className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 w-4 h-4 mt-0.5"
                    />
                    <div>
                      <span className="font-semibold text-xs sm:text-sm text-slate-900 dark:text-slate-100 block">
                        {label}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5 leading-relaxed">
                        {desc}
                      </span>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center sm:justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsInviteOpen(false)}
                className="w-full sm:w-auto min-h-[44px]"
              >
                {t("common.cancel")}
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={actionLoading}
                className="w-full sm:w-auto min-h-[44px]"
              >
                {isRTL ? "إنشاء رابط الدعوة" : "Generate Secure Link"}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </DashboardLayout>
  );
}
