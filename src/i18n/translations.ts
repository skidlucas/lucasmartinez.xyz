export const languages = {
	en: "English",
	fr: "Français",
} as const;

export const decorativeLanguages = {
	kr: "한국어",
} as const;

export const languageLinks = {
	...languages,
	...decorativeLanguages,
} as const;

export const defaultLang = "en";

const defineTranslations = <
	TDefault extends Record<string, string>,
	TTranslations extends Record<string, Partial<Record<keyof TDefault, string>>>,
>(
	translations: TTranslations & { en: TDefault },
) => translations;

export const translations = defineTranslations({
	en: {
		"nav.now": "now",

		"hero.name": "lucas martinez",
		"hero.title": "software engineer",
		"hero.tagline": "trying to be the guy you can count on to get things done",

		"about.title": "about",
		"about.paragraph1":
			"software engineer based in the south of france with a preference for backend. i like solving problems and feeling useful.",
		"about.paragraph2":
			'when not <s>writing</s> prompting code, you can find me running, playing football or padel, gaming, <span class="nowrap"><span class="slice" data-text="reading">reading<i></i></span>,</span> or taking care of my daughters.',

		"experiences.title": "experiences",
		"experiences.graneet.title": "senior software engineer",
		"experiences.graneet.company": "graneet",
		"experiences.graneet.workmode": "remote",
		"experiences.graneet.period": "2024 – present",
		"experiences.graneet.description":
			"building erp tools for construction companies to replace excel chaos with real-time project management.",
		"experiences.lizee.title": "software engineer → lead",
		"experiences.lizee.company": "lizee",
		"experiences.lizee.workmode": "remote",
		"experiences.lizee.period": "2021 – 2024",
		"experiences.lizee.description":
			"managed the logistics platform for circular economy solutions. led a team of 4, helped brands like decathlon or maje launch rental or second hand services.",
		"experiences.mesdocteurs.title": "software engineer → lead",
		"experiences.mesdocteurs.company": "mesdocteurs",
		"experiences.mesdocteurs.workmode": "on site",
		"experiences.mesdocteurs.period": "2018 – 2021",
		"experiences.mesdocteurs.description":
			"built the core telemedicine platform. managed 2 people, shipped 24/7 teleconsultation features.",
		"experiences.sap.title": "junior software engineer",
		"experiences.sap.company": "sap labs france",
		"experiences.sap.workmode": "on site",
		"experiences.sap.period": "2017 – 2018",
		"experiences.sap.description":
			"research work on an information extractor for the c3isp eu cybersecurity project.",

		"education.title": "education",
		"education.polytech.degree": "engineering degree, computer science",
		"education.polytech.school": "polytech nice sophia",
		"education.polytech.period": "2014 – 2017",
		"education.polytech.specialization": "specialized in security",
		"education.iut.degree": "bachelor's degree, computer science",
		"education.iut.school": "iut aix-en-provence",
		"education.iut.period": "2012 – 2014",

		"projects.title": "projects",
		"projects.visit": "visit",
		"projects.grove.title": "grove",
		"projects.grove.description":
			"notes and tasks in one place, to replace notion and todoist. local-first, markdown, works offline. comes with an MCP server so my agents can read and write it too.",
		"projects.runway.title": "runway",
		"projects.runway.description":
			"personal envelope budget, heavily inspired by actual budget and compatible with its import/export. adds lots of small features and personal preferences. single-user: everyone deploys their own instance on their own cloudflare account.",
		"projects.cockpit.title": "cockpit",
		"projects.cockpit.description":
			"personal dashboard built on executor that follows each merge request from merge to production: pipelines, QA, releases. also starts code reviews and QA runs done by AI agents. replaces my daily tour of browser tabs.",
		"projects.re7.title": "re7",
		"projects.re7.description":
			"recipe manager for the household. all my own recipes in one place, in the same format. fully vibe coded, purely to scratch a personal itch.",
		"projects.hilo.title": "hilo",
		"projects.hilo.description":
			"browser extension that explains any highlighted text with AI. select text on a page, get a streamed contextual explanation without leaving the tab.",
		"projects.dropthing.title": "dropthing",
		"projects.dropthing.description":
			"file and snippet sharing project. mostly a learning playground and an excuse to learn Effect.",
		"projects.bara.title": "bara",
		"projects.bara.description":
			"patient and billing management system. built for my partner, mostly a learning project for me to explore technologies.",

		"contact.title": "contact",
		"contact.intro": "feel free to reach out.",
		"contact.email": "email",
		"contact.github": "github",
		"contact.linkedin": "linkedin",

		"footer.copyright": "all rights reserved.",

		"now.title": "now",
		"now.subtitle": "what i'm currently working on",
		"now.lastUpdated": "last updated",
		"now.lastUpdatedAt": "december 2026",
		"now.work.title": "work",
		"now.work.content": "building new features at graneet",
		"now.learning.title": "learning",
		"now.learning.content": "Effect, and effect/ui",
		"now.stack.title": "stack",
		"now.stack.content": "typescript, react, nestjs, postgresql",
		"now.reading.title": "reading",
		"now.reading.content": "a lot of comic books, slam dunk",
		"now.projects.title": "side projects",
		"now.projects.content":
			"mainly grove, and moving my other apps from react to effect/ui",
		"now.personal.title": "personal",
		"now.personal.content": "playing gta 6",
		"now.inspired.title": "inspired by",
		"notFound.title": "not found",
		"notFound.description": "this page doesn't exist.",
	},
	fr: {
		"nav.now": "now",

		"hero.name": "lucas martinez",

		"about.title": "à propos",
		"about.paragraph1":
			"software engineer basé dans le sud de la france avec une préférence pour le backend. j'aime résoudre des problèmes et me sentir utile.",
		"about.paragraph2":
			'quand je <s>n\'écris</s> ne prompte pas de code, tu pourras me trouver en train de courir, jouer au foot ou au padel, aux jeux vidéo, <span class="nowrap"><span class="slice" data-text="lire">lire<i></i></span>,</span> ou m\'occuper de mes filles.',

		"experiences.title": "expériences",
		"experiences.graneet.title": "senior software engineer",
		"experiences.graneet.company": "graneet",
		"experiences.graneet.workmode": "télétravail",
		"experiences.graneet.period": "2024 – aujourd'hui",
		"experiences.graneet.description":
			"construction d'un logiciel de gestion pour les entreprises du bâtiment afin de remplacer le chaos excel par de la gestion de projet en temps réel.",
		"experiences.lizee.title": "software engineer → lead",
		"experiences.lizee.company": "lizee",
		"experiences.lizee.workmode": "télétravail",
		"experiences.lizee.period": "2021 – 2024",
		"experiences.lizee.description":
			"gestion de la plateforme logistique pour des solutions d'économie circulaire. management de 4 personnes, accompagnement de marques comme decathlon, maje pour lancer leurs services de location ou de seconde main.",
		"experiences.mesdocteurs.title": "software engineer → lead",
		"experiences.mesdocteurs.company": "mesdocteurs",
		"experiences.mesdocteurs.workmode": "sur site",
		"experiences.mesdocteurs.period": "2018 – 2021",
		"experiences.mesdocteurs.description":
			"construction de la plateforme de télémédecine principale. management de 2 personnes, livraison de fonctionnalités de téléconsultation 24/7.",
		"experiences.sap.title": "junior software engineer",
		"experiences.sap.company": "sap labs france",
		"experiences.sap.workmode": "sur site",
		"experiences.sap.period": "2017 – 2018",
		"experiences.sap.description":
			"travail de recherche sur un extracteur d'information pour le projet européen de cybersécurité c3isp.",

		"education.title": "formation",
		"education.polytech.degree": "diplôme d'ingénieur, informatique",
		"education.polytech.school": "polytech nice sophia",
		"education.polytech.period": "2014 – 2017",
		"education.polytech.specialization": "spécialisé en sécurité",
		"education.iut.degree": "dut, informatique",
		"education.iut.school": "iut aix-en-provence",
		"education.iut.period": "2012 – 2014",

		"projects.title": "projets",
		"projects.visit": "visiter",
		"projects.grove.title": "grove",
		"projects.grove.description":
			"notes et tâches au même endroit, pour remplacer notion et todoist. local-first, markdown, fonctionne hors ligne. avec un serveur MCP pour que mes agents puissent aussi y lire et écrire.",
		"projects.runway.title": "runway",
		"projects.runway.description":
			"budget par enveloppes perso, très inspiré d'actual budget et compatible avec son import/export. ajoute plein de petites fonctionnalités et de préférences perso. mono-utilisateur : chacun déploie sa propre instance sur son propre compte cloudflare.",
		"projects.cockpit.title": "cockpit",
		"projects.cockpit.description":
			"tableau de bord perso, fait avec executor, qui suit chaque merge request, du merge à la mise en prod : pipelines, QA, déploiements. lance aussi des reviews et des QA faites par des agents IA. remplace ma tournée quotidienne des onglets.",
		"projects.re7.title": "re7",
		"projects.re7.description":
			"gestion de recettes pour le foyer. toutes mes recettes au même endroit, avec le même format. entièrement vibecodé, uniquement pour un besoin perso.",
		"projects.hilo.title": "hilo",
		"projects.hilo.description":
			"extension navigateur qui explique tout texte surligné avec de l'IA. sélectionnez du texte et obtenez une explication contextuelle en streaming sans quitter l'onglet.",
		"projects.dropthing.title": "dropthing",
		"projects.dropthing.description":
			"projet pour partager des fichiers, des snippets, etc. surtout un projet d'apprentissage et un prétexte pour apprendre Effect.",
		"projects.bara.title": "bara",
		"projects.bara.description":
			"système de gestion de patientèle et de facturation. créé pour ma compagne, principalement un projet pédagogique pour explorer des techno",

		"contact.title": "contact",
		"contact.intro": "n'hésitez pas à me contacter.",
		"contact.email": "email",
		"contact.github": "github",
		"contact.linkedin": "linkedin",

		"footer.copyright": "tous droits réservés.",
	},
} as const);

export type TranslationKey = keyof typeof translations.en;
export type Language = keyof typeof languages;
export type LanguageLink = keyof typeof languageLinks;

export function useTranslations(lang: Language = defaultLang) {
	return function t(key: TranslationKey): string {
		const langTranslations = translations[lang] as Record<string, string>;
		const defaultTranslations = translations[defaultLang] as Record<
			string,
			string
		>;
		return langTranslations[key] || defaultTranslations[key];
	};
}
