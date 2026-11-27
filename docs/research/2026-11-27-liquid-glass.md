# Liquid glass for the portfolio

Reviewed 27 November 2026 for the portfolio landing page, chat composer, and conversation reading surfaces.

Apple uses Liquid Glass for controls and navigation that sit above a content layer. The portfolio uses that layering principle for the composer. Long replies use an opaque reading surface. The hero uses an original rendered glass sculpture with refracted light in the image. [Apple’s Liquid Glass guidance](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass)

CSS backdrop blur is widely available across current browsers. Some live refraction libraries use a cloned backdrop or a WebGL renderer to account for browser differences. A single glass composer and a decorative sculpture do not justify that complexity. The composer uses CSS blur where available and a solid gradient otherwise. [MDN backdrop-filter](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/backdrop-filter) · [Cross-browser refraction implementation](https://github.com/cocolayuan/liquid-glass)

The sculpture reacts to pointer movement, composer focus, and the existing chat activity state. It settles when the interaction ends. Pointer input is limited to a mouse, and the pause control and reduced-motion preference stop the sculpture’s movement. The response remains visible as soon as it is available. [Emil Kowalski’s design-engineering skill](https://github.com/emilkowalski/skills) · [MDN prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion)

Next.js 16.3.3 serves responsive versions of the 91 KiB WebP source. The design uses CSS transitions and the existing Next.js Image component without additional app dependencies. The existing English and Spanish chat, saved evidence, and optional voice controls remain part of the experience. [Next.js Image reference](https://nextjs.org/docs/app/api-reference/components/image)
