# Owner terms and embedding: permissions review (Phase 5, 2026-12-29)

**Scope:** every published camera's owner description, as read from YouTube on 2026-12-14 to 2026-12-16 (614 cameras) and on 2026-12-29 (the 174 not scanned before). The machine-readable result is `docs/cameras/permissions-audit.csv` (`npm run classify:inventory`).

This is AI-assisted research, not legal advice. Where a restriction's meaning for embedding is unclear, the decision is the owner's (you), and the options are listed below.

## How a GlobeLiveCams page uses a stream

- It shows the **owner's own YouTube player** (`youtube-nocookie.com/embed/…`), only when the owner has left embedding switched on in YouTube.
- Nothing is downloaded, recorded, re-hosted, re-streamed or re-uploaded. The preview image comes from YouTube's servers.
- The owner is named and linked on the page ("Source: … on YouTube"), next to the player.
- YouTube's Terms of Service let anyone show a video through YouTube's embeddable player when the owner allows embedding. **That is not proof of every right.** It covers showing the owner's player. It does not settle whether an owner's own stated terms object to a particular site, or whether ads may be shown beside the stream.

## Kinds of restriction found

| Kind | What it restricts | Effect on an ordinary embed | Cameras | Decision now |
|---|---|---|---|---|
| None found | — | none | 762 | Embedded. Eligible for ads after human review. |
| Re-upload or repost only ("unauthorised re-uploads will be removed", "cannot be reposted on YouTube") | Copying the video into another upload | None: an embed is not a re-upload | 2 (Seoul Banpo Bridge, Tokyo Bay Rainbow Bridge) | Embedded, classed as no reuse ban for embedding |
| Copyright, music-licence or chat-rule notices only | Nothing about reuse | None | 13 (e.g. HK360VR, Kyoto City congestion cameras, Railcam UK chat rules) | Embedded |
| Conditions this site meets ("reuse permitted if the copyright holder is credited") | Reuse without credit | None: we credit the holder | 1 (Tokyo Station Marunouchi, the Otemachi-Marunouchi-Yurakucho council) | Embedded; `conditions-met` |
| Broadcast footage only ("TV programmes wanting to use the footage, see our application page") | Use as material in TV programmes | None | 1 (Kenroku-en, Ishikawa Prefecture) | Embedded; `broadcast-only` |
| "Duplication and distribution of this video is prohibited without permission" | Copying and redistributing the video | **Unclear.** An embed neither copies nor re-hosts, and the owner left embedding on; "distribution" could be read to include showing the stream on another site. | 22 (Weather Sicily 9, Umbria Webcam 9, The Real Samui Webcam 3, Live Cam Italia 1) | Still embedded, with attribution. **Excluded from ads.** Your decision is needed: see question 1. |
| "Unauthorised use of the video is prohibited" or "use … not allowed without written permission" | Any use without permission | **Cannot safely be resolved without the owner.** "Use" is broader than copying. | 2 (Fujikawaguchiko Oishi Park, KTV; Venice Beach, Venice V Hotel, Teleport.camera) | **Embed on hold** (`embedHold`): the page shows the preview and a "Watch on YouTube" link, with the wording "We show this stream on YouTube only while we confirm the owner's terms". No player. Excluded from ads. |

Nothing here bypasses a restriction. Where the owner switched embedding off on YouTube (4 cameras), the page has always linked to YouTube only.

## Open questions for your approval

1. **The 22 "duplication and distribution" cameras.** Options:
   - (a) keep embedding with attribution and no ads (current);
   - (b) put them on hold like KTV until each owner replies;
   - (c) email the four owners (Weather Sicily, Umbria Webcam, The Real Samui Webcam, Live Cam Italia) asking for permission to embed with attribution, and whether ads beside the player are acceptable.

   **Recommendation:** (c), keeping (a) meanwhile. The wording targets copying. Nothing is sent without your approval, and you would send it from your own mailbox.
2. **KTV and Venice V Hotel.** Contact each owner, or keep the hold? While on hold the pages remain, but have no player.
   - KTV is verified and indexable.
   - Venice V Hotel is indexable and has Search Console history; see `docs/seo/33-phase-5-release-preparation.md` §3 for the proposal to withdraw it from search.
3. **Ads next to any stream.** No owner has been asked whether ads beside its player are acceptable. YouTube's own embed terms do not forbid it. Your policy decision is needed before any ads run.
4. **Operator consent** has not been requested for any of the 788 cameras. It is recorded as unknown, not as granted.

## How to change a decision

- **Put a camera on hold:** add `"embedHold": "YYYY-MM-DD: reason"` to it in `src/data/cameras.json` and run `npm run build`. Remove the field to lift the hold.
- **Lift a hold after an owner's permission:** record the permission (date, who, the exact wording) in the camera's `notes`, remove `embedHold`, and add a line such as "Owner permission to embed received YYYY-MM-DD", so `usageTerms` can be updated.

The build enforces the format of `embedHold`. Its tests check that a held page has no player and does not attribute the hold to the owner, and that held or restricted cameras are never ad-eligible.
