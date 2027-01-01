/**
 * Calls a tool of the MCP server of icCube, as done by an AI : from Node (cy.task), as w/ the session cookie of the
 * browser (cy.request) the server refuses the request.
 *
 * @param ignoreError an error of the tool is ignored : e.g., a folder that exists already.
 *
 * @return the answer of the tool.
 */
export async function mcpCall({url, apiKey, tool, args, ignoreError}: { url: string, apiKey: string, tool: string, args: object, ignoreError?: boolean }): Promise<string> {

    const response = await fetch(url, {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            "Accept": "application/json, text/event-stream",
        },
        body: JSON.stringify({jsonrpc: "2.0", id: 1, method: "tools/call", params: {name: tool, arguments: args}}),
        signal: AbortSignal.timeout(30_000),
    });

    const body = await response.text();

    if (!response.ok) {
        throw new Error(`${tool} : HTTP ${response.status} ${body}`);
    }

    const {result, error} = JSON.parse(body);
    const text = error ? error.message : result.content.map((content: { text: string }) => content.text).join("");

    if ((error || result.isError) && !ignoreError) {
        throw new Error(`${tool} : ${text}`);
    }

    return text;
}
