import { buildProfileBadgesV1, type ProfileBadgeFactsV1 } from "./profile-presentation-v1";

export const PROFILE_BADGE_CATEGORIES_V14 = [
  {key:"sessions",label:"Sessions & découverte",description:"Entretiens ta curiosité en multipliant les sessions."},
  {key:"knowledge",label:"Connaissances",description:"Explore toujours plus de nouvelles notions."},
  {key:"streak",label:"Régularité",description:"Reviens apprendre au fil des jours."},
  {key:"level",label:"Niveaux",description:"Continue de gagner des XP et des niveaux."},
  {key:"duels",label:"Duels",description:"Mesure-toi à tes amis et progresse."},
  {key:"daily",label:"Défi du jour",description:"Relève les défis, accumule des réponses justes."},
] as const;
export type ProfileBadgeCategoryV14=typeof PROFILE_BADGE_CATEGORIES_V14[number]["key"];
export type ProfileBadgeIconV14="zap"|"book"|"flame"|"mountain"|"swords"|"crown"|"calendar"|"check"|"target";
export type ProfileBadgeViewV14={
  key:string;title:string;description:string;asset:string|null;icon:ProfileBadgeIconV14|null;
  category:ProfileBadgeCategoryV14;target:number;value:number;unlocked:boolean;progress:number;progressLabel:string;
};
export type ProfileBadgeFactsV14=ProfileBadgeFactsV1 & {
  completedDailyChallenges:number; perfectDailyChallenges:number; dailyCorrectAnswers:number;
};
type MetricV14=keyof ProfileBadgeFactsV14;
type MilestoneV14={
  key:string;title:string;description:string;metric:MetricV14;target:number;icon:ProfileBadgeIconV14;
  category:ProfileBadgeCategoryV14;unit:string;
};

/** Exactly thirty additional milestones, all backed by non-decreasing server facts.
 * No new badge relies on V0.1 vs C4 numeric comparability or on mastery that can decay.
 */
export const PROFILE_BADGE_DEFINITIONS_V14=[
  {key:"sessions-5",title:"Premiers élans",description:"Termine 5 Sessions Express.",metric:"completedExpressSessions",target:5,icon:"zap",category:"sessions",unit:"sessions Express"},
  {key:"sessions-10",title:"Élan durable",description:"Termine 10 Sessions Express.",metric:"completedExpressSessions",target:10,icon:"zap",category:"sessions",unit:"sessions Express"},
  {key:"sessions-25",title:"Rendez-vous du savoir",description:"Termine 25 Sessions Express.",metric:"completedExpressSessions",target:25,icon:"zap",category:"sessions",unit:"sessions Express"},
  {key:"sessions-50",title:"Marathon des idées",description:"Termine 50 Sessions Express.",metric:"completedExpressSessions",target:50,icon:"zap",category:"sessions",unit:"sessions Express"},
  {key:"knowledge-75",title:"Collectionneur",description:"Découvre 75 connaissances.",metric:"totalKnown",target:75,icon:"book",category:"knowledge",unit:"connaissances découvertes"},
  {key:"knowledge-100",title:"Cent savoirs",description:"Découvre 100 connaissances.",metric:"totalKnown",target:100,icon:"book",category:"knowledge",unit:"connaissances découvertes"},
  {key:"knowledge-200",title:"Grand explorateur",description:"Découvre 200 connaissances.",metric:"totalKnown",target:200,icon:"book",category:"knowledge",unit:"connaissances découvertes"},
  {key:"knowledge-300",title:"Encyclopédie",description:"Découvre 300 connaissances.",metric:"totalKnown",target:300,icon:"book",category:"knowledge",unit:"connaissances découvertes"},
  {key:"streak-14",title:"Deux semaines de feu",description:"Atteins une série de 14 jours.",metric:"longestStreak",target:14,icon:"flame",category:"streak",unit:"jours de record"},
  {key:"streak-21",title:"Habitude solide",description:"Atteins une série de 21 jours.",metric:"longestStreak",target:21,icon:"flame",category:"streak",unit:"jours de record"},
  {key:"streak-30",title:"Un mois d'élan",description:"Atteins une série de 30 jours.",metric:"longestStreak",target:30,icon:"flame",category:"streak",unit:"jours de record"},
  {key:"streak-60",title:"Inébranlable",description:"Atteins une série de 60 jours.",metric:"longestStreak",target:60,icon:"flame",category:"streak",unit:"jours de record"},
  {key:"level-10",title:"Décollage",description:"Atteins le niveau 10.",metric:"level",target:10,icon:"mountain",category:"level",unit:"niveau"},
  {key:"level-15",title:"En orbite",description:"Atteins le niveau 15.",metric:"level",target:15,icon:"mountain",category:"level",unit:"niveau"},
  {key:"level-20",title:"Haut sommet",description:"Atteins le niveau 20.",metric:"level",target:20,icon:"mountain",category:"level",unit:"niveau"},
  {key:"level-30",title:"Constellation",description:"Atteins le niveau 30.",metric:"level",target:30,icon:"mountain",category:"level",unit:"niveau"},
  {key:"duels-5",title:"Face-à-face",description:"Termine 5 duels.",metric:"completedDuels",target:5,icon:"swords",category:"duels",unit:"duels terminés"},
  {key:"duels-20",title:"L'arène",description:"Termine 20 duels.",metric:"completedDuels",target:20,icon:"swords",category:"duels",unit:"duels terminés"},
  {key:"duels-50",title:"Vétéran des duels",description:"Termine 50 duels.",metric:"completedDuels",target:50,icon:"swords",category:"duels",unit:"duels terminés"},
  {key:"duel-wins-5",title:"Palmarès",description:"Remporte 5 duels.",metric:"wonDuels",target:5,icon:"crown",category:"duels",unit:"duels remportés"},
  {key:"duel-wins-15",title:"Tacticien",description:"Remporte 15 duels.",metric:"wonDuels",target:15,icon:"crown",category:"duels",unit:"duels remportés"},
  {key:"duel-wins-30",title:"Champion des idées",description:"Remporte 30 duels.",metric:"wonDuels",target:30,icon:"crown",category:"duels",unit:"duels remportés"},
  {key:"daily-1",title:"Premier défi",description:"Termine un défi du jour.",metric:"completedDailyChallenges",target:1,icon:"calendar",category:"daily",unit:"défis terminés"},
  {key:"daily-7",title:"Sept défis",description:"Termine 7 défis du jour, pas forcément consécutifs.",metric:"completedDailyChallenges",target:7,icon:"calendar",category:"daily",unit:"défis terminés"},
  {key:"daily-30",title:"Trente défis",description:"Termine 30 défis du jour, pas forcément consécutifs.",metric:"completedDailyChallenges",target:30,icon:"calendar",category:"daily",unit:"défis terminés"},
  {key:"daily-100",title:"Cent défis",description:"Termine 100 défis du jour, pas forcément consécutifs.",metric:"completedDailyChallenges",target:100,icon:"calendar",category:"daily",unit:"défis terminés"},
  {key:"perfect-daily-1",title:"Sept sur sept",description:"Obtiens 7 bonnes réponses sur un défi du jour.",metric:"perfectDailyChallenges",target:1,icon:"check",category:"daily",unit:"défis parfaits"},
  {key:"perfect-daily-10",title:"Sans-faute confirmé",description:"Réussis 10 défis du jour avec 7 bonnes réponses.",metric:"perfectDailyChallenges",target:10,icon:"check",category:"daily",unit:"défis parfaits"},
  {key:"daily-correct-25",title:"L'œil juste",description:"Cumule 25 bonnes réponses aux défis du jour.",metric:"dailyCorrectAnswers",target:25,icon:"target",category:"daily",unit:"bonnes réponses"},
  {key:"daily-correct-100",title:"Précision remarquable",description:"Cumule 100 bonnes réponses aux défis du jour.",metric:"dailyCorrectAnswers",target:100,icon:"target",category:"daily",unit:"bonnes réponses"},
] as const satisfies readonly MilestoneV14[];

export function buildProfileBadgesV14(facts:ProfileBadgeFactsV14):ProfileBadgeViewV14[]{
  const base=buildProfileBadgesV1(facts);
  const extra=PROFILE_BADGE_DEFINITIONS_V14.map(definition=>{
    const raw=facts[definition.metric];
    if(typeof raw!=="number"||!Number.isFinite(raw)||raw<0)throw new Error("Statistiques de badges invalides.");
    const value=Math.min(Math.floor(raw),definition.target);
    return {
      key:definition.key,title:definition.title,description:definition.description,asset:`/brand/badges/profile-v14/${definition.key}.webp`,
      icon:definition.icon,category:definition.category,target:definition.target,
      value,unlocked:raw>=definition.target,progress:value/definition.target,
      progressLabel:`${value} / ${definition.target} ${definition.unit}`,
    };
  });
  return [...base,...extra];
}
