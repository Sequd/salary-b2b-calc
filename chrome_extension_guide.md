# 🚀 Инструкция: Создание Chrome Extension для B2B Salary Calculator

## 📋 Содержание
1. [Подготовка файлов](#подготовка-файлов)
2. [Структура проекта](#структура-проекта)
3. [Создание файлов](#создание-файлов)
4. [Установка расширения](#установка-расширения)
5. [Тестирование](#тестирование)
6. [Публикация (опционально)](#публикация-опционально)

---

## 1. Подготовка файлов

### Создайте папку проекта
```
mkdir b2b-calculator-extension
cd b2b-calculator-extension
```

---

## 2. Структура проекта

Ваш проект должен выглядеть так:
```
b2b-calculator-extension/
├── manifest.json
├── popup.html
├── popup.js
├── styles.css
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## 3. Создание файлов

### 📄 **manifest.json** (главный файл конфигурации)

```json
{
  "manifest_version": 3,
  "name": "B2B Salary Calculator",
  "version": "1.0.0",
  "description": "Calculate B2B contract salary, taxes, and working hours",
  "action": {
    "default_popup": "popup.html",
    "default_icon": {
      "16": "icons/icon16.png",
      "48": "icons/icon48.png",
      "128": "icons/icon128.png"
    }
  },
  "permissions": [
    "storage"
  ],
  "host_permissions": [
    "https://api.exchangerate-api.com/*"
  ],
  "icons": {
    "16": "icons/icon16.png",
    "48": "icons/icon48.png",
    "128": "icons/icon128.png"
  }
}
```

**Что здесь:**
- `manifest_version: 3` — последняя версия манифеста Chrome
- `permissions: ["storage"]` — для сохранения настроек пользователя
- `host_permissions` — разрешение на запросы к API курса валют

---

### 📄 **popup.html**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>B2B Calculator</title>
  <link rel="stylesheet" href="styles.css">
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body>
  <div id="root"></div>
  
  <script crossorigin src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
  <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
  <script crossorigin src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
  <script src="https://unpkg.com/lucide@latest"></script>
  
  <script type="text/babel" src="popup.js"></script>
</body>
</html>
```

---

### 📄 **popup.js** (основной код приложения)

```jsx
const { useState, useEffect } = React;
const { Calendar, DollarSign, Moon, Sun, RefreshCw, Settings } = lucide;

const Icon = ({ icon: IconComponent, ...props }) => {
  const [svg, setSvg] = React.useState('');
  
  React.useEffect(() => {
    const iconName = IconComponent.displayName || IconComponent.name;
    const iconData = lucide[iconName];
    if (iconData) {
      setSvg(iconData.toSvg(props));
    }
  }, [IconComponent, props]);
  
  return <span dangerouslySetInnerHTML={{ __html: svg }} />;
};

const B2BSalaryCalculator = () => {
  const [hourlyRate, setHourlyRate] = useState(50);
  const [taxRate, setTaxRate] = useState(23);
  const [usdToEur, setUsdToEur] = useState(0.92);
  const [vacationDays, setVacationDays] = useState(0);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [darkMode, setDarkMode] = useState(true);
  const [loadingRate, setLoadingRate] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // Load settings from Chrome storage
  useEffect(() => {
    chrome.storage.local.get(['hourlyRate', 'taxRate', 'usdToEur', 'darkMode'], (result) => {
      if (result.hourlyRate) setHourlyRate(result.hourlyRate);
      if (result.taxRate) setTaxRate(result.taxRate);
      if (result.usdToEur) setUsdToEur(result.usdToEur);
      if (result.darkMode !== undefined) setDarkMode(result.darkMode);
    });
  }, []);

  // Save settings to Chrome storage
  useEffect(() => {
    chrome.storage.local.set({ hourlyRate, taxRate, usdToEur, darkMode });
  }, [hourlyRate, taxRate, usdToEur, darkMode]);

  const fetchExchangeRate = async () => {
    setLoadingRate(true);
    try {
      const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
      const data = await response.json();
      if (data.rates && data.rates.EUR) {
        setUsdToEur(data.rates.EUR);
      }
    } catch (error) {
      console.error('Failed to fetch exchange rate:', error);
    }
    setLoadingRate(false);
  };

  const getWorkingDays = (year, month, vacation = 0) => {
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
  };

  const calculateSalary = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    const workingDays = getWorkingDays(year, month, vacationDays);
    const workingHours = workingDays * 8;
    const salaryUSD = workingHours * hourlyRate;
    const salaryEUR = salaryUSD * usdToEur;
    const tax = salaryEUR * (taxRate / 100);
    const netSalary = salaryEUR - tax;

    return {
      workingDays,
      workingHours,
      salaryUSD,
      salaryEUR,
      tax,
      netSalary
    };
  };

  const changeMonth = (delta) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() + delta);
    setCurrentDate(newDate);
  };

  const result = calculateSalary();
  const monthName = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const bg = darkMode ? 'bg-slate-900' : 'bg-white';
  const cardBg = darkMode ? 'bg-slate-800' : 'bg-gray-50';
  const text = darkMode ? 'text-white' : 'text-gray-900';
  const textSecondary = darkMode ? 'text-slate-400' : 'text-gray-500';
  const input = darkMode ? 'bg-slate-700' : 'bg-white border border-gray-300';
  const hoverBg = darkMode ? 'hover:bg-slate-700' : 'hover:bg-gray-100';

  return (
    <div className={`w-96 ${bg} ${text} p-6 rounded-xl shadow-lg font-sans transition-colors`}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Icon icon={DollarSign} className="w-5 h-5 text-emerald-500" />
          <h1 className="text-lg font-semibold">B2B Calculator</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className={`p-2 ${hoverBg} rounded-lg transition-colors`}
          >
            <Icon icon={Settings} className="w-4 h-4" />
          </button>
          <button
            onClick={() => setDarkMode(!darkMode)}
            className={`p-2 ${hoverBg} rounded-lg transition-colors`}
          >
            <Icon icon={darkMode ? Sun : Moon} className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className={`flex items-center justify-between mb-4 ${cardBg} rounded-lg p-3`}>
        <button onClick={() => changeMonth(-1)} className={`px-3 py-1 ${hoverBg} rounded transition-colors`}>
          ←
        </button>
        <div className="flex items-center gap-2">
          <Icon icon={Calendar} className="w-4 h-4 text-emerald-500" />
          <span className="font-medium text-sm">{monthName}</span>
        </div>
        <button onClick={() => changeMonth(1)} className={`px-3 py-1 ${hoverBg} rounded transition-colors`}>
          →
        </button>
      </div>

      {showSettings && (
        <div className={`${cardBg} rounded-lg p-4 mb-4 space-y-3`}>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={`text-xs ${textSecondary} block mb-1`}>Rate ($/h)</label>
              <input
                type="number"
                value={hourlyRate}
                onChange={(e) => setHourlyRate(Number(e.target.value))}
                className={`w-full ${input} px-3 py-1.5 rounded text-sm outline-none focus:ring-1 focus:ring-emerald-500`}
              />
            </div>
            <div>
              <label className={`text-xs ${textSecondary} block mb-1`}>Tax (%)</label>
              <input
                type="number"
                value={taxRate}
                onChange={(e) => setTaxRate(Number(e.target.value))}
                className={`w-full ${input} px-3 py-1.5 rounded text-sm outline-none focus:ring-1 focus:ring-emerald-500`}
              />
            </div>
          </div>
          
          <div>
            <label className={`text-xs ${textSecondary} block mb-1`}>USD to EUR</label>
            <div className="flex gap-2">
              <input
                type="number"
                step="0.0001"
                value={usdToEur}
                onChange={(e) => setUsdToEur(Number(e.target.value))}
                className={`flex-1 ${input} px-3 py-1.5 rounded text-sm outline-none focus:ring-1 focus:ring-emerald-500`}
              />
              <button
                onClick={fetchExchangeRate}
                disabled={loadingRate}
                className={`px-3 ${hoverBg} rounded transition-colors ${loadingRate ? 'opacity-50' : ''}`}
                title="Fetch current rate"
              >
                <Icon icon={RefreshCw} className={`w-4 h-4 ${loadingRate ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          <div>
            <label className={`text-xs ${textSecondary} block mb-1`}>Vacation Days</label>
            <input
              type="number"
              min="0"
              value={vacationDays}
              onChange={(e) => setVacationDays(Number(e.target.value))}
              className={`w-full ${input} px-3 py-1.5 rounded text-sm outline-none focus:ring-1 focus:ring-emerald-500`}
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className={`${cardBg} rounded-lg p-3`}>
          <div className={`${textSecondary} text-xs mb-1`}>Days</div>
          <div className="text-xl font-semibold">{result.workingDays}</div>
        </div>
        <div className={`${cardBg} rounded-lg p-3`}>
          <div className={`${textSecondary} text-xs mb-1`}>Hours</div>
          <div className="text-xl font-semibold">{result.workingHours}h</div>
        </div>
      </div>

      <div className="space-y-2">
        <div className={`${cardBg} rounded-lg p-3 border-l-4 border-blue-500`}>
          <div className={`${textSecondary} text-xs`}>Gross (USD)</div>
          <div className="text-lg font-semibold">${result.salaryUSD.toFixed(2)}</div>
        </div>

        <div className={`${cardBg} rounded-lg p-3 border-l-4 border-purple-500`}>
          <div className={`${textSecondary} text-xs`}>Gross (EUR)</div>
          <div className="text-lg font-semibold">€{result.salaryEUR.toFixed(2)}</div>
        </div>

        <div className={`${cardBg} rounded-lg p-3 border-l-4 border-red-500`}>
          <div className={`${textSecondary} text-xs`}>Tax ({taxRate}%)</div>
          <div className="text-lg font-semibold">€{result.tax.toFixed(2)}</div>
        </div>

        <div className={`${cardBg} rounded-lg p-4 border-l-4 border-emerald-500`}>
          <div className={`${textSecondary} text-xs mb-1`}>Net Salary</div>
          <div className="text-2xl font-bold text-emerald-500">€{result.netSalary.toFixed(2)}</div>
        </div>
      </div>
    </div>
  );
};

ReactDOM.render(<B2BSalaryCalculator />, document.getElementById('root'));
```

---

### 📄 **styles.css**

```css
body {
  margin: 0;
  padding: 0;
  width: 400px;
  min-height: 500px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

#root {
  display: flex;
  justify-content: center;
  align-items: flex-start;
}

/* Smooth animations */
* {
  transition: background-color 0.2s ease, color 0.2s ease;
}
```

---

### 🎨 **Иконки** (папка icons/)

Создайте иконки для расширения:

**Простой способ:**
1. Используйте любой онлайн генератор иконок (например, favicon.io)
2. Или создайте простые PNG файлы в Photoshop/Figma/Canva
3. Размеры: 16x16, 48x48, 128x128 пикселей
4. Цвет: зеленый (#10b981) с символом доллара или калькулятора

**Временное решение:**
Можете использовать любые PNG файлы нужных размеров, чтобы протестировать расширение.

---

## 4. Установка расширения

### Шаг 1: Откройте Chrome Extensions
1. Откройте Chrome браузер
2. Введите в адресной строке: `chrome://extensions/`
3. Нажмите Enter

### Шаг 2: Включите режим разработчика
1. В правом верхнем углу найдите переключатель **"Developer mode"**
2. Включите его

### Шаг 3: Загрузите расширение
1. Нажмите кнопку **"Load unpacked"** (Загрузить распакованное)
2. Выберите папку `b2b-calculator-extension`
3. Нажмите **"Select Folder"**

### Шаг 4: Готово! 🎉
Ваше расширение появится в списке и в панели инструментов Chrome (справа от адресной строки).

---

## 5. Тестирование

### Проверьте работу:
1. **Клик на иконку расширения** — должно открыться popup окно
2. **Переключение темы** — проверьте светлую и темную тему
3. **Расчеты** — введите свой тариф и проверьте расчеты
4. **API курса** — нажмите кнопку обновления курса
5. **Навигация по месяцам** — проверьте стрелки ← →
6. **Сохранение настроек** — закройте и откройте popup, настройки должны сохраниться

### Отладка:
- Правый клик на иконку расширения → **Inspect popup**
- Откроется Developer Tools для отладки

---

## 6. Публикация (опционально)

### Если хотите опубликовать в Chrome Web Store:

1. **Подготовка:**
   - Создайте качественные скриншоты (1280x800 или 640x400)
   - Напишите описание на английском
   - Подготовьте промо-изображения

2. **Регистрация:**
   - Перейдите на [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
   - Заплатите разовый взнос $5

3. **Загрузка:**
   - Создайте ZIP архив папки расширения
   - Загрузите через Dashboard
   - Заполните все поля (название, описание, категория)
   - Отправьте на проверку (обычно 1-3 дня)

---

## 📝 Полезные советы

### Обновление расширения:
1. Внесите изменения в файлы
2. Перейдите в `chrome://extensions/`
3. Нажмите кнопку обновления (🔄) на карточке расширения

### Упаковка для распространения:
```bash
zip -r b2b-calculator.zip b2b-calculator-extension/
```

### Безопасность:
- Не храните API ключи в коде
- Используйте HTTPS для всех запросов
- Запрашивайте только необходимые permissions

---

## 🐛 Решение проблем

**Проблема:** Расширение не загружается
- **Решение:** Проверьте синтаксис в manifest.json

**Проблема:** React не работает
- **Решение:** Убедитесь, что все CDN ссылки актуальны

**Проблема:** API курса не работает
- **Решение:** Проверьте наличие `host_permissions` в manifest.json

**Проблема:** Настройки не сохраняются
- **Решение:** Проверьте, что добавлено разрешение `"storage"` в manifest.json

---

## 🎓 Дополнительные ресурсы

- [Chrome Extension Documentation](https://developer.chrome.com/docs/extensions/)
- [Manifest V3 Migration Guide](https://developer.chrome.com/docs/extensions/mv3/intro/)
- [Chrome Web Store Guidelines](https://developer.chrome.com/docs/webstore/program-policies/)

---

**Готово!** Теперь у вас есть полнофункциональное Chrome расширение для расчета B2B зарплаты. 🚀