import MarkdownIt from 'markdown-it'

const { escapeHtml } = new MarkdownIt().utils

export function renderFlow(content) {
  const steps = content
    .trim()
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  if (
    steps.length < 2 ||
    steps.length > 6 ||
    steps.some((step) => step.length > 100)
  ) {
    throw new Error('A flow block needs 2–6 short steps, one per line.')
  }

  return (
    '<ol class="lesson-flow">' +
    steps.map((step) => '<li>' + escapeHtml(step) + '</li>').join('') +
    '</ol>\n'
  )
}
