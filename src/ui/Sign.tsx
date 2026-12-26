import { useEffect, useRef, type CSSProperties } from 'react'
import type { Question } from '../day/types'
import type { Game } from '../game/game'
import { QUESTIONS } from '../game/game'
import { Picture } from './Picture'
import { Proof } from './Proof'
import { TOPIC_LOOKS } from './topics'
import type { Message } from './useRound'

interface SignProps { question: Question; game: Game; message: Message | null; repeat: boolean }

const HEADS: Record<number, string> = { 100: 'No help needed', 70: 'Solid', 40: 'Got there' }

export function Sign({ question, game, message, repeat }: SignProps) {
  const told = game.phase !== 'asking'
  const result = game.results[game.index]
  const sign = useRef<HTMLElement>(null)
  // On a small screen the sign can be taller than its space. New lines arrive at the bottom, so show them.
  useEffect(() => {
    const el = sign.current
    if (el) el.scrollTop = !told && (message || game.paidHints > 0) ? el.scrollHeight : 0
  }, [told, message, game.paidHints, game.index])
  const { band, card } = TOPIC_LOOKS[question.topic]
  return (
    <section ref={sign} className={`sign ${told && result?.solved ? 'won' : ''}`} style={{ '--band': band, '--card': card } as CSSProperties} aria-live="polite">
      {told && result ? <Told question={question} game={game} message={message} /> : (
        <>
          <p className="band"><Picture name={question.picture} /><span className="topic">{repeat && question.topic === 'This day in history' ? 'A day in history' : question.topic}</span><span className="count">{game.index + 1} of {QUESTIONS}</span></p>
          {repeat && game.index === 0 && <p className="repeat">A day from our backup, not today's news</p>}
          <label htmlFor="answer" className="question">{question.text}</label>
          {message && (
            <div className="message">
              <p><strong className={message.tone}>{message.head}</strong> {message.text}</p>
              {message.sources && <Proof sources={message.sources} />}
            </div>
          )}
          {game.freeHint && <p className="hint"><strong>Free hint:</strong> {question.freeHint}</p>}
          {question.hints.slice(0, game.paidHints).map((h, i) => (
            <p className="hint" key={h}><strong>Hint {i + 1}:</strong> {h}</p>
          ))}
        </>
      )}
    </section>
  )
}

function Told({ question, game, message }: Omit<SignProps, 'repeat'>) {
  const result = game.results[game.index]
  const answer = question.accepted.find((a) => a.name === result.answer) ?? question.accepted[0]
  return (
    <>
      <p className="band points">
        <Picture name={question.picture} />
        <strong>{result.solved ? `+${result.points}` : '0'}</strong>
        <span>{result.solved ? HEADS[result.points] : result.skipped ? 'Skipped. One answer was…' : 'One answer was…'}</span>
      </p>
      <p className="why"><b>{answer.name}</b>. {answer.why}</p>
      {message && <p className="note">{message.head} {message.text}</p>}
      {message?.sources && <Proof sources={message.sources} />}
      <div className="story">
        <h2>The full story</h2>
        {question.story.map((line) => <p key={line.text}>{line.text}</p>)}
      </div>
      <Proof label={answer.proof} sources={[...answer.sources, ...question.story.map((line) => line.source)]} />
    </>
  )
}
