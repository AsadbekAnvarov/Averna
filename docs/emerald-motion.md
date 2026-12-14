# Averna Emerald Motion

The forest-green palette stays the default. Motion serves three jobs: confirm activation, point to evidence after an answer, and show what changed when navigating. Decorative motion on the homepage is finite. Important text, controls, and feedback must be usable before an effect finishes.

## Visual references

- [Gradient Button Interaction, Jin Yong](https://dribbble.com/shots/22994253-Gradient-Button-Interaction): a restrained gradient accent can separate the primary action from plain controls.
- [Hover and Click Button Animation, Anna](https://dribbble.com/shots/25269711-Hover-and-Click-Button-Animation): distinguish the desktop hover affordance from the shorter response to an actual press.
- [Kumo, Kris Anfalova](https://dribbble.com/shots/26971799-Kumo-Interactive-Matcha-Tea-Landing-Page-UI-UX): use motion and colour to direct attention to the current piece of content. For Averna this is the next action and the passage that explains a choice, not a continuous background effect.

These are references, not asset sources. Do not load their media, scripts, or fonts in Averna.

## Review checklist

- Homepage: on desktop, hover and focus the primary action; click to go to the trial form without submitting. Try both a wrong and right answer in the warm-up, then open the three-question diagnostic.
- Phone: at 320–390 CSS pixels, tap rather than hover; check the hit areas, no horizontal overflow, and that the warm-up feedback still appears.
- Application: sign in to the isolated QA environment as a synthetic student, teacher, and admin. Switch tabs and open menus with a keyboard as well as a pointer. Exam question controls, timers, and text entry must work without waiting for any animation.
- Comfort: check light and dark modes, system reduced motion, the lightweight graphics tier, and Focus Mode where available. Colour alone must not be the only indication of an answer or status.
- Desktop distribution: installed PWA and the Electron app's hosted content render the production site after its own release. The native Electron title bar and student panel are bundled separately in [averna-desktop](https://github.com/AsadbekAnvarov/averna-desktop). Test native UI in a separate local profile or renderer fixture; never switch an existing installed application to an unapproved Preview.
