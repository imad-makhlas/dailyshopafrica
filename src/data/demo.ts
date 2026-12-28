import type { Campaign, Category, Listing, ProviderKey } from "@/domain/catalog";

export const demoCategories: Category[] = [
  { slug: "maison", name: "Maison & déco", image: "/images/category-maison.webp" },
  { slug: "tech", name: "Tech & accessoires", image: "/images/category-tech.webp" },
  { slug: "beaute", name: "Beauté & bien-être", image: "/images/category-beaute.webp" },
  { slug: "lifestyle", name: "Mode & lifestyle", image: "/images/category-lifestyle.webp" },
];

type Item = [
  slug: string, name: string, category: number, price: number,
  provider: ProviderKey, description: string, features: string[],
];

const items: Item[] = [
  ["casque-studio", "Casque sans fil Studio", 1, 24900, "CODINAFRICA",
    "Un casque sans fil aux finitions graphite pour écouter de la musique, un podcast ou passer un appel.",
    ["Connexion Bluetooth", "Coussinets rembourrés", "Finition graphite"]],
  ["gourde-isotherme", "Gourde isotherme", 3, 8900, "ADCOMBO",
    "Une gourde à la finition ivoire mate, avec un bouchon à anse pour la garder à portée de main.",
    ["Bouchon à anse", "Finition mate", "Format réutilisable"]],
  ["lampe-aura", "Lampe de table Aura", 0, 18900, "CLICKDEALER",
    "Une lampe de table aux lignes douces, idéale sur une console ou en chevet.",
    ["Base arrondie en céramique", "Abat-jour écru", "Lumière d’ambiance"]],
  ["cabas-en-toile", "Cabas en toile", 3, 6500, "CODINAFRICA",
    "Un cabas en toile écrue à emporter au marché, au travail ou en balade.",
    ["Toile de coton", "Deux anses", "Coloris écru"]],
  ["enceinte-pocket", "Enceinte Bluetooth Pocket", 1, 14900, "ADCOMBO",
    "Une petite enceinte nomade habillée d’un tissu vert olive.",
    ["Connexion Bluetooth", "Format compact", "Coloris olive"]],
  ["housse-en-lin", "Housse de coussin en lin", 0, 7900, "CLICKDEALER",
    "Une housse en lin texturé dans une nuance naturelle, pour le canapé ou la chambre.",
    ["Lin texturé", "Format carré", "Coloris naturel"]],
  ["distributeur-ambre", "Distributeur de savon Ambré", 2, 5400, "CODINAFRICA",
    "Un flacon en verre ambré avec pompe à remplir de votre savon liquide.",
    ["Verre ambré", "Pompe réutilisable", "Flacon rechargeable"]],
  ["montre-digitale", "Montre digitale Forme", 3, 12900, "CLICKDEALER",
    "Une montre digitale à boîtier argenté et bracelet noir réglable.",
    ["Affichage digital", "Bracelet réglable", "Boîtier rectangulaire"]],
];

// These seeds were sampled from the bundled product photos at configuration time.
const demoPhotoColors: Record<string, string> = {
  "casque-studio": "#323232",
  "gourde-isotherme": "#eae4db",
  "lampe-aura": "#edd2b1",
  "cabas-en-toile": "#e5d8c8",
  "enceinte-pocket": "#2a2b17",
  "housse-en-lin": "#b8a794",
  "distributeur-ambre": "#8e4b06",
  "montre-digitale": "#141414",
};

export const demoListings: Listing[] = items.map(([slug, name, categoryIndex, price, provider, description, features], index) => {
  const category = demoCategories[categoryIndex];
  return {
    product: { slug, name, description, categorySlug: category.slug, features,
      media: [{ src: `/images/${slug}.webp`, alt: name, kind: "IMAGE", photoColor: demoPhotoColors[slug] }],
    },
    price, category, popular: index < 4, isNew: index >= 4,
    campaignSlug: slug === "casque-studio" || slug === "lampe-aura" ? slug : undefined,
    offer: { id: `demo-ci-${slug}`, provider, externalId: `DEMO-${index + 1}` },
  };
});

export const demoCampaigns: Record<string, Campaign> = {
  "casque-studio": {
    layout: "FEATURE", title: "Faites place à votre musique.",
    intro: "Du trajet du matin à la pause du soir, retrouvez vos albums et podcasts avec le casque sans fil Studio.",
    actionLabel: "Essayer le formulaire", background: "#222a30", foreground: "#f3f5f7", font: "SANS",
  },
  "lampe-aura": {
    layout: "EDITORIAL", title: "Une lumière douce, où vous voulez.",
    intro: "Sur une table de chevet ou près d’un fauteuil, la lampe Aura crée un coin où il fait bon s’attarder.",
    actionLabel: "Essayer le formulaire", background: "#efe3d3", foreground: "#392a21", font: "SERIF",
  },
};
