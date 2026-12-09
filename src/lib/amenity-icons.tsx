import { Wifi, Car, Waves, CookingPot, AirVent, Laptop, Mountain, Flower2, DoorOpen, Flame, Beef, type LucideIcon } from "lucide-react";
import type { Amenity } from "./types";

export const AMENITY_ICONS: Record<Amenity, LucideIcon> = {
  wifi: Wifi,
  parking: Car,
  pool: Waves,
  kitchen: CookingPot,
  ac: AirVent,
  workspace: Laptop,
  mountain_view: Mountain,
  garden: Flower2,
  balcony: DoorOpen,
  bbq: Beef,
  fireplace: Flame,
};
