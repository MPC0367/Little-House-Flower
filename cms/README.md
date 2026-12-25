# The website's texts and pictures in SPINE

SPINE (O2's back office) has a **Website** page where the texts and photographs of this website are changed. Nobody
edits code for that. This folder is the website's side of it.

## What happens when somebody presses Publish

1. SPINE puts the changes on the `cms-inbox` branch of this repository.
2. The workflow there runs `cms/build.mjs` on `main`. It refuses a change if the words on the website moved since it was
   typed, if a language is missing, if a mark such as `{t}` was dropped, or if it has a word this website never uses.
3. It puts the new words where they belong, makes every page again, and reads every page back. If anything but the asked
   words moved, everything goes back to what it was and SPINE is told.
4. The new revision is committed to `main` and GitHub Pages is asked to publish it, as after any push. If that fails, the
   website stays as it was, and Pages is asked once more.
5. SPINE is answered last, when the website itself shows the words: usually after two or three minutes. If GitHub fails or a
   run is stopped, the run is red, nothing is answered and the publication stays in the queue. When the cause is gone, press
   Re-run on "Publish texts from SPINE" and it carries on from there; so does the next publication. A publication that
   already arrived is not made twice.

Every revision is kept in `content/r<N>.json`.

## This website: one program, built somewhere else

The whole website is `storefront.js`. It is built from the website's source and only copied here. SPINE's words are written into its
sentences, and `cms/words.json` (there once SPINE has published) remembers what the program said before.

**Putting a new build here.** Pull first. Copy `storefront.js` and the pages over the old ones, then run

    node cms/extract.mjs --write
    git add -A
    git commit -m "A new build of the website"
    node cms/test.mjs

and push. SPINE's words go over the new program where its sentence is still the same, and the preview's line in the head of
`index.html` (`<script data-spine-loader>`) is put back when it is missing. A sentence that says something else now counts as it is, and the first
command names SPINE's words that went with the old one. If you push without them, the workflow does the same a minute later.

- Never correct a word in `storefront.js` itself: the next build would take it away. Change it in the source, or in SPINE.
- A sentence typed inside a page is known by its English words, so it is a new text for SPINE when the English changes. Names, prices and texts of
  the flowers' data and of the text file keep their own names.
- Look at what is new in the list. A new sentence about a price, a day, opening hours, delivery, payment, consent, privacy or what happens to an
  order is locked by a line in `LOCKED` of `cms/site.mjs`; everything else is open to whoever edits the website in SPINE.
- `cms/test.mjs` says so when a sentence that is made of pieces (`JOINED` in `cms/site.mjs`) is no longer in the program.
- How long a text may be was measured on every page, from 1440 down to 360 wide: `LIMITS` in `cms/site.mjs`. Measure again when the design of a button or
  a menu changes.
- SPINE's preview finds a text by its words. Two texts that say the same ("Budget", "Next") are told apart by where they stand: `AROUND` in
  `cms/site.mjs`. How the preview comes to a page, a step of the order or an open window is in `cms/spine-preview.js`, and it asks the page for nothing
  but what is drawn there: no order is sent, and what is typed in the preview is forgotten with it.
- What the preview cannot show, although it changes on the website: the name of a button that only a screen reader says ("Add to bag: Single rose"), and the
  other language beside a flower's name on the Meanings page.

## For whoever edits this website by hand

By hand means here: a new build from the website's source, as above. The order is always the same:

    node cms/extract.mjs --write     the list SPINE reads, and a new revision if words changed
    git add -A, git commit           all of it, in one commit
    node cms/test.mjs                the checks, on copies: of this folder, and of the commit as it would be pushed

Then push. The "Website texts" workflow does the same after it, so SPINE never shows old words.

- **What you write wins.** Change a sentence in the source, and the new build says yours. SPINE's words for the old sentence are
  forgotten; the first command and the workflow's page on GitHub say which, as a warning.
- A new text needs nothing more than its Thai and its English, as always. SPINE then lists it by itself.
- One text says one thing. When the page's head says another name than the program, that name is locked in SPINE until it is put right.
- The room a text has to grow is counted from what a person wrote, never from SPINE's words.
- Pull before you build: SPINE may have published since.
- Commit everything together. The checks say so when a commit holds only a part of the website: a program without its list of words, a
  picture that is only on your computer.
- The workflow writes the list first and judges it after. If its last step, "Check", is red, SPINE already has your words, but
  something needs a look.
- Nobody's name goes into this repository with a publication. Who pressed Publish is kept in SPINE.

## The way back

Take the smallest one that does it.

**Words chosen in SPINE.** SPINE goes back to any earlier version itself (Website > Versions). Or type others over them there.

**No more changes from SPINE, and the website as it is today.** Have the website disconnected in SPINE. Look in `inbox/queue` on
the `cms-inbox` branch: what waits there will not be published any more. Then delete that branch, and
`.github/workflows/cms-refresh.yml` on `main`. Leave `cms/` where it is, and go on as above after every new build: SPINE's words
stand in `storefront.js` but not in the website's source, and only `extract.mjs` puts them over the next one. To do without it, first
write them into the source: `cms/words.json` lists them, `was` is the source's sentence and `now` is SPINE's.

**The website as it was on an earlier day**, whatever SPINE and new builds changed since. `git log` has the days. Everything after
that day goes, also what came with a new build (`git log <commit>..` lists it).

A day on which the editor was there already:

    git restore --source=<commit> --staged --worktree -- . ':!cms' ':!content' ':!.github'
    git restore --source=<commit> --staged --worktree -- cms/words.json
    node cms/extract.mjs --write

`storefront.js` and `cms/words.json` always go together: the one has SPINE's words, the other says which they are. The second line
brings the file of that day, or takes it away when that day had none. If it says "did not match any file", there is none on either
day, and that is fine. The revisions go on counting, so SPINE reads the older words as the newest ones, and goes on publishing.

Before the editor came in: first the way above, no more changes from SPINE. Then, with the last commit that has no `cms/` folder:

    git restore --source=<commit> --staged --worktree -- .

Then look at the pages, commit, and push. The website's source knows nothing of all this: put it back to the same day too, or the next
build brings everything again.

Not `git revert`: it works only while nothing was published and nothing was built since. After that it stops halfway, in conflicts,
because every revision writes the same lists.

## The files

| | |
|---|---|
| `kit/` | The same for every website: reading pages, checking words, publishing, proving, the preview. Knows nothing about this one. |
| `site.mjs` | This website's part: where each text is kept, what is locked and why, which photographs may be replaced. |
| `spine-preview.js` | What the preview needs to know about this website. |
| `extract.mjs`, `build.mjs`, `test.mjs` | The three commands. They need Node 24 and nothing installed. |
| `cms-inbox/` | What the `cms-inbox` branch holds. Copy it there once. |
| `registry.json` | Written by `extract.mjs`: every text, where it is, whether it may change. It is public: nothing private belongs in a label or a reason. |

## Another website

Copy `kit/`, the three commands, `cms-inbox/` and `.github/workflows/cms-refresh.yml` as they are. Both workflows are for a website
that GitHub Pages serves straight from `main`; one with a build of its own (`pages.yml`) needs that started instead. Write its
`site.mjs`:

- `schema`, `forbid`, and `url`: the address a visitor uses, with a slash at the end
- `files(root)`: its pages. `build(root)`: how its pages are made (nothing to do for hand-made pages).
- `read(root)`: `{ pages, files, source, fields, content, facts }`, every text as it is on the pages now. With `kit/overlay.mjs`
  also `places` and `own` (see there); `maxLen` is counted from `own`.
- `write(root, words, pictures, was)`: put new words into its own files and make the pages again. `was`: what `read` gave before.
- `tidy(root)`: after a change by hand, let SPINE's words follow or go (`tidyWords` in `kit/overlay.mjs`).
- `shape(root, file, source)`: a page with its words taken out (`kit/shape.mjs` does most of it).
- `pictureProblem(root, key, value)`: `kit/pictures.mjs` does it for photographs of one size.

Then `testSite(root, site)` and `testOverlay()` run every check on a copy: each text changed, read back and put back byte for byte. A
website whose texts carry keys (`data-i18n`) with the other language in a list can use `kit/keyed.mjs` for nearly all of
it. The preview needs a `spine-preview.js` and the one-line loader in each page's head.
