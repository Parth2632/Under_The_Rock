import type { Topic } from '../day/types'

/** One colour family per topic. White text is readable on `band`, dark text on `card`. `light` is the torch. */
export interface TopicLook { band: string; card: string; light: string }

export const TOPIC_LOOKS: Record<Topic, TopicLook> = {
  Fun: { band: '#b83d0c', card: '#ffe1cb', light: '#ff9d5c' },
  India: { band: '#0c6b63', card: '#cff1e7', light: '#4fe0bd' },
  'Money and you': { band: '#3c6b1c', card: '#e2f2c9', light: '#b9e65c' },
  World: { band: '#1b5a9e', card: '#d2e6fb', light: '#69b9ff' },
  'Politics and civics': { band: '#a02d5c', card: '#fbd9e5', light: '#ff86b3' },
  'Science and tech': { band: '#5638bd', card: '#e0d9ff', light: '#ad99ff' },
  'This day in history': { band: '#80520f', card: '#f8e4b8', light: '#ffc861' },
}
