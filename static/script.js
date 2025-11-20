const display = document.getElementById('display');
const buttons = document.querySelector('.buttons');
const startBtn = document.getElementById('start-btn');

let currentInput = '';
let shouldResetDisplay = false;

buttons.addEventListener('click', (event) => {
    const target = event.target;
    const value = target.dataset.value;

    if (!target.matches('button')) {
        return;
    }

    if (value) {
        handleInput(value);
    } else if (target.id === 'clear') {
        clearDisplay();
    } else if (target.id === 'backspace') {
        deleteLastChar();
    } else if (target.id === 'equals') {
        evaluateExpression();
    }
});

function handleInput(value) {
    if (shouldResetDisplay) {
        currentInput = '';
        shouldResetDisplay = false;
    }
    // Avoid multiple leading zeros
    if (currentInput === '0' && value !== '.') {
        currentInput = '';
    }

    // Avoid multiple decimal points in a number
    if (value === '.') {
        const operators = ['+', '-', '*', '/'];
        let lastOperatorIndex = -1;
        for (const operator of operators) {
            lastOperatorIndex = Math.max(lastOperatorIndex, currentInput.lastIndexOf(operator));
        }
        const lastNumber = currentInput.substring(lastOperatorIndex + 1);
        if (lastNumber.includes('.')) {
            return;
        }
    }

    currentInput += value;
    updateDisplay();
}

function clearDisplay() {
    currentInput = '0';
    shouldResetDisplay = false;
    updateDisplay();
    currentInput = '';
}

function deleteLastChar() {
    if (shouldResetDisplay || currentInput.length === 1) {
        clearDisplay();
        return;
    }
    currentInput = currentInput.slice(0, -1);
    updateDisplay();
}

async function evaluateExpression() {
    if (currentInput === '') {
        return;
    }
    try {
        // Sanitize input for eval
        const sanitizedQuery = currentInput.replace(/[^-()\d/*+.]/g, '');
        const response = await fetch(`/api/calculate?query=${encodeURIComponent(sanitizedQuery)}`);
        const data = await response.json();
        if (data.error) {
            currentInput = 'Error';
        } else {
            currentInput = data.result;
        }
        shouldResetDisplay = true;
        updateDisplay();
    } catch (error) {
        currentInput = 'Error';
        shouldResetDisplay = true;
        updateDisplay();
    }
}

function updateDisplay() {
    display.textContent = currentInput === '' ? '0' : currentInput;
}

// Voice Recognition
const recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
if (recognition) {
    recognition.lang = 'en-US';
    recognition.interimResults = true; // Enable interim results

    recognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = 0; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
                finalTranscript += transcript;
            } else {
                interimTranscript += transcript;
            }
        }

        display.textContent = interimTranscript || finalTranscript;

        if (finalTranscript) {
            currentInput = preprocessTranscript(finalTranscript);
            evaluateExpression();
        }
    };

    recognition.onerror = (event) => {
        let errorMessage = 'An error occurred during recognition.';
        if (event.error === 'no-speech') {
            errorMessage = 'No speech was detected. Please try again.';
        } else if (event.error === 'audio-capture') {
            errorMessage = 'Microphone not available. Please check your microphone settings.';
        } else if (event.error === 'not-allowed') {
            errorMessage = 'Permission to use microphone was denied. Please allow microphone access.';
        }
        display.textContent = 'Error: ' + errorMessage;
    };

    startBtn.addEventListener('click', () => {
        recognition.start();
        display.textContent = 'Listening...';
    });
} else {
    startBtn.style.display = 'none';
}

function preprocessTranscript(transcript) {
    let processed = transcript.toLowerCase()
        .replace(/multiplied by/gi, '*')
        .replace(/multiply by/gi, '*')
        .replace(/multiply/gi, '*')
        .replace(/times/gi, '*')
        .replace(/x/gi, '*')
        .replace(/divided by/gi, '/')
        .replace(/divide/gi, '/')
        .replace(/plus/gi, '+')
        .replace(/add/gi, '+')
        .replace(/minus/gi, '-')
        .replace(/subtract/gi, '-')
        .replace(/point/gi, '.')
        .replace(/\s/g, ''); // remove spaces after replacements

    // If the query ends up with no operators, but had numbers,
    // it might be a case of "2 4" instead of "24".
    // This is a bit of a guess, but we can try to split it.
    if (!/(\+|-|\*|\/)/.test(processed) && processed.length > 1) {
        // check if there are numbers separated by space in original transcript
        const numbers = transcript.split(' ').filter(s => !isNaN(parseFloat(s)));
        if (numbers.length > 1) {
            // if so, we assume the user just said the numbers and we should not concatenate them
            // this is not a calculator expression, so we just display the numbers
            return transcript;
        }
    }

    return processed;
}
