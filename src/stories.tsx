import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/jersey-15/400.css'
import '@fontsource/mukta/500.css'
import '@fontsource/mukta/700.css'
import './styles.css'
import './story/story.css'
import { makeSound } from './sound/sound'
import { storySound } from './story/tune'
import StoryApp from './StoryApp'

/* The trial page. ?story=apple plays only that one, and ?next is the next day: two stories, and a question about the cricket one. */
const ALL = ['lake', 'ipl', 'apple'], ask = new URLSearchParams(location.search), only = ask.get('story'), next = ask.has('next')
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoryApp names={next ? ['lake', 'apple'] : only && /^[a-z][a-z0-9-]{0,23}$/.test(only) ? [only] : ALL} old={next ? 'ipl' : undefined} sound={storySound(makeSound({ level: 0.55 }))} />
  </StrictMode>,
)
