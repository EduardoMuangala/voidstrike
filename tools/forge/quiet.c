/* Removes the grain of the baked light. Called from level.py, which builds it on first use; without a compiler level.py does
   the same in numpy, only slower.
   I: log light (h, w, 3), px: place of every texel, nm: its normal, on: 1 where there is a surface, tx: size of a texel in metres. */
#include <math.h>
#include <stdlib.h>
#include <string.h>

static int kin(const float *px, const float *nm, long a, long b, float far) {
  float x = px[a * 3] - px[b * 3], y = px[a * 3 + 1] - px[b * 3 + 1], z = px[a * 3 + 2] - px[b * 3 + 2];
  if (x * x + y * y + z * z >= far * far) return 0;
  return nm[a * 3] * nm[b * 3] + nm[a * 3 + 1] * nm[b * 3 + 1] + nm[a * 3 + 2] * nm[b * 3 + 2] > .8f;
}

void quiet(float *I, const float *px, const float *nm, const unsigned char *on, const float *tx, int h, int w) {
  long n = (long)h * w;
  float *O = malloc(n * 3 * sizeof(float));
  /* sparks: a texel far brighter than its whole neighbourhood is a lucky ray, not light */
  for (int k = 0; k < 2; k++) {
#pragma omp parallel for schedule(dynamic, 16)
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
      long a = (long)y * w + x; float s[3] = {0, 0, 0}, m = 0;
      memcpy(O + a * 3, I + a * 3, 12);
      if (!on[a]) continue;
      for (int j = -3; j <= 3; j++) for (int i = -3; i <= 3; i++) {
        int X = x + i, Y = y + j; if ((!i && !j) || X < 0 || Y < 0 || X >= w || Y >= h) continue;
        long b = (long)Y * w + X; int r = abs(i) > abs(j) ? abs(i) : abs(j);
        if (!on[b] || !kin(px, nm, a, b, (r + 1.5f) * tx[a] * 1.5f)) continue;
        for (int c = 0; c < 3; c++) s[c] += I[b * 3 + c]; m++;
      }
      if (m > 5) for (int c = 0; c < 3; c++) { float t = s[c] / m + .75f; if (O[a * 3 + c] > t) O[a * 3 + c] = t; }
    }
    memcpy(I, O, n * 3 * sizeof(float));
  }
  /* wider and wider steps, stopping at edges of place, direction and light */
  const float sig[4] = {.9f, .55f, .32f, .20f};
  for (int v = 0; v < 4; v++) {
    int st = 1 << v;
#pragma omp parallel for schedule(dynamic, 16)
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
      long a = (long)y * w + x; const float *q = I + a * 3; float l = (q[0] + q[1] + q[2]) / 3, s[3] = {q[0] * .1f, q[1] * .1f, q[2] * .1f}, m = .1f;
      memcpy(O + a * 3, q, 12);
      if (!on[a]) continue;
      for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
        int X = x + i * st, Y = y + j * st; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        long b = (long)Y * w + X; int r = abs(i) > abs(j) ? abs(i) : abs(j);
        if (!on[b] || !kin(px, nm, a, b, (r * st + 1.5f) * tx[a] * 1.5f)) continue;
        const float *e = I + b * 3; float k = expf(-(i * i + j * j) / 3.f - fabsf((e[0] + e[1] + e[2]) / 3 - l) / sig[v]);
        for (int c = 0; c < 3; c++) s[c] += e[c] * k; m += k;
      }
      for (int c = 0; c < 3; c++) O[a * 3 + c] = s[c] / m;
    }
    memcpy(I, O, n * 3 * sizeof(float));
  }
  free(O);
}
