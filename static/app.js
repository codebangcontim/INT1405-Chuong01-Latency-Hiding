document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const form = document.getElementById('reg-form');
  const modeRadios = document.querySelectorAll('input[name="validation_mode"]');
  const modeBadge = document.getElementById('mode-badge');
  const latencySlider = document.getElementById('latency-slider');
  const latencyVal = document.getElementById('latency-val');
  const rttVal = document.getElementById('rtt-val');
  const btnSubmit = document.getElementById('btn-submit');
  const btnText = document.getElementById('btn-text');
  const resultBox = document.getElementById('result-box');
  const btnBadData = document.getElementById('btn-bad-data');
  const btnGoodData = document.getElementById('btn-good-data');
  const btnClearLog = document.getElementById('btn-clear-log');
  const consoleLog = document.getElementById('console-log');

  // Stats DOM
  const statLatency = document.getElementById('stat-latency');
  const statClientTime = document.getElementById('stat-client-time');
  const statRttCount = document.getElementById('stat-rtt-count');
  const statBlocked = document.getElementById('stat-blocked');
  const segClient = document.getElementById('seg-client');
  const segNetwork = document.getElementById('seg-network');

  // Form inputs
  const inputs = {
    username: document.getElementById('username'),
    email: document.getElementById('email'),
    password: document.getElementById('password'),
    age: document.getElementById('age')
  };

  const errorSpans = {
    username: document.getElementById('err-username'),
    email: document.getElementById('err-email'),
    password: document.getElementById('err-password'),
    age: document.getElementById('err-age')
  };

  // State
  let currentMode = 'client'; // 'client' or 'server'
  let totalRtts = 0;
  let totalBlocked = 0;

  // Handle Mode Change
  modeRadios.forEach(radio => {
    radio.addEventListener('change', (e) => {
      currentMode = e.target.value;
      if (currentMode === 'client') {
        modeBadge.textContent = 'Mode B: Client Validation';
        modeBadge.classList.remove('server-mode');
        logMessage('Switched to Mode B: Client-side Pre-Validation (Zero WAN delay on invalid data)', 'info');
      } else {
        modeBadge.textContent = 'Mode A: Server-Side Only';
        modeBadge.classList.add('server-mode');
        logMessage('Switched to Mode A: Server-side Round-Trip Validation (Full WAN delay incurred)', 'info');
      }
      clearErrors();
      hideResult();
    });
  });

  // Handle Latency Slider
  latencySlider.addEventListener('input', (e) => {
    const val = e.target.value;
    latencyVal.textContent = `${val} ms`;
    rttVal.textContent = `(RTT ~${val * 2} ms)`;
  });

  // Client Validation Logic
  function validateClientSide(data) {
    const errors = {};

    // Username validation
    if (!data.username) {
      errors.username = 'Username is required.';
    } else if (data.username.length < 4) {
      errors.username = `Username must be at least 4 characters (got ${data.username.length}).`;
    } else if (!/^[a-zA-Z0-9_]+$/.test(data.username)) {
      errors.username = 'Username can only contain alphanumeric characters and underscores.';
    }

    // Email validation
    const emailRegex = /^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/;
    if (!data.email) {
      errors.email = 'Email address is required.';
    } else if (!emailRegex.test(data.email)) {
      errors.email = 'Invalid email address format (e.g., student@ptit.edu.vn).';
    }

    // Password validation
    if (!data.password) {
      errors.password = 'Password is required.';
    } else if (data.password.length < 8) {
      errors.password = `Password must be at least 8 characters (got ${data.password.length}).`;
    } else if (!/[A-Z]/.test(data.password)) {
      errors.password = 'Password must include at least one uppercase letter (A-Z).';
    } else if (!/[0-9]/.test(data.password)) {
      errors.password = 'Password must include at least one number (0-9).';
    } else if (!/[!@#$%^&*(),.?":{}|<>]/.test(data.password)) {
      errors.password = 'Password must include at least one special character.';
    }

    // Age validation
    if (data.age === '' || data.age === null) {
      errors.age = 'Age is required.';
    } else {
      const ageNum = parseInt(data.age, 10);
      if (isNaN(ageNum) || ageNum < 18 || ageNum > 120) {
        errors.age = `Age must be between 18 and 120 (got ${data.age}).`;
      }
    }

    return errors;
  }

  // Clear errors
  function clearErrors() {
    Object.keys(errorSpans).forEach(key => {
      errorSpans[key].textContent = '';
      const group = document.getElementById(`group-${key}`);
      if (group) {
        group.classList.remove('has-error', 'is-valid');
      }
    });
  }

  // Display errors
  function displayErrors(errors) {
    clearErrors();
    Object.keys(errors).forEach(key => {
      if (errorSpans[key]) {
        errorSpans[key].textContent = errors[key];
        const group = document.getElementById(`group-${key}`);
        if (group) group.classList.add('has-error');
      }
    });

    // Mark valid fields
    Object.keys(inputs).forEach(key => {
      if (!errors[key] && inputs[key].value.trim() !== '') {
        const group = document.getElementById(`group-${key}`);
        if (group) group.classList.add('is-valid');
      }
    });
  }

  // Log to UI console
  function logMessage(msg, type = 'info') {
    const entry = document.createElement('div');
    entry.className = `log-entry ${type}`;
    const timestamp = new Date().toLocaleTimeString();
    entry.textContent = `[${timestamp}] ${msg}`;
    consoleLog.appendChild(entry);
    consoleLog.scrollTop = consoleLog.scrollHeight;
  }

  function showResult(text, isSuccess) {
    resultBox.style.display = 'block';
    resultBox.className = `alert-box ${isSuccess ? 'success' : 'error'}`;
    resultBox.textContent = text;
  }

  function hideResult() {
    resultBox.style.display = 'none';
  }

  // Form Submit Handler
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideResult();
    clearErrors();

    const formData = {
      username: inputs.username.value.trim(),
      email: inputs.email.value.trim(),
      password: inputs.password.value,
      age: inputs.age.value.trim(),
      simulated_delay_ms: parseInt(latencySlider.value, 10)
    };

    const overallStart = performance.now();

    if (currentMode === 'client') {
      // MODE B: Client-side Pre-Validation
      const clientStart = performance.now();
      const validationErrors = validateClientSide(formData);
      const clientEnd = performance.now();
      const clientDuration = (clientEnd - clientStart).toFixed(2);

      statClientTime.textContent = `${clientDuration} ms`;

      if (Object.keys(validationErrors).length > 0) {
        // Validation Failed locally! Latency hidden.
        displayErrors(validationErrors);
        totalBlocked++;
        statBlocked.textContent = totalBlocked;

        const totalElapsed = (performance.now() - overallStart).toFixed(2);
        statLatency.textContent = `${totalElapsed} ms`;

        // Update Timeline: 100% client, 0% network
        segClient.style.width = '100%';
        segNetwork.style.width = '0%';

        logMessage(`[CLIENT] Local validation caught ${Object.keys(validationErrors).length} error(s) in ${clientDuration} ms.`, 'client');
        logMessage(`[LATENCY HIDING] Network round-trip PREVENTED! Saved ~${formData.simulated_delay_ms * 2} ms WAN round-trip overhead.`, 'success');
        showResult(`Form has validation errors. Checked locally in ${clientDuration} ms without hitting network.`, false);
        return;
      }

      logMessage(`[CLIENT] Client validation passed in ${clientDuration} ms. Transmitting payload to server...`, 'client');
    } else {
      logMessage(`[MODE A] Bypassing client-side checks. Sending unvalidated payload directly over WAN...`, 'network');
      statClientTime.textContent = `0.00 ms`;
    }

    // Submit to Network Server
    btnSubmit.classList.add('loading');
    btnSubmit.disabled = true;
    btnText.textContent = 'Transmitting over WAN...';

    const netStart = performance.now();
    try {
      totalRtts++;
      statRttCount.textContent = totalRtts;

      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      const netEnd = performance.now();
      const netDuration = (netEnd - netStart).toFixed(2);
      const totalElapsed = (netEnd - overallStart).toFixed(2);

      statLatency.textContent = `${totalElapsed} ms`;

      // Update timeline
      const clientPart = currentMode === 'client' ? 2 : 0.5;
      const netPart = 98;
      segClient.style.width = `${clientPart}%`;
      segNetwork.style.width = `${netPart}%`;

      const data = await res.json();

      if (res.status === 422 || !data.success) {
        displayErrors(data.errors || {});
        logMessage(`[SERVER] Received HTTP 422 Unprocessable Entity after ${netDuration} ms. Server rejected invalid input.`, 'error');
        showResult(`Server rejected data after ${netDuration} ms round-trip wait penalty.`, false);
      } else {
        logMessage(`[SERVER] Received HTTP 200 OK after ${netDuration} ms. User created successfully.`, 'success');
        showResult(`Success: ${data.message} (Round-trip time: ${netDuration} ms)`, true);
      }
    } catch (err) {
      logMessage(`[NETWORK ERROR] Failed to reach server: ${err.message}`, 'error');
      showResult(`Network transmission failure: ${err.message}`, false);
    } finally {
      btnSubmit.classList.remove('loading');
      btnSubmit.disabled = false;
      btnText.textContent = 'Submit Registration';
    }
  });

  // Preset Data Buttons
  btnBadData.addEventListener('click', () => {
    inputs.username.value = 'al'; // too short
    inputs.email.value = 'bad_email_at_nowhere'; // missing @domain
    inputs.password.value = '1234'; // too short, no uppercase, no symbol
    inputs.age.value = '15'; // under 18
    clearErrors();
    hideResult();
    logMessage('Filled form with deliberately faulty data.', 'info');
  });

  btnGoodData.addEventListener('click', () => {
    inputs.username.value = 'alex_chen';
    inputs.email.value = 'alex.chen@ptit.edu.vn';
    inputs.password.value = 'SecureP@ssw0rd2026';
    inputs.age.value = '22';
    clearErrors();
    hideResult();
    logMessage('Filled form with valid registration data.', 'info');
  });

  btnClearLog.addEventListener('click', () => {
    consoleLog.innerHTML = '';
  });
});

