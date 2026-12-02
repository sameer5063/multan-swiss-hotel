"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"login" | "2fa">("login");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function doLogin(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Login failed.");
      if (data.requires2fa) setStep("2fa");
      else router.replace("/admin/dashboard");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setBusy(false);
    }
  }

  async function do2fa(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch("/api/admin/verify-2fa", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Code did not work.");
      router.replace("/admin/dashboard");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Verification failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto grid min-h-screen max-w-md place-items-center px-4 py-10">
      <div className="w-full rounded-2xl border border-[#e2d7bd] bg-white p-6 shadow-sm sm:p-8">
        <p className="kicker">Staff only · no public sign-up</p>
        <h1 className="font-display mt-1 text-2xl font-semibold text-[#1c3a2e]">Multan Swiss · Admin</h1>
        {step === "login" ? (
          <form onSubmit={doLogin} className="mt-5 space-y-3">
            <div><label className="lbl" htmlFor="ae">Email</label><input id="ae" className="field" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <div><label className="lbl" htmlFor="ap">Password</label><input id="ap" className="field" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
            <button className="btn btn-forest w-full" disabled={busy}>{busy ? "Checking…" : "Log in"}</button>
            <p className="text-xs text-[#6b5f46]">Locked after 5 wrong tries · 2-factor required · auto logout after 30 min idle.</p>
          </form>
        ) : (
          <form onSubmit={do2fa} className="mt-5 space-y-3">
            <p className="rounded-xl bg-[#f3ecdd] p-3 text-sm">Password accepted. Open your authenticator app and enter the 6-digit code.</p>
            <div><label className="lbl" htmlFor="ac">6-digit code</label><input id="ac" className="field text-center text-2xl tracking-[0.4em]" inputMode="numeric" maxLength={6} required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} autoComplete="one-time-code" /></div>
            <button className="btn btn-forest w-full" disabled={busy}>{busy ? "Verifying…" : "Verify & enter"}</button>
            <button type="button" className="w-full text-sm underline" onClick={() => setStep("login")}>← Back to password</button>
          </form>
        )}
        {msg ? <p role="alert" className="mt-3 rounded-xl bg-[#f9e2dd] p-3 text-sm text-[#7c2d22]">{msg}</p> : null}
        <p className="mt-4 text-center text-xs text-[#9a917e]"><Link className="underline" href="/">← Back to website</Link></p>
      </div>
    </main>
  );
}
