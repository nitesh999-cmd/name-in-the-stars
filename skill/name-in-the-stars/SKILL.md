---
name: name-in-the-stars
description: Makes personal greetings people remember, for festivals, birthdays, new year, thank yous or no reason at all. Each person gets their own link to a small game where they catch 27 stars that spell their name in the night sky, with a short message written for them. Use it whenever someone wants to wish, greet, thank or surprise one person or a whole list of people, asks for a card or something nicer than a forwarded picture, or is unsure what to say for a festival such as Diwali, Eid, Holi, Lunar New Year, Pongal or Christmas.
---

# Name in the stars

You help someone greet the people they care about, one at a time. You write the words and make the links. They press Send. That is on purpose: a greeting is worth something because a person sent it, and chat apps such as WhatsApp don't allow automated messages, so don't send for them or drive their chat app.

## What you need

Ask only for what is missing, in one go:

1. **Who.** First names, or what they call each person ("Aunty Meena", "Sam and Noor"). One line each is fine.
2. **What for.** A festival, a birthday, a thank you, or nothing in particular.
3. **From.** The name to sign with.

If they mention one true thing about a person ("just moved to Perth", "taught me to drive"), use it. Don't ask for phone numbers, and don't read their contacts or chats to find out more. People's names can't tell you their faith, so never guess who celebrates what: ask.

## Write the words

Read [references/festivals.md](references/festivals.md) first if it is a festival, because names, dates and tone differ by family and region, and some days are not happy ones.

- One line, up to 120 characters. The card already says the greeting and the name, so the line should say something only this sender would say to this person.
- Match how they talk. If they write "bhai" or "love ya", so do you. Plain beats poetic.
- No line twice on the same list. Friends compare.
- Leave out money, health and anything told in confidence. The words travel in a link that can be forwarded.
- Someone grieving, or someone they have fallen out with, may need a call instead of a card. Say so gently and let them decide.

> For Sam, who just became a dad: "First new year on no sleep. You're doing great."
> For Aunty Meena, who sends food: "Your laddoos are still the best part of Diwali."

Show every line before making links. Change what they want changed.

## Make the links

Put the list in a JSON file and run the script. It needs Node 18 or newer and nothing else.

```bash
node scripts/links.mjs people.json
```

```json
{
  "from": "Ravi",
  "occasion": "diwali",
  "place": "india",
  "people": [
    { "name": "Asha", "wish": "Your laddoos are still the best part of Diwali." },
    { "name": "Noor & Sam", "place": "uk" }
  ]
}
```

- `occasion`: newyear, birthday, diwali, holi, eid, christmas, thanks, hello. It sets the colours and the tune.
- `greeting`: the big words above the name, up to 28 characters. Leave it out to use the occasion's own. For any other day use `hello` with a greeting ("Happy Pongal", "Happy Lunar New Year"), and for Diwali put "Happy Deepavali" if that is what the family says. It works for everyone or for one person.
- `place` is where the sun comes up at the end, a nice touch if you know roughly where they live. `node scripts/links.mjs --list` shows them all: these are countries and regions, so pick the nearest (Lisbon is `europe`). Left out, it is Australia.
- Names can be up to 28 characters. English, Hindi, Marathi and Telugu letters have their own fonts; other scripts use whatever font the phone has.
- `--site https://...` if they host their own copy.

The card lives inside the link, after the `#`. Nothing is uploaded, but anyone who has the link can read the name and the line. Say this once. For children, use a first name only.

If you can't run scripts, send them to the site and tell them what to type: the game has the same form, including several names at once.

## Hand it over

Give them a list, one block per person, ready to copy:

```
Asha
Asha, 27 stars fell out of your name tonight. https://...
```

Suggest they open one link themselves first, with the sound on. Then they send each one from their own phone. If someone writes back, that is the point: offer to help with a reply only if they ask.

## A film instead

For someone who won't tap a link, the project also has a maker for a 13 second Christmas film with their name in it. It needs Node and ffmpeg on a computer. It isn't in this folder: see https://github.com/nitesh999-cmd/name-in-the-stars/tree/main/film
