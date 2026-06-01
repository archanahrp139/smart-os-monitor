# Smart OS Monitor

## Project Overview

Smart OS Monitor is a full-stack web application developed to monitor system resources and running processes in real time. The application provides a modern dashboard for viewing CPU usage, memory usage, disk usage, network activity, and active processes. It also includes a process control feature that allows users to safely terminate selected processes through a confirmation dialog and backend API.

---

## Features

### Real-Time System Monitoring
- CPU usage monitoring
- Memory usage monitoring
- Disk usage monitoring
- Network upload and download monitoring
- System uptime display

### Process Monitoring
- View running processes
- Search processes by name
- Display Process ID (PID)
- Display CPU usage of processes
- Display memory usage of processes

### Process Control
- Safe process termination
- Confirmation dialog before terminating a process
- Process risk indication (Safe / High Risk / Protected)
- Backend API support for process termination

### Analytics and Insights
- CPU usage trend visualization
- CPU and memory history graph
- Storage monitoring section
- System insights section
- Health score display

---

## Technologies Used

### Frontend
- React
- Vite
- JavaScript
- CSS

### Backend
- Python
- FastAPI
- psutil

---

## Project Structure

```text
smart-os-monitor/
│
├── backend/
│   └── app.py
│
├── frontend/
│
├── package.json
├── package-lock.json
└── README.md
```

---

## API Endpoints

| Method | Endpoint | Description |
|----------|----------|-------------|
| GET | / | Home |
| GET | /system | Get system information |
| GET | /processes | Get running processes |
| POST | /kill-process/{pid} | Kill process |
| POST | /processes/{pid}/terminate | Terminate process |

---

## How to Run

### Backend

```bash
cd backend
python app.py
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

---

## Results

- Successfully monitored CPU, RAM, Disk, and Network usage in real time.
- Successfully displayed running processes and their resource consumption.
- Successfully implemented process search functionality.
- Successfully implemented process termination with confirmation dialog.
- Successfully verified backend APIs using FastAPI Swagger UI.
- Successfully integrated frontend and backend for real-time system monitoring.

---
## Project Screenshots

### Main Dashboard

![Main Dashboard](Screenshots/Main Dashboard.png)

### Process Monitoring

![Process Monitoring](Screenshots/Process Monitoring.png)

### FastAPI Swagger API

![Swagger API](Screenshots/swagger-api.png)

## Author

Archana R.

Engineering Mini Project