/** Made by tools/musica/trailer.py: seconds at which the music of the trailers strikes, and how long its bed is. */
export const BEATS: Record<string, { abre: number[]; fecha: number[]; leito: number }> = {
  alto: {"abre": [0.0, 2.38, 4.16, 6.33, 7.89, 9.48, 11.15, 12.64], "fecha": [0.0, 1.57, 3.15, 4.73, 5.92, 7.3, 8.48, 9.47, 10.46, 11.15, 11.91, 12.74, 13.55, 14.69], "leito": 19.34},
  perto: {"abre": [0.0, 2.12, 3.62, 5.12, 6.62, 8.12, 9.62, 11.87], "fecha": [0.0, 1.51, 3.0, 4.5, 6.0, 7.38, 8.5, 9.75, 10.63, 11.38, 12.14, 12.88, 13.5, 14.26, 15.0], "leito": 20.59},
  duro: {"abre": [0.0, 2.26, 3.76, 5.25, 6.75, 8.25, 9.75, 11.25, 12.75], "fecha": [0.0, 1.49, 2.99, 4.5, 6.0, 7.12, 8.24, 9.18, 10.12, 11.24, 12.0, 12.74, 13.5, 14.24], "leito": 20.26},
};
