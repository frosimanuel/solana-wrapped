# Vision log — cube's inputs

Highest authority in this repo. Append-only, dated, as close to verbatim as useful. The orchestrator writes
here in the same turn cube says something. If a plan, a doc or code disagrees with this file, this file wins.

## Synthesis (kept current)

- **Product.** A Wrapped-style year in review for a Solana wallet. The differentiator is the long tail:
  counterfactuals, token graveyard with real death dates, real percentile with the method shown,
  punchlines over stats, share card with OG image, optional cNFT mint. Don't pitch "first Wrapped"
  (Soken exists); pitch depth on CoinGecko data and polish.
- **Data: use both CoinGecko and Helius** to build the most complete version, and ship an analysis of
  why both were needed. cube expects that analysis to be valuable to the CoinGecko API team and to earn
  points. CoinGecko stays core (hackathon rule).
- **Working model.** This session (Fable) is the main orchestrator. It decides which agents to spawn,
  briefs them, answers their questions, reviews their output, keeps its own context lean. Knowledge
  hierarchy: cube's inputs → orchestrator outputs → subagent outputs.
- **Working model (from Dec 2, 02:05 UTC).** Orchestration handed from the Fable session to an Opus orchestrator
  with Sonnet workers (D-028). It executes from `.claude/handoffs/2026-12-02-orchestrator-handoff.md`,
  `docs/plans/next-lanes.md` and `docs/research/state-review.md`; the knowledge hierarchy is unchanged.
- **Process.** GitHub creation: a subagent, when cube asks. `plan-ceo-review`: a subagent, with the
  orchestrator answering all the reviewer's questions and reviewing the plan for it. Keep tracking files
  for everything cube inputs.
- **Infra.** An AWS dev server is available for long-running tasks so the MacBook isn't tied up. Only for
  reviewed plans; comes later.
- **Quality bar.** "As fast and as much quality as possible." Build multi-agentically without worrying
  about the number of agents.
- **Go (Dec 1).** Helius key is in `.env`. cube's go: build, probe Helius, compare both APIs on the
  same wallets, and run everything in the plan in parallel. Not a go for AWS (still D-005).
- **Full force (Dec 1, late).** Everything that can run in parallel, runs in parallel: reviews, tests,
  probes, specs, content. Not a go for GitHub creation or AWS (both still wait for an explicit ask).

## Raw log

### 2026-12-01 — pre-repo scratchpad session → `CONTEXT.md`
Research on the hackathon, the idea, data feasibility, competition, effort and odds. Preserved verbatim
in `CONTEXT.md`. Decision at the time: probe the unknowns with the key and 3 real wallets, then lock
CoinGecko-only vs Helius fallback.

### 2026-12-01 — repo init
> vamos a inicializar todo acá como repo proyecto todo, deberias tener todo lo necesario seteado sino
> buscalo de proyectos mas generales acá como el de gary old code

Reading: initialize this folder as the project repo, reuse the setup conventions from `~/casa/gary`
and `~/casa/gary/old_code` (Claude agents, rules, settings, gitignore, CI shape) where they fit.

### 2026-12-01 — orchestration brief
> this is gonna be the main orchestrator, which is running fable, you decide the new agents you use to
> achieve everything that's needed on this project, but save up your own context, you spawn agents and
> reply to them about how to continue

> when i ask you to create a github for this, use a subagent it's straightforward, when i ask you to make
> a plan-ceo-review, use a subagent but YOU reply all the questions and review the plan for him

> get everything ready to start and start populating this folders claude.md and everything so we achieve
> the project as fast and as much quality as possible, don't forget to build some files when necessary for
> taking track of all the things that i'm inputting, everything that i give to you is my vision and it's
> the higher piece of knowledge, then your output, and then all the subagents outputs, you build really
> multiagentically so you don't care about spawning multiple agents.

> you can use the AWS dev server for spawning long running tasks so you don't eat all this macbook file
> with development work, but that's only for reviewed plans and will come later

> we have an helius api key also so if we can do the most complete one with both of them, and also have
> an analysis of why we had to use both, i think that's gonna be good for the coingecko api team and can
> earn up more points

### 2026-12-01 — go: build, probe Helius, compare, everything in parallel

> the key is there, start building and comparing and going with everything

Context: `HELIUS_API_KEY` is now in `.env` (verified by length only, never printed). Orchestrator reading:
start the Helius probe and the CoinGecko-vs-Helius comparison, start scaffolding the app, run the plan
reviews, all in parallel. AWS stays gated on reviewed plans (D-005).

### 2026-12-01 — full force

> run the plan ceo in parallel, the tests, everythig, lets go full force

Context: plan-ceo-review, scaffold (with its test gates) and the Helius probe were already running in
parallel. Orchestrator reading: widen the fan-out to every lane that has no file conflict with the running
ones (second CoinGecko probe for the standard endpoints, metric specs with worked examples, punchline and
slide copy, slide design spec). Implementation lanes per module follow the moment the scaffold lands.

## 2026-12-01 (late evening) · Finish map + AWS swarm
cube, mid-turn after the eng review cleared: "map everything that we need for this to be finished, from db
to frontend, to design, to demo video, to every little part, make the plan for EVERYTHING and go full
force with a swarm of agents in the aws". Read as: (1) a complete finish map covering every workstream to
submission (data layer, backend, frontend, design, infra, testing, docs, demo video, submission form),
(2) parallel workers on the AWS dev server, unlocked by the CEO + ENG cleared plan (D-005).

### 2026-12-01 — GitHub repo

> create the github repo, public, personal account

Context: answers the "GitHub: personal account or org? Public from day one?" question in STATUS. Orchestrator
reading: one public repo named `solana-wrapped` on the personal `gh` account, created by a subagent after a
full-history secret scan, `main` pushed as is, no GitHub Actions workflows (minutes cost money). Public from the
first push means the whole history is public, so the scan runs before `gh repo create`, never after.

### 2026-12-01 — keep going deep

> segui avanzando a fondo con todo lo que falta
> cuantos subagentes tenes trabajando?

Context: no agent was running (the GitHub one had reported). Orchestrator reading: launch the next finish-map
wave in parallel, every lane that has no file conflict with another: live smoke on two real wallets and the demo
bake, the Vercel + Upstash skeleton deploy (Hobby and free tiers only), the sampler day-3 measurements (no full
run until the daily quota is known), the small follow-ups with the three numeric definitions (D-018), and the
README `TODO(verify)` markers. Still gated: the full sampler run, AWS (cube starts it), cNFT (Dec 10 go/no-go).

## 2026-12-02 (00:30 UTC) · Front-end method, think every screen, 10+ agents for the hour

### 2026-12-02 — the front-end method (parts are everyone's, the look is mine)

> para todo lo que es front, me gustaria que vayas por este estilo:
>
> for the parts (it fetches the component code from here):
> - ui.shadcn.com
> - beui.dev
> - rareui.com
>
> for the look (you pick 3 references here and describe them, the agent never sees them):
> - fontsinuse.com
> - are.na
> - siteinspire.com
>
> the style file is 5 lines each on how the 3 references handle space, type and contrast, plus a banned list:
> one typeface, one accent, no card grids, no hero with two buttons
>
> the prompt:
>
> "fetch button, input, card, nav and dialog from the libraries. read style.md. replace every default token
> (font, color, radius, shadow, spacing) with the values in it before placing anything. write the layout spec
> in words first, build second, screenshot third. then list 5 things in the screenshot a default shadcn page
> also has, fix each, repeat until the list is empty"
>
> it's VERY easy for agents to re-skin a component once they have the code and a rule to re-skin it against.
> the parts are everyone's, the look is mine
>
> the easiest way I found to get a unique UI out of the same libraries everyone else uses

Context: method for every front-end lane from now on. The orchestrator picks the three look references and
writes `docs/design/style.md` (5 lines each on space, type, contrast, plus the banned list); build agents read
the style file and fetch component code from the three part libraries, never the references. The build prompt
above is used verbatim, with the screenshot loop ("5 things a default shadcn page also has") as the exit gate.

### 2026-12-02 — think every part, every animation, every screen

> con tus subagentes, y que esté muy bien pensada cada parte, cada animacion, cada pantalla, tanto desde
> negocio, desde uiux, desde que es lo que es interesante mostrar, etc etc.

Context: before building, dedicated lanes think each screen through from three angles: business (what is
interesting to show, what gets screenshotted, what a consumer-track judge remembers), UX (flows, states, mobile,
accessibility) and motion (every animation specified, reduced-motion fallback). Specs first, build second.

### 2026-12-02 — ten agents minimum for the next hour

> Por la proxima hora no quiero que haya menos de 10 subagentes corriendo nunca, vamos a fondo con la ultima hora
> que nos queda del usage semanal, para quemarlo todo

Context: from 00:30 to about 01:30 UTC on Dec 2 the orchestrator keeps at least ten subagents running and refills
the pool as lanes finish; the weekly usage window closes after this hour and cube wants it spent on the project.

### 2026-12-02 (01:20 UTC) — everything that depends on cube goes in one doc

> todo lo que sea cosas que dependen de mi, dejalas en un doc, y desp las soluciono todas con menos usage cuando ya
> esté hecho todo al rededor de esa pieza

Context: `docs/WAITING-ON-CUBE.md` is the single list, grouped by the piece each item unblocks, each group with a
"ready when" note. The orchestrator never blocks on cube in session; it finishes everything around the piece and parks
the question there. `docs/STATUS.md › Waiting on cube` points at the file. cube resolves a group in one sitting.

### 2026-12-02 (01:27 UTC) — forty minutes left, everything in parallel

> okay quedan 40 minutos metele bien a fondo a todo en paralelo

Context: the weekly usage window closes around 02:10 UTC. The orchestrator refilled the pool to fifteen lanes aimed at
the judge review's ranked gaps (placeholder percentile on live baked reports, synthetic "Try the demo", retention copy)
and at the screens that follow the parts (share card, landing, accessibility), plus evidence lanes (CoinGecko-vs-Helius
coverage script, wallet scout, cost model, Earn submission draft).

### 2026-12-02 (about 01:50 UTC) — review everything, expand, push the line into every doc, hand off in 30 minutes

> tira otro a hacer review de todo lo hecho y todo lo que venimos haciendo y considera para donde mas expandir y seguir
> esa bajada de linea a todos los documentos. teniendo en cuenta que en 30 min esto se delega a otros agentes menos
> capaces, encargate de que todo esté lo mejor posible para esto

Context: one opus reviewer (`state-review`) audits the whole state, decides where to expand and leaves the direction in
`docs/research/state-review.md`, `docs/plans/next-lanes.md` (ready-to-paste briefs) and the finish map. The orchestrator
writes the handoff (`.claude/handoffs/2026-12-02-orchestrator-handoff.md`), D-023 to D-028 and the waiting doc, tells
every running lane to commit (partial work as `wip(<lane>):`) and pushes `main`. From about 02:15 UTC a new session
(Opus orchestrating, Sonnet workers) continues from those files (D-028).

### 2026-12-02 (about 02:05 UTC) — Opus orchestrates from here
> seguimos con opus acá ahora orquestando

Context: cube switched this same session to Opus (`claude-opus-5-5`) right after the handoff package landed (`b9dca3e`).
The session keeps the orchestrator role under D-028 and runs from the handoff file and `docs/plans/next-lanes.md`.
First finding on taking over: the Vercel build for `b9dca3e` failed on the 17 type errors in
`tests/lib/slides/view-model.test.ts` (`next build` typechecks every `*.ts` in the repo, tests included), so
production still serves `edd78a3`.

### 2026-12-02 (about 13:25 UTC) — Continue without waiting for the dates
> seguí con lo que falta sin esperar a las fechas

Context: everything left in `docs/STATUS.md` Next was scheduled by date (Dec 7 to Dec 14) after lanes 16 to 18 went live
at `7d2fc15`. cube asks to go on with it now. D-034 records how the calendar changes. It does not authorize the
outward-facing steps that stay cube's: submitting on Earn, uploading the video, posting on X, starting AWS.

### 2026-12-03 (about 15:10 UTC) — Can I try it now?
> y como sigue ya puedo probarlo?

Context: asked after both running lanes (11 `video-record`, 26 `finish-map-closeout`) died on a network outage on Dec 2
about 14:35 UTC, before producing anything. Production serves `51f0d91`. The answer points cube at the live app and the
checks only cube can do (phone, Phantom click, own wallet); the two lanes are resumed.

### 2026-12-03 (about 16:00 UTC) — It reads like slides; make it immersive. Two weak spots
> algunas cositas que veo que están flojas,
>
> [Image #1] esto no es svg.
> [Image #2] cuando se termina no tengo como volver a testear
> dale un repaso general a todo y me gustaría que realmente veas un spotify wrapped como es, lleno de animaciones
> intermedias y realmente una experiencia inmersiva, esto parece mas unas slides.
>
> https://www.fastcompany.com/91650768/spotify-wrapped-2026-inside-the-design

Translation: some things look weak. Image 1 (the footer: "Powered by" next to the CoinGecko API lockup on a cream plate
on an ink slide): "this is not SVG", it reads as a pasted bitmap. Image 2 (the last slide, "Your card", NEXT greyed
out): when it ends there is no way to go back and test again. Give everything a general pass. Really look at how the
music-streaming Wrapped is, full of in-between animations, a truly immersive experience; this looks more like slides.

Context: the screenshots are of production `51f0d91` (the 6tmb...eEJK wallet, 2 trades, $7.35). The current
`docs/design/motion.md` (Dec 1) chose instant cuts between slides and banned slide-over, cross-fade, zoom and any loop;
this input overrides that direction (D-038). The rule against writing "Spotify" in product copy and the README stays:
the reference is studied for its motion and pacing, not copied (no Spotify art, brand or layouts). The linked article
returns HTTP 403 to automated fetches; lane 28 looks for other sources.

### 2026-12-03 (about 16:15 UTC) — Take the article's pictures and videos and mimic more
> take all the pictures and videos from that link and try to really mimick more

Context: "that link" is the Fast Company article from the 16:00 entry. The article page returns HTTP 403 to scripted
fetches, has no Wayback copy, and the browser extension was not connected. Its full text and media list came from the
publisher's public co-design RSS feed. The 10 media items (3 stills, 7 animated clips served as mp4, about 1,200
frames) were downloaded from the publisher's image CDN into the session scratchpad for study only. They are never
committed, shipped or shown in the product. Read as: mimic the reference's experience closely (motion, timing,
transitions, pacing, story structure, interaction). The look stays cube's own (style.md), and no reference art, photos,
logos or brand is used. D-039 records this.

### 2026-12-03 (15:40 UTC) — Full force on the v2 lanes; the video waits for my visual sign-off
> bueno dale a pleno con todas esas lanes el video lo postponemos hasta que yo cierre el build visualmente al 100%

Translation: "ok, go full force with all those lanes; we postpone the video until I close the build visually at 100%."
Read as: run the v2 lanes (audit fixes, motion spec, build, screenshot loop, frame check) at full parallelism. The demo
video re-shoot waits until cube personally signs off the v2 build as visually complete. The captions-only cut from lane
11 stays a fallback only. D-041 records this. Clock note: the machine clock read 15:40 UTC at this entry. The two
earlier Dec 3 entries labelled 16:00 and 16:15 were estimates; their commits landed before 15:30 UTC.

### 2026-12-03 (17:15 UTC) — Keep going
> ok sigamos!

Translation: "ok, let's keep going!" Read as: a go-ahead after the status recap on the HEAD break. It changes no
decision. Continue: V2 commits, the orchestrator gates the HEAD export and pushes, then V7, then cube's visual sign-off.

### 2026-12-04 (14:18 UTC) — It does not look like Wrapped at all; three visual agents study it as a design object
> no le diste mucha atencion a lo que es realmente el spotify, en la estética, no se parece ni un poco, dedica 3 agentes
> visaules a investigar unicamente sobre el spotify wrapped como elemento de diseño UI UX creative etc etc, para luego
> generar algo que realmente esté a la altura mas allá de la info que podemos conseguir y etc etc

Translation: "You did not pay much attention to what the music-streaming Wrapped really is, aesthetically; it does not
look like it even a little. Put three visual agents on researching only that Wrapped as a design object (UI, UX,
creative and so on), and then generate something that is really up to its level, beyond the data we can get."

Read as: the v2 build copied the reference's motion and pacing but kept the flat newsweekly and spec-sheet look of
`docs/design/style.md` (D-039 said "the look stays cube's own"). This input overrides that part of D-039: the look itself
must now read as the Wrapped genre (color, type, shape, composition, texture, in-between animation, UI chrome), not only
its timing. "Beyond the data we can get" reads as: a screen's visual quality must not depend on how rich a wallet's data
is; a thin wallet still gets a full-strength screen. Unchanged: never write "Spotify" in product copy or the README; no
Spotify logo, typeface, artwork, photos or exact layouts are copied (the genre is studied, the expression is ours);
reference media stays in the scratchpad. The D-041 visual sign-off of `deb8651` is answered "not yet"; the video still
waits. D-046 records this.

### 2026-12-04 (16:10 UTC) — More movement in the backgrounds; generated images; the grain
> dale un poco mas de movimiento a los fondos genera las imagenes podes usar codex por acá adentro mismo para generalas
> con gpt image que quedan mejor para darle mas movimiento ese granulado que usa spotify creo que se ve muy lindo

Translation: "Give the backgrounds a bit more movement. Generate the images; you can use Codex right here to generate
them with gpt-image, they come out better, to give more movement. That grain the music-streaming Wrapped uses looks
very nice, I think."

Read as: the flat fields with a faint static grain are not enough. The Backdrop gets moving, grainy forms and a
stronger grain that moves. The source imagery is generated with gpt-image through the Codex CLI on this machine
(cube authorized that use). Unchanged: the field palette and its contrast pairs, reduced motion, the hold-to-pause,
no copied artwork from the reference, and "Spotify" never appears in prompts, copy or the README. D-051 records this.

### 2026-12-04 (16:15 UTC) — Use subagents to go faster
> usa subagentes para ir mas rapido

Translation: "Use subagents to go faster." Read as: launch Wave B and the backdrop lane now, in parallel.

### 2026-12-04 (16:35 UTC) — Not that green; raise the look and unify it
> ojo ese verde no me gusta mejora mas el nivel estético y unificá

Translation: "Careful, I don't like that green. Raise the aesthetic level further and unify it."

Read as: the mint field (`#14D9A0`, What if) goes. Lime as a full-screen field (card and End) goes too, since it is the
other green and cube did not say which one. Lime stays only as a small accent where it reads crisp (the comet on
ultraviolet), and the muddy olive ring on the night landing goes. "Unify" means one system across every screen: a
tighter palette, one type scale, one spacing rhythm, one shape language and the same chrome, so the screens read as
one piece and not as eight lanes. Unchanged: the Wrapped genre direction (D-046, D-047), the contrast pairs, attribution
on every data screen. D-052 records this.

### 2026-12-04 (16:40 UTC) — At least 10 screens, better storytelling, transitions; mine the data per wallet type
> and we should have at least 10 slides make a better story telling focus on transitions let's review the full process
> to see if we can get more out of the data to show as good wrapped as apossible for the different types of wallets

Read as: the deck grows from 7 screens to at least 10 for every wallet type, built as a story arc (a hook, a build,
a peak, an identity reveal, then the card) rather than a list of stats. Transitions between screens get first-class
design: each screen hands something to the next. The whole pipeline (what we fetch from CoinGecko and Helius, what we
compute, what we drop) is reviewed to find more honest beats, with per-archetype variants so a thin wallet, a heavy
memecoin trader, a holder and a wallet full of dead tokens each get a strong 10-screen story. Every number stays real
and sourced. D-053 records this.

### 2026-12-04 (16:50 UTC) — No SVG art; fully generated with Codex; loop until full slides; give me options
> this i like more but don't use any svg, do a full generated with codex as i said you can plan and generate any asset
> and review constantly with loops iterations until you have a the full slides and and give me multiple options

Said after reading the lane reports on the grainy backdrop textures and the kit shapes. Read as: the decorative art
(comet, rings, halves, tombstones, scribbles, blobs, dot grids, any illustration) stops being hand-drawn SVG and becomes
generated raster imagery made with gpt-image through the Codex CLI (cube's earlier authorization, D-051). Every asset
can be planned and generated. The work runs in review loops (generate, composite into the real screen, screenshot,
critique, regenerate) until whole screens exist, not single assets. cube wants several complete visual directions to
pick from, each shown as full slides. Unchanged: text stays live HTML type (Anton, Bricolage, Space Mono) so numbers
stay real and accessible; the CoinGecko logo stays the official SVG file, never redrawn or recolored; no green fields
(D-052); at least 10 screens (D-053); no brand or artist names in prompts. D-054 records this.

### 2026-12-04 (17:00 UTC) — The share poster is still SVG and low quality; look at a GitHub wrapped; research Solana's year
> [screenshot of the lime share poster with the flat blue comet] esto sigue siendo svg muy mala calidad,
>
> fijate tambien el wrapped de github por ejemplo.
> https://t.co/lpXZ3zNIqt
>
> busca cosas del año en solana siento que no estas teniendo en cuenta un montón de cosas de narrativas anuales que son
> super importantes de tener analizadas para esto

Translation: "This is still SVG, very poor quality. Also look at the GitHub wrapped, for example [link resolves to
git-wrapped.com, a third-party GitHub year-in-review]. Search for things about the year on Solana; I feel you are not
taking into account a lot of annual narratives that are super important to have analyzed for this."

Read as: the share poster and OG images (Satori, flat vector shapes) fall under D-054 too: their art becomes the same
generated raster art as the deck, at production quality. git-wrapped is a reference for how a developer-tool wrapped
tells a year (study the structure and devices, copy nothing). And the story must place each wallet inside Solana's
year: the year's narratives (which sectors, launches, cycles and events defined 2026 on Solana, with dates), and which
of them this wallet rode, missed or got burned by. CoinGecko categories are the natural join between a wallet's tokens
and those narratives. D-055 records this.

### 2026-12-04 (17:02 UTC) — The visual layer comes first
> pero bueno tambien la capa visual es lo primero

Translation: "But the visual layer is the first thing too."

Read as: the narrative research is welcome, but the visual layer has priority. Build order: generated art and the
option pick, the reskin of every screen with transitions, and the share images come before any new data beat.
Narrative beats join later and must not take a lane or a review slot from the visual work. D-056 records this.

### 2026-12-04 (~17:30 UTC) — Go back properly to the reference
> https://www.fastcompany.com/91650768/spotify-wrapped-2026-inside-the-design volvé bien a esta refe

Translation: "Go back properly to this reference."

Read as: the look we built drifted from the 2026 edition the article shows. That covers the flat bright color fields
(D-047, D-052) and the three option directions (riso, collage, soft 3D). The 2026 look in the article's stills and clips:
- A dark, warm near-black base under heavy film grain.
- A blurred iridescent glow at the screen edges (concentric arcs, edge bands, a glowing pill rim). It breathes, follows
  the finger and shifts its hues from story to story, while the middle of the screen stays dark and calm for the content.
- Wide, rounded, bold type: coral headlines, giant pastel numerals, small outlined tag chips and cream body text.
- Holographic foil card objects and rounded pill buttons.
- Continuous motion: nothing cuts, one ambient loop always runs, and the user sets the pace.

Our structure (layouts, type steps, chrome, the transition kernel, the deck and its beats) stays. The base layer and the
art change. D-059 records this.

### 2026-12-04 (~18:02 UTC) — These animations; use Google to generate everything, with a whole workflow
> https://images.fastcompany.com/image/upload/q_auto,c_fit,f_mp4/wp-cms-2/2026/12/g-2-91650768-spotify-wrapped.gif
>
> Podes ver ese gif? fijate ese tipo de animaciones quiero que tengamos usa google para generar todo lo necesario y
> todo un workflow para armarlo

("Can you see that gif? Look at that kind of animation, I want us to have it. Use Google to generate everything needed,
and a whole workflow to build it.")

Read as: the clip (8 s, the article's g-2) shows one glossy 3D object in a heat-map iridescent finish (hot pink, coral,
red, violet, blue rims) rising out of a blurred violet glow on the dark base. It grows, its lid lifts, it turns into a
second object (a heart box opens into cherries), the first object falls away and the second settles in a halo while the
glow pulls back to the screen edges. One object per screen, centred, with the headline above it and the body below.
"Use Google" means Google's generation models (Gemini image for stills, Veo for the motion), and it replaces Codex as
the generator. "A whole workflow" means a repeatable pipeline in the repo (prompts, generation, post-processing,
checks, the component that plays the clip), not one-off files. D-064 records this.

### 2026-12-04 (~18:36 UTC) — Why Gemini for video? Billing is already on for BET and production
> pero gemini para videos queres usar? por qué? igual está activado gemini para el billing si se usa en bet y en
> productivo

("So you want to use Gemini for video? Why? Anyway, Gemini billing is on, since it is used in BET and in production.")

Read as: a question, not a change of direction. D-064 stands (Google generates the motion objects). cube believes billing
is already active. Orchestrator check at 18:38 UTC: one call to `gemini-3.1-flash-lite-image` with the key exported in
this shell still returns 429 on the free-tier quotas (`GenerateRequestsPerDayPerProjectPerModel-FreeTier`). Billing is per
Google project, so this key most likely belongs to a project other than BET's billed one. The fix stays cube's
(WAITING-ON-CUBE, accounts group).

### 2026-12-04 (~18:47 UTC) — The comet: no SVG; everything animated like the reference, or sprites from Codex image
> the "commet" idk why you still using svg really i need all of that to be like spotify animations unless the svgs are
> generated by a sprite from codex image

Read as: every visual on a screen must be a generated, moving object like the 2026 reference clips. A shape that looks
drawn by code is not acceptable anywhere, including on the dev server cube reviews. The one exception cube allows: frames
generated with Codex's image model, played as a sprite. Codex is a generator again, next to Google (D-064). The comet
cube saw is a procedural placeholder raster (`ph-comet.webp`, labeled PLACEHOLDER), not SVG, but it reads as drawn and
that is the point: no real art exists yet (`GENERATED_IDS` is empty). D-068 records this.

### 2026-12-05 — Could we use Juice-1 (a design taste model)?
> hay chance de hacer esto?

(cube pasted the launch text: "Today we're introducing Juice-1, the first design taste model. … trained to reason and
work like a designer. On our benchmark, Juice consistently outperforms frontier models like Opus, Fable, Astra, and
Gemini 4.")

Read as: a question, not a change of direction. Orchestrator's reading of the public reports (Dec 4 launch by MagicPath):
a text brief goes in, one HTML page with its own generated photos comes out; paid API credits (one hands-on report saw
about US$0.64 to 2.21 per page), a research-preview app and an MCP plugin; the scoring judge is not offered; the benchmark
is self-run and not reproduced. It does not make moving generated objects, so it does not replace D-064/D-068's
generators. Possible use: a capped second opinion on layout and type for a few screens. Needs cube's account, credits
and key (WAITING-ON-CUBE, optional).

### 2026-12-09 — Finish it: jitter, many wallets, the story (relayed through the Orca coordinator)
cube wants the project finished, with pace. In order: (1) the jitter cube sees on screen (things shaking or jumping between
frames or slides), reproduced at phone and desktop width with reduced motion on and off, fixed at the cause, with a test
that guards it; (2) many read-only reviewers using the app like real people on at least 20 public wallets of different
kinds (whales, memecoin traders, NFT collectors, DeFi/LP users, stakers, airdrop farmers, bots, new or empty wallets,
failed-only wallets, old dormant wallets, a program address, an invalid address, the four samples); (3) a narrative pass on
the story arc per wallet type using their notes, within the honesty rules; (4) anything else buildable without cube.
Read-only on chain, no keys, modest paid API use. The three accounts items (codex login, billed Google key, Juice-1) stay
with cube.

### 2026-12-09 — Art via OpenAI, old cache keys, Vercel plan (relayed through the Orca coordinator)
cube: make the art with OpenAI (Codex), not Gemini, even though Gemini billing should be on. Delete the old Upstash cache
keys `helius:txs:v1:*` (only that pattern) using cube's Vercel account as always. Vercel stays on cube's account as it is,
no Pro. The Codex sign-in and Gemini billing items are superseded by "art via OpenAI".

### 2026-12-09 — Critic and improver loop (relayed through the Orca coordinator)
cube, verbatim: "multiple rounds to make it look amazing overall and enter a loop where you have an improver and a
critique to make the best product possible."

### 2026-12-14 — Motion pass for the wallet-to-deck flow (relayed in Orca)

"The static UI is dead." Prioritize the landing and Surprise me reveal, then the address-to-deck handoff,
a deck fact that earns emphasis, and the share poster. Use motion to communicate a change or a result.
Keep input responsive and figures immediately readable, respect reduced motion, and measure at 375×812
and 1280×800. Stack the work on PR #3. The deck's facts and reporting windows are fixed.

### 2026-12-15 — Positioning kicker kept (relayed by the wave-2 captain)
cube keeps "Not another 2026 Wrapped" as the positioning. It stays as the title or kicker above the landing's line
"Find the sale that cost you the most." Texts (README first screen, Earn description, repo description) lead with the
finding, with the "Not another" line kept as title or kicker.
