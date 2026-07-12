# Smart Waste Management System

A full-stack Progressive Web Application (PWA) with an AI-powered Garbage Black Spot Detection system.

## Project Structure

This project consists of three main services:
- `/frontend` - React.js (Vite) + Tailwind CSS v4 PWA.
- `/backend` - Node.js + Express.js API Gateway & Firebase Mock.
- `/ml-service` - Python (FastAPI) Microservice for ML clustering & risk predictions.

---

## How to Run The Project

To run this application locally, you will need to start the respective servers. It is recommended to open **two or three separate terminal windows**, one for each service.

### 1. Start the Backend Server (Node.js)
The backend acts as an API for the frontend to fetch real-time complaints and dispatch data to the ML service. 
**Open a terminal and run:**
```bash
cd c:\MANA\smart-waste-management\backend
npm install
npm start
```
*The backend will run on `http://localhost:5000`*

### 2. Start the Frontend Application (React UI)
The frontend handles the interactive Maps, the dashboard analytics, and geo-location uploads.
**Open a second terminal and run:**
```bash
cd c:\MANA\smart-waste-management\frontend
npm install
npm run dev
```
*The frontend will start instantly. Open your browser to `http://localhost:5173`*

### 3. Start the ML Service (Python - Optional for now)
*(Note: As of the initial build, the backend currently mocks the AI clustering so starting the Python server is optional until we implement the Scikit-learn model).*
**Open a third terminal and run:**
```bash
cd c:\MANA\smart-waste-management\ml-service
pip install -r requirements.txt
python app.py
```
*The ML server will run on `http://localhost:8000`*
