import gowCover from "../../trofy/assets/optimized/gow-cover.png";
import gowHero from "../../trofy/assets/optimized/gow-hero.png";
import ghostCover from "../../trofy/assets/optimized/ghost-cover.png";
import ghostHero from "../../trofy/assets/optimized/ghost-hero.png";
import spiderCover from "../../trofy/assets/optimized/spider-cover.png";
import spiderHero from "../../trofy/assets/optimized/spider-hero.png";
import eldenCover from "../../trofy/assets/optimized/elden-cover.png";
import eldenHero from "../../trofy/assets/optimized/elden-hero.png";
import horizonCover from "../../trofy/assets/optimized/horizon-cover.png";
import horizonHero from "../../trofy/assets/optimized/horizon-hero.png";

const images: Record<string, { cover: string; hero: string }> = {
  gow: { cover: gowCover, hero: gowHero }, ghost: { cover: ghostCover, hero: ghostHero },
  spider: { cover: spiderCover, hero: spiderHero }, elden: { cover: eldenCover, hero: eldenHero },
  horizon: { cover: horizonCover, hero: horizonHero },
};
export function gameImages(id: string) { return images[id]; }
