"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/firebase/auth-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { LanguageToggle } from "@/components/ui/language-toggle";
import { HeartPulse, ArrowRight, ShieldCheck, User } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const { signIn, signInAsDemo } = useAuth();
  const { t, isRTL } = useLanguage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email || !password) {
      setError(isRTL ? "يرجى إدخال البريد الإلكتروني وكلمة المرور." : "Please provide both email address and password.");
      return;
    }
    setLoading(true);
    try {
      await signIn(email, password);
      router.push("/dashboard");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : (isRTL ? "فشل تسجيل الدخول. يرجى التحقق من بياناتك." : "Failed to sign in. Please verify your credentials.");
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = (role: "PATIENT" | "CAREGIVER") => {
    signInAsDemo(role);
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative">
      <div className="absolute top-4 right-4 rtl:right-auto rtl:left-4">
        <LanguageToggle />
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link href="/" className="inline-flex items-center gap-2 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-teal-600 text-white flex items-center justify-center shadow-md">
            <HeartPulse className="w-7 h-7" />
          </div>
        </Link>
        <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          {t("auth.loginTitle")}
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          {t("auth.loginSubtitle")}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-white py-8 px-6 shadow-xl rounded-2xl border border-slate-200 sm:px-10 space-y-6">
          {error && <Alert variant="danger">{error}</Alert>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label={t("auth.email")}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="patient@example.com"
              required
              autoComplete="email"
            />

            <Input
              label={t("auth.password")}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
            />

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-slate-600">
                <input
                  type="checkbox"
                  defaultChecked
                  className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 w-4 h-4"
                />
                {isRTL ? "تذكرني" : "Remember me"}
              </label>
              <Link
                href="/forgot-password"
                className="font-medium text-teal-700 hover:text-teal-800"
              >
                {isRTL ? "نسيت كلمة المرور؟" : "Forgot password?"}
              </Link>
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full text-base font-semibold"
              isLoading={loading}
            >
              {t("auth.signInBtn")}
            </Button>
          </form>

          {/* Quick Demo Access Divider */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-slate-500 font-semibold">
                {t("auth.demoBoxTitle")}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleDemoLogin("PATIENT")}
              className="text-xs py-2 bg-slate-50 hover:bg-slate-100"
            >
              <User className="w-3.5 h-3.5 mr-1 rtl:ml-1 rtl:mr-0 text-teal-600" /> {t("nav.patientView")}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleDemoLogin("CAREGIVER")}
              className="text-xs py-2 bg-slate-50 hover:bg-slate-100"
            >
              <ShieldCheck className="w-3.5 h-3.5 mr-1 rtl:ml-1 rtl:mr-0 text-blue-600" /> {t("nav.caregiverView")}
            </Button>
          </div>

          <p className="text-center text-xs text-slate-500">
            {t("auth.noAccount")}{" "}
            <Link
              href="/register"
              className="font-semibold text-teal-700 hover:text-teal-800"
            >
              {t("nav.register")}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
