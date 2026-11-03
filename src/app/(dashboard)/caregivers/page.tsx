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
    if (!generatedInvite?.url) return;
    navigator.clipboard.writeText(generatedInvite.url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRevoke = async (relId: string) => {
    if (!confirm(isRTL ? "هل أنت متأكد من إلغاء صلاحية الوصول لمقدم الرعاية هذا؟" : "Are you sure you want to revoke caregiver access for this user?")) return;
    await revokeCaregiverAccess(relId);
    if (profile?.uid) loadCaregivers(profile.uid);
  };

  const activeRels = relationships.filter((r) => r.status === "ACTIVE");

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {t("caregivers.title")}
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {t("caregivers.subtitle")}
            </p>
          </div>

          <Button
            variant="primary"
            size="md"
            onClick={() => {
              setGeneratedInvite(null);
              setIsInviteOpen(true);
            }}
            className="gap-2 shadow-sm font-semibold"
          >
            <UserPlus className="w-5 h-5" /> {t("caregivers.inviteButton")}
          </Button>
        </div>

        {/* Security Rule Card */}
        <div className="p-4 rounded-xl bg-teal-50/80 border border-teal-200 text-xs text-teal-950 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-teal-700 flex-shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-bold block mb-0.5">
              {isRTL ? "ضمان الأمان والحد الأدنى من الصلاحيات" : "Least-Privilege Security Guarantee"}
            </span>
            {isRTL
              ? "مقدمو الرعاية الممنوحون صلاحية الوصول يمتلكون أذونات للقراءة فقط وفقاً للصناديق التي تحددها. لا يمكنهم تعديل الوصفات أو حذف السجلات، ويمكنك إلغاء صلاحيتهم فوراً في أي وقت."
              : "Caregivers granted access have strictly read-only permissions according to the checkboxes you authorize. Caregivers can never modify your prescriptions, add doses, or delete records, and you can revoke their access instantly at any time."}
          </div>
        </div>

        {/* Active Caregivers List */}
        <Card className="border-slate-200">
          <CardHeader className="border-b border-slate-100 pb-3">
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-teal-600" />
              {t("caregivers.activeCaregivers")}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="py-12 text-center text-slate-400">{t("common.loading")}</div>
            ) : activeRels.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-sm text-slate-500">
                  {t("caregivers.noCaregivers")}
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setIsInviteOpen(true)}
                >
                  {t("caregivers.inviteButton")}
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {activeRels.map((rel) => (
                  <div
                    key={rel.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-base">
                          {rel.caregiverEmail}
                        </span>
                        <Badge variant="success">{isRTL ? "نشط" : "Active"}</Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <span className="text-xs text-slate-400 font-medium">{t("caregivers.permissionsLabel")}:</span>
                        {rel.permissions.map((p) => (
                          <span
                            key={p}
                            className="text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium"
                          >
                            {p === "VIEW_SCHEDULE"
                              ? (isRTL ? "الجدول" : "SCHEDULE")
                              : p === "VIEW_DOSE_LOGS"
                              ? (isRTL ? "الجرعات" : "DOSE_LOGS")
                              : (isRTL ? "التحاليل" : "LABS")}
                          </span>
                        ))}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        {isRTL
                          ? `مُنح الوصول في: ${new Date(rel.createdAt).toLocaleDateString()}`
                          : `Access granted: ${new Date(rel.createdAt).toLocaleDateString()}`}
                      </p>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleRevoke(rel.id)}
                      className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-slate-200 gap-1.5 self-end sm:self-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> {t("caregivers.revokeButton")}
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
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 block">
                {isRTL ? "تم إنشاء رابط الدعوة بنجاح" : "Invitation Link Created"}
              </span>
              <p className="text-xs text-slate-600">
                {isRTL ? "أرسل هذا الرابط الآمن لمرافقك. تنتهي صلاحية الرابط خلال 72 ساعة." : "Send this secure link to your caregiver. It will expire in 72 hours."}
              </p>
              <div className="flex items-center gap-2 pt-2">
                <input
                  type="text"
                  readOnly
                  value={generatedInvite.url}
                  className="w-full text-xs font-mono bg-white p-2.5 rounded-lg border border-slate-300"
                />
                <Button
                  size="sm"
                  variant="primary"
                  onClick={handleCopyLink}
                  className="gap-1 flex-shrink-0"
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
              <label className="block text-sm font-semibold text-slate-800">
                {isRTL ? "تحديد الصلاحيات المصرح بها:" : "Select Granular Permissions (Least-Privilege):"}
              </label>
              {SCOPES_CONFIG.map(({ scope, label, desc }) => {
                const scopeLabel =
                  scope === "VIEW_SCHEDULE"
                    ? t("caregivers.scopeSchedule")
                    : scope === "VIEW_DOSE_LOGS"
                    ? t("caregivers.scopeDoses")
                    : t("caregivers.scopeLabs");

                return (
                  <label
                    key={scope}
                    className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedScopes.includes(scope)}
                      onChange={() => handleToggleScope(scope)}
                      className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 w-4 h-4 mt-0.5"
                    />
                    <div>
                      <span className="block text-sm font-semibold text-slate-900">{scopeLabel}</span>
                      <span className="block text-xs text-slate-500 leading-normal">{desc}</span>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setIsInviteOpen(false)}>
                {t("common.cancel")}
              </Button>
              <Button type="submit" variant="primary" isLoading={actionLoading}>
                {t("caregivers.generateInviteBtn")}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </DashboardLayout>
  );
}
