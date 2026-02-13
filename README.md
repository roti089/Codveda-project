# Codveda Projects (Levels 1–3)

This contains my Codveda tasks across multiple levels.

## Level 1 – CodeForm (Static + JS)
- Multi-page static website using HTML & CSS
- JavaScript interactivity

## Level 2 – Layouts + To-Do
- Responsive layout using Flexbox + Grid
- TickList with localStorage

## Level 3 – Full-Stack 
A full-stack CRUD app with authentication.

### Stack
- Node.js + Express (REST API)
- MongoDB (Mongoose)
- JWT Authentication + bcrypt password hashing
- React frontend

### Features
- Register / Login (JWT)
- CRUD Notes
- Tag + Priority
- Search
- Clear completed

### Run it
Backend:
1. `cd Codveda Level 3/taskhub-api`
2. `npm i`
3. create `.env` with `JWT_SECRET`
4. `npm run dev`

Frontend:
1. `cd Codveda Level 3/taskhub-web`
2. `npm i`
3. `.env` => `VITE_API=http://localhost:5000/api`
4. `npm run dev`
