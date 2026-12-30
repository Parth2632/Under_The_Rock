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

/* The trial page. ?story=apple plays only that one. */
const ALL = ['lake', 'ipl', 'apple'], only = new URLSearchParams(location.search).get('story')
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoryApp names={only && ALL.includes(only) ? [only] : ALL} sound={storySound(makeSound())} />
  </StrictMode>,
)
