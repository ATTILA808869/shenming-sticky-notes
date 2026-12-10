import { prisma } from "@/lib/prisma";
import { paperArtAccessories } from "./paper-art-accessories";
import { paperArtCardCategories, paperArtCardCategoryLabels } from "./paper-art-card";

export const categoryPrefix = "paper-art:meta:category:";
export const accessoryPrefix = "paper-art:meta:accessory:";
export async function getMaterialCatalog() {
  const rows = await prisma.siteContent.findMany({ where: { key: { startsWith: "paper-art:meta:" } },
    select: {key:true,title:true,body:true}, orderBy:[{title:"asc"},{key:"asc"}] });
  const categories = [
    ...paperArtCardCategories.map(id=>({id:String(id),name:paperArtCardCategoryLabels[id]})),
    ...rows.filter(row=>row.key.startsWith(categoryPrefix)).map(row=>({id:row.key.slice(categoryPrefix.length),name:row.title}))
  ];
  const assignments=new Map(rows.map(row=>[row.key,row.body]));
  const accessories=paperArtAccessories.map(item=>{
    const category=assignments.get(accessoryPrefix+item.id);
    return {...item,category:categories.some(option=>option.id===category)?category!:item.category};
  });
  return {categories, accessories};
}
export async function materialCategoryExists(id:string) {
  if(paperArtCardCategories.some(category=>category===id))return true;
  return Boolean(await prisma.siteContent.findUnique({where:{key:categoryPrefix+id},select:{key:true}}));
}
