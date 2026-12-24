# העלאת KRIMEAL לענן (Vercel)

הכול בחשבון Vercel אחד:

| חלק | איפה |
|---|---|
| השרת (Express) | פרויקט Vercel מהתיקייה `backend` |
| האתר (Next.js) | פרויקט Vercel מהתיקייה `frontend` |
| מסד הנתונים | Neon, נוצר מתוך Vercel › Storage |
| תמונות | Vercel Blob, נוצר מתוך Vercel › Storage |

את הפקודות מריצים ב-**cmd** (לא PowerShell), מהתיקייה `krimeal`.

---

## שלב 0: עדכון החבילות של השרת (פעם אחת)

```
cd backend
npm uninstall @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
npm install @vercel/blob
cd ..
git add -A
git commit -m "Ready for Vercel"
git push
```

## שלב 1: פרויקט השרת

1. נכנסים ל-vercel.com ומתחברים עם GitHub.
2. **Add New › Project**, ובוחרים את המאגר `Krimeal`.
3. **Root Directory**: לוחצים Edit ובוחרים `backend`. ה-Framework יזוהה כ-Express.
4. **Environment Variables**, מוסיפים:
   - `ADMIN_TOKEN` = סיסמת הניהול
   - `STORAGE` = `blob`
   - `DATABASE_SSL` = `true`
   - `FRONTEND_ORIGIN` = `http://localhost:3002` (נעדכן בשלב 3)
5. **Deploy**. (הפריסה הראשונה עוד בלי מסד, זה בסדר.)

## שלב 2: מסד נתונים ותמונות

בפרויקט השרת ב-Vercel:

1. לשונית **Storage › Create Database › Neon** (Postgres). בוחרים אזור קרוב (Frankfurt) ומחברים לפרויקט. Vercel מוסיף לבד את `DATABASE_URL`.
2. שוב **Storage › Create › Blob**, ומחברים לפרויקט. Vercel מוסיף לבד את `BLOB_READ_WRITE_TOKEN`.
3. **Deployments › Redeploy**.
4. בדיקה: `https://<כתובת-השרת>.vercel.app/api/health` צריך להחזיר `{"ok":true}`.
   בפעם הראשונה השרת גם יוצר את כל הטבלאות.

## שלב 3: פרויקט האתר

1. **Add New › Project**, שוב המאגר `Krimeal`, והפעם **Root Directory** = `frontend`.
2. **Environment Variables**:
   - `NEXT_PUBLIC_API_URL` = `https://<כתובת-השרת>.vercel.app` (בלי `/` בסוף)
3. **Deploy**.
4. חוזרים לפרויקט השרת › **Settings › Environment Variables**, ומעדכנים:
   - `FRONTEND_ORIGIN` = `https://<כתובת-האתר>.vercel.app,http://localhost:3002`
   
   ואז **Redeploy** לשרת.

## שלב 4: העברת הנתונים הקיימים מ-Docker

Docker צריך לפעול (`docker compose up -d`).

**א. המנות, הקטגוריות והחדרים**

1. ייצוא מה-Docker:
   ```
   docker compose exec -T db pg_dump -U krimeal -d krimeal --no-owner --no-acl --clean --if-exists > krimeal.sql
   ```
2. הכתובת של המסד בענן: ב-Vercel › Storage › המסד › לשונית **.env.local** › מעתיקים את `DATABASE_URL_UNPOOLED`.
3. ייבוא לענן (מחליף את מה שיש שם):
   ```
   psql "הכתובת-שהעתקת" -f krimeal.sql
   ```

**ב. התמונות**

1. מעתיקים את התמונות מה-Docker לתיקייה:
   ```
   docker compose cp backend:/app/uploads ./uploads-export
   ```
2. מעלים אותן ל-Blob ומעדכנים את הכתובות במסד:
   ```
   cd backend
   set DATABASE_URL=הכתובת-של-המסד-בענן
   set BLOB_READ_WRITE_TOKEN=הטוקן-מ-Vercel-Storage-Blob
   node scripts/move-images-to-blob.js ..\uploads-export
   cd ..
   ```
   את `BLOB_READ_WRITE_TOKEN` מעתיקים מ-Vercel › Storage › ה-Blob › **.env.local**.

3. התיקייה `uploads-export` והקובץ `krimeal.sql` לא עולים לגיטהב (הם ב-`.gitignore`). אחרי שהכול עובד אפשר למחוק אותם.

> **אם יש שגיאת `unable to get local issuer certificate`** בהרצת הסקריפט: זה מסנן האינטרנט (NetFree).
> מורידים את תעודת האבטחה של NetFree מהאתר שלהם, ומריצים לפני הסקריפט:
> `set NODE_EXTRA_CA_CERTS=C:\הנתיב\לתעודה.crt`

---

## אחרי ההעלאה

- כל `git push` מעדכן את השרת ואת האתר בענן לבד.
- ה-Docker במחשב ממשיך לעבוד כמו קודם, עם מסד ותמונות משלו, לניסויים.
- המנות שמוסיפים מעכשיו: דרך עמוד הניהול באתר שבענן.
