# Averna Learning v2

This branch extends the prior Averna usability preview. Do not promote this branch to the public production domain until the release scope has been confirmed separately. The work did not add or change access for parents.

## Visitor journey

1. **Public diagnostic:** visit /try in Uzbek, Russian, or English, complete three Reading questions, and receive an item-by-item explanation. It does not predict an IELTS band or record visitor responses.
2. **Teaching showcase:** /try#correction has a 30-second, keyboard-operable Writing demonstration and a static text option. The example is explicitly Averna demo material, not a recording by a named teacher. A real teacher profile/video needs approved source media.
3. **Group preferences:** the trial form accepts the desired level and availability. Only groups the centre has expressly approved for public display may appear. If matching groups are unavailable or unconfigured, request that schedule instead of claiming an available place.
4. **Confirmed trial pass:** only a confirmed trial may have a pass. The admission administrator shares the link explicitly. A request is not a booking, and no automatic message is sent. The pass has a map and calendar export.

## Student and teacher workflows

- Use Correction Studio for delayed transfer after a saved Writing correction. Supported patterns have new prompts; unsupported ones stay available for recall and are not marked mastered.
- Speaking recording review can seek using retained real word timings where they exist. Legacy recordings still play; timestamps are not fabricated. Short self-re-recordings for comparison stay on the device.
- Listening Decoder and Reading Proof appear in the appropriate submitted practice reviews, not the live exam. Media and evidence checks are grounded in the available source data and do not change exam marks.
- Writing result comparisons use the existing verified AI evaluation and teacher review, if both qualify. Scores/explanations are never invented. Before/after uses comparable prior results from the same learner and task type.
- A completed Mock result links to a 12-minute Rematch. New example types follow the actual result where detailed evidence is available; any mixed practice is explicitly labeled. Brief Listening practice may use a local English browser voice; a transcript is available as a text fallback.
- /study/next offers 5-, 15- and 30-minute versions of the same practice focus, instead of counting timer completion as progress.
- Teacher dashboard → Insights shows up to three patterns found among at least three different students in each assigned group. Counts use a 28-day, bounded sample, and the example text is authored teaching material, not student work.
- Anchored teacher voice feedback is opt-in. Keep it off until the separate private storage and retention procedure has been tested. Existing assessments and grades are not automatically edited.
- Writing distinguishes device drafts, account drafts where enabled, and a confirmed server submission. Existing rollout gates stay unchanged.

## Quality gates

- Exercise and intake tests use synthetic records, not existing learner accounts or actual messages.
- Perform a mobile browser pass on /try and the trial preferences with no form submission to production.
- Test signed-in flows on isolated data, including account-switch isolation and authorization boundaries.
- Do not configure real public groups, attach teacher media, apply the optional voice-note migration, enable the voice-note flag, or promote a production release from this branch without independently verifying those prerequisites.
