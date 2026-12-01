# Recording plan

Status: draft v1, 2026-12-01. Recording and edit day: Dec 12 or 13 2026 (plan milestone days 11 and 12).
Dec 14 2026 is the buffer day for a re-record. Submission by about 12:00 UTC on Dec 15 2026 at the latest.

## Tools (macOS)
- Screen capture: QuickTime Player (File > New Screen Recording) is the zero-setup option. OBS Studio (free, obsproject.com) gives a fixed 1920x1080 canvas, 60 fps and separate audio tracks. Pick OBS if a clean 1080p canvas matters; pick QuickTime if setup time is tight.
- Mobile frame: Chrome DevTools device toolbar at 375x812, "Mobile" mode, throttling off. Not the real phone.
- Cursor highlight: macOS Settings > Accessibility > Display > Pointer: enlarge the pointer. Or use the free app "Mouseposé" (paid, trial) or OBS cursor options. Default: enlarged system pointer.
- Voiceover: QuickTime audio recording or Audacity (free), built-in MacBook mic is fine.
- Editor: iMovie (free) or DaVinci Resolve (free). Pick one you already know. Not verified which cube prefers.
- Captions: burn in with DaVinci Resolve (free) subtitle track, or CapCut desktop (free tier). Name one: DaVinci Resolve. Auto-captions are an alternative and must be proofread. Captions are short, ten words at most, matching the "On-screen caption" column in `video-script.md`.

## Resolution and frame rate
1920x1080, 30 fps (60 fps adds nothing for UI demos and doubles file size). Record at 1920x1080 at scale 1x. Retina capture to 1080p: set display scaled to "1920x1080" before recording, then restore.

## Browser preparation
1. New Chrome profile (Profile menu > Add), no extensions, no sync, no bookmarks bar (Cmd+Shift+B off).
2. Dark mode: macOS appearance Dark and Chrome theme default. The app is dark-first (`#0B0B14`).
3. Zoom 125% on desktop for legibility at 1080p. Check the footer line is still readable.
4. Window 1920x1080 with the toolbar visible only in the DevTools mobile shots. Hide the macOS Dock and menu bar (Settings > Desktop & Dock auto-hide).
5. Turn on Do Not Disturb. Close Slack, Mail, Messages. Disable notifications.
6. Open DevTools only for the mobile shot, then close it. Console must be empty before recording.
7. Wallet extension: a test wallet with no real funds, unlocked, popup tested once.

## Takes (record in this order)
1. Shots 3 to 8 as one continuous run on wallet A (live site).
2. Shot 1 (hook) from the same report, slide 6.
3. Shot 2 landing and shot 9 mobile connect.
4. Shot 10 drawer and shot 11 README.
5. Optional wallet B empty-state insert.
6. Voiceover, one take per script row, three attempts each, keep the best.
Do a full dry run first (no recording) to check timing against `video-script.md`.

## Voiceover
- Record after the screen takes, listening to the playback. Easier to match words to the picture.
- Quiet room, soft furnishings, door closed, fridge and fan off. Mic 15 to 20 cm away, pop filter or a sock over the mic if no filter. Record 10 s of silence for noise reduction.
- Read slowly, conversational, smile. About 2.4 words per second. Do not read the placeholders; read the real numbers.
- Peak around -6 dB, final loudness about -16 LUFS (YouTube normalizes anyway).

## Music (royalty-free, check licence on the day)
- YouTube Audio Library (free, in YouTube Studio): no attribution on many tracks, some require credit. Read the label per track.
- Pixabay Music: Pixabay Content Licence, free for commercial use, no attribution required. Licence terms were not re-verified here.
- Free Music Archive / Incompetech (Kevin MacLeod): CC BY, attribution required. Put credit in the description.
Keep the track at -22 to -26 dB under the voice. Save the licence page URL for the submission notes.

## Export
MP4, H.264, 1920x1080, 30 fps, 12 Mbps video, AAC 192 kbps stereo, 48 kHz. Target under 150 MB. Check the final duration is under 2:55 in QuickTime, not in the editor.

## Hosting
- YouTube unlisted: easiest to embed and play for judges, no login needed. Recommended default.
- Loom: simple, works without an account for viewers, but quality and length rules vary.
- Direct file link (Drive, Dropbox): works but may not stream.
- What Superteam Earn accepts: UNVERIFIED. Forms usually take a URL, not a file upload. Check the actual submission form on Dec 11 2026, and confirm the video link format and whether unlisted links are accepted. Put the video link in the README too.

## Time budget (about 4 hours)
| Block | Time |
|---|---|
| Pre-flight checklist (`shot-checklist.md`), browser prep, dry run | 0:40 |
| Screen takes | 0:45 |
| Voiceover | 0:30 |
| Edit: cut, speed ramps, graphics, end card | 1:00 |
| Captions and music, proofread | 0:25 |
| Export, review the whole video once, upload, check link | 0:30 |
| Slack for one re-take | 0:10 |
Total 4:00. If the clock passes 4:30, stop polishing and export what exists. Dec 14 is the buffer.

## Fallback if the live site is down
1. Run locally: `pnpm dev` with `.env` set, or use `?demo=1` on a local build with no keys.
2. Use baked reports (`pnpm demo:bake`, committed JSON, load instantly). They are real API data, never hand-edited. [PENDING: fixtures]
3. Say nothing different in the voiceover. The shots look the same, except the URL bar shows localhost: crop the browser chrome or keep the address bar out of frame.
4. Shot 3 (live loading) uses a screen recording of an earlier real run if the live run is not possible. Do not fake a loading screen.
5. If the live URL is down for the end card, re-check Vercel on Dec 14 and re-record only shot 12.
