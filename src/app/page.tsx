
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Home() {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();
    setUserEmail(null);
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <nav className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 px-6 py-5 md:px-12">
        <Link href="/" className="text-2xl font-bold text-blue-400">
          SeatSecure
        </Link>

        <div className="flex flex-wrap items-center gap-5 text-sm">
          <Link href="/" className="text-white">Home</Link>
          <Link href="/events" className="text-slate-300 hover:text-blue-400">
            Events
          </Link>

          {userEmail ? (
            <>
              <Link href="/my-bookings" className="text-slate-300 hover:text-blue-400">
                My Bookings
              </Link>
              <button onClick={handleLogout} className="text-red-400">
                Logout
              </button>
            </>
          ) : (
            <Link href="/login" className="text-blue-400">
              Login / Sign Up
            </Link>
          )}
        </div>
      </nav>

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-24 md:grid-cols-2 md:px-12">
        <div>
          <p className="font-semibold uppercase tracking-widest text-blue-400">
            Smart Event Booking Platform
          </p>

          <h1 className="mt-6 text-5xl font-extrabold leading-tight md:text-6xl">
            Your Seat.
            <span className="block text-blue-400">Your Event.</span>
            Your Experience.
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-400">
            Discover exciting events, temporarily hold your seats, and confirm
            your bookings securely with SeatSecure.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <Link
              href="/events"
              className="rounded-lg bg-blue-600 px-7 py-3 font-semibold hover:bg-blue-700"
            >
              Explore Events
            </Link>

            <Link
              href="/my-bookings"
              className="rounded-lg border border-slate-600 px-7 py-3 font-semibold hover:border-blue-400"
            >
              My Bookings
            </Link>
          </div>

          {userEmail && (
            <p className="mt-6 text-sm text-green-400">
              Welcome back! You are logged in.
            </p>
          )}
        </div>

        <div className="rounded-3xl border border-slate-700 bg-slate-900 p-8 shadow-2xl">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-bold">SeatSecure Features</h2>
            <span className="rounded-full bg-green-900 px-3 py-1 text-xs text-green-300">
              Secure Booking
            </span>
          </div>

          <div className="space-y-5">
            <div className="rounded-xl bg-slate-800 p-5">
              <h3 className="font-bold text-blue-400">01. Discover Events</h3>
              <p className="mt-2 text-sm text-slate-400">
                Browse events and check available seats.
              </p>
            </div>

            <div className="rounded-xl bg-slate-800 p-5">
              <h3 className="font-bold text-blue-400">02. Hold Your Seat</h3>
              <p className="mt-2 text-sm text-slate-400">
                Temporarily reserve a seat for two minutes.
              </p>
            </div>

            <div className="rounded-xl bg-slate-800 p-5">
              <h3 className="font-bold text-blue-400">03. Confirm Booking</h3>
              <p className="mt-2 text-sm text-slate-400">
                Confirm or cancel your reservation securely.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-800 px-6 py-7 text-center text-sm text-slate-500">
        © 2026 SeatSecure. Secure your seat, enjoy your event.
      </footer>
    </main>
  );
}
