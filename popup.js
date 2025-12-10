// State management
let state = {
  hourlyRate: 50,
  taxRate: 23,
  usdToEur: 0.92,
  vacationDays: 0,
  currentDate: new Date(),
  darkMode: true,
  showSettings: false,
  loadingRate: false
};

// Load settings from Chrome storage
chrome.storage.local.get(['hourlyRate', 'taxRate', 'usdToEur', 'darkMode'], (result) => {
  if (result.hourlyRate) state.hourlyRate = result.hourlyRate;
  if (result.taxRate) state.taxRate = result.taxRate;
  if (result.usdToEur) state.usdToEur = result.usdToEur;
  if (result.darkMode !== undefined) state.darkMode = result.darkMode;
  render();
});

// Save settings to Chrome storage
function saveSettings() {
  chrome.storage.local.set({
    hourlyRate: state.hourlyRate,
    taxRate: state.taxRate,
    usdToEur: state.usdToEur,
    darkMode: state.darkMode
  });
}

// Icons as SVG strings
const icons = {
  dollarSign: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>',
  settings: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M12 1v6m0 6v6m5.66-14.66L14.5 7.5m-5 5l-3.16 3.16m13.32 0L16.5 12.5m-5-5L8.34 4.34M23 12h-6m-6 0H1"></path></svg>',
  sun: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>',
  moon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>',
  calendar: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>',
  refresh: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>'
};

// Fetch exchange rate
async function fetchExchangeRate() {
  state.loadingRate = true;
  render();
  
  try {
    const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
    const data = await response.json();
    if (data.rates && data.rates.EUR) {
      state.usdToEur = data.rates.EUR;
      saveSettings();
    }
  } catch (error) {
    console.error('Failed to fetch exchange rate:', error);
  }
  
  state.loadingRate = false;
  render();
}

// Get working days
function getWorkingDays(year, month, vacation = 0) {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  let workingDays = 0;

  for (let d = new Date(firstDay); d <= lastDay; d.setDate(d.getDate() + 1)) {
    const dayOfWeek = d.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      workingDays++;
    }
  }

  return Math.max(0, workingDays - vacation);
}

// Calculate salary
function calculateSalary() {
  const year = state.currentDate.getFullYear();
  const month = state.currentDate.getMonth();
  
  const workingDays = getWorkingDays(year, month, state.vacationDays);
  const workingHours = workingDays * 8;
  const salaryUSD = workingHours * state.hourlyRate;
  const salaryEUR = salaryUSD * state.usdToEur;
  const tax = salaryEUR * (state.taxRate / 100);
  const netSalary = salaryEUR - tax;

  return {
    workingDays,
    workingHours,
    salaryUSD,
    salaryEUR,
    tax,
    netSalary
  };
}

// Change month
function changeMonth(delta) {
  const newDate = new Date(state.currentDate);
  newDate.setMonth(newDate.getMonth() + delta);
  state.currentDate = newDate;
  render();
}

// Toggle theme
function toggleTheme() {
  state.darkMode = !state.darkMode;
  saveSettings();
  render();
}

// Toggle settings
function toggleSettings() {
  state.showSettings = !state.showSettings;
  render();
}

// Update state value
function updateState(key, value) {
  state[key] = value;
  saveSettings();
  render();
}

// Attach event listeners after render
function attachEventListeners() {
  // Settings button
  const settingsBtn = document.querySelector('[data-action="toggle-settings"]');
  if (settingsBtn) {
    settingsBtn.addEventListener('click', toggleSettings);
  }

  // Theme button
  const themeBtn = document.querySelector('[data-action="toggle-theme"]');
  if (themeBtn) {
    themeBtn.addEventListener('click', toggleTheme);
  }

  // Month navigation buttons
  const prevBtn = document.querySelector('[data-action="prev-month"]');
  if (prevBtn) {
    prevBtn.addEventListener('click', () => changeMonth(-1));
  }

  const nextBtn = document.querySelector('[data-action="next-month"]');
  if (nextBtn) {
    nextBtn.addEventListener('click', () => changeMonth(1));
  }

  // Refresh exchange rate button
  const refreshBtn = document.querySelector('[data-action="refresh-rate"]');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', fetchExchangeRate);
  }

  // Input fields
  const hourlyRateInput = document.querySelector('[data-input="hourlyRate"]');
  if (hourlyRateInput) {
    hourlyRateInput.addEventListener('change', (e) => {
      updateState('hourlyRate', Number(e.target.value));
    });
  }

  const taxRateInput = document.querySelector('[data-input="taxRate"]');
  if (taxRateInput) {
    taxRateInput.addEventListener('change', (e) => {
      updateState('taxRate', Number(e.target.value));
    });
  }

  const usdToEurInput = document.querySelector('[data-input="usdToEur"]');
  if (usdToEurInput) {
    usdToEurInput.addEventListener('change', (e) => {
      updateState('usdToEur', Number(e.target.value));
    });
  }

  const vacationDaysInput = document.querySelector('[data-input="vacationDays"]');
  if (vacationDaysInput) {
    vacationDaysInput.addEventListener('change', (e) => {
      updateState('vacationDays', Number(e.target.value));
    });
  }
}

// Render function
function render() {
  const result = calculateSalary();
  const monthName = state.currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  
  const theme = state.darkMode ? {
    bg: '#0f172a',
    cardBg: '#1e293b',
    text: '#ffffff',
    textSecondary: '#94a3b8',
    border: '#334155',
    input: '#334155',
    hoverBg: '#334155'
  } : {
    bg: '#ffffff',
    cardBg: '#f9fafb',
    text: '#111827',
    textSecondary: '#6b7280',
    border: '#e5e7eb',
    input: '#ffffff',
    hoverBg: '#f3f4f6'
  };

  const html = `
    <div class="calculator" style="background-color: ${theme.bg}; color: ${theme.text};">
      <!-- Header -->
      <div class="header">
        <div class="header-left">
          <span class="icon emerald">${icons.dollarSign}</span>
          <h1>B2B Calculator</h1>
        </div>
        <div class="header-right">
          <button class="icon-btn" data-action="toggle-settings" style="background-color: ${theme.hoverBg};">
            ${icons.settings}
          </button>
          <button class="icon-btn" data-action="toggle-theme" style="background-color: ${theme.hoverBg};">
            ${state.darkMode ? icons.sun : icons.moon}
          </button>
        </div>
      </div>

      <!-- Month Navigation -->
      <div class="month-nav" style="background-color: ${theme.cardBg};">
        <button class="nav-btn" data-action="prev-month" style="background-color: ${theme.hoverBg};">←</button>
        <div class="month-display">
          <span class="icon emerald">${icons.calendar}</span>
          <span>${monthName}</span>
        </div>
        <button class="nav-btn" data-action="next-month" style="background-color: ${theme.hoverBg};">→</button>
      </div>

      <!-- Settings Panel -->
      ${state.showSettings ? `
        <div class="settings-panel" style="background-color: ${theme.cardBg};">
          <div class="settings-row">
            <div class="input-group">
              <label style="color: ${theme.textSecondary};">Rate ($/h)</label>
              <input type="number" value="${state.hourlyRate}" 
                     data-input="hourlyRate"
                     style="background-color: ${theme.input}; color: ${theme.text}; border-color: ${theme.border};">
            </div>
            <div class="input-group">
              <label style="color: ${theme.textSecondary};">Tax (%)</label>
              <input type="number" value="${state.taxRate}" 
                     data-input="taxRate"
                     style="background-color: ${theme.input}; color: ${theme.text}; border-color: ${theme.border};">
            </div>
          </div>
          
          <div class="input-group">
            <label style="color: ${theme.textSecondary};">USD to EUR</label>
            <div class="input-with-btn">
              <input type="number" step="0.0001" value="${state.usdToEur}" 
                     data-input="usdToEur"
                     style="background-color: ${theme.input}; color: ${theme.text}; border-color: ${theme.border};">
              <button data-action="refresh-rate"
                      class="refresh-btn ${state.loadingRate ? 'loading' : ''}"
                      style="background-color: ${theme.hoverBg};"
                      ${state.loadingRate ? 'disabled' : ''}>
                ${icons.refresh}
              </button>
            </div>
          </div>

          <div class="input-group">
            <label style="color: ${theme.textSecondary};">Vacation Days</label>
            <input type="number" min="0" value="${state.vacationDays}" 
                   data-input="vacationDays"
                   style="background-color: ${theme.input}; color: ${theme.text}; border-color: ${theme.border};">
          </div>
        </div>
      ` : ''}

      <!-- Stats -->
      <div class="stats-grid">
        <div class="stat-card" style="background-color: ${theme.cardBg};">
          <div class="stat-label" style="color: ${theme.textSecondary};">Days</div>
          <div class="stat-value">${result.workingDays}</div>
        </div>
        <div class="stat-card" style="background-color: ${theme.cardBg};">
          <div class="stat-label" style="color: ${theme.textSecondary};">Hours</div>
          <div class="stat-value">${result.workingHours}h</div>
        </div>
      </div>

      <!-- Salary Breakdown -->
      <div class="salary-breakdown">
        <div class="salary-card blue" style="background-color: ${theme.cardBg};">
          <div class="salary-label" style="color: ${theme.textSecondary};">Gross (USD)</div>
          <div class="salary-value">$${result.salaryUSD.toFixed(2)}</div>
        </div>

        <div class="salary-card purple" style="background-color: ${theme.cardBg};">
          <div class="salary-label" style="color: ${theme.textSecondary};">Gross (EUR)</div>
          <div class="salary-value">€${result.salaryEUR.toFixed(2)}</div>
        </div>

        <div class="salary-card red" style="background-color: ${theme.cardBg};">
          <div class="salary-label" style="color: ${theme.textSecondary};">Tax (${state.taxRate}%)</div>
          <div class="salary-value">€${result.tax.toFixed(2)}</div>
        </div>

        <div class="salary-card emerald main" style="background-color: ${theme.cardBg};">
          <div class="salary-label" style="color: ${theme.textSecondary};">Net Salary</div>
          <div class="salary-value main">€${result.netSalary.toFixed(2)}</div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('app').innerHTML = html;
  attachEventListeners();
}

// Initial render
render();