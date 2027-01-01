/**
 * Helpers of the MCP specs.
 *
 * Prerequisites (icCube server) : ic3_mcp_key (see cypress.env.json, the secret IC3_MCP_KEY on GitHub), an MCP API key of
 * the cypress user whose role has the AI feature DashboardEditor.
 *
 * The dashboards are in the drive of this user : no right on the shared folders is required.
 */
const DRIVE = "myDrive:";
const PARENT = `${DRIVE}/cypress-mcp`;

/** A folder by run : e.g., the daily and the weekly runs are possibly running at the same time. */
const FOLDER = `${PARENT}/${Date.now()}`;

export function mcpPath(dashboard: string) {
    return `${FOLDER}/${dashboard}`;
}

function mcpCall(tool: string, args: object, ignoreError = false): Cypress.Chainable<string> {
    return cy.env(["ic3_mcp_key"]).then(({ic3_mcp_key}) => {

        expect(Boolean(ic3_mcp_key), "ic3_mcp_key : the MCP API key").to.equal(true);

        // The baseUrl possibly ends with a / : the server refuses a path starting with //.
        const url = new URL("/icCube/mcp", Cypress.config().baseUrl ?? undefined).href;

        return cy.task<string>("mcpCall", {url, apiKey: ic3_mcp_key, tool, args, ignoreError}, {log: false});
    });
}

/**
 * @param dashboards by name : the arguments of reporting_create_dashboard.
 */
export function mcpCreateDashboards(dashboards: Record<string, object>) {

    mcpCall("reporting_create_folder", {path: PARENT}, true /* exists already */);
    mcpCall("reporting_create_folder", {path: FOLDER});

    Object.entries(dashboards).forEach(([name, dashboard]) => {
        mcpCall("reporting_create_dashboard", {...dashboard, path: mcpPath(name)}).then(answer => {
            expect(JSON.parse(answer).warnings, `warnings of ${name}`).to.equal(undefined);
        });
    });
}

/**
 * The ones of this run.
 */
export function mcpDeleteDashboards() {
    deleteFolder(FOLDER);
}

/**
 * Including the leftovers of the interrupted runs : before the tests only (see cypress/cleanup), a spec might be running
 * in another shard.
 */
export function mcpDeleteAllDashboards() {
    deleteFolder(PARENT);
}

/**
 * As done by the file explorer of the reporting (there is no such MCP tool); w/o any error when the folder does not exist.
 */
function deleteFolder(path: string) {

    cy.login();

    cy.request("/icCube/report/console").then(({body}) => {

        const csrf = new DOMParser().parseFromString(body, "text/html").querySelector("meta[name='ic3_CSRF_token']")?.getAttribute("content");

        return cy.request({
            method: "POST",
            url: "/icCube/gvi",
            headers: {"X-DataSource-Auth": "a", ...(csrf && {"X-CSRF-TOKEN": csrf})},
            form: true,
            body: {version: "9.0.0", action: "deleteGizmoFolder", timestamp: Date.now(), windowUId: "cypress", tqx: "out:json", type: "REPORT", path},
        });

    }).then(response => {
        const reply = typeof response.body === "string" ? JSON.parse(response.body) : response.body;
        expect(reply.status, `delete ${path} : ${JSON.stringify(reply)}`).to.equal("ok");
    });
}
