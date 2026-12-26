# Коран с цветным таджвидом

Русскоязычная читалка Корана по мотивам quran-online.ru (адреса `/сура:аят`) с цветным таджвидом в схеме
мусхафа Dar Al-Ma'arifah: векторные страницы и режим «аят за аятом».

## Быстрый старт

```bash
npm install
node scripts/ingest.mjs          # перезалить data/ и public/{tajweed,engine,fonts} (уже в репозитории)
node scripts/ingest.mjs --pages=all   # необязательно: зеркалировать 604 .qvp/.qvl в public/mushaf
npx drizzle-kit push             # таблица поиска (создаётся и автоматически)
npm run build && npm start
```

Переменные: `DATABASE_URL` (поиск), `NEXT_PUBLIC_SITE_URL` (canonical, sitemap, QR),
`NEXT_PUBLIC_QVP_BASE` (своё зеркало страниц, например `/mushaf`).

## 1. Архитектура

### Доменная модель → хранение

| Сущность | Где | Поля |
|---|---|---|
| Surah | `data/surahs.json` | n, ar, ru, meaning, ayahs, type, page, juz, basmala |
| Ayah | `data/surah/N.json` | n, page, juz, hizb, ar, imlai, w (слова с таджвидом) |
| Transliteration | поля Ayah `lat`, `cyr` | латиница с диакритикой / кириллица |
| Translation | `tr` (маркеры `[[n]]`) | Эльмир Кулиев |
| Footnote | `fn[] {id, text}` | см. «Ограничения» |
| Tafsir | `data/tafsir/N.json` | group, from, to, text |
| Page | `data/pages.json` | p, juz, ayahs[] |
| Reciter | `src/lib/reciters.ts` | id, name, style, qfId, everyayah |
| AudioSegment | `GET /api/audio/{reciter}/{surah}` | url, fallback, segments `[слово, от, до]` мс |
| UserState | localStorage (`src/store/settings.ts`) | тема, слои, чтец, закладки, последний аят, шрифт |

Контент неизменяем, поэтому это статический JSON, собранный на этапе подготовки. PostgreSQL (Drizzle)
используется для поиска: `search_ayahs(key, surah, ayah, translation, tafsir, translit, arabic)` с GIN-индексом
`to_tsvector('russian', …)`; наполняется при первом запросе. Без БД поиск работает в памяти.

### Маршруты

| Путь | Назначение |
|---|---|
| `/` | суры, быстрый переход, поиск, «продолжить чтение» |
| `/1`, `/1:1` | сура (SSG + ISR), аят (ISR, тафсир в HTML) |
| `/page/428` | страница мусхафа |
| `/search?q=&scope=&page=` | поиск |
| `/audio`, `/downloads`, `/settings` | чтецы, офлайн, настройки и плакат правил |
| `/tafsir/1` | тафсир суры |
| `/api/{tafsir,audio,search,download,health}` | API |
| `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest` | SEO и PWA |

### Дерево компонентов

```
RootLayout → Providers (QueryClient, SettingsSync, SW)
 ├─ Header / BottomNav
 ├─ страницы:
 │   ├─ SearchBar, SurahList, ContinueReading
 │   ├─ SurahToolbar (LayerToggles)
 │   ├─ AyahCard → ArabicAyah, FootnoteText, Tafsir
 │   ├─ MushafPage (canvas + рамка), TajweedLegend
 │   └─ SettingsPanel, AudioHub, Downloads, TajweedPoster
 ├─ TajweedTooltip (одна на приложение)
 └─ AudioPlayer (один <audio>, переживает навигацию)
```

### Состояние, API, кэш

* **Zustand**: `settings` (persist) и `player`. Карточка подписывается только на своё звучащее слово.
* **TanStack Query**: тафсир и аудио по суре (по требованию).
* Слои (таджвид, транслит, перевод, тафсир, аудио) переключаются `data-`атрибутами `<html>` — без перерендера.
* **IndexedDB** (`src/lib/idb.ts`): `.qvp`, `.qvl`, `.qtd`, wasm — cache-first.
* **Service Worker** (`public/sw.js`): статика cache-first; страницы и API network-first; аудио из кэша с поддержкой Range.

## 2. Рендер мусхафа и таджвида

| | Режим «Мусхаф» | Режим «Аят за аятом» |
|---|---|---|
| Технология | `@quran.ws/engine` 0.12 (Wasm) + Canvas2D | HTML-спаны, шрифт KFGQPC |
| Геометрия | `qvp/v0.8.0/NNN.qvp` + слой букв `.qvl` | текст `@quran.ws/text` |
| Цвета | `page.styleTajweed(схема, {classIndex, color})` | те же записи `.qtd`, разобранные при ingest |

Оба режима берут правила из одного файла `dar-al-maarifa.qtd`, поэтому раскраска совпадает.
PDF в качестве изображений не используется.

* **DPR**: буфер canvas = CSS-размер × `max(2, devicePixelRatio)`; пересчёт по `ResizeObserver`.
* **Hit-testing**: `viewToLayout` → `hitTestView` (слово, аят; учитывает промежутки) и `hitTestLetterView` +
  `tajweedClassAt` (правило под пальцем). `hitTestExact` строже и на телефоне промахивается, поэтому не используется.
* **Аудио**: `highlight('2:255')` — полоса на аяте, `highlight('2:255:3')` — на слове; в HTML — `.ayah-active`, `.word-active`.
  Плеер перелистывает на следующую страницу вслед за чтецом.
* **Ленивая загрузка**: текущая страница, соседние — в фоне.
* **Fallback**: если wasm или CDN недоступны, на странице показываются те же аяты HTML-разметкой. Шрифты: KFGQPC → Amiri Quran.
* **Огласовки**: браузер не может покрасить знак отдельно от буквы (при разрыве знак искажается или пропадает).
  Там, где правило относится только к знаку (кинжальный алиф и т. п.), буква остаётся чёрной, а под ней —
  цветная черта. В режиме «Мусхаф» такой знак окрашивается сам. Ingest проверяет, что разметка не меняет текст.

### Цвета

По умолчанию — таблица ТЗ («spec»). **Она расходится с печатным изданием**: там къалькъаля голубая, а твёрдая ра
тёмно-синяя. Переключатель «Как в печатном издании» в настройках даёт оригинальные цвета.
Обычное издание выделяет из эмфатических только ра; вариант «Все эмфатические буквы» (схема `tahfeez`)
действует в режиме «Мусхаф».

## 3. Дизайн-система

* **Токены** (`globals.css`): изумруд `#0D5F4F`, золото `#D4A574`, фон `#F5F5F5`, «бумага» мусхафа `#FBF6EA`;
  тёмная тема `#1B1D1D / #E8E6DF`; 8 переменных `--tj-*` для светлой и тёмной тем.
* **Типографика**: Manrope; арабский — KFGQPC Uthmanic Hafs, Amiri Quran, Scheherazade New (`next/font`).
* **Сетка**: одна колонка до 768px, mobile-first, нижняя навигация, зоны нажатия ≥ 44px.
* **Компоненты**: `.card`, `.glass`, `.btn`, `.btn-outline`, `.field`, `.badge`, `.ornament`, `.mushaf-frame`.
* **Доступность**: `lang="ar" dir="rtl"`, aria-подписи, skip-link, фокус, `prefers-reduced-motion`,
  список правил под каждым аятом (цвет — не единственный носитель смысла), ← → для листания.

## 4. Структура

```
src/app/         маршруты и API
src/components/  UI
src/lib/         data, tajweed, reciters, mushaf, idb, search, text
src/store/       settings, player
src/types/       модели и типы движка
src/db/          Drizzle
scripts/         ingest.mjs, ru-names.mjs
data/            сгенерированный контент
public/          sw.js, engine/, tajweed/, fonts/
```

## 5. Источники и лицензии

| Данные | Источник | Условия |
|---|---|---|
| Движок | github.com/quran-ws/quran-engine | MIT |
| Страницы `.qvp/.qvl`, текст, схемы `.qtd` | quran.ws | CC BY 4.0 на вклад quran.ws; типографика KFGQPC — на условиях правообладателя |
| Шрифт Uthmanic Hafs | KFGQPC | на условиях комплекса им. короля Фахда |
| Перевод Кулиева | Tanzil через api.alquran.cloud; fallback fawazahmed0/quran-api | авторские права переводчика; Tanzil — некоммерческое использование |
| Тафсир ас-Саади | QUL (Tarteel) через spa5k/tafsir_api | права на русский перевод у правообладателя; **явной лицензии нет** |
| Транслитерация | fawazahmed0/quran-api (lat), AlQuran Cloud (cyr) | репозиторий — Unlicense; происхождение кириллицы не лицензировано явно |
| Аудио и тайминги | api.quran.com (runtime, кэш 1 день); fallback everyayah.com | Developer Terms Quran Foundation; права чтецов |

**Перед коммерческим или массовым запуском** получите письменное разрешение на перевод и тафсир и
зарегистрируйте приложение в Quran Foundation (используется их открытый API без ключа, который могут изменить).
Текстовый контент Quran Foundation в сборку не включён: их условия это запрещают.

## 6. Ограничения и TODO

- [ ] Сноски Кулиева: в открытых выгрузках их нет (0 из 6236). Интерфейс и формат готовы:
      `scripts/input/kuliev-footnotes.json` → `node scripts/ingest.mjs`.
- [ ] Сноски тафсира: в источнике отсутствуют.
- [ ] Точная раскраска отдельных огласовок в режиме аята (рендер через passage API движка).
- [ ] Переиндексация поиска после обновления данных (`TRUNCATE search_ayahs`).
- [ ] Синхронизация закладок между устройствами (нужны аккаунты).
- [ ] PNG-иконки PWA, OG-изображения, e2e-тесты в CI.
- [ ] Сверка раскраски и транслитерации знатоком таджвида.

## Критерии приёмки

| Критерий | Статус |
|---|---|
| `/1:1`: арабский с таджвидом, транслит, перевод, тафсир, аудио | ✅ |
| `/page/428`: вектор, цвета Dar Al-Ma'arifah, рамка, номер, легенда | ✅ (цвета по таблице ТЗ, печатные — переключателем) |
| Цвета соответствуют таблице | ✅ |
| Плеер подсвечивает аят и слово | ✅ |
| Адаптивность, доступность, кэш, без растрового PDF | ✅ адаптивность и кэш; офлайн и скринридеры стоит проверить на реальных устройствах |
| Источники, лицензии, fallback | ✅ указаны; разрешения на перевод и тафсир нужно получить |
