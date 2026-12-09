/** Mirrors public.create_reservation() — display only. The server/database computes the authoritative price. */
export const SERVICE_FEE_RATE = 0.1;
export function quote(pricePerNight: number, nights: number) {
  const subtotal = Math.round(pricePerNight * nights * 100) / 100;
  const serviceFee = Math.round(subtotal * SERVICE_FEE_RATE * 100) / 100;
  return { nights, subtotal, serviceFee, total: Math.round((subtotal + serviceFee) * 100) / 100 };
}
