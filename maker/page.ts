/** The same quotes, dashes and spaces every time, so a quote can be compared exactly. */
export const plain = (text: string): string => text
  .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/\s+/g, ' ').replace(/ ([.,;:)])/g, '$1').trim()
