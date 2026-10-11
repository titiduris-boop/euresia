/** These publisher details require explicit approval before any public launch. */
export const PUBLICATION_DRAFT = {
  publisherIdentity: "À préciser : identité de l'éditeur ou raison sociale",
  publisherStatus: "À confirmer : édition non professionnelle ou activité professionnelle",
  publisherAddress: "À compléter selon le régime légal applicable",
  publisherContact: "À renseigner : adresse de contact fonctionnelle",
  publicationDirector: "À confirmer : responsable de la publication",
  dataController: "À identifier : responsable du traitement",
  dataContact: "À renseigner : email pour les demandes RGPD",
  retentionPolicy: "Durées de conservation à définir pour les comptes, réponses, journaux et sauvegardes",
  hostingPhone: "À confirmer auprès de Vercel",
  readyForPublicLaunch: false,
} as const;
