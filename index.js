const sounds = {
  correct: new Audio("https://www.myinstants.com/media/sounds/correct.mp3"),
  wrong: new Audio("https://www.myinstants.com/media/sounds/wrong-answer.mp3"),
  gameOver: new Audio("https://actions.google.com/sounds/v1/cartoon/wood_plank_flicks.ogg"),
  tick: new Audio("https://actions.google.com/sounds/v1/alarms/beep_short.ogg"),
  timeUp: new Audio("https://actions.google.com/sounds/v1/cartoon/pop.ogg"),
};
 
function playSound(soundName) {
  const audio = sounds[soundName];
  if (audio) {
    audio.currentTime = 0;
    audio.play();
  }
}

function initCustomSelects() {
  document.querySelectorAll(".custom-select").forEach((select) => {
    const trigger = select.querySelector(".custom-select-trigger");
    const options = select.querySelectorAll(".custom-select-option");
    const hiddenInput = select.parentElement.querySelector('input[type="hidden"]');
    const textSpan = trigger.querySelector(".custom-select-text");
    const iconSpan = trigger.querySelector(".custom-select-icon");
 
    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      document.querySelectorAll(".custom-select.open").forEach((s) => {
        if (s !== select) s.classList.remove("open");
      });
      select.classList.toggle("open");
    });
 
    options.forEach((option) => {
      option.addEventListener("click", () => {
        const value = option.dataset.value;
        const icon = option.querySelector("i").outerHTML;
        const text = option.textContent.trim();
 
        select.dataset.value = value;
        if (hiddenInput) hiddenInput.value = value;
        textSpan.textContent = text;
        iconSpan.innerHTML = icon;
 
        options.forEach((o) => o.classList.remove("selected"));
        option.classList.add("selected");
        select.classList.remove("open");
      });
    });
  });
}
 
function initNumberInputs() {
  document.querySelectorAll(".number-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const wrapper = btn.closest(".number-input-wrapper");
      const input = wrapper.querySelector('input[type="number"]');
      const min = parseInt(input.min) || 1;
      const max = parseInt(input.max) || 50;
      let value = parseInt(input.value) || min;
 
      if (btn.dataset.action === "increment" && value < max) {
        input.value = value + 1;
      } else if (btn.dataset.action === "decrement" && value > min) {
        input.value = value - 1;
      }
    });
  });
}
 
function initClickOutside() {
  document.addEventListener("click", () => {
    document.querySelectorAll(".custom-select.open").forEach((s) =>
      s.classList.remove("open")
    );
  });
}
 

class Quiz {
  constructor(playerName, numberOfQuestions, category, difficulty) {
    this.playerName = playerName;
    this.numberOfQuestions = numberOfQuestions;
    this.category = category;
    this.difficulty = difficulty;
 
    this.score = 0;
    this.questions = [];
    this.currentQuestionIndex = 0;
  }
 
  buildApiUrl() {
    let url = `https://opentdb.com/api.php?amount=${this.numberOfQuestions}`;
    if (this.category) url += `&category=${this.category}`;
    if (this.difficulty) url += `&difficulty=${this.difficulty}`;
    return url;
  }
 
  async getQuestions() {
    let url = this.buildApiUrl();
    let response = await fetch(url);
 
    if (!response.ok) throw new Error("Network response was not ok");
 
    const data = await response.json();
 
    if (data.response_code === 0) {
      this.questions = data.results;
      return this.questions;
    }
  }
 
  incrementScore() {
    this.score += 1;
  }
 
  getCurrentQuestion() {
    if (this.currentQuestionIndex < this.questions.length) {
      return this.questions[this.currentQuestionIndex];
    }
    return null;
  }
 
  nextQuestion() {
    this.currentQuestionIndex += 1;
    return this.currentQuestionIndex < this.questions.length;
  }
 
  isComplete() {
    return this.currentQuestionIndex >= this.questions.length;
  }
 
  getScorePercentage() {
    return Math.round((this.score / this.numberOfQuestions) * 100);
  }
 
  saveHighScore() {
    let highScores = this.getHighScores();
 
    const newScore = {
      name: this.playerName,
      score: this.score,
      total: this.numberOfQuestions,
      percentage: this.getScorePercentage(),
      difficulty: this.difficulty,
      date: new Date().toLocaleDateString(),
    };
 
    highScores.push(newScore);
    highScores.sort((a, b) => b.percentage - a.percentage);
    highScores = highScores.slice(0, 10);
 
    localStorage.setItem("quizHighScores", JSON.stringify(highScores));
  }
 
  getHighScores() {
    try {
      const scores = localStorage.getItem("quizHighScores");
      return JSON.parse(scores) || [];
    } catch {
      return [];
    }
  }
 
  isHighScore() {
    if (this.getScorePercentage() === 0) return false;
 
    const highScores = this.getHighScores();
    if (highScores.length < 10) return true;
 
    const lowestScore = highScores[highScores.length - 1];
    return this.getScorePercentage() > lowestScore.percentage;
  }
 
  endQuiz() {
    playSound("gameOver");
 
    const percentage = this.getScorePercentage();
    const isNewHighScore = this.isHighScore();
 
    if (isNewHighScore) this.saveHighScore();
 
    const highScores = this.getHighScores();
 
    let leaderboardRows = "";
    highScores.forEach((player, index) => {
      let medalClass = "";
      if (index === 0) medalClass = "gold";
      else if (index === 1) medalClass = "silver";
      else if (index === 2) medalClass = "bronze";
 
      leaderboardRows += `
        <li class="leaderboard-item ${medalClass}">
          <span class="leaderboard-rank">#${index + 1}</span>
          <span class="leaderboard-name">${player.name}</span>
          <span class="leaderboard-score">${player.percentage}%</span>
        </li>
      `;
    });
 
    return `
      <div class="game-card results-card" role="dialog" aria-labelledby="gameResult">
        <h2 id="gameResult" class="results-title">Quiz Complete!</h2>
        <p class="results-score-display">${this.score}/${this.numberOfQuestions}</p>
        <p class="results-percentage">${percentage}% Accuracy</p>
 
        ${isNewHighScore ? `<div class="new-record-badge"><i class="fa-solid fa-star"></i> New High Score!</div>` : ""}
 
        <div class="leaderboard">
          <h4 class="leaderboard-title">
            <i class="fa-solid fa-trophy"></i> Leaderboard
          </h4>
          <ul class="leaderboard-list">
            ${leaderboardRows}
          </ul>
        </div>
 
        <div class="action-buttons">
          <button class="btn-restart" aria-label="Play again">
            <i class="fa-solid fa-rotate-right"></i> Play Again
          </button>
        </div>
      </div>
    `;
  }
}
 

class Question {
  constructor(quiz, container, onQuizEnd) {
    this.quiz = quiz;
    this.container = container;
    this.onQuizEnd = onQuizEnd;
    this.questionData = quiz.getCurrentQuestion();
    this.index = quiz.currentQuestionIndex;
 
    this.question = this.decodeHtml(this.questionData.question);
    this.correctAnswer = this.decodeHtml(this.questionData.correct_answer);
    this.category = this.decodeHtml(this.questionData.category);
    this.difficulty = this.questionData.difficulty;
 
    const self = this;
    this.wrongAnswers = this.questionData.incorrect_answers.map(function (text) {
      return self.decodeHtml(text);
    });
 
    this.allAnswers = this.shuffleAnswers();
 
    this.answered = false;
    this.timerInterval = null;
    this.timeRemaining = 15;
  }
 
  decodeHtml(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    return doc.documentElement.textContent;
  }
 
  shuffleAnswers() {
    const arrayShuffle = [...this.wrongAnswers, this.correctAnswer];
    for (let i = arrayShuffle.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arrayShuffle[i], arrayShuffle[j]] = [arrayShuffle[j], arrayShuffle[i]];
    }
    return arrayShuffle;
  }
 
  getProgress() {
    return Math.round(((this.index + 1) / this.quiz.numberOfQuestions) * 100);
  }
 
  displayQuestion() {
    const progressPercentage = this.getProgress();
 
    const questionCard = `
<div class="game-card question-card" role="region" aria-label="Round 1 of 5">
  <div class="xp-bar-container">
    <div class="xp-bar-header">
      <span class="xp-label"><i class="fa-solid fa-bolt"></i> Progress</span>
      <span class="xp-value">Round ${this.index + 1}/${this.quiz.numberOfQuestions}</span>
    </div>
    <div class="xp-bar">
      <div class="xp-bar-fill" style="width: ${progressPercentage}%"
        role="progressbar" aria-valuenow="${progressPercentage}" aria-valuemin="0" aria-valuemax="100">
      </div>
    </div>
  </div>
 
  <div class="stats-row">
    <div class="stat-badge category">
      <i class="fa-solid fa-bookmark"></i>
      <span>${this.category}</span>
    </div>
    <div class="stat-badge difficulty easy">
      <i class="fa-solid fa-face-smile"></i>
      <span>${this.difficulty}</span>
    </div>
    <div class="stat-badge timer warning" aria-live="polite" aria-label="Time remaining">
      <i class="fa-solid fa-stopwatch"></i>
      <span class="timer-value">${this.timeRemaining}</span>
    </div>
    <div class="stat-badge counter">
      <i class="fa-solid fa-gamepad"></i>
      <span>${this.index + 1}/${this.quiz.numberOfQuestions}</span>
    </div>
  </div>
 
  <h2 class="question-text" id="questionText">${this.question}</h2>
 
  <div class="answers-grid" role="listbox" aria-labelledby="questionText">
    <button class="answer-btn" role="option" tabindex="0" data-index="0"
      data-answer="${this.allAnswers[0]}" aria-label="Answer 1: ${this.allAnswers[0]}. Press 1 to select.">
      <span class="answer-key">1</span>
      <span class="answer-text">${this.allAnswers[0]}</span>
    </button>
    <button class="answer-btn" role="option" tabindex="0" data-index="1"
      data-answer="${this.allAnswers[1]}" aria-label="Answer 2: ${this.allAnswers[1]}. Press 2 to select.">
      <span class="answer-key">2</span>
      <span class="answer-text">${this.allAnswers[1]}</span>
    </button>
    <button class="answer-btn" role="option" tabindex="0" data-index="2"
      data-answer="${this.allAnswers[2]}" aria-label="Answer 3: ${this.allAnswers[2]}. Press 3 to select.">
      <span class="answer-key">3</span>
      <span class="answer-text">${this.allAnswers[2]}</span>
    </button>
    <button class="answer-btn" role="option" tabindex="0" data-index="3"
      data-answer="${this.allAnswers[3]}" aria-label="Answer 4: ${this.allAnswers[3]}. Press 4 to select.">
      <span class="answer-key">4</span>
      <span class="answer-text">${this.allAnswers[3]}</span>
    </button>
  </div>
 
  <div id="timeUpContainer"></div>
 
  <p class="keyboard-hint">
    <i class="fa-regular fa-keyboard"></i> Press 1-4 to select
  </p>
  <div class="score-panel">
    <div class="score-item">
      <div class="score-item-label">Score</div>
      <div class="score-item-value">${this.quiz.score}</div>
    </div>
  </div>
</div>`;
 
    this.container.innerHTML = questionCard;
    this.addEventListeners();
    this.startTimer();
  }
 
  addEventListeners() {
    const buttons = document.querySelectorAll(".answer-btn");
 
    buttons.forEach((button) => {
      button.addEventListener("click", () => this.checkAnswer(button));
    });
 
    this.handleKeyboard = (e) => {
      if (["1", "2", "3", "4"].includes(e.key)) {
        const index = parseInt(e.key) - 1;
        this.checkAnswer(buttons[index]);
      }
    };
 
    document.addEventListener("keydown", this.handleKeyboard);
  }
 
  removeEventListeners() {
    document.removeEventListener("keydown", this.handleKeyboard);
  }
 
  startTimer() {
    const timerDisplay = document.querySelector(".timer-value");
    const timerContainer = document.querySelector(".stat-badge.timer");
 
    if (timerDisplay) timerDisplay.textContent = this.timeRemaining;
 
    this.timerInterval = setInterval(() => {
      this.timeRemaining -= 1;
 
      if (timerDisplay) timerDisplay.textContent = this.timeRemaining;
 
      if (this.timeRemaining <= 5 && this.timeRemaining > 0) playSound("tick");
      if (this.timeRemaining <= 10 && timerContainer) timerContainer.classList.add("warning");
      if (this.timeRemaining <= 0) {
        this.stopTimer();
        this.handleTimeUp();
      }
    }, 1000);
  }
 
  stopTimer() {
    clearInterval(this.timerInterval);
  }
 
  handleTimeUp() {
    this.answered = true;
    this.removeEventListeners();
    playSound("timeUp");
 
    const timeUpContainer = document.getElementById("timeUpContainer");
    if (timeUpContainer) {
      timeUpContainer.innerHTML = `
        <div class="time-up-message">
          <i class="fa-solid fa-clock"></i> TIME'S UP!
        </div>`;
    }
 
    this.highlightCorrectAnswer();
    this.animateQuestion(1500);
  }
 
  checkAnswer(choiceElement) {
    if (this.answered) return;
    this.answered = true;
    this.stopTimer();
 
    const selectedAnswer = choiceElement.getAttribute("data-answer");
 
    if (selectedAnswer.toLowerCase() === this.correctAnswer.toLowerCase()) {
      choiceElement.classList.add("correct");
      this.quiz.incrementScore();
      playSound("correct");
    } else {
      choiceElement.classList.add("wrong");
      this.highlightCorrectAnswer();
      playSound("wrong");
    }
 
    document.querySelectorAll(".answer-btn").forEach((btn) => {
      if (btn !== choiceElement) btn.classList.add("disabled");
    });
 
    this.animateQuestion(0);
  }
 
  highlightCorrectAnswer() {
    document.querySelectorAll(".answer-btn").forEach((button) => {
      if (button.getAttribute("data-answer").toLowerCase() === this.correctAnswer.toLowerCase()) {
        button.classList.add("correct-reveal");
      }
    });
  }
 
  getNextQuestion() {
    const hasNext = this.quiz.nextQuestion();
 
    if (hasNext) {
      const newNextQuestion = new Question(this.quiz, this.container, this.onQuizEnd);
      newNextQuestion.displayQuestion();
    } else {
      this.container.innerHTML = this.quiz.endQuiz();
 
      const playAgainBtn = document.querySelector(".btn-restart");
      if (playAgainBtn) {
        playAgainBtn.addEventListener("click", () => window.location.reload());
      }
    }
  }
 
  animateQuestion(duration) {
    setTimeout(() => {
      const card = document.querySelector(".question-card");
      if (card) card.classList.add("exit");
      setTimeout(() => this.getNextQuestion(), duration);
    }, 1500);
  }
}
 

const quizOptions = document.getElementById("quizOptions");
const playerName = document.getElementById("playerName");
const categoryMenu = document.getElementById("categoryMenu");
const difficultyOptions = document.getElementById("difficultyOptions");
const questionsNumber = document.getElementById("questionsNumber");
const startQuizBtn = document.getElementById("startQuiz");
const questionsContainer = document.querySelector(".questions-container");
 
let currentQuiz = null;
 
startQuizBtn.addEventListener("click", function (e) {
  e.preventDefault();
  startQuiz();
});
 
questionsNumber.addEventListener("keydown", (e) => {
  if (e.key === "Enter") startQuiz();
});
 
function showLoading() {
  questionsContainer.innerHTML = `
    <div class="loading-overlay">
      <div class="loading-spinner"></div>
      <p class="loading-text">Loading Questions...</p>
    </div>`;
}
 
function hideLoading() {
  questionsContainer.innerHTML = "";
}
 
function showError() {
  questionsContainer.innerHTML = `
    <div class="game-card error-card">
      <div class="error-icon">
        <i class="fa-solid fa-triangle-exclamation"></i>
      </div>
      <h3 class="error-title">Oops! Something went wrong</h3>
      <p class="error-message">Failed to load questions. Please try again.</p>
      <button class="btn-play retry-btn">
        <i class="fa-solid fa-rotate-right"></i> Try Again
      </button>
    </div>`;
 
  document.querySelector(".retry-btn").addEventListener("click", resetToStart);
}
 
function validateForm() {
  if (!questionsNumber.value) return "Please enter the number of questions.";
  if (questionsNumber.value > 50) return "Maximum 50 questions allowed.";
  if (questionsNumber.value <= 0) return "Minimum 1 question required.";
}
 
function showFormError(message) {
  const errorDiv = document.createElement("div");
  errorDiv.className = "form-error";
  errorDiv.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> ${message}`;
  quizOptions.insertBefore(errorDiv, startQuizBtn);
  setTimeout(() => errorDiv.remove(), 3000);
}
 
function resetToStart() {
  quizOptions.reset();
  questionsContainer.innerHTML = "";
  quizOptions.classList.remove("hidden");
  currentQuiz = null;
}
 
async function startQuiz() {
  const error = validateForm();
  if (error) {
    showFormError(error);
    return;
  }
 
  if (!playerName.value) playerName.value = "Player";
 
  const categorySelectEl = document.getElementById("categorySelect");
  const difficultySelectEl = document.getElementById("difficultySelect");
 
  const catValue = categorySelectEl ? categorySelectEl.getAttribute("data-value") : "";
  const diffValue = difficultySelectEl ? difficultySelectEl.getAttribute("data-value") : "easy";
 
  quizOptions.classList.add("hidden");
  showLoading();
 
  try {
    currentQuiz = new Quiz(playerName.value, questionsNumber.value, catValue, diffValue);
    await currentQuiz.getQuestions();
    hideLoading();
 
    if (!currentQuiz.questions || currentQuiz.questions.length === 0) {
      showError();
      return;
    }
 
    const question = new Question(currentQuiz, questionsContainer);
    question.displayQuestion();
  } catch {
    hideLoading();
    showError();
  }
}
 

 
document.addEventListener("DOMContentLoaded", () => {
  initCustomSelects();
  initNumberInputs();
  initClickOutside();
});