import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { KeyRound, LogIn, User, UserPlus } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await login(email, password);
      navigate(user.role === "admin" ? "/admin" : "/");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white rounded-3xl border border-slate-200 p-8 card-shadow space-y-6">
        <div className="text-center space-y-1">
          <LogIn className="w-10 h-10 text-brand-600 mx-auto" />
          <h1 className="text-2xl font-extrabold text-navy-900">Sign In</h1>
          <p className="text-xs text-slate-500">Access personalized bundles, cart, and order tracking</p>
        </div>

        {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-600">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 space-y-2">
          <div className="text-[11px] font-bold uppercase text-slate-500">Demo Accounts</div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setEmail("customer@propensity.ai");
                setPassword("Customer@12345");
              }}
              className="flex-1 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold hover:border-brand-500"
            >
              Fill Customer
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail("admin@propensity.ai");
                setPassword("Admin@12345");
              }}
              className="flex-1 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold hover:border-brand-500"
            >
              Fill Admin
            </button>
          </div>
        </div>

        <div className="flex justify-between text-xs font-semibold text-brand-600">
          <Link to="/register" className="hover:underline">Create an account</Link>
          <Link to="/forgot-password" className="hover:underline">Forgot password?</Link>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register(form);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white rounded-3xl border border-slate-200 p-8 card-shadow space-y-6">
        <div className="text-center space-y-1">
          <UserPlus className="w-10 h-10 text-brand-600 mx-auto" />
          <h1 className="text-2xl font-extrabold text-navy-900">Create Customer Account</h1>
          <p className="text-xs text-slate-500">Join BundleIQ to save carts and track orders</p>
        </div>

        {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-600">Full Name</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Phone</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Password (6+ chars)</label>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm"
          >
            {loading ? "Creating Account..." : "Register"}
          </button>
        </form>

        <div className="text-center text-xs font-semibold text-brand-600">
          <Link to="/login" className="hover:underline">Already have an account? Sign In</Link>
        </div>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [step, setStep] = useState(1);

  const requestReset = async (e) => {
    e.preventDefault();
    const res = await api.post("/auth/forgot-password", { email });
    setMsg(res.data.message);
    if (res.data.resetToken) setToken(res.data.resetToken);
    setStep(2);
  };

  const completeReset = async (e) => {
    e.preventDefault();
    const res = await api.post("/auth/reset-password", { email, resetToken: token, newPassword });
    setMsg(res.data.message);
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white rounded-3xl border border-slate-200 p-8 card-shadow space-y-5">
        <div className="text-center">
          <KeyRound className="w-10 h-10 text-brand-600 mx-auto" />
          <h1 className="text-xl font-extrabold text-navy-900 mt-2">Password Recovery</h1>
        </div>
        {msg && <div className="p-3 rounded-xl bg-indigo-50 text-indigo-800 text-xs">{msg}</div>}
        {step === 1 ? (
          <form onSubmit={requestReset} className="space-y-4">
            <input
              type="email"
              required
              placeholder="Enter your account email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <button type="submit" className="w-full py-3 rounded-xl bg-brand-600 text-white font-bold text-sm">
              Generate Reset Token
            </button>
          </form>
        ) : (
          <form onSubmit={completeReset} className="space-y-4">
            <input
              required
              placeholder="Reset Token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <button type="submit" className="w-full py-3 rounded-xl bg-brand-600 text-white font-bold text-sm">
              Reset Password
            </button>
          </form>
        )}
        <div className="text-center text-xs">
          <Link to="/login" className="text-brand-600 font-semibold hover:underline">Back to Sign In</Link>
        </div>
      </div>
    </div>
  );
}

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [address, setAddress] = useState(user?.address || {});
  const [savedMsg, setSavedMsg] = useState("");

  if (!user) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    const res = await api.put("/auth/profile", { name, phone, address });
    setUser(res.data.user);
    setSavedMsg("Profile saved!");
    setTimeout(() => setSavedMsg(""), 2500);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="bg-white rounded-3xl border border-slate-200 p-8 card-shadow space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-navy-900">{user.name}</h1>
            <p className="text-xs text-slate-500">{user.email} • Role: {user.role.toUpperCase()}</p>
          </div>
        </div>

        {savedMsg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold">{savedMsg}</div>}

        <form onSubmit={handleSave} className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-600">Full Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Phone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-slate-600">Street</label>
            <input value={address.street || ""} onChange={(e) => setAddress({ ...address, street: e.target.value })} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">City</label>
            <input value={address.city || ""} onChange={(e) => setAddress({ ...address, city: e.target.value })} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Postal Code</label>
            <input value={address.postalCode || ""} onChange={(e) => setAddress({ ...address, postalCode: e.target.value })} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="px-6 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-bold hover:bg-brand-700">
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
