const quiz = document.querySelector('#quiz-form')

if (quiz) {
  const questions = [...quiz.querySelectorAll('.question')]
  const score = document.querySelector('#score')

  quiz.addEventListener('reset', () => {
    for (const question of questions) {
      question.querySelector('.feedback').hidden = true
      for (const label of question.querySelectorAll('label')) {
        label.classList.remove('correct', 'incorrect')
      }
    }
    score.textContent = ''
  })

  quiz.addEventListener('change', ({ target: selected }) => {
    if (!selected.matches('input[type="radio"]')) return

    const question = selected.closest('.question')
    const answer = question.querySelector(
      `input[value="${question.dataset.answer}"]`
    )
    const isRight = selected === answer
    const answerLabel = answer.closest('label')
    question.querySelector('.incorrect')?.classList.remove('incorrect')
    answerLabel.classList.add('correct')
    if (!isRight) selected.closest('label').classList.add('incorrect')

    const feedback = question.querySelector('.feedback')
    const answerText = answerLabel.querySelector('span').textContent
    feedback.querySelector('strong').textContent =
      `${isRight ? 'Correct' : 'Incorrect'}. Answer: ${answerText}`
    feedback.hidden = false

    const selections = [...quiz.querySelectorAll('input:checked')]
    if (selections.length === questions.length) {
      const correct = selections.filter(
        (input) => input.value === input.closest('.question').dataset.answer
      ).length
      score.textContent = `${correct} of ${questions.length} correct`
    }
  })
}
