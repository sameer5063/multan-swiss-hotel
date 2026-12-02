"use client";
import { useEffect } from "react";

// Renders Cloudflare Turnstile only when a site key is configured.
// Without keys (local dev) the form still works — honeypot + rate limit apply,
// and the server skips verification. In production the keys MUST be set.
export default function TurnstileWidget() {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  useEffect(() => {
    if (!siteKey) return;
    const id = "cf-turnstile-script";
    if (document.getElementById(id)) return;
    const s = document.createElement("script");
    s.id = id;
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js";
    s.async = true;
    s.defer = true;
    document.head.appendChild(s);
  }, [siteKey]);
  if (!siteKey) return null;
  return <div className="cf-turnstile mt-3" data-sitekey={siteKey} data-theme="light" />;
}
