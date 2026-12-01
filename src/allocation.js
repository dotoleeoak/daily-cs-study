const format = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })

for (const figure of document.querySelectorAll('[data-allocation]')) {
  const controls = figure.querySelector('.allocation-controls')
  const payload = figure.querySelector('[data-payload]')
  const unit = figure.querySelector('[data-unit]')
  const copies = figure.querySelector('[data-copies]')
  const payloadLabel = figure.querySelector('[data-payload-label]')
  const rows = [...figure.querySelectorAll('.allocation-copy')]
  const output = figure.querySelector('.allocation-result')

  function update() {
    const bytes = Number(payload.value)
    const step = Number(unit.value)
    const replicas = Number(copies.value)
    const allocatedPerCopy = Math.ceil(bytes / step) * step
    const total = allocatedPerCopy * replicas
    const payloadTotal = bytes * replicas
    payloadLabel.textContent = format.format(bytes) + ' KiB'
    payload.setAttribute('aria-valuetext', payloadLabel.textContent)
    rows.forEach((row, index) => {
      row.hidden = index >= replicas
      row
        .querySelector('.payload')
        .setAttribute('width', (100 * bytes) / allocatedPerCopy)
    })
    output.textContent = [
      format.format(total) + ' KiB allocated',
      format.format(payloadTotal) + ' KiB payload copies',
      format.format(total - payloadTotal) + ' KiB unused',
      format.format(total / bytes) + '× space amplification',
    ].join(' · ')
  }

  controls.hidden = false
  controls.addEventListener('input', update)
  update()
}
