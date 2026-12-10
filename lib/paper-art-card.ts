export const paperArtCardCategories = ["text", "deity", "blessing", "accessory"] as const;
export type PaperArtCardCategory = string;
export type MaterialCategory = { id: string; name: string };

export const paperArtCardCategoryLabels: Record<PaperArtCardCategory, string> = {
  text: "文字卡",
  deity: "神明圖卡",
  blessing: "祝壽祈福圖卡",
  accessory: "裝飾配件區"
};

export const maxPaperArtBatch = 20;
export const maxPaperArtReclassify = 100;
export const minPaperArtCardWidthCm = 2;
export const maxPaperArtCardWidthCm = 26;
