import MarkdownIt from 'markdown-it'
import { SaxesParser } from 'saxes'

const { escapeHtml } = new MarkdownIt().utils
const namespace = 'http://www.w3.org/2000/svg'
const shapes = new Set([
  'rect',
  'circle',
  'line',
  'polyline',
  'polygon',
  'text',
])
const number = /^-?\d{1,5}(?:\.\d{1,5})?$/
const color = /^(?:none|#[0-9a-fA-F]{3}|#[0-9a-fA-F]{6})$/
const numericAttrs = new Set(
  'x y x1 y1 x2 y2 cx cy r rx ry width height stroke-width font-size'.split(' ')
)

function validAttribute(name, value) {
  if (numericAttrs.has(name)) return number.test(value)
  if (name === 'fill' || name === 'stroke') return color.test(value)
  if (name === 'points') {
    const points = value.trim().split(/[\s,]+/)
    return (
      points.length >= 4 &&
      points.length % 2 === 0 &&
      points.every((p) => number.test(p))
    )
  }
  if (name === 'text-anchor') return ['start', 'middle', 'end'].includes(value)
  if (name === 'font-weight') return ['normal', 'bold'].includes(value)
  return false
}

export function renderSvg(content, alt) {
  function fail(message) {
    throw new Error('SVG block: ' + message)
  }

  if (!alt || alt.length > 200)
    fail('put 1–200 characters of alt text after svg on the opening fence.')
  if (content.length > 12_000) fail('keep the drawing under 12,000 characters.')

  const parser = new SaxesParser()
  let depth = 0
  let current = ''
  let width, height
  let svg = ''

  parser.on('error', (error) => fail(error.message))
  for (const event of [
    'doctype',
    'processinginstruction',
    'xmldecl',
    'cdata',
  ]) {
    parser.on(event, () =>
      fail('only drawing elements and plain text are allowed.')
    )
  }
  parser.on('opentag', ({ name, attributes }) => {
    if (depth === 0) {
      if (name !== 'svg') fail('start with an <svg> element.')
      for (const [key, value] of Object.entries(attributes)) {
        if (key !== 'viewBox' && !(key === 'xmlns' && value === namespace)) {
          fail(`unsupported root attribute: ${key}.`)
        }
      }
      const size = attributes.viewBox
        ?.trim()
        .match(/^0\s+0\s+([1-9]\d{0,3})\s+([1-9]\d{0,3})$/)
      if (!size || Number(size[1]) > 2048 || Number(size[2]) > 2048) {
        fail(
          'use viewBox="0 0 WIDTH HEIGHT" with dimensions between 1 and 2048.'
        )
      }
      width = size[1]
      height = size[2]
      svg += `<svg xmlns="${namespace}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="sans-serif">`
    } else {
      if (depth !== 1 || !shapes.has(name))
        fail(`unsupported drawing element: <${name}>.`)
      svg += `<${name}`
      for (const [key, value] of Object.entries(attributes)) {
        if (!validAttribute(key, value))
          fail(`unsupported attribute or value: ${key}.`)
        svg += ` ${key}="${escapeHtml(value)}"`
      }
      svg += '>'
    }
    current = name
    depth += 1
  })
  parser.on('text', (value) => {
    if (current === 'text') svg += escapeHtml(value)
    else if (value.trim()) fail('put labels inside <text> elements.')
  })
  parser.on('closetag', ({ name }) => {
    svg += `</${name}>`
    current = ''
    depth -= 1
  })
  parser.write(content).close()

  const src = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64')
  return `<img class="lesson-diagram" width="${width}" height="${height}" src="${src}" alt="${escapeHtml(alt)}">\n`
}
