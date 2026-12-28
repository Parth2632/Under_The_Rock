import { act, cleanup, render } from '@testing-library/react'
import { useRef } from 'react'
import { useStage } from './useStage'

function Frame() {
  const ref = useRef<HTMLDivElement>(null)
  useStage(ref)
  return <div ref={ref} data-testid="frame"><section className="sign" /><input /></div>
}
const size = (width: number, height: number) => act(() => {
  Object.assign(window, { innerWidth: width, innerHeight: height })
  window.dispatchEvent(new Event('resize'))
})
const touch = (yes: boolean) => vi.stubGlobal('matchMedia', () => ({ matches: yes }))
let view: ReturnType<typeof render>
const width = () => view.getByTestId('frame').style.getPropertyValue('--width')
const scale = () => view.getByTestId('frame').style.getPropertyValue('--scale')

beforeEach(() => { window.scrollTo = () => {}; Object.assign(window, { innerWidth: 360, innerHeight: 640 }) })
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

test('on a phone, the cave keeps its size while the keyboard is up, even if the box lost focus', () => {
  touch(true); view = render(<Frame />)
  expect(scale()).toBe('0.8000')
  size(360, 340)
  expect(scale()).toBe('0.8000')
})
test('on a computer, a shorter window makes the cave smaller', () => {
  touch(false); view = render(<Frame />)
  size(360, 340)
  expect(scale()).toBe('0.4250')
})
test('turning the phone fits the new shape', () => {
  touch(true); view = render(<Frame />)
  size(640, 360)
  expect(width()).toBe('640px')
  expect(view.getByTestId('frame').dataset.view).toBe('side')
})

test('opening the keyboard shows the question again', () => {
  touch(true); view = render(<Frame />)
  const sign = view.container.querySelector('.sign')!
  sign.scrollTop = 90
  view.container.querySelector('input')!.focus()
  size(360, 340)
  expect(sign.scrollTop).toBe(0)
  expect(view.getByTestId('frame').dataset.typing).toBe('true')
})
