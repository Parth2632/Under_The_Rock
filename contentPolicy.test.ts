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
test('Google is let in only when sign-in is on, and only its sign-in files', () => {
  expect(addPolicy(page)).not.toContain('google')
  const html = addPolicy(page, true)
  expect(html).toContain("script-src 'self' https://accounts.google.com/gsi/client;")
  expect(html).toContain('frame-src https://accounts.google.com/gsi/;')
  expect(html).toContain("connect-src 'self' https://accounts.google.com/gsi/;")
  expect(html).toContain("style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style;")
  expect(html).not.toMatch(/script-src[^;]*unsafe/)
})
