import type { TranslationKey, useTranslations } from "../i18n/translations";

type Translator = ReturnType<typeof useTranslations>;

type LocalizedFields<TField extends string> = Record<TField, TranslationKey>;

export const skills = [
	"typescript",
	"effect",
	"nestjs",
	"react",
	"postgresql",
	"aws",
	"cloudflare",
	"git",
	"datadog",
	"ci/cd",
] as const;

const experiences = [
	{
		id: "graneet",
		tags: ["nestjs", "react", "typescript", "postgresql", "aws", "ci/cd"],
		copy: {
			title: "experiences.graneet.title",
			company: "experiences.graneet.company",
			workmode: "experiences.graneet.workmode",
			period: "experiences.graneet.period",
			description: "experiences.graneet.description",
		},
	},
	{
		id: "lizee",
		tags: ["nestjs", "react", "typescript", "postgresql", "ci/cd"],
		copy: {
			title: "experiences.lizee.title",
			company: "experiences.lizee.company",
			workmode: "experiences.lizee.workmode",
			period: "experiences.lizee.period",
			description: "experiences.lizee.description",
		},
	},
	{
		id: "mesdocteurs",
		tags: ["angular", "nodejs", "postgresql", "ci/cd"],
		copy: {
			title: "experiences.mesdocteurs.title",
			company: "experiences.mesdocteurs.company",
			workmode: "experiences.mesdocteurs.workmode",
			period: "experiences.mesdocteurs.period",
			description: "experiences.mesdocteurs.description",
		},
	},
	{
		id: "sap",
		tags: ["python", "research"],
		copy: {
			title: "experiences.sap.title",
			company: "experiences.sap.company",
			workmode: "experiences.sap.workmode",
			period: "experiences.sap.period",
			description: "experiences.sap.description",
		},
	},
] as const satisfies ReadonlyArray<{
	id: string;
	tags: readonly string[];
	copy: LocalizedFields<
		"title" | "company" | "workmode" | "period" | "description"
	>;
}>;

export function getExperiences(t: Translator) {
	return experiences.map(({ copy, ...experience }) => ({
		...experience,
		title: t(copy.title),
		company: t(copy.company),
		workmode: t(copy.workmode),
		period: t(copy.period),
		description: t(copy.description),
	}));
}

const education = [
	{
		id: "polytech",
		copy: {
			degree: "education.polytech.degree",
			school: "education.polytech.school",
			period: "education.polytech.period",
			specialization: "education.polytech.specialization",
		},
	},
	{
		id: "iut",
		copy: {
			degree: "education.iut.degree",
			school: "education.iut.school",
			period: "education.iut.period",
		},
	},
] as const satisfies ReadonlyArray<{
	id: string;
	copy: LocalizedFields<"degree" | "school" | "period"> &
		Partial<LocalizedFields<"specialization">>;
}>;

export function getEducation(t: Translator) {
	return education.map(({ copy, ...item }) => ({
		...item,
		degree: t(copy.degree),
		school: t(copy.school),
		period: t(copy.period),
		specialization:
			"specialization" in copy ? t(copy.specialization) : undefined,
	}));
}

const projects = [
	{
		id: "hilo",
		tags: [
			"effect",
			"typescript",
			"cloudflare workers",
			"solidjs",
			"browser extension",
		],
		link: "https://hiloapp.dev",
		copy: {
			title: "projects.hilo.title",
			description: "projects.hilo.description",
		},
	},
	{
		id: "grove",
		tags: [
			"effect",
			"typescript",
			"effect/ui",
			"cloudflare workers",
			"durable objects",
			"alchemy",
		],
		copy: {
			title: "projects.grove.title",
			description: "projects.grove.description",
		},
	},
	{
		id: "runway",
		link: "https://github.com/skidlucas/runway",
		tags: [
			"effect",
			"typescript",
			"effect/ui",
			"cloudflare workers",
			"d1",
			"drizzle",
			"alchemy",
		],
		copy: {
			title: "projects.runway.title",
			description: "projects.runway.description",
		},
	},
	{
		id: "bara",
		tags: ["effect", "typescript", "effect/ui", "cloudflare workers", "d1"],
		link: "https://bara.mtnz.app",
		copy: {
			title: "projects.bara.title",
			description: "projects.bara.description",
		},
	},
	{
		id: "re7",
		tags: [
			"effect",
			"typescript",
			"tanstack start",
			"cloudflare workers",
			"d1",
		],
		link: "https://re7.mtnz.app",
		copy: {
			title: "projects.re7.title",
			description: "projects.re7.description",
		},
	},
	{
		id: "cockpit",
		tags: ["typescript", "react", "tailwind", "sqlite", "executor", "mcp"],
		copy: {
			title: "projects.cockpit.title",
			description: "projects.cockpit.description",
		},
	},
	{
		id: "dropthing",
		tags: ["effect", "typescript", "hono", "cloudflare workers", "d1", "r2"],
		link: "https://dropthing.mtnz.app",
		copy: {
			title: "projects.dropthing.title",
			description: "projects.dropthing.description",
		},
	},
] as const satisfies ReadonlyArray<{
	id: string;
	tags: readonly string[];
	link?: string;
	copy: LocalizedFields<"title" | "description">;
}>;

export function getProjects(t: Translator) {
	return projects.map(({ copy, ...project }) => ({
		...project,
		link: "link" in project ? project.link : undefined,
		title: t(copy.title),
		description: t(copy.description),
	}));
}

const nowItems = [
	{ label: "now.stack.title", value: "now.stack.content" },
	{ label: "now.work.title", value: "now.work.content" },
	{ label: "now.learning.title", value: "now.learning.content" },
	{ label: "now.reading.title", value: "now.reading.content" },
	{ label: "now.projects.title", value: "now.projects.content" },
	{ label: "now.personal.title", value: "now.personal.content" },
] as const satisfies ReadonlyArray<LocalizedFields<"label" | "value">>;

export function getNowItems(t: Translator) {
	return nowItems.map((item) => ({
		label: t(item.label),
		value: t(item.value),
	}));
}

export function getContactLinks(t: Translator) {
	return [
		{ label: t("contact.email"), url: "mailto:lucasmartinez.it@gmail.com" },
		{ label: t("contact.github"), url: "https://github.com/skidlucas" },
		{
			label: t("contact.linkedin"),
			url: "https://www.linkedin.com/in/lucas-martinez-462336a7",
		},
	];
}
