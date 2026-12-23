# MomBae — A Little Voice. A Lifetime of Love.

An emotionally engaging, responsible pregnancy companion application.

## Phase 1: Foundation (Implemented)
- **Backend**: FastAPI, SQLAlchemy 2.0, Alembic migrations, JWT authentication, password hashing (PBKDF2-SHA256 / bcrypt via passlib or argon2), pregnancy calculator service, User / PregnancyProfile / UserPreferences models & APIs.
- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, Framer Motion, Lucide React, MomBae Design System, 12-module responsive navigation sidebar, Login, Register, Forgot Password, Pregnancy Onboarding, My Profile, and Settings.

## Quick Start

### Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

### Frontend
```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

### Tests
```powershell
cd backend
pytest -v
```
