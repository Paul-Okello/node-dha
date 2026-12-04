const dir = process.argv[2] ?? "dist";
const relativeSpecifier = /(from\s*|import\(\s*)(["'])(\.\.?\/[^"']+)\2/g;

for await (const file of new Bun.Glob("**/*.d.ts").scan({ cwd: dir })) {
	const path = `${dir}/${file}`;
	const source = await Bun.file(path).text();
	const folder = path.slice(0, path.lastIndexOf("/"));
	let updated = source;

	for (const [, , , specifier] of source.matchAll(relativeSpecifier)) {
		if (!specifier || /\.m?js$/.test(specifier)) {
			continue;
		}

		const target = `${folder}/${specifier}`;
		const resolved = (await Bun.file(`${target}.d.ts`).exists())
			? `${specifier}.js`
			: (await Bun.file(`${target}/index.d.ts`).exists())
				? `${specifier}/index.js`
				: specifier;

		updated = updated
			.split(`"${specifier}"`)
			.join(`"${resolved}"`)
			.split(`'${specifier}'`)
			.join(`'${resolved}'`);
	}

	if (updated !== source) {
		await Bun.write(path, updated);
	}
}
