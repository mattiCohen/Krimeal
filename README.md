# KRIMEAL · Moti. Mati. Meal.

מסעדת הבוטיק של משפחת קרימלובסקי: אתר המתכונים שלנו, בסגנון של מסעדה.

| שכבה | טכנולוגיה | ענן |
|---|---|---|
| מסד נתונים | PostgreSQL | AWS RDS |
| צד שרת | Node.js + Express | AWS Elastic Beanstalk |
| תמונות | S3 (העלאה ישירה בכתובת חתומה) | AWS S3 |
| צד לקוח | Next.js (App Router) + CSS רספונסיבי | Vercel |

## מבנה הפרויקט

```
backend/    API ב-Express
  migrations/             מבנה המסד. השרת מריץ קבצים חדשים לבד בכל הפעלה
  src/index.js            נקודת הכניסה
  src/routes/recipes.js   מתכונים (קריאה פתוחה, כתיבה לניהול בלבד)
  src/routes/areas.js     מקומות הישיבה: המטבח, הסלון והמרפסת, עם גלריה
  src/routes/categories.js קטגוריות התפריט וסדר ההצגה שלהן
  src/routes/uploads.js   כתובת חתומה להעלאת תמונה ל-S3
  scripts/migrate.js      מריץ את קובצי ה-migrations בלי להפעיל את השרת
frontend/   אתר Next.js
  app/page.js                 דף הבית
  app/menu/page.js            התפריט, בסגנון תפריט מסעדה לפי קטגוריות
  app/areas/[slug]/page.js    עמוד חדר: גלריה והמנות שמגישים בו
  app/menu/[id]/page.js       עמוד מתכון
  app/chefs-selection/page.js ספיישל השף
  app/admin/page.js           ניהול: הוספה ועריכה של מנות ותמונות
aws/        הגדרות CORS ומדיניות קריאה ל-S3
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

## פריסה ל-AWS (מסד נתונים + שרת)

1. **RDS**: יוצרים מסד PostgreSQL. ב-Security Group פותחים פורט 5432 רק לשרת (Elastic Beanstalk).
2. **S3**: יוצרים bucket בשם `krimeal-images`.
   - Permissions › Block public access: מבטלים את החסימה של bucket policies בלבד.
   - Bucket policy: התוכן של `aws/s3-bucket-policy.json`. הוא מאפשר קריאה רק לתיקייה `recipes/`.
   - CORS: התוכן של `aws/s3-cors.json`, עם כתובת האתר ב-Vercel.
3. **Elastic Beanstalk**: סביבה מסוג Node.js. מעלים את תיקיית `backend` (zip), או מריצים `eb init` ואחר כך `eb deploy`.
   - Configuration › Environment properties: כל המשתנים מ-`.env.example`, עם `DATABASE_SSL=true`.
   - ל-Instance profile של הסביבה מוסיפים הרשאת `s3:PutObject` על `arn:aws:s3:::krimeal-images/recipes/*`.
4. מריצים פעם אחת את `npm run db:migrate` מול ה-RDS, למשל ממחשב שקיבל גישה זמנית ל-Security Group.
5. כדאי לשים את השרת מאחורי HTTPS, עם תעודה מ-ACM על ה-Load Balancer של הסביבה. Vercel מגיש את האתר ב-HTTPS, ודפדפנים חוסמים קריאות ממנו לשרת ב-HTTP.

## פריסה ל-Vercel (צד לקוח)

1. מעלים את הפרויקט ל-GitHub ומייבאים אותו ל-Vercel.
2. **Root Directory**: `frontend`.
3. Environment Variables: `NEXT_PUBLIC_API_URL=https://api.your-domain.com`.
4. בשרת מעדכנים `FRONTEND_ORIGIN=https://your-site.vercel.app`, ואת אותה כתובת ב-CORS של S3.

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
