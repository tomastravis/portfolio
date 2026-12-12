// Offline artwork generator. Requires Embree 4 and a C++17 compiler.
// See docs/research/2026-12-11-water-motion.md for render and encoding commands.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <embree4/rtcore.h>
#include <vector>

constexpr float pi = 3.14159265f, tau = 2 * pi;
constexpr int rings = 240, sides = 80, frames = 240;
struct Vec {
    float x, y, z;
    Vec operator+(Vec b) const { return {x + b.x, y + b.y, z + b.z}; }
    Vec operator-(Vec b) const { return {x - b.x, y - b.y, z - b.z}; }
    Vec operator*(float s) const { return {x * s, y * s, z * s}; }
    float dot(Vec b) const { return x * b.x + y * b.y + z * b.z; }
    Vec cross(Vec b) const { return {y * b.z - z * b.y, z * b.x - x * b.z, x * b.y - y * b.x}; }
    Vec unit() const { return *this * (1.f / std::sqrt(dot(*this))); }
};
Vec rotate(Vec p) {
    constexpr float tilt = 1.03f, roll = .54f;
    float y = p.y * std::cos(tilt) - p.z * std::sin(tilt);
    return {p.x * std::cos(roll) - y * std::sin(roll), p.x * std::sin(roll) + y * std::cos(roll),
            p.y * std::sin(tilt) + p.z * std::cos(tilt)};
}
Vec surface(float u, float v, float t) {
    // All temporal frequencies are integers. The centreline, travelling
    // swell and capillary waves meet with continuous velocity at the seam.
    float radius = 1.24f + .09f * cosf(2 * u - t + .6f) + .032f * sinf(3 * u + t);
    float z = .23f * sinf(2 * u - t + .3f) + .10f * cosf(u + t + .7f);
    float swell = .315f + .081f * cosf(u - t - .7f) + .045f * sinf(3 * u - 2 * t);
    float twist = .60f * sinf(2 * u - t) + .32f * cosf(3 * u + t);
    float phase = 2 * v + 3 * u - 2 * t + .85f * sinf(2 * u + t);
    float wave = .028f * sinf(phase) + .014f * cosf(3 * v - 5 * u + 3 * t + .65f * sinf(phase)) +
                 .0075f * sinf(5 * v + 7 * u - 4 * t + .7f * sinf(phase));
    float radial = (swell * 1.18f + wave) * cosf(v), depth = (swell * .79f + wave) * sinf(v);
    float r = radius + radial * cosf(twist) - depth * sinf(twist);
    return rotate({r * cosf(u), r * sinf(u), z + radial * sinf(twist) + depth * cosf(twist)});
}

// Two tips joined by a pulled thread of water. Its cross-section narrows in the
// middle. The unlinked skill uses a separate, compact lens with no outgoing edge.
Vec skillGlass(float u, float v, bool linked) {
    float x = cosf(u), y = sinf(u);
    float thickness = linked ? .042f + .135f * powf(x, 8) : .24f;
    float radius = thickness * (1 + .14f * sinf(3*v + 2*u) + .05f*cosf(4*u-v));
    float sweep = linked ? .13f * sinf(pi*x) : .07f*x;
    return {(linked ? 1.70f : .31f)*x + radius*cosf(v)*x,
            sweep + (linked ? .055f : .15f)*y + radius*sinf(v),
            .19f*y + radius*cosf(v)*y};
}

struct Card {
    Vec aim;
    float angle, width, height;
    Vec radiance;
};
const Card cards[] = {{{.57f, .44f, -.79f}, .39f, .48f, .14f, {4.4f, 4.7f, 5.0f}},
                      {{-.15f, -.58f, -.84f}, -.42f, .48f, .028f, {6.8f, 5.8f, 4.3f}},
                      {{-.65f, .4f, -.62f}, -.1f, .72f, .06f, {1.9f, 2.4f, 2.8f}},
                      {{-.70f, .45f, .65f}, .23f, .73f, .19f, {4.0f, 4.7f, 4.7f}},
                      {{.40f, .85f, -.35f}, -.58f, .52f, .11f, {.9f, 1.5f, 1.45f}},
                      {{.45f, -.4f, -.78f}, .39f, .60f, .25f, {.16f, .62f, .53f}},
                      {{-.8f, -.25f, -.45f}, -.8f, .58f, .055f, {1.2f, 2.1f, 2.35f}},
                      {{.8f, .22f, .52f}, .65f, .43f, .045f, {3.3f, 2.85f, 1.9f}},
                      {{.22f, .55f, -.84f}, -.13f, .85f, .39f, {.16f, .25f, .31f}},
                      {{-.3f, -.67f, .67f}, .4f, .75f, .10f, {1.6f, 2.0f, 2.2f}},
                      {{.8f, -.4f, -.23f}, -.18f, .76f, .045f, {.34f, .65f, .58f}}};
constexpr int skyW = 1024, skyH = 512;
std::vector<Vec> sky(skyW *skyH);
void lightStudio() {
    for (int y = 0; y < skyH; y++)
        for (int x = 0; x < skyW; x++) {
            float lon = tau * x / skyW - pi, lat = pi * y / (skyH - 1) - pi / 2;
            Vec d = {cosf(lat) * cosf(lon), cosf(lat) * sinf(lon), sinf(lat)};
            float h = (d.z + .16f) / .34f;
            Vec color = Vec{.008f, .021f, .022f} + Vec{.055f, .085f, .096f} * expf(-h * h);
            for (auto card : cards) {
                Vec n = card.aim.unit();
                if (n.dot(d) <= 0)
                    continue;
                Vec side = Vec{0, 0, 1}.cross(n).unit(), up = n.cross(side);
                float a = d.dot(side), b = d.dot(up);
                float s = (a * cosf(card.angle) + b * sinf(card.angle)) / card.width;
                float v = (b * cosf(card.angle) - a * sinf(card.angle)) / card.height;
                color = color + card.radiance * expf(-s * s * s * s - v * v * v * v);
            }
            sky[y * skyW + x] = color;
        }
}
Vec environment(Vec d) {
    float x = (atan2f(d.y, d.x) / tau + .5f) * skyW;
    float y = (asinf(std::clamp(d.z, -1.f, 1.f)) / pi + .5f) * (skyH - 1);
    int ix = int(x) % skyW, iy = std::min(int(y), skyH - 2), nx = (ix + 1) % skyW;
    float u = x - int(x), v = y - iy;
    return (sky[iy * skyW + ix] * (1 - u) + sky[iy * skyW + nx] * u) * (1 - v) +
           (sky[(iy + 1) * skyW + ix] * (1 - u) + sky[(iy + 1) * skyW + nx] * u) * v;
}

struct Face {
    unsigned a, b, c;
};
unsigned idx(int a, int b) {
    return ((a + rings) % rings) * sides + (b + sides) % sides;
}
struct Water {
    RTCDevice device = rtcNewDevice(nullptr);
    RTCScene scene = rtcNewScene(device);
    RTCGeometry mesh = rtcNewGeometry(device, RTC_GEOMETRY_TYPE_TRIANGLE);
    Vec *positions;
    Face *faces;
    std::vector<Vec> normals = std::vector<Vec>(rings * sides);
    Water() {
        positions = static_cast<Vec *>(rtcSetNewGeometryBuffer(
            mesh, RTC_BUFFER_TYPE_VERTEX, 0, RTC_FORMAT_FLOAT3, sizeof(Vec), rings * sides));
        faces = static_cast<Face *>(rtcSetNewGeometryBuffer(mesh, RTC_BUFFER_TYPE_INDEX, 0, RTC_FORMAT_UINT3,
                                                            sizeof(Face), rings * sides * 2));
        for (int a = 0; a < rings; a++)
            for (int b = 0; b < sides; b++) {
                unsigned i = idx(a, b), j = idx(a + 1, b), k = idx(a + 1, b + 1), l = idx(a, b + 1);
                faces[2 * i] = {i, j, k};
                faces[2 * i + 1] = {i, k, l};
            }
        rtcAttachGeometry(scene, mesh);
    }
    ~Water() {
        rtcReleaseGeometry(mesh);
        rtcReleaseScene(scene);
        rtcReleaseDevice(device);
    }
    void update(float t, const char *shape) {
        for (int a = 0; a < rings; a++)
            for (int b = 0; b < sides; b++)
                positions[idx(a, b)] = shape ? skillGlass(tau * a / rings, tau * b / sides, std::strcmp(shape, "strand") == 0)
                                              : surface(tau * a / rings, tau * b / sides, t);
        for (int a = 0; a < rings; a++)
            for (int b = 0; b < sides; b++)
                normals[idx(a, b)] = (positions[idx(a + 1, b)] - positions[idx(a - 1, b)])
                                         .cross(positions[idx(a, b + 1)] - positions[idx(a, b - 1)])
                                         .unit();
        rtcUpdateGeometryBuffer(mesh, RTC_BUFFER_TYPE_VERTEX, 0);
        rtcCommitGeometry(mesh);
        rtcCommitScene(scene);
    }
    Vec trace(Vec origin, Vec direction, int depth, bool inside, float weight) const {
        RTCRayHit hit{};
        hit.ray.org_x = origin.x;
        hit.ray.org_y = origin.y;
        hit.ray.org_z = origin.z;
        hit.ray.dir_x = direction.x;
        hit.ray.dir_y = direction.y;
        hit.ray.dir_z = direction.z;
        hit.ray.tnear = .0006f;
        hit.ray.tfar = 100;
        hit.ray.mask = ~0u;
        hit.hit.geomID = RTC_INVALID_GEOMETRY_ID;
        rtcIntersect1(scene, &hit);
        if (hit.hit.geomID == RTC_INVALID_GEOMETRY_ID || depth >= 7)
            return depth == 0 ? Vec{} : environment(direction);
        Face face = faces[hit.hit.primID];
        float u = hit.hit.u, v = hit.hit.v;
        Vec n = (normals[face.a] * (1 - u - v) + normals[face.b] * u + normals[face.c] * v).unit();
        if (direction.dot(n) > 0)
            n = n * (-1);
        Vec p = origin + direction * hit.ray.tfar;
        float cosine = std::clamp(-n.dot(direction), 0.f, 1.f);
        float eta = inside ? 1.333f : 1.f / 1.333f;
        float k = 1 - eta * eta * (1 - cosine * cosine);
        float fresnel = k <= 0 ? 1 : .02037f + .97963f * powf(1 - cosine, 5);
        Vec reflected = (direction + n * (2 * cosine)).unit();
        Vec color = (weight * fresnel > .015f ? trace(p, reflected, depth + 1, inside, weight * fresnel)
                                              : environment(reflected)) *
                    fresnel;
        if (k > 0) {
            Vec transmitted = (direction * eta + n * (eta * cosine - sqrtf(k))).unit();
            color = color + trace(p, transmitted, depth + 1, !inside, weight * (1 - fresnel)) * (1 - fresnel);
        }
        if (inside) {
            float distance = hit.ray.tfar;
            color = {color.x * expf(-.46f * distance), color.y * expf(-.13f * distance),
                     color.z * expf(-.135f * distance)};
        }
        return color;
    }
};
unsigned char encode(float x) {
    // Soft shoulder followed by the display transfer function.
    x = std::clamp((x * (2.51f * x + .03f)) / (x * (2.43f * x + .59f) + .14f), 0.f, 1.f);
    return std::lround(255 * (x <= .0031308f ? 12.92f * x : 1.055f * powf(x, 1 / 2.4f) - .055f));
}
int main(int argc, char **argv) {
    if (argc != 5 && argc != 6) {
        std::fprintf(stderr, "render-water WIDTH HEIGHT FIRST_FRAME FRAME_COUNT [strand|lens] > frames.rgb\n");
        return 1;
    }
    int w = std::atoi(argv[1]), h = std::atoi(argv[2]), first = std::atoi(argv[3]),
        count = std::atoi(argv[4]);
    if (w <= 0 || h <= 0 || count <= 0)
        return 1;
    Water water;
    lightStudio();
    std::vector<unsigned char> pixels(3 * w * h);
    constexpr std::array<float, 4> sampleX = {.375f, .875f, .125f, .625f},
                                   sampleY = {.125f, .375f, .625f, .875f};
    for (int frame = first; frame < first + count; frame++) {
        water.update(tau * frame / frames, argc == 6 ? argv[5] : nullptr);
#pragma omp parallel for schedule(dynamic, 8)
        for (int y = 0; y < h; y++)
            for (int x = 0; x < w; x++) {
                Vec color{};
                for (int s = 0; s < 4; s++) {
                    Vec origin = {4.05f * ((x + sampleX[s]) / w - .5f),
                                  4.05f * (.5f * h - y - sampleY[s]) / w, 7};
                    color = color + water.trace(origin, {0, 0, -1}, 0, false, 1);
                }
                color = color * .25f;
                int i = 3 * (y * w + x);
                pixels[i] = encode(color.x);
                pixels[i + 1] = encode(color.y);
                pixels[i + 2] = encode(color.z);
            }
        if (std::fwrite(pixels.data(), pixels.size(), 1, stdout) != 1)
            return 1;
    }
}
