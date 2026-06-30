import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import axios from "axios";
import { Shield, Users, CreditCard, Plus, Minus, LogOut } from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Admin() {
  const [token, setToken] = useState(() => localStorage.getItem("admin_token") || "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tab, setTab] = useState("users");
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);

  const auth = { headers: { Authorization: `Bearer ${token}` } };

  const login = async () => {
    try {
      const { data } = await axios.post(`${API}/admin/login`, { email, password });
      localStorage.setItem("admin_token", data.token);
      setToken(data.token);
      toast.success("Admin signed in");
    } catch { toast.error("Invalid credentials"); }
  };

  const logout = () => { localStorage.removeItem("admin_token"); setToken(""); };

  const load = async () => {
    try {
      const u = await axios.get(`${API}/admin/users`, auth);
      setUsers(u.data.users);
      const o = await axios.get(`${API}/admin/payments`, auth);
      setOrders(o.data.orders);
    } catch (e) {
      if (e?.response?.status === 401) { logout(); }
    }
  };

  useEffect(() => { if (token) load(); }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  const addCredits = async (uid, delta) => {
    const fresh = await axios.post(`${API}/admin/users/${uid}/credits`, { delta }, auth);
    setUsers((arr) => arr.map((u) => u.user_id === uid ? fresh.data : u));
    toast.success(`${delta > 0 ? "+" : ""}${delta} credits`);
  };

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50 p-6">
        <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-8">
          <div className="flex items-center gap-2 mb-6"><Shield className="h-5 w-5 text-gold" /><h1 className="font-heading text-2xl">Admin login</h1></div>
          <input data-testid="admin-email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin email" className="w-full mb-3 rounded-xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-ink" />
          <input data-testid="admin-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="password" className="w-full mb-5 rounded-xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-ink" />
          <button data-testid="admin-login-btn" onClick={login} className="w-full py-3 rounded-full bg-ink text-white hover:bg-neutral-800">Sign in</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="border-b border-neutral-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2"><Shield className="h-5 w-5 text-gold" /><h1 className="font-heading text-xl">StyleCraft Admin</h1></div>
          <div className="flex items-center gap-2">
            <button onClick={() => setTab("users")} className={`px-3 py-1.5 rounded-full text-sm ${tab === "users" ? "bg-ink text-white" : "hover:bg-neutral-100"}`}><Users className="h-3.5 w-3.5 inline mr-1" />Users ({users.length})</button>
            <button onClick={() => setTab("payments")} className={`px-3 py-1.5 rounded-full text-sm ${tab === "payments" ? "bg-ink text-white" : "hover:bg-neutral-100"}`}><CreditCard className="h-3.5 w-3.5 inline mr-1" />Payments ({orders.length})</button>
            <button onClick={logout} className="h-9 w-9 rounded-full border hover:border-ink flex items-center justify-center"><LogOut className="h-4 w-4" /></button>
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto p-6">
        {tab === "users" ? (
          <div className="rounded-2xl border border-neutral-200 bg-white overflow-hidden">
            <table className="w-full text-sm" data-testid="admin-users-table">
              <thead className="bg-neutral-50 text-neutral-500 text-xs uppercase tracking-wider">
                <tr><th className="text-left p-3">User</th><th className="text-left p-3">Email</th><th className="text-left p-3">Credits</th><th className="text-left p-3">Referrals</th><th className="text-left p-3">Joined</th><th className="text-right p-3">Actions</th></tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.user_id} className="border-t border-neutral-100">
                    <td className="p-3">{u.name}</td>
                    <td className="p-3 text-neutral-600">{u.email}</td>
                    <td className="p-3 font-semibold">{u.credits}</td>
                    <td className="p-3">{u.ref_code || "—"}</td>
                    <td className="p-3 text-neutral-500 text-xs">{new Date(u.created_at).toLocaleDateString()}</td>
                    <td className="p-3 text-right">
                      <button onClick={() => addCredits(u.user_id, 10)} className="h-7 w-7 rounded-full bg-green-100 hover:bg-green-200 text-green-700 inline-flex items-center justify-center mr-1"><Plus className="h-3.5 w-3.5" /></button>
                      <button onClick={() => addCredits(u.user_id, -10)} className="h-7 w-7 rounded-full bg-rose-100 hover:bg-rose-200 text-rose-700 inline-flex items-center justify-center"><Minus className="h-3.5 w-3.5" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-2xl border border-neutral-200 bg-white overflow-hidden">
            <table className="w-full text-sm" data-testid="admin-payments-table">
              <thead className="bg-neutral-50 text-neutral-500 text-xs uppercase tracking-wider">
                <tr><th className="text-left p-3">Order</th><th className="text-left p-3">User</th><th className="text-left p-3">Pack</th><th className="text-left p-3">Amount</th><th className="text-left p-3">Status</th><th className="text-left p-3">Date</th></tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.order_id} className="border-t border-neutral-100">
                    <td className="p-3 font-mono text-xs">{o.order_id}</td>
                    <td className="p-3 text-neutral-600">{o.user_email}</td>
                    <td className="p-3">{o.pack_id}</td>
                    <td className="p-3">₹{o.amount_inr}</td>
                    <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-xs ${o.status === "paid" ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>{o.status}</span></td>
                    <td className="p-3 text-neutral-500 text-xs">{new Date(o.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
