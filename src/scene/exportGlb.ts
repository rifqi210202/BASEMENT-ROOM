import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

export interface GlbExportResult {
  filename: string;
  byteLength: number;
  meshCount: number;
  isValidGlb: boolean;
}

const GLB_MAGIC_HEADER = 0x46546c67; // ASCII "glTF" in little-endian

/**
 * Exports the provided Three.js Group into a standard binary .GLB file with all
 * procedural CanvasTextures embedded directly inside the GLB binary chunk.
 */
export async function exportGroupToGlb(
  targetGroup: THREE.Object3D,
  filename = 'basement-b1-23x29m.glb',
  options: { onlyVisible?: boolean } = {}
): Promise<GlbExportResult> {
  const exporter = new GLTFExporter();
  const onlyVisible = options.onlyVisible ?? true;

  let meshCount = 0;
  targetGroup.traverse((child) => {
    if (child instanceof THREE.Mesh && (!onlyVisible || isEffectivelyVisible(child, targetGroup))) {
      meshCount += 1;
    }
  });

  const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
    exporter.parse(
      targetGroup,
      (result) => {
        if (result instanceof ArrayBuffer) {
          resolve(result);
        } else {
          reject(new Error('GLTFExporter tidak menghasilkan binary ArrayBuffer.'));
        }
      },
      (error) => {
        reject(error instanceof Error ? error : new Error(String(error)));
      },
      {
        binary: true,
        onlyVisible,
        truncateDrawRange: true,
        maxTextureSize: 2048,
      }
    );
  });

  const headerView = new DataView(buffer);
  const magic = buffer.byteLength >= 12 ? headerView.getUint32(0, true) : 0;
  const isValidGlb = magic === GLB_MAGIC_HEADER && buffer.byteLength > 100;

  if (!isValidGlb) {
    throw new Error('Header binary GLB tidak valid.');
  }

  const blob = new Blob([buffer], { type: 'model/gltf-binary' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Clean up object URL after download initiation
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);

  return {
    filename,
    byteLength: buffer.byteLength,
    meshCount,
    isValidGlb,
  };
}

function isEffectivelyVisible(obj: THREE.Object3D, stopAt: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (!cur.visible) return false;
    if (cur === stopAt) break;
    cur = cur.parent;
  }
  return true;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
