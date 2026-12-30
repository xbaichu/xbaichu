import { readFileSync, writeFileSync } from "node:fs";
const readSource = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
const readDataUri = (name, mime) =>
	`data:${mime};base64,${readFileSync(new URL(name, import.meta.url)).toString("base64")}`;
const quoteSvgPath = new URL("quote.svg", import.meta.url);
const websiteLabels = readSource("assets/website-labels.svg").trim();
const baichuSvg = readSource("assets/baichu.svg").trim();
const baichuSealDataUri = readDataUri("assets/baichu-seal.png", "image/png");
const quoteFontFamily = "KaiTi, STKaiti, 'Noto Serif CJK SC', 'Noto Serif SC', serif";
const quoteTextColor = "#ffffff";
const quoteFontSize = 30;
const quoteLineHeight = 40;

const defaultQuote = {
	quote: "\u201c醉里挑灯看剑，醒时一笑看尽红尘。\u201d",
	author: "Baiyuechu111",
};

const getQuote = () => {
	try {
		const data = readSource("quotes.json");
		const quotes = JSON.parse(data);
		if (quotes.length > 0) {
			return quotes[Math.floor(Math.random() * quotes.length)] || defaultQuote;
		}
		return defaultQuote;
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

const createQuoteSvg = ({ quote, author }) => {
	const lines = wrapText(quote);
	const height = Math.max(280, 160 + lines.length * quoteLineHeight);
	const quoteStartY = Math.round(height / 2 - (lines.length - 1) * (quoteLineHeight / 2) - 18);
	const authorY = quoteStartY + (lines.length - 1) * quoteLineHeight + 44;

	const quoteLines = lines
		.map(
			(line, index) =>
				`		<tspan x="50%" y="${quoteStartY + index * quoteLineHeight}">${escapeXml(line)}</tspan>`,
		)
		.join("\n");

	const wipeOffset = 790;
	const wipeSkew = 64;
	const wipePath = `M0 0 L${720 + wipeSkew} 0 L720 ${height} L${-wipeSkew} ${height} Z`;

	return `<svg width="720" height="${height}" viewBox="0 0 720 ${height}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="title desc" style="isolation: isolate">
	<title id="title">Random quote</title>
	<desc id="desc">${escapeXml(`${quote} - ${author}`)}</desc>
	<style>
		@media (prefers-reduced-motion: reduce) {
			.quote-shiny-dark { fill: ${quoteTextColor}; }
			.quote-glint, .theme-light-layer { display: none; }
		}
	</style>
	<defs>
		<clipPath id="card-clip">
			<rect width="720" height="${height}" rx="8" />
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
		<image id="baichu-seal-img" href="${baichuSealDataUri}" width="36" height="36" preserveAspectRatio="xMidYMid meet" />
	</defs>
	<g clip-path="url(#card-clip)">
		<!-- Dark theme base -->
		<rect width="720" height="${height}" fill="#000000" />
		<use href="#baichu-seal-img" x="662" y="20" filter="url(#seal-tone)" />
		<text class="quote-glint" text-anchor="middle" fill="url(#quote-glint-grad)" filter="url(#quote-glow)" font-family="${quoteFontFamily}" font-size="${quoteFontSize}" font-weight="700" opacity="0.75" aria-hidden="true">
${quoteLines}
		</text>
		<text class="quote-shiny-dark" text-anchor="middle" fill="url(#quote-shine-dark)" font-family="${quoteFontFamily}" font-size="${quoteFontSize}" font-weight="700">
${quoteLines}
		</text>
		<text class="quote-shiny-dark" x="50%" y="${authorY}" text-anchor="middle" fill="url(#quote-shine-dark)" font-family="${quoteFontFamily}" font-size="18" font-weight="700" opacity="0.88">- 《${escapeXml(author)}》 -</text>

		<!-- Light theme wipe overlay -->
		<g class="theme-light-layer" clip-path="url(#theme-wipe)">
			<rect width="720" height="${height}" fill="#ffffff" />
			<use href="#baichu-seal-img" x="662" y="20" />
			<text text-anchor="middle" fill="url(#quote-shine-light)" font-family="${quoteFontFamily}" font-size="${quoteFontSize}" font-weight="700">
${quoteLines}
			</text>
			<text x="50%" y="${authorY}" text-anchor="middle" fill="url(#quote-shine-light)" font-family="${quoteFontFamily}" font-size="18" font-weight="700" opacity="0.82">- 《${escapeXml(author)}》 -</text>
			<rect x="0.5" y="0.5" width="719" height="${height - 1}" rx="7.5" fill="none" stroke="#e4e4e7" stroke-width="1" />
		</g>

		<!-- Monochrome signature, brush, and footer links auto-invert cleanly across the wipe -->
		<g style="mix-blend-mode: difference">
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

const quoteData = getQuote();
writeFileSync(quoteSvgPath, createQuoteSvg(quoteData), "utf8");
