const audioFiles = {
    'start': 'audio/เริ่มจับเวลา.mp3',
    '60': 'audio/เหลือเวลา1นาที.mp3',
    '30': 'audio/เหลือเวลา30วินาที.mp3',
    '0': 'audio/หมดเวลาครับ.mp3'
};

const AudioCtx = window.AudioContext || window.webkitAudioContext;
const audioCtx = new AudioCtx();

let totalSeconds = 0;
let initialTime = 0;
let timerInterval = null;
let isRunning = false;
let isPaused = false;
let isOvertime = false;
let overtimeSeconds = 0;

const display = document.getElementById('display');
const statusText = document.getElementById('status-text');
const minInput = document.getElementById('min-input');
const secInput = document.getElementById('sec-input');
const actionBtn = document.getElementById('action-btn');
const resetBtn = document.getElementById('reset-btn');
const setupPanel = document.getElementById('setup-panel');
const overtimeLabel = document.getElementById('overtime-label');
const mainBody = document.getElementById('main-body');

function playFile(key) {
    const audio = new Audio(audioFiles[key]);

    const playPromise = audio.play();

    if (playPromise !== undefined) {
        playPromise.catch(error => {
            console.warn(`Audio file for '${key}' failed or not found. Using fallback beep.`);
            if (key === 'start') beep(400, 800, 0.2);
            else if (key === '0') beep(1500, 400, 0.3);
            else beep(200, 600, 0.1);
        });
    }
}

function beep(duration, frequency, volume) {
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.frequency.value = frequency;
    oscillator.type = 'square';

    const now = audioCtx.currentTime;
    gainNode.gain.setValueAtTime(volume, now);
    gainNode.gain.setValueAtTime(volume, now + (duration / 1000) - 0.01);
    gainNode.gain.linearRampToValueAtTime(0, now + (duration / 1000));

    oscillator.start(now);
    oscillator.stop(now + duration / 1000);
}

function formatTime(s) {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function updateDisplay() {
    display.textContent = formatTime(totalSeconds);

    display.className = "timer-display text-[25vw] leading-none transition-all duration-300";

    if (totalSeconds <= 5 && totalSeconds > 0) {
        display.classList.add("text-danger", "animate-pulse");
    } else if (totalSeconds <= 30 && totalSeconds > 0) {
        display.classList.add("text-warning");
    } else {
        display.classList.add("text-primary");
    }
}

function setPreset(m, s) {
    if (isRunning || isPaused) resetTimerStates();

    minInput.value = m;
    secInput.value = s.toString().padStart(2, '0');
    totalSeconds = (m * 60) + s;
    initialTime = totalSeconds;
    updateDisplay();
}

function toggleTimer() {
    if (isRunning) {
        pauseTimer();
    } else {
        startTimer();
    }
}

function startTimer() {
    if (audioCtx.state === 'suspended') audioCtx.resume();

    if (!isRunning && !isPaused) {
        const m = parseInt(minInput.value) || 0;
        const s = parseInt(secInput.value) || 0;
        let inputTime = (m * 60) + s;

        if (inputTime <= 0) return;

        totalSeconds = inputTime;
        initialTime = totalSeconds;

        beep(600, 800, 0.2);
        setTimeout(() => {
            playFile('start');
        }, 800);

        setupPanel.style.opacity = "0.2";
        setupPanel.style.pointerEvents = "none";
        statusText.textContent = "RUNNING";
        statusText.className = "text-xl md:text-3xl tech-font text-green-600 uppercase mb-2 tracking-[0.5em] font-bold";
    } else if (isPaused) {
        statusText.textContent = "RUNNING";
        statusText.className = "text-xl md:text-3xl tech-font text-green-600 uppercase mb-2 tracking-[0.5em] font-bold";
    }

    isRunning = true;
    isPaused = false;

    actionBtn.textContent = "PAUSE";
    actionBtn.classList.remove('bg-white', 'text-blue-500', 'border-blue-500');
    actionBtn.classList.add('bg-orange-50', 'text-orange-500', 'border-orange-500');
    actionBtn.style.color = "#f97316";
    actionBtn.style.borderColor = "#f97316";


    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        if (totalSeconds > 0) {
            totalSeconds--;
            updateDisplay();

            if (totalSeconds === 60) playFile('60');
            if (totalSeconds === 30) playFile('30');
            if (totalSeconds <= 5 && totalSeconds > 0) beep(100, 1000, 0.2);

            if (totalSeconds === 0) {
                handleTimeUp();
            }
        }
    }, 1000);
}

function handleTimeUp() {
    clearInterval(timerInterval);

    beep(2000, 800, 0.5);

    setTimeout(() => {
        playFile('0');
    }, 1500);

    isOvertime = true;
    overtimeSeconds = 0;
    overtimeLabel.classList.remove('hidden');

    statusText.textContent = "TIME EXPIRED";
    statusText.className = "text-xl md:text-3xl tech-font text-red-600 uppercase mb-2 tracking-[0.5em] animate-pulse font-bold";

    mainBody.classList.add('animate-flash');

    setTimeout(() => {
        mainBody.classList.remove('animate-flash');
        mainBody.style.backgroundColor = "#fef2f2";
    }, 3000);
}

function pauseTimer() {
    clearInterval(timerInterval);
    isRunning = false;
    isPaused = true;

    actionBtn.textContent = "RESUME";

    statusText.textContent = "PAUSED";
    statusText.className = "text-xl md:text-3xl tech-font text-orange-500 uppercase mb-2 tracking-[0.5em] font-bold";

    mainBody.classList.remove('animate-flash');
}

function resetTimerStates() {
    clearInterval(timerInterval);
    isRunning = false;
    isPaused = false;
    isOvertime = false;
    overtimeSeconds = 0;

    actionBtn.textContent = "START";
    actionBtn.style.color = "";
    actionBtn.style.borderColor = "";
    actionBtn.classList.remove('bg-orange-50', 'text-orange-500', 'border-orange-500');
    actionBtn.classList.add('bg-white');

    setupPanel.style.opacity = "1";
    setupPanel.style.pointerEvents = "auto";

    statusText.textContent = "READY";
    statusText.className = "text-xl md:text-3xl tech-font text-slate-400 uppercase mb-2 tracking-[0.5em] transition-colors duration-300 font-bold";

    overtimeLabel.classList.add('hidden');
    mainBody.classList.remove('animate-flash');
    mainBody.style.backgroundColor = "#f8fafc";
}

function resetTimer() {
    resetTimerStates();

    const m = parseInt(minInput.value) || 0;
    const s = parseInt(secInput.value) || 0;
    totalSeconds = (m * 60) + s;
    updateDisplay();
}

function toggleFullScreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen();
    } else {
        if (document.exitFullscreen) {
            document.exitFullscreen();
        }
    }
}

actionBtn.addEventListener('click', toggleTimer);
resetBtn.addEventListener('click', resetTimer);

document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        e.preventDefault();
        toggleTimer();
    }
    if (e.code === 'KeyR') {
        resetTimer();
    }
    if (e.code === 'KeyF') {
        toggleFullScreen();
    }
});

document.addEventListener('dblclick', toggleFullScreen);

[minInput, secInput].forEach(input => {
    input.addEventListener('change', () => {
        if (!isRunning && !isPaused) {
            const m = parseInt(minInput.value) || 0;
            const s = parseInt(secInput.value) || 0;
            totalSeconds = (m * 60) + s;
            updateDisplay();
        }
    });
    input.addEventListener('keyup', () => {
        if (!isRunning && !isPaused) {
            const m = parseInt(minInput.value) || 0;
            const s = parseInt(secInput.value) || 0;
            totalSeconds = (m * 60) + s;
            updateDisplay();
        }
    });
});