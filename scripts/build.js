import {
  copyFile,
  mkdir,
  readFile,
  readdir,
  rm,
  writeFile,
} from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseLesson } from '../src/lesson.js'
import { render } from '../src/render.js'

const project = fileURLToPath(new URL('../', import.meta.url))

export async function build(lessonDir, outputDir) {
  const files = await readdir(lessonDir)
  const readings = files.filter((file) => file.endsWith('.md'))
  const quizzes = new Set(files.filter((file) => file.endsWith('.quiz.json')))
  if (!readings.length)
    throw new Error('Add a Markdown lesson and its quiz before building.')

  const lessons = await Promise.all(
    readings.map(async (file) => {
      const date = file.slice(0, -3)
      const quizFile = date + '.quiz.json'
      if (!quizzes.delete(quizFile))
        throw new Error(file + ': missing ' + quizFile)
      const [reading, quiz] = await Promise.all([
        readFile(join(lessonDir, file), 'utf8'),
        readFile(join(lessonDir, quizFile), 'utf8'),
      ])
      return parseLesson(date, reading, quiz)
    })
  )
  if (quizzes.size)
    throw new Error(
      'Quiz files without Markdown lessons: ' + [...quizzes].join(', ')
    )
  lessons.sort((a, b) => b.date.localeCompare(a.date))

  await rm(outputDir, { recursive: true, force: true })
  await mkdir(outputDir, { recursive: true })
  for (const asset of [
    'styles.css',
    'theme.js',
    'archive.js',
    'allocation.js',
    'quiz.js',
  ]) {
    await copyFile(join(project, 'src', asset), join(outputDir, asset))
  }
  await writeFile(
    join(outputDir, 'index.html'),
    render(lessons[0], lessons, './')
  )
  for (const lesson of lessons) {
    const dir = join(outputDir, 'lessons', lesson.date)
    await mkdir(dir, { recursive: true })
    await writeFile(join(dir, 'index.html'), render(lesson, lessons, '../../'))
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await build(join(project, 'lessons'), join(project, 'dist'))
}
