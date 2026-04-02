"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/src/components/ui/button";
import { CardContent, CardFooter } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import Image from "next/image";
import { Eye, EyeOff } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  // If already verified (valid session), redirect to home and never show login
  useEffect(() => {
    let cancelled = false;
    async function checkAuth() {
      try {
        const res = await fetch("/api/auth/me", { credentials: "include" });
        if (cancelled) return;
        if (res.ok) {
          router.replace("/");
          return;
        }
      } catch {
        if (!cancelled) setCheckingAuth(false);
        return;
      }
      setCheckingAuth(false);
    }
    checkAuth();
    return () => {
      cancelled = true;
    };
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const u = username.trim();
    if (!u) {
      setError("กรุณากรอก username");
      return;
    }
    if (u.length > 50) {
      setError("username ต้องไม่เกิน 50 ตัวอักษร");
      return;
    }
    if (!password || password.length < 6 || password.length > 100) {
      setError("รหัสผ่านต้องมี 6–100 ตัวอักษร");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: u, password }),
        credentials: "include",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        router.replace("/");
        return;
      }
      const errMsg = (data.error as string) || (data.message as string) || `เกิดข้อผิดพลาด (${res.status})`;
      setError(errMsg);
    } catch (e) {
      setError(e instanceof Error ? e.message : "เกิดข้อผิดพลาด");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="main min-h-screen w-full bg-gradient-to-br from-sky-50 via-white to-sky-50 flex items-center justify-center px-4 py-10">
      {checkingAuth ? (
        <p className="text-gray-500 text-sm">กำลังตรวจสอบ...</p>
      ) : (
        <div className="w-full max-w-5xl grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] items-center gap-8">
          {/* Left: brand / hero */}
          <div className="flex flex-col items-center mb-8 md:mb-0">
            <div className="rounded-3xl bg-white/80 ring-1 ring-black/5 shadow-sm p-3 mb-3">
              <Image
                src="/images/landingDog.png"
                alt="About Dog - โลโก้"
                width={90}
                height={90}
                priority
                className="rounded-2xl"
              />
            </div>
            <h1 className="text-xl md:text-2xl font-extrabold text-gray-900 tracking-tight text-center">
              About Dog Staff
            </h1>
            <p className="mt-1 text-xs md:text-sm text-black/50 text-center">
              เข้าสู่ระบบสำหรับพนักงานและผู้ดูแล
            </p>
          </div>

          {/* Right: login card */}
          <div className="login w-full max-w-md md:max-w-lg lg:max-w-xl mx-auto">
            <div className="rounded-3xl bg-white/90 border border-black/[0.04] shadow-[0_18px_45px_rgba(15,23,42,0.14)] backdrop-blur-md">
              <form onSubmit={handleSubmit} className="space-y-1">
                <CardContent className="space-y-4 pt-6 pb-4 px-5">
                  {error && (
                    <p className="text-xs md:text-sm text-red-600 bg-red-50/90 border border-red-100 rounded-lg px-3 py-2">
                      {error}
                    </p>
                  )}
                  <div className="grid gap-2">
                    <Label htmlFor="username" className="text-xs md:text-sm text-stone-700 font-semibold">
                      username
                    </Label>
                    <Input
                      id="username"
                      name="username"
                      type="text"
                      placeholder="ระบุ username"
                      className="bg-stone-50/80 border-stone-200 focus-visible:ring-amber-400 text-sm"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                      disabled={loading}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="password" className="text-xs md:text-sm text-stone-700 font-semibold">
                      password
                    </Label>
                    <div className="relative">
                      <Input
                        id="password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="ระบุรหัสผ่าน"
                        className="bg-stone-50/80 border-stone-200 focus-visible:ring-amber-400 pr-12 text-sm"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        disabled={loading}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute inset-y-0 right-0 px-3 text-[11px] md:text-xs font-semibold text-gray-500 hover:text-gray-800 disabled:opacity-50"
                        disabled={loading}
                      >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="flex-col gap-3 px-5 pb-5 pt-1">
                  <Button
                    type="submit"
                    className="w-full mx-auto bg-[#F0A23A] text-white hover:bg-[#e18f26] hover:shadow-[0_18px_40px_rgba(245,158,11,0.65)] transition-all duration-200 text-sm md:text-base rounded-2xl"
                    disabled={loading}
                  >
                    {loading ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
                  </Button>
                </CardFooter>
              </form>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
