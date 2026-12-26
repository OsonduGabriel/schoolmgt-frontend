# PandaEdu web app

Frontend of PandaEdu, a school record system for several schools. React 18, Vite 5, React Router 7, Axios and plain CSS. The API is in the `schoolmgt-backend` repository.

## Run it locally

1. Install Node.js 20 or newer, then `npm install`
2. Copy `.env.example` to `.env` and set `VITE_API_URL`. The example points at the live server; for local work use `http://localhost:3000/api/v1`.
3. `npm run dev`, then open http://localhost:5173

| Command | Does |
|---|---|
| `npm run dev` | Development server |
| `npm test` | Report card layout tests |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Serves the build |

## Environment variables

`VITE_` values are built into the public files: never put secrets in them. Rebuild after changing one.

| Name | Purpose |
|---|---|
| `VITE_API_URL` | API address including `/api/v1` |
| `VITE_STUDENT_ACCESS` | `open` shows the student login options. Set `STUDENT_ACCESS=open` on the API too |

## Deploy on Vercel

Pushing to `main` deploys. `vercel.json` sends every path to `index.html` so that refreshing a page works. The API's `CORS_ORIGINS` must contain the site's exact address.

## Using the app

**School admin, first setup**

Open **School profile** first: motto, address, telephone, email and logo appear at the top of every report card.

1. **Classes** and **Subjects**: add them.
2. **Teachers**: add each with their subjects and classes. The password is shown once.
3. **Classes**: choose each class master.
4. **Students**: add them, choosing class and Repeater. Roll No is the last two digits of the admission number.
5. **Grading**: set the scheme, then each class's subjects and coefficients.

**Each term**

1. Teachers enter marks and remarks under **Results**.
2. Class master or admin, **Results > Discipline & attendance**: click **Mark all present**, enter the number of times each absent student was away, add any discipline, and **Save**. Empty boxes print blank.
3. Admin, **Results > Term details**: place, date issued, resumption date.
4. Admin, **Results > Report cards**: view and print one student or the whole class.

**End of the school year**

The third term card is the annual card. The annual average is the mean of the term averages the student has; 10.00 (the pass mark) or more shows PASSED, otherwise FAILED. The class master or admin can tick **Promote anyway** under **Results > Discipline & attendance** (Third Term). That moves the student up on the Promotion page only: the card still says FAILED, and "promoted on trial" is written on it by hand.

After the last report cards, **Promotion**: choose the school year that ended, a class and the class it moves up to, mark who repeats or leave out, then **Promote**. Do each class once, in any order. **Undo** reverses a mistake. For the final year, make a class such as "Leavers 2026" and move them there. Do not move students by editing their records, because that keeps no record of the old year.

The daily **Attendance** page is a separate register; its records are not added to the card.

**Your own card design:** upload an Excel file under **Results > Card designs**, check the import notes, edit it if needed, then click **Use**.

## Code map

```text
src/
  api/          one file per part of the API (api.js adds the token, ends expired sessions)
  components/   layouts, dialogs, route protection
  context/      signed-in user
  layout/       draws report cards from a layout description
  pages/        super, admin, teacher, results, attendance, student
  styles/       index.css
tests/
```

Role home pages: `/super`, `/admin`, `/teacher`, `/student`.
