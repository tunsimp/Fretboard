// Basic configuration
const STRINGS = [
  { name: "E", octave: 2 }, // 6th string (lowest) - E2
  { name: "A", octave: 2 }, // A2
  { name: "D", octave: 3 }, // D3
  { name: "G", octave: 3 }, // G3
  { name: "B", octave: 3 }, // B3
  { name: "E", octave: 4 }, // 1st string (highest) - E4
];

const NOTE_ORDER = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

function getNoteIndex(name) {
  return NOTE_ORDER.indexOf(name);
}

function indexToNote(index) {
  const wrapped = ((index % 12) + 12) % 12;
  return NOTE_ORDER[wrapped];
}

function getNoteAt(string, fret) {
  const open = STRINGS[string];
  // Find the note index of the open string
  const openIndex = getNoteIndex(open.name);
  // Add fret steps
  const total = openIndex + fret;
  const name = indexToNote(total);
  // Octave increases every 12 semitones
  const octaveOffset = Math.floor((openIndex + fret) / 12) - Math.floor(openIndex / 12);
  const octave = open.octave + octaveOffset;
  return { name, octave };
}

function createFretboard(maxFrets) {
  const fretboard = document.getElementById("fretboard");
  if (!fretboard) return;
  fretboard.innerHTML = "";

  // Main fretboard markup
  const frets = document.createElement("div");
  frets.className = "frets";

  for (let fret = 0; fret <= maxFrets; fret++) {
    const fretEl = document.createElement("div");
    fretEl.className = "fret";
    frets.appendChild(fretEl);
  }

  const strings = document.createElement("div");
  strings.className = "strings";

  // 6 strings, lowest at top visually
  for (let s = 0; s < STRINGS.length; s++) {
    const stringIndex = s; // 0 = low E, 5 = high E

    const stringEl = document.createElement("div");
    stringEl.className = "string";

    const line = document.createElement("div");
    line.className = "string-line";
    stringEl.appendChild(line);

    const positions = document.createElement("div");
    positions.className = "positions";

    for (let fret = 0; fret <= maxFrets; fret++) {
      const pos = document.createElement("button");
      pos.type = "button";
      pos.className = "position";
      pos.setAttribute("data-string", stringIndex.toString());
      pos.setAttribute("data-fret", fret.toString());

      const note = getNoteAt(stringIndex, fret);
      const label = document.createElement("span");
      label.className = "position-label";
      label.textContent = note.name;

      pos.dataset.noteName = note.name;

      pos.appendChild(label);
      positions.appendChild(pos);
    }

    stringEl.appendChild(positions);
    strings.appendChild(stringEl);
  }

  const inlays = createInlays(maxFrets);
  const labels = createFretLabels(maxFrets);

  fretboard.appendChild(frets);
  fretboard.appendChild(strings);
  fretboard.appendChild(inlays);
  fretboard.appendChild(labels);

  attachPositionHandlers();
}

// Quiz state
let quizRunning = false;
let quizTargetNote = null;
let quizTimerId = null;
let quizRemaining = 0;
let quizCorrect = 0;
let quizTotal = 0;

const QUIZ_TIME_PER_QUESTION = 10; // seconds

function pickRandomNoteTarget() {
  const positions = Array.from(document.querySelectorAll(".position"));
  if (!positions.length) return null;
  const randomPos = positions[Math.floor(Math.random() * positions.length)];
  return randomPos.dataset.noteName || null;
}

function updateQuizDisplay() {
  const targetEl = document.getElementById("quiz-target");
  const timerEl = document.getElementById("quiz-timer");
  const scoreEl = document.getElementById("quiz-score");

  if (targetEl) {
    targetEl.textContent = quizTargetNote
      ? `Target: ${quizTargetNote}`
      : "Target: —";
  }

  if (timerEl) {
    timerEl.textContent = `Time: ${quizRemaining.toFixed(1)}s`;
  }

  if (scoreEl) {
    scoreEl.textContent = `Score: ${quizCorrect}/${quizTotal}`;
  }
}

function setQuizFeedback(text, status) {
  const feedbackEl = document.getElementById("quiz-feedback");
  if (!feedbackEl) return;

  feedbackEl.textContent = text;
  feedbackEl.classList.remove("correct", "wrong");
  if (status) {
    feedbackEl.classList.add(status);
  }
}

function stopQuizTimer() {
  if (quizTimerId != null) {
    clearInterval(quizTimerId);
    quizTimerId = null;
  }
}

function startQuizTimer() {
  stopQuizTimer();
  quizRemaining = QUIZ_TIME_PER_QUESTION;
  updateQuizDisplay();

  quizTimerId = setInterval(() => {
    quizRemaining -= 0.1;
    if (quizRemaining <= 0) {
      quizRemaining = 0;
      quizTotal += 1;
      updateQuizDisplay();
      setQuizFeedback(`Time's up! It was ${quizTargetNote}.`, "wrong");
      stopQuizTimer();
      setTimeout(nextQuizQuestion, 900);
    } else {
      updateQuizDisplay();
    }
  }, 100);
}

function nextQuizQuestion() {
  quizTargetNote = pickRandomNoteTarget();
  setQuizFeedback("Click the correct fret for this note.", null);
  updateQuizDisplay();
  startQuizTimer();
}

function handleQuizGuess(clickedNote) {
  if (!quizRunning || !quizTargetNote) return;

  const isCorrect = clickedNote === quizTargetNote;
  quizTotal += 1;
  if (isCorrect) {
    quizCorrect += 1;
  }

  stopQuizTimer();

  setQuizFeedback(
    isCorrect
      ? `Correct! It was ${quizTargetNote}.`
      : `Not quite. It was ${quizTargetNote}.`,
    isCorrect ? "correct" : "wrong",
  );

  updateQuizDisplay();
  setTimeout(nextQuizQuestion, 900);
}

function toggleQuiz() {
  const button = document.getElementById("quiz-toggle");
  if (!button) return;

  if (quizRunning) {
    quizRunning = false;
    stopQuizTimer();
    quizTargetNote = null;
    button.textContent = "Start quiz";
    button.classList.remove("quiz-running");
    setQuizFeedback("Quiz stopped.", null);
    updateQuizDisplay();
  } else {
    quizRunning = true;
    quizCorrect = 0;
    quizTotal = 0;
    button.textContent = "Stop quiz";
    button.classList.add("quiz-running");
    nextQuizQuestion();
  }
}

function createFretLabels(maxFrets) {
  const container = document.createElement("div");
  container.className = "fret-labels";

  for (let fret = 0; fret <= maxFrets; fret++) {
    const span = document.createElement("span");
    span.textContent = fret.toString();
    container.appendChild(span);
  }

  return container;
}

function createInlays(maxFrets) {
  const container = document.createElement("div");
  container.className = "inlays";

  const row = document.createElement("div");
  row.className = "inlay-row";

  // Typical dot frets: 3,5,7,9,12 (double),15,17,19,21
  const dotFrets = [3, 5, 7, 9, 12, 15, 17, 19, 21];
  const activeDots = dotFrets.filter((f) => f <= maxFrets);

  if (activeDots.length === 0) return container;

  const lastFret = maxFrets;

  activeDots.forEach((fret) => {
    const inlay = document.createElement("div");
    inlay.className = "inlay";

    if (fret === 12 || fret === 24) {
      inlay.classList.add("double");
    }

    inlay.style.marginInlineStart = `${(fret / lastFret) * 100}%`;
    row.appendChild(inlay);
  });

  container.appendChild(row);
  return container;
}

function attachPositionHandlers() {
  const positions = document.querySelectorAll(".position");
  const noteText = document.getElementById("note-text");
  const noteDetail = document.getElementById("note-detail");

  positions.forEach((button) => {
    button.addEventListener("click", () => {
      positions.forEach((b) => b.classList.remove("active"));
      button.classList.add("active");

      const string = parseInt(button.getAttribute("data-string") || "0", 10);
      const fret = parseInt(button.getAttribute("data-fret") || "0", 10);
      const note = getNoteAt(string, fret);

      const humanStringNumber = 6 - string; // 6 = low E, 1 = high E (music convention)
      const tuning = STRINGS[string];

      if (noteText) {
        noteText.textContent = `${note.name}${note.octave}`;
      }

      if (noteDetail) {
        noteDetail.textContent = `String ${humanStringNumber} (${tuning.name}${tuning.octave}), fret ${fret}`;
      }

      if (quizRunning) {
        handleQuizGuess(note.name);
      }
    });
  });
}

function init() {
  const selector = document.getElementById("fret-count-select");
  const defaultFrets = selector ? parseInt(selector.value, 10) || 21 : 21;

  createFretboard(defaultFrets);

  if (selector) {
    selector.addEventListener("change", () => {
      const frets = parseInt(selector.value, 10) || 21;
      createFretboard(frets);

      // When fret count changes during a quiz, reset questions to keep things consistent
      if (quizRunning) {
        quizCorrect = 0;
        quizTotal = 0;
        nextQuizQuestion();
      }
    });
  }

  const quizButton = document.getElementById("quiz-toggle");
  if (quizButton) {
    quizButton.addEventListener("click", toggleQuiz);
  }
}

window.addEventListener("DOMContentLoaded", init);

