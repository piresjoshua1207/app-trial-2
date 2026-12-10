# app-trial-2
# StudyPulse — IAIB 2026 (BUILD – Education)

**Live Demo:** [https://piresjoshua1207.github.io/app-trial-2/](https://piresjoshua1207.github.io/app-trial-2/)

## Overview
StudyPulse is a browser-based study tracker, focus timer, and progress dashboard built for the **IAIB 2026 Buildathon (BUILD – Education Track)**. It helps students log study sessions quickly, track weekly study targets, identify subjects that need extra revision, and stay consistent with automated alerts.

## Key Features
1. **Quick-Log & Focus Timer (Input & Validation):** Log sessions using one-tap subject pills, duration presets (`15m`–`1.5h`) or custom minutes, confidence ratings (`1–5`), and an integrated focus timer. Blocks invalid, blank, or future-dated entries with clear error messages.
2. **Persistent Session Feed:** Displays saved study logs newest-first and stores all data locally in the browser via `localStorage` so entries persist across refreshes.
3. **Edit & Delete Entries:** Update any past session's topic, subject, duration, or confidence score, or remove entries with instant recalculation across charts and stats.
4. **Search & Subject Filter:** Filter the session feed in real time by keyword or subject.
5. **7-Day Progress Dashboard:** Displays total hours logged over the past 7 days, total sessions, lowest-confidence subject, an interactive weekly goal progress bar, and a subject-wise hours bar chart.
6. **Smart Alerts & Exam Countdown:** Generates dynamic insights including a date-based streak/inactivity check, remaining weekly target hours, untouched subjects in the last 7 days, and a live exam date countdown.

## Tech Stack & Libraries
* **HTML5, CSS3, and Vanilla JavaScript (ES6+)**
* **Chart.js (via CDN):** Used for rendering the 7-day subject hours bar chart.
* **Browser `localStorage`:** Used for client-side persistence without external databases or user logins.

## AI & Tool Disclosure
* **Google Gemini:** Used for UI/UX brainstorming, code structure assistance, and debugging support.
* **Chart.js:** Open-source JavaScript charting library loaded via jsDelivr CDN.

## Privacy & Disclaimer
*Educational and demonstration project only. All preloaded sample data is fictional, and all user-entered data stays strictly inside the user's local browser (`localStorage`).*
