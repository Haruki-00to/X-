import type { ContourParams, ContourPoint } from '../types';

/**
 * Load an image from URL and return ImageData
 */
function loadImageData(url: string, maxSize = 512): Promise<{ imageData: ImageData; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      let w = img.width;
      let h = img.height;
      if (w > maxSize || h > maxSize) {
        const ratio = Math.min(maxSize / w, maxSize / h);
        w = Math.floor(w * ratio);
        h = Math.floor(h * ratio);
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, w, h);
      resolve({ imageData: ctx.getImageData(0, 0, w, h), width: w, height: h });
    };
    img.onerror = reject;
    img.src = url;
  });
}

/**
 * Convert image to grayscale
 */
function toGrayscale(imageData: ImageData): Float32Array {
  const gray = new Float32Array(imageData.width * imageData.height);
  const d = imageData.data;
  for (let i = 0; i < gray.length; i++) {
    const j = i * 4;
    gray[i] = 0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2];
  }
  return gray;
}

/**
 * Apply Gaussian blur
 */
function gaussianBlur(data: Float32Array, w: number, h: number, radius: number): Float32Array {
  if (radius < 1) return new Float32Array(data);
  const size = Math.ceil(radius * 2) * 2 + 1;
  const kernel: number[] = [];
  const sigma = radius;
  let sum = 0;
  for (let i = 0; i < size; i++) {
    const x = i - Math.floor(size / 2);
    const v = Math.exp(-(x * x) / (2 * sigma * sigma));
    kernel.push(v);
    sum += v;
  }
  for (let i = 0; i < size; i++) kernel[i] /= sum;

  const temp = new Float32Array(w * h);
  const result = new Float32Array(w * h);
  const half = Math.floor(size / 2);

  // Horizontal pass
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let val = 0;
      for (let k = 0; k < size; k++) {
        const sx = Math.min(w - 1, Math.max(0, x + k - half));
        val += data[y * w + sx] * kernel[k];
      }
      temp[y * w + x] = val;
    }
  }

  // Vertical pass
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let val = 0;
      for (let k = 0; k < size; k++) {
        const sy = Math.min(h - 1, Math.max(0, y + k - half));
        val += temp[sy * w + x] * kernel[k];
      }
      result[y * w + x] = val;
    }
  }

  return result;
}

/**
 * Apply contrast adjustment
 */
function adjustContrast(data: Float32Array, contrast: number): Float32Array {
  const result = new Float32Array(data.length);
  const factor = (259 * (contrast + 255)) / (255 * (259 - contrast));
  for (let i = 0; i < data.length; i++) {
    result[i] = Math.max(0, Math.min(255, factor * (data[i] - 128) + 128));
  }
  return result;
}

/**
 * Sobel edge detection
 */
function sobelEdge(data: Float32Array, w: number, h: number, threshold: number): Uint8Array {
  const edges = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      const gx =
        -data[(y - 1) * w + (x - 1)] - 2 * data[y * w + (x - 1)] - data[(y + 1) * w + (x - 1)]
        + data[(y - 1) * w + (x + 1)] + 2 * data[y * w + (x + 1)] + data[(y + 1) * w + (x + 1)];
      const gy =
        -data[(y - 1) * w + (x - 1)] - 2 * data[(y - 1) * w + x] - data[(y - 1) * w + (x + 1)]
        + data[(y + 1) * w + (x - 1)] + 2 * data[(y + 1) * w + x] + data[(y + 1) * w + (x + 1)];
      const mag = Math.sqrt(gx * gx + gy * gy);
      edges[idx] = mag > threshold ? 255 : 0;
    }
  }
  return edges;
}

/**
 * Trace contours from edge image using simple boundary following
 */
function traceContours(edges: Uint8Array, w: number, h: number, minPoints: number, maxContours: number): ContourPoint[][] {
  const visited = new Uint8Array(w * h);
  const contours: ContourPoint[][] = [];
  const dx = [0, 1, 1, 1, 0, -1, -1, -1];
  const dy = [-1, -1, 0, 1, 1, 1, 0, -1];

  for (let y = 1; y < h - 1 && contours.length < maxContours * 2; y++) {
    for (let x = 1; x < w - 1 && contours.length < maxContours * 2; x++) {
      const idx = y * w + x;
      if (edges[idx] !== 255 || visited[idx]) continue;

      const contour: ContourPoint[] = [];
      let cx = x, cy = y;
      let maxSteps = w * h;

      while (maxSteps-- > 0) {
        const ci = cy * w + cx;
        if (visited[ci]) break;
        visited[ci] = 1;
        contour.push({ x: cx / w, y: cy / h });

        let found = false;
        for (let d = 0; d < 8; d++) {
          const nx = cx + dx[d];
          const ny = cy + dy[d];
          if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
            const ni = ny * w + nx;
            if (edges[ni] === 255 && !visited[ni]) {
              cx = nx;
              cy = ny;
              found = true;
              break;
            }
          }
        }
        if (!found) break;
      }

      if (contour.length >= minPoints) {
        contours.push(contour);
      }
    }
  }

  // Sort by length, return top N
  contours.sort((a, b) => b.length - a.length);
  return contours.slice(0, maxContours);
}

/**
 * Main contour extraction function
 */
export async function extractContours(
  imageUrl: string,
  params: ContourParams
): Promise<ContourPoint[][]> {
  const { imageData, width, height } = await loadImageData(imageUrl);

  let gray = toGrayscale(imageData);
  gray = adjustContrast(gray, params.contrast);
  gray = gaussianBlur(gray, width, height, params.blur);

  const edges = sobelEdge(gray, width, height, params.edgeThreshold);
  const contours = traceContours(edges, width, height, params.minContourPoints, params.maxContours);

  return contours;
}

/**
 * Draw contour debug overlay on a canvas
 */
export function drawContourOverlay(
  canvas: HTMLCanvasElement,
  imageUrl: string,
  contours: ContourPoint[][]
): void {
  const ctx = canvas.getContext('2d')!;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const maxSize = 512;
    let w = img.width;
    let h = img.height;
    if (w > maxSize || h > maxSize) {
      const ratio = Math.min(maxSize / w, maxSize / h);
      w = Math.floor(w * ratio);
      h = Math.floor(h * ratio);
    }
    canvas.width = w;
    canvas.height = h;
    ctx.drawImage(img, 0, 0, w, h);

    const colors = ['#ff0000', '#00ff00', '#0088ff', '#ff00ff', '#ffff00', '#00ffff', '#ff8800'];

    contours.forEach((contour, ci) => {
      ctx.strokeStyle = colors[ci % colors.length];
      ctx.lineWidth = 2;
      ctx.beginPath();
      contour.forEach((p, i) => {
        const px = p.x * w;
        const py = p.y * h;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    });
  };
  img.src = imageUrl;
}
