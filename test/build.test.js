import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from '../scripts/build.js'
import { parseLesson, validDate } from '../src/lesson.js'
import { renderFlow } from '../src/visuals.js'

const projectLessons = fileURLToPath(new URL('../lessons', import.meta.url))
const firstDate = '2026-11-24'
const reading = await readFile(
  new URL('../lessons/' + firstDate + '.md', import.meta.url),
  'utf8'
)
const quiz = await readFile(
  new URL('../lessons/' + firstDate + '.quiz.json', import.meta.url),
  'utf8'
)
const sampleQuiz = JSON.parse(quiz)

async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), 'daily-cs-study-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const lessons = join(dir, 'lessons')
  await mkdir(lessons)
  return {
    lessons,
    output: join(dir, 'dist'),
    add: (name, content) => writeFile(join(lessons, name), content),
  }
}

test('A new Markdown and quiz pair becomes the homepage and preserves Day 1', async (t) => {
  const { lessons, output, add } = await fixture(t)
  await add(firstDate + '.md', reading)
  await add(firstDate + '.quiz.json', quiz)
  const nextDate = '2026-11-25'
  await add(
    nextDate + '.md',
    reading.replace(
      'title: BlueStore allocation units',
      'title: NVMe queues & completions'
    ) +
      '\n<div>Lesson authors write Markdown.</div>\n' +
      '\n```flow\nSubmit a request\nPoll for completion\n```\n' +
      '\n```svg Two queues\n<svg viewBox="0 0 320 120"><rect width="24" height="12"/></svg>\n```\n'
  )
  await add(nextDate + '.quiz.json', quiz)
  await build(lessons, output)

  const home = await readFile(join(output, 'index.html'), 'utf8')
  assert.match(home, /<h1>NVMe queues &amp; completions<\/h1>/)
  assert.match(home, /src="\.\/theme\.js"[\s\S]*href="\.\/styles.css"/)
  assert.match(home, /<button[^>]*aria-label="Dark theme"[^>]*>/)
  assert.ok(await readFile(join(output, 'theme.js'), 'utf8'))
  assert.ok(home.includes('href="./lessons/' + firstDate + '/index.html"'))
  assert.ok(home.includes(`<small><time datetime="${nextDate}">`))
  assert.match(home, /&lt;div&gt;Lesson authors write Markdown/)
  assert.match(home, /<img class="lesson-diagram"[^>]+alt="Two queues">/)
  assert.match(home, /<ol class="lesson-flow">/)
  const past = await readFile(
    join(output, 'lessons', firstDate, 'index.html'),
    'utf8'
  )
  assert.match(past, /<h1>BlueStore allocation units<\/h1>/)
  assert.match(past, /href="\.\.\/\.\.\/index.html">Latest lesson/)
  assert.match(past, /src="\.\.\/\.\.\/theme\.js"/)
  assert.match(past, /<button[^>]*aria-label="Dark theme"[^>]*>/)
  assert.match(past, /src="\.\.\/\.\.\/quiz.js"/)
  assert.match(past, /<table>/)
  assert.match(past, /<img class="lesson-diagram"/)
  assert.doesNotMatch(past, /allocation\.js|data-allocation/)
  await assert.rejects(readFile(join(output, 'allocation.js')), {
    code: 'ENOENT',
  })
  assert.match(past, /<h2 id="example">In practice<\/h2>/)
  assert.equal([...past.matchAll(/class="question"/g)].length, 6)
  assert.equal(
    [...past.matchAll(/role="status">\s*<p class="feedback" hidden>/g)].length,
    6
  )
  assert.match(past, /<button type="reset">Reset<\/button>/)
  assert.doesNotMatch(past, /Check answers|<button type="submit">/)
})

test('The build rejects missing or invalid quizzes and orphaned quiz files', async (t) => {
  const { lessons, output, add } = await fixture(t)
  await add(firstDate + '.md', reading)
  await assert.rejects(build(lessons, output), /missing .*\.quiz\.json/)
  await add(firstDate + '.quiz.json', '[]')
  await assert.rejects(build(lessons, output), /expected 5–10 questions/)
  await add(firstDate + '.quiz.json', quiz)
  await add('2026-11-25.quiz.json', quiz)
  await assert.rejects(
    build(lessons, output),
    /Quiz files without Markdown lessons/
  )
})

test('validDate checks calendar validity and rejects non-date strings', () => {
  assert.equal(validDate('2026-11-24'), true)
  assert.equal(validDate('2028-02-29'), true)
  assert.equal(validDate('2026-02-29'), false)
  assert.equal(validDate('2026-13-01'), false)
  assert.equal(validDate('notes'), false)
})

test('parseLesson validates front matter, body, and In practice heading', () => {
  assert.throws(
    () => parseLesson('2026-02-29', reading, quiz),
    /invalid lesson date/
  )
  assert.throws(
    () => parseLesson(firstDate, '# No front matter', quiz),
    /missing YAML front matter/
  )
  assert.throws(
    () =>
      parseLesson(
        firstDate,
        '---\ntitle: Ceph: BlueStore\ntopic: Ceph\nsummary: Test\n---\nBody',
        quiz
      ),
    /2026-11-24\.md: invalid YAML front matter/
  )
  assert.throws(
    () =>
      parseLesson(
        firstDate,
        '---\ntopic: Ceph\nsummary: Test\n---\nBody',
        quiz
      ),
    /missing front matter "title"/
  )
  assert.throws(
    () =>
      parseLesson(
        firstDate,
        `---\ntitle: ${'a'.repeat(101)}\ntopic: Ceph\nsummary: Test\n---\nBody`,
        quiz
      ),
    /front matter "title" must be at most 100 characters/
  )
  assert.throws(
    () =>
      parseLesson(
        firstDate,
        '---\ntitle: Test\ntopic: Ceph\nsummary: |\n  line 1\n  line 2\n---\nBody',
        quiz
      ),
    /front matter "summary" must be a single line/
  )
  assert.throws(
    () =>
      parseLesson(
        firstDate,
        '---\ntitle: Test\ntopic: Ceph\nsummary: Test\n---\n   ',
        quiz
      ),
    /add lesson content/
  )

  // Folded scalar leaves a trailing newline that should be trimmed cleanly.
  const folded = parseLesson(
    firstDate,
    '---\ntitle:  NVMe queues \ntopic: NVMe\nsummary: >\n  Short summary.\n---\n## In Practice\nExample text.',
    quiz
  )
  assert.equal(folded.title, 'NVMe queues')
  assert.equal(folded.summary, 'Short summary.')
  assert.equal(folded.hasExample, true)
  assert.match(folded.html, /<h2 id="example">In Practice<\/h2>/)

  const withoutExample = parseLesson(
    firstDate,
    '---\ntitle: NVMe queues\ntopic: NVMe\nsummary: Short summary.\n---\n## Overview\nBody.',
    quiz
  )
  assert.equal(withoutExample.hasExample, false)
})

test('parseLesson validates quiz structure, keys, lengths, and answers', () => {
  const withQuiz = (items) =>
    parseLesson(firstDate, reading, JSON.stringify(items))

  assert.throws(
    () => parseLesson(firstDate, reading, '{bad json'),
    /2026-11-24\.quiz\.json:/
  )
  assert.throws(
    () => withQuiz(Array(11).fill(sampleQuiz[0])),
    /expected 5–10 questions/
  )
  assert.throws(
    () => withQuiz([{ ...sampleQuiz[0], extra: true }, ...sampleQuiz.slice(1)]),
    /question 1 must have only prompt, choices, answer and explanation/
  )
  assert.throws(
    () =>
      withQuiz([
        { ...sampleQuiz[0], prompt: 'x'.repeat(241) },
        ...sampleQuiz.slice(1),
      ]),
    /question 1 prompt must be 1–240 characters/
  )
  assert.throws(
    () =>
      withQuiz([
        { ...sampleQuiz[0], explanation: 'x'.repeat(501) },
        ...sampleQuiz.slice(1),
      ]),
    /question 1 explanation must be 1–500 characters/
  )
  assert.throws(
    () =>
      withQuiz([
        { ...sampleQuiz[0], choices: ['A', ' A ', 'C', 'D'] },
        ...sampleQuiz.slice(1),
      ]),
    /question 1 must have 4 distinct choices/
  )
  assert.throws(
    () =>
      withQuiz([
        { ...sampleQuiz[0], choices: ['x'.repeat(201), 'B', 'C', 'D'] },
        ...sampleQuiz.slice(1),
      ]),
    /question 1 must have 4 distinct choices/
  )
  assert.throws(
    () => withQuiz([{ ...sampleQuiz[0], answer: 4 }, ...sampleQuiz.slice(1)]),
    /question 1 answer must be an integer from 0 to 3/
  )
  assert.throws(
    () => withQuiz([{ ...sampleQuiz[0], answer: 1.5 }, ...sampleQuiz.slice(1)]),
    /question 1 answer must be an integer from 0 to 3/
  )
})

test('renderFlow enforces step limits and escapes HTML', () => {
  assert.throws(() => renderFlow('Only one step'), /2–6 short steps/)
  assert.throws(() => renderFlow('1\n2\n3\n4\n5\n6\n7'), /2–6 short steps/)
  assert.throws(
    () => renderFlow('Step 1\n' + 'a'.repeat(101)),
    /2–6 short steps/
  )
  assert.equal(
    renderFlow('Read <block>\nWrite & sync'),
    '<ol class="lesson-flow"><li>Read &lt;block&gt;</li><li>Write &amp; sync</li></ol>\n'
  )
})

test('Repository lessons build cleanly', async (t) => {
  const { output } = await fixture(t)
  await build(projectLessons, output)
  const home = await readFile(join(output, 'index.html'), 'utf8')
  assert.match(home, /<!doctype html>/)
})
