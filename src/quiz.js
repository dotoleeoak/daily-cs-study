const quiz = document.querySelector('#quiz-form')

if (quiz) {
  const questions = [...quiz.querySelectorAll('.question')]
  const score = document.querySelector('#score')

  function clearFeedback() {
    for (const question of questions) {
      question.querySelector('.feedback').hidden = true
      for (const label of question.querySelectorAll('label')) {
        label.classList.remove('correct', 'incorrect')
      }
    }
    score.textContent = ''
  }

  quiz.addEventListener('submit', (event) => {
    event.preventDefault()
    clearFeedback()
    const unanswered = questions.find(
      (question) => !question.querySelector('input:checked')
    )
    if (unanswered) {
      score.textContent =
        'Choose an answer for every question to see your score.'
      unanswered.querySelector('input').focus()
      return
    }

    let correct = 0
    for (const question of questions) {
      const selected = question.querySelector('input:checked')
      const answer = question.querySelector(
        'input[value="' + question.dataset.answer + '"]'
      )
      const isRight = selected === answer
      if (isRight) correct += 1
      const answerLabel = answer.closest('label')
      answerLabel.classList.add('correct')
      if (!isRight) selected.closest('label').classList.add('incorrect')

      const feedback = question.querySelector('.feedback')
      const answerText = answerLabel.querySelector('span').textContent
      feedback.querySelector('strong').textContent = isRight
        ? 'Correct. '
        : 'Incorrect. Answer: ' + answerText + '. '
      feedback.hidden = false
    }
    score.textContent = correct + ' of ' + questions.length + ' correct'
  })

  quiz.addEventListener('reset', clearFeedback)
  quiz.addEventListener('change', () => {
    if (score.textContent) clearFeedback()
  })
}
