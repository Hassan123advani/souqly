import { Link } from 'react-router-dom';
import {
  Archive,
  Baby,
  Backpack,
  BatteryCharging,
  BedDouble,
  Bike,
  BookOpen,
  Camera,
  Car,
  Circle,
  Coffee,
  Crown,
  CookingPot,
  Droplets,
  Dumbbell,
  Egg,
  Feather,
  Flame,
  Flower2,
  Footprints,
  Gamepad2,
  Gem,
  Gift,
  Glasses,
  Headphones,
  Heart,
  House,
  Keyboard,
  Layers,
  Lamp,
  Laptop,
  Microwave,
  Notebook,
  Nut,
  Palette,
  PawPrint,
  PenTool,
  Pill,
  Plug,
  Puzzle,
  Ruler,
  Scissors,
  Shield,
  Shirt,
  ShoppingBasket,
  Smartphone,
  Sofa,
  Sparkle,
  Sparkles,
  Speaker,
  SprayCan,
  Square,
  Tablet,
  Tag,
  Tent,
  Trophy,
  Tv,
  UtensilsCrossed,
  Watch,
  Wheat,
  Wind,
  type LucideIcon,
} from 'lucide-react';
import type { CSSProperties } from 'react';
import { cn } from '@/lib/cn';
import { CategoryArt, hasCategoryArt } from './CategoryArt';

/**
 * Curated lucide registry for category `icon` names (D-040). Importing all of lucide would add
 * ~1,500 icons to the bundle; unknown names fall back to `Tag`.
 */
const ICONS: Record<string, LucideIcon> = {
  Archive,
  Crown,
  Layers,
  Baby,
  Backpack,
  BatteryCharging,
  BedDouble,
  Bike,
  Blender: Microwave,
  BookOpen,
  Camera,
  Car,
  Circle,
  Coffee,
  CookingPot,
  Droplets,
  Dumbbell,
  Egg,
  Feather,
  Flame,
  Flower2,
  Footprints,
  Gamepad2,
  Gem,
  Gift,
  Glasses,
  Headphones,
  Heart,
  Home: House,
  House,
  Keyboard,
  Lamp,
  Laptop,
  Microwave,
  Notebook,
  Nut,
  Palette,
  PawPrint,
  PenTool,
  Pill,
  Plug,
  Puzzle,
  Ruler,
  Scissors,
  Shield,
  Shirt,
  ShoppingBasket,
  Smartphone,
  Sofa,
  Sparkle,
  Sparkles,
  Speaker,
  SprayCan,
  Square,
  Tablet,
  Tag,
  Tent,
  Trophy,
  Tv,
  UtensilsCrossed,
  Watch,
  Wheat,
  Wind,
};

/** Icon names an admin can pick for a category (keys of the curated registry). */
export const CATEGORY_ICON_NAMES = Object.keys(ICONS);

/** Sub-categories that share one stored icon get their own distinct glyph (display-only override). */
const SLUG_ICONS: Record<string, string> = {
  'kids-clothing': 'Baby',
  'kurta-shalwar': 'Sparkle',
  'kurtas-kurtis': 'Flower2',
  'mens-tshirts': 'Layers',
  'womens-dresses': 'Crown',
  sportswear: 'Trophy',
  fashion: 'Shirt',
  electronics: 'Headphones',
  'home-and-kitchen': 'Lamp',
};

export function CategoryIcon({ name, slug, className }: { name?: string; slug?: string; className?: string }) {
  const Icon = (slug && ICONS[SLUG_ICONS[slug] ?? '']) || (name && ICONS[name]) || Tag;
  return <Icon className={className} aria-hidden />;
}

/** Arch-shaped icon tile (echoes the logo) used in the home row, menus and the categories page. */
export function CategoryTile({
  to,
  name,
  icon,
  color,
  size = 'md',
  className,
  onClick,
}: {
  onClick?: () => void;
  to: string;
  name: string;
  icon?: string;
  color?: string;
  size?: 'sm' | 'md';
  className?: string;
}) {
  // Top-level categories link to /c/<slug>; those get the 3D artwork, everything else keeps its icon.
  const slug = /^\/c\/([a-z0-9-]+)$/.exec(to)?.[1];
  const art = hasCategoryArt(slug) ? slug : undefined;
  const style = color ? ({ '--cat': color } as CSSProperties) : undefined;
  return (
    <Link
      to={to}
      onClick={onClick}
      style={style}
      className={cn(
        'group flex flex-col items-center gap-2 rounded-lg text-center outline-none focus-visible:ring-2 focus-visible:ring-ring',
        className,
      )}
    >
      <span
        className={cn(
          'relative grid place-items-center overflow-hidden rounded-2xl shadow-sm ring-1 ring-black/5 transition-[transform,box-shadow] duration-250 ease-souq dark:ring-white/10',
          'group-hover:-translate-y-0.5 group-hover:scale-105 group-hover:shadow-card group-active:scale-100',
          size === 'md' ? 'size-16 sm:size-[72px]' : 'size-14',
        )}
        style={{ background: 'linear-gradient(145deg, color-mix(in srgb, var(--cat, rgb(var(--primary))) 8%, white), color-mix(in srgb, var(--cat, rgb(var(--primary))) 22%, white))' }}
      >
        {art ? (
          <CategoryArt slug={art} className={cn('relative drop-shadow-sm', size === 'md' ? 'size-11 sm:size-12' : 'size-9')} />
        ) : (
          <CategoryIcon
            name={icon}
            className={cn('relative text-[color:var(--cat,rgb(var(--primary-700)))]', size === 'md' ? 'size-7' : 'size-6')}
          />
        )}
      </span>
      <span className={cn('line-clamp-2 font-semibold leading-tight text-fg', size === 'md' ? 'text-xs sm:text-[13px]' : 'text-xs')}>
        {name}
      </span>
    </Link>
  );
}
