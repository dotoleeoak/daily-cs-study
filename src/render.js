const dateFormat = new Intl.DateTimeFormat('en', {
  dateStyle: 'medium',
  timeZone: 'UTC',
})
const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[character]
  )

export function render(lesson, archive, root) {
  const date = dateFormat.format(new Date(lesson.date))
  const current = lesson.date === archive[0].date
  const day =
    archive.length - archive.findIndex((entry) => entry.date === lesson.date)
  const archiveRows = archive
    .map(
      (entry) =>
        `<li><a href="${root}lessons/${entry.date}/index.html"${entry.date === lesson.date ? ' aria-current="page"' : ''}>
      <small>${entry.date === archive[0].date ? 'Latest · ' : ''}<time datetime="${entry.date}">${dateFormat.format(new Date(entry.date))}</time></small>${escape(entry.title)}</a></li>`
    )
    .join('')
  const questions = lesson.quiz
    .map((question, index) => {
      const options = question.choices
        .map(
          (choice, option) =>
            `<label><input type="radio" name="question-${index}" value="${option}"><span>${escape(choice)}</span></label>`
        )
        .join('')
      return `<div class="question" data-answer="${question.answer}">
      <h3 id="question-${index}">${index + 1}. ${escape(question.prompt)}</h3>
      <fieldset aria-labelledby="question-${index}" class="options">${options}</fieldset>
      <div role="status">
        <p class="feedback" hidden><strong></strong><br>${escape(question.explanation)}</p>
      </div></div>`
    })
    .join('')
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(lesson.title)} · Storage Fieldnotes</title>
  <meta name="description" content="${escape(lesson.summary)}">
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%231b3537'/%3E%3Cpath d='M8 9h16M8 16h16M8 23h16' stroke='%2383ead4' stroke-width='2'/%3E%3C/svg%3E">
  <script src="${root}theme.js"></script>
  <link rel="stylesheet" href="${root}styles.css">
  <script defer src="${root}archive.js"></script>
  <script defer src="${root}quiz.js"></script>
  <script defer src="${root}allocation.js"></script>
</head>
<body>
  <a class="skip" href="#main">Skip to lesson</a>
  <header class="topbar">
    <div class="topbar-inner">
      <div class="topbar-brand">
        <a class="brand" href="${root}index.html">Storage Fieldnotes</a>
        <button type="button" id="theme-toggle" aria-label="Dark theme" aria-pressed="false" title="Toggle dark theme" hidden>
          <svg class="theme-to-light" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
            <circle cx="12" cy="12" r="4"/>
            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>
          </svg>
          <svg class="theme-to-dark" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">
            <path d="M21 14a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z"/>
          </svg>
        </button>
      </div>
      <nav class="nav" aria-label="Lesson sections">
        ${current ? '' : `<a href="${root}index.html">Latest lesson</a>`}
        <a href="#concept">Reading</a>${lesson.hasExample ? '<a href="#example">Example</a>' : ''}<a href="#quiz">Quiz</a>
      </nav>
    </div>
  </header>
  <div class="layout">
    <aside class="archive" aria-label="Lesson archive">
      <details class="archive-inner" open>
        <summary>Lesson archive</summary>
        <ol>${archiveRows}</ol>
      </details>
    </aside>
    <main id="main" tabindex="-1">
      <article>
        <header class="hero">
          <div>
            <p class="eyebrow">Day ${day} · ${escape(lesson.topic)} · <time datetime="${lesson.date}">${date}</time></p>
            <h1>${escape(lesson.title)}</h1>
            <p class="summary">${escape(lesson.summary)}</p>
          </div>
        </header>
        <div id="concept" class="lesson-section reading">${lesson.html}</div>
        <section id="quiz" class="lesson-section">
          <h2>Knowledge check</h2>
          <form id="quiz-form">
            ${questions}
            <button type="reset">Reset</button>
            <p id="score" role="status"></p>
          </form>
          <noscript>Enable JavaScript to check your answers.</noscript>
        </section>
      </article>
    </main>
  </div>
</body>
</html>`
}
