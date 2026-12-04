import MarkdownIt from 'markdown-it'
import { parse } from 'yaml'
import { renderSvg } from './svg.js'
import { renderFlow } from './visuals.js'

const markdown = new MarkdownIt({ html: false })
const renderFence = markdown.renderer.rules.fence
markdown.renderer.rules.fence = (tokens, index, options, env, renderer) => {
  const { info, content } = tokens[index]
  const language = info.trim()
  if (language === 'flow') return renderFlow(content)
  if (/^svg(?:\s|$)/.test(language)) {
    return renderSvg(content, language.slice(3).trim())
  }
  return renderFence(tokens, index, options, env, renderer)
}
markdown.renderer.rules.table_open = () =>
  '<div class="table-scroll" role="region" aria-label="Lesson table" tabindex="0"><table>\n'
markdown.renderer.rules.table_close = () => '</table></div>\n'

export function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value)
  return (
    Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value
  )
}

const isText = (value, max) =>
  typeof value === 'string' &&
  value.trim().length > 0 &&
  value.trim().length <= max
const QUESTION_KEYS = ['answer', 'choices', 'explanation', 'prompt']

function validateQuestion(question, index, file) {
  const prefix = `${file}: question ${index + 1}`
  if (!question || typeof question !== 'object' || Array.isArray(question)) {
    throw new Error(`${prefix} must be an object.`)
  }
  const keys = Object.keys(question).sort()
  if (
    keys.length !== QUESTION_KEYS.length ||
    keys.some((key, i) => key !== QUESTION_KEYS[i])
  ) {
    throw new Error(
      `${prefix} must have only prompt, choices, answer and explanation.`
    )
  }
  if (!isText(question.prompt, 240)) {
    throw new Error(`${prefix} prompt must be 1–240 characters.`)
  }
  if (!isText(question.explanation, 500)) {
    throw new Error(`${prefix} explanation must be 1–500 characters.`)
  }
  if (
    !Array.isArray(question.choices) ||
    question.choices.length !== 4 ||
    !question.choices.every((choice) => isText(choice, 200)) ||
    new Set(question.choices.map((choice) => choice.trim())).size !== 4
  ) {
    throw new Error(
      `${prefix} must have 4 distinct choices, each 1–200 characters.`
    )
  }
  if (
    !Number.isInteger(question.answer) ||
    question.answer < 0 ||
    question.answer >= 4
  ) {
    throw new Error(`${prefix} answer must be an integer from 0 to 3.`)
  }
}

export function parseLesson(date, reading, quizText) {
  if (!validDate(date))
    throw new Error(date + ': invalid lesson date in filename.')
  const frontMatter = reading.match(
    /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/
  )
  if (!frontMatter) throw new Error(date + '.md: missing YAML front matter.')

  let values
  try {
    values = parse(frontMatter[1])
  } catch (error) {
    throw new Error(date + '.md: invalid YAML front matter: ' + error.message, {
      cause: error,
    })
  }
  if (!values || typeof values !== 'object' || Array.isArray(values)) {
    throw new Error(
      date + '.md: YAML front matter must define title, topic and summary.'
    )
  }

  for (const [field, max] of [
    ['title', 100],
    ['topic', 80],
    ['summary', 280],
  ]) {
    const raw = values[field]
    if (typeof raw !== 'string' || !raw.trim()) {
      throw new Error(`${date}.md: missing front matter "${field}".`)
    }
    const trimmed = raw.trim()
    if (trimmed.length > max) {
      throw new Error(
        `${date}.md: front matter "${field}" must be at most ${max} characters (got ${trimmed.length}).`
      )
    }
    if (/[\r\n]/.test(trimmed)) {
      throw new Error(
        `${date}.md: front matter "${field}" must be a single line.`
      )
    }
    values[field] = trimmed
  }

  const body = reading.slice(frontMatter[0].length).trim()
  if (!body)
    throw new Error(date + '.md: add lesson content after the front matter.')

  const quizFile = date + '.quiz.json'
  let quiz
  try {
    quiz = JSON.parse(quizText)
  } catch (error) {
    throw new Error(quizFile + ': ' + error.message, { cause: error })
  }
  if (!Array.isArray(quiz) || quiz.length < 5 || quiz.length > 10) {
    throw new Error(quizFile + ': expected 5–10 questions.')
  }
  quiz.forEach((question, index) => validateQuestion(question, index, quizFile))

  const tokens = markdown.parse(body, {})
  const example = tokens.findIndex(
    (token, index) =>
      token.type === 'heading_open' &&
      token.tag === 'h2' &&
      tokens[index + 1]?.content.trim().toLowerCase() === 'in practice'
  )
  if (example >= 0) tokens[example].attrSet('id', 'example')
  const html = markdown.renderer.render(tokens, markdown.options, {})
  const { title, topic, summary } = values
  return { date, title, topic, summary, html, hasExample: example >= 0, quiz }
}
