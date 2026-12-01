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

export function renderAllocation() {
  return `<figure class="allocation" data-allocation>
  <figcaption>BlueStore space calculator</figcaption>
  <div class="allocation-controls" hidden>
    <label>Payload per object <span class="control-value" data-payload-label>1 KiB</span>
      <input type="range" min="0.5" max="64" step="0.5" value="1" aria-label="Payload per object in KiB" data-payload>
    </label>
    <label>Allocation unit
      <select data-unit><option>4</option><option>16</option><option>64</option></select><span> KiB</span>
    </label>
    <label>Replica count
      <select data-copies><option>1</option><option>2</option><option selected>3</option></select>
    </label>
  </div>
  <div class="allocation-copies" aria-hidden="true">
    ${[1, 2, 3]
      .map(
        (n) => `<div class="allocation-copy"><span>OSD ${n}</span>
      <svg viewBox="0 0 100 8" preserveAspectRatio="none" focusable="false">
        <rect width="100" height="8" class="unused"></rect>
        <rect width="25" height="8" class="payload"></rect>
      </svg>
    </div>`
      )
      .join('')}
    <p class="allocation-legend"><span><i class="payload"></i> Payload</span><span><i class="unused"></i> Unused space</span></p>
  </div>
  <p class="allocation-result" role="status">12 KiB allocated · 3 KiB payload copies · 9 KiB unused · 12× space amplification</p>
</figure>\n`
}
