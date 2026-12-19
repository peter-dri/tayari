# Tayari — Your process, handled.

Tayari connects students, individuals and businesses with attachments, internships, partners, sponsors and clients, and coordinates the process for them.

## How it works

1. A client picks a service and submits a short request at `/request` (no account needed) and gets a reference number.
2. They're sent to WhatsApp (or email) with a pre-filled message quoting the reference.
3. Staff see the request at `/admin`, chat with the client, agree on scope and fee, and send M-Pesa payment details from the request page.
4. Staff record the M-Pesa code, mark it paid, and move it through: New → Contacted → Agreed → Paid → In progress → Completed / Closed.
5. Clients can check status any time at `/track` with their reference and phone number.

> Passport follow-up: Tayari only follows up on applications the client has already made themselves. We never process applications or collect government fees.

## Stack

- Next.js 16 (App Router, Server Actions), TypeScript, Tailwind CSS v4. Installable to a phone's home screen.
- Supabase: Postgres, Auth for staff, row-level security.
- Host on Vercel (free tier is enough to start).

## Setup

1. Create a Supabase project, open the SQL editor, and run [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql).
2. In Supabase > Authentication > Users, add each staff member (email + password), then make them staff:
   ```sql
   insert into public.staff (user_id, full_name, role)
   select id, 'Full Name', 'admin' from auth.users where email = 'person@example.com';
   ```
   Also turn off public sign-ups: Authentication > Sign In / Providers > disable "Allow new users to sign up".
3. `cp .env.example .env.local` and fill it in.
4. `npm install` then `npm run dev` and open http://localhost:3000.

## Project layout

```
src/app/page.tsx                 Home page
src/app/request/                 Request form + confirmation (WhatsApp hand-off)
src/app/track/                   Status lookup
src/app/admin/login/             Staff login
src/app/admin/(dash)/            Staff dashboard and request detail
src/lib/services.ts              Service list and statuses
src/proxy.ts                     Keeps logged-out visitors out of /admin
supabase/migrations/             Database schema
```

## Roadmap

- [ ] M-Pesa STK push (Daraja) so clients pay from a prompt and payments are confirmed automatically
- [ ] WhatsApp/SMS notifications on status changes
- [ ] Public opportunities board (attachments, internships, sponsorships)
- [ ] Network directory of partner organisations, companies and sponsors, linked to requests
- [ ] File uploads (CVs, pitch decks)
