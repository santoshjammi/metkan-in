# Internal operations — MITT website

**Not for publication.** Compliance flags, security posture, deployment mechanics and the unresolved owner decisions. Every document here is about *this* site; nothing here belongs to the worker registry application, and nothing here may be linked from a public page.

These moved out of the project root on 2026-12-10. The root is a workspace folder, not a project, and documents that describe this site belong in this repository.

| Document | What it answers |
|---|---|
| `LAUNCH-CHECKLIST.md` | Every item MITT must approve before the site is publicly reachable, with blockers marked |
| `FACTS-FROM-FLYER.md` | The fact register: which claims are publishable, with their exact source line and label (fact / attributed / compliance) |
| `FLYER-INTEGRATION.md` | How the flyer's facts, photographs and brochure became site content |
| `MEDIA-INVENTORY.md` | Which images are genuine, which are still placeholders, and the resolution rules that must not be broken |
| `EVIDENCE-INTAKE.md` | The route from "no proof published" to permissioned proof, without publishing anything first |
| `LEGAL-REVIEW-BRIEF.md` | The brief prepared for a lawyer covering `/privacy` and `/terms` |
| `SECURITY.md` | Threat model and controls for the two write endpoints |
| `ACE-AUDIT.md` | The SEO / AEO / EEAT standard and what the audit tool measures |
| `DEPLOY-SHARED-HOSTING.md` | The live deployment path: static export + PHP on Hostinger |
| `DEPLOYMENT.md` | The Node-server option — **not used today**, kept for the day it is |
| `HANDOVER.md` | What an owner or successor needs to run and edit the site |

## Two rules that apply to everything here

1. **No claim is published because it is here.** A figure needs a row in `FACTS-FROM-FLYER.md` with its source and its label. "Attributed" means it is presented as MITT's own statement, never as an independent measurement.
2. **A blocker is not a warning.** `LAUNCH-CHECKLIST.md` marks items that must be resolved or explicitly waived in writing. If one is still open, the site is not launchable, however good it looks.
