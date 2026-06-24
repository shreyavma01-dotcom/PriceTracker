# Price Tracker & Market Insights Platform

## Overview

Price Tracker is a full-stack MERN application that automatically collects product pricing information from multiple e-commerce websites, stores historical price data, detects price changes, and provides analytics through an interactive dashboard.

The platform helps users monitor product prices, analyze trends, identify significant price changes, and generate market insights.

---

## Technology Stack

### Frontend
- React.js
- React Router
- Axios
- Recharts

### Backend
- Node.js
- Express.js

### Database
- MongoDB
- Mongoose

### Automation
- Node Cron

### Logging
- Winston

### Version Control
- Git
- GitHub

---

## Features

- Product scraping and collection
- Historical price tracking
- Price increase/decrease detection
- Analytics and reporting
- Search and filtering
- Interactive dashboard
- Scheduled automated scraping
- Logging and monitoring

---

## Project Structure

```text
price-tracker/
│
├── frontend/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── models/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── scrapers/
│   │   └── jobs/
│   │
│   ├── server.js
│   └── .env
│
└── README.md
```

---

## Installation

### Backend

```bash
cd backend

npm install
```

### Frontend

```bash
cd frontend

npm install
```

---

## Environment Variables

Create a `.env` file inside the backend folder:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/price_tracker
```

---

## Running the Application

### Backend

```bash
npm run dev
```

### Frontend

```bash
npm run dev
```

---

## Development Phases

### Phase 1
- Project Setup
- Environment Configuration
- Database Connection

### Phase 2
- Product Collection
- Web Scraping

### Phase 3
- Database Integration

### Phase 4
- Price Change Detection

### Phase 5
- Reporting and Analytics

### Phase 6
- Automation and Scheduling

### Phase 7
- Dashboard Development

---

## Author

Shreya Verma