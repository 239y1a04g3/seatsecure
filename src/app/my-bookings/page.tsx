"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Booking = {
  id: string;
  status: string;
  created_at: string;
  hold_expires_at: string | null;
  events: {
    title: string;
    venue: string | null;
    event_date: string;
  } | null;
};

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadBookings() {
      const { data: authData } = await supabase.auth.getUser();

      if (!authData.user) {
        setMessage("Please login to view your bookings.");
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("bookings")
        .select(`
          id,
          status,
          created_at,
          hold_expires_at,
          events (
            title,
            venue,
            event_date
          )
        `)
        .order("created_at", { ascending: false });

      if (error) {
        setMessage(error.message);
      } else {
        setBookings((data || []) as unknown as Booking[]);
      }

      setLoading(false);
    }

    loadBookings();
  }, []);

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6">
      <nav className="flex justify-between items-center border-b border-slate-800 pb-5">
        <Link href="/" className="text-2xl font-bold text-blue-400">
          SeatSecure
        </Link>

        <div className="flex gap-5">
          <Link href="/" className="text-slate-300">Home</Link>
          <Link href="/events" className="text-slate-300">Events</Link>
        </div>
      </nav>

      <section className="max-w-4xl mx-auto py-10">
        <h1 className="text-4xl font-bold">My Bookings</h1>
        <p className="mt-3 text-slate-400">
          View your event booking history and status.
        </p>

        {loading && <p className="mt-8">Loading bookings...</p>}

        {message && (
          <p className="mt-8 text-yellow-400">{message}</p>
        )}

        {!loading && !message && bookings.length === 0 && (
          <p className="mt-8 text-slate-400">
            You have no bookings yet.
          </p>
        )}

        <div className="mt-8 grid gap-5">
          {bookings.map((booking) => (
            <div
              key={booking.id}
              className="rounded-xl border border-slate-700 bg-slate-900 p-6"
            >
              <h2 className="text-2xl font-bold text-blue-400">
                {booking.events?.title || "Event"}
              </h2>

              <p className="mt-3 text-slate-300">
                Venue: {booking.events?.venue || "Not specified"}
              </p>

              <p className="mt-2 text-slate-300">
                Event Date:{" "}
                {booking.events
                  ? new Date(booking.events.event_date).toLocaleString()
                  : "Not available"}
              </p>

              <p className="mt-3 text-slate-400 text-sm">
                Booked On: {new Date(booking.created_at).toLocaleString()}
              </p>

              <p className="mt-3">
                Status:{" "}
                <span
                  className={
                    booking.status === "confirmed"
                      ? "text-green-400 font-bold"
                      : booking.status === "held"
                      ? "text-yellow-400 font-bold"
                      : "text-slate-400 font-bold"
                  }
                >
                  {booking.status.toUpperCase()}
                </span>
              </p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}