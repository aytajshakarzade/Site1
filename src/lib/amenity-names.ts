import type { Amenity, L10n } from "./types";

export const AMENITY_NAMES: Record<Amenity, L10n> = {
  wifi: { az: "Wi-Fi", en: "Wi-Fi", ru: "Wi-Fi" },
  parking: { az: "Pulsuz parkinq", en: "Free parking", ru: "Бесплатная парковка" },
  pool: { az: "Hovuz", en: "Swimming pool", ru: "Бассейн" },
  kitchen: { az: "Mətbəx", en: "Kitchen", ru: "Кухня" },
  ac: { az: "Kondisioner", en: "Air conditioning", ru: "Кондиционер" },
  workspace: { az: "İş masası", en: "Dedicated workspace", ru: "Рабочее место" },
  mountain_view: { az: "Dağ mənzərəsi", en: "Mountain view", ru: "Вид на горы" },
  garden: { az: "Bağ", en: "Garden", ru: "Сад" },
  balcony: { az: "Balkon", en: "Balcony", ru: "Балкон" },
  bbq: { az: "Manqal", en: "Barbecue grill", ru: "Мангал" },
  fireplace: { az: "Buxarı", en: "Fireplace", ru: "Камин" },
};
