/**
 * The fewest single-letter adds, removals or changes that turn `a` into `b`.
 * Classic 2D dynamic programming (LeetCode 72), keeping only one row at a time.
 */
export function editDistance(a: string, b: string): number {
  // row[j] = cost of turning the part of `a` read so far into the first j letters of `b`.
  let row = Array.from({ length: b.length + 1 }, (_, j) => j)

  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      const change = row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      const remove = row[j] + 1
      const add = next[j - 1] + 1
      next.push(Math.min(change, remove, add))
    }
    row = next
  }
  return row[b.length]
}
