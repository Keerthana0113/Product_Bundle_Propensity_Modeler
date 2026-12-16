import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, KeyRound, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    setLoading(true);
    try {
      const user = await login(email, password);
      navigate(user.role === "admin" ? "/admin" : "/");
    } catch (err) {
      setError(err.response?.data?.message || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#EAD8C4] p-8 card-shadow space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <img src="/assets/branding/aayke-logo.png" alt="AAYKE (ಆಯ್ಕೆ)" className="h-14 w-auto object-contain" />
          <div>
            <h1 className="text-2xl font-extrabold text-[#4A2D22]">Welcome Back to AAYKE</h1>
            <p className="text-xs text-[#806D5E] mt-1">Sign in to access AAYKE Smart Picks and your orders</p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-[#35251D]">Email Address</label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] focus:bg-white focus:border-[#C7652B] focus:outline-none text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#35251D]">Password</label>
            <div className="relative mt-1">
              <input
                type={showPw ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] focus:bg-white focus:border-[#C7652B] focus:outline-none text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? "Hide password" : "Show password"}
                className="absolute right-3 top-2.5 text-[#806D5E] hover:text-[#4A2D22]"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#C7652B] hover:bg-[#A9471D] text-white font-bold text-sm transition-colors disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="bg-[#FFF8F0] rounded-xl p-3 border border-[#EAD8C4] space-y-2">
          <div className="text-[11px] font-bold uppercase text-[#806D5E]">Demo Accounts (Academic Testing)</div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setEmail("customer@propensity.ai");
                setPassword("Customer@12345");
              }}
              className="flex-1 py-1.5 rounded-lg bg-white border border-[#EAD8C4] text-xs font-semibold text-[#4A2D22] hover:border-[#C7652B]"
            >
              Fill Customer
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail("admin@propensity.ai");
                setPassword("Admin@12345");
              }}
              className="flex-1 py-1.5 rounded-lg bg-white border border-[#EAD8C4] text-xs font-semibold text-[#4A2D22] hover:border-[#C7652B]"
            >
              Fill Admin
            </button>
          </div>
        </div>

        <div className="flex justify-between text-xs font-semibold text-[#C7652B]">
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
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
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
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#EAD8C4] p-8 card-shadow space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <img src="/assets/branding/aayke-logo.png" alt="AAYKE (ಆಯ್ಕೆ)" className="h-14 w-auto object-contain" />
          <div>
            <h1 className="text-2xl font-extrabold text-[#4A2D22]">Join AAYKE (ಆಯ್ಕೆ)</h1>
            <p className="text-xs text-[#806D5E] mt-1">Discover smarter combinations and track orders</p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-[#35251D]">Full Name</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] focus:bg-white focus:border-[#C7652B] focus:outline-none text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#35251D]">Email Address</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] focus:bg-white focus:border-[#C7652B] focus:outline-none text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#35251D]">Phone Number</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] focus:bg-white focus:border-[#C7652B] focus:outline-none text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#35251D]">Password (6+ characters)</label>
            <div className="relative mt-1">
              <input
                type={showPw ? "text" : "password"}
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] focus:bg-white focus:border-[#C7652B] focus:outline-none text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? "Hide password" : "Show password"}
                className="absolute right-3 top-2.5 text-[#806D5E] hover:text-[#4A2D22]"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#C7652B] hover:bg-[#A9471D] text-white font-bold text-sm transition-colors disabled:opacity-50"
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <div className="text-center text-xs font-semibold text-[#C7652B]">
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
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#EAD8C4] p-8 card-shadow space-y-5">
        <div className="text-center space-y-2">
          <KeyRound className="w-10 h-10 text-[#C7652B] mx-auto" />
          <h1 className="text-xl font-extrabold text-[#4A2D22]">Password Recovery</h1>
        </div>
        {msg && <div className="p-3 rounded-xl bg-[#F3E6D6] text-[#A9471D] text-xs font-semibold">{msg}</div>}
        {step === 1 ? (
          <form onSubmit={requestReset} className="space-y-4">
            <input
              type="email"
              required
              placeholder="Enter your account email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] text-sm"
            />
            <button type="submit" className="w-full py-3 rounded-xl bg-[#4A2D22] text-white font-bold text-sm">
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
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] text-sm"
            />
            <button type="submit" className="w-full py-3 rounded-xl bg-[#C7652B] text-white font-bold text-sm">
              Reset Password
            </button>
          </form>
        )}
        <div className="text-center text-xs">
          <Link to="/login" className="text-[#C7652B] font-semibold hover:underline">Back to Sign In</Link>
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
      <div className="bg-white rounded-3xl border border-[#EAD8C4] p-8 card-shadow space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#F3E6D6] text-[#C7652B] flex items-center justify-center">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#4A2D22]">{user.name}</h1>
            <p className="text-xs text-[#806D5E]">{user.email} • Role: {user.role.toUpperCase()}</p>
          </div>
        </div>

        {savedMsg && <div className="p-3 rounded-xl bg-emerald-50 text-[#2E7D4F] text-xs font-bold">{savedMsg}</div>}

        <form onSubmit={handleSave} className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-[#806D5E]">Full Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] text-sm" />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#806D5E]">Phone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-[#806D5E]">Street</label>
            <input value={address.street || ""} onChange={(e) => setAddress({ ...address, street: e.target.value })} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] text-sm" />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#806D5E]">City</label>
            <input value={address.city || ""} onChange={(e) => setAddress({ ...address, city: e.target.value })} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] text-sm" />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#806D5E]">Postal Code</label>
            <input value={address.postalCode || ""} onChange={(e) => setAddress({ ...address, postalCode: e.target.value })} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#EAD8C4] bg-[#FFF8F0] text-sm" />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="px-6 py-2.5 rounded-xl bg-[#C7652B] text-white text-sm font-bold hover:bg-[#A9471D]">
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
