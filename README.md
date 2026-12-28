# Monster Jam

An original browser-based musical meadow built with React, CSS, HTML and the Web Audio API.

## Run locally

```sh
npm install
npm run dev
node --test tests/*.test.js
npm run build
```

## Структура кода / Architecture

Проект использует четыре технологии: HTML для точки входа, CSS для визуальной части, JavaScript для логики и синтеза, React (JSX) для интерфейса. Vite нужен только для разработки и сборки; опубликованная версия работает как статический сайт.

```text
MonsterJam/
├── index.html              # HTML: точка входа, метатеги, фавикон
├── src/
│   ├── main.jsx            # React: подключение приложения к HTML
│   ├── App.jsx             # Состояние, таймер секвенсора, действия пользователя
│   ├── components/         # React-компоненты интерфейса
│   │   ├── BrandLogo.jsx    # Рисованный логотип в шапке и прелоадере
│   │   ├── Hatchery.jsx     # Ясли и восстановление яиц
│   │   ├── Meadow.jsx       # Поляна, размещение и удаление монстров
│   │   ├── Inspector.jsx    # Ноты, секвенсор, ADSR и индивидуальные эффекты
│   │   ├── MonsterSprite.jsx # Покадровая анимация, сон, лопающийся пузырь
│   │   ├── MixerDialog.jsx  # Микшер и общие эффекты
│   │   ├── Transport.jsx    # Play, Stop, Запись, BPM, экспорт/импорт
│   │   ├── Controls.jsx     # Общие кнопки, иконки и регуляторы
│   │   ├── Tutorial.jsx     # Интерактивное обучение
│   │   ├── Loader.jsx       # Экран загрузки
│   │   └── *Dialog.jsx, Modal.jsx # Модальные окна
│   ├── styles/             # CSS: модули стилей в порядке каскада
│   │   ├── index.css        # Подключение таблиц стилей
│   │   ├── base.css         # Базовые правила и переменные
│   │   ├── meadow-layout.css # Шапка и поляна
│   │   ├── inspector.css    # Панель настроек монстра
│   │   ├── transport.css    # Нижняя панель управления
│   │   ├── overlays.css     # Попапы и обучение
│   │   ├── responsive.css   # Адаптивность
│   │   ├── hatchery-performance.css # Яйца, темп и анимация исполнения
│   │   ├── meadow-reset.css # Очистка поляны
│   │   └── monster-animation.css # Сон, эффекты и удаление
│   ├── audio/              # JavaScript: Web Audio API
│   │   ├── engine.js        # Синтез, сэмплы, ADSR, микшер, эффекты, запись
│   │   └── timbres.js        # Моделирование акустических тембров
│   ├── data/monsters.js     # Девять видов, ноты и базовые партии
│   ├── logic/ensemble.js    # Вместимость, размещение, валидация, баланс голосов
│   └── utils/              # JavaScript: URL ресурсов, сохранение и загрузка
│       ├── assets.js
│       └── project.js
├── public/                 # Исходные статические ресурсы
│   ├── art/                 # Иллюстрации и спрайты WebP
│   ├── sounds/              # Звуки WAV
│   └── favicon.png
├── tests/                  # Автоматические тесты JavaScript
├── docs/                   # Готовая сборка для GitHub Pages
├── package.json            # Команды и зависимости
├── package-lock.json       # Зафиксированные версии зависимостей
└── vite.config.js          # Настройки относительных путей сборки
```

Редактируйте исходники в `src/`, а не сжатые файлы в `docs/assets/`: этот каталог генерируется автоматически командой `npm run build:pages`. После сборки загрузите на GitHub весь проект, включая `docs/`, не включая `node_modules/`.

## Musical system

Four melodic species have eight editable diatonic pitches (C–C) and selectable oscillator spectra. Their tones model bowed wood, a marimba, plucked strings, and small bells. Five unpitched species each have eight sample-register variations; they play original dry creature voices and woodland Foley rather than chromatic pitches. Every species has an eight-step sequencer. The default 96 BPM arrangement has C major for steps 1–4 and Am7 for steps 5–8, a shared light swing, quieter offbeats and complementary entrances. A species can appear multiple times: every instance has separate settings, synchronized phrasing, slight variation and adaptive volume. Manual edits can create other harmonies and rhythms.

Each egg is a separate hand-drawn cutout based on its performer’s silhouette and material: fur, feathers, folded wings, leaves, bells, moss or bark. The hatchery regenerates each species five seconds after placement. A 12×8 grid supports up to 96 performers, with compact sprites in crowded arrangements. Fatigue is optional; performers rest and resume on a step boundary. Six-pose animated loops follow tempo, with gentle CSS easing between performance gestures.

User settings persist locally; a share link encodes a composition in its fragment. Version 1 and 2 stock arrangements and untouched default mix/envelope settings migrate automatically; individualized patterns and custom values are preserved. Recording uses the browser's supported MediaRecorder format (typically WebM/Opus or M4A). Click sounds are not included.

Use the meadow's “Очистить поляну” button to stop the ensemble, send walking creatures to the edges and flying creatures upwards, then reset all eggs and free every cell. “Вернуть ансамбль” restores the previous individual settings until a new monster is placed. An active audio recording is finished before the reset.

Select any performer to show its settings and the small **Удалить** button at the bottom right of the character. It removes only that performer and its audio channel, leaving the rest of the arrangement intact. A brief soap-bubble burst animates the removed character without affecting playback.

## Hosting

The production build uses a relative Vite base. Runtime art and audio paths are resolved into absolute URLs against the page address, so stylesheets in assets/ cannot accidentally resolve monster images from the wrong directory. The same build works on a dedicated domain and under any GitHub Pages project subdirectory. The complete static site is generated in `dist/` with `npm run build`.

### GitHub Pages

1. Create a repository and push the contents of this folder to its main branch.
2. In Settings → Pages, select **Deploy from a branch**, branch **main**, folder **/docs**. Save.
3. For later updates, run `npm ci` and `npm run build:pages`, commit both changed sources and the generated `docs/` folder, then push.

Both the full source and the ready-built static website are included; do not commit node_modules.
