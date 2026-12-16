"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import api from "@/lib/api";
import Logo from "./Logo";

export default function AuthForm({ mode }: { mode: "signin" | "signup" }) {
  const router = useRouter();
  const [f, setF] = useState({ firstName: "", lastName: "", username: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isUp = mode === "signup";

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const body = isUp ? f : { username: f.username, password: f.password };
      const r = await api.post(`/user/${mode}`, body);
      localStorage.setItem("token", r.data.token);
      router.push("/dashboard");
    } catch (err) {
      setError(axios.isAxiosError(err) ? err.response?.data?.message ?? "Something went wrong" : "Something went wrong");
      setLoading(false);
    }
  }

  return (
    <main className="auth">
      <section className="auth-hero">
        <Logo size={40} />
        <div>
          <h2 className="hero-title">
            Pay friends.<br />
            <span>Zero drama.</span>
          </h2>
          <p className="hero-sub">
            Instant wallet-to-wallet transfers, secure by design. Add money, search a friend, send in seconds.
          </p>
          <div className="pills">
            <span className="pill">Instant transfers</span>
            <span className="pill">Razorpay secured</span>
            <span className="pill">Row-locked ledger</span>
          </div>
        </div>
        <p className="hero-foot">© 2026 PayBuddy v2 · Test mode</p>
      </section>

      <section className="auth-panel">
        <form className="auth-card" onSubmit={submit}>
          <div className="mobile-logo"><Logo /></div>
          <h1>{isUp ? "Create your account" : "Welcome back"}</h1>
          <p className="sub">{isUp ? "Get ₹1000 test balance on signup." : "Sign in to your wallet."}</p>

          {error && <div className="error">{error}</div>}

          {isUp && (
            <div className="row2">
              <div className="field">
                <label>First name</label>
                <input className="input" placeholder="First name"value={f.firstName} onChange={set("firstName")} />
              </div>
              <div className="field">
                <label>Last name</label>
                <input className="input" placeholder="Last Name" value={f.lastName} onChange={set("lastName")} />
              </div>
            </div>
          )}
          <div className="field">
            <label>Email</label>
            <input className="input" type="email" placeholder="you@example.com" value={f.username} onChange={set("username")} />
          </div>
          <div className="field">
            <label>Password</label>
            <input className="input" type="password" placeholder="Min 6 characters" value={f.password} onChange={set("password")} />
          </div>

          <button className="btn btn-primary" disabled={loading}>
            {loading ? "Please wait..." : isUp ? "Create account" : "Sign in"}
          </button>

          <p className="switch">
            {isUp ? (
              <>Already a member? <Link href="/signin">Sign in</Link></>
            ) : (
              <>New to PayBuddy? <Link href="/signup">Create account</Link></>
            )}
          </p>
        </form>
      </section>
    </main>
  );
}
