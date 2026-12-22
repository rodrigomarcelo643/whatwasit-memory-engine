# WHATWASIT? Database Setup (XAMPP MySQL / MariaDB)

This folder contains the MySQL/MariaDB SQL files for the Pure PHP backend (`../backend/`).

## Files
- `001_schema.sql` — Creates `whatwasit_db` and all 12 relational tables (users, bearer tokens, OTP password resets, expandable vault spaces, memories with FULLTEXT recall index, tags, collections, connections, resurfacing prompts, and per-space memory books).
- `002_seed.sql` — Optional demo data (default Vault Spaces, sample captures including OJT Hours & Fitness, collections, connections, and resurfacing prompts).

## Option A — Import via phpMyAdmin (XAMPP)
1. Start **Apache** and **MySQL** in XAMPP Control Panel.
2. Open `http://localhost/phpmyadmin`.
3. Click **Import** → choose `database/001_schema.sql` → click **Go**.
4. *(Optional)* Click **Import** → choose `database/002_seed.sql` → click **Go**.

## Option B — Import via PowerShell / MySQL CLI
```powershell
C:\xampp\mysql\bin\mysql.exe -u root < database\001_schema.sql
C:\xampp\mysql\bin\mysql.exe -u root < database\002_seed.sql
```

## API Base URL (XAMPP)
Once Apache is running, your Pure PHP API is live at:
`http://localhost/whatwasit-app/backend/api/health`
