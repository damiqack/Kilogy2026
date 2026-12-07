/**
 * About page copy, from Kilogy's "Website Content & Legal Framework" document (page 1).
 * Edit the wording here; layout lives in About.tsx.
 */

export const ABOUT_HERO = {
  title: "Simplifying Global Logistics Through Intelligent Technology",
  body: "Global logistics should not require businesses to manage dozens of disconnected platforms, manually compare shipping options, or struggle to understand the status of their shipments.",
};

export const ABOUT_INTRO = [
  "KILOGY is building an AI-powered, API-first global logistics platform designed to connect logistics providers, freight services, warehouses, transportation networks and business systems through a unified digital environment.",
  "Our vision is to help businesses manage their logistics operations with greater visibility, efficiency and control—regardless of the number of providers, transport modes or markets involved.",
];

export const MISSION = "To simplify global logistics by connecting fragmented systems, automating operational workflows and transforming logistics data into actionable intelligence.";
export const VISION = "To become a trusted digital operating system for global logistics, enabling businesses to connect, manage, monitor and optimize their supply chains through one intelligent platform.";

export const CHALLENGE = {
  body: "Global logistics involves numerous stakeholders, systems and processes. Businesses often need to navigate separate carrier portals, freight forwarders, warehouse management systems, tracking tools, documentation processes and payment workflows.",
  lead: "This fragmentation can result in:",
  points: [
    "Limited visibility across multiple logistics providers.",
    "Time-consuming rate comparisons and shipment coordination.",
    "Disconnected inventory, warehouse and distribution information.",
    "Manual data entry and inconsistent operational records.",
    "Difficulties anticipating delays and supply chain disruptions.",
    "Limited access to actionable logistics performance analytics.",
  ],
  close: "KILOGY aims to address these challenges through unified data, interoperable systems, workflow automation and AI-assisted decision-making.",
};

export const SOLUTION_INTRO = "KILOGY is designed as a centralized logistics orchestration platform connecting logistics operations through standardized APIs, a unified data model and intelligent management tools.";

export const SOLUTIONS = [
  { title: "Unified Logistics Control Tower", body: "Manage shipments, orders, carriers, warehouses, delivery events and operational exceptions through a centralized dashboard." },
  { title: "Multi-Carrier and API Integration", body: "Connect compatible logistics providers, freight platforms, transportation systems and warehouse management solutions through a modular integration architecture." },
  { title: "Intelligent Freight Pricing", body: "Compare available shipping options, rates, service levels and transit estimates when supported by connected providers." },
  { title: "AI-Assisted Routing and Decision-Making", body: "Evaluate transportation options using configurable criteria such as cost, transit time, reliability, capacity, risk and sustainability." },
  { title: "Shipment Tracking and Visibility", body: "Consolidate shipment milestones and tracking events from supported providers into a unified shipment record." },
  { title: "Inventory and Distribution Management", body: "Support inventory visibility, warehouse allocation, order fulfillment, stock monitoring and distribution planning." },
  { title: "Predictive Logistics Intelligence", body: "Develop capabilities to identify potential delays, exceptions and operational risks using available data." },
  { title: "Analytics and Performance Management", body: "Monitor key performance indicators, identify operational bottlenecks and support evidence-based logistics decisions." },
  { title: "Transaction and Payment Connectivity", body: "Integrate compatible payment services and transaction workflows where commercially, technically and legally available." },
  { title: "Enterprise Connectivity", body: "Enable connections with ERP, e-commerce, warehouse management, order management and other business systems." },
];

export const HOW = {
  tagline: "Connect. Compare. Optimize. Execute. Monitor. Improve.",
  steps: [
    "Connect supported logistics providers and business systems.",
    "Consolidate relevant rates, shipment data and operational information.",
    "Evaluate logistics options using business rules and available intelligence.",
    "Allow authorized users to select or approve an option.",
    "Submit bookings or transactions through supported integrations.",
    "Monitor shipment progress and operational exceptions.",
    "Analyze results to improve future decisions.",
  ],
  note: "The availability of each action depends on provider API capabilities, commercial agreements, permissions and market coverage.",
};

export const AUDIENCE = [
  "Small and medium-sized businesses", "Importers and exporters", "E-commerce businesses and retailers", "Manufacturers and distributors",
  "Freight forwarders and logistics operators", "Supply chain and procurement teams", "Businesses managing international shipments",
  "Organizations seeking greater supply chain visibility",
];

export const PRINCIPLES = [
  { title: "Interoperability", body: "Connect systems rather than force businesses to replace every existing tool." },
  { title: "Intelligence", body: "Use analytics and AI to improve decisions where sufficient data is available." },
  { title: "Transparency", body: "Present relevant pricing, service, shipment and performance information clearly." },
  { title: "Scalability", body: "Build modular architecture that can support additional providers, transport modes and markets." },
  { title: "Responsibility", body: "Design for security, privacy, operational resilience and more efficient resource utilization." },
];

export const AMBITION = [
  "KILOGY's initial strategic interests include international trade routes connecting Canada, Africa and other global markets. Our long-term ambition is to support a broader international logistics ecosystem through partnerships, technology integration and scalable infrastructure.",
  "We recognize that global logistics depends on local expertise, reliable partners and compliance with the rules applicable to each shipment and jurisdiction.",
];

export const COMMITMENT = "We aim to make logistics operations easier to understand, coordinate and optimize through a unified digital experience.";

/** Contact details (emails confirmed at the 11/9 meeting). */
export const CONTACT = {
  businessEmail: "contact@kilogy.co",
  companyEmail: "contact@kimuntupower.com",
  privacyEmail: "contact@kimuntupower.com",
  securityEmail: "contact@kimuntupower.com",
  website: "https://www.kilogy.co",
};

/** French version of the About page. To be reviewed by a native speaker before launch. */
const ABOUT_FR = {
  ABOUT_HERO: {
    title: "Simplifier la logistique mondiale grâce à une technologie intelligente",
    body: "La logistique mondiale ne devrait pas obliger les entreprises à gérer des dizaines de plateformes déconnectées, à comparer manuellement les options d'expédition ou à peiner à connaître l'état de leurs envois.",
  },
  ABOUT_INTRO: [
    "KILOGY développe une plateforme logistique mondiale propulsée par l'IA et axée sur les API, conçue pour relier les fournisseurs logistiques, les services de fret, les entrepôts, les réseaux de transport et les systèmes d'entreprise dans un environnement numérique unifié.",
    "Notre vision est d'aider les entreprises à gérer leurs opérations logistiques avec plus de visibilité, d'efficacité et de contrôle, quel que soit le nombre de fournisseurs, de modes de transport ou de marchés concernés.",
  ],
  MISSION: "Simplifier la logistique mondiale en reliant des systèmes fragmentés, en automatisant les processus opérationnels et en transformant les données logistiques en informations exploitables.",
  VISION: "Devenir un système d'exploitation numérique de confiance pour la logistique mondiale, permettant aux entreprises de connecter, gérer, surveiller et optimiser leurs chaînes d'approvisionnement grâce à une plateforme intelligente.",
  CHALLENGE: {
    body: "La logistique mondiale implique de nombreux intervenants, systèmes et processus. Les entreprises doivent souvent naviguer entre des portails de transporteurs, des transitaires, des systèmes de gestion d'entrepôt, des outils de suivi, des processus documentaires et des flux de paiement distincts.",
    lead: "Cette fragmentation peut entraîner :",
    points: [
      "Une visibilité limitée sur plusieurs fournisseurs logistiques.",
      "Des comparaisons de tarifs et une coordination des envois chronophages.",
      "Des données d'inventaire, d'entreposage et de distribution déconnectées.",
      "Une saisie manuelle et des dossiers opérationnels incohérents.",
      "De la difficulté à anticiper les retards et les perturbations.",
      "Un accès limité à des analyses de performance logistique exploitables.",
    ],
    close: "KILOGY vise à relever ces défis grâce à des données unifiées, des systèmes interopérables, l'automatisation des processus et une prise de décision assistée par l'IA.",
  },
  SOLUTION_INTRO: "KILOGY est conçue comme une plateforme centralisée d'orchestration logistique qui relie les opérations grâce à des API normalisées, un modèle de données unifié et des outils de gestion intelligents.",
  SOLUTIONS: [
    { title: "Tour de contrôle logistique unifiée", body: "Gérez les envois, commandes, transporteurs, entrepôts, événements de livraison et exceptions depuis un tableau de bord centralisé." },
    { title: "Intégration multitransporteurs et API", body: "Connectez fournisseurs logistiques, plateformes de fret, systèmes de transport et solutions de gestion d'entrepôt grâce à une architecture d'intégration modulaire." },
    { title: "Tarification intelligente du fret", body: "Comparez les options d'expédition, tarifs, niveaux de service et délais de transit lorsque les fournisseurs connectés le permettent." },
    { title: "Itinéraires et décisions assistés par l'IA", body: "Évaluez les options de transport selon des critères configurables : coût, délai, fiabilité, capacité, risque et durabilité." },
    { title: "Suivi et visibilité des envois", body: "Regroupez les étapes et événements de suivi des fournisseurs pris en charge dans un dossier d'envoi unifié." },
    { title: "Gestion des stocks et de la distribution", body: "Soutenez la visibilité des stocks, l'allocation aux entrepôts, l'exécution des commandes et la planification de la distribution." },
    { title: "Intelligence logistique prédictive", body: "Développez la capacité de repérer les retards, exceptions et risques opérationnels à partir des données disponibles." },
    { title: "Analytique et gestion de la performance", body: "Suivez les indicateurs clés, repérez les goulots d'étranglement et appuyez vos décisions logistiques sur des données." },
    { title: "Connectivité des transactions et paiements", body: "Intégrez des services de paiement et des flux de transactions compatibles lorsque c'est possible sur les plans commercial, technique et juridique." },
    { title: "Connectivité d'entreprise", body: "Reliez les systèmes ERP, de commerce électronique, de gestion d'entrepôt, de gestion des commandes et autres systèmes d'affaires." },
  ],
  HOW: {
    tagline: "Connecter. Comparer. Optimiser. Exécuter. Surveiller. Améliorer.",
    steps: [
      "Connecter les fournisseurs logistiques et systèmes d'entreprise pris en charge.",
      "Regrouper les tarifs, données d'envoi et informations opérationnelles pertinentes.",
      "Évaluer les options logistiques selon les règles d'affaires et l'information disponible.",
      "Permettre aux utilisateurs autorisés de choisir ou d'approuver une option.",
      "Soumettre les réservations ou transactions par les intégrations prises en charge.",
      "Surveiller la progression des envois et les exceptions.",
      "Analyser les résultats pour améliorer les décisions futures.",
    ],
    note: "La disponibilité de chaque action dépend des capacités des API des fournisseurs, des ententes commerciales, des autorisations et de la couverture des marchés.",
  },
  AUDIENCE: [
    "Petites et moyennes entreprises", "Importateurs et exportateurs", "Commerçants et entreprises de commerce électronique", "Fabricants et distributeurs",
    "Transitaires et exploitants logistiques", "Équipes d'approvisionnement et de chaîne logistique", "Entreprises qui gèrent des envois internationaux",
    "Organisations qui veulent plus de visibilité sur leur chaîne d'approvisionnement",
  ],
  PRINCIPLES: [
    { title: "Interopérabilité", body: "Relier les systèmes plutôt que d'obliger les entreprises à remplacer leurs outils." },
    { title: "Intelligence", body: "Utiliser l'analytique et l'IA pour améliorer les décisions lorsque les données le permettent." },
    { title: "Transparence", body: "Présenter clairement les prix, services, envois et performances." },
    { title: "Évolutivité", body: "Bâtir une architecture modulaire qui accueille de nouveaux fournisseurs, modes et marchés." },
    { title: "Responsabilité", body: "Concevoir pour la sécurité, la confidentialité, la résilience et une meilleure utilisation des ressources." },
  ],
  AMBITION: [
    "Les intérêts stratégiques initiaux de KILOGY comprennent les routes commerciales reliant le Canada, l'Afrique et d'autres marchés mondiaux. À long terme, nous souhaitons soutenir un écosystème logistique international plus large grâce à des partenariats, à l'intégration technologique et à une infrastructure évolutive.",
    "Nous reconnaissons que la logistique mondiale repose sur l'expertise locale, des partenaires fiables et le respect des règles applicables à chaque envoi et à chaque territoire.",
  ],
  COMMITMENT: "Nous voulons rendre les opérations logistiques plus faciles à comprendre, à coordonner et à optimiser grâce à une expérience numérique unifiée.",
};

const ABOUT_EN = { ABOUT_HERO, ABOUT_INTRO, MISSION, VISION, CHALLENGE, SOLUTION_INTRO, SOLUTIONS, HOW, AUDIENCE, PRINCIPLES, AMBITION, COMMITMENT };
export const aboutCopy = (lang: "en" | "fr") => (lang === "fr" ? ABOUT_FR : ABOUT_EN);
