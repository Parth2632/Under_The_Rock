# Picture stories: the new game

Status: approved and built into the game on 30 December 2026, and played from that day. The ordering game stays as the fallback. The daily maker is built (`maker/picture.ts`) and not yet proven with the real AIs.

## Why
Players left the ordering game early, because it was too much reading. Parth liked the test game "you are the person in the news", and one person who saw it liked it too. The live game stays as it is until Parth approves the switch.

## What a player gets
- Two stories a day: one fresh from the news, one funny or older.
- In each story you are the person in the news. Five moments, two choices each, 45 seconds a choice. The timer can be turned off.
- Another choice leads to a joke that is clearly made up, then to what really happened.
- The full news with its sources, on one screen, at the end.
- Streaks, sign-in and the pause for a tragedy stay.

## Who does what each day
1. **Find and prove the facts:** the same steps as today.
2. **Write:** the big Gemini model writes the five moments and picks the scene from a list of names: person, pose, spot, place, sound, music. It never writes code or positions in dots.
3. **Draw what is missing:** the same model draws it as a list of simple shapes, at most four things a story.
4. **Check by code:** only known names, two things never on one spot, lengths, colours, shapes inside the canvas.
5. **Check the words:** Groq compares every line with the proven facts, as today.
6. **Check the look:** the small Gemini model sees each new drawing without being told what it should be, and names it. If the name is wrong, it is drawn again once. Then it looks at each finished scene next to its line, and says what doesn't fit.
7. **Publish, or use a backup story.** A drawing that passes joins the library, so it is never drawn twice.

## Clever mechanics
**Name it blind.** The tester is never told the answer, so it can't be polite. Code compares the two names. Our own test: it named 17 of 20 drawings right, and the three it missed were an auto ("small van"), a leopard and a cobra that did look weak. Limit: it can reject a good drawing, which costs one more try. It judged single things, not yet whole scenes.

## Ways considered
| Way | Good | Bad |
|---|---|---|
| **Scene list that our game draws (picked)** | Same look every day, safe, few tokens, easy to check | Can only show what the game knows how to do |
| AI writes the drawing code each day | Any scene is possible | Unreviewed code would run on players' phones. It can break, lag or look different every day |
| Only ready parts, no new drawings | Safest | Many stories could not be shown |

## Parts
- **Player:** plays any story file. It replaces the digging screens.
- **Library:** people, things, places, music and sounds, each with a name, a plain description and labels. Drawings are saved as shapes, which are plain data.
- **Moves:** walk in, walk off, hop, shake, roll, fly up, drop, appear. The scene list picks them by name.
- **Maker:** the new steps join the daily GitHub run.
- **Server:** sign-in, streaks and backups stay. The score graph becomes "how many of 5 you matched".
- No new technology, service or key.

## Limits
- Big Gemini model: 20 free requests a day. A story needs 2, or 4 with retries, so 8 for two stories. The present steps use some too, and must be counted before going live.
- It was often overloaded during the test, and a reply took up to two and a half minutes. The run must wait, try again and keep saved work.
- If it is down all day, no new drawings are made. The day uses ready parts or a backup story, because the smaller models drew badly.

## Library to make first
- Women and children in more roles. Most of our people are men now.
- Places: street, office, home, court, school, space, sea, stage.
- About 30 things that our saved stories need most, counted from the stories.
- The four songs we have, plus space, funny and calm. Sounds: animals, vehicles, rocket, rain, phone.

## When a story needs a sound or song we don't have

Stories are random, so this will happen. In this order:

1. **Closest match.** The writer picks from the library, by name and description. Most stories end here.
2. **Make it.** If nothing fits, the big Gemini writes it as plain data, in the same request as the missing drawings; Groq is the backup writer. A sound is a short list of parts: hit, slide, hiss or pluck, each with a time, a pitch, a loudness and a length. A song is what our own songs already are: speed, chords, drum pattern, tune and lead instrument. It is never code. At most 2 new sounds and 1 new song a story.
3. **Check it in code.** Known parts only, a sound under 3 seconds, notes inside the song's scale, not silent, not too loud, no harsh high pitch, no unhappy droning. The song must loop.
4. **Listen blind, if it works.** A Gemini model hears the made sound and says what it is, without being told. Wrong twice means it is dropped. Whether the free model can do this is not tested yet.
5. **Fall back.** The closest library sound, or no sound. A wrong sound is worse than none, and a story never fails because of sound.

A made sound that passes joins the library, so fewer are needed over time. The AI never searches for or downloads recordings by itself, because licences need a person's look. Real recordings are added by hand.

**Test first, before step 3 is built:** ask Gemini and Groq for ten sounds and two songs, and let Parth listen. If they sound bad, steps 2 to 4 are left out and the library gets bigger instead.

## Rules that stay
True facts with sources, no side in politics, no praise for a figure, no jokes about a person or a group. This form is never used for deaths, crimes against people or serious politics. No AI photos.

## Phases
1. **The player.** Lake, cricket and satellite stories all run from story files, with moves. Done when Parth has played all three.
2. **The library.** Parts above, all passed by the tester and looked at by Parth once.
3. **The maker.** It makes two stories a day on trial, and nothing goes online. Done when three days in a row are good, and there are eight backup days.
4. **The switch.** Security check, all screens, then Parth's yes, then push to both links.

## How we know it works
- Every fact proven, as now.
- The tester's yes and Parth's yes agree on at least 9 of 10 new drawings.
- Of the friends who start, most finish both stories, and we ask: do you want another one tomorrow?

## Rules for a choice (added 30 December, from the research on fun and knowledge)

1. Both options must be things a real person might do. "Go home" and "Give up" are not options.
2. Neither the words, the question nor the pictures may give the true one away. If the story's theme makes it obvious, ask about a detail instead: how long, how far, with what.
3. The truth should surprise. Blind AI players rank a story's five choices from easiest to hardest, and a story where most are easy is written again or dropped.
4. The joke comes from the option the player picked, not from somewhere else.
5. Anything a choice teaches must also be in the full news, with a source.
