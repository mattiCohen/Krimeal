# KRIMEAL · Moti. Mati. Meal.

מסעדת הבוטיק של משפחת קרימלובסקי: אתר המתכונים שלנו, בסגנון של מסעדה.

| שכבה | טכנולוגיה | ענן |
|---|---|---|
| מסד נתונים | PostgreSQL | Neon (דרך Vercel) |
| צד שרת | Node.js + Express | Vercel |
| תמונות | תיקייה מקומית (Docker) או Vercel Blob | Vercel Blob |
| צד לקוח | Next.js (App Router) + CSS רספונסיבי | Vercel |

## מבנה הפרויקט

```
backend/    API ב-Express
  migrations/             מבנה המסד. השרת מריץ קבצים חדשים לבד בכל הפעלה
  src/index.js            נקודת הכניסה
  src/routes/recipes.js   מתכונים (קריאה פתוחה, כתיבה לניהול בלבד)
  src/routes/areas.js     מקומות הישיבה: המטבח, הסלון והמרפסת, עם גלריה
  src/routes/categories.js קטגוריות התפריט וסדר ההצגה שלהן
  src/routes/uploads.js   העלאת תמונות (תיקייה מקומית או Vercel Blob)
  scripts/migrate.js      מריץ את קובצי ה-migrations בלי להפעיל את השרת
frontend/   אתר Next.js
  app/page.js                 דף הבית
  app/menu/page.js            התפריט, בסגנון תפריט מסעדה לפי קטגוריות
  app/areas/[slug]/page.js    עמוד חדר: גלריה והמנות שמגישים בו
  app/menu/[id]/page.js       עמוד מתכון
  app/chefs-selection/page.js ספיישל השף
  app/admin/page.js           ניהול: הוספה ועריכה של מנות ותמונות
```

## API

| שיטה | נתיב | הרשאה |
|---|---|---|
| GET | `/api/health` | פתוח |
| GET | `/api/recipes?category=&chef=true` | פתוח |
| GET | `/api/recipes/categories` | פתוח |
| GET | `/api/recipes/:id` | פתוח |
| POST / PUT / DELETE | `/api/recipes[/:id]` | ניהול |
| GET | `/api/areas` | פתוח |
| PUT | `/api/areas/:slug` | ניהול |
| POST | `/api/uploads/presign` | ניהול |

פעולות ניהול דורשות את הכותרת `Authorization: Bearer <ADMIN_TOKEN>`.
לכל מנה בתפריט חייבת להיות תמונה. זה נאכף גם במסד הנתונים וגם בשרת.

## הרצה ב-Docker (מומלץ במחשב הביתי)

```bash
copy .env.example .env      # ב-Mac/Linux: cp. ואז לבחור סיסמאות בקובץ .env
docker compose up -d --build
```

- האתר: http://localhost:3002 (או קיצור הדרך `KRIMEAL.url` בשולחן העבודה)
- עמוד הניהול: http://localhost:3002/admin, עם ה-`ADMIN_TOKEN` מקובץ `.env`
- מסד הנתונים ב-pgAdmin: ‏localhost, פורט 5433, משתמש `krimeal`
- התמונות נשמרות ב-volume בשם `uploads`, והמתכונים ב-volume בשם `db-data`. הם נשמרים גם אחרי כיבוי.
- הקונטיינרים עולים לבד בכל פעם ש-Docker Desktop נפתח (`restart: unless-stopped`).

אחרי שינוי בקוד: `docker compose up -d --build`.
עצירה: `docker compose down` (המתכונים לא נמחקים. רק `down -v` מוחק אותם).

## הרצה מקומית

```bash
# 1. מסד נתונים
createdb krimeal

# 2. שרת
cd backend
cp .env.example .env      # לעדכן DATABASE_URL ו-ADMIN_TOKEN
npm install
npm run db:migrate
npm run dev               # http://localhost:8080/api/health

# 3. אתר
cd ../frontend
cp .env.example .env.local
npm install
npm run dev               # http://localhost:3000
```

עמוד הניהול נמצא ב-`/admin`. מתחברים אליו עם ה-`ADMIN_TOKEN`.

## העלאה לענן

ההוראות המלאות להעלאה ל-Vercel (שרת, אתר, מסד ותמונות) נמצאות ב-[DEPLOY.md](DEPLOY.md).

## עיצוב

| | |
|---|---|
| רקע | `#F3F1EC` |
| טקסט / KRI | `#3E5266` |
| M / EAL | `#6F879C` |
| פעמון | `#7D93A8` |
| לב | `#9EC1DA` |
| פס כהה | `#56697B` |
| גופנים | Montserrat (לוגו ואנגלית), Heebo (עברית) |
