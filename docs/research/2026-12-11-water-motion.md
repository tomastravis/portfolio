# A travelling current for the glass sculpture

11 December 2026. The previous loop sampled new coordinates from one still. Its bright edges stayed painted onto the same features as the image twisted. The new loop keeps the camera and lighting fixed and lets a changing water surface carry the motion.

## Motion and light

An SVG displacement map offsets the pixels of a source image, which makes it useful for distorting a backdrop. For this sculpture the changing silhouette and the light travelling across it both matter. NVIDIA's water rendering chapter describes separating broad geometric waves from smaller changes in surface orientation. The Three.js ocean example, updated in November 2026, moves surface normals over time under a defined light direction. Those techniques suggested a travelling swell with finer ripples on the same closed surface. [MDN displacement map](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/feDisplacementMap) · [GPU Gems, chapter 1](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models) · [Three.js ocean example](https://github.com/mrdoob/three.js/blob/c93064d118/examples/webgl_shaders_ocean.html)

The offline renderer moves the centreline and thickness of a tilted loop, then computes surface normals from the deformed geometry. The camera rays reflect or refract through the two sides of the water with an index of refraction of 1.333. The lighting uses broad studio reflections, narrow strips and gentle absorption along the distance travelled inside the water. Fixed subpixel samples keep fine highlights stable across frames. The form is an art-directed periodic wave surface. It does not solve fluid pressure or collisions. [Specular reflection and transmission, PBRT 4e](https://pbr-book.org/4ed/Reflection_Models/Specular_Reflection_and_Transmission)

## Browser delivery

A live shader could respond to touch, at the cost of drawing the surface for every frame on each visitor’s GPU. This version renders the ten-second cycle in advance and uses native muted inline video. The still is rendered from the first frame; reduced motion, data saver and blocked autoplay all have a matching still. The existing observer and page visibility listener pause playback offscreen and in a hidden tab. The footer control freezes the current frame. The compact chat header uses the same artwork. [HTML video](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/video) · [Next.js Image](https://nextjs.org/docs/app/api-reference/components/image)

## Reproducing the artwork

From the repository root, with Embree 4 development headers, a C++17 compiler with OpenMP, and FFmpeg with libx264 and libwebp:

```sh
c++ -O3 -std=c++17 -fopenmp tools/render-water.cpp -lembree4 -o /tmp/render-water
/tmp/render-water 896 672 28 240 | ffmpeg -y -f rawvideo -pixel_format rgb24 -video_size 896x672 -framerate 24 -i - -an -c:v libx264 -preset slow -crf 21 -pix_fmt yuv420p -movflags +faststart public/water-current.mp4
/tmp/render-water 896 672 28 1 | ffmpeg -y -f rawvideo -pixel_format rgb24 -video_size 896x672 -i - -frames:v 1 -c:v libwebp -quality 91 public/water-current.webp
ffmpeg -y -i public/water-current.mp4 -vf scale=512:384:flags=lanczos -an -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p -movflags +faststart public/water-current-mobile.mp4
```

All temporal wave frequencies are integer multiples of the loop frequency. Frame 268 returns to the phase of frame 28. Encoding 28 through 267 gives the seam the same frame interval as the rest of the animation.

## Release checks, 12 December

Both encodes contain 240 frames at 24 fps. The desktop file is 3,755,055 bytes and the phone file is 966,959 bytes. At 224 × 168, the mean per-channel difference across the seam was 4.16 intensity levels on desktop and 4.41 on mobile, compared with median adjacent-frame differences of 3.56 and 3.57 on a 0–255 scale.

Chromium and WebKit played the loop at 1440 px and 390 px, including in the compact conversation header. Both froze and resumed on the footer control, paused the offscreen header, and loaded only the poster with reduced motion or simulated data saver. Physical iPhone battery use remains unmeasured.
