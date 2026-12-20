# Onboarding - Behavior Rules

How an account's first visit works. For technical details see `/backend/modules/onboarding/`, `/frontend/components/Onboarding/` and the admin trends in `/backend/modules/admin/service.js`.

---

## The welcome page

Until an account has been through it, every signed-in page redirects to `/welcome`, a page inside the normal layout (navbar and sidebar stay). The column that records the visit starts null for everyone.

Egridna: the page is a short survey, with the hedgehog talking. First the loop of the app (finish one thing, get coins, buy a treat), then three questions: interests, when the person is free, and favourite treats. The last step offers matching habits (three picked ahead, at least three needed), up to two first tasks due today, and rewards; the lists and the matching are in `frontend/constants/welcomeSurvey.ts`, the names in `backend/modules/rewards/suggestionNames.json`. The answers themselves are not stored. **Start** sends the `empty` starter with what is picked and opens Today; **Skip**, on any step, sends it with nothing. Once recorded, `/welcome` redirects to Today, unless it is opened with `?replay` (the button on the About page), where skipping saves nothing. The demo account never sees it.

After the guide, Today shows a hopping "Start" sign over the first thing to press until one thing has been done (`utils/startHint.ts`, kept on the device).

## Empty states

Pages that are empty for a new account offer one-click starters under their usual buttons:

| Page   | Starters                                           |
| ------ | -------------------------------------------------- |
| Areas  | Home, Work, Health, Family (an area with that name) |
| Habits | Morning walk, Read 20 minutes (daily), Weekly review (weekly); the new habit opens so the schedule can be changed |

---

## Data model and API

- `users.onboarding_starter`: set when the welcome page is finished or skipped (`empty`; the API also accepts `household`, `work-side`, `studying` and `simple`). Null until then, for existing accounts too, so everyone sees the page once.
- `users.onboarded_at`: when the welcome page was done with. Set together with `onboarding_starter`.
- `tasks.example_of`: the starter key while a task seeded through the API is an untouched example.
- `GET /api/current_user` and `GET /api/profile` include both user columns (`null` until set).
- `POST /api/onboarding/starter` with `{ key: "empty" }` and, if picked, `habits` (with `times` a week, `time_of_day`, `coins`), `tasks` and `rewards` (what the welcome page sends) records the visit; an open task or a reward with the same name is not added twice; with `{ key, areas, habits, note }` it seeds a starter in one transaction (areas with colour, goal and projects, tasks with relative due dates such as `today`, `tomorrow`, `+3d`, `sat`, `next-week`, habits, a note; same-name areas, projects and habits are reused), sets both columns and returns `{ onboarding_starter, onboarded_at, created: { areas, goals, projects, tasks, habits, notes, rewards } }`. Unknown keys and oversized payloads are 400. Hosted plan limits apply to projects, tasks and notes.
- `GET /api/onboarding/examples` returns `{ count }` of untouched, unfinished examples; `DELETE /api/onboarding/examples` removes them and returns `{ removed }`.


## Admin numbers

The admin overview's trends block carries an `onboarding` object:

| Field        | Meaning                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------- |
| `new_users`  | Signups in the last 7 days                                                               |
| `first_plan` | Of those, how many have a day plan with three or more tasks                              |
| `cohort`     | Signups 7 to 14 days ago                                                                 |
| `three_days` | Of those, how many planned on three different days within seven days of signing up       |

Shown on Admin → Overview as **Planned a first day** and **Kept planning**.
