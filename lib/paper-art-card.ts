export const paperArtCardCategories = ["text", "deity", "blessing"] as const;
export type PaperArtCardCategory = typeof paperArtCardCategories[number];

export const paperArtCardCategoryLabels: Record<PaperArtCardCategory, string> = {
  text: "文字卡",
  deity: "神明圖卡",
  blessing: "祝壽祈福圖卡"
};

export const maxPaperArtBatch = 20;
export const maxPaperArtReclassify = 100;
export const minPaperArtCardWidthCm = 2;
export const maxPaperArtCardWidthCm = 26;
