"use client";
import { createContext, useContext, type ReactNode } from "react";
import type { MaterialCategory } from "@/lib/paper-art-card";

const Categories=createContext<MaterialCategory[]>([]);
export const useMaterialCategories=()=>useContext(Categories);
export function MaterialCategories({categories,children}:{categories:MaterialCategory[];children:ReactNode}){
  return <Categories.Provider value={categories}>{children}</Categories.Provider>;
}

export function CardCategoryOptions() {
  return useMaterialCategories().map(category => (
    <option key={category.id} value={category.id}>{category.name}</option>
  ));
}
