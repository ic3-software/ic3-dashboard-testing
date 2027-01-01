import {mcpDeleteAllDashboards} from "../integration/MCP/mcpUtils";

/**
 * Not a test : deletes the dashboards left by the interrupted runs of the MCP specs (see AICleanup.cleanup.ts).
 */
describe("Cleanup", () => {

    it("MCP : delete all the dashboards", () => {

        mcpDeleteAllDashboards();

    });

});
