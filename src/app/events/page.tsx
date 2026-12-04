
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type EventItem = {
  id: string;
  title: string;
  description: string | null;
  venue: string | null;
  event_date: string;
  capacity: number;
};

type Booking = {
  id: string;
  event_id: string;
  status: "held" | "confirmed" | "cancelled" | "expired";
  hold_expires_at: string | null;
  created_at?: string;
};

type Availability = {
  total_seats: number;
  confirmed_seats: number;
  held_seats: number;
  available_seats: number;
};

export default function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [bookings, setBookings] = useState<Record<string, Booking>>({});
  const [availability, setAvailability] = useState<Record<string, Availability>>({});
  const [availabilityError, setAvailabilityError] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [venue, setVenue] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [capacity, setCapacity] = useState("50");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyEventId, setBusyEventId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const refreshData = useCallback(async () => {
    setLoading(true);
    setAvailabilityError("");

    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError) {
      console.error("Auth error:", authError);
    }

    const user = authData.user;
    setUserId(user?.id || null);

    const { data: eventData, error: eventError } = await supabase
      .from("events")
      .select("*")
      .order("event_date", { ascending: true });

    if (eventError) {
      setMessage(eventError.message);
      setLoading(false);
      return;
    }

    const eventList = (eventData || []) as EventItem[];
    setEvents(eventList);

    if (user) {
      const { data: bookingData, error: bookingError } = await supabase
        .from("bookings")
        .select("id,event_id,status,hold_expires_at,created_at")
        .in("status", ["held", "confirmed"])
        .order("created_at", { ascending: false });

      if (bookingError) {
        setMessage(bookingError.message);
      } else {
        const bookingMap: Record<string, Booking> = {};

        (bookingData || []).forEach((booking: Booking) => {
          if (!bookingMap[booking.event_id]) {
            bookingMap[booking.event_id] = booking;
          }
        });

        setBookings(bookingMap);
      }
    } else {
      setBookings({});
    }

    const availabilityResults = await Promise.all(
      eventList.map(async (event) => {
        const { data, error } = await supabase.rpc(
          "get_event_availability",
          { p_event_id: event.id }
        );

        if (error) {
          console.error("Availability error:", error);
          return {
            id: event.id,
            result: null,
            error: error.message,
          };
        }

        const result = Array.isArray(data) ? data[0] : data;

        if (!result) {
          console.error("Availability returned empty data for:", event.id);
          return {
            id: event.id,
            result: null,
            error: "The availability function returned no data.",
          };
        }

        return {
          id: event.id,
          result: result as Availability,
          error: null,
        };
      })
    );

    const availabilityMap: Record<string, Availability> = {};
    const errors: string[] = [];

    availabilityResults.forEach((item) => {
      if (item.result) {
        availabilityMap[item.id] = item.result;
      }

      if (item.error) {
        errors.push(item.error);
      }
    });

    setAvailability(availabilityMap);
    setAvailabilityError(errors.length ? errors.join(" | ") : "");
    setLoading(false);
  }, []);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  async function createEvent(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    const { data } = await supabase.auth.getUser();

    if (!data.user) {
      setMessage("Please login before creating an event.");
      return;
    }

    if (!eventDate) {
      setMessage("Please select an event date and time.");
      return;
    }

    if (Number(capacity) <= 0) {
      setMessage("Capacity must be greater than zero.");
      return;
    }

    setSaving(true);

    const { error } = await supabase.from("events").insert({
      organizer_id: data.user.id,
      title,
      description,
      venue,
      event_date: new Date(eventDate).toISOString(),
      capacity: Number(capacity),
    });

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Event created successfully!");
      setTitle("");
      setDescription("");
      setVenue("");
      setEventDate("");
      setCapacity("50");
      await refreshData();
    }

    setSaving(false);
  }

  async function holdSeat(eventId: string) {
    setBusyEventId(eventId);
    setMessage("");

    const { data, error } = await supabase.rpc("create_booking_hold", {
      p_event_id: eventId,
      p_idempotency_key: crypto.randomUUID(),
    });

    if (error) {
      setMessage(error.message);
    } else {
      const result = Array.isArray(data) ? data[0] : data;
      const booking = result as Booking;

      setMessage(
        booking.status === "held"
          ? "Seat held for 2 minutes! Confirm your booking soon."
          : `Booking status: ${booking.status}`
      );

      await refreshData();
    }

    setBusyEventId(null);
  }

  async function confirmBooking(bookingId: string, eventId: string) {
    setBusyEventId(eventId);
    setMessage("");

    const { data, error } = await supabase.rpc("confirm_booking", {
      p_booking_id: bookingId,
    });

    if (error) {
      setMessage(error.message);
    } else {
      const result = Array.isArray(data) ? data[0] : data;
      const booking = result as Booking;

      setMessage(
        booking.status === "confirmed"
          ? "Booking confirmed successfully!"
          : `Your booking status is ${booking.status}.`
      );

      await refreshData();
    }

    setBusyEventId(null);
  }

  async function cancelBooking(bookingId: string, eventId: string) {
    setBusyEventId(eventId);
    setMessage("");

    const { error } = await supabase.rpc("cancel_booking", {
      p_booking_id: bookingId,
    });

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Booking cancelled successfully!");
      await refreshData();
    }

    setBusyEventId(null);
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6">
      <nav className="flex flex-wrap justify-between items-center gap-4 border-b border-slate-800 pb-5">
        <Link href="/" className="text-2xl font-bold text-blue-400">
          SeatSecure
        </Link>

        <div className="flex gap-5">
          <Link href="/" className="text-slate-300">Home</Link>
          <Link href="/login" className="text-blue-400">Login</Link>
        </div>
      </nav>

      <section className="max-w-5xl mx-auto py-10">
        <h1 className="text-4xl font-bold">Explore Events</h1>

        <p className="text-slate-400 mt-3">
          Discover upcoming events and book your seats securely.
        </p>

        {userId ? (
          <div className="mt-10 rounded-xl border border-slate-700 bg-slate-900 p-6">
            <h2 className="text-2xl font-bold text-blue-400">
              Create New Event
            </h2>

            <form onSubmit={createEvent} className="mt-6 space-y-4">
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Event Title"
                className="w-full rounded-lg bg-slate-800 border border-slate-700 p-3"
              />

              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Event Description"
                className="w-full rounded-lg bg-slate-800 border border-slate-700 p-3"
              />

              <input
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="Event Venue"
                className="w-full rounded-lg bg-slate-800 border border-slate-700 p-3"
              />

              <label className="block text-sm text-slate-300">
                Event Date and Time
              </label>

              <input
                required
                type="datetime-local"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full rounded-lg bg-slate-800 border border-slate-700 p-3"
              />

              <input
                required
                type="number"
                min="1"
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                placeholder="Total Seats"
                className="w-full rounded-lg bg-slate-800 border border-slate-700 p-3"
              />

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-lg bg-blue-600 p-3 font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? "Creating..." : "Create Event"}
              </button>
            </form>
          </div>
        ) : (
          <p className="mt-8 text-yellow-400">
            Please login to create events and book seats.
          </p>
        )}

        {message && (
          <p className="mt-5 text-center text-blue-300">{message}</p>
        )}

        {availabilityError && (
          <div className="mt-5 rounded-lg border border-red-500 bg-red-950 p-4 text-sm text-red-300">
            Availability Error: {availabilityError}
          </div>
        )}

        <h2 className="text-2xl font-bold mt-12">Available Events</h2>

        {loading && <p className="mt-5">Loading events...</p>}

        {!loading && events.length === 0 && (
          <p className="mt-5 text-slate-400">No events available yet.</p>
        )}

        <div className="grid gap-6 mt-6 md:grid-cols-2">
          {events.map((event) => {
            const booking = bookings[event.id];
            const seats = availability[event.id];

            return (
              <div
                key={event.id}
                className="rounded-xl border border-slate-700 bg-slate-900 p-6"
              >
                <h3 className="text-2xl font-bold text-blue-400">
                  {event.title}
                </h3>

                <p className="mt-3 text-slate-300">
                  {event.description}
                </p>

                <p className="mt-3 text-sm text-slate-400">
                  Venue: {event.venue || "Not specified"}
                </p>

                <p className="mt-2 text-sm text-slate-400">
                  Date: {new Date(event.event_date).toLocaleString()}
                </p>

                <div className="mt-5 rounded-lg bg-slate-800 p-4 text-sm">
                  <p>Total Seats: {seats?.total_seats ?? event.capacity}</p>

                  <p className="mt-1">
                    Confirmed: {seats?.confirmed_seats ?? "Not available"}
                  </p>

                  <p className="mt-1">
                    Temporary Holds: {seats?.held_seats ?? "Not available"}
                  </p>

                  <p className="mt-1 font-bold text-green-400">
                    Available: {seats?.available_seats ?? "Not available"}
                  </p>
                </div>

                {userId && (
                  <div className="mt-5 space-y-3">
                    {!booking && (
                      <button
                        onClick={() => holdSeat(event.id)}
                        disabled={
                          busyEventId === event.id ||
                          (seats?.available_seats ?? 0) <= 0
                        }
                        className="w-full rounded-lg bg-blue-600 p-3 font-semibold hover:bg-blue-700 disabled:opacity-50"
                      >
                        {busyEventId === event.id
                          ? "Please wait..."
                          : "Hold 1 Seat"}
                      </button>
                    )}

                    {booking?.status === "held" && (
                      <>
                        <p className="text-yellow-400 text-sm">
                          Seat held. Please confirm within 2 minutes.
                        </p>

                        <button
                          onClick={() => confirmBooking(booking.id, event.id)}
                          disabled={busyEventId === event.id}
                          className="w-full rounded-lg bg-green-600 p-3 font-semibold hover:bg-green-700 disabled:opacity-50"
                        >
                          Confirm Booking
                        </button>

                        <button
                          onClick={() => cancelBooking(booking.id, event.id)}
                          disabled={busyEventId === event.id}
                          className="w-full rounded-lg border border-red-500 p-3 text-red-400 disabled:opacity-50"
                        >
                          Cancel Hold
                        </button>
                      </>
                    )}

                    {booking?.status === "confirmed" && (
                      <>
                        <p className="text-green-400 font-semibold">
                          Booking Confirmed!
                        </p>

                        <button
                          onClick={() => cancelBooking(booking.id, event.id)}
                          disabled={busyEventId === event.id}
                          className="w-full rounded-lg border border-red-500 p-3 text-red-400 disabled:opacity-50"
                        >
                          Cancel Booking
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <button
          onClick={() => void refreshData()}
          className="mt-8 rounded-lg border border-blue-500 px-5 py-3 text-blue-300"
        >
          Refresh Events
        </button>
      </section>
    </main>
  );
}
