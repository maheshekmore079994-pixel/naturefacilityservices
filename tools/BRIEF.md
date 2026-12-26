# Shared brief for the Nature Facility Services concept prototypes

You are building ONE of three independent concept prototypes for naturefacilityservices.com, a bird-netting, balcony-safety-net and pest-control company in Mumbai (sister brand of Nature Pest Services, same owner). The owner will compare the three and pick one. Creative quality is the priority at this stage. The ambition is award-winning creative-studio work (Lusion, Active Theory, Immersive Garden, Locomotive), used as inspiration, never copied.

## Where things live
- Project root: `F:/Mahesh/pestservices/sites/nfs-concepts/` (served at http://127.0.0.1:8790/ by a server that is already running; do not start another on that port).
- Your concept folder: `F:/Mahesh/pestservices/sites/nfs-concepts/<letter>/` with `index.html`, `style.css`, `main.js` (ES modules and extra files are fine). Only write inside your own folder. Never touch `../naturefacilityservices/` (the live site source) or the other concept folders.
- Verified content: `../shared/data.js` (ES module: site, groups, services[28], steps[4], stats, testimonials, faqs, zones[5], locations[80]). Use it; do not invent numbers, certifications, ratings or safety claims. Phones, WhatsApp and email in `site` are the conversion paths and must appear in your prototype.
- Images: `../shared/img/photos/*.webp` (8 stock photos: apartment, bedroom, construction-nets, glass-facade, house, mumbai-gateway, mumbai-sealink, tower). `../shared/img/work/*.webp` (14 real job photos, portrait 1080x1350: 1,5,7,9,12,15,20,24,30,32,36,41,44,48). `../shared/img/clients/*.jpg` (6 client logos). `../shared/img/brand-nature-logo.jpg` (official logo, keep it).
- IMPORTANT: the real job photos carry a semi-transparent "Nature Pest Services" watermark. Use them small, cropped, tinted, behind effects or in a reel, not as a full-bleed hero. Use the stock photos for large imagery.
- Playwright inspection tool: `node --max-old-space-size=512 tools/shoot.mjs http://127.0.0.1:8790/<letter>/ shots/<letter>-desk --scrolls=0,900,1800,2700` (add `--mobile`, `--reduced`, `--nowebgl`). Run it from the project root. It prints weight, console errors, WebGL state, horizontal-overflow check and writes PNG screenshots you must look at with the Read tool. Frame timings it prints are from software rendering and are not meaningful. Run ONE browser at a time and let it finish: this machine has about 2 GB RAM free and the owner is running other work.

## Libraries allowed (CDN only, no bundler)
- Three.js 0.170 as ES module from jsdelivr: `https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js` with an import map (`"three"` and `"three/addons/"` → `https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/`).
- GSAP 3.12.5 from cdnjs (core, ScrollTrigger allowed ONLY for scrub/toggle, never pin, never scroll hijack).
- Google Fonts. Pick typefaces deliberately for the concept; do not default to Inter, Roboto, Playfair, Space Grotesk or DM Sans. Bricolage Grotesque and Manrope are the current site's fonts: avoid them so the concept feels new.
- No React, no build step, no other libraries.

## Hard rules
1. Native scrolling only. No pinning, no smooth-scroll libraries, no wheel capture. Scroll-driven progress is fine when the page keeps scrolling normally. The owner rejected a previous version because the scroll "got stuck".
2. Desktop (1440x900) and mobile (390x844) both must look finished. No horizontal overflow. Touch: a drag or tap in the hero must not block vertical scrolling (use `touch-action: pan-y` and horizontal-only gesture handling).
3. Fallbacks: if WebGL is unavailable, show a designed static or CSS/SVG/Canvas2D alternative, not a blank box. If `prefers-reduced-motion: reduce`, disable autonomous motion and parallax, keep the content fully readable, and keep user-triggered state changes (click to open) working.
4. Every effect must mean something for the business (nets, birds, buildings, measurements, the four-step process, service areas). No random floating shapes, no particle snow, no gradient blobs, no glassmorphism, no card grids with identical rounded cards.
5. Keep simulations illustrative. Captions may say "illustrative" where a demo could be read as an engineering claim. Do not state load ratings or safety guarantees that are not in data.js.
6. Real HTML text for headlines and service names (SEO and accessibility). Canvas and WebGL are visual layers, not the only copy of the content. Visible keyboard focus. Semantic headings. `<html lang="en">`.
7. Include a small fixed "Concepts" link to `../index.html` (top-left or top-right) so the owner can return to the comparison page.
8. Performance: keep your own JS under 60 KB uncompressed excluding libraries, images lazy-loaded below the fold, no video. Start rendering within the first second on a laptop.

## Required content on the page (a hero plus two or three meaningful interactive sections, then a compact contact footer)
- Hero: the signature interactive moment of your concept, with a real headline and one primary CTA (Call / WhatsApp / Free survey).
- Netting focus: bird netting, balcony safety nets, mosquito netting, invisible grill, bird spikes, duct netting are the lead services (group "netting" and "safety" in data.js).
- Other services present but secondary: the 14 pest-control services and 3 facility services (groups "pest" and "facility").
- Service areas: the five zones and a sense of the 80 localities.
- Process: the four steps (survey, quotation, installation, service report).
- Footer: phones, WhatsApp link (`https://wa.me/<whatsapp>`), email, head office, hours, logo, "Nature Facility Services is the netting and facility arm of Nature Pest Services".

## Design process (mandatory)
1. Read the frontend-design skill first: `C:/Users/admin/.claude/plugins/cache/claude-plugins-official/frontend-design/1.1.1/skills/frontend-design/SKILL.md`. Then read the skill files relevant to your concept under `C:/Users/admin/.claude/plugins/cache/motionstack/core-3d-animation/1.0.0/` (threejs-webgl, gsap-scrolltrigger).
2. Write a 15-line design plan at the top of your `style.css` as a comment: palette (4-6 hex), typefaces and roles, layout idea, the one memorable element, what you deliberately avoided.
3. Build. Then run the Playwright tool for desktop, mobile, `--reduced` and `--nowebgl`, LOOK at every screenshot with the Read tool, and fix what is wrong. Do at least two fix rounds. Zero console errors at the end.
4. Report back (under 400 words): what the hero does, each interactive section and how to trigger it, fallbacks, fonts and palette, the screenshot paths you checked, known issues. Do not paste code in the report.
