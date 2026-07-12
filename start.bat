@echo off
echo Starting Smart Waste Management System...

:: Start the ML Service
start cmd /k "cd ml-service && python -m uvicorn app:app --port 8000"

:: Start the Node Backend
start cmd /k "cd backend && node server.js"

:: Start the React Frontend
start cmd /k "cd frontend && npm run dev"

echo All services are starting up in separate windows!
echo Once the frontend initializes, open http://localhost:5173 in your browser.
