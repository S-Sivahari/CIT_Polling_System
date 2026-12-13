# PollFlow (CIT Polling System)

Polls and attendance for Chennai Institute of Technology. Staff send a poll to their class sections, students answer it, and staff see and export who did and did not respond.

## What each role can do

| Role | Access |
|---|---|
| Student | See and answer open polls for their own class, and change an answer until the poll closes |
| Faculty | Create polls for their own class, see its responses, export to Excel, fetch LeetCode stats |
| HOD | The same, for every section in the department. One poll can go to several sections |

Faculty also see polls the HOD sent to their class, but only the person who created a poll can edit or delete it.

## How polls work

- **Types:** LeetCode attendance, CodeChef attendance, problems solved, hackathon, G-Form and general.
- **Target:** all students, boys or girls.
- **Publish later:** students cannot see the poll until the chosen time.
- **Deadline:** the poll disappears for students. Staff can still see it.
- **Auto-delete:** 1 to 14 days after publishing, or permanent. The poll **and its responses** are deleted, so export first. Expired polls are removed the next time any staff member has a dashboard open.
- **Editing:** once someone has answered, existing options are locked. New ones can be added at the end.
- Dashboards refresh every 15 seconds while the tab is open.

## Setup

You need Node.js 18.17 or newer, a Supabase project and a Google OAuth client.

1. **Install:** `npm install`
2. **Database:** open the Supabase SQL editor, paste `supabase/setup.sql` and run it. It creates the tables, or updates older PollFlow tables without deleting rows.
3. **People:** fill `classes` first, then `staffs` and `students`, using the Supabase table editor or its CSV import.
   - Sign-in works only for emails in `staffs` or `students`.
   - `staffs.designation` is `HOD`, `CA` (class advisor) or `CDC`. Everyone except `HOD` gets the faculty dashboard.
   - A student belongs to the class with the same `department`, `section` and `year`.
   - Faculty need a `class_id`, or a `department` and `section` that match a class.
4. **Google:** in Google Cloud Console, add `http://localhost:3000/api/auth/callback/google` as an authorised redirect URI. Add your live address too when you deploy.
5. **Settings:** copy `.env.example` to `.env.local` and fill it in.
6. **Run:** `npm run dev`, then open http://localhost:3000

Other commands: `npm run build`, `npm start`, `npm run lint`, `npm run type-check`.

## Security

The browser never talks to the database. Every request goes through `app/api`, which looks up the signed-in person and checks their role and class. `supabase/setup.sql` removes all table access from the public (anon) key.

`SUPABASE_SERVICE_ROLE_KEY` has full access to the database. Keep it in `.env.local` or your host's settings, and never in the code.

## Project layout

```
app/                  Pages and API routes
components/staff/     Dashboard shared by faculty and HOD
components/student/   Student dashboard
lib/poll-rules.ts     Poll rules used by both browser and server
lib/server/           Database access, sign-in checks and poll operations
supabase/setup.sql    Database tables and permissions
types/                Shared types
leetcode_fetcher/     Separate older LeetCode tool, not part of this app
```

Built with Next.js 14, TypeScript, Tailwind CSS, NextAuth and Supabase.

## Thank You

Thank you Ma'am and to all colleagues for the opportunity to work on this project. We appreciate your guidance, support, and the platform to build something meaningful for Chennai Institute of Technology.

## License
This project is proprietary and confidential.
