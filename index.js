import { readFileSync, writeFileSync } from "node:fs";

const readSource = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
const readDataUri = (name, mime) =>
	`data:${mime};base64,${readFileSync(new URL(name, import.meta.url)).toString("base64")}`;

const quoteSvgPath = new URL("quote.svg", import.meta.url);
const websiteLabels = readSource("assets/website-labels.svg").trim();
const baichuSvg = readSource("assets/baichu.svg").trim();
const baichuSealDataUri = readDataUri("assets/baichu-seal.png", "image/png");

const TIME_ZONE = "Asia/Ho_Chi_Minh";
const quoteFontFamily = "KaiTi, STKaiti, 'Noto Serif CJK SC', 'Noto Serif SC', serif";
const quoteTextColor = "#ffffff";
const quoteFontSize = 30;
const quoteLineHeight = 40;

const defaultQuote = {
	quote: "\u201c醉里挑灯看剑，醒时一笑看尽红尘。\u201d",
	author: "Baiyuechu111",
};

const bookAuthors = new Set([
	"论语",
	"周易",
	"尚书",
	"诗经",
	"礼记",
	"战国策",
	"国语",
	"管子",
	"韩非子",
	"汉乐府",
	"后汉书",
	"三国志",
	"贞观政要",
	"旧五代史",
	"增广贤文",
	"名贤集",
	"警世贤文",
]);

const SOLAR_TERMS = [
	"春分",
	"清明",
	"谷雨",
	"立夏",
	"小满",
	"芒种",
	"夏至",
	"小暑",
	"大暑",
	"立秋",
	"处暑",
	"白露",
	"秋分",
	"寒露",
	"霜降",
	"立冬",
	"小雪",
	"大雪",
	"冬至",
	"小寒",
	"大寒",
	"立春",
	"雨水",
	"惊蛰",
];

const LUNAR_DAYS = [
	"",
	"初一",
	"初二",
	"初三",
	"初四",
	"初五",
	"初六",
	"初七",
	"初八",
	"初九",
	"初十",
	"十一",
	"十二",
	"十三",
	"十四",
	"十五",
	"十六",
	"十七",
	"十八",
	"十九",
	"二十",
	"廿一",
	"廿二",
	"廿三",
	"廿四",
	"廿五",
	"廿六",
	"廿七",
	"廿八",
	"廿九",
	"三十",
];

const getSunEclipticLongitude = (date) => {
	// Apparent solar ecliptic longitude in degrees [0, 360), accurate to < 0.01 deg (1900-2100)
	const jd = date.getTime() / 86_400_000 + 2_440_587.5;
	const n = jd - 2_451_545.0;
	const L = (280.46 + 0.9856474 * n) % 360;
	const g = (((357.528 + 0.9856003 * n) % 360) * Math.PI) / 180;
	const lambda = L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g);
	return ((lambda % 360) + 360) % 360;
};

const getCalendarContext = (now = new Date()) => {
	const vnParts = new Intl.DateTimeFormat("en-CA", {
		timeZone: TIME_ZONE,
		hour: "2-digit",
		hourCycle: "h23",
	}).formatToParts(now);
	const hour = Number(vnParts.find((part) => part.type === "hour")?.value ?? 12);

	const timeOfDay = hour >= 5 && hour < 12 ? "morning" : hour >= 12 && hour < 18 ? "afternoon" : "night";

	const lambda = getSunEclipticLongitude(now);
	const solarTerm = SOLAR_TERMS[Math.floor(lambda / 15) % 24];
	const season =
		lambda >= 315 || lambda < 45
			? "spring"
			: lambda < 135
				? "summer"
				: lambda < 225
					? "autumn"
					: "winter";

	const lunarParts = new Intl.DateTimeFormat("zh-CN-u-ca-chinese", {
		timeZone: TIME_ZONE,
		year: "numeric",
		month: "long",
		day: "numeric",
	}).formatToParts(now);

	const yearName = lunarParts.find((part) => part.type === "yearName")?.value ?? "";
	const rawMonth = lunarParts.find((part) => part.type === "month")?.value ?? "";
	const monthLabel = rawMonth.replace("十一月", "冬月").replace("十二月", "腊月");
	const dayNum = Number(lunarParts.find((part) => part.type === "day")?.value ?? 0);
	const dayLabel = LUNAR_DAYS[dayNum] || "";

	const inscription = [yearName, `${monthLabel}${dayLabel}`, solarTerm].filter(Boolean).join(" · ");

	return { hour, timeOfDay, season, solarTerm, inscription };
};

const getPreviousQuoteText = () => {
	try {
		const existing = readFileSync(quoteSvgPath, "utf8");
		const match = existing.match(/<desc id="desc">([^<]+)<\/desc>/);
		if (!match) return null;
		return match[1]
			.replace(/&quot;/g, '"')
			.replace(/&apos;/g, "'")
			.replace(/&lt;/g, "<")
			.replace(/&gt;/g, ">")
			.replace(/&amp;/g, "&")
			.split(" - ")[0]
			.trim();
	} catch {
		return null;
	}
};

const formatAttribution = ({ author, source }) => {
	if (bookAuthors.has(author)) {
		return source ? `- 《${author}·${source}》 -` : `- 《${author}》 -`;
	}
	if (source) {
		return `- ${author}《${source}》 -`;
	}
	return `- ${author} -`;
};

const getQuote = (context) => {
	try {
		const data = readSource("quotes.json");
		const quotes = JSON.parse(data);
		if (!Array.isArray(quotes) || quotes.length === 0) return defaultQuote;

		const previousQuote = getPreviousQuoteText();
		const candidates = quotes.length > 1 && previousQuote
			? quotes.filter((item) => item.quote !== previousQuote)
			: quotes;
		const pool = candidates.length > 0 ? candidates : quotes;

		// Weight quotes matching current season or Vietnam time-of-day higher while keeping timeless classics in rotation
		const weighted = [];
		for (const item of pool) {
			const tags = Array.isArray(item.tags) ? item.tags : [];
			const matchesSeason = tags.includes(context.season);
			const matchesTime = tags.includes(context.timeOfDay);
			let weight = 1;
			if (matchesSeason && matchesTime) {
				weight = 5;
			} else if (matchesSeason || matchesTime) {
				weight = 3;
			}
			for (let i = 0; i < weight; i++) {
				weighted.push(item);
			}
		}

		return weighted[Math.floor(Math.random() * weighted.length)] || defaultQuote;
	} catch (err) {
		console.error("Error reading quotes file:", err);
		return defaultQuote;
	}
};

const escapeXml = (value) =>
	String(value)
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&apos;");

const wrapText = (text, maxLineLength = 24) => {
	const cleanText = String(text).trim();
	const lines = [];

	for (let index = 0; index < cleanText.length; index += maxLineLength) {
		lines.push(cleanText.slice(index, index + maxLineLength));
	}

	return lines.length ? lines : [defaultQuote.quote];
};

const createSealStamp = (isDark = false) => {
	// Descending top-down stamp onto paper right as baichu brush finishes (t=0.57..0.65 of 6s loop)
	const filterAttr = isDark ? ' filter="url(#seal-tone)"' : "";
	const impactColor = isDark ? "#a82828" : "#c92a2a";

	return `<g class="seal-stamp" transform="translate(680 38)">
				<rect class="seal-impact" x="-18" y="-18" width="36" height="36" rx="3" fill="none" stroke="${impactColor}" stroke-width="1.3" opacity="0">
					<animate attributeName="opacity" values="0;0;0.42;0;0" keyTimes="0;0.612;0.625;0.69;1" dur="6s" repeatCount="indefinite" />
					<animateTransform attributeName="transform" type="scale" values="0.94;0.94;1.2;1.2" keyTimes="0;0.612;0.69;1" keySplines="0 0 1 1;0.16 1 0.3 1;0 0 1 1" calcMode="spline" dur="6s" repeatCount="indefinite" />
				</rect>
				<g class="seal-body">
					<animate attributeName="opacity" values="0;0;0.88;1;1;0;0" keyTimes="0;0.57;0.612;0.62;0.84;0.92;1" dur="6s" repeatCount="indefinite" />
					<g>
						<animateTransform attributeName="transform" type="translate" values="0 -14;0 -14;0 1.2;0 0;0 0" keyTimes="0;0.57;0.615;0.65;1" keySplines="0 0 1 1;0.6 0 0.95 0.45;0.25 1 0.5 1;0 0 1 1" calcMode="spline" dur="6s" repeatCount="indefinite" />
						<g>
							<animateTransform attributeName="transform" type="scale" values="1.42;1.42;0.94;1;1" keyTimes="0;0.57;0.615;0.65;1" keySplines="0 0 1 1;0.6 0 0.95 0.45;0.25 1 0.5 1;0 0 1 1" calcMode="spline" dur="6s" repeatCount="indefinite" />
							<g>
								<animateTransform attributeName="transform" type="rotate" values="-5;-5;0.6;0;0" keyTimes="0;0.57;0.615;0.65;1" keySplines="0 0 1 1;0.6 0 0.95 0.45;0.25 1 0.5 1;0 0 1 1" calcMode="spline" dur="6s" repeatCount="indefinite" />
								<use href="#baichu-seal-img" x="-18" y="-18"${filterAttr} />
							</g>
						</g>
					</g>
				</g>
			</g>`;
};

const createQuoteSvg = (quoteData, context) => {
	const { quote } = quoteData;
	const attribution = formatAttribution(quoteData);
	const lines = wrapText(quote);
	const height = Math.max(280, 160 + lines.length * quoteLineHeight);
	const quoteStartY = Math.round(height / 2 - (lines.length - 1) * (quoteLineHeight / 2) - 18);
	const authorY = quoteStartY + (lines.length - 1) * quoteLineHeight + 44;

	const quoteLines = lines
		.map(
			(line, index) =>
				`			<tspan x="50%" y="${quoteStartY + index * quoteLineHeight}">${escapeXml(line)}</tspan>`,
		)
		.join("\n");

	const wipeOffset = 790;
	const wipeSkew = 64;
	const wipePath = `M0 0 L${720 + wipeSkew} 0 L720 ${height} L${-wipeSkew} ${height} Z`;

	return `<svg width="720" height="${height}" viewBox="0 0 720 ${height}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="title desc" style="isolation: isolate">
	<title id="title">Random quote</title>
	<desc id="desc">${escapeXml(`${quote} - ${attribution.replace(/^- | -$/g, "")}`)}</desc>
	<style>
		@media (prefers-reduced-motion: reduce) {
			.quote-shiny-dark { fill: ${quoteTextColor}; }
			.quote-glint, .theme-light-layer, .seal-impact { display: none; }
			.seal-body { opacity: 1 !important; }
		}
	</style>
	<defs>
		<clipPath id="card-clip">
			<rect width="720" height="${height}" rx="4" />
		</clipPath>
		<clipPath id="theme-wipe">
			<path d="${wipePath}" transform="translate(-${wipeOffset} 0)">
				<animateTransform attributeName="transform" type="translate" values="-${wipeOffset} 0;-${wipeOffset} 0;0 0;0 0;${wipeOffset} 0" keyTimes="0;0.42;0.515;0.905;1" keySplines="0 0 1 1;0.65 0 0.35 1;0 0 1 1;0.65 0 0.35 1" calcMode="spline" dur="12s" repeatCount="indefinite" />
			</path>
		</clipPath>
		<linearGradient id="quote-shine-dark" gradientUnits="userSpaceOnUse" x1="-260" y1="0" x2="0" y2="56">
			<stop offset="0%" stop-color="#d4d4dc" />
			<stop offset="30%" stop-color="#e6e6ee" />
			<stop offset="50%" stop-color="#ffffff" />
			<stop offset="70%" stop-color="#e6e6ee" />
			<stop offset="100%" stop-color="#d4d4dc" />
			<animate attributeName="x1" values="-260;-260;740;740" keyTimes="0;0.42;0.78;1" keySplines="0 0 1 1;0.4 0 0.2 1;0 0 1 1" calcMode="spline" dur="6s" repeatCount="indefinite" />
			<animate attributeName="x2" values="0;0;1000;1000" keyTimes="0;0.42;0.78;1" keySplines="0 0 1 1;0.4 0 0.2 1;0 0 1 1" calcMode="spline" dur="6s" repeatCount="indefinite" />
		</linearGradient>
		<linearGradient id="quote-shine-light" gradientUnits="userSpaceOnUse" x1="-260" y1="0" x2="0" y2="56">
			<stop offset="0%" stop-color="#18181b" />
			<stop offset="30%" stop-color="#3f3f46" />
			<stop offset="50%" stop-color="#8a8a96" />
			<stop offset="70%" stop-color="#3f3f46" />
			<stop offset="100%" stop-color="#18181b" />
			<animate attributeName="x1" values="-260;-260;740;740" keyTimes="0;0.42;0.78;1" keySplines="0 0 1 1;0.4 0 0.2 1;0 0 1 1" calcMode="spline" dur="6s" repeatCount="indefinite" />
			<animate attributeName="x2" values="0;0;1000;1000" keyTimes="0;0.42;0.78;1" keySplines="0 0 1 1;0.4 0 0.2 1;0 0 1 1" calcMode="spline" dur="6s" repeatCount="indefinite" />
		</linearGradient>
		<linearGradient id="quote-glint-grad" gradientUnits="userSpaceOnUse" x1="-220" y1="0" x2="-40" y2="56">
			<stop offset="0%" stop-color="#ffffff" stop-opacity="0" />
			<stop offset="34%" stop-color="#ffffff" stop-opacity="0.18" />
			<stop offset="50%" stop-color="#ffffff" stop-opacity="1" />
			<stop offset="66%" stop-color="#ffffff" stop-opacity="0.18" />
			<stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
			<animate attributeName="x1" values="-220;-220;780;780" keyTimes="0;0.42;0.78;1" keySplines="0 0 1 1;0.4 0 0.2 1;0 0 1 1" calcMode="spline" dur="6s" repeatCount="indefinite" />
			<animate attributeName="x2" values="-40;-40;960;960" keyTimes="0;0.42;0.78;1" keySplines="0 0 1 1;0.4 0 0.2 1;0 0 1 1" calcMode="spline" dur="6s" repeatCount="indefinite" />
		</linearGradient>
		<filter id="quote-glow" x="-10%" y="-40%" width="120%" height="180%">
			<feGaussianBlur stdDeviation="2.6" />
		</filter>
		<filter id="seal-tone" color-interpolation-filters="sRGB">
			<feColorMatrix type="saturate" values="0.75" />
			<feComponentTransfer>
				<feFuncR type="linear" slope="0.85" />
				<feFuncG type="linear" slope="0.85" />
				<feFuncB type="linear" slope="0.85" />
			</feComponentTransfer>
		</filter>
		<filter id="paper-grain" x="0%" y="0%" width="100%" height="100%">
			<feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" seed="7" />
			<feColorMatrix type="saturate" values="0" />
		</filter>
		<image id="baichu-seal-img" href="${baichuSealDataUri}" width="36" height="36" preserveAspectRatio="xMidYMid meet" />
	</defs>
	<g clip-path="url(#card-clip)">
		<!-- Dark theme base -->
		<rect width="720" height="${height}" fill="#000000" />
		${createSealStamp(true)}
		<text class="quote-glint" text-anchor="middle" fill="url(#quote-glint-grad)" filter="url(#quote-glow)" font-family="${quoteFontFamily}" font-size="${quoteFontSize}" font-weight="700" opacity="0.75" aria-hidden="true">
${quoteLines}
		</text>
		<text class="quote-shiny-dark" text-anchor="middle" fill="url(#quote-shine-dark)" font-family="${quoteFontFamily}" font-size="${quoteFontSize}" font-weight="700">
${quoteLines}
		</text>
		<text class="quote-shiny-dark" x="50%" y="${authorY}" text-anchor="middle" fill="url(#quote-shine-dark)" font-family="${quoteFontFamily}" font-size="18" font-weight="700" opacity="0.88">${escapeXml(attribution)}</text>

		<!-- Light theme wipe overlay with subtle Xuan paper grain -->
		<g class="theme-light-layer" clip-path="url(#theme-wipe)">
			<rect width="720" height="${height}" fill="#ffffff" />
			<rect width="720" height="${height}" fill="#ffffff" filter="url(#paper-grain)" opacity="0.035" />
			${createSealStamp()}
			<text text-anchor="middle" fill="url(#quote-shine-light)" font-family="${quoteFontFamily}" font-size="${quoteFontSize}" font-weight="700">
${quoteLines}
			</text>
			<text x="50%" y="${authorY}" text-anchor="middle" fill="url(#quote-shine-light)" font-family="${quoteFontFamily}" font-size="18" font-weight="700" opacity="0.82">${escapeXml(attribution)}</text>
			<rect x="0.5" y="0.5" width="719" height="${height - 1}" rx="3.5" fill="none" stroke="#e4e4e7" stroke-width="1" />
		</g>

		<!-- Monochrome layer: auto-inverts cleanly across the Dark/Light diagonal wipe -->
		<g style="mix-blend-mode: difference">
			<text x="24" y="36" fill="#ffffff" font-family="${quoteFontFamily}" font-size="13" font-weight="700" letter-spacing="1.2" opacity="0.55">${escapeXml(context.inscription)}</text>
			<g transform="translate(8 ${height - 41})">
				${baichuSvg}
			</g>
			<!-- Lucide globe and orbit icons; see assets/lucide-LICENSE.txt. -->
			<g transform="translate(494 ${height - 30})" fill="#ffffff">
				<g transform="scale(0.666667)" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
					<circle cx="12" cy="12" r="10" />
					<path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
					<path d="M2 12h20" />
				</g>
				${websiteLabels}
				<g transform="translate(108 0) scale(0.666667)" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
					<path d="M20.341 6.484A10 10 0 0 1 10.266 21.85" />
					<path d="M3.659 17.516A10 10 0 0 1 13.74 2.152" />
					<circle cx="12" cy="12" r="3" />
					<circle cx="19" cy="5" r="2" />
					<circle cx="5" cy="19" r="2" />
				</g>
			</g>
		</g>
	</g>
</svg>
`;
};

const calendarContext = getCalendarContext();
const quoteData = getQuote(calendarContext);
writeFileSync(quoteSvgPath, createQuoteSvg(quoteData, calendarContext), "utf8");
