import type { Category } from '../day/types'

/** An accepted answer, with how rare it is when we know. */
export function AnswerName({ name, category }: { name: string; category?: Category }) {
  return <><b>{name}</b>{category && <> <span className={`category ${category.toLowerCase()}`}>{category}</span></>}</>
}
