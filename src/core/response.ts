export async function parseResponse(response: Response): Promise<unknown> {
	const responseText = await response.text();

	if (responseText.length === 0) {
		return undefined;
	}

	try {
		return JSON.parse(responseText) as unknown;
	} catch {
		return responseText;
	}
}
