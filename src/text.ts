import { translationBody } from "./utils/translationBody";
import { Data } from "./utils/types";
import { mapGoogleCode, LangCode } from "./utils/language";
import request, { Endpoint } from "./utils/request";

/**
 * Retrieves the translation given a pair of languages and a query
 * @param source - The code of the language to translate from
 * @param target - The code of the language to translate to
 * @param query - The text to be translated
 * @returns A single {@link string} with the translated text
 */
export const getTranslationText = async (
    source: LangCode<"source">,
    target: LangCode<"target">,
    query: string
): Promise<string | null> => {
    if (!query.trim()) return null;
    const parsedSource = mapGoogleCode(source);
    const parsedTarget = mapGoogleCode(target);

    const encodedQuery = encodeURIComponent(query);

    if (encodedQuery.length > 7500)
        return null;

    const body = translationBody(query, parsedSource, parsedTarget);
    try {
        const { data } = await request(Endpoint.INFO).with({ body }).promise;
        if (typeof data !== "string") return null;

        for (const line of data.split("\n")) {
            if (!line.trimStart().startsWith("[[")) continue;
            const rows: unknown[] = JSON.parse(line);
            const row = rows.find(item => Array.isArray(item) && item[0] === "wrb.fr" && item[1] === "MkEWBc");
            if (!Array.isArray(row)) continue;

            const result: Data = JSON.parse(row[2]);
            const groups = result?.[1]?.[0];
            if (!Array.isArray(groups) || !groups.length) return null;
            const lines: string[] = [];
            for (const group of groups) {
                const parts = group?.[5];
                if (!Array.isArray(parts) || !parts.length) return null;
                let text = "";
                for (const part of parts) {
                    if (!Array.isArray(part) || typeof part[0] !== "string" || !part[0]) return null;
                    if (text && part[2] === true) text += " ";
                    text += part[0];
                }
                lines.push(text);
            }
            return lines.join("\n").trim() || null;
        }
    } catch {
        // Preserve the nullable API without retrying refusals or returning partial text.
        return null;
    }
    return null;
};
