import { paperArtCardCategories, paperArtCardCategoryLabels } from "@/lib/paper-art-card";

export function CardCategoryOptions() {
  return paperArtCardCategories.map(category => (
    <option key={category} value={category}>{paperArtCardCategoryLabels[category]}</option>
  ));
}
