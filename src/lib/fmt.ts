const ENT = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
/** Nombre entier à la française (« 1 756 »). */
export const ent = (n: number) => ENT.format(Math.round(n));
