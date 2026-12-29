// Important news may name a party or a politician, plainly and without taking a side (Parth's choice, 29 December 2026).
// A light story never does, because its notes are jokes.
// This only catches the names listed here. The AI readers and the bias meter do the rest.
export const BANNED = /\b(modi|gandhi|nehru|ambedkar|shah|kejriwal|mamata|yogi|adityanath|prasad|murmu|vajpayee|patel|savarkar|godse|truman|trump|biden|putin|xi jinping|bjp|bharatiya janata|congress|aap|aam aadmi|tmc|trinamool|dmk|aiadmk|shiv sena|ncp|cpi|cpm|rjd|jdu|bsp|samajwadi|tdp|rss|nda|prime minister|chief minister|shri|smt)\b/i
/** Never, in any story: party symbols, slogans and honours, or asking for a vote or for support. */
export const SLOGANS = /\b(lotus|kamal|jhadu|viksit bharat|shri|smt|(vote (for )?|support |long live )(the )?(modi|gandhi|bjp|congress|aap|cjp|tmc|dmk|rss|nda))\b/i
