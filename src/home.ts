/** Only one address has accounts, so the copy on GitHub Pages sends players there. If that address doesn't answer, the copy opens the game itself.
    A picture is asked for, because an error page can't pass for one. Built in by `VITE_HOME`, and unset everywhere else. */
export function goHome(home: string | undefined, here: Pick<Location, 'search' | 'replace'>, ask: (url: string) => Promise<boolean> = seen): Promise<boolean> {
  if (!home) return Promise.resolve(false)
  return ask(`${home}icon.svg?${Date.now()}`).then((up) => { if (up) here.replace(home + here.search); return up })
}
const seen = (url: string) => new Promise<boolean>((done) => {
  const img = new Image()
  img.onload = () => done(true)
  img.onerror = () => done(false)
  setTimeout(() => done(false), 5000)
  img.src = url
})
