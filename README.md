# forge2-qualifier-sadaf

## Project Overview
This is a Trello-style Kanban board built for the forge2-qualifier. 
It features a Laravel (SQLite) backend and a React (Vite) frontend with drag-and-drop support.

## Models Used
- **Hermes (Brain)**: Gemini 3.1 Pro (High) / Gemini 2.5 Flash
- **OpenClaw (Hands)**: Qwen2.5-Coder
*These models were chosen because they provide high intelligence for planning and coding while remaining free/accessible.*

## Setup Instructions

### Backend (Laravel)
1. `cd backend`
2. `cp .env.example .env`
3. `composer install`
4. `php artisan key:generate`
5. `touch database/database.sqlite`
6. `php artisan migrate`
7. `php artisan serve`

### Frontend (React)
1. `cd frontend`
2. `npm install`
3. `npm run dev`

## Deployment & Walkthrough
- **Live URL**: (To be added)
- **Walkthrough Video**: (To be added)