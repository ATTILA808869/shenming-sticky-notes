import type { Document } from "@gltf-transform/core";

export type ModelInfo = { width: number; height: number; depth: number; bottom: number; triangles: number; materials: number; textures: number };
export const limits: { triangles: number; bytes: number; minWidthCm: number; maxWidthCm: number; maxHeightCm: number; textureSize: number };
export function readModel(bytes: Uint8Array): Promise<Document>;
export function describeModel(document: Document): ModelInfo;
export function checkModel(info: ModelInfo, widthCm: number): { errors: string[]; warnings: string[] };
export function optimizeModel(document: Document): Promise<Uint8Array>;
