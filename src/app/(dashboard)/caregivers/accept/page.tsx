"use client";

import React, { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/firebase/auth-context";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { HeartPulse, CheckCircle2 } from "lucide-react";

function AcceptCaregiverInvitationContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { profile, signInAsDemo } = useAuth();

  const inviteId = searchParams.get("inviteId");
  const token = searchParams.get("token");

  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleAccept = async () => {
    setLoading(true);
    try {
      if (!profile) {
        signInAsDemo("CAREGIVER");
      }
      setAccepted(true);
      setTimeout(() => {
        router.push("/dashboard");
      }, 1500);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="max-w-md w-full p-4 sm:p-6 md:p-8 text-center space-y-5 shadow-apple-card rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
      <div className="w-14 h-14 bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 rounded-2xl flex items-center justify-center mx-auto shadow-apple">
        <HeartPulse className="w-8 h-8" />
      </div>

      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          Caregiver Access Invitation
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          You have been invited to view adherence schedules for Eleanor Vance.
        </p>
      </div>

      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-750 text-left rtl:text-right text-xs text-slate-700 dark:text-slate-300 space-y-2">
        <p className="font-semibold text-slate-900 dark:text-slate-100">Granted Scopes:</p>
        <ul className="list-disc pl-4 rtl:pr-4 rtl:pl-0 space-y-1 text-slate-600 dark:text-slate-400">
          <li>Read-only medication schedule &amp; dosage times</li>
          <li>Read-only daily dose adherence logs</li>
        </ul>
      </div>

      {accepted ? (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/50 rounded-xl border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-sm font-semibold flex items-center justify-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          Invitation accepted! Redirecting to dashboard...
        </div>
      ) : (
        <div className="space-y-3 pt-2">
          <Button
            variant="primary"
            className="w-full text-base font-semibold min-h-[44px]"
            onClick={handleAccept}
            isLoading={loading}
          >
            Accept Invitation &amp; Connect Profile
          </Button>
          <Link href="/" className="inline-block w-full">
            <Button variant="ghost" className="w-full text-xs text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 min-h-[44px]">
              Decline &amp; Return Home
            </Button>
          </Link>
        </div>
      )}
    </Card>
  );
}

export default function AcceptCaregiverInvitationPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-3.5 sm:p-6 transition-colors">
      <Suspense fallback={<div className="text-slate-500 text-sm">Loading invitation details...</div>}>
        <AcceptCaregiverInvitationContent />
      </Suspense>
    </div>
  );
}
