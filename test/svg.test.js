import assert from 'node:assert/strict'
import { test } from 'node:test'
import { renderSvg } from '../src/svg.js'

const diagram = (body) => `<svg viewBox="0 0 320 120">${body}</svg>`

test('renderSvg turns a drawing into a labeled image, not inline markup', () => {
  const html = renderSvg(
    diagram(
      '<rect x="4" width="24" height="12" fill="#086451"/><text x="4" y="32">A &amp; B</text>'
    ),
    'A "short" & clear description'
  )
  assert.match(html, /^<img class="lesson-diagram" width="320" height="120"/)
  assert.match(html, /alt="A &quot;short&quot; &amp; clear description"/)
  assert.doesNotMatch(html, /<svg|<rect/)
  const src = html.match(/src="data:image\/svg\+xml;base64,([^"]+)"/)[1]
  const svg = Buffer.from(src, 'base64').toString()
  assert.match(svg, /xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)
  assert.match(svg, /width="320" height="120" viewBox="0 0 320 120"/)
  assert.match(svg, /<text x="4" y="32">A &amp; B<\/text>/)
})

test('renderSvg rejects unsupported markup and drawing values', () => {
  for (const content of [
    diagram('<style/>'),
    diagram('<script/>'),
    diagram('<foreignObject/>'),
    diagram('<image href="https://example.com/image"/>'),
    diagram('<rect onclick="start()"/>'),
    diagram('<rect style="fill: red"/>'),
    diagram('<rect fill="url(https://example.com/paint)"/>'),
    diagram('<rect fill="&#117;rl(#paint)"/>'),
    diagram('<rect xmlns="https://example.com/"/>'),
    diagram('<rect><svg viewBox="0 0 1 1"/></rect>'),
    diagram('<rect>Label outside a text element</rect>'),
    diagram('<rect fill="#000" fill="#fff"/>'),
    diagram('<rect><![CDATA[unexpected]]></rect>'),
    diagram('<rect>'),
    '<?xml-stylesheet href="https://example.com/style"?>' + diagram('<rect/>'),
    '<!DOCTYPE svg>' + diagram('<rect/>'),
    '<svg viewBox="0 0 0 120"><rect/></svg>',
    '<svg viewBox="0 0 50000 120"><rect/></svg>',
    diagram(`<text>${'x'.repeat(12_000)}</text>`),
  ]) {
    assert.throws(() => renderSvg(content, 'Diagram'), /SVG block:/)
  }
  assert.throws(() => renderSvg(diagram('<rect/>'), ''), /SVG block:.*alt text/)
})
