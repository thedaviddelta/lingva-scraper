export function translationBody(query: string, parsedSource: string, parsedTarget: string): string {
    const reqData = JSON.stringify([[query, parsedSource, parsedTarget, true], [null]]);
    const reqBoilerplate = JSON.stringify([[["MkEWBc", reqData, null, "generic"]]]);
    return "f.req=" + encodeURIComponent(reqBoilerplate);
}
