"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";
import axios from "axios";
import api from "@/lib/api";
import Logo from "@/components/Logo";
import ChatWidget from "@/components/ChatWidget";

type U = { id: number; firstName: string; lastName: string };
type RzpInstance = { open: () => void };
type RzpCtor = new (opts: object) => RzpInstance;

const initials = (u: { firstName: string; lastName?: string }) =>
  (u.firstName?.[0] ?? "") + (u.lastName?.[0] ?? "");

export default function Dashboard() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [balance, setBalance] = useState<number | null>(null);
  const [filter, setFilter] = useState("");
  const [users, setUsers] = useState<U[]>([]);
  const [sel, setSel] = useState<U | null>(null);
  const [amount, setAmount] = useState("");
  const [topup, setTopup] = useState("");
  const [msg, setMsg] = useState("");

  const errText = (err: unknown) =>
    axios.isAxiosError(err) ? err.response?.data?.message ?? "Failed" : "Failed";

  const loadBalance = useCallback(async () => {
    const r = await api.get("/account/balance");
    setBalance(r.data.balance);
  }, []);

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      router.replace("/signin");
      return;
    }
    api.get("/user/me")
      .then((r) => setName(r.data.firstName))
      .catch(() => {
        localStorage.removeItem("token");
        router.replace("/signin");
      });
    loadBalance().catch(() => {});
  }, [router, loadBalance]);

  useEffect(() => {
    const t = setTimeout(() => {
      api.get("/user/bulk", { params: { filter } })
        .then((r) => setUsers(r.data.users))
        .catch(() => {});
    }, 300);
    return () => clearTimeout(t);
  }, [filter]);

  async function send() {
    if (!sel) return;
    setMsg("");
    try {
      await api.post("/account/transfer", { to: sel.id, amount: Number(amount) });
      setMsg(`₹${amount} sent to ${sel.firstName}`);
      setSel(null);
      setAmount("");
      loadBalance();
    } catch (err) {
      setMsg(errText(err));
    }
  }

  async function addMoney() {
    const rupees = Number(topup);
    if (!rupees) return setMsg("Amount daalo");
    setMsg("");
    try {
      const r = await api.post("/account/topup/order", { amount: rupees });
      const Rzp = (window as unknown as { Razorpay?: RzpCtor }).Razorpay;
      if (!Rzp) return setMsg("Razorpay load nahi hua, page refresh karo");
      new Rzp({
        key: r.data.keyId,
        order_id: r.data.orderId,
        amount: r.data.amount,
        currency: "INR",
        name: "PayBuddy v2",
        description: "Add money to wallet",
        theme: { color: "#b89b5e" },
        handler: async (resp: Record<string, string>) => {
          try {
            await api.post("/account/topup/verify", resp);
            setMsg(`₹${rupees} added to wallet`);
            setTopup("");
            loadBalance();
          } catch (err) {
            setMsg(errText(err));
          }
        },
      }).open();
    } catch (err) {
      setMsg(errText(err));
    }
  }

  return (
    <main className="shell">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      <header className="topbar">
        <Logo />
        <div className="user-chip">
          <span>Hi, {name}</span>
          <div className="avatar">{(name[0] ?? "?").toUpperCase()}</div>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => { localStorage.removeItem("token"); router.push("/signin"); }}
          >
            Logout
          </button>
        </div>
      </header>

      {msg && <div className="toast">{msg}</div>}

      <div className="grid">
        <div className="col">
          <section className="card balance">
            <p className="label">Wallet balance</p>
            <p className="amount"><small>₹</small>{balance ?? "···"}</p>
            <p className="tag">PAYBUDDY V2 · TEST MODE</p>
          </section>

          <section className="card">
            <p className="label">Add money</p>
            <div className="inline">
              <input
                className="input"
                type="number"
                placeholder="Amount in ₹"
                value={topup}
                onChange={(e) => setTopup(e.target.value)}
              />
              <button className="btn btn-primary" onClick={addMoney}>Add money</button>
            </div>
          </section>
        </div>

        <section className="card">
          <p className="label">Send to a friend</p>
          <input
            className="input"
            style={{ marginTop: 14 }}
            placeholder="Search by name..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          <ul className="list">
            {users.length === 0 && <li className="empty">No users found. Ask a friend to sign up!</li>}
            {users.map((u) => (
              <li key={u.id} className="person">
                <div className="avatar">{initials(u).toUpperCase()}</div>
                <span className="name">{u.firstName} {u.lastName}</span>
                <button className="btn btn-primary btn-sm" onClick={() => setSel(u)}>Send</button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {sel && (
        <div className="modal-bg" onClick={() => setSel(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Send to {sel.firstName} {sel.lastName}</h2>
            <input
              className="input"
              type="number"
              autoFocus
              placeholder="Amount in ₹"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <div className="actions">
              <button className="btn btn-primary" onClick={send}>Send</button>
              <button className="btn btn-ghost" onClick={() => setSel(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
      <ChatWidget />
    </main>
  );
}
