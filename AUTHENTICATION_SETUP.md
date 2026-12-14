# PantryPal Authentication Setup

## What changed
- Added email/password registration and login APIs.
- Passwords are stored using BCrypt hashes.
- Added stateless JWT authentication (24-hour token lifetime).
- Protected pantry, shopping-list and waste APIs.
- Pantry, shopping and waste records are scoped to the authenticated user.
- On the first successful registration only, legacy rows without an owner are assigned to that first account. Later registrations do not receive those rows.
- Added React login/register screens and logout.

## Important: back up MySQL first
Before starting the updated backend, make a database backup from PowerShell:

```powershell
mysqldump -u root -p pantrypal > pantrypal_backup.sql
```

Enter your MySQL password when prompted. Do not share the backup or password.

## Start backend
Open the backend folder (`pantrypal/pantrypal`) and run:

```powershell
.\mvnw.cmd spring-boot:run
```

The first start adds the `app_users` table and nullable `user_id` columns to existing data tables. It does not delete existing rows.

## Start frontend
Open the `frontend` folder and run:

```powershell
npm install
npm run dev
```

Open `http://localhost:5173` and create your first account. That first account receives the existing pantry, shopping-list and waste records. Create any later accounts only for separate users.

## API endpoints
- `POST /api/auth/register` — `{ "fullName": "Your Name", "email": "you@example.com", "password": "at-least-8-characters" }`
- `POST /api/auth/login` — `{ "email": "you@example.com", "password": "..." }`

The response includes a JWT. The frontend sends it as `Authorization: Bearer <token>` for protected API calls.

## Security notes
- The JWT signing key in `application.properties` is a local-development fallback. Set a long random `PANTRYPAL_JWT_SECRET` environment variable before any deployment.
- Rotate the MySQL password that was present in the uploaded project archive, and keep credentials out of source control. Configure the DB password using an environment variable before deployment.
- This is a learning/MVP implementation. Before public deployment, add HTTPS, stronger validation/rate limiting, secure token storage strategy, and production secret management.
