import request from "../src/utils/request";
import { getTranslationText } from "../src/text";

jest.mock("../src/utils/request", () => ({
    __esModule: true, default: jest.fn(), Endpoint: { INFO: "info" }
}));

const transport = request as jest.Mock;
const original = process.env;
beforeEach(() => {
    process.env = { ...original, LINGVA_TRANSLATION_PROVIDER: "google-scraper" };
    transport.mockReset();
});
afterEach(() => { process.env = original; });

function frame(parts: unknown[]) {
    const payload = JSON.stringify([null, [[[null, null, null, null, null, parts]]]]);
    return ")]}'\n\n123\n" + JSON.stringify([["wrb.fr", "MkEWBc", payload]]);
}

it("posts the original query and preserves spacing and newlines", async () => {
    const data = frame([["Bonjour !"], ["Ça va ?", null, true], ["\nOui."]]);
    const send = jest.fn((_params: { body: string }) => ({ promise: Promise.resolve({ data }) }));
    transport.mockReturnValue({ with: send });
    const query = "Hello & hi?\nYes.";
    expect(await getTranslationText("auto", "fr", query)).toBe("Bonjour ! Ça va ?\nOui.");
    expect(transport).toHaveBeenCalledWith("info");
    const body = new URLSearchParams(send.mock.calls[0][0].body).get("f.req");
    const rpc = JSON.parse(body!)[0][0];
    expect(rpc[0]).toBe("MkEWBc");
    expect(JSON.parse(rpc[1])).toEqual([[query, "auto", "fr", true], [null]]);
});

it.each([403, 429])("does not retry HTTP %i", async status => {
    transport.mockReturnValue({ with: () => ({ promise: Promise.reject({ response: { status } }) }) });
    expect(await getTranslationText("en", "fr", "Hello")).toBeNull();
    expect(transport).toHaveBeenCalledTimes(1);
});

it.each(["<html>", "[[bad", frame([]), frame([["Hi"], [null]])])("rejects malformed or partial results", async data => {
    transport.mockReturnValue({ with: () => ({ promise: Promise.resolve({ data }) }) });
    expect(await getTranslationText("en", "fr", "Hello")).toBeNull();
});

it("skips empty and oversized queries", async () => {
    expect(await getTranslationText("en", "fr", " ")).toBeNull();
    expect(await getTranslationText("en", "fr", "é".repeat(1300))).toBeNull();
    expect(transport).not.toHaveBeenCalled();
});
