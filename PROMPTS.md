# AI Prompts and Corrections – SeatSecure

## Project Description
SeatSecure is an event booking application built using Next.js, TypeScript, and Supabase.

## Prompts Used
- Build an event booking application with user authentication.
- Create events with title, venue, date, description, and seat capacity.
- Display events and available seats.
- Implement temporary seat holds with a two-minute expiry.
- Implement booking confirmation and cancellation.
- Create a My Bookings page.
- Implement database-side booking logic to prevent overbooking.
- Deploy the application using Vercel.

## AI Mistakes and Corrections
1. The homepage was accidentally replaced with the login page. It was corrected by restoring the homepage in src/app/page.tsx.
2. Supabase initially returned permission errors. Database permissions and Row Level Security policies were reviewed and corrected.
3. The GitHub repository remote was corrected to the intended SeatSecure repository.
4. Vercel deployment required adding the Supabase environment variables.

## Testing Performed
- Login
- Event listing
- Event creation
- Temporary seat hold
- Booking confirmation
- Booking cancellation
- Seat availability updates
- Live deployment basic booking flow

## Known Limitations
- Hold expiry is handled lazily by database functions; a scheduled background sweeper has not been configured.
- Concurrent booking and idempotency behavior need additional independent testing.
