import { carouselImageResponse } from "@/lib/home-carousel-data";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return carouselImageResponse((await params).id);
}
