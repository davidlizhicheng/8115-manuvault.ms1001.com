"use client";

import { useState } from "react";
import { BookOpen } from "lucide-react";
import { login, register } from "@/lib/api";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("writer@example.com");
  const [displayName, setDisplayName] = useState("ManuVault Writer");
  const [password, setPassword] = useState("manuvault-demo");
  const [error, setError] = useState("");

  async function submit() {
    setError("");
    try {
      if (mode === "login") await login(email, password);
      else await register(email, displayName, password);
      window.location.href = "/projects/new";
    } catch (err) {
      setError(err instanceof Error ? err.message : "登录失败");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-6">
      <section className="w-full max-w-md border border-line bg-white p-8 shadow-sm">
        <div className="mb-8 flex items-center gap-3">
          <BookOpen className="h-7 w-7 text-clay" />
          <div>
            <h1 className="text-2xl font-semibold tracking-normal text-ink">ManuVault</h1>
            <p className="text-sm text-moss">个人全量写作平台</p>
          </div>
        </div>
        <div className="mb-5 grid grid-cols-2 border border-line text-sm">
          <button className={mode === "login" ? "bg-ink px-3 py-2 text-white" : "px-3 py-2"} onClick={() => setMode("login")}>登录</button>
          <button className={mode === "register" ? "bg-ink px-3 py-2 text-white" : "px-3 py-2"} onClick={() => setMode("register")}>注册</button>
        </div>
        <label className="mb-3 block text-sm">
          邮箱
          <input className="mt-1 w-full border border-line px-3 py-2" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        {mode === "register" && (
          <label className="mb-3 block text-sm">
            昵称
            <input className="mt-1 w-full border border-line px-3 py-2" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          </label>
        )}
        <label className="mb-5 block text-sm">
          密码
          <input className="mt-1 w-full border border-line px-3 py-2" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="mb-4 border border-clay px-3 py-2 text-sm text-clay">{error}</p>}
        <button className="w-full bg-blue px-4 py-3 font-medium text-white" onClick={submit}>进入工作台</button>
      </section>
    </main>
  );
}
