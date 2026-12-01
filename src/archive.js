const archive = document.querySelector('.archive-inner')
const compact = window.matchMedia('(max-width: 63.99rem)')

if (archive) {
  function setArchiveDefault() {
    archive.open = !compact.matches
  }

  setArchiveDefault()
  compact.addEventListener('change', setArchiveDefault)
}
