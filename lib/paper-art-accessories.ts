import registry from "./paper-art-accessories.json";

const root = "/paper-art-assets";

// 新配件用 `npm run paper-art:add` 登記到 paper-art-accessories.json；
// 模型與縮圖的檔名固定是 <id>.glb 與 <id>.webp。
export const paperArtAccessories = registry.map(({ id, name, widthCm }) => ({
  id,
  kind: "accessory" as const,
  category: "accessory",
  name,
  image: `${root}/${id}.webp`,
  model: `${root}/${id}.glb`,
  initialWidth: widthCm / 100,
  fixedSize: true
}));
