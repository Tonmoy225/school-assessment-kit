# School Exam and Result System

- Live demo:https://school-assessment-kit.vercel.app/
- API:https://school-assessment-kit.onrender.com

The API runs on a free plan, so the first request after a quiet period can take about a minute.

## Test logins (password: `Pass1234`)

| Role | Email |
|---|---|
| Admin | admin@school.test |
| Teacher (Bangla, English) | teacher1@school.test |
| Teacher (Math) | teacher2@school.test |
| Student | student1@school.test |
| Teacher(CSE) | itonmoy92@gmail.com |
| Student | tonystark@gmail.com |

## Setup

Node.js and a PostgreSQL database are needed.

`api/.env`:

    DATABASE_URL="postgresql://..."
    JWT_SECRET="a-long-random-string"

Run the API (port 4000):

    cd api
    npm install
    npx prisma migrate deploy
    npx ts-node src/seed.ts
    npm run start:dev

Run the web app (port 3000):

    cd web
    npm install
    npm run dev

Tests: `cd api && npm test`

## Database design

- `User`: login and role (admin, teacher, student).
- `SchoolClass`, `Student`, `Subject`: each subject has full marks, pass marks and one teacher.
- `Exam`, `Mark`: one mark per exam, student and subject (unique constraint).
- `Result`: snapshot saved at publish time, so later setup changes do not alter published results.

## Main decisions

- A global guard protects every route; only login is public.
- Grading rules are pure functions, so they are easy to test.
- A student fails a subject when absent, below pass marks, or below 33%.
- Only submitted marks count. Saving a draft again makes that subject missing until resubmitted.
- Saving marks and publishing use serializable transactions.

## CSV import (bonus)

On the marks page, upload a file with `roll,marks` columns (`A` for absent). Errors are listed row by row and nothing is imported until the file is clean.

## Not finished

- Teacher accounts and exams cannot be edited or deleted.
- The token is kept in localStorage; an httpOnly cookie would be safer.
- Login has no rate limit.
