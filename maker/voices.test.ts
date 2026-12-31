import { inTurn } from './voices'

test('older stories get their missing voices too, after the coming days', () => {
  const day = (date: string, ...stories: string[]) => ({ date, stories })
  expect(inTurn([day('2026-12-30', 'lake', 'apple'), day('2026-12-31', 'ipl'), day('2027-01-01', 'jet')], '2026-12-31')).toEqual(['ipl', 'jet', 'lake', 'apple'])
})
