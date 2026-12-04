"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      if (isSignup) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name } },
        });
        if (error) throw error;
        setMessage("Signup successful! Check your email.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        setMessage("Login successful!");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-8">
        <Link href="/" className="text-blue-400 text-sm">Back to Home</Link>
        <h1 className="mt-6 text-3xl font-bold text-center text-blue-400">SeatSecure</h1>
        <h2 className="mt-3 text-2xl font-semibold text-center">
          {isSignup ? "Create Account" : "Welcome Back"}
        </h2>
        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          {isSignup && (
            <input required value={name} onChange={(e) => setName(e.target.value)}
              placeholder="Full Name" className="w-full rounded-lg bg-slate-800 border border-slate-700 p-3" />
          )}
          <input required type="email" value={email}
            onChange={(e) => setEmail(e.target.value)} placeholder="Email Address"
            className="w-full rounded-lg bg-slate-800 border border-slate-700 p-3" />
          <input required type="password" minLength={6} value={password}
            onChange={(e) => setPassword(e.target.value)} placeholder="Password"
            className="w-full rounded-lg bg-slate-800 border border-slate-700 p-3" />
          <button disabled={loading} type="submit"
            className="w-full rounded-lg bg-blue-600 p-3 font-semibold hover:bg-blue-700">
            {loading ? "Please wait..." : isSignup ? "Create Account" : "Login"}
          </button>
        </form>
        {message && <p className="mt-4 text-center text-sm text-blue-300">{message}</p>}
        <p className="mt-6 text-center text-sm text-slate-400">
          {isSignup ? "Already have an account?" : "Don't have an account?"}{" "}
          <button type="button" onClick={() => { setIsSignup(!isSignup); setMessage(""); }}
            className="text-blue-400 font-semibold">
            {isSignup ? "Login" : "Sign Up"}
          </button>
        </p>
      </div>
    </main>
  );
}