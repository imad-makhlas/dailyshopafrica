const fr = {
  home: "Accueil", skip: "Aller au contenu", search: "Rechercher un produit", submitSearch: "Lancer la recherche",
  navigation: "Navigation principale", searchStore: "Recherche dans la boutique",
  country: "Pays", language: "Langue", allCountries: "Tous les pays", soon: "Bientôt",
  allProducts: "Tous les produits", arrivals: "Nouveautés", seeArrivals: "Voir les nouveautés",
  shop: "Boutique", customerService: "Service client", help: "Aide & livraison", contact: "Contact",
  information: "Informations", privacy: "Confidentialité", terms: "Conditions générales", copyright: "Tous droits réservés.",
  brandDescription: "Des essentiels bien choisis pour le quotidien.", helpAndContact: "Aide et contact",
  hero: {
    selection: "La sélection DailyShop", line1: "Les essentiels,", line2: "bien choisis.",
    description: "Maison, tech, beauté et lifestyle. Des objets utiles et soignés, pour chaque jour.",
    explore: "Explorer la boutique", image: "Céramique et linge écru baignés de lumière naturelle",
  },
  homeSections: {
    categories: "Nos univers", explore: "Tout explorer", empty: "La sélection sera publiée ici.",
    popular: "Produits populaires", seeProducts: "Voir les produits", services: "Services de la boutique",
    localDelivery: "Livraison locale", deliveryTerms: "Conditions de livraison", payment: "Modes de paiement",
    cashOnDelivery: "Paiement à la livraison", paymentDetails: "Fonctionnement du paiement", help: "Aide & contact",
  },
  catalog: {
    breadcrumb: "Fil d’Ariane", filters: "Filtres des produits", search: "Rechercher", searchHint: "Ex. lampe, casque, cabas",
    category: "Catégorie", allCategories: "Toutes les catégories", sort: "Trier par", featured: "Notre sélection",
    priceAsc: "Prix croissant", priceDesc: "Prix décroissant", byCurrency: "par devise", filter: "Filtrer",
    product: "produit", empty: "Aucun produit ne correspond à ces filtres.", clear: "Effacer les filtres",
    pagination: "Pagination", previous: "Précédent", next: "Suivant", of: "sur", new: "Nouveau", imageComing: "Photo à venir",
  },
  product: {
    order: "Commander", details: "Les détails", highlights: "Points forts", perUnit: "par unité",
    suggestions: "À découvrir aussi", orderHeading: "Votre commande", gallery: "Galerie du produit",
    photo: "Photo", video: "Vidéo", missingPhoto: "Photo indisponible",
    enlarge: "Agrandir la photo", close: "Fermer la photo",
  },
  order: {
    previewNote: "Formulaire en aperçu. Utilisez des coordonnées fictives.", contact: "Coordonnées de commande",
    name: "Nom complet", nameHint: "Ex. Camille Dupont", phone: "Téléphone", city: "Ville", cityHint: "Votre ville",
    example: "Ex.", quantity: "Quantité", unitPrice: "Prix unitaire", total: "Total estimé",
    decrease: "Retirer une unité", increase: "Ajouter une unité",
    consent: "Autoriser l’enregistrement des paramètres de campagne pour ce test.", pending: "Un instant…", submit: "Continuer",
    invalid: "Vérifiez les champs, notamment le numéro de téléphone (8 à 15 chiffres) et la quantité.",
    unavailable: "Ce produit est indisponible dans ce pays.", retry: "Actualisez la page et essayez de nouveau.",
    done: "Aperçu terminé.", noOrder: "Aucune commande n’a été passée.", reference: "Référence", back: "Retour au catalogue",
  },
  notFound: { title: "Page introuvable", message: "Cette page est indisponible.", back: "Retour à la boutique" },
};

const en: typeof fr = {
  home: "Home", skip: "Skip to content", search: "Search for a product", submitSearch: "Search",
  navigation: "Main navigation", searchStore: "Search the store",
  country: "Country", language: "Language", allCountries: "All countries", soon: "Coming soon",
  allProducts: "All products", arrivals: "New arrivals", seeArrivals: "See new arrivals",
  shop: "Shop", customerService: "Customer service", help: "Help & delivery", contact: "Contact",
  information: "Information", privacy: "Privacy", terms: "Terms and conditions", copyright: "All rights reserved.",
  brandDescription: "Well-chosen essentials for everyday life.", helpAndContact: "Help and contact",
  hero: {
    selection: "The DailyShop edit", line1: "Everyday essentials,", line2: "well chosen.",
    description: "Home, tech, beauty and lifestyle. Thoughtfully chosen products for every day.",
    explore: "Explore the shop", image: "Ceramics and natural linen in soft daylight",
  },
  homeSections: {
    categories: "Shop by category", explore: "Explore all", empty: "The selection will appear here.",
    popular: "Popular products", seeProducts: "View products", services: "Store services",
    localDelivery: "Local delivery", deliveryTerms: "Delivery terms", payment: "Payment methods",
    cashOnDelivery: "Cash on delivery", paymentDetails: "How payment works", help: "Help & contact",
  },
  catalog: {
    breadcrumb: "Breadcrumb", filters: "Product filters", search: "Search", searchHint: "E.g. lamp, headphones, tote",
    category: "Category", allCategories: "All categories", sort: "Sort by", featured: "Featured",
    priceAsc: "Price low to high", priceDesc: "Price high to low", byCurrency: "by currency", filter: "Filter",
    product: "product", empty: "No products match these filters.", clear: "Clear filters",
    pagination: "Pagination", previous: "Previous", next: "Next", of: "of", new: "New", imageComing: "Photo coming soon",
  },
  product: {
    order: "Order now", details: "Product details", highlights: "Highlights", perUnit: "per unit",
    suggestions: "You may also like", orderHeading: "Your order", gallery: "Product gallery",
    photo: "Photo", video: "Video", missingPhoto: "Photo unavailable",
    enlarge: "Enlarge photo", close: "Close photo",
  },
  order: {
    previewNote: "Preview form. Please use fictional contact details.", contact: "Order contact details",
    name: "Full name", nameHint: "E.g. Camille Dupont", phone: "Phone number", city: "City", cityHint: "Your city",
    example: "E.g.", quantity: "Quantity", unitPrice: "Unit price", total: "Estimated total",
    decrease: "Remove one unit", increase: "Add one unit",
    consent: "Allow campaign details to be saved for this test.", pending: "Please wait…", submit: "Continue",
    invalid: "Check the fields, including the phone number (8 to 15 digits) and quantity.",
    unavailable: "This product is unavailable in this country.", retry: "Refresh the page and try again.",
    done: "Preview complete.", noOrder: "No order was placed.", reference: "Reference", back: "Back to the catalog",
  },
  notFound: { title: "Page not found", message: "This page is unavailable.", back: "Back to the shop" },
};

export const storefrontCopy = { fr, en };
export type StorefrontLanguage = keyof typeof storefrontCopy;
export type StorefrontCopy = typeof fr;
