# 🚀 Stay-75 — Smart Attendance Planner

Stay-75 is a full-stack web application that helps students plan safe leave days while ensuring **minimum 75% attendance in every subject**.

Unlike traditional attendance calculators, Stay-75 doesn’t just tell how many leaves you can take — it **predicts and generates actual safe leave dates** across your semester.

---

## 🧠 Problem Statement

Students often:

* Miscalculate attendance manually
* Focus only on overall attendance instead of subject-wise
* Take random leaves and risk falling below 75%

There is no system that ensures **safe, subject-wise leave planning**.

---

## 💡 Solution

Stay-75 solves this by:

* Tracking attendance **per subject**
* Calculating **maximum safe leaves**
* Generating **balanced leave dates**
* Ensuring **no subject drops below 75%**

---

## ⚙️ Features

* 📊 Subject-wise attendance calculation
* 📅 Smart leave date generation
* 🔐 User authentication (login/register)
* ⚡ Real-time validation and error handling
* 📱 Responsive UI for mobile and desktop

---

## 🧮 How It Works

1. **Input Data**

   * Timetable (subjects per day)
   * Attendance data (attended / total)
   * Academic duration

2. **Processing**

   * Calculates total classes per subject
   * Determines minimum required attendance (75%)
   * Computes maximum allowable absences

3. **Leave Optimization**

   * Simulates leave days
   * Validates attendance constraints
   * Distributes leaves across semester
   * Avoids consecutive risky leaves

4. **Output**

   * Safe leave count
   * Suggested leave dates

---

## 🏗️ Tech Stack

* **Frontend:** HTML, CSS, JavaScript
* **Backend:** Node.js (Express)
* **Deployment:** Netlify (Frontend), Render (Backend)

---

## 🌐 Live Demo

👉 Add your Netlify link here
👉 Add your Render API link (optional)

---

## 📂 Project Structure

```
stay75/
  frontend/
    index.html
    style.css
    script.js
  backend/
    server.js
    package.json
```

---

## ⚠️ Limitations

* Assumes static timetable
* Does not handle sudden schedule changes
* Backend currently supports basic authentication only

---

## 🚀 Future Improvements

* 📊 Attendance dashboard with analytics
* 🔔 Alerts for low attendance
* 👤 User data persistence & history
* 🤖 AI-based leave prediction

---

## 👨‍💻 Author

**Srivathsan Vijayaraghavan**

---

## ⭐ Contribute / Feedback

Feel free to fork, improve, or suggest features!
