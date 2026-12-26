import { addPolicy } from './contentPolicy'

const page = '<html><head><meta charset="UTF-8" /><script type="module" src="./a.js"></script></head></html>'
const rules = () => Object.fromEntries(/content="([^"]+)"/.exec(addPolicy(page))![1].split('; ').map((r) => { const [name, ...from] = r.split(' '); return [name, from.join(' ')] }))

test('the policy comes before anything the page loads', () => {
  const html = addPolicy(page)
  expect(html.indexOf('Content-Security-Policy')).toBeGreaterThan(html.indexOf('charset'))
  expect(html.indexOf('Content-Security-Policy')).toBeLessThan(html.indexOf('<script'))
})
test('only our own script files can run, and data goes only to our own address', () => {
  expect(rules()['script-src']).toBe("'self'")
  expect(rules()['connect-src']).toBe("'self'")
})
test('anything not named is blocked, and forms and base links cannot be hijacked', () => {
  expect(rules()['default-src']).toBe("'none'")
  expect(rules()['form-action']).toBe("'none'")
  expect(rules()['base-uri']).toBe("'none'")
})
test('a page without a place for the policy stops the build', () => {
  expect(() => addPolicy('<html></html>')).toThrow('charset')
})
