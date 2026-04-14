# Social Media Posts — 2026-03-23
**Project:** BoldFolio | **Part:** 3

---

## LinkedIn Post

I built an AI resume builder. Then I tried to use it — and it broke.

I spent weeks building BoldFolio, my AI-powered resume coach. Onboarding? Done. CV upload? Done. Knowledge base? Done. I hit "Generate Resume" and got: *"Something went wrong."*

Two separate bugs were stacked on top of each other:

**Bug 1:** Claude (the AI) sometimes wraps its JSON responses inside markdown code fences. My code called `JSON.parse()` directly on the raw response. When the fences were there — crash. Silent 500 error. No useful message.

**Bug 2:** The user's CV was never actually reaching the generation call. The frontend was accidentally making a GET request to a POST-only endpoint, failing silently, and then generating a resume with zero CV context. The AI was flying blind.

The fix: a small `extractJSON()` utility that strips code fences before parsing, a proper GET /api/cv endpoint, and a pre-generation checklist so users can see exactly what's ready before they hit generate.

Then I opened the AI mentor — and the coaching advice was unreadable raw markdown symbols. Fixed that too with `react-markdown`.

The real lesson: **silent failures are the hardest bugs.** A broken CV fetch made the resume quality look broken. Specific error messages and pre-flight validation are worth every extra line of code.

Building in public. Next: interview prep feature.

#BuildInPublic #WebDevelopment #NextJS #AITools #SelfTaughtDeveloper

---

## Facebook Post

I finally got my AI resume builder to actually work 😅

After building the whole thing, I hit "Generate Resume" and got a completely useless error. Turns out: two bugs hiding behind each other. The AI was wrapping its responses in code blocks my app couldn't read, AND the CV I uploaded was never even making it into the generation call.

Fixed both. Then discovered the AI mentor advice looked like ancient hieroglyphics because I forgot to add a markdown renderer 😂

Three days of debugging. App works now. Shipping it.

Have you ever spent more time debugging your own app than building it? Because same.

#BoldFolio #BuildInPublic

---

## Instagram Caption

Built an AI resume builder. Tried to use it. It immediately broke. 💀

The AI was sending back JSON wrapped in code blocks. My app couldn't read it. The CV I uploaded wasn't even reaching the generator. And the mentor advice looked like `# this ** is ** unreadable --- |table|pipe|chaos|`.

Fixed it all. Added a pre-flight checklist. Added proper markdown rendering. Resume generates now. Mentor actually reads like a human coach.

This is Part 3 of building BoldFolio — an AI career coach for self-taught devs like me. Follow for the full journey. Drop a 🔨 if you've debugged something that broke the same second you tried to use it.

#BuildInPublic #SelfTaughtDev #AITools #WebDev #NextJS #Coding #CareerTech #IndieHacker
