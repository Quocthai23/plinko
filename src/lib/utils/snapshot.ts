import html2canvas from 'html2canvas-pro';

export interface SnapshotOptions {
  element: HTMLElement;
  filename?: string;
  backgroundColor?: string;
  scale?: number;
}

export interface ShareOptions {
  imageDataUrl: string;
  title?: string;
  text?: string;
  filename?: string;
}

/**
 * Captures a DOM element as a PNG image data URL
 */
export async function captureElement(options: SnapshotOptions): Promise<string> {
  const { element, backgroundColor = '#020617', scale = 2 } = options;

  const canvas = await html2canvas(element, {
    backgroundColor,
    scale,
    useCORS: true,
    logging: true,
    allowTaint: true,
    foreignObjectRendering: false,
    onclone: (clonedDoc, clonedElement) => {
      // Replace oklch colors with rgb fallbacks to prevent parsing errors
      const styles = clonedDoc.querySelectorAll('style');
      styles.forEach((style) => {
        if (style.textContent) {
          style.textContent = style.textContent
            .replace(/oklch\([^)]+\)/g, 'rgb(59, 130, 246)')
            .replace(/color:\s*oklch/g, 'color: rgb');
        }
      });

      // Ensure all text elements are visible
      const allElements = clonedElement.querySelectorAll('*');
      allElements.forEach((el) => {
        const htmlEl = el as HTMLElement;
        const computedStyle = window.getComputedStyle(htmlEl);

        // Force visibility and ensure text isn't hidden
        htmlEl.style.visibility = 'visible';
        htmlEl.style.opacity = computedStyle.opacity || '1';

        // Ensure text color is set
        if (htmlEl.style.color === '' && computedStyle.color) {
          htmlEl.style.color = computedStyle.color;
        }
      });
    },
  });

  return canvas.toDataURL('image/png');
}

/**
 * Downloads an image from a data URL
 */
export function downloadImage(dataUrl: string, filename: string = 'plinko-snapshot.png'): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  link.click();
}

/**
 * Shares an image using the Web Share API (with fallback to download)
 */
export async function shareImage(options: ShareOptions): Promise<boolean> {
  const {
    imageDataUrl,
    title = 'Plinko Game 🎯',
    text = 'Check out my Plinko game results!',
    filename = `plinko-${Date.now()}.png`,
  } = options;

  try {
    // Convert base64 to blob
    const response = await fetch(imageDataUrl);
    const blob = await response.blob();
    const file = new File([blob], filename, { type: 'image/png' });

    const shareData = {
      title,
      text,
      files: [file],
    };

    // Check if sharing is supported
    if (navigator.canShare && navigator.canShare(shareData)) {
      await navigator.share(shareData);
      return true;
    } else {
      // Fallback: download the image
      downloadImage(imageDataUrl, filename);
      return false;
    }
  } catch (error) {
    // User cancelled or error occurred
    if (error instanceof Error && error.name === 'AbortError') {
      // User cancelled, don't show error
      return false;
    }

    // Fallback: download the image
    console.error('Share failed:', error);
    downloadImage(imageDataUrl, filename);
    return false;
  }
}

/**
 * Creates a snapshot of a ShareCard and provides download/share options
 */
export async function snapshotShareCard(
  element: HTMLElement,
  options?: {
    username?: string;
    profit?: number;
    onSuccess?: () => void;
    onError?: (error: Error) => void;
  },
): Promise<{ imageUrl: string; download: () => void; share: () => Promise<boolean> }> {
  try {
    const imageUrl = await captureElement({ element });

    const download = () => {
      downloadImage(imageUrl, `plinko-highscore-${Date.now()}.png`);
    };

    const share = async () => {
      const { username = 'Player', profit = 0 } = options || {};
      return await shareImage({
        imageDataUrl: imageUrl,
        title: 'Plinko Game 🎯',
        text: `${username} made ${profit >= 0 ? '+' : ''}$${profit.toFixed(2)} in Plinko! 🎮`,
        filename: `plinko-highscore-${Date.now()}.png`,
      });
    };

    options?.onSuccess?.();

    return { imageUrl, download, share };
  } catch (error) {
    const err = error instanceof Error ? error : new Error('Failed to capture snapshot');
    options?.onError?.(err);
    throw err;
  }
}
