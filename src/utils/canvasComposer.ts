import { FONT_OPTIONS, getStyleById } from '../data/styles';
import type {
  TextOverlayConfig,
  ThumbnailStyleId,
  VariationLayoutId,
} from '../types/studio';

export const THUMBNAIL_WIDTH = 1280;
export const THUMBNAIL_HEIGHT = 720;

const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadImage(src: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(src);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = (err) => {
      imageCache.delete(src);
      reject(err);
    };
    img.src = src;
  });

  imageCache.set(src, promise);
  return promise;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  zoom = 1,
  offsetX = 0,
  offsetY = 0
) {
  const imgRatio = img.width / img.height;
  const boxRatio = dw / dh;

  let drawW = dw;
  let drawH = dh;
  if (imgRatio > boxRatio) {
    drawH = dh * zoom;
    drawW = drawH * imgRatio;
  } else {
    drawW = dw * zoom;
    drawH = drawW / imgRatio;
  }

  const x = dx + (dw - drawW) / 2 + offsetX;
  const y = dy + (dh - drawH) / 2 + offsetY;
  ctx.drawImage(img, x, y, drawW, drawH);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapHeadlineLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const test = `${current} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        const rest = words.slice(i).join(' ');
        current = rest;
        break;
      }
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tracking: number,
  mode: 'stroke' | 'fill'
) {
  if (!tracking || tracking === 0) {
    if (mode === 'stroke') ctx.strokeText(text, x, y);
    else ctx.fillText(text, x, y);
    return;
  }

  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) + tracking * (chars.length - 1);

  let startX = x;
  if (ctx.textAlign === 'center') startX = x - totalWidth / 2;
  else if (ctx.textAlign === 'right') startX = x - totalWidth;

  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  let cursor = startX;
  for (let i = 0; i < chars.length; i++) {
    if (mode === 'stroke') ctx.strokeText(chars[i], cursor, y);
    else ctx.fillText(chars[i], cursor, y);
    cursor += widths[i] + tracking;
  }
  ctx.textAlign = prevAlign;
}

function drawPhotoLayer(
  ctx: CanvasRenderingContext2D,
  photo: HTMLImageElement,
  layoutId: VariationLayoutId,
  config: TextOverlayConfig,
  primaryAccent: string,
  secondaryAccent: string
) {
  ctx.save();
  const scale = config.photoScale;
  const ox = config.photoOffsetX;
  const oy = config.photoOffsetY;

  if (config.photoBlend === 'framed-glow' || layoutId === 'neon-split') {
    if (layoutId === 'neon-split') {
      // Diagonal split frame on the right half
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(THUMBNAIL_WIDTH * 0.54, 0);
      ctx.lineTo(THUMBNAIL_WIDTH, 0);
      ctx.lineTo(THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT);
      ctx.lineTo(THUMBNAIL_WIDTH * 0.42, THUMBNAIL_HEIGHT);
      ctx.closePath();
      ctx.clip();

      ctx.filter = `contrast(${(config.contrastBoost * 1.06).toFixed(2)}) saturate(1.08)`;
      drawCoverImage(
        ctx,
        photo,
        THUMBNAIL_WIDTH * 0.42,
        0,
        THUMBNAIL_WIDTH * 0.58,
        THUMBNAIL_HEIGHT,
        scale,
        ox,
        oy
      );

      // Subtle dual neon wash on photo edge
      const wash = ctx.createLinearGradient(
        THUMBNAIL_WIDTH * 0.42,
        0,
        THUMBNAIL_WIDTH,
        THUMBNAIL_HEIGHT
      );
      wash.addColorStop(0, `${primaryAccent}44`);
      wash.addColorStop(0.5, 'rgba(0,0,0,0)');
      wash.addColorStop(1, `${secondaryAccent}2e`);
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT);
      ctx.restore();

      // Glowing neon diagonal divider beam
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(THUMBNAIL_WIDTH * 0.54, -10);
      ctx.lineTo(THUMBNAIL_WIDTH * 0.42, THUMBNAIL_HEIGHT + 10);
      ctx.lineWidth = 6;
      ctx.strokeStyle = primaryAccent;
      ctx.shadowColor = primaryAccent;
      ctx.shadowBlur = 28;
      ctx.stroke();

      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FFFFFF';
      ctx.shadowBlur = 10;
      ctx.stroke();
      ctx.restore();
    } else {
      // Polished glowing creator portrait frame
      const fw = layoutId === 'center-power' ? 370 : 450;
      const fh = layoutId === 'center-power' ? 400 : 540;
      const fx =
        layoutId === 'dramatic-left'
          ? 70
          : layoutId === 'center-power'
            ? (THUMBNAIL_WIDTH - fw) / 2
            : THUMBNAIL_WIDTH - fw - 66;
      const fy = layoutId === 'center-power' ? 52 : (THUMBNAIL_HEIGHT - fh) / 2;

      // Ambient neon halo behind portrait card
      const glow = ctx.createRadialGradient(
        fx + fw / 2,
        fy + fh / 2,
        60,
        fx + fw / 2,
        fy + fh / 2,
        Math.max(fw, fh) * 0.78
      );
      glow.addColorStop(0, `${primaryAccent}66`);
      glow.addColorStop(0.6, `${secondaryAccent}22`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT);

      ctx.save();
      drawRoundedRect(ctx, fx, fy, fw, fh, 26);
      ctx.shadowColor = primaryAccent;
      ctx.shadowBlur = 32;
      ctx.fillStyle = '#07090f';
      ctx.fill();
      ctx.clip();

      ctx.filter = `contrast(${config.contrastBoost.toFixed(2)}) saturate(1.06)`;
      drawCoverImage(ctx, photo, fx, fy, fw, fh, scale, ox, oy);
      ctx.restore();

      // Crisp gradient neon border stroke
      ctx.save();
      const borderGrad = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
      borderGrad.addColorStop(0, primaryAccent);
      borderGrad.addColorStop(0.5, '#FFFFFF');
      borderGrad.addColorStop(1, secondaryAccent);
      drawRoundedRect(ctx, fx, fy, fw, fh, 26);
      ctx.lineWidth = 4;
      ctx.strokeStyle = borderGrad;
      ctx.stroke();
      ctx.restore();
    }
  } else {
    // Seamless cinematic blend / spotlight portrait directly into scene
    const targetW = layoutId === 'center-power' ? 680 : 720;
    const targetX =
      layoutId === 'dramatic-left'
        ? -40
        : layoutId === 'center-power'
          ? (THUMBNAIL_WIDTH - targetW) / 2
          : THUMBNAIL_WIDTH - targetW + 50;

    // Soft neon rim aura behind subject
    const auraX = targetX + targetW * 0.52;
    const auraY = THUMBNAIL_HEIGHT * 0.44;
    const aura = ctx.createRadialGradient(auraX, auraY, 60, auraX, auraY, 440);
    aura.addColorStop(0, `${primaryAccent}70`);
    aura.addColorStop(0.5, `${secondaryAccent}2b`);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT);

    // Draw photo onto offscreen canvas for clean feathered alpha edge
    const off = document.createElement('canvas');
    off.width = THUMBNAIL_WIDTH;
    off.height = THUMBNAIL_HEIGHT;
    const octx = off.getContext('2d');
    if (octx) {
      octx.save();
      if (config.photoBlend === 'spotlight-cut') {
        octx.beginPath();
        octx.ellipse(
          targetX + targetW / 2,
          THUMBNAIL_HEIGHT * 0.52,
          targetW * 0.4,
          THUMBNAIL_HEIGHT * 0.56,
          0,
          0,
          Math.PI * 2
        );
        octx.clip();
      }
      octx.filter = `contrast(${(config.contrastBoost * 1.05).toFixed(2)}) saturate(1.06)`;
      drawCoverImage(
        octx,
        photo,
        targetX,
        0,
        targetW,
        THUMBNAIL_HEIGHT,
        scale,
        ox,
        oy
      );

      // Feather blend horizontally toward text side
      octx.globalCompositeOperation = 'destination-in';
      const mask =
        layoutId === 'dramatic-left'
          ? octx.createLinearGradient(targetX + targetW * 0.55, 0, targetX + targetW, 0)
          : layoutId === 'center-power'
            ? octx.createLinearGradient(0, THUMBNAIL_HEIGHT * 0.55, 0, THUMBNAIL_HEIGHT)
            : octx.createLinearGradient(targetX, 0, targetX + targetW * 0.42, 0);

      if (layoutId === 'dramatic-left') {
        mask.addColorStop(0, 'rgba(0,0,0,1)');
        mask.addColorStop(1, 'rgba(0,0,0,0)');
        octx.fillStyle = mask;
        octx.fillRect(0, 0, THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT);
      } else if (layoutId === 'center-power') {
        mask.addColorStop(0, 'rgba(0,0,0,1)');
        mask.addColorStop(1, 'rgba(0,0,0,0.06)');
        octx.fillStyle = mask;
        octx.fillRect(0, 0, THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT);
      } else {
        mask.addColorStop(0, 'rgba(0,0,0,0)');
        mask.addColorStop(1, 'rgba(0,0,0,1)');
        octx.fillStyle = mask;
        octx.fillRect(0, 0, THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT);
      }

      octx.restore();
      ctx.drawImage(off, 0, 0);
    }
  }

  ctx.restore();
}

export interface RenderThumbnailParams {
  styleId: ThumbnailStyleId;
  layoutId: VariationLayoutId;
  backdropUrl: string;
  photoDataUrl: string | null;
  config: TextOverlayConfig;
  source: 'ai' | 'local';
}

export async function renderThumbnailToCanvas(
  canvas: HTMLCanvasElement,
  params: RenderThumbnailParams
): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback system metrics if fonts are delayed
    }
  }

  const { styleId, layoutId, backdropUrl, photoDataUrl, config, source } = params;
  const style = getStyleById(styleId);
  const fontMeta =
    FONT_OPTIONS.find((f) => f.id === config.fontId) ?? FONT_OPTIONS[0];

  canvas.width = THUMBNAIL_WIDTH;
  canvas.height = THUMBNAIL_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 1. Base solid obsidian canvas
  ctx.fillStyle = '#06070B';
  ctx.fillRect(0, 0, THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT);

  // 2. Load and render backdrop (AI art or studio plate)
  try {
    const backdrop = await loadImage(backdropUrl);
    ctx.save();
    if (source === 'local') {
      ctx.filter = style.canvasFilter;
      const slightZoom =
        layoutId === 'center-power'
          ? 1.12
          : layoutId === 'dramatic-left'
            ? 1.08
            : layoutId === 'neon-split'
              ? 1.06
              : 1.02;
      const shiftX = layoutId === 'dramatic-left' ? 40 : layoutId === 'hero-right' ? 18 : 0;
      drawCoverImage(
        ctx,
        backdrop,
        0,
        0,
        THUMBNAIL_WIDTH,
        THUMBNAIL_HEIGHT,
        slightZoom,
        shiftX,
        0
      );
    } else {
      ctx.filter = `contrast(${config.contrastBoost.toFixed(2)})`;
      drawCoverImage(ctx, backdrop, 0, 0, THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT, 1, 0, 0);
    }
    ctx.restore();
  } catch {
    // Styled fallback gradient if backdrop ever fails to load
    const fallbackGrad = ctx.createLinearGradient(0, 0, THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT);
    fallbackGrad.addColorStop(0, '#090b14');
    fallbackGrad.addColorStop(0.5, style.primaryAccent + '44');
    fallbackGrad.addColorStop(1, style.secondaryAccent + '33');
    ctx.fillStyle = fallbackGrad;
    ctx.fillRect(0, 0, THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT);
  }

  // 3. Atmosphere color tint for local studio consistency
  if (source === 'local') {
    ctx.fillStyle = style.tintOverlay;
    ctx.fillRect(0, 0, THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT);

    // Subtle neon corner blooms unique per variation
    const bloomLeft = ctx.createRadialGradient(
      layoutId === 'dramatic-left' ? THUMBNAIL_WIDTH - 120 : 120,
      layoutId === 'center-power' ? 100 : THUMBNAIL_HEIGHT - 100,
      40,
      layoutId === 'dramatic-left' ? THUMBNAIL_WIDTH - 120 : 120,
      layoutId === 'center-power' ? 100 : THUMBNAIL_HEIGHT - 100,
      540
    );
    bloomLeft.addColorStop(0, `${style.primaryAccent}48`);
    bloomLeft.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bloomLeft;
    ctx.fillRect(0, 0, THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT);
  }

  // 4. Mask left edge for Dark Documentary plate so built-in sample text stays invisible
  if (source === 'local' && style.maskLeftEdge) {
    const coverGrad =
      layoutId === 'dramatic-left'
        ? ctx.createLinearGradient(0, 0, THUMBNAIL_WIDTH * 0.56, 0)
        : ctx.createLinearGradient(0, 0, THUMBNAIL_WIDTH * 0.62, 0);
    coverGrad.addColorStop(0, 'rgba(5, 7, 13, 0.99)');
    coverGrad.addColorStop(0.55, 'rgba(5, 7, 13, 0.94)');
    coverGrad.addColorStop(0.78, 'rgba(5, 7, 13, 0.48)');
    coverGrad.addColorStop(1, 'rgba(5, 7, 13, 0)');
    ctx.fillStyle = coverGrad;
    ctx.fillRect(0, 0, THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT);
  }

  // 5. Optional uploaded personal photo composite
  if (photoDataUrl) {
    try {
      const photo = await loadImage(photoDataUrl);
      drawPhotoLayer(
        ctx,
        photo,
        layoutId,
        config,
        style.primaryAccent,
        style.secondaryAccent
      );
    } catch {
      // Continue gracefully without breaking canvas render
    }
  }

  // 6. Measured contrast scrim strictly behind headline area for razor-sharp readability
  if (config.position === 'center') {
    const bottomScrim = ctx.createLinearGradient(
      0,
      THUMBNAIL_HEIGHT * 0.34,
      0,
      THUMBNAIL_HEIGHT
    );
    bottomScrim.addColorStop(0, 'rgba(4, 6, 12, 0)');
    bottomScrim.addColorStop(0.58, 'rgba(4, 6, 12, 0.68)');
    bottomScrim.addColorStop(1, 'rgba(4, 6, 12, 0.92)');
    ctx.fillStyle = bottomScrim;
    ctx.fillRect(0, 0, THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT);
  } else if (config.position === 'right') {
    const rightScrim = ctx.createLinearGradient(
      THUMBNAIL_WIDTH * 0.36,
      0,
      THUMBNAIL_WIDTH,
      0
    );
    rightScrim.addColorStop(0, 'rgba(4, 6, 12, 0)');
    rightScrim.addColorStop(0.52, 'rgba(4, 6, 12, 0.72)');
    rightScrim.addColorStop(1, 'rgba(4, 6, 12, 0.92)');
    ctx.fillStyle = rightScrim;
    ctx.fillRect(0, 0, THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT);
  } else {
    const leftScrim = ctx.createLinearGradient(0, 0, THUMBNAIL_WIDTH * 0.68, 0);
    leftScrim.addColorStop(0, 'rgba(4, 6, 12, 0.9)');
    leftScrim.addColorStop(0.5, 'rgba(4, 6, 12, 0.68)');
    leftScrim.addColorStop(1, 'rgba(4, 6, 12, 0)');
    ctx.fillStyle = leftScrim;
    ctx.fillRect(0, 0, THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT);
  }

  // 7. Cinematic radial vignette
  const vig = ctx.createRadialGradient(
    THUMBNAIL_WIDTH / 2,
    THUMBNAIL_HEIGHT / 2,
    THUMBNAIL_HEIGHT * 0.32,
    THUMBNAIL_WIDTH / 2,
    THUMBNAIL_HEIGHT / 2,
    THUMBNAIL_WIDTH * 0.68
  );
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, `rgba(2, 4, 10, ${Math.min(0.95, config.vignette).toFixed(2)})`);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT);

  // 8. Subtle neon top/bottom studio edge accent bar on select layouts
  if (layoutId === 'neon-split' || layoutId === 'center-power') {
    const edgeGrad = ctx.createLinearGradient(0, 0, THUMBNAIL_WIDTH, 0);
    edgeGrad.addColorStop(0, style.primaryAccent);
    edgeGrad.addColorStop(0.5, style.secondaryAccent);
    edgeGrad.addColorStop(1, style.primaryAccent);
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, THUMBNAIL_HEIGHT - 8, THUMBNAIL_WIDTH, 8);
  }

  // 9. Bold, readable YouTube headline text
  const rawHeadline = config.headline.trim();
  if (rawHeadline) {
    const headlineText = config.uppercase ? rawHeadline.toUpperCase() : rawHeadline;
    const fontSize = Math.max(64, Math.min(168, config.fontSize));
    const maxTextWidth =
      config.position === 'center' ? THUMBNAIL_WIDTH * 0.86 : THUMBNAIL_WIDTH * 0.56;

    ctx.save();
    ctx.font = `${fontMeta.weight} ${fontSize}px ${fontMeta.cssFamily}`;
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;

    const lines = wrapHeadlineLines(ctx, headlineText, maxTextWidth, 3);
    const lineHeight = fontSize * 0.94;
    const totalHeight = lines.length * lineHeight;

    let anchorX = 76;
    let centerY = THUMBNAIL_HEIGHT * 0.52;
    if (config.position === 'center') {
      ctx.textAlign = 'center';
      anchorX = THUMBNAIL_WIDTH / 2;
      centerY = THUMBNAIL_HEIGHT - totalHeight / 2 - 74;
    } else if (config.position === 'right') {
      ctx.textAlign = 'right';
      anchorX = THUMBNAIL_WIDTH - 76;
      centerY = THUMBNAIL_HEIGHT * 0.52;
    } else {
      ctx.textAlign = 'left';
      anchorX = 76;
      centerY = THUMBNAIL_HEIGHT * 0.52;
    }

    // Optional short kicker subtext bar directly above headline
    if (config.showSubtext && config.subtext.trim()) {
      const subText = config.subtext.trim().toUpperCase();
      ctx.save();
      ctx.font = `700 28px "Outfit", sans-serif`;
      const subTracking = 4;
      const subY = centerY - totalHeight / 2 - 44;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 14;
      ctx.fillStyle = config.highlightColor;
      drawTrackedText(ctx, subText, anchorX, subY, subTracking, 'fill');

      // Thin crisp accent rule underneath subtext
      const subMetricsWidth = Math.min(
        340,
        ctx.measureText(subText).width + subTracking * Math.max(0, subText.length - 1)
      );
      const ruleX =
        config.position === 'center'
          ? anchorX - subMetricsWidth / 2
          : config.position === 'right'
            ? anchorX - subMetricsWidth
            : anchorX;
      ctx.fillStyle = `${config.highlightColor}cc`;
      ctx.fillRect(ruleX, subY + 18, subMetricsWidth, 4);
      ctx.restore();
    }

    // Draw headline lines with last line highlighted for classic viral YouTube punch
    ctx.font = `${fontMeta.weight} ${fontSize}px ${fontMeta.cssFamily}`;
    lines.forEach((line, idx) => {
      const y = centerY - totalHeight / 2 + lineHeight * (idx + 0.5);
      const isHighlightLine =
        lines.length > 1 ? idx === lines.length - 1 : false;

      // Deep dark drop shadow for instant mobile legibility
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
      ctx.shadowBlur = 24 + config.glowIntensity * 0.4;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 8;

      if (config.strokeWidth > 0) {
        ctx.strokeStyle = '#04060B';
        ctx.lineWidth = config.strokeWidth * 1.65;
        drawTrackedText(ctx, line, anchorX, y, fontMeta.tracking, 'stroke');
      }
      ctx.restore();

      // Secondary neon glow pass on highlighted line
      ctx.save();
      if (isHighlightLine && config.glowIntensity > 0) {
        ctx.shadowColor = config.highlightColor;
        ctx.shadowBlur = config.glowIntensity;
      }
      ctx.fillStyle = isHighlightLine ? config.highlightColor : config.textColor;
      drawTrackedText(ctx, line, anchorX, y, fontMeta.tracking, 'fill');
      ctx.restore();
    });

    ctx.restore();
  }
}

export async function renderThumbnailToDataUrl(
  params: RenderThumbnailParams,
  mimeType: 'image/png' | 'image/jpeg' = 'image/png',
  quality = 0.92
): Promise<string> {
  const canvas = document.createElement('canvas');
  await renderThumbnailToCanvas(canvas, params);
  return canvas.toDataURL(mimeType, quality);
}

export async function downloadThumbnailAsPng(
  params: RenderThumbnailParams,
  filenameBase: string
): Promise<void> {
  const canvas = document.createElement('canvas');
  await renderThumbnailToCanvas(canvas, params);

  const safeName = filenameBase
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  const fileName = `${safeName || 'ayub-thumbnail'}-1280x720.png`;

  await new Promise<void>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Could not export PNG blob.'));
          return;
        }
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        resolve();
      },
      'image/png',
      1.0
    );
  });
}

export function createCompactHistoryPreview(
  sourceDataUrl: string,
  width = 480,
  height = 270
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = width;
      c.height = height;
      const ctx = c.getContext('2d');
      if (!ctx) {
        resolve(sourceDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => resolve(sourceDataUrl);
    img.src = sourceDataUrl;
  });
}
