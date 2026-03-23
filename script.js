const STORAGE_KEY = "aco-studyflow-state-v1";
const MAX_SLOTS_PER_DAY = 3;
const DAYS = [
  "Pazartesi",
  "Salı",
  "Çarşamba",
  "Perşembe",
  "Cuma",
  "Cumartesi",
  "Pazar"
];

const elements = {
  notification: document.getElementById("notification"),
  coursesContainer: document.getElementById("coursesContainer"),
  availabilityContainer: document.getElementById("availabilityContainer"),
  priorityContainer: document.getElementById("priorityContainer"),
  scheduleContainer: document.getElementById("scheduleContainer"),
  addCourseButton: document.getElementById("addCourseButton"),
  generatePlanButton: document.getElementById("generatePlanButton"),
  resetProgramButton: document.getElementById("resetProgramButton"),
  printPlanButton: document.getElementById("printPlanButton"),
  printWeekGrid: document.getElementById("printWeekGrid"),
  printGeneratedDate: document.getElementById("printGeneratedDate")

};

let state = loadState();

/* ----------------------------- App bootstrap ----------------------------- */

init();

function init() {
  renderCourses();
  renderAvailability();
  renderResults(state.generatedPlan);
  attachEventListeners();
}

/* ------------------------------ State layer ------------------------------ */

function createId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function createCourse() {
  return {
    id: createId("course"),
    name: "",
    difficulty: 5,
    examDate: ""
  };
}

function createSlot() {
  return {
    id: createId("slot"),
    start: "",
    end: ""
  };
}

function createDefaultState() {
  return {
    courses: [createCourse()],
    availability: DAYS.map((dayName) => ({
      dayName,
      active: false,
      slots: [createSlot()]
    })),
    generatedPlan: null
  };
}

function sanitizeLoadedState(parsed) {
  const fallback = createDefaultState();

  if (!parsed || typeof parsed !== "object") {
    return fallback;
  }

  const courses = Array.isArray(parsed.courses) && parsed.courses.length
    ? parsed.courses.map((course) => ({
        id: typeof course.id === "string" ? course.id : createId("course"),
        name: typeof course.name === "string" ? course.name : "",
        difficulty: Number.isFinite(Number(course.difficulty))
          ? clamp(Math.round(Number(course.difficulty)), 1, 10)
          : 5,
        examDate: typeof course.examDate === "string" ? course.examDate : ""
      }))
    : fallback.courses;

  const availability = Array.isArray(parsed.availability) && parsed.availability.length === DAYS.length
    ? parsed.availability.map((day, index) => ({
        dayName: DAYS[index],
        active: Boolean(day.active),
        slots: Array.isArray(day.slots) && day.slots.length
          ? day.slots.slice(0, MAX_SLOTS_PER_DAY).map((slot) => ({
              id: typeof slot.id === "string" ? slot.id : createId("slot"),
              start: typeof slot.start === "string" ? slot.start : "",
              end: typeof slot.end === "string" ? slot.end : ""
            }))
          : [createSlot()]
      }))
    : fallback.availability;

  return {
    courses,
    availability,
    generatedPlan: parsed.generatedPlan ?? null
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createDefaultState();
    }

    const parsed = JSON.parse(raw);
    return sanitizeLoadedState(parsed);
  } catch (error) {
    console.error("State yüklenirken hata oluştu:", error);
    return createDefaultState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function invalidateGeneratedPlan() {
  if (state.generatedPlan !== null) {
    state.generatedPlan = null;
    renderResults(null);
  }
}

function updateStateAndPersist() {
  saveState();
}

/* ------------------------------- Rendering ------------------------------- */

function renderCourses() {
  elements.coursesContainer.innerHTML = state.courses
    .map((course, index) => {
      const removeDisabled = state.courses.length === 1 ? "disabled" : "";
      return `
        <div class="course-row" data-course-index="${index}">
          <label class="field">
            <span class="field__label">Ders Adı</span>
            <input
              class="input"
              type="text"
              data-field="name"
              placeholder="Örn. Veri Yapıları"
              value="${escapeHtml(course.name)}"
            />
          </label>

          <label class="field">
            <span class="field__label">Zorluk</span>
            <input
              class="input"
              type="number"
              min="1"
              max="10"
              step="1"
              data-field="difficulty"
              value="${course.difficulty}"
            />
          </label>

          <label class="field">
            <span class="field__label">Sınav Tarihi</span>
            <input
              class="input"
              type="date"
              data-field="examDate"
              value="${escapeHtml(course.examDate)}"
            />
          </label>

          <button
            type="button"
            class="button button--ghost remove-course-button"
            ${removeDisabled}
          >
            Sil
          </button>
        </div>
      `;
    })
    .join("");
}

function renderAvailability() {
  elements.availabilityContainer.innerHTML = state.availability
    .map((day, dayIndex) => {
      const slotCountLabel = day.active
        ? `${day.slots.length} zaman aralığı`
        : "Henüz seçilmedi";

      const slotsHtml = day.slots
        .map((slot, slotIndex) => {
          const removeDisabled = day.slots.length === 1 ? "disabled" : "";
          return `
            <div class="slot-row" data-slot-index="${slotIndex}">
              <label class="field">
                <span class="field__label">Başlangıç</span>
                <input
                  class="time-input"
                  type="time"
                  step="3600"
                  data-slot-field="start"
                  value="${escapeHtml(slot.start)}"
                />
              </label>

              <label class="field">
                <span class="field__label">Bitiş</span>
                <input
                  class="time-input"
                  type="time"
                  step="3600"
                  data-slot-field="end"
                  value="${escapeHtml(slot.end)}"
                />
              </label>

              <button
                type="button"
                class="button button--ghost remove-slot-button"
                ${removeDisabled}
              >
                Sil
              </button>
            </div>
          `;
        })
        .join("");

      return `
        <div class="day-card ${day.active ? "active" : ""}" data-day-index="${dayIndex}">
          <div class="day-card__header">
            <label class="day-card__label">
              <input type="checkbox" data-day-field="active" ${day.active ? "checked" : ""} />
              <span>${day.dayName}</span>
            </label>
            <span class="day-card__meta">${slotCountLabel}</span>
          </div>

          <div class="day-card__body">
            <div class="slot-list">
              ${slotsHtml}
            </div>

            <div class="actions" style="margin-top: 12px;">
              <button
                type="button"
                class="button button--secondary add-slot-button"
                ${day.slots.length >= MAX_SLOTS_PER_DAY ? "disabled" : ""}
              >
                + Saat Aralığı Ekle
              </button>
            </div>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderResults(plan) {
  if (!plan) {
    elements.priorityContainer.innerHTML = `
      <div class="empty-state">Henüz plan oluşturulmadı.</div>
    `;

    elements.scheduleContainer.innerHTML = `
      <div class="empty-state">
        Planını görmek için önce verilerini girip program oluştur.
      </div>
    `;

    renderPrintSheet(null);
    elements.printPlanButton.disabled = true;
    return;
  }

  renderPriorityList(plan.priorities);
  renderSchedule(plan.schedule, plan.totalHours, plan.courseCount);
  renderPrintSheet(plan);
  elements.printPlanButton.disabled = false;
}

function renderPriorityList(priorities) {
  const html = priorities
    .map((course, index) => {
      const levelClass = getPriorityLevelClass(course.priorityScore);
      return `
        <div class="priority-item">
          <div class="priority-rank">${index + 1}</div>

          <div class="priority-main">
            <div class="priority-name">${escapeHtml(course.name)}</div>
            <div class="priority-meta">
              Zorluk: ${course.difficulty}/10 · Yakınlık: ${course.proximityScore}/10 · Ayrılan süre: ${course.allocatedBlocks} saat
            </div>
          </div>

          <div class="priority-side">
            <span class="score-pill">Skor: ${course.priorityScore}</span>
            <span class="level-pill ${levelClass}">
              ${getPriorityLabel(course.priorityScore)}
            </span>
          </div>
        </div>
      `;
    })
    .join("");

  elements.priorityContainer.innerHTML = `
    <div class="priority-list">${html}</div>
  `;
}

function renderSchedule(schedule, totalHours, courseCount) {
  const groupedByDay = DAYS.map((dayName, dayIndex) => ({
    dayName,
    items: schedule.filter((item) => item.dayIndex === dayIndex)
  })).filter((group) => group.items.length > 0);

  const scheduleDaysHtml = groupedByDay
    .map((group) => {
      const blocksHtml = group.items
        .map(
          (item) => `
            <div class="schedule-block">
              <div class="schedule-time">${item.start} - ${item.end}</div>
              <div class="schedule-course">${escapeHtml(item.courseName)}</div>
            </div>
          `
        )
        .join("");

      return `
        <section class="schedule-day">
          <div class="schedule-day__header">
            <h3 class="schedule-day__title">${group.dayName}</h3>
            <span class="schedule-day__count">${group.items.length} blok</span>
          </div>
          <div class="schedule-blocks">
            ${blocksHtml}
          </div>
        </section>
      `;
    })
    .join("");

  elements.scheduleContainer.innerHTML = `
    <div class="plan-summary">
      <span class="summary-pill">Toplam Çalışma: ${totalHours} saat</span>
      <span class="summary-pill">Toplam Ders: ${courseCount}</span>
      <span class="summary-pill">Plan Birimi: 1 saat</span>
    </div>

    <div class="schedule-list">
      ${scheduleDaysHtml}
    </div>
  `;
}

function renderPrintSheet(plan) {
  if (!plan) {
    elements.printWeekGrid.innerHTML = "";
    elements.printGeneratedDate.textContent = "";
    return;
  }

  const generatedDate = new Date(plan.generatedAt).toLocaleString("tr-TR", {
    dateStyle: "long",
    timeStyle: "short"
  });

  elements.printGeneratedDate.textContent = `Oluşturulma: ${generatedDate}`;

  const allDaysHtml = DAYS.map((dayName, dayIndex) => {
    const dayItems = plan.schedule.filter((item) => item.dayIndex === dayIndex);

    const itemsHtml = dayItems.length
      ? dayItems
          .map(
            (item) => `
              <div class="print-item">
                <span class="print-item__time">${item.start} - ${item.end}</span>
                <span class="print-item__course">${escapeHtml(item.courseName)}</span>
              </div>
            `
          )
          .join("")
      : `<div class="print-day__empty">Plan yok</div>`;

    return `
      <section class="print-day">
        <h2 class="print-day__title">${dayName}</h2>
        <div class="print-day__list">
          ${itemsHtml}
        </div>
      </section>
    `;
  }).join("");

  elements.printWeekGrid.innerHTML = allDaysHtml;
}

/* ----------------------------- Event bindings ---------------------------- */

function attachEventListeners() {
  elements.addCourseButton.addEventListener("click", handleAddCourse);
  elements.generatePlanButton.addEventListener("click", handleGeneratePlan);
  elements.resetProgramButton.addEventListener("click", handleResetProgram);
  elements.printPlanButton.addEventListener("click", handlePrint);

  elements.coursesContainer.addEventListener("input", handleCourseInput);
  elements.coursesContainer.addEventListener("click", handleCourseActions);

  elements.availabilityContainer.addEventListener("change", handleAvailabilityChange);
  elements.availabilityContainer.addEventListener("input", handleAvailabilityInput);
  elements.availabilityContainer.addEventListener("click", handleAvailabilityActions);
}

/* ------------------------------ Event logic ------------------------------ */

function handleAddCourse() {
  invalidateGeneratedPlan();
  clearNotification();

  state.courses.push(createCourse());
  renderCourses();
  updateStateAndPersist();
}

function handleCourseInput(event) {
  const row = event.target.closest(".course-row");
  if (!row) return;

  const courseIndex = Number(row.dataset.courseIndex);
  const field = event.target.dataset.field;
  if (!Number.isInteger(courseIndex) || !field) return;

  invalidateGeneratedPlan();
  clearNotification();

  if (field === "difficulty") {
    state.courses[courseIndex][field] = event.target.value === ""
      ? ""
      : clamp(Number(event.target.value), 1, 10);
  } else {
    state.courses[courseIndex][field] = event.target.value;
  }

  updateStateAndPersist();
}

function handleCourseActions(event) {
  const removeButton = event.target.closest(".remove-course-button");
  if (!removeButton) return;

  const row = event.target.closest(".course-row");
  if (!row) return;

  const courseIndex = Number(row.dataset.courseIndex);
  if (!Number.isInteger(courseIndex)) return;
  if (state.courses.length === 1) return;

  invalidateGeneratedPlan();
  clearNotification();

  state.courses.splice(courseIndex, 1);
  renderCourses();
  updateStateAndPersist();
}

function handleAvailabilityChange(event) {
  const dayCard = event.target.closest(".day-card");
  if (!dayCard) return;

  const dayIndex = Number(dayCard.dataset.dayIndex);
  if (!Number.isInteger(dayIndex)) return;

  if (event.target.dataset.dayField === "active") {
    invalidateGeneratedPlan();
    clearNotification();

    state.availability[dayIndex].active = event.target.checked;

    if (!state.availability[dayIndex].slots.length) {
      state.availability[dayIndex].slots.push(createSlot());
    }

    renderAvailability();
    updateStateAndPersist();
    return;
  }

  if (event.target.dataset.slotField) {
    invalidateGeneratedPlan();
    clearNotification();

    const slotRow = event.target.closest(".slot-row");
    if (!slotRow) return;

    const slotIndex = Number(slotRow.dataset.slotIndex);
    const slotField = event.target.dataset.slotField;
    if (!Number.isInteger(slotIndex) || !slotField) return;

    state.availability[dayIndex].slots[slotIndex][slotField] = event.target.value;
    updateStateAndPersist();
  }
}

function handleAvailabilityInput(event) {
  const dayCard = event.target.closest(".day-card");
  if (!dayCard) return;
  if (!event.target.dataset.slotField) return;

  const dayIndex = Number(dayCard.dataset.dayIndex);
  const slotRow = event.target.closest(".slot-row");
  if (!Number.isInteger(dayIndex) || !slotRow) return;

  const slotIndex = Number(slotRow.dataset.slotIndex);
  const slotField = event.target.dataset.slotField;
  if (!Number.isInteger(slotIndex) || !slotField) return;

  invalidateGeneratedPlan();
  clearNotification();

  state.availability[dayIndex].slots[slotIndex][slotField] = event.target.value;
  updateStateAndPersist();
}

function handleAvailabilityActions(event) {
  const dayCard = event.target.closest(".day-card");
  if (!dayCard) return;

  const dayIndex = Number(dayCard.dataset.dayIndex);
  if (!Number.isInteger(dayIndex)) return;

  const addSlotButton = event.target.closest(".add-slot-button");
  if (addSlotButton) {
    if (state.availability[dayIndex].slots.length >= MAX_SLOTS_PER_DAY) return;

    invalidateGeneratedPlan();
    clearNotification();

    state.availability[dayIndex].slots.push(createSlot());
    renderAvailability();
    updateStateAndPersist();
    return;
  }

  const removeSlotButton = event.target.closest(".remove-slot-button");
  if (removeSlotButton) {
    const slotRow = event.target.closest(".slot-row");
    if (!slotRow) return;

    const slotIndex = Number(slotRow.dataset.slotIndex);
    if (!Number.isInteger(slotIndex)) return;
    if (state.availability[dayIndex].slots.length === 1) return;

    invalidateGeneratedPlan();
    clearNotification();

    state.availability[dayIndex].slots.splice(slotIndex, 1);
    renderAvailability();
    updateStateAndPersist();
  }
}

function handleGeneratePlan() {
  clearNotification();

  try {
    const validatedData = validateState(state);
    const generatedPlan = generatePlan(validatedData);

    state.generatedPlan = generatedPlan;
    renderResults(generatedPlan);
    updateStateAndPersist();

    showNotification("Program başarıyla oluşturuldu.", "success");
  } catch (error) {
    showNotification(error.message || "Plan oluşturulurken bir hata oluştu.", "error");
  }
}

function handlePrint() {
  if (!state.generatedPlan) return;

  clearNotification();
  window.print();
}
function handleResetProgram() {
  const confirmed = window.confirm(
    "Tüm dersler, saatler ve oluşturulan plan silinsin mi? Yeni programa sıfırdan başlanacak."
  );

  if (!confirmed) return;

  localStorage.removeItem(STORAGE_KEY);
  state = createDefaultState();

  clearNotification();
  renderCourses();
  renderAvailability();
  renderResults(null);
  updateStateAndPersist();

  showNotification("Yeni program için form sıfırlandı.", "success");
}

/* ------------------------------ Validation ------------------------------- */

function validateState(appState) {
  const today = getTodayAtMidnight();

  const courses = appState.courses.map((course, index) => {
    const name = String(course.name ?? "").trim();
    const difficulty = Number(course.difficulty);
    const examDate = String(course.examDate ?? "").trim();

    if (!name) {
      throw new Error(`${index + 1}. ders için ders adı girilmelidir.`);
    }

    if (!Number.isFinite(difficulty) || difficulty < 1 || difficulty > 10) {
      throw new Error(`${name} dersi için zorluk seviyesi 1 ile 10 arasında olmalıdır.`);
    }

    if (!examDate) {
      throw new Error(`${name} dersi için sınav tarihi seçilmelidir.`);
    }

    const examDateObject = parseDateInput(examDate);
    if (!examDateObject) {
      throw new Error(`${name} dersi için geçerli bir sınav tarihi girilmelidir.`);
    }

    if (examDateObject < today) {
      throw new Error(`${name} dersi için geçmiş bir sınav tarihi seçilemez.`);
    }

    return {
      id: course.id,
      name,
      difficulty: Math.round(difficulty),
      examDate
    };
  });

  const activeDays = appState.availability
    .map((day, dayIndex) => ({ ...day, dayIndex }))
    .filter((day) => day.active);

  if (!activeDays.length) {
    throw new Error("Lütfen en az bir gün ve saat aralığı seç.");
  }

  const availability = activeDays.map((day) => {
    const normalizedSlots = day.slots.map((slot, slotIndex) => {
      if (!slot.start || !slot.end) {
        throw new Error(`${day.dayName} günündeki ${slotIndex + 1}. zaman aralığında başlangıç ve bitiş saati girilmelidir.`);
      }

      const startMinutes = timeToMinutes(slot.start);
      const endMinutes = timeToMinutes(slot.end);

      if (startMinutes === null || endMinutes === null) {
        throw new Error(`${day.dayName} günündeki ${slotIndex + 1}. zaman aralığı geçersiz.`);
      }

      if (startMinutes >= endMinutes) {
        throw new Error(`${day.dayName} gününde başlangıç saati bitiş saatinden önce olmalıdır.`);
      }

      const duration = endMinutes - startMinutes;
      if (duration < 60) {
        throw new Error(`${day.dayName} günündeki zaman aralığı en az 1 saat olmalıdır.`);
      }

      if (duration % 60 !== 0) {
        throw new Error(`${day.dayName} günündeki saat aralığı tam saat bloklarından oluşmalıdır.`);
      }

      return {
        id: slot.id,
        start: slot.start,
        end: slot.end,
        startMinutes,
        endMinutes
      };
    });

    const sortedSlots = [...normalizedSlots].sort((a, b) => a.startMinutes - b.startMinutes);

    for (let i = 1; i < sortedSlots.length; i += 1) {
      const previous = sortedSlots[i - 1];
      const current = sortedSlots[i];

      if (current.startMinutes < previous.endMinutes) {
        throw new Error(`${day.dayName} günündeki saat aralıkları çakışamaz.`);
      }
    }

    return {
      dayIndex: day.dayIndex,
      dayName: day.dayName,
      slots: sortedSlots
    };
  });

  return { courses, availability };
}

/* ------------------------------- Algorithm ------------------------------- */

function generatePlan(validatedData) {
  const coursesWithScores = validatedData.courses.map((course) => {
    const daysUntilExam = calculateDaysUntilExam(course.examDate);
    const proximityScore = getProximityScore(daysUntilExam);
    const priorityScore = (course.difficulty * 4) + (proximityScore * 6);

    return {
      ...course,
      daysUntilExam,
      proximityScore,
      priorityScore,
      allocatedBlocks: 0
    };
  });

  const blocks = buildTimeBlocks(validatedData.availability);

  if (!blocks.length) {
    throw new Error("Seçilen zaman aralıklarından uygun çalışma bloğu üretilemedi.");
  }

  const allocations = allocateBlocks(coursesWithScores, blocks.length);

  const coursesWithAllocations = coursesWithScores.map((course) => ({
    ...course,
    allocatedBlocks: allocations.get(course.id) || 0
  }));

  const schedule = distributeCoursesAcrossBlocks(blocks, coursesWithAllocations);

  const priorities = [...coursesWithAllocations].sort(
    (a, b) => b.priorityScore - a.priorityScore || b.allocatedBlocks - a.allocatedBlocks
  );

  return {
    generatedAt: new Date().toISOString(),
    totalHours: blocks.length,
    courseCount: priorities.length,
    priorities,
    schedule
  };
}

function buildTimeBlocks(availability) {
  const blocks = [];

  availability.forEach((day) => {
    day.slots.forEach((slot) => {
      let current = slot.startMinutes;

      while (current + 60 <= slot.endMinutes) {
        const next = current + 60;

        blocks.push({
          dayIndex: day.dayIndex,
          dayName: day.dayName,
          start: minutesToTime(current),
          end: minutesToTime(next),
          startMinutes: current,
          endMinutes: next
        });

        current = next;
      }
    });
  });

  return blocks.sort((a, b) => {
    if (a.dayIndex !== b.dayIndex) return a.dayIndex - b.dayIndex;
    return a.startMinutes - b.startMinutes;
  });
}

function allocateBlocks(courses, totalBlocks) {
  const allocations = new Map(courses.map((course) => [course.id, 0]));
  if (totalBlocks <= 0) return allocations;

  const minimumOneHourForEach = totalBlocks >= courses.length;
  let remainingBlocks = totalBlocks;

  if (minimumOneHourForEach) {
    courses.forEach((course) => allocations.set(course.id, 1));
    remainingBlocks -= courses.length;
  }

  if (remainingBlocks <= 0) {
    return allocations;
  }

  const totalPriority = courses.reduce((sum, course) => sum + course.priorityScore, 0);

  const distribution = courses.map((course) => {
    const exactShare = totalPriority > 0
      ? (remainingBlocks * course.priorityScore) / totalPriority
      : remainingBlocks / courses.length;

    return {
      id: course.id,
      priorityScore: course.priorityScore,
      baseShare: Math.floor(exactShare),
      remainder: exactShare - Math.floor(exactShare)
    };
  });

  distribution.forEach((item) => {
    allocations.set(item.id, allocations.get(item.id) + item.baseShare);
  });

  let assigned = distribution.reduce((sum, item) => sum + item.baseShare, 0);
  let leftover = remainingBlocks - assigned;

  distribution.sort((a, b) => {
    if (b.remainder !== a.remainder) return b.remainder - a.remainder;
    if (b.priorityScore !== a.priorityScore) return b.priorityScore - a.priorityScore;
    return 0;
  });

  let index = 0;
  while (leftover > 0) {
    const current = distribution[index % distribution.length];
    allocations.set(current.id, allocations.get(current.id) + 1);
    leftover -= 1;
    index += 1;
  }

  return allocations;
}

function distributeCoursesAcrossBlocks(blocks, courses) {
  const coursePool = courses.map((course) => ({
    ...course,
    remainingBlocks: course.allocatedBlocks
  }));

  const schedule = [];
  let lastAssignedCourseId = null;

  blocks.forEach((block) => {
    let candidates = coursePool
      .filter((course) => course.remainingBlocks > 0 && course.id !== lastAssignedCourseId)
      .sort(compareCourseCandidates);

    if (!candidates.length) {
      candidates = coursePool
        .filter((course) => course.remainingBlocks > 0)
        .sort(compareCourseCandidates);
    }

    const selectedCourse = candidates[0];

    if (!selectedCourse) {
      return;
    }

    selectedCourse.remainingBlocks -= 1;
    lastAssignedCourseId = selectedCourse.id;

    schedule.push({
      ...block,
      courseId: selectedCourse.id,
      courseName: selectedCourse.name
    });
  });

  return schedule;
}

function compareCourseCandidates(a, b) {
  if (b.remainingBlocks !== a.remainingBlocks) {
    return b.remainingBlocks - a.remainingBlocks;
  }

  if (b.priorityScore !== a.priorityScore) {
    return b.priorityScore - a.priorityScore;
  }

  return a.name.localeCompare(b.name, "tr");
}

function getProximityScore(daysUntilExam) {
  if (daysUntilExam <= 2) return 10;
  if (daysUntilExam <= 5) return 9;
  if (daysUntilExam <= 8) return 8;
  if (daysUntilExam <= 12) return 7;
  if (daysUntilExam <= 16) return 6;
  if (daysUntilExam <= 21) return 5;
  if (daysUntilExam <= 28) return 4;
  if (daysUntilExam <= 35) return 3;
  if (daysUntilExam <= 45) return 2;
  return 1;
}

/* -------------------------------- Helpers -------------------------------- */

function showNotification(message, type = "error") {
  elements.notification.textContent = message;
  elements.notification.classList.remove("hidden");

  if (type === "success") {
    elements.notification.style.background = "rgba(192, 133, 82, 0.14)";
    elements.notification.style.borderColor = "rgba(192, 133, 82, 0.28)";
    elements.notification.style.color = "#8C5A3C";
  } else {
    elements.notification.style.background = "rgba(139, 58, 47, 0.1)";
    elements.notification.style.borderColor = "rgba(139, 58, 47, 0.28)";
    elements.notification.style.color = "#8b3a2f";
  }
}

function clearNotification() {
  elements.notification.textContent = "";
  elements.notification.classList.add("hidden");
  elements.notification.removeAttribute("style");
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function parseDateInput(dateString) {
  if (!dateString) return null;
  const date = new Date(`${dateString}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getTodayAtMidnight() {
  const today = new Date();
  return new Date(today.getFullYear(), today.getMonth(), today.getDate());
}

function calculateDaysUntilExam(examDateString) {
  const examDate = parseDateInput(examDateString);
  const today = getTodayAtMidnight();
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((examDate - today) / msPerDay);
}

function timeToMinutes(timeString) {
  const [hours, minutes] = timeString.split(":").map(Number);
  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }

  return (hours * 60) + minutes;
}

function minutesToTime(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function getPriorityLabel(score) {
  if (score >= 75) return "Yüksek";
  if (score >= 50) return "Orta";
  return "Düşük";
}

function getPriorityLevelClass(score) {
  if (score >= 75) return "level-pill--high";
  if (score >= 50) return "level-pill--medium";
  return "level-pill--low";
}