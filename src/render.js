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
      <p class="feedback" hidden><strong></strong>${escape(question.explanation)}</p></div>`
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
  <link rel="stylesheet" href="${root}styles.css">
  <script defer src="${root}archive.js"></script>
  <script defer src="${root}quiz.js"></script>
  <script defer src="${root}allocation.js"></script>
</head>
<body>
  <a class="skip" href="#main">Skip to lesson</a>
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="${root}index.html">Storage Fieldnotes</a>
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
            <div class="actions"><button type="submit">Check answers</button><button type="reset">Reset</button></div>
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
