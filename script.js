document.addEventListener("DOMContentLoaded", function () {
  const attendanceForm = document.getElementById("attendanceForm");
  const subjectCountInput = document.getElementById("subjectCount");
  const subjectsContainer = document.getElementById("subjectsContainer");
  const attendanceFormContainer = document.getElementById("attendanceFormContainer");
  const timetableSection = document.getElementById("timetableSection");
  const backendURL = "https://stay75-backend.onrender.com";
  const logoutBtn = document.getElementById("logoutBtn");

  let subjectData = []; // global

  // ------------------ LOGOUT ------------------
  logoutBtn.addEventListener("click", () => {
    localStorage.removeItem("token");
    subjectData = [];
    window.location.href = "login.html";
  });

  // ------------------ LOAD user data on page load ------------------
  async function loadUserDataFromServer() {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await fetch(`${backendURL}/userdata`, {
        method: "GET",
        headers: { Authorization: token }
      });
      const payload = await res.json();
      if (!res.ok) return;

      const doc = payload.data;
      if (!doc) return;

      const subjects = doc.subjects || [];
      subjectCountInput.value = subjects.length;
      generateSubjectInputs();

      // populate subjectData with existing data
      subjectData = subjects.map(s => ({
        name: s.name || "",
        attended: s.classesAttended ?? s.attended ?? 0,
        total: s.classesConducted ?? s.total ?? 0,
        timetable: s.timetable || []
      }));

      // fill the form inputs
      subjects.forEach((s, i) => {
        document.getElementById(`subjectName${i}`).value = s.name || "";
        document.getElementById(`attended${i}`).value = s.classesAttended ?? s.attended ?? "";
        document.getElementById(`total${i}`).value = s.classesConducted ?? s.total ?? "";
      });

      if (doc.endDate) document.getElementById("endDate").value = new Date(doc.endDate).toISOString().slice(0, 10);
      if (doc.periodsPerDay) document.getElementById("periodsPerDay").value = doc.periodsPerDay;

      attendanceFormContainer.style.display = "none";
      timetableSection.style.display = "block";
      generateTimetable();

      // populate timetable selects
      subjectData.forEach((sub, idx) => {
        (sub.timetable || []).forEach(slot => {
          const selectEl = document.querySelector(`#timetableContainer select[data-day="${slot.day}"][data-period="${slot.period}"]`);
          if (selectEl) selectEl.value = idx;
        });
      });

      attachSubjectInputListeners();
      attachTimetableListeners();

      // show saved leave dates
      if (Array.isArray(doc.safeLeaveDates) && doc.safeLeaveDates.length) {
        showFinalResult({
          finalLeaveDates: doc.safeLeaveDates.map(d => new Date(d).toDateString()),
          safeSubjects: subjectData.filter(s => (s.attended / s.total) * 100 >= 75).map(s => s.name),
          notPossibleSubjects: subjectData.filter(s => (s.attended / s.total) * 100 < 75).map(s => s.name)
        });
      }

    } catch (err) {
      console.error("loadUserDataFromServer error:", err);
    }
  }

  loadUserDataFromServer();

  // ------------------ SAVE user data ------------------
  async function saveUserDataToServer(subjectsArray, finalLeaveDates, endDateInput, periodsPerDayValue) {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      // ensure all subjects have proper fields before saving
      const subjectsForSave = subjectsArray.map(s => ({
        name: s.name || "", // always save name
        classesAttended: Number(s.attended ?? s.classesAttended ?? 0),
        classesConducted: Number(s.total ?? s.classesConducted ?? 0),
        timetable: Array.isArray(s.timetable) ? s.timetable : []
      }));

      const payload = {
        subjects: subjectsForSave,
        safeLeaveDates: finalLeaveDates || [],
        endDate: endDateInput || "",
        periodsPerDay: Number(periodsPerDayValue) || 0
      };

      console.log("Saving to server:", payload); // debug log

      const res = await fetch(`${backendURL}/userdata/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": token },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) console.error("Save failed:", data);
      else console.log("Saved user data:", data);

    } catch (err) {
      console.error("saveUserDataToServer error:", err);
    }
  }

  // ------------------ ATTENDANCE FORM SUBMIT ------------------
  attendanceForm.addEventListener("submit", function (e) {
    e.preventDefault();
    subjectData = [];
    const count = parseInt(subjectCountInput.value);

    for (let i = 0; i < count; i++) {
      const name = document.getElementById(`subjectName${i}`).value.trim();
      const attended = parseInt(document.getElementById(`attended${i}`).value);
      const total = parseInt(document.getElementById(`total${i}`).value);
      if (!name || isNaN(attended) || isNaN(total) || total < attended) return alert("Please enter valid data for all subjects.");
      subjectData.push({ name, attended, total, timetable: [] });
    }

    attendanceFormContainer.style.display = "none";
    timetableSection.style.display = "block";
    generateTimetable();
    attachSubjectInputListeners();
    attachTimetableListeners();

    // auto-save initial data
    saveUserDataToServer(subjectData, [], document.getElementById("endDate").value, document.getElementById("periodsPerDay").value);
  });

  // ------------------ GENERATE SUBJECT INPUTS ------------------
  window.generateSubjectInputs = function () {
    subjectsContainer.innerHTML = "";
    const count = parseInt(subjectCountInput.value);
    for (let i = 0; i < count; i++) {
      const row = document.createElement("div");
      row.classList.add("subject-row");
      row.innerHTML = `
        <input type="text" id="subjectName${i}" placeholder="Subject Name" required />
        <input type="number" id="attended${i}" placeholder="Attended" min="0" required />
        <input type="number" id="total${i}" placeholder="Total" min="0" required />
      `;
      subjectsContainer.appendChild(row);
    }
    attachSubjectInputListeners();
  };

  // ------------------ GENERATE TIMETABLE ------------------
  window.generateTimetable = function () {
    const timetableContainer = document.getElementById("timetableContainer");
    timetableContainer.innerHTML = "";
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
    const periodsPerDay = parseInt(document.getElementById("periodsPerDay").value);

    const table = document.createElement("table");
    const header = document.createElement("tr");
    header.innerHTML = `<th>Day \\ Period</th>`;
    for (let p = 1; p <= periodsPerDay; p++) header.innerHTML += `<th>Period ${p}</th>`;
    table.appendChild(header);

    days.forEach((day, dayIndex) => {
      const row = document.createElement("tr");
      row.innerHTML = `<td>${day}</td>`;
      for (let p = 0; p < periodsPerDay; p++) {
        const cell = document.createElement("td");
        const select = document.createElement("select");
        select.dataset.day = dayIndex;
        select.dataset.period = p;

        const emptyOption = document.createElement("option");
        emptyOption.value = "";
        emptyOption.textContent = "-";
        select.appendChild(emptyOption);

        subjectData.forEach((sub, idx) => {
          const option = document.createElement("option");
          option.value = idx;
          option.textContent = sub.name;
          select.appendChild(option);
        });

        cell.appendChild(select);
        row.appendChild(cell);
      }
      table.appendChild(row);
    });

    timetableContainer.appendChild(table);
    attachTimetableListeners();
  };

  // ------------------ ATTACH AUTO-SAVE LISTENERS ------------------
  function attachSubjectInputListeners() {
    const count = parseInt(subjectCountInput.value);
    for (let i = 0; i < count; i++) {
      ["subjectName", "attended", "total"].forEach(field => {
        const el = document.getElementById(`${field}${i}`);
        if (el) {
          el.addEventListener("input", () => {
            subjectData[i].name = document.getElementById(`subjectName${i}`).value.trim();
            subjectData[i].attended = parseInt(document.getElementById(`attended${i}`).value) || 0;
            subjectData[i].total = parseInt(document.getElementById(`total${i}`).value) || 0;
            saveUserDataToServer(subjectData, [], document.getElementById("endDate").value, document.getElementById("periodsPerDay").value);
          });
        }
      });
    }
  }

  function attachTimetableListeners() {
    const timetableSelects = document.querySelectorAll("#timetableContainer select");
    timetableSelects.forEach(select => {
      select.addEventListener("change", () => {
        subjectData.forEach(sub => (sub.timetable = []));
        timetableSelects.forEach(sel => {
          const subjectIndex = parseInt(sel.value);
          if (!isNaN(subjectIndex)) {
            const day = parseInt(sel.dataset.day);
            const period = parseInt(sel.dataset.period);
            subjectData[subjectIndex].timetable.push({ day, period });
          }
        });
        saveUserDataToServer(subjectData, [], document.getElementById("endDate").value, document.getElementById("periodsPerDay").value);
      });
    });
  }

  // ------------------ CALCULATE ------------------
  window.calculate = function () {
    const endDateInput = document.getElementById("endDate").value;
    if (!endDateInput) return alert("Please select an end date.");

    const today = new Date();
    const endDate = new Date(endDateInput);
    if (endDate <= today) return alert("End date must be in the future.");

    const timetableSelects = document.querySelectorAll("#timetableContainer select");
    subjectData.forEach(sub => (sub.timetable = []));
    timetableSelects.forEach(select => {
      const subjectIndex = parseInt(select.value);
      if (!isNaN(subjectIndex)) {
        const day = parseInt(select.dataset.day);
        const period = parseInt(select.dataset.period);
        subjectData[subjectIndex].timetable.push({ day, period });
      }
    });

    const result = processAttendance(subjectData, today, endDate);
    showFinalResult(result);

    // save final result
    saveUserDataToServer(subjectData, result.finalLeaveDates, endDateInput, document.getElementById("periodsPerDay").value);
  };

  // ------------------ PROCESS ATTENDANCE ------------------
  function processAttendance(subjects, today, endDate) {
    // Tamil Nadu public holidays (static list for 2024-2026)
    const tnHolidays = [
      // 2024
      '2024-01-14', '2024-01-15', '2024-01-26', '2024-03-25', '2024-04-11', 
      '2024-04-14', '2024-04-17', '2024-05-01', '2024-05-23', '2024-06-17',
      '2024-07-17', '2024-08-15', '2024-09-16', '2024-10-02', '2024-10-12',
      '2024-10-31', '2024-11-01', '2024-11-15', '2024-12-25',
      // 2025
      '2025-01-14', '2025-01-15', '2025-01-26', '2025-03-14', '2025-03-30',
      '2025-03-31', '2025-04-10', '2025-04-13', '2025-04-14', '2025-04-18',
      '2025-05-01', '2025-05-12', '2025-06-06', '2025-07-06', '2025-08-15',
      '2025-08-16', '2025-08-27', '2025-09-05', '2025-10-02', '2025-10-20',
      '2025-10-21', '2025-11-01', '2025-12-25',
      // 2026
      '2026-01-14', '2026-01-15', '2026-01-26', '2026-03-03', '2026-03-19',
      '2026-03-25', '2026-04-02', '2026-04-03', '2026-04-06', '2026-05-01',
      '2026-05-31', '2026-06-26', '2026-08-15', '2026-08-25', '2026-09-13',
      '2026-10-02', '2026-10-09', '2026-11-01', '2026-11-10', '2026-12-25'
    ];
    const holidaySet = new Set(tnHolidays);

    // Generate all working dates (Mon-Fri) excluding holidays from tomorrow to end date
    const workingDates = [];
    let current = new Date(today);
    current.setDate(current.getDate() + 1);
    while (current <= endDate) {
      const day = current.getDay();
      const dateStr = current.toISOString().slice(0, 10);
      // Include only weekdays (Mon-Fri) that are NOT holidays
      if (day >= 1 && day <= 5 && !holidaySet.has(dateStr)) {
        workingDates.push(new Date(current));
      }
      current.setDate(current.getDate() + 1);
    }

    // STEP 1: Calculate projected attendance if student attends ALL remaining classes
    const projectedSubjects = subjects.map(sub => {
      let totalPeriods = 0;
      workingDates.forEach(date => {
        const weekday = date.getDay() - 1; // 0=Monday, 4=Friday
        const periods = sub.timetable.filter(slot => slot.day === weekday).length;
        totalPeriods += periods;
      });
      
      return {
        name: sub.name,
        attended: sub.attended + totalPeriods, // Attend everything
        total: sub.total + totalPeriods,
        timetable: sub.timetable,
        projectedAttendance: ((sub.attended + totalPeriods) / (sub.total + totalPeriods)) * 100
      };
    });

    // STEP 2: Check if projected attendance ≥75% for all subjects
    const criticalSubjects = projectedSubjects.filter(s => s.projectedAttendance < 75);
    
    if (criticalSubjects.length > 0) {
      // Even with perfect attendance, some subjects won't reach 75%
      return {
        finalLeaveDates: [],
        safeSubjects: projectedSubjects.filter(s => s.projectedAttendance >= 75).map(s => s.name),
        notPossibleSubjects: criticalSubjects.map(s => s.name),
        criticalMessage: "⚠️ Even with perfect attendance, some subjects cannot reach 75%. Meet officials immediately."
      };
    }

    // STEP 3: All subjects CAN reach ≥75%. Now find safe leave dates from projected state.
    // Work backwards: start with projected (perfect attendance) state, then find which days can be skipped
    
    const selectedDates = [], selectedDateStrings = new Set();
    const weekLeaveCount = {}, monthLeaveCount = {};
    
    // Helper function to get proper week key (ISO week-like approach)
    function getWeekKey(date) {
      const tempDate = new Date(date);
      const dayOfWeek = tempDate.getDay();
      const diff = (dayOfWeek === 0 ? -6 : 1) - dayOfWeek; // Monday as start
      tempDate.setDate(tempDate.getDate() + diff);
      tempDate.setHours(0, 0, 0, 0);
      return tempDate.toISOString().slice(0, 10); // YYYY-MM-DD of Monday
    }

    // Helper function to get month key
    function getMonthKey(date) {
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    }

    // Calculate max leaves per month for even distribution
    const totalWorkingDays = workingDates.length;
    const monthsSpan = new Set(workingDates.map(d => getMonthKey(d))).size;
    const avgLeavesPerMonth = Math.ceil(totalWorkingDays * 0.2 / monthsSpan); // ~20% as leaves, distributed

    // Clone projected subjects for calculation
    const calcSubjects = projectedSubjects.map(s => ({ ...s }));

    // Sort dates chronologically (naturally prefers early dates)
    workingDates.sort((a, b) => a - b);

    for (const day of workingDates) {
      const dayStr = day.toDateString();
      const weekKey = getWeekKey(day);
      const monthKey = getMonthKey(day);
      
      // Check consecutive leave constraint (no more than 2 consecutive)
      const prev = new Date(day); prev.setDate(day.getDate() - 1);
      const prev2 = new Date(day); prev2.setDate(day.getDate() - 2);
      if (selectedDateStrings.has(prev.toDateString()) && selectedDateStrings.has(prev2.toDateString())) continue;
      
      // Check week limit (max 2 leaves per week)
      if (weekLeaveCount[weekKey] >= 2) continue;

      // Check month limit (max avgLeavesPerMonth per month for balanced distribution)
      if (monthLeaveCount[monthKey] >= avgLeavesPerMonth) continue;

      const weekday = day.getDay() - 1; // 0=Monday, 4=Friday
      
      // Simulate REMOVING attendance from this day (since we already projected attending everything)
      const tempSubjects = calcSubjects.map(s => {
        const periods = s.timetable.filter(slot => slot.day === weekday).length;
        return {
          ...s,
          attended: s.attended - periods, // Remove attendance
          total: s.total // Total stays same
        };
      });

      // Check if all subjects stay ≥75% after skipping this day
      if (!tempSubjects.every(s => (s.attended / s.total) * 100 >= 75)) continue;

      // ✅ Apply the skip to calculation subjects
      calcSubjects.forEach(s => {
        const periods = s.timetable.filter(slot => slot.day === weekday).length;
        s.attended -= periods; // Remove attendance from this day
      });

      selectedDates.push(day);
      selectedDateStrings.add(dayStr);
      weekLeaveCount[weekKey] = (weekLeaveCount[weekKey] || 0) + 1;
      monthLeaveCount[monthKey] = (monthLeaveCount[monthKey] || 0) + 1;
    }

    selectedDates.sort((a, b) => a - b);
    const finalLeaveDates = selectedDates.map(d => d.toDateString());

    return {
      finalLeaveDates,
      safeSubjects: calcSubjects.map(s => s.name), // All subjects are safe (≥75% after leaves)
      notPossibleSubjects: [],
      projectedAttendance: calcSubjects.map(s => ({
        name: s.name,
        final: ((s.attended / s.total) * 100).toFixed(2) + '%'
      }))
    };
  }

  // ------------------ SHOW FINAL RESULT ------------------
  function showFinalResult({ finalLeaveDates, safeSubjects, notPossibleSubjects, criticalMessage, projectedAttendance }) {
    document.getElementById("finalResultSection").style.display = "block";
    
    // Critical message if exists
    if (criticalMessage) {
      const criticalHTML = `<div class="not-possible-subjects">
        <div class="result-title">🚨 Critical Alert</div>
        <div class="result-list">${criticalMessage}</div>
      </div>`;
      document.getElementById("notPossibleSection").innerHTML = criticalHTML;
    } else {
      const notPossibleHTML = notPossibleSubjects && notPossibleSubjects.length 
        ? `<div class="result-title">⚠️ Critical: Below 75% - Meet Officials</div><div class="result-list">${notPossibleSubjects.map(s => `• ${s}`).join('<br>')}</div>`
        : `<div class="empty-state">🎉 All subjects will be safe!</div>`;
      document.getElementById("notPossibleSection").innerHTML = notPossibleHTML;
    }
    
    // Safe subjects section
    const safeHTML = safeSubjects && safeSubjects.length 
      ? `<div class="result-title">✅ Subjects Maintaining ≥75%</div><div class="result-list">${safeSubjects.map(s => `• ${s}`).join('<br>')}</div>`
      : `<div class="empty-state">No subjects currently at ≥75%</div>`;
    document.getElementById("safeSubjectsSection").innerHTML = safeHTML;
    
    // Leave dates section with projected attendance info
    let leaveDatesHTML;
    if (criticalMessage) {
      leaveDatesHTML = `<div class="empty-state">⚠️ Cannot calculate safe leave dates - critical attendance levels</div>`;
    } else if (finalLeaveDates && finalLeaveDates.length) {
      leaveDatesHTML = `<div class="result-title">🗓️ Safe Leave Dates (${finalLeaveDates.length} days)</div>
        <div class="result-list">${finalLeaveDates.map((d, i) => `${i + 1}. ${d}`).join('<br>')}</div>`;
      
      // Add projected final attendance if available
      if (projectedAttendance && projectedAttendance.length) {
        leaveDatesHTML += `<br><br><strong>📊 Final Projected Attendance (after these leaves):</strong><br>`;
        leaveDatesHTML += projectedAttendance.map(s => `• ${s.name}: ${s.final}`).join('<br>');
      }
    } else {
      leaveDatesHTML = `<div class="empty-state">⚠️ No safe leave dates available - all subjects are at critical levels</div>`;
    }
    document.getElementById("leaveDatesSection").innerHTML = leaveDatesHTML;
    
    // Scroll to results
    document.getElementById("finalResultSection").scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

});