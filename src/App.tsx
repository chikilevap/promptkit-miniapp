import { useEffect, useMemo, useState } from 'react'
import './App.css'

type Screen = 'niche' | 'task' | 'result' | 'history' | 'paywall'
type TaskId = 'hooks' | 'post-ideas' | 'scripts' | 'simple-prompts'

type TaskOption = {
  id: TaskId
  title: string
  hint: string
}

type ContentPackage = {
  hooks: string[]
  scripts: string[]
  prompts: string[]
  cta: string
}

type HistoryItem = {
  id: string
  createdAt: string
  niche: string
  task: TaskId
  pack: ContentPackage
}

type UsageState = {
  date: string
  count: number
  proUnlocked: boolean
}

const FREE_LIMIT = 3
const HISTORY_KEY = 'promptkit-history'
const USAGE_KEY = 'promptkit-usage'

const nicheOptions = [
  'Эксперт',
  'Маркетолог',
  'Психолог',
  'SMM',
  'Недвижимость',
  'Фитнес',
  'Бьюти',
  'Онлайн-школа',
]

const taskOptions: TaskOption[] = [
  { id: 'hooks', title: 'Хуки', hint: 'Упор на цепляющее начало' },
  { id: 'post-ideas', title: 'Идеи постов', hint: 'Больше тем и подач' },
  { id: 'scripts', title: 'Сценарии', hint: 'Больше пользы для Reels/Stories' },
  { id: 'simple-prompts', title: 'Простые промты', hint: 'Под AI без сложного языка' },
]

const taskLabels: Record<TaskId, string> = {
  hooks: 'Хуки',
  'post-ideas': 'Идеи постов',
  scripts: 'Сценарии',
  'simple-prompts': 'Простые промты',
}

const taskFocusMap: Record<TaskId, string[]> = {
  hooks: ['сильного первого кадра', 'короткого обещания пользы', 'быстрого вовлечения'],
  'post-ideas': ['новых тем для контента', 'простых форматов постов', 'идей на каждый день'],
  scripts: ['простого сценария для видео', 'структуры Reels', 'подачи через боль и решение'],
  'simple-prompts': ['понятных запросов к AI', 'быстрых шаблонов для генерации', 'результата без воды'],
}

const formatDayKey = (date = new Date()) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const readUsage = (): UsageState => {
  const fallback: UsageState = { date: formatDayKey(), count: 0, proUnlocked: false }

  try {
    const raw = localStorage.getItem(USAGE_KEY)
    if (!raw) {
      return fallback
    }

    const parsed = JSON.parse(raw) as Partial<UsageState>
    if (!parsed.date || typeof parsed.count !== 'number') {
      return fallback
    }

    if (parsed.date !== formatDayKey()) {
      return { date: formatDayKey(), count: 0, proUnlocked: Boolean(parsed.proUnlocked) }
    }

    return {
      date: parsed.date,
      count: parsed.count,
      proUnlocked: Boolean(parsed.proUnlocked),
    }
  } catch {
    return fallback
  }
}

const readHistory = (): HistoryItem[] => {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    if (!raw) {
      return []
    }

    const parsed = JSON.parse(raw) as HistoryItem[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const saveUsage = (usage: UsageState) => {
  localStorage.setItem(USAGE_KEY, JSON.stringify(usage))
}

const saveHistory = (items: HistoryItem[]) => {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(items))
}

const buildPromptPack = (niche: string, task: TaskId): ContentPackage => {
  const focus = taskFocusMap[task]
  const nicheLower = niche.toLowerCase()

  return {
    hooks: [
      `Почему у ${nicheLower} не растут заявки, хотя контент выходит регулярно?`,
      `3 ошибки в нише "${niche}", из-за которых люди просто листают дальше.`,
      `Если вы в теме "${niche}", перестаньте делать это в контенте уже сегодня.`,
      `Самый простой способ показать пользу в "${niche}" за 15 секунд.`,
      `Контент для ${nicheLower}: идея, которую можно снять и выложить сегодня.`,
    ],
    scripts: [
      `Боль -> ошибка -> решение: начните с частой проблемы в "${niche}", покажите типичную ошибку и дайте 1 практичный шаг.`,
      `Миф -> правда -> пример: разрушьте популярное заблуждение по теме "${niche}" и завершите коротким кейсом.`,
      `Вопрос -> 3 шага -> CTA: задайте цепляющий вопрос, дайте 3 быстрых совета для ${nicheLower} и пригласите написать в личку.`,
    ],
    prompts: [
      `Сделай 10 идей коротких постов для ниши "${niche}" с акцентом на ${focus[0]}. Пиши просто и по делу.`,
      `Придумай 5 вариантов контента для "${niche}" в разговорном стиле с акцентом на ${focus[1]}. Без воды.`,
    ],
    cta: `Нужно еще 10 вариантов для "${niche}" с акцентом на ${focus[2]}? Напишите "ХОЧУ" и я подготовлю продолжение.`,
  }
}

const buildCopyText = (niche: string, task: TaskId, pack: ContentPackage) => {
  return [
    `Ниша: ${niche}`,
    `Тип: ${taskLabels[task]}`,
    '',
    '5 хуков:',
    ...pack.hooks.map((item, index) => `${index + 1}. ${item}`),
    '',
    '3 сценария:',
    ...pack.scripts.map((item, index) => `${index + 1}. ${item}`),
    '',
    '2 простых промта:',
    ...pack.prompts.map((item, index) => `${index + 1}. ${item}`),
    '',
    `CTA: ${pack.cta}`,
  ].join('\n')
}

function App() {
  const [screen, setScreen] = useState<Screen>('niche')
  const [selectedNiche, setSelectedNiche] = useState(nicheOptions[0])
  const [customNiche, setCustomNiche] = useState('')
  const [selectedTask, setSelectedTask] = useState<TaskId>('hooks')
  const [result, setResult] = useState<ContentPackage | null>(null)
  const [history, setHistory] = useState<HistoryItem[]>(() => readHistory())
  const [usage, setUsage] = useState<UsageState>(() => readUsage())
  const [isGenerating, setIsGenerating] = useState(false)
  const [isSaved, setIsSaved] = useState(false)
  const [toast, setToast] = useState('')

  const actualNiche = useMemo(() => {
    const trimmed = customNiche.trim()
    return trimmed || selectedNiche
  }, [customNiche, selectedNiche])

  const remainingFree = Math.max(FREE_LIMIT - usage.count, 0)
  const limitReached = !usage.proUnlocked && usage.count >= FREE_LIMIT

  useEffect(() => {
    if (!toast) {
      return
    }

    const timer = window.setTimeout(() => setToast(''), 2200)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    const tg = window.Telegram?.WebApp
    if (!tg) {
      return
    }

    tg.ready()
    tg.expand()
  }, [])

  const showToast = (message: string) => {
    setToast(message)
  }

  const handleContinue = () => {
    if (!actualNiche) {
      showToast('Введите нишу, чтобы продолжить.')
      return
    }

    setScreen('task')
  }

  const handleGenerate = async () => {
    if (!actualNiche) {
      showToast('Сначала выберите нишу.')
      return
    }

    if (limitReached) {
      setScreen('paywall')
      return
    }

    setIsGenerating(true)
    setIsSaved(false)

    await new Promise((resolve) => window.setTimeout(resolve, 1200))

    const pack = buildPromptPack(actualNiche, selectedTask)
    const nextUsage = {
      ...usage,
      date: formatDayKey(),
      count: usage.proUnlocked ? usage.count : usage.count + 1,
    }

    setResult(pack)
    setUsage(nextUsage)
    saveUsage(nextUsage)
    setIsGenerating(false)
    setScreen('result')
  }

  const handleSaveCurrent = () => {
    if (!result || isSaved) {
      return
    }

    const item: HistoryItem = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      niche: actualNiche,
      task: selectedTask,
      pack: result,
    }

    const nextHistory = [item, ...history]
    setHistory(nextHistory)
    saveHistory(nextHistory)
    setIsSaved(true)
    showToast('Пакет сохранен в историю.')
  }

  const handleCopy = async (pack: ContentPackage, niche: string, task: TaskId) => {
    try {
      await navigator.clipboard.writeText(buildCopyText(niche, task, pack))
      showToast('Пакет скопирован.')
    } catch {
      showToast('Не удалось скопировать.')
    }
  }

  const handleUnlock = () => {
    const nextUsage = { ...usage, proUnlocked: true }
    setUsage(nextUsage)
    saveUsage(nextUsage)
    setScreen(result ? 'result' : 'task')
    showToast('Pro-доступ включен в демо-режиме.')
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Telegram Mini App</p>
          <h1>PromptKit</h1>
        </div>
        <div className="topbar-actions">
          <button type="button" className="ghost-button" onClick={() => setScreen('history')}>
            История
          </button>
          <span className="limit-badge">
            {usage.proUnlocked ? 'Pro unlocked' : `${remainingFree}/${FREE_LIMIT} free today`}
          </span>
        </div>
      </header>

      {screen === 'niche' && (
        <section className="screen-card">
          <div className="section-head">
            <p className="eyebrow">Шаг 1 из 2</p>
            <h2>Выберите нишу и получите контент-пакет за пару кликов</h2>
            <p className="muted">
              Сначала ниша, потом тип результата. Без анкет и долгой настройки.
            </p>
          </div>

          <div className="chip-grid">
            {nicheOptions.map((niche) => (
              <button
                key={niche}
                type="button"
                className={`chip ${selectedNiche === niche && !customNiche.trim() ? 'chip-active' : ''}`}
                onClick={() => {
                  setSelectedNiche(niche)
                  setCustomNiche('')
                }}
              >
                {niche}
              </button>
            ))}
          </div>

          <label className="field">
            <span>Другое</span>
            <input
              value={customNiche}
              onChange={(event) => setCustomNiche(event.target.value)}
              placeholder="Например: стоматология, юрист, таргетолог"
            />
          </label>

          <div className="cta-row">
            <button type="button" className="primary-button" onClick={handleContinue}>
              Далее
            </button>
          </div>
        </section>
      )}

      {screen === 'task' && (
        <section className="screen-card">
          <div className="section-head">
            <p className="eyebrow">Шаг 2 из 2</p>
            <h2>Что нужно подготовить для ниши "{actualNiche}"?</h2>
            <p className="muted">На выходе вы все равно получите полный пакет: хуки, сценарии, промты и CTA.</p>
          </div>

          <div className="task-grid">
            {taskOptions.map((task) => (
              <button
                key={task.id}
                type="button"
                className={`task-card ${selectedTask === task.id ? 'task-card-active' : ''}`}
                onClick={() => setSelectedTask(task.id)}
              >
                <strong>{task.title}</strong>
                <span>{task.hint}</span>
              </button>
            ))}
          </div>

          <div className="info-strip">
            <span>Сегодня осталось: {usage.proUnlocked ? 'безлимит' : `${remainingFree} генерации`}</span>
            <button type="button" className="link-button" onClick={() => setScreen('niche')}>
              Сменить нишу
            </button>
          </div>

          <div className="cta-row">
            <button type="button" className="secondary-button" onClick={() => setScreen('history')}>
              История
            </button>
            <button type="button" className="primary-button" onClick={handleGenerate} disabled={isGenerating}>
              {isGenerating ? 'Генерируем...' : 'Сгенерировать'}
            </button>
          </div>
        </section>
      )}

      {screen === 'result' && result && (
        <section className="screen-card">
          <div className="section-head">
            <p className="eyebrow">{taskLabels[selectedTask]}</p>
            <h2>Готово для ниши "{actualNiche}"</h2>
            <p className="muted">Коротко, прикладно и без перегруза. Можно сразу копировать или сохранить.</p>
          </div>

          <div className="result-grid">
            <article className="result-block">
              <h3>5 хуков</h3>
              <ol>
                {result.hooks.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ol>
            </article>

            <article className="result-block">
              <h3>3 сценария</h3>
              <ol>
                {result.scripts.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ol>
            </article>

            <article className="result-block">
              <h3>2 простых промта</h3>
              <ol>
                {result.prompts.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ol>
            </article>

            <article className="result-block">
              <h3>CTA</h3>
              <p>{result.cta}</p>
            </article>
          </div>

          <div className="cta-row">
            <button
              type="button"
              className="secondary-button"
              onClick={() => handleCopy(result, actualNiche, selectedTask)}
            >
              Copy all
            </button>
            <button type="button" className="secondary-button" onClick={handleSaveCurrent} disabled={isSaved}>
              {isSaved ? 'Сохранено' : 'Save to history'}
            </button>
            <button type="button" className="primary-button" onClick={handleGenerate} disabled={isGenerating}>
              Generate again
            </button>
          </div>
        </section>
      )}

      {screen === 'history' && (
        <section className="screen-card">
          <div className="section-head">
            <p className="eyebrow">History</p>
            <h2>Сохраненные генерации</h2>
            <p className="muted">
              {history.length === 0
                ? 'Пока пусто. Сохраните первый пакет на экране результата.'
                : 'Быстрый доступ к прошлым пакетам и копированию.'}
            </p>
          </div>

          <div className="history-list">
            {history.length === 0 && <div className="empty-state">История появится после первого сохранения.</div>}

            {history.map((item) => (
              <article key={item.id} className="history-card">
                <div>
                  <strong>{item.niche}</strong>
                  <p>{taskLabels[item.task]}</p>
                  <span>{new Date(item.createdAt).toLocaleString()}</span>
                </div>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => handleCopy(item.pack, item.niche, item.task)}
                >
                  Копировать
                </button>
              </article>
            ))}
          </div>

          <div className="cta-row">
            <button type="button" className="secondary-button" onClick={() => setScreen(result ? 'result' : 'task')}>
              Назад
            </button>
            <button type="button" className="primary-button" onClick={() => setScreen('niche')}>
              Новая генерация
            </button>
          </div>
        </section>
      )}

      {screen === 'paywall' && (
        <section className="screen-card">
          <div className="section-head">
            <p className="eyebrow">Paywall</p>
            <h2>Бесплатно: 3 генерации в день</h2>
            <p className="muted">
              Платный доступ открывает безлимит, историю, экспорт и расширенные вариации.
            </p>
          </div>

          <div className="paywall-card">
            <div>
              <strong>Что входит в платный доступ</strong>
              <ul>
                <li>Безлимитные генерации</li>
                <li>Полная история пакетов</li>
                <li>Экспорт и копирование</li>
                <li>Дополнительные шаблоны</li>
              </ul>
            </div>

            <div>
              <strong>Сейчас на MVP</strong>
              <p>Кнопка "Разблокировать" включает demo Pro локально, без оплаты и сервера.</p>
            </div>
          </div>

          <div className="cta-row">
            <button type="button" className="secondary-button" onClick={() => setScreen('task')}>
              Продолжить завтра
            </button>
            <button type="button" className="primary-button" onClick={handleUnlock}>
              Разблокировать
            </button>
          </div>
        </section>
      )}

      {toast && <div className="toast">{toast}</div>}
    </main>
  )
}

export default App
