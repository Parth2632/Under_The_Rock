import { useEffect, useRef, type CSSProperties } from 'react'
import type { Question } from '../day/types'
import type { Game } from '../game/game'
import { QUESTIONS, SECONDS } from '../game/game'
import { AnswerName } from './AnswerName'
import { Dare } from './Dare'
import { Board } from './Board'
import { Picture } from './Picture'
import { Proof } from './Proof'
import { TOPIC_LOOKS } from './topics'

interface SignProps { question: Question; game: Game; /** How we read a typo. */ message: string; repeat: boolean; /** The day hasn't begun, so the rules come first. */ waiting: boolean; /** A friend's score to beat. */ dare?: number | null }

export function Sign({ question, game, message, repeat, waiting, dare = null }: SignProps) {
  const told = game.phase !== 'asking'
  const result = game.results[game.index]
  const sign = useRef<HTMLElement>(null)
  useEffect(() => { if (sign.current) sign.current.scrollTop = 0 }, [told, game.index])
  const { band, card } = TOPIC_LOOKS[question.topic]
  const backup = repeat && game.index === 0 && <p className="repeat">A day from our backup, not today's news</p>
  return (
    <section ref={sign} className={`sign ${told && result?.solved ? 'won' : ''}`} style={{ '--band': band, '--card': card } as CSSProperties} aria-live="polite">
      {told && result ? <Told question={question} game={game} message={message} /> : waiting ? (
        <>
          <p className="band"><span className="topic">Today's seven questions</span></p>
          {backup}
          {dare !== null && <Dare score={dare} />}
          <p className="question">Read the news on the card, then say what comes to mind. Nobody needs to know anything first.</p>
          <p className="message">{SECONDS} seconds a question, and as many tries as you like. A right answer is kept while you dig for a rarer one, and your best one counts. The clock starts when you tap the answer box or type.</p>
        </>
      ) : (
        <>
          <p className="band"><Picture name={question.picture} /><span className="topic">{repeat && question.topic === 'This day in history' ? 'A day in history' : question.topic}</span><span className="count">{game.index + 1} of {QUESTIONS}</span></p>
          {backup}
          {/* One text: the news sets the scene, and the question points into it. The question lands a moment later, so both get read. */}
          <div className="ask-card" key={question.id}>
            {question.hook && <p className="hook">{[question.hook.text, question.hook.scene].filter(Boolean).join(' ')}</p>}
            <label htmlFor="answer" className="question">{question.text}</label>
          </div>
        </>
      )}
    </section>
  )
}

function Told({ question, game, message }: Pick<SignProps, 'question' | 'game' | 'message'>) {
  const result = game.results[game.index], { accepted } = question
  // After a miss, the easiest one comes first: it's the one they would have known.
  const answer = accepted.find((a) => a.name === result.answer) ?? accepted.find((a) => a.category === 'Common') ?? accepted[0]
  const others = accepted.filter((a) => a !== answer)
  const missed = result.skipped ? 'Skipped' : result.late ? "Time's up" : 'Not this time'
  return (
    <>
      <p className="band points">
        <Picture name={question.picture} />
        <strong>{result.solved ? `+${result.points}` : '0'}</strong>
        <span>{result.solved ? result.category ? `${result.category} answer` : 'Cracked it' : missed}</span>
      </p>
      {message && <p className="note">{message}</p>}
      <p className="why">{!result.solved && 'One right answer: '}<b>{answer.name}</b>. {answer.why}</p>
      {question.hook ? <Board accepted={accepted} found={result.found} /> : others.length > 0 && (
        <div className="others">
          Also right:
          <ul>{others.map((a) => <li key={a.name}><AnswerName name={a.name} category={a.category} /></li>)}</ul>
        </div>
      )}
      <div className="story">
        <h2>{question.hook ? 'The real story' : 'The full story'}</h2>
        {question.hook && <p>{question.hook.text}</p>}
        {question.story.map((line) => <p key={line.text}>{line.text}</p>)}
      </div>
      <Proof label={answer.proof} sources={[...(answer.sources ?? []), ...(question.hook ? [question.hook.source] : []), ...question.story.map((line) => line.source)]} />
    </>
  )
}
